/**
 * Open-Meteo client (https://open-meteo.com). Modelled data, NOT station observations.
 * All network access of the plugin goes through this module, so the provider can be replaced.
 */
import type { Forecast } from '../types/weather';
import { PersistentTtlCache, TtlCache } from '../utils/cache';

const URL_BASE = 'https://api.open-meteo.com/v1/forecast';
const HOURLY =
    'temperature_2m,rain,snowfall,wind_speed_10m,wind_direction_10m,wind_gusts_10m,snow_depth,cloud_cover,is_day';
/** Lighter set for the map layer (many points per request). */
const HOURLY_LITE = 'temperature_2m,rain,snowfall,wind_speed_10m,cloud_cover';
/** Locations per request. */
const CHUNK = 50;
/** Parallel requests when filling the map grid. */
const PARALLEL = 3;

/** Concrete models (Open-Meteo ids), finest first. */
export const REGIONAL_MODELS = ['meteoswiss_icon_ch1', 'meteofrance_arome_france', 'icon_d2', 'ecmwf_ifs'] as const;
/** Choices offered to the user: "auto" picks the finest model covering the location. */
export const WEATHER_MODELS = ['auto', ...REGIONAL_MODELS, 'icon_seamless', 'gfs_seamless', 'best_match'] as const;
export type WeatherModel = (typeof WEATHER_MODELS)[number];
export const DEFAULT_MODEL: WeatherModel = 'auto';
const FALLBACK_MODEL = 'ecmwf_ifs';

export type WeatherErrorCode = 'invalid-coords' | 'network' | 'http' | 'rate-limit' | 'bad-data' | 'api-key';

export class WeatherError extends Error {
    constructor(
        message: string,
        public code: WeatherErrorCode,
    ) {
        super(message);
    }
}

export interface Point {
    lat: number;
    lon: number;
}

export interface FetchOptions {
    /** Days of hourly history (0-92). */
    pastDays: number;
    /** Days of hourly forecast including today (1-16). */
    forecastDays: number;
    model?: WeatherModel | string;
    /** Days of daily mean temperature before today (formation window); 0 = none. */
    seasonDays?: number;
}

/** Map-layer points: memory only (many, small). */
const cache = new TtlCache<Forecast>(30 * 60 * 1000);
/** Chosen locations (and their comparison models): also kept on the device, to spare the API's rate limit. */
const fullCache = new PersistentTtlCache<Forecast>(30 * 60 * 1000, 'ice-wx:', 40);
const modelCache = new PersistentTtlCache<string>(6 * 60 * 60 * 1000, 'ice-model:', 50);

/**
 * Optional Open-Meteo API key (paid plans). Without it, the free API is used: no key, non-commercial use,
 * limits counted per IP address, so every user of the plugin has their own quota. With it, requests go to
 * the customer server with the key. Caches are keyed on the request, not on the key.
 */
let apiKey = '';
export const setApiKey = (key: string): void => {
    apiKey = key.trim();
};
export const hasApiKey = (): boolean => apiKey !== '';
const CUSTOMER_HOST = 'https://customer-api.open-meteo.com/';
/** The request as sent: on the customer server with the key when one is set. */
export function authorize(url: string): string {
    if (!apiKey) return url;
    return `${url.replace('https://api.open-meteo.com/', CUSTOMER_HOST)}&apikey=${encodeURIComponent(apiKey)}`;
}

/** Pauses (ms) before each retry on network errors, HTTP 429 and 5xx. */
let retryDelays = [700, 2000];
export const setRetryDelays = (delays: number[]): void => {
    retryDelays = delays;
};
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const clearWeatherCache = (): void => {
    cache.clear();
    fullCache.clear();
    modelCache.clear();
};

export function validateCoords(lat: number, lon: number): void {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        throw new WeatherError(`Invalid coordinates: ${lat}, ${lon}`, 'invalid-coords');
    }
}

function normalize(o: FetchOptions) {
    return {
        past: Math.min(92, Math.max(0, Math.round(o.pastDays))),
        future: Math.min(16, Math.max(1, Math.round(o.forecastDays))),
        season: Math.min(92, Math.max(0, Math.round(o.seasonDays ?? 0))),
        model: o.model ?? DEFAULT_MODEL,
    };
}

const cacheKey = (p: Point, o: ReturnType<typeof normalize>, lite: boolean) =>
    [p.lat.toFixed(2), p.lon.toFixed(2), o.past, o.future, o.season, o.model, lite ? 'lite' : 'full'].join(',');

const modelParam = (model: string) => (model === 'best_match' ? '' : `&models=${encodeURIComponent(model)}`);
const coords = (points: Point[]) =>
    `latitude=${points.map(p => p.lat.toFixed(4)).join(',')}&longitude=${points.map(p => p.lon.toFixed(4)).join(',')}`;

/** GET with retries on network errors, 429 and 5xx. Other HTTP errors fail at once. */
async function getJson(url: string, fetchImpl: typeof fetch): Promise<unknown> {
    let lastError = new WeatherError('Unknown error', 'network');
    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
        if (attempt > 0) await sleep(retryDelays[attempt - 1]);
        let res: Response;
        try {
            res = await fetchImpl(authorize(url));
        } catch (e) {
            lastError = new WeatherError(`Network error: ${(e as Error).message}`, 'network');
            continue;
        }
        if (res.ok) return res.json();
        const retryable = res.status === 429 || res.status >= 500;
        const refused = apiKey !== '' && [400, 401, 403].includes(res.status); // key unknown, expired or over plan
        const code = res.status === 429 ? 'rate-limit' : refused ? 'api-key' : 'http';
        lastError = new WeatherError(`HTTP ${res.status}`, code);
        if (!retryable) throw lastError;
    }
    throw lastError;
}

/** Local "now" at the location, as YYYY-MM-DDTHH:00. */
function localNowIso(utcOffsetSeconds: unknown): string {
    const offset = typeof utcOffsetSeconds === 'number' ? utcOffsetSeconds : 0;
    return new Date(Date.now() + offset * 1000).toISOString().slice(0, 13) + ':00';
}

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const series = (v: unknown, n: number): (number | null)[] | undefined =>
    Array.isArray(v) && v.length === n ? (v as (number | null)[]) : undefined;

/** Parse one location of an Open-Meteo hourly response; null if unusable. */
export function parseLocation(json: Json | undefined, p: Point, model = 'best_match'): Forecast | null {
    const h = json?.hourly;
    const time: unknown = h?.time;
    const temp: unknown = h?.temperature_2m;
    if (!Array.isArray(time) || !Array.isArray(temp) || time.length !== temp.length || !time.length) return null;
    const n = time.length;
    return {
        lat: p.lat,
        lon: p.lon,
        elevation: typeof json?.elevation === 'number' ? json.elevation : null,
        nowIso: localNowIso(json?.utc_offset_seconds),
        hourly: {
            time: time as string[],
            temp: temp as (number | null)[],
            rain: series(h.rain, n),
            snowfall: series(h.snowfall, n),
            wind: series(h.wind_speed_10m, n),
            gust: series(h.wind_gusts_10m, n),
            windDir: series(h.wind_direction_10m, n),
            snowDepth: series(h.snow_depth, n),
            cloud: series(h.cloud_cover, n),
            isDay: series(h.is_day, n),
        },
        source: 'open-meteo',
        model,
    };
}

function parseDaily(json: Json | undefined): Forecast['daily'] {
    const time: unknown = json?.daily?.time;
    const mean = series(json?.daily?.temperature_2m_mean, Array.isArray(time) ? time.length : -1);
    return Array.isArray(time) && mean ? { time: time as string[], mean } : undefined;
}

/**
 * "auto": ask for the candidate models at once and keep the first (finest) one that returns data here.
 * Falls back to ECMWF IFS (global).
 */
export async function resolveModel(lat: number, lon: number, fetchImpl: typeof fetch = fetch): Promise<string> {
    validateCoords(lat, lon);
    const key = `${(Math.round(lat * 4) / 4).toFixed(2)},${(Math.round(lon * 4) / 4).toFixed(2)}`;
    const hit = modelCache.get(key);
    if (hit) return hit;
    let chosen: string = FALLBACK_MODEL;
    try {
        const url = `${URL_BASE}?${coords([{ lat, lon }])}&hourly=temperature_2m&forecast_days=1&models=${REGIONAL_MODELS.join(',')}`;
        const hourly = ((await getJson(url, fetchImpl)) as Json)?.hourly ?? {};
        const answers = (a: unknown) => Array.isArray(a) && a.filter(v => typeof v === 'number').length >= 12;
        chosen = REGIONAL_MODELS.find(m => answers(hourly[`temperature_2m_${m}`])) ?? FALLBACK_MODEL;
    } catch {
        // keep the fallback: the data request itself will report network problems
    }
    modelCache.set(key, chosen);
    return chosen;
}

/** Fetch hourly data (+ optional long daily means) for a batch of points; failed points are null. */
async function fetchBatch(points: Point[], o: ReturnType<typeof normalize>, lite: boolean, fetchImpl: typeof fetch) {
    const common = `${coords(points)}&timezone=auto${modelParam(o.model)}`;
    const hourlyUrl = `${URL_BASE}?${common}&hourly=${lite ? HOURLY_LITE : HOURLY}&past_days=${o.past}&forecast_days=${o.future}`;
    const dailyUrl = `${URL_BASE}?${common}&daily=temperature_2m_mean&past_days=${o.season}&forecast_days=1`;

    const [hourly, daily] = await Promise.all([
        getJson(hourlyUrl, fetchImpl),
        o.season > 0 ? getJson(dailyUrl, fetchImpl).catch(() => null) : Promise.resolve(null), // optional
    ]);
    const asArray = (json: unknown): (Json | undefined)[] => (Array.isArray(json) ? json : [json as Json]);
    const hourlyArr = asArray(hourly);
    const dailyArr = daily ? asArray(daily) : [];
    return points.map((p, i) => {
        const forecast = parseLocation(hourlyArr[i], p, o.model);
        if (forecast) forecast.daily = parseDaily(dailyArr[i]);
        return forecast;
    });
}

/** One location: hourly temperature, rain, snowfall (cm), wind, snow depth, cloud cover. */
export async function fetchWeather(
    lat: number,
    lon: number,
    options: FetchOptions,
    fetchImpl: typeof fetch = fetch,
): Promise<Forecast> {
    validateCoords(lat, lon);
    const o = normalize(options);
    if (o.model === 'auto') o.model = await resolveModel(lat, lon, fetchImpl);
    const p = { lat, lon };
    const key = cacheKey(p, o, false);
    const hit = fullCache.get(key);
    if (hit) return hit;
    const [forecast] = await fetchBatch([p], o, false, fetchImpl);
    if (!forecast) throw new WeatherError('Unexpected response format', 'bad-data');
    fullCache.set(key, forecast);
    return forecast;
}

/** Many locations (map layer): lighter variables, batched, cached per point. Failed points are null. */
export async function fetchWeatherGrid(
    points: Point[],
    options: FetchOptions,
    fetchImpl: typeof fetch = fetch,
): Promise<(Forecast | null)[]> {
    points.forEach(p => validateCoords(p.lat, p.lon));
    const o = normalize(options);
    if (o.model === 'auto' && points.length) {
        const centre = points[Math.floor(points.length / 2)];
        o.model = await resolveModel(centre.lat, centre.lon, fetchImpl);
    }
    const out = points.map(p => cache.get(cacheKey(p, o, true)) ?? null);
    const missing = points.map((_, i) => i).filter(i => !out[i]);
    const chunks: number[][] = [];
    for (let s = 0; s < missing.length; s += CHUNK) chunks.push(missing.slice(s, s + CHUNK));

    for (let c = 0; c < chunks.length; c += PARALLEL) {
        await Promise.all(
            chunks.slice(c, c + PARALLEL).map(async idx => {
                const results = await fetchBatch(
                    idx.map(i => points[i]),
                    o,
                    true,
                    fetchImpl,
                );
                idx.forEach((i, k) => {
                    const f = results[k];
                    if (!f) return;
                    cache.set(cacheKey(points[i], o, true), f);
                    out[i] = f;
                });
            }),
        );
    }
    return out;
}

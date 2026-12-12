import type { Aspect, Forecast, HourlySeries, Site } from '../types/weather';
import { scoringConfig, type ScoringConfig } from '../scoring/scoring-config';

export const ASPECTS: Aspect[] = ['none', 'N', 'E', 'S', 'W'];
export const DEFAULT_SITE: Site = { altitude: null, aspect: 'none' };

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const hourOf = (time: string) => Number(time.slice(11, 13));

/** Temperature shift (°C) from the data point's elevation to the icefall's altitude. */
export function altitudeShift(elevation: number | null, altitude: number | null, cfg: ScoringConfig = scoringConfig) {
    if (!isNum(elevation) || !isNum(altitude)) return 0;
    return -cfg.site.lapseRatePerM * (altitude - elevation);
}

/** Daylight flags per hour: `is_day` when available, a fixed window otherwise. */
function daylight(h: HourlySeries, cfg: ScoringConfig): boolean[] {
    return h.time.map((time, i) => {
        const flag = h.isDay?.[i];
        if (isNum(flag)) return flag > 0;
        const hour = hourOf(time);
        return hour >= cfg.site.dayFrom && hour < cfg.site.dayTo;
    });
}

/**
 * Hours that get direct sun on a face of the given aspect: east = first half of the daylight,
 * west = second half, south = the central 60 %, north = none (winter sun stays low and south).
 */
export function sunHours(h: HourlySeries, aspect: Aspect, cfg: ScoringConfig = scoringConfig): boolean[] {
    const day = daylight(h, cfg);
    const out = h.time.map(() => false);
    if (aspect === 'none' || aspect === 'N') return out;
    const byDate = new Map<string, number[]>();
    h.time.forEach((time, i) => {
        if (!day[i]) return;
        const date = time.slice(0, 10);
        byDate.set(date, [...(byDate.get(date) ?? []), i]);
    });
    for (const idx of byDate.values()) {
        const n = idx.length;
        const [from, to] =
            aspect === 'E'
                ? [0, Math.ceil(n / 2)]
                : aspect === 'W'
                  ? [Math.floor(n / 2), n]
                  : [Math.round(n * 0.2), n - Math.round(n * 0.2)];
        idx.slice(from, to).forEach(i => (out[i] = true));
    }
    return out;
}

/**
 * Correct the weather of the data point to the icefall: temperature shifted with altitude (lapse rate),
 * rain ↔ snow re-split where the shift crosses the threshold, and sun warming on sunny hours of exposed faces.
 * Returns the input unchanged when there is nothing to correct.
 */
export function applySite(data: Forecast, site: Site, cfg: ScoringConfig = scoringConfig): Forecast {
    const c = cfg.site;
    const shiftC = altitudeShift(data.elevation, site.altitude, cfg);
    const gain = site.aspect === 'none' ? 0 : c.sunGainC[site.aspect];
    if (!shiftC && !gain) return { ...data, site: { ...site, shiftC: 0 } };

    const h = data.hourly;
    const sunny = gain ? sunHours(h, site.aspect, cfg) : [];
    const temp = h.temp.map((v, i) => {
        if (!isNum(v)) return v;
        const cloud = h.cloud?.[i];
        const sun = sunny[i] ? gain * (1 - (isNum(cloud) ? cloud : 50) / 100) : 0;
        return v + shiftC + sun;
    });

    // Re-split precipitation where the altitude shift (not the sun) moves the air across the snow line.
    let rain = h.rain;
    let snowfall = h.snowfall;
    if (shiftC && rain && snowfall) {
        rain = [...rain];
        snowfall = [...snowfall];
        h.temp.forEach((v, i) => {
            if (!isNum(v)) return;
            const air = v + shiftC;
            const r = rain![i];
            const s = snowfall![i];
            if (air <= c.rainToSnowC && isNum(r) && r > 0) {
                snowfall![i] = (isNum(s) ? s : 0) + r * c.snowCmPerMm;
                rain![i] = 0;
            } else if (air >= c.snowToRainC && isNum(s) && s > 0) {
                rain![i] = (isNum(r) ? r : 0) + s / c.snowCmPerMm;
                snowfall![i] = 0;
            }
        });
    }

    const daily = data.daily && {
        time: data.daily.time,
        mean: data.daily.mean.map(v => (isNum(v) ? v + shiftC : v)),
    };
    return { ...data, hourly: { ...h, temp, rain, snowfall }, daily, site: { ...site, shiftC } };
}

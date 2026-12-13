import type { Forecast } from '../types/weather';
import { scoringConfig, type ScoringConfig } from './scoring-config';
import { todayOf } from '../utils/series';

export type HourQuality = 'good' | 'fair' | 'bad';

/** What spoils an hour, in order of severity. */
export type HourCause = 'cooling' | 'rain' | 'snow' | 'wind' | 'sun' | 'warm' | 'cold';

/** One thing that spoils an hour, with how much. */
export interface HourIssue {
    cause: HourCause;
    quality: Exclude<HourQuality, 'good'>;
}

/** The hour's weather, shown when the user taps it to see why it is rated so. */
export interface HourWeatherShown {
    rain: number;
    snow: number;
    /** Max of wind and gusts (km/h). */
    wind: number;
    /** Cloud cover (%), null if unknown. */
    cloud: number | null;
    /** °C/h over the last 3 h, positive = cooling. */
    coolingRate: number;
}

export interface HourSlot {
    hour: number;
    temp: number | null;
    quality: HourQuality;
    /** Main reason when the hour is not good. */
    cause: HourCause | null;
    /** Every reason, worst first (empty when the hour is good). */
    issues: HourIssue[];
    weather: HourWeatherShown;
    /** Already over. */
    past: boolean;
}

/** Why the window is marginal or missing. */
export type WindowReason = HourCause | 'over';

export interface BestWindow {
    date: string;
    /** Daylight hours of the day. */
    hours: HourSlot[];
    /** Suggested window [start, end) in local hours, null when none. */
    start: number | null;
    end: number | null;
    quality: 'good' | 'fair' | 'none';
    /** Set for 'fair' and 'none'. */
    reason: WindowReason | null;
    /** Temperature range inside the window (°C). */
    minC: number | null;
    maxC: number | null;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export interface HourWeather {
    temp: number | null;
    rain: number;
    snow: number;
    /** Max of wind and gusts (km/h). */
    wind: number;
    /** Clear sky (cloud cover ≤ sunCloudMax). */
    clear: boolean;
    /** Cooling rate over the last 3 h (°C/h, positive = cooling). */
    coolingRate: number;
}

/**
 * Everything that spoils one daylight hour, worst first. Bad: rapid cooling (collapse risk), rain, too warm,
 * storm wind. Fair: wet (just above 0 °C), snowing, windy, direct sun on ice close to 0 °C, or very cold
 * (brittle). When the icefall's aspect is known, the sun is already in the corrected temperature, so it is
 * not counted twice.
 */
export function hourIssues(x: HourWeather, aspectKnown: boolean, cfg: ScoringConfig = scoringConfig): HourIssue[] {
    const w = cfg.window;
    if (x.temp === null) return [];
    const out: HourIssue[] = [];
    const add = (cause: HourCause, quality: HourIssue['quality']) => out.push({ cause, quality });
    if (x.coolingRate >= w.coolingRateCH) add('cooling', 'bad');
    if (x.rain >= w.rainMm) add('rain', 'bad');
    if (x.temp > w.fairMax) add('warm', 'bad');
    if (x.wind >= w.windBad) add('wind', 'bad');
    if (x.temp > w.goodMax && x.temp <= w.fairMax) add('warm', 'fair');
    if (x.snow >= w.snowCmH) add('snow', 'fair');
    if (x.wind >= w.windFair && x.wind < w.windBad) add('wind', 'fair');
    if (!aspectKnown && x.clear && x.temp > w.sunTempMin) add('sun', 'fair');
    if (x.temp < w.brittleMin) add('cold', 'fair');
    return out;
}

/** Quality of one daylight hour and its main cause (the worst issue). */
function rate(x: HourWeather, aspectKnown: boolean, cfg: ScoringConfig) {
    const issues = hourIssues(x, aspectKnown, cfg);
    const quality: HourQuality = x.temp === null ? 'bad' : (issues[0]?.quality ?? 'good');
    return { quality, cause: issues[0]?.cause ?? null, issues };
}

/** Most frequent cause among the slots (null if none). */
function mainCause(slots: HourSlot[]): HourCause | null {
    const count = new Map<HourCause, number>();
    slots.forEach(s => s.cause && count.set(s.cause, (count.get(s.cause) ?? 0) + 1));
    return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** Longest run of upcoming, consecutive hours whose quality is in `accept`. */
function longestRun(slots: HourSlot[], accept: HourQuality[]): [number, number] | null {
    const usable = (s: HourSlot | undefined) => !!s && !s.past && accept.includes(s.quality);
    let best: [number, number] | null = null;
    let start = -1;
    for (let i = 0; i <= slots.length; i++) {
        const contiguous = start < 0 || slots[i - 1]?.hour === (slots[i]?.hour ?? -1) - 1;
        if (usable(slots[i]) && contiguous) {
            if (start < 0) start = i;
            continue;
        }
        if (start >= 0 && (!best || i - start > best[1] - best[0])) best = [start, i];
        start = usable(slots[i]) ? i : -1; // a gap in the hours starts a new run here
    }
    return best;
}

/**
 * Best hours to climb on the data's "today" (shift `nowIso` to analyse another day): daylight hours with the
 * ice in its usual climbable range (just below 0 to ≈ −12 °C), no rain, little wind or snow, no sun on ice
 * close to 0 °C. Uses the site-corrected temperatures, so a sunny south face loses its warm midday hours.
 */
export function bestWindow(data: Forecast, cfg: ScoringConfig = scoringConfig): BestWindow | null {
    const h = data.hourly;
    const date = todayOf(data);
    const nowHour = data.nowIso.slice(0, 13);
    const aspectKnown = !!data.site && data.site.aspect !== 'none';
    const val = (arr: (number | null)[] | undefined, i: number) => (isNum(arr?.[i]) ? (arr![i] as number) : 0);
    const hours: HourSlot[] = h.time.flatMap((time, i) => {
        if (time.slice(0, 10) !== date) return [];
        const hour = Number(time.slice(11, 13));
        const flag = h.isDay?.[i];
        const isDay = isNum(flag) ? flag > 0 : hour >= cfg.site.dayFrom && hour < cfg.site.dayTo;
        if (!isDay) return [];
        const temp = isNum(h.temp[i]) ? (h.temp[i] as number) : null;
        const cloud = h.cloud?.[i];
        const weather: HourWeather = {
            temp,
            rain: val(h.rain, i),
            snow: val(h.snowfall, i),
            wind: Math.max(val(h.wind, i), val(h.gust, i)),
            clear: isNum(cloud) && cloud <= cfg.window.sunCloudMax,
            coolingRate: isNum(h.temp[i - 3]) && temp !== null ? ((h.temp[i - 3] as number) - temp) / 3 : 0,
        };
        const shown: HourWeatherShown = {
            rain: weather.rain,
            snow: weather.snow,
            wind: weather.wind,
            cloud: isNum(cloud) ? cloud : null,
            coolingRate: weather.coolingRate,
        };
        return [{ hour, temp, ...rate(weather, aspectKnown, cfg), weather: shown, past: time < nowHour }];
    });
    if (!hours.length) return null;

    const result = (q: BestWindow['quality'], run: [number, number] | null, reason: WindowReason | null) => {
        const temps = run
            ? (hours
                  .slice(run[0], run[1])
                  .map(s => s.temp)
                  .filter(isNum) as number[])
            : [];
        return {
            date,
            hours,
            start: run ? hours[run[0]].hour : null,
            end: run ? hours[run[1] - 1].hour + 1 : null,
            quality: q,
            reason,
            minC: temps.length ? Math.min(...temps) : null,
            maxC: temps.length ? Math.max(...temps) : null,
        };
    };

    if (hours.every(s => s.past)) return result('none', null, 'over');

    const good = longestRun(hours, ['good']);
    if (good && good[1] - good[0] >= cfg.window.minHours) return result('good', good, null);

    const fair = longestRun(hours, ['good', 'fair']);
    if (fair && fair[1] - fair[0] >= cfg.window.minHours) {
        return result('fair', fair, mainCause(hours.slice(fair[0], fair[1])));
    }
    const upcoming = hours.filter(s => !s.past);
    return result('none', null, mainCause(upcoming.filter(s => s.quality === 'bad')) ?? mainCause(upcoming));
}

import type { Forecast } from '../types/weather';
import type { TodayKey, TodayScore } from '../types/scoring';
import { scoringConfig, type ScoringConfig } from './scoring-config';
import { mean, todayOf } from '../utils/series';
import { clamp } from '../utils/temperature';

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * Wind chill (°C), Environment Canada / US NWS formula (2001), valid for T ≤ 10 °C and V ≥ 4.8 km/h;
 * the air temperature otherwise.
 */
export function windChill(tempC: number, windKmh: number): number {
    if (tempC > 10 || windKmh < 4.8) return tempC;
    const v = windKmh ** 0.16;
    return 13.12 + 0.6215 * tempC - 11.37 * v + 0.3965 * tempC * v;
}

/** Points lost for a value, from steps [threshold, points] sorted by increasing threshold. */
const stepPts = (value: number, steps: [number, number][]) =>
    steps.reduce((pts, [threshold, p]) => (value >= threshold ? p : pts), 0);

/**
 * Score (0-100) of the WEATHER for the climbers on the day, over daylight hours: 100 minus penalties for rain,
 * falling snow, wind, wind chill, meltwater (above 0 °C) and an overcast sky. The state of the ice is the job
 * of the overall score and of the ice type.
 */
export function scoreToday(data: Forecast, cfg: ScoringConfig = scoringConfig): TodayScore {
    const c = cfg.today;
    const date = todayOf(data);
    const h = data.hourly;
    const idx = h.time.flatMap((time, i) => {
        if (time.slice(0, 10) !== date || !isNum(h.temp[i])) return [];
        const flag = h.isDay?.[i];
        const hour = Number(time.slice(11, 13));
        const day = isNum(flag) ? flag > 0 : hour >= cfg.site.dayFrom && hour < cfg.site.dayTo;
        return day ? [i] : [];
    });
    if (!idx.length) return { score: null, factors: [], date };

    const val = (arr: (number | null)[] | undefined, i: number) => (isNum(arr?.[i]) ? (arr![i] as number) : 0);
    const temps = idx.map(i => h.temp[i] as number);
    const wind = idx.map(i => Math.max(val(h.wind, i), c.gustFactor * val(h.gust, i)));
    const rain = idx.reduce((s, i) => s + val(h.rain, i), 0);
    const snow = idx.reduce((s, i) => s + val(h.snowfall, i), 0);
    const maxWind = Math.max(...wind);
    const chill = Math.min(...idx.map((i, k) => windChill(temps[k], val(h.wind, i))));
    const maxT = Math.max(...temps);
    const cloud = mean(idx.map(i => h.cloud?.[i]).filter(isNum) as number[]);

    const factors: TodayScore['factors'] = [];
    const add = (key: TodayKey, value: number, pts: number) => factors.push({ key, value, pts: -pts });
    add('rain', rain, rain >= c.rainMinMm ? Math.min(c.rainMax, c.rainPerMm * rain) : 0);
    add('snow', snow, stepPts(snow, c.snowSteps));
    add('wind', maxWind, stepPts(maxWind, c.windSteps));
    add('chill', chill, stepPts(-chill, c.chillSteps));
    add('melt', maxT, maxT > 0 ? Math.min(c.meltMax, c.meltPerDegree * maxT) : 0);
    if (cloud !== null) add('overcast', cloud, cloud >= c.overcastMin ? c.overcastPts : 0);

    const score = clamp(100 + factors.reduce((s, f) => s + f.pts, 0));
    return { score: Math.round(score), factors, date };
}

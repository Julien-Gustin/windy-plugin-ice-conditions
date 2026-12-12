import type { Forecast } from '../types/weather';
import type { TodayScore } from '../types/scoring';
import { scoringConfig, type ScoringConfig } from './scoring-config';
import { mean, todayOf } from '../utils/series';
import { clamp, toDailyStats } from '../utils/temperature';

/**
 * Score (0-100) of TODAY's conditions: share of freezing hours as the base, then penalties for warmth,
 * warm night, rain, heavy snow, wind and solar warming, or extreme cold (brittle ice).
 * Independent from the history / trend used by the overall score.
 */
export function scoreToday(data: Forecast, cfg: ScoringConfig = scoringConfig): TodayScore {
    const t = cfg.today;
    const date = todayOf(data);
    const day = toDailyStats(data.hourly).find(d => d.date === date);
    if (!day || !day.validHours) return { score: null, factors: [], date };

    const factors: TodayScore['factors'] = [];
    const coldShare = (100 * day.hoursBelow0) / day.validHours;
    factors.push({ key: 'cold', value: coldShare, pts: coldShare });
    const add = (key: TodayScore['factors'][number]['key'], value: number, pts: number) => {
        if (pts > 0) factors.push({ key, value, pts: -pts });
    };

    add('warm', day.max, day.max > 0 ? t.warmPerDegree * day.max : 0);
    add('warm-night', day.min, day.min > 0 ? t.warmNight : 0);
    add('rain', day.rainMm, Math.min(t.rainMax, t.rainPerMm * day.rainMm));
    add('snow', day.snowCm, day.snowCm >= t.snow[1] ? t.snowPts[1] : day.snowCm >= t.snow[0] ? t.snowPts[0] : 0);
    const w = Math.max(day.maxWind, day.maxGust);
    add('wind', w, w >= t.wind[1] ? t.windPts[1] : w >= t.wind[0] ? t.windPts[0] : 0);

    // Solar warming: clear sky by day with temperatures not far below 0.
    // When the icefall's aspect is known, the sun is already in the corrected temperatures (see applySite).
    const aspectKnown = !!data.site && data.site.aspect !== 'none';
    const cloud = data.hourly.time.flatMap((time, i) => {
        const value = data.hourly.cloud?.[i];
        const hour = Number(time.slice(11, 13));
        return time.slice(0, 10) === date && hour >= 9 && hour <= 17 && typeof value === 'number' ? [value] : [];
    });
    const meanCloud = mean(cloud);
    if (!aspectKnown && meanCloud !== null && meanCloud <= t.sunCloudMax && day.max > t.sunTempMin)
        add('sun', meanCloud, t.sunPts);

    add('brittle', day.max, day.max < t.brittleMax ? t.brittlePts : 0);
    add('very-cold', day.max, day.max < t.veryColdMax ? t.veryColdPts : 0);

    const score = clamp(factors.reduce((s, f) => s + f.pts, 0));
    return { score: Math.round(score), factors, date };
}

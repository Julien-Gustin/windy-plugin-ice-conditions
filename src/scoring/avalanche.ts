import type { AvalancheIndicator, Forecast } from '../types/weather';
import { scoringConfig, type ScoringConfig } from './scoring-config';
import { hasData, maxOf, nowIndex, slice, sum } from '../utils/series';

/**
 * Weather-based avalanche indicator (1–4): loading by new snow, wind, rain on snow and warming, from MODEL
 * data only. It is NOT the official avalanche bulletin.
 */
export function avalancheIndicator(data: Forecast, cfg: ScoringConfig = scoringConfig): AvalancheIndicator {
    const a = cfg.avalanche;
    const h = data.hourly;
    const now = nowIndex(data);
    const wind = maxOf(slice(h.wind, now - 24, now + 24)) ?? 0;
    if (!hasData(h.snowfall)) return { level: null, snow24Cm: 0, snow72Cm: 0, windKmh: wind, rainOnSnow: false };

    const snow24 = sum(slice(h.snowfall, now - 24, now + 24));
    const snow72 = sum(slice(h.snowfall, now - 72, now + 24));
    const rain = sum(slice(h.rain, now - 24, now + 24));
    const depthCm = (slice(h.snowDepth, now, now)[0] ?? 0) * 100;
    const maxT = maxOf(slice(h.temp, now - 24, now + 24)) ?? -Infinity;
    const rainOnSnow = rain >= a.rainOnSnowMm && Math.max(depthCm, snow72) >= a.rainOnSnowMinSnowCm;

    let points = 0;
    if (snow24 >= a.snow24[2]) points += 3;
    else if (snow24 >= a.snow24[1]) points += 2;
    else if (snow24 >= a.snow24[0]) points += 1;
    if (snow72 >= a.snow72) points += 1;
    if (wind >= a.windKmh && snow24 >= a.snow24[0]) points += 1;
    if (rainOnSnow) points += 2;
    if (maxT > 0 && depthCm >= a.warmSpikeSnowCm) points += 1;

    const [l2, l3, l4] = a.levels;
    const level = points >= l4 ? 4 : points >= l3 ? 3 : points >= l2 ? 2 : 1;
    return { level, snow24Cm: snow24, snow72Cm: snow72, windKmh: wind, rainOnSnow };
}

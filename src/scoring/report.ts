import type { Forecast, WeatherReport } from '../types/weather';
import { hasData, maxOf, nowIndex, slice, sum } from '../utils/series';

/** Direction at the windiest hour of [from, to]. */
function directionAtMax(data: Forecast, from: number, to: number): number | null {
    const { wind, windDir } = data.hourly;
    let best = -1;
    let dir: number | null = null;
    for (let i = Math.max(0, from); i <= Math.min(to, data.hourly.time.length - 1); i++) {
        const v = wind?.[i];
        const d = windDir?.[i];
        if (typeof v === 'number' && typeof d === 'number' && v > best) [best, dir] = [v, d];
    }
    return dir;
}

/** Snow (cm), rain (mm), wind and snow-depth summary: past = before now, next = from now on. */
export function buildReport(data: Forecast): WeatherReport {
    const h = data.hourly;
    const now = nowIndex(data);
    const last = h.time.length - 1;
    const depth = slice(h.snowDepth, Math.min(now, last), Math.min(now, last));
    return {
        snowPastCm: sum(slice(h.snowfall, 0, now - 1)),
        snowNextCm: sum(slice(h.snowfall, now, last)),
        rainPastMm: sum(slice(h.rain, 0, now - 1)),
        rainNextMm: sum(slice(h.rain, now, last)),
        maxWindKmh: maxOf(slice(h.wind, now, now + 47)) ?? 0,
        maxGustKmh: maxOf(slice(h.gust, now, now + 47)) ?? 0,
        maxWindDir: directionAtMax(data, now, now + 47),
        snowDepthCm: depth.length ? depth[0] * 100 : null,
        hasPrecipData: hasData(h.rain) || hasData(h.snowfall),
        hasWindData: hasData(h.wind) || hasData(h.gust),
    };
}

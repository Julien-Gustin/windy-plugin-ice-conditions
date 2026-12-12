import type { Forecast, HourlySeries } from '../types/weather';
import { addDays, todayOf } from '../utils/series';

/**
 * The part of the data the user chose to DISPLAY: `pastDays` before today and `forecastDays` from today.
 * Scores are always computed on the full data (fixed analysis windows); only charts and tables use this.
 */
export function displayWindow(data: Forecast, pastDays: number, forecastDays: number): Forecast {
    const today = todayOf(data);
    const from = `${addDays(today, -pastDays)}T00:00`;
    const to = `${addDays(today, forecastDays)}T00:00`;
    const keep = data.hourly.time.map(t => t >= from && t < to);
    const pick = <T>(arr: T[] | undefined) => arr?.filter((_, i) => keep[i]);
    const hourly: HourlySeries = {
        time: pick(data.hourly.time)!,
        temp: pick(data.hourly.temp)!,
        rain: pick(data.hourly.rain),
        snowfall: pick(data.hourly.snowfall),
        wind: pick(data.hourly.wind),
        gust: pick(data.hourly.gust),
        snowDepth: pick(data.hourly.snowDepth),
        cloud: pick(data.hourly.cloud),
        isDay: pick(data.hourly.isDay),
    };
    return { ...data, hourly };
}

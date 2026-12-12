import type { Forecast } from '../types/weather';
import { toDailyStats } from '../utils/temperature';
import { prevailingDirection, todayOf } from '../utils/series';

const DAY_MS = 86_400_000;

export interface DayRow {
    date: string;
    /** Days from today: negative = past, 0 = today. */
    offset: number;
    min: number;
    max: number;
    rainMm: number;
    snowCm: number;
    windKmh: number;
    gustKmh: number;
    /** Prevailing direction the wind comes from (°), null without data. */
    windDir: number | null;
}

/** One row per day of the series, for the day-by-day table. */
export function dailyRows(data: Forecast): DayRow[] {
    const today = todayOf(data);
    const h = data.hourly;
    return toDailyStats(h).map(d => {
        return {
            date: d.date,
            offset: Math.round((Date.parse(d.date) - Date.parse(today)) / DAY_MS),
            min: d.min,
            max: d.max,
            rainMm: d.rainMm,
            snowCm: d.snowCm,
            windKmh: d.maxWind,
            gustKmh: d.maxGust,
            windDir: prevailingDirection(
                h.time.map((t, i) => (t.slice(0, 10) === d.date ? (h.wind?.[i] ?? null) : null)),
                h.windDir ?? [],
            ),
        };
    });
}

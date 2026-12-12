import type { DayStats, Forecast } from '../types/weather';
import { mean, prevailingDirection, todayOf } from '../utils/series';
import { toDailyStats } from '../utils/temperature';

export type Trend = 'cooling' | 'warming' | 'stable';

export interface TodaySummary {
    min: number;
    max: number;
    freezingHours: number;
    hours: number;
    /** Mean daytime cloud cover (%), null without cloud data. */
    cloud: number | null;
    windMax: number;
    gustMax: number;
    /** Prevailing direction (°, from) over the day; null without data. */
    windDir: number | null;
    rainMm: number;
    snowCm: number;
}

export interface PeriodSummary {
    days: number;
    min: number;
    max: number;
    trend: Trend;
    rainMm: number;
    snowCm: number;
    /** Days whose maximum is above 0 °C. */
    thawDays: number;
}

export interface Bulletin {
    today: TodaySummary | null;
    /** The chosen history range. */
    past: PeriodSummary | null;
    /** The days after today inside the chosen forecast range. */
    upcoming: PeriodSummary | null;
}

/** Mean-temperature change (first → last day) under which the trend is called stable. */
const STABLE_BAND = 3;

function summarize(days: DayStats[]): PeriodSummary | null {
    if (!days.length) return null;
    const change = days[days.length - 1].mean - days[0].mean;
    return {
        days: days.length,
        min: Math.min(...days.map(d => d.min)),
        max: Math.max(...days.map(d => d.max)),
        trend: change >= STABLE_BAND ? 'warming' : change <= -STABLE_BAND ? 'cooling' : 'stable',
        rainMm: days.reduce((s, d) => s + d.rainMm, 0),
        snowCm: days.reduce((s, d) => s + d.snowCm, 0),
        thawDays: days.filter(d => d.max > 0).length,
    };
}

/** Plain-facts summary of today, the chosen past range and the coming days. */
export function buildBulletin(data: Forecast): Bulletin {
    const today = todayOf(data);
    const days = toDailyStats(data.hourly);
    const day = days.find(d => d.date === today);

    let todaySummary: TodaySummary | null = null;
    if (day) {
        const h = data.hourly;
        const daytimeCloud = h.time.flatMap((t, i) => {
            const c = h.cloud?.[i];
            const hour = Number(t.slice(11, 13));
            return t.slice(0, 10) === today && hour >= 9 && hour <= 17 && typeof c === 'number' ? [c] : [];
        });
        todaySummary = {
            min: day.min,
            max: day.max,
            freezingHours: day.hoursBelow0,
            hours: day.validHours,
            cloud: mean(daytimeCloud),
            windMax: day.maxWind,
            gustMax: day.maxGust,
            windDir: prevailingDirection(
                h.time.map((t, i) => (t.slice(0, 10) === today ? (h.wind?.[i] ?? null) : null)),
                h.windDir ?? [],
            ),
            rainMm: day.rainMm,
            snowCm: day.snowCm,
        };
    }
    return {
        today: todaySummary,
        past: summarize(days.filter(d => d.date < today)),
        upcoming: summarize(days.filter(d => d.date > today)),
    };
}

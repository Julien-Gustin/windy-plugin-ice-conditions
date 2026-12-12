import type { DayStats, HourlySeries } from '../types/weather';

export const clamp = (v: number, lo = 0, hi = 100): number => Math.min(hi, Math.max(lo, v));

const num = (v: number | null | undefined): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Group hourly data into daily stats; days with no valid temperature are skipped. */
export function toDailyStats(series: HourlySeries): DayStats[] {
    const byDay = new Map<string, number[]>();
    const rain = new Map<string, number>();
    const snow = new Map<string, number>();
    const wind = new Map<string, number>();
    const gust = new Map<string, number>();
    const add = (m: Map<string, number>, k: string, v: number | null, max = false) => {
        if (v === null) return;
        m.set(k, max ? Math.max(m.get(k) ?? 0, v) : (m.get(k) ?? 0) + v);
    };
    series.time.forEach((t, i) => {
        const day = t.slice(0, 10);
        if (!byDay.has(day)) byDay.set(day, []);
        const v = num(series.temp[i]);
        if (v !== null) byDay.get(day)!.push(v);
        add(rain, day, num(series.rain?.[i]));
        add(snow, day, num(series.snowfall?.[i]));
        add(wind, day, num(series.wind?.[i]), true);
        add(gust, day, num(series.gust?.[i]), true);
    });
    const out: DayStats[] = [];
    for (const [date, vals] of byDay) {
        if (!vals.length) continue;
        out.push({
            date,
            min: Math.min(...vals),
            max: Math.max(...vals),
            mean: vals.reduce((a, b) => a + b, 0) / vals.length,
            hoursBelow0: vals.filter(v => v < 0).length,
            hoursAbove0: vals.filter(v => v > 0).length,
            validHours: vals.length,
            rainMm: rain.get(date) ?? 0,
            snowCm: snow.get(date) ?? 0,
            maxWind: wind.get(date) ?? 0,
            maxGust: gust.get(date) ?? 0,
        });
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Net freezing potential (°C·day): running balance of daily means where freezing days add their degrees
 * below 0 and warm days remove their degrees above 0, never below zero. A thaw thus erases earlier cold.
 */
export function netFreezingPotential(dailyMeans: number[]): number {
    return dailyMeans.reduce((balance, t) => Math.max(0, balance - t), 0);
}

/** FDD = sum(max(0, -daily mean)) */
export const fdd = (days: DayStats[]): number => days.reduce((s, d) => s + Math.max(0, -d.mean), 0);

/** Freezing days (mean < 0) counted backwards from the last day. */
export function consecutiveFreezingDays(days: DayStats[]): number {
    let n = 0;
    for (let i = days.length - 1; i >= 0 && days[i].mean < 0; i--) n++;
    return n;
}

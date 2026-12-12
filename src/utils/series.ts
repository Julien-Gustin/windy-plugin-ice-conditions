import type { Forecast } from '../types/weather';

/** An hourly series with possible gaps. */
export type Series = (number | null)[] | undefined;

/** Valid numbers of `series` between hour indexes `from` and `to` (inclusive, clamped). */
export function slice(series: Series, from: number, to: number): number[] {
    if (!series) return [];
    const out: number[] = [];
    for (let i = Math.max(0, from); i <= Math.min(series.length - 1, to); i++) {
        const v = series[i];
        if (typeof v === 'number' && Number.isFinite(v)) out.push(v);
    }
    return out;
}

/** True if the series exists and holds at least one valid number. */
export const hasData = (series: Series): boolean => !!series && series.some(v => typeof v === 'number');

export const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);
export const mean = (values: number[]): number | null => (values.length ? sum(values) / values.length : null);
export const maxOf = (values: number[]): number | null => (values.length ? Math.max(...values) : null);

/** Add `n` days to a YYYY-MM-DD date. */
export const addDays = (date: string, n: number): string =>
    new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Index of the first hour at or after "now" (series length if none). */
export function nowIndex(data: Forecast): number {
    const i = data.hourly.time.findIndex(t => t >= data.nowIso);
    return i < 0 ? data.hourly.time.length : i;
}

/** Local date (YYYY-MM-DD) of "now" at the location. */
export const todayOf = (data: Forecast): string => data.nowIso.slice(0, 10);

/** The same data analysed from another day: offset 1 = from tomorrow 00:00 (0 returns the data unchanged). */
export const atDay = (data: Forecast, offset: number): Forecast =>
    offset ? { ...data, nowIso: `${addDays(todayOf(data), offset)}T00:00` } : data;

/** 8-point compass sector (0 = N, 1 = NE … 7 = NW) of a direction in degrees. */
export const compassIndex = (deg: number): number => Math.round((((deg % 360) + 360) % 360) / 45) % 8;

/**
 * Prevailing wind direction (°): vector mean weighted by speed, so 350° and 10° average to 0°, not 180°.
 * Null without direction data or when the wind is calm.
 */
export function prevailingDirection(speeds: (number | null)[], dirs: (number | null)[]): number | null {
    let x = 0;
    let y = 0;
    dirs.forEach((d, i) => {
        const v = speeds[i];
        if (typeof d !== 'number' || typeof v !== 'number') return;
        x += v * Math.sin((d * Math.PI) / 180);
        y += v * Math.cos((d * Math.PI) / 180);
    });
    if (Math.hypot(x, y) < 1e-6) return null;
    return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
}

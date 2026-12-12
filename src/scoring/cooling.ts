import type { Forecast } from '../types/weather';
import { scoringConfig, type ScoringConfig } from './scoring-config';
import { addDays, nowIndex, todayOf } from '../utils/series';

/**
 * A cooling that weakens the ice through thermal contraction:
 * - drastic: the air cools by ≥ 10 °C within 6 h, or the 24 h mean falls by ≥ 10 °C within a day, and it
 *   stays cold (contraction stresses, cracks; free-standing columns shorten and can collapse);
 * - progressive: a steady decline over several days into intense cold (less critical, ice still brittle).
 */
export interface CoolingEvent {
    kind: 'drastic' | 'progressive';
    /** Size of the fall (°C). */
    dropC: number;
    /** Duration of the fall (hours). */
    hours: number;
    /** Date (YYYY-MM-DD) when the fall ends. */
    date: string;
    /** Temperature reached (°C): hourly for a rapid fall, 24 h mean otherwise. */
    endC: number;
    /** The fall is forecast (after now). */
    future: boolean;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Mean of the 24 hours ending at each index; null when fewer than 18 valid hours. */
export function rolling24(temp: (number | null)[]): (number | null)[] {
    return temp.map((_, i) => {
        if (i < 23) return null;
        const vals = temp.slice(i - 23, i + 1).filter(isNum);
        return vals.length >= 18 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    });
}

/**
 * Detect the cooling that matters for the ice in the analysis window (history + forecast days).
 * Works on 24 h running means, so the diurnal cycle is ignored and a fall is measured whatever hour it starts.
 */
export function detectCooling(data: Forecast, cfg: ScoringConfig = scoringConfig): CoolingEvent | null {
    const c = cfg.cooling;
    const h = data.hourly;
    const today = todayOf(data);
    const from = `${addDays(today, -cfg.analysis.historyDays)}T00:00`;
    const to = `${addDays(today, cfg.analysis.forecastDays)}T00:00`;
    const r = rolling24(h.temp);
    const inWindow = (i: number) => h.time[i] >= from && h.time[i] < to;
    const now = Math.min(nowIndex(data), h.time.length - 1);
    const at = (i: number, dropC: number, hours: number, kind: CoolingEvent['kind']): CoolingEvent => ({
        kind,
        dropC,
        hours,
        date: h.time[i].slice(0, 10),
        endC: r[i]!,
        future: i > now,
    });

    const coldAfter = (i: number, max: number) => r.every((v, k) => k < i || !inWindow(k) || !isNum(v) || v <= max);

    // Drastic (1): rapid air cooling, hour by hour — Weiss et al. 2011 saw collapses after "several °C per hour
    // over several hours" (e.g. +6 → −9 °C in one night). Largest fall within `rapidHours`, then no thaw.
    let rapid: { i: number; drop: number; hours: number } | null = null;
    for (let i = 1; i < h.time.length; i++) {
        const end = h.temp[i];
        if (!inWindow(i) || !isNum(end) || end > c.rapidEndMax) continue;
        for (let k = 1; k <= c.rapidHours && i - k >= 0; k++) {
            const start = h.temp[i - k];
            if (isNum(start) && start - end >= c.rapidDropC && (!rapid || start - end > rapid.drop)) {
                rapid = { i, drop: start - end, hours: k };
            }
        }
    }
    // "No thaw afterwards" is judged on the 24 h means that no longer include the warm hours before the fall.
    if (rapid && coldAfter(rapid.i + 24, 0)) {
        return { ...at(rapid.i, rapid.drop, rapid.hours, 'drastic'), endC: h.temp[rapid.i] as number };
    }

    // Drastic (2): largest fall of the 24 h mean over 24 h, the cold then lasting to the end of the window
    let best: { i: number; drop: number } | null = null;
    for (let i = 24; i < h.time.length; i++) {
        const a = r[i - 24];
        const b = r[i];
        if (!inWindow(i) || !isNum(a) || !isNum(b)) continue;
        if (a - b >= c.drop24 && (!best || a - b > best.drop)) best = { i, drop: a - b };
    }
    if (best) {
        if (coldAfter(best.i, c.drasticAfterMax)) return at(best.i, best.drop, 24, 'drastic');
    }

    // Progressive: from the warmest 24 h mean of the last days to now (or to the end of the forecast)
    const lastIdx = h.time.reduce((last, _, i) => (inWindow(i) && isNum(r[i]) ? i : last), -1);
    for (const end of [now, lastIdx]) {
        const e = r[end];
        if (end < 0 || !isNum(e) || e > c.progressiveEndMax) continue;
        let peak = -1;
        for (let i = Math.max(0, end - c.progressiveLookbackDays * 24); i <= end - c.progressiveMinHours; i++) {
            if (isNum(r[i]) && (peak < 0 || r[i]! > r[peak]!)) peak = i;
        }
        if (peak >= 0 && r[peak]! - e >= c.progressiveMinDrop) return at(end, r[peak]! - e, end - peak, 'progressive');
    }
    return null;
}

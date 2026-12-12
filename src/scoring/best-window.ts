import type { Forecast } from '../types/weather';
import { scoringConfig, type ScoringConfig } from './scoring-config';
import { addDays, todayOf } from '../utils/series';

export type HourQuality = 'good' | 'fair' | 'bad';

export interface HourSlot {
    hour: number;
    temp: number | null;
    quality: HourQuality;
    /** Already over (today only). */
    past: boolean;
}

export interface BestWindow {
    date: string;
    /** 0 = today, 1 = tomorrow. */
    dayOffset: 0 | 1;
    /** Daylight hours of that day. */
    hours: HourSlot[];
    /** Suggested window [start, end) in local hours, null when none. */
    start: number | null;
    end: number | null;
    quality: 'good' | 'fair' | 'none';
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function quality(temp: number | null, rain: number, cfg: ScoringConfig): HourQuality {
    const w = cfg.window;
    if (temp === null || rain >= w.rainMm || temp > w.fairMax) return 'bad';
    if (temp > w.goodMax || temp < w.brittleMin) return 'fair';
    return 'good';
}

function daylightSlots(data: Forecast, date: string, cfg: ScoringConfig): HourSlot[] {
    const h = data.hourly;
    return h.time.flatMap((time, i) => {
        if (time.slice(0, 10) !== date) return [];
        const hour = Number(time.slice(11, 13));
        const flag = h.isDay?.[i];
        const isDay = isNum(flag) ? flag > 0 : hour >= cfg.site.dayFrom && hour < cfg.site.dayTo;
        if (!isDay) return [];
        const temp = isNum(h.temp[i]) ? (h.temp[i] as number) : null;
        const rain = h.rain?.[i];
        return [
            { hour, temp, quality: quality(temp, isNum(rain) ? rain : 0, cfg), past: time < data.nowIso.slice(0, 13) },
        ];
    });
}

/** Longest run of upcoming hours whose quality is in `accept`. */
function longestRun(slots: HourSlot[], accept: HourQuality[]): [number, number] | null {
    const usable = (s: HourSlot | undefined) => !!s && !s.past && accept.includes(s.quality);
    let best: [number, number] | null = null;
    let start = -1;
    for (let i = 0; i <= slots.length; i++) {
        const contiguous = start < 0 || slots[i - 1]?.hour === (slots[i]?.hour ?? -1) - 1;
        if (usable(slots[i]) && contiguous) {
            if (start < 0) start = i;
            continue;
        }
        if (start >= 0 && (!best || i - start > best[1] - best[0])) best = [start, i];
        start = usable(slots[i]) ? i : -1; // a gap in the hours starts a new run here
    }
    return best;
}

/**
 * Best hours to climb: daylight hours with the ice in its usual climbable range (just below 0 to ≈ −12 °C),
 * no rain. Uses the site-corrected temperatures, so a sunny south face loses its warm midday hours.
 * Shows tomorrow when today has too few daylight hours left.
 */
export function bestWindow(data: Forecast, cfg: ScoringConfig = scoringConfig): BestWindow | null {
    const today = todayOf(data);
    let dayOffset: 0 | 1 = 0;
    let hours = daylightSlots(data, today, cfg);
    if (hours.filter(s => !s.past).length < cfg.window.minHoursLeft) {
        dayOffset = 1;
        hours = daylightSlots(data, addDays(today, 1), cfg);
    }
    if (!hours.length) return null;
    const date = dayOffset ? addDays(today, 1) : today;

    for (const [accept, q] of [
        [['good'], 'good'],
        [['good', 'fair'], 'fair'],
    ] as [HourQuality[], 'good' | 'fair'][]) {
        const run = longestRun(hours, accept);
        if (run && run[1] - run[0] >= cfg.window.minHours) {
            return { date, dayOffset, hours, start: hours[run[0]].hour, end: hours[run[1] - 1].hour + 1, quality: q };
        }
    }
    return { date, dayOffset, hours, start: null, end: null, quality: 'none' };
}

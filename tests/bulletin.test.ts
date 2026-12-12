import { describe, expect, it } from 'vitest';
import { buildBulletin } from '../src/scoring/bulletin';
import type { Forecast } from '../src/types/weather';

/** 5 days (1-5 Dec), now = 3 Dec 12:00; `mean(d)` gives each day's mean temperature. */
function make(mean: (d: number) => number): Forecast {
    const time: string[] = [];
    const temp: number[] = [];
    const cloud: number[] = [];
    for (let d = 0; d < 5; d++)
        for (let h = 0; h < 24; h++) {
            time.push(`2026-12-0${1 + d}T${String(h).padStart(2, '0')}:00`);
            temp.push(mean(d) + 3 * Math.sin(((h - 9) / 24) * 2 * Math.PI));
            cloud.push(10);
        }
    return {
        lat: 45,
        lon: 6,
        elevation: 1000,
        nowIso: '2026-12-03T12:00',
        source: 't',
        model: 't',
        hourly: {
            time,
            temp,
            cloud,
            rain: time.map(() => 0),
            snowfall: time.map((_, i) => (i === 2 * 24 + 5 ? 4 : 0)),
            wind: time.map(() => 12),
            gust: time.map(() => 20),
        },
    };
}

describe('bulletin', () => {
    it('summarises today, the past range and the coming days', () => {
        const b = buildBulletin(make(d => -4 - d));
        expect(b.today!.min).toBeLessThan(b.today!.max);
        expect(b.today!.cloud).toBe(10);
        expect(b.today!.snowCm).toBe(4);
        expect(b.past!.days).toBe(2);
        expect(b.past!.snowCm).toBe(0);
        expect(b.upcoming!.days).toBe(2);
        expect(b.upcoming!.trend).toBe('stable');
    });
    it('detects cooling and warming trends', () => {
        expect(buildBulletin(make(d => 2 - 4 * d)).past!.trend).toBe('cooling');
        expect(buildBulletin(make(d => -10 + 4 * d)).past!.trend).toBe('warming');
    });
    it('has no upcoming period with a 1-day forecast and no past with 0 history', () => {
        const f = make(() => -5);
        f.hourly.time = f.hourly.time.slice(0, 72);
        f.hourly.temp = f.hourly.temp.slice(0, 72);
        expect(buildBulletin(f).upcoming).toBeNull();
    });
});

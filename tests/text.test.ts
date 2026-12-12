import { describe, expect, it } from 'vitest';
import { dictionaries, fill, num } from '../src/i18n';
import { dailyRows } from '../src/scoring/days';
import { compassIndex } from '../src/utils/series';

describe('i18n helpers', () => {
    it('formats numbers per language', () => {
        expect(num(dictionaries.fr, 3.5, 1)).toBe('3,5');
        expect(num(dictionaries.en, 3.5, 1)).toBe('3.5');
    });
    it('fills placeholders and keeps unknown ones', () => {
        expect(fill('{a} et {b}', { a: 1 })).toBe('1 et {b}');
    });
    it('every pattern and reason has a text in both languages', () => {
        for (const t of Object.values(dictionaries)) {
            expect(Object.keys(t.iceType.types).sort()).toEqual(Object.keys(t.advice.byType).sort());
        }
        expect(Object.keys(dictionaries.fr.iceType.types).sort()).toEqual(
            Object.keys(dictionaries.en.iceType.types).sort(),
        );
    });
});

describe('day by day', () => {
    it('gives one row per day with its offset from today and the prevailing wind', () => {
        const time: string[] = [];
        for (let d = 1; d <= 3; d++)
            for (let h = 0; h < 24; h++) time.push(`2026-12-0${d}T${String(h).padStart(2, '0')}:00`);
        const rows = dailyRows({
            lat: 45,
            lon: 6,
            elevation: 1000,
            nowIso: '2026-12-02T10:00',
            source: 't',
            model: 't',
            hourly: {
                time,
                temp: time.map((_, i) => (i < 24 ? -5 : 2)),
                rain: time.map((_, i) => (i >= 48 ? 0.5 : 0)),
                snowfall: time.map(() => 0),
                wind: time.map(() => 20),
                gust: time.map(() => 45),
                windDir: time.map(() => 310),
            },
        });
        expect(rows.map(r => r.offset)).toEqual([-1, 0, 1]);
        expect(rows[0].max).toBe(-5);
        expect(rows[2].rainMm).toBe(12);
        expect(rows[1].gustKmh).toBe(45);
        expect(dictionaries.fr.days.compass[compassIndex(rows[1].windDir!)]).toBe('NO');
    });
});

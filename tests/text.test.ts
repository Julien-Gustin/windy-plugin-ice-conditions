import { describe, expect, it } from 'vitest';
import { dictionaries, fill, num } from '../src/i18n';
import { bulletinLines } from '../src/ui/bulletin-text';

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

describe('bulletin text', () => {
    it('writes readable sentences in French', () => {
        const lines = bulletinLines(dictionaries.fr, {
            today: {
                min: -8.2,
                max: -2.4,
                freezingHours: 24,
                hours: 24,
                cloud: 10,
                windMax: 40,
                gustMax: 55,
                windDir: 310,
                rainMm: 0,
                snowCm: 3,
            },
            past: { days: 3, min: -9, max: 2, trend: 'cooling', rainMm: 1.25, snowCm: 0, thawDays: 1 },
            upcoming: null,
        });
        expect(lines).toEqual([
            'Aujourd’hui : de -8 à -2 °C, gel 24 h sur 24, ciel dégagé, vent fort (55 km/h, NO), neige 3 cm.',
            '3 derniers jours : de -9 à 2 °C, en refroidissement, pluie 1,3 mm, au-dessus de 0 °C 1 j.',
        ]);
    });
});

import { describe, expect, it } from 'vitest';
import { scoreIce } from '../src/scoring/ice-scoring';
import { netFreezingPotential } from '../src/utils/temperature';
import { fetchWeather, clearWeatherCache, setRetryDelays } from '../src/weather/open-meteo-client';
import type { Forecast } from '../src/types/weather';

setRetryDelays([0, 0]);

/** `days` days of hourly data at a constant daily mean (±3 °C), now = noon of day `today`. */
function make(means: number[], today: number): Forecast {
    const time: string[] = [];
    const temp: number[] = [];
    means.forEach((m, d) => {
        const date = new Date(Date.UTC(2026, 11, 1 + d)).toISOString().slice(0, 10);
        for (let h = 0; h < 24; h++) {
            time.push(`${date}T${String(h).padStart(2, '0')}:00`);
            temp.push(m + 3 * Math.sin(((h - 9) / 24) * 2 * Math.PI));
        }
    });
    const nowDate = new Date(Date.UTC(2026, 11, 1 + today)).toISOString().slice(0, 10);
    return {
        lat: 45,
        lon: 6,
        elevation: 1500,
        nowIso: `${nowDate}T12:00`,
        source: 't',
        model: 't',
        hourly: { time, temp },
    };
}

describe('net freezing potential', () => {
    it('adds degrees below 0, removes degrees above 0, never below zero', () => {
        expect(netFreezingPotential([-4, -6, -2])).toBe(12);
        expect(netFreezingPotential([-4, -6, 3])).toBe(7);
        expect(netFreezingPotential([-2, 10, -1])).toBe(1);
    });
});

describe('formation window', () => {
    it('does not depend on the displayed history range (fixed analysis window)', () => {
        const longer = scoreIce(make(Array(17).fill(-6), 14));
        const shorter = scoreIce(make(Array(10).fill(-6), 7));
        expect(longer.formation).toBe(shorter.formation);
        expect(longer.overall).toBe(shorter.overall);
        expect(longer.details.formation.days).toBe(7);
    });
    it('uses the 30-day daily series when present: a long cold season beats a short cold spell', () => {
        const short = make(Array(10).fill(-6), 7);
        const season = make(Array(10).fill(-6), 7);
        season.daily = {
            time: Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 10, 8 + i)).toISOString().slice(0, 10)),
            mean: Array(30).fill(-6),
        };
        const a = scoreIce(short).details.formation;
        const b = scoreIce(season).details.formation;
        expect(b.days).toBe(30);
        expect(b.freezingPotential).toBeGreaterThan(a.freezingPotential);
        expect(b.fddPts).toBeGreaterThan(a.fddPts);
    });
    it('a thaw inside the window erases earlier cold', () => {
        const f = make(Array(10).fill(-6), 7);
        f.daily = {
            time: [
                '2026-11-28',
                '2026-11-29',
                '2026-11-30',
                '2026-12-01',
                '2026-12-02',
                '2026-12-03',
                '2026-12-04',
                '2026-12-05',
                '2026-12-06',
                '2026-12-07',
            ],
            mean: [-8, -8, -8, -8, 12, 12, -2, -2, -2, -2],
        };
        // 4 × 8 = 32, minus 2 × 12 = 8, then 4 × 2 = 16
        expect(scoreIce(f).details.formation.freezingPotential).toBe(16);
    });
});

describe('client: formation window request', () => {
    it('requests the daily means separately and attaches them', async () => {
        clearWeatherCache();
        const urls: string[] = [];
        const f = (async (u: string) => {
            urls.push(u);
            return new Response(
                JSON.stringify(
                    u.includes('daily=')
                        ? { daily: { time: ['2026-11-30', '2026-12-01'], temperature_2m_mean: [-5, -6] } }
                        : { hourly: { time: ['2026-12-01T00:00'], temperature_2m: [-3] } },
                ),
            );
        }) as unknown as typeof fetch;
        const r = await fetchWeather(
            45.5,
            6.5,
            { pastDays: 7, forecastDays: 3, model: 'best_match', seasonDays: 30 },
            f,
        );
        expect(urls.some(u => u.includes('daily=temperature_2m_mean') && u.includes('past_days=30'))).toBe(true);
        expect(r.daily?.mean).toEqual([-5, -6]);
    });
    it('a failing daily request does not break the hourly data', async () => {
        clearWeatherCache();
        const f = (async (u: string) =>
            u.includes('daily=')
                ? new Response('{}', { status: 400 })
                : new Response(
                      JSON.stringify({ hourly: { time: ['2026-12-01T00:00'], temperature_2m: [-3] } }),
                  )) as unknown as typeof fetch;
        const r = await fetchWeather(
            45.6,
            6.6,
            { pastDays: 7, forecastDays: 3, model: 'best_match', seasonDays: 30 },
            f,
        );
        expect(r.hourly.temp).toEqual([-3]);
        expect(r.daily).toBeUndefined();
    });
});

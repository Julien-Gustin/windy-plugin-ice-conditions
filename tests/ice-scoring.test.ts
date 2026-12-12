import { describe, it, expect } from 'vitest';
import { scoreIce } from '../src/scoring/ice-scoring';
import { fetchWeather, WeatherError, setRetryDelays } from '../src/weather/open-meteo-client';

setRetryDelays([0, 0]);
import { buildChart } from '../src/ui/chart';
import type { Forecast } from '../src/types/weather';

/** Build a synthetic dataset from daily [mean, amplitude] pairs; `today` = index of the first forecast day. */
function make(days: [number, number][], today: number, hole = false): Forecast {
    const time: string[] = [];
    const temp: (number | null)[] = [];
    days.forEach(([mean, amp], d) => {
        for (let h = 0; h < 24; h++) {
            time.push(`2026-12-${String(1 + d).padStart(2, '0')}T${String(h).padStart(2, '0')}:00`);
            temp.push(mean + amp * Math.sin(((h - 9) / 24) * 2 * Math.PI));
        }
    });
    if (hole) for (let i = 0; i < temp.length; i += 2) temp[i] = null;
    return {
        lat: 45,
        lon: 6,
        elevation: 1500,
        hourly: { time, temp },
        source: 't',
        model: 'test',
        nowIso: `2026-12-${String(1 + today).padStart(2, '0')}T12:00`,
    };
}
const rep = (m: number, a: number, n: number): [number, number][] => Array.from({ length: n }, () => [m, a]);

describe('scoring scenarios', () => {
    it('well below freezing for days → high score, stable cold', () => {
        const r = scoreIce(make(rep(-8, 3, 10), 3));
        expect(r.overall).toBeGreaterThan(75);
        expect(r.pattern).toBe('cold-stable');
        expect(r.thawRisk).toBeLessThan(10);
        expect(r.consecutiveFreezingDays).toBe(3); // completed days only
    });
    it('alternating freeze/thaw → mediocre', () => {
        const r = scoreIce(make(rep(0.5, 5, 10), 3));
        expect(r.overall).toBeLessThan(55);
        expect(r.thawRisk).toBeGreaterThan(40);
    });
    it('long freeze then sudden warming → thaw risk up, lower than steady cold', () => {
        const steady = scoreIce(make(rep(-8, 3, 10), 3));
        const r = scoreIce(make([...rep(-8, 3, 3), ...rep(6, 3, 7)], 3));
        expect(r.pattern).toBe('thaw-incoming');
        expect(r.thawRisk).toBeGreaterThan(50);
        expect(r.overall).toBeLessThan(steady.overall - 30);
    });
    it('consistently above freezing (mild) → prolonged thaw, very low', () => {
        const r = scoreIce(make(rep(3, 1.5, 10), 3));
        expect(r.pattern).toBe('prolonged-thaw');
        expect(r.overall).toBeLessThan(20);
        expect(r.thawRisk).toBeGreaterThanOrEqual(80);
    });
    it('10-15 °C days → no ice, score ≈ 0', () => {
        const r = scoreIce(make(rep(12, 4, 10), 3));
        expect(r.pattern).toBe('no-ice');
        expect(r.overall).toBeLessThanOrEqual(5);
        expect(r.thawRisk).toBeGreaterThanOrEqual(95);
    });
    it('freezing nights but thawing days → freeze/thaw cycle', () => {
        const r = scoreIce(make(rep(-1, 5, 10), 3));
        expect(r.pattern).toBe('freeze-thaw');
        expect(r.overall).toBeLessThanOrEqual(20);
    });
    it('cold with fresh snow → snow-covered; cold and totally dry → dried-out ice', () => {
        const snow = make(rep(-8, 3, 10), 3);
        snow.hourly.snowfall = snow.hourly.time.map((_, i) => (i > 3 * 24 && i < 3 * 24 + 10 ? 3 : 0));
        snow.hourly.rain = snow.hourly.time.map(() => 0);
        expect(scoreIce(snow).pattern).toBe('snow-covered');
        const dry = make(rep(-8, 3, 10), 3);
        dry.hourly.snowfall = dry.hourly.time.map(() => 0);
        dry.hourly.rain = dry.hourly.time.map(() => 0);
        expect(scoreIce(dry).pattern).toBe('dry-ice');
    });
    it('drastic cooling then intense cold → penalised vs. steady cold', () => {
        const r = scoreIce(
            make(
                [
                    [4, 2],
                    [3, 2],
                    [-12, 2],
                    [-15, 2],
                    [-14, 2],
                    [-15, 2],
                    [-14, 2],
                    [-15, 2],
                    [-14, 2],
                    [-15, 2],
                ],
                3,
            ),
        );
        const steady = scoreIce(make(rep(-8, 3, 10), 3));
        expect(r.pattern).toBe('sudden-cooling');
        expect(r.overall).toBeLessThan(steady.overall);
        expect(r.overall).toBeLessThanOrEqual(40);
        expect(r.details.overall.cap).toBe(40);
    });
    it('shock 3 days ago, frozen since → still capped (cold is not automatically good)', () => {
        const r = scoreIce(
            make(
                [
                    [5, 2],
                    [4, 2],
                    [-12, 2],
                    [-15, 2],
                    [-14, 2],
                    [-15, 2],
                    [-14, 2],
                    [-15, 2],
                    [-14, 2],
                    [-15, 2],
                ],
                6,
            ),
        );
        expect(r.pattern).toBe('sudden-cooling');
        expect(r.overall).toBeLessThanOrEqual(40);
    });
    it('stable around 0 → sorbet, capped', () => {
        const r = scoreIce(make(rep(-0.5, 1.5, 10), 3));
        expect(r.pattern).toBe('sorbet');
        expect(r.overall).toBeLessThanOrEqual(55);
    });
    it('progressive cooling into intense cold → progressive (Petzl), then brittle once the cold has settled', () => {
        const r = scoreIce(
            make(
                [
                    [1, 2],
                    [-3, 2],
                    [-6, 2],
                    [-10, 2],
                    [-13, 2],
                    [-14, 2],
                    [-14, 2],
                    [-14, 2],
                    [-14, 2],
                    [-14, 2],
                ],
                6,
            ),
        );
        expect(r.pattern).toBe('progressive-cooling');
        expect(r.cooling!.kind).toBe('progressive');
        expect(scoreIce(make(rep(-14, 2, 10), 6)).pattern).toBe('cold-brittle');
    });
    it('steady cooling over days (no shock, not yet intense) → progressive cooling', () => {
        const r = scoreIce(
            make(
                [
                    [1, 2],
                    [-1, 2],
                    [-3, 2],
                    [-5, 2],
                    [-7, 2],
                    [-8, 2],
                    [-8, 2],
                    [-8, 2],
                    [-8, 2],
                    [-8, 2],
                ],
                6,
            ),
        );
        expect(r.pattern).toBe('progressive-cooling');
    });
    it('cold history but rain now → never labelled stable cold; type agrees with the low score', () => {
        const d = make(rep(-8, 3, 10), 3);
        d.hourly.rain = d.hourly.time.map((_, i) => (i === 3 * 24 + 14 ? 4 : 0));
        const r = scoreIce(d);
        expect(r.decision.verdict).toBe('bail');
        expect(r.pattern).toBe('rain-wash');
        expect(r.thawRisk).toBeGreaterThanOrEqual(80);
        expect(r.overall).toBeLessThanOrEqual(20);
    });
    it('a day/night swing alone is not a drastic cooling', () => {
        const r = scoreIce(make(rep(-6, 8, 10), 3)); // ±8 °C swing, steady mean
        expect(r.decision.warnings.map(w => w.key)).not.toContain('cold-drop');
    });
    it('different history windows keep scores in range', () => {
        for (const n of [1, 3, 7]) {
            const r = scoreIce(make(rep(-6, 3, n + 7), n));
            for (const v of [r.overall, r.formation, r.preservation, r.thawRisk]) {
                expect(v).toBeGreaterThanOrEqual(0);
                expect(v).toBeLessThanOrEqual(100);
            }
            expect(r.history.length).toBe(n);
        }
    });
});

describe('robustness', () => {
    it('missing hours reduce confidence but still score', () => {
        const r = scoreIce(make(rep(-8, 3, 10), 3, true));
        expect(r.confidence).toBeCloseTo(0.5, 1);
        expect(r.overall).toBeGreaterThan(60);
    });
    it('empty data → insufficient', () => {
        const d = make(rep(-8, 3, 1), 0);
        d.hourly.temp = d.hourly.temp.map(() => null);
        const r = scoreIce(d);
        expect(r.pattern).toBe('insufficient-data');
        expect(r.confidence).toBe(0);
    });
    it('chart handles gaps and split', () => {
        const c = buildChart(make(rep(-3, 2, 5), 2, true));
        expect(c.historyPath.startsWith('M')).toBe(true);
        expect(c.forecastPath.length).toBeGreaterThan(0);
        expect(c.nowX).not.toBeNull();
    });
});

describe('open-meteo client retries', () => {
    it('retries on 429 then succeeds; reports rate-limit when it keeps failing', async () => {
        let n = 0;
        const flaky = (async () =>
            ++n < 3
                ? new Response('{}', { status: 429 })
                : new Response(
                      JSON.stringify({ hourly: { time: ['2026-12-01T00:00'], temperature_2m: [-1] } }),
                  )) as unknown as typeof fetch;
        const ok = await fetchWeather(50, 10, { pastDays: 3, forecastDays: 1, model: 'best_match' }, flaky);
        expect(ok.hourly.temp).toEqual([-1]);
        expect(n).toBe(3);
        const always = (async () => new Response('{}', { status: 429 })) as unknown as typeof fetch;
        await expect(
            fetchWeather(51, 11, { pastDays: 3, forecastDays: 1, model: 'best_match' }, always),
        ).rejects.toMatchObject({ code: 'rate-limit' });
    });
    it('does not retry a 400', async () => {
        let n = 0;
        const bad = (async () => {
            n++;
            return new Response('{}', { status: 400 });
        }) as unknown as typeof fetch;
        await expect(
            fetchWeather(52, 12, { pastDays: 3, forecastDays: 1, model: 'best_match' }, bad),
        ).rejects.toMatchObject({ code: 'http' });
        expect(n).toBe(1);
    });
});

describe('open-meteo client', () => {
    const ok = (body: unknown, status = 200) =>
        (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
    it('rejects invalid coordinates', async () => {
        await expect(
            fetchWeather(95, 0, { pastDays: 3, forecastDays: 7, model: 'best_match' }, ok({})),
        ).rejects.toMatchObject({ code: 'invalid-coords' });
        await expect(
            fetchWeather(NaN, 0, { pastDays: 3, forecastDays: 7, model: 'best_match' }, ok({})),
        ).rejects.toBeInstanceOf(WeatherError);
    });
    it('maps network failure', async () => {
        const f = (async () => {
            throw new Error('down');
        }) as unknown as typeof fetch;
        await expect(
            fetchWeather(45, 6, { pastDays: 3, forecastDays: 7, model: 'best_match' }, f),
        ).rejects.toMatchObject({ code: 'network' });
    });
    it('maps HTTP error and bad payload', async () => {
        await expect(
            fetchWeather(46, 7, { pastDays: 3, forecastDays: 7, model: 'best_match' }, ok({}, 500)),
        ).rejects.toMatchObject({ code: 'http' });
        await expect(
            fetchWeather(47, 8, { pastDays: 3, forecastDays: 7, model: 'best_match' }, ok({ hourly: {} })),
        ).rejects.toMatchObject({ code: 'bad-data' });
    });
    it('parses and caches a valid response', async () => {
        let calls = 0;
        const f = (async () => {
            calls++;
            return new Response(
                JSON.stringify({
                    elevation: 1200,
                    utc_offset_seconds: 3600,
                    hourly: { time: ['2026-12-01T00:00'], temperature_2m: [-3] },
                }),
            );
        }) as unknown as typeof fetch;
        const a = await fetchWeather(48, 9, { pastDays: 3, forecastDays: 7, model: 'best_match' }, f);
        await fetchWeather(48, 9, { pastDays: 3, forecastDays: 7, model: 'best_match' }, f);
        expect(a.elevation).toBe(1200);
        expect(calls).toBe(1);
    });
});

describe('cooling detection (hourly, Petzl curves)', () => {
    /** 4 mild days (+3 °C), then `curve(h)` for 72 h, then flat; now = `nowDay` noon. */
    function curve(fn: (h: number) => number, nowDay: number): Forecast {
        const time: string[] = [];
        const temp: number[] = [];
        for (let i = 0; i < 240; i++) {
            const h = i % 24;
            time.push(`2026-12-${String(1 + Math.floor(i / 24)).padStart(2, '0')}T${String(h).padStart(2, '0')}:00`);
            temp.push(i < 96 ? 3 + 2 * Math.sin(((h - 9) / 24) * 2 * Math.PI) : fn(Math.min(i - 96, 71)));
        }
        return {
            lat: 45,
            lon: 6,
            elevation: 1500,
            hourly: { time, temp },
            source: 't',
            model: 't',
            nowIso: `2026-12-${String(1 + nowDay).padStart(2, '0')}T12:00`,
        };
    }
    const progressive = (h: number) => 4 - (17 * h) / 60 + Math.sin(h / 3); // +4 → −13 over 2.5 days
    const drastic = (h: number) => (h < 14 ? 4 : h < 24 ? 4 - 2.2 * (h - 14) : -15 + 2 * Math.sin(h / 5)); // −22 °C in 10 h

    it('tells a progressive cooling from a drastic one', () => {
        for (const day of [6, 7, 8]) {
            expect(scoreIce(curve(progressive, day)).pattern).toBe('progressive-cooling');
            expect(scoreIce(curve(drastic, day)).pattern).toBe('sudden-cooling');
        }
    });

    it('detects a rapid night cooling (Weiss et al. 2011: +6 → −9 °C in one night)', () => {
        const night = (h: number) => (h < 18 ? 6 : h < 26 ? 6 - (15 * (h - 18)) / 8 : -9); // 15 °C in 8 h, then cold
        const r = scoreIce(curve(night, 7));
        expect(r.cooling!.kind).toBe('drastic');
        expect(r.cooling!.hours).toBeLessThanOrEqual(6);
        expect(r.pattern).toBe('sudden-cooling');
    });

    it('does not take a normal day/night cycle for a drastic cooling', () => {
        // −9 … −1 °C every day: 8 °C swings, cooling of ~1 °C/h in the evening
        expect(scoreIce(make(rep(-5, 4, 10), 6)).cooling?.kind).not.toBe('drastic');
    });

    it('reports the size of the fall and whether it is forecast', () => {
        const past = scoreIce(curve(drastic, 7)).cooling!;
        expect(past.dropC).toBeGreaterThanOrEqual(10);
        expect(past.hours).toBeLessThanOrEqual(6); // the hourly (rapid) criterion fires first
        expect(past.future).toBe(false);
        const ahead = scoreIce(curve(drastic, 4)).cooling!;
        expect(ahead.kind).toBe('drastic');
        expect(ahead.future).toBe(true);
    });
});

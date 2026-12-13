import { describe, it, expect } from 'vitest';
import { decide } from '../src/scoring/decision';
import { buildReport } from '../src/scoring/report';
import { avalancheIndicator } from '../src/scoring/avalanche';
import { scoreIce } from '../src/scoring/ice-scoring';
import { scoreToday, windChill } from '../src/scoring/today';
import { buildGrid } from '../src/map/grid';
import { colorAt, renderRaster, sample, smoothGrid } from '../src/map/raster';
import { fetchWeather, fetchWeatherGrid, setRetryDelays } from '../src/weather/open-meteo-client';
import type { Forecast } from '../src/types/weather';

/** 5 days (Dec 1-5), now = Dec 3 12:00. `tempFn(dayIdx, hour)`, plus optional extras per hour index. */
function make(
    tempFn: (d: number, h: number) => number,
    extra: Partial<Forecast['hourly']> = {},
    build?: (arr: Record<string, (number | null)[]>) => void,
): Forecast {
    const time: string[] = [];
    const temp: number[] = [];
    for (let d = 0; d < 5; d++)
        for (let h = 0; h < 24; h++) {
            time.push(`2026-12-0${1 + d}T${String(h).padStart(2, '0')}:00`);
            temp.push(tempFn(d, h));
        }
    const n = time.length;
    const arrs: Record<string, (number | null)[]> = {
        rain: Array(n).fill(0),
        snowfall: Array(n).fill(0),
        wind: Array(n).fill(5),
        gust: Array(n).fill(10),
        snowDepth: Array(n).fill(0),
    };
    build?.(arrs);
    return {
        lat: 45,
        lon: 6,
        elevation: 1000,
        nowIso: '2026-12-03T12:00',
        source: 't',
        model: 'test',
        hourly: { time, temp, ...(arrs as object), ...extra },
    };
}
const cold = () => -8;
const idx = (d: number, h: number) => d * 24 + h;

setRetryDelays([0, 0]);

describe('decision aid (flowchart)', () => {
    it('cold with some snow → normal caution', () => {
        const d = decide(make(cold, {}, a => (a.snowfall[idx(0, 5)] = 3)));
        expect(d.verdict).toBe('normal');
    });
    it('cold dry spell → consider (little water supply)', () => {
        const d = decide(make(cold));
        expect(d.consider.map(r => r.key)).toContain('dry');
    });
    it('rain at the site → bail', () => {
        const d = decide(make(cold, {}, a => (a.rain[idx(2, 20)] = 2)));
        expect(d.verdict).toBe('bail');
        expect(d.bail[0].key).toBe('rain');
    });
    it('warm night → bail; 3 days above +3 °C → bail, but not a stable ±1 °C (sorbet)', () => {
        expect(decide(make(() => 4)).bail.map(r => r.key)).toContain('overnight-warm');
        const w = decide(make((d, h) => (h >= 10 && h <= 16 ? 5 : -5)));
        expect(decide(make((d, h) => (h >= 10 && h <= 16 ? 1 : -3))).bail.map(r => r.key)).not.toContain('warm-days');
        expect(w.bail.map(r => r.key)).toContain('warm-days');
    });
    it('20F drop in 48 h → warning (conditional), verdict consider', () => {
        const d = decide(make((day, h) => (day < 2 ? -1 : -15)));
        expect(d.warnings.map(r => r.key)).toContain('cold-drop');
        expect(d.verdict).toBe('consider');
    });
    it('very cold → brittle + very-cold warning', () => {
        const d = decide(make(() => -20));
        expect(d.warnings.map(r => r.key)).toContain('very-cold');
        expect(d.consider.map(r => r.key)).toContain('brittle');
    });
    it('snow + wind and snow depth trigger consider', () => {
        const d = decide(
            make(cold, {}, a => {
                for (let i = idx(2, 0); i < idx(2, 6); i++) {
                    a.snowfall[i] = 3;
                    a.wind[i] = 40;
                }
                a.snowDepth[idx(2, 12)] = 0.4;
            }),
        );
        const keys = d.consider.map(r => r.key);
        expect(keys).toContain('avalanche-wind');
        expect(keys).toContain('snow-depth');
        expect(d.verdict).toBe('consider');
    });
    it('report sums snow (cm), rain (mm), wind', () => {
        const r = buildReport(
            make(cold, {}, a => {
                a.snowfall[idx(0, 5)] = 4;
                a.snowfall[idx(3, 5)] = 6;
                a.rain[idx(1, 5)] = 1.5;
                a.gust[idx(3, 0)] = 55;
            }),
        );
        expect(r.snowPastCm).toBe(4);
        expect(r.snowNextCm).toBe(6);
        expect(r.rainPastMm).toBe(1.5);
        expect(r.maxGustKmh).toBe(55);
        expect(r.hasPrecipData).toBe(true);
    });
    it('works without precip/wind series', () => {
        const f = make(cold);
        delete f.hourly.rain;
        delete f.hourly.snowfall;
        delete f.hourly.wind;
        delete f.hourly.gust;
        delete f.hourly.snowDepth;
        expect(buildReport(f).hasPrecipData).toBe(false);
        expect(decide(f).verdict).toBe('normal');
    });
    it('bail caps the overall score; stays ≤ steady cold', () => {
        const ok = scoreIce(make(cold));
        const bail = scoreIce(make(cold, {}, a => (a.rain[idx(2, 20)] = 5)));
        expect(bail.overall).toBeLessThanOrEqual(20);
        expect(ok.overall).toBeGreaterThan(bail.overall);
    });
});

describe('avalanche indicator', () => {
    it('low when dry, high with heavy snow + wind + rain on snow', () => {
        expect(avalancheIndicator(make(cold)).level).toBe(1);
        const heavy = avalancheIndicator(
            make(cold, {}, a => {
                for (let i = idx(2, 0); i < idx(2, 10); i++) {
                    a.snowfall[i] = 4;
                    a.wind[i] = 50;
                }
                a.rain[idx(2, 14)] = 3;
                a.snowDepth[idx(2, 12)] = 0.5;
            }),
        );
        expect(heavy.level).toBe(4);
        expect(heavy.rainOnSnow).toBe(true);
    });
    it('moderate with ~10 cm of fresh snow', () => {
        const m = avalancheIndicator(make(cold, {}, a => (a.snowfall[idx(2, 6)] = 10)));
        expect(m.level).toBe(2);
    });
    it('null without snow data', () => {
        const f = make(cold);
        delete f.hourly.snowfall;
        expect(avalancheIndicator(f).level).toBeNull();
    });
    it('report flags all-null series as no data', () => {
        const f = make(cold, { rain: Array(120).fill(null), snowfall: Array(120).fill(null) });
        expect(buildReport(f).hasPrecipData).toBe(false);
    });
});

describe('map grid', () => {
    it('limits cell count and aligns to the step', () => {
        const { step, cells } = buildGrid({ south: 45, west: 5.2, north: 47, east: 8.1 }, 100);
        expect(cells.length).toBeLessThanOrEqual(250);
        expect(cells.length).toBeGreaterThan(0);
        for (const c of cells) expect(Math.abs(c.south / step - Math.round(c.south / step))).toBeLessThan(1e-6);
    });
    it('uses ~1 km cells for a small viewport', () => {
        const { step } = buildGrid({ south: 45.9, west: 6.8, north: 46.0, east: 6.95 });
        expect(step).toBeLessThanOrEqual(0.02);
    });
    it('keeps a 64-point analysis under the rate limit and refines it when zooming in', () => {
        const valley = buildGrid({ south: 45.7, west: 6.5, north: 46.2, east: 7.3 }, 64); // phone, zoom ≈ 10
        const cirque = buildGrid({ south: 45.9, west: 6.85, north: 45.96, east: 6.95 }, 64); // zoom ≈ 13
        expect(valley.cells.length).toBeLessThanOrEqual(64);
        expect(cirque.cells.length).toBeLessThanOrEqual(64);
        expect(cirque.step).toBeLessThan(valley.step);
    });
    it('empty for degenerate bounds', () => {
        expect(buildGrid({ south: 1, west: 1, north: 1, east: 2 }).cells).toHaveLength(0);
    });
});

describe('client: model + multi-location', () => {
    const body = (t: number) => ({
        elevation: 900,
        utc_offset_seconds: 0,
        hourly: {
            time: ['2026-12-01T00:00'],
            temperature_2m: [t],
            rain: [0],
            snowfall: [1],
            wind_speed_10m: [5],
            wind_gusts_10m: [9],
            snow_depth: [0.1],
        },
    });
    it('sends the models parameter (except best_match) and caches per model', async () => {
        const urls: string[] = [];
        const f = (async (u: string) => {
            urls.push(u);
            return new Response(JSON.stringify(body(-2)));
        }) as unknown as typeof fetch;
        await fetchWeather(10, 10, { pastDays: 3, forecastDays: 1, model: 'best_match' }, f);
        await fetchWeather(10, 10, { pastDays: 3, forecastDays: 1, model: 'meteofrance_seamless' }, f);
        await fetchWeather(10, 10, { pastDays: 3, forecastDays: 1, model: 'meteofrance_seamless' }, f);
        expect(urls).toHaveLength(2);
        expect(urls[0]).not.toContain('models=');
        expect(urls[1]).toContain('models=meteofrance_seamless');
        expect(urls[1]).toContain('snowfall');
    });
    it('parses a batched response; failed points → null', async () => {
        const f = (async () => new Response(JSON.stringify([body(-1), { bad: true }]))) as unknown as typeof fetch;
        const r = await fetchWeatherGrid(
            [
                { lat: 20, lon: 20 },
                { lat: 21, lon: 21 },
            ],
            { pastDays: 3, forecastDays: 1, model: 'best_match' },
            f,
        );
        expect(r[0]?.hourly.snowfall).toEqual([1]);
        expect(r[1]).toBeNull();
    });
});

describe('smooth raster', () => {
    it('interpolates between cells and keeps gaps transparent', () => {
        const v = [0, 100, 0, 100];
        expect(sample(v, 2, 2, 0, 0.5)).toBeCloseTo(50);
        expect(sample([null, null, null, null], 2, 2, 0.3, 0.3)).toBeNull();
        const px = renderRaster({
            values: [0, 100, 0, 100],
            rows: 2,
            cols: 2,
            south: 45,
            west: 6,
            step: 0.01,
            width: 8,
            height: 8,
        });
        expect(px.length).toBe(8 * 8 * 4);
        expect(px[3]).toBeGreaterThan(0);
    });
    it('smooths a spike and colours continuously', () => {
        const s = smoothGrid([0, 0, 0, 0, 100, 0, 0, 0, 0], 3, 3, 1);
        expect(s[4]!).toBeLessThan(100);
        expect(colorAt(0)).toEqual([229, 57, 53]);
        expect(colorAt(100)).toEqual([67, 160, 71]);
    });
});

describe('auto model', () => {
    it('picks the finest model that answers and falls back to ECMWF', async () => {
        const { resolveModel, clearWeatherCache } = await import('../src/weather/open-meteo-client');
        clearWeatherCache();
        const t = Array(24).fill(1);
        const f1 = (async () =>
            new Response(
                JSON.stringify({
                    hourly: {
                        temperature_2m_icon_d2: t,
                        temperature_2m_ecmwf_ifs: t,
                        temperature_2m_meteoswiss_icon_ch1: Array(24).fill(null),
                    },
                }),
            )) as unknown as typeof fetch;
        expect(await resolveModel(46.1, 7.1, f1)).toBe('icon_d2');
        const f2 = (async () =>
            new Response(JSON.stringify({ hourly: { temperature_2m: t } }))) as unknown as typeof fetch;
        expect(await resolveModel(61.4, 8.3, f2)).toBe('ecmwf_ifs');
    });
});

describe("today's conditions score (weather for the climbers)", () => {
    it('a dry calm day scores high; rain, wind and falling snow lower it', () => {
        const good = scoreToday(make(cold));
        expect(good.score).toBeGreaterThan(90);
        expect(good.factors.every(f => f.pts === 0 || f.key === 'overcast')).toBe(true);
        const rain = scoreToday(make(cold, {}, a => (a.rain[idx(2, 14)] = 3)));
        expect(rain.score!).toBeLessThan(good.score! - 30);
        const windy = scoreToday(
            make(cold, {}, a => {
                a.wind[idx(2, 10)] = 70;
                a.snowfall[idx(2, 9)] = 12;
            }),
        );
        const lost = (key: string) => windy.factors.find(f => f.key === key)!.pts;
        expect(lost('wind')).toBeLessThan(0);
        expect(lost('snow')).toBeLessThan(0);
        expect(windy.score!).toBeLessThan(60);
    });
    it('penalises a frostbite wind chill, and dripping ice above 0 °C', () => {
        const chill = scoreToday(
            make(
                () => -20,
                {},
                a => a.wind.fill(30),
            ),
        );
        expect(chill.factors.find(f => f.key === 'chill')!.value).toBeLessThan(-28);
        expect(chill.factors.find(f => f.key === 'chill')!.pts).toBeLessThanOrEqual(-20);
        const warm = scoreToday(make((d, h) => (d === 2 ? 4 : -8)));
        expect(warm.factors.find(f => f.key === 'melt')!.pts).toBeLessThan(0);
    });
    it('no data → null', () => {
        const f = make(cold);
        f.nowIso = '2027-01-01T12:00';
        expect(scoreToday(f).score).toBeNull();
    });
    it('matches the Environment Canada wind chill table', () => {
        expect(windChill(-20, 30)).toBeCloseTo(-32.6, 0);
        expect(windChill(-10, 2)).toBe(-10);
    });
    it('is exposed on the global result and independent of the history', () => {
        const a = scoreIce(make(cold));
        const b = scoreIce(make((d, h) => (d < 2 ? 5 : -8)));
        expect(a.today.score).toBe(b.today.score);
    });
});

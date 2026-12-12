import { describe, expect, it } from 'vitest';
import { bestWindow } from '../src/scoring/best-window';
import { calibrate, type Observation } from '../src/scoring/calibration';
import { agreement, comparisonModels } from '../src/scoring/compare';
import { scoreIce } from '../src/scoring/ice-scoring';
import { scoringConfig, withFullPotential } from '../src/scoring/scoring-config';
import { altitudeShift, applySite, sunHours } from '../src/site/site';
import { newest, parseUserData, UserStore, type Backend } from '../src/storage/user-data';
import type { Forecast } from '../src/types/weather';

/** 3 days (1-3 Dec), daylight 8-16 h, now = 2 Dec `nowHour`; `temp(d, h)` gives the hourly temperature. */
function make(temp: (d: number, h: number) => number, nowHour = 6, opts: Partial<Forecast['hourly']> = {}): Forecast {
    const time: string[] = [];
    const t: number[] = [];
    for (let d = 0; d < 3; d++)
        for (let h = 0; h < 24; h++) {
            time.push(`2026-12-0${1 + d}T${String(h).padStart(2, '0')}:00`);
            t.push(temp(d, h));
        }
    return {
        lat: 45,
        lon: 6,
        elevation: 1000,
        nowIso: `2026-12-02T${String(nowHour).padStart(2, '0')}:00`,
        source: 't',
        model: 'm',
        hourly: {
            time,
            temp: t,
            cloud: time.map(() => 0),
            rain: time.map(() => 0),
            snowfall: time.map(() => 0),
            isDay: time.map(x => (Number(x.slice(11, 13)) >= 8 && Number(x.slice(11, 13)) < 17 ? 1 : 0)),
            ...opts,
        },
        daily: { time: ['2026-11-30'], mean: [-5] },
    };
}

describe('site correction', () => {
    it('cools 6.5 °C per km above the data point', () => {
        expect(altitudeShift(1000, 2000)).toBeCloseTo(-6.5);
        expect(altitudeShift(1000, null)).toBe(0);
        const out = applySite(
            make(() => 2),
            { altitude: 1500, aspect: 'none' },
        );
        expect(out.hourly.temp[0]).toBeCloseTo(2 - 3.25);
        expect(out.daily!.mean[0]).toBeCloseTo(-5 - 3.25);
        expect(out.site!.shiftC).toBeCloseTo(-3.25);
    });

    it('turns rain into snow when the icefall is above the snow line', () => {
        const rain = Array(72).fill(1);
        const out = applySite(
            make(() => 1, 6, { rain }),
            { altitude: 1500, aspect: 'none' },
        );
        expect(out.hourly.rain![0]).toBe(0);
        expect(out.hourly.snowfall![0]).toBeCloseTo(0.7);
    });

    it('warms sunny hours of a south face only, scaled by cloud cover', () => {
        const data = make(() => -3);
        const south = applySite(data, { altitude: null, aspect: 'S' });
        const north = applySite(data, { altitude: null, aspect: 'N' });
        const noon = 24 + 12;
        expect(south.hourly.temp[noon]).toBeCloseTo(-3 + scoringConfig.site.sunGainC.S);
        expect(south.hourly.temp[24 + 3]).toBe(-3); // night
        expect(north.hourly.temp[noon]).toBe(-3);
        const cloudy = applySite(
            make(() => -3, 6, { cloud: Array(72).fill(100) }),
            { altitude: null, aspect: 'S' },
        );
        expect(cloudy.hourly.temp[noon]).toBe(-3);
    });

    it('gives east faces the morning and west faces the afternoon', () => {
        const h = make(() => 0).hourly;
        const east = sunHours(h, 'E');
        const west = sunHours(h, 'W');
        expect(east[24 + 9]).toBe(true);
        expect(east[24 + 15]).toBe(false);
        expect(west[24 + 15]).toBe(true);
        expect(west[24 + 9]).toBe(false);
    });
});

describe('best window', () => {
    it('picks the cold daylight hours and avoids the warm afternoon', () => {
        // −4 °C until 11 h, then +2 °C
        const w = bestWindow(make((_, h) => (h < 11 ? -4 : 2)))!;
        expect(w.dayOffset).toBe(0);
        expect(w.quality).toBe('good');
        expect([w.start, w.end]).toEqual([8, 11]);
    });

    it('ignores hours already past and moves to tomorrow after dark', () => {
        expect(bestWindow(make(() => -4, 16))!.dayOffset).toBe(1);
        const w = bestWindow(make(() => -4, 10))!;
        expect(w.start).toBe(10);
    });

    it('reports no window when it rains all day', () => {
        const w = bestWindow(make(() => -2, 6, { rain: Array(72).fill(1) }))!;
        expect(w.quality).toBe('none');
        expect(w.start).toBeNull();
    });

    it('falls back to a marginal window around 0 °C', () => {
        const w = bestWindow(make(() => 0.5))!;
        expect(w.quality).toBe('fair');
    });
});

describe('model comparison', () => {
    const run = (model: string, overall: number) => ({ model, result: { overall } as ReturnType<typeof scoreIce> });

    it('measures reliability from the spread of scores', () => {
        expect(agreement([run('a', 60), run('b', 65)])!.reliability).toBe('high');
        expect(agreement([run('a', 60), run('b', 80)])!.reliability).toBe('medium');
        const low = agreement([run('a', 20), run('b', 70), run('c', 50)])!;
        expect(low.reliability).toBe('low');
        expect(low.spread).toBe(50);
        expect(agreement([run('a', 60)])).toBeNull();
    });

    it('never compares a model with itself', () => {
        expect(comparisonModels('ecmwf_ifs')).not.toContain('ecmwf_ifs');
        expect(comparisonModels('meteoswiss_icon_ch1')).toHaveLength(2);
    });
});

describe('calibration', () => {
    const obs = (ice: Observation['ice'], fp: number): Observation => ({
        id: String(fp),
        date: '2026-12-01',
        lat: 45,
        lon: 6,
        ice,
        freezingPotential: fp,
        overall: 50,
        pattern: 'cold-stable',
        model: 'm',
    });

    it('waits for enough good-ice reports', () => {
        expect(calibrate([obs('good', 80), obs('none', 10)])).toEqual({ status: 'pending', good: 1, needed: 3 });
    });

    it('uses the median freezing potential of good ice', () => {
        const c = calibrate([obs('good', 80), obs('good', 120), obs('good', 100), obs('wet', 300)]);
        expect(c).toEqual({ status: 'ready', value: 100, good: 3, current: 150 });
    });

    it('changes the formation score through the config', () => {
        const data = make(() => -5);
        const strict = scoreIce(data).formation;
        const lenient = scoreIce(data, withFullPotential(10)).formation;
        expect(lenient).toBeGreaterThan(strict);
    });
});

describe('user data', () => {
    const memory = (initial: string | null = null): Backend & { value: string | null } => {
        const b = {
            value: initial,
            read: async () => b.value,
            write: async (v: string) => {
                b.value = v;
            },
        };
        return b;
    };

    it('drops malformed content', () => {
        expect(parseUserData('{bad').favorites).toEqual([]);
        expect(parseUserData(JSON.stringify({ favorites: [{ lat: 1 }, null] })).favorites).toHaveLength(1);
    });

    it('keeps the newest copy and writes to both places', async () => {
        const local = memory(JSON.stringify({ favorites: [], updated: 1 }));
        const remote = memory(JSON.stringify({ favorites: [{ id: 'a', lat: 1, lon: 2 }], updated: 5 }));
        const store = new UserStore(local, async () => remote);
        expect((await store.load()).favorites).toHaveLength(1);
        await store.save({ useCalibration: true });
        expect(parseUserData(remote.value).useCalibration).toBe(true);
        expect(parseUserData(local.value).useCalibration).toBe(true);
        expect(newest(parseUserData(local.value), parseUserData(remote.value)).updated).toBeGreaterThan(5);
    });

    it('works offline', async () => {
        const local = memory();
        const store = new UserStore(local, async () => {
            throw new Error('offline');
        });
        await store.load();
        await store.save({ useCalibration: true });
        expect(parseUserData(local.value).useCalibration).toBe(true);
    });
});

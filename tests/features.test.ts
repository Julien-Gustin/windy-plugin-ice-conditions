import { describe, expect, it } from 'vitest';
import { bestWindow } from '../src/scoring/best-window';
import { agreement, comparisonModels } from '../src/scoring/compare';
import { scoreIce } from '../src/scoring/ice-scoring';
import { scoringConfig } from '../src/scoring/scoring-config';
import { altitudeShift, applySite, sunHours } from '../src/site/site';
import { newest, parseUserData, UserStore, type Backend } from '../src/storage/user-data';
import type { Forecast } from '../src/types/weather';
import { displayedPastFdd, displayWindow } from '../src/ui/display-window';
import { compassIndex, prevailingDirection } from '../src/utils/series';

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

describe('displayed past FDD', () => {
    it('follows the number of past days chosen', () => {
        // 1 Dec: −3 °C, 2 Dec (today): −10 °C
        const data = make(d => (d === 0 ? -3 : -10));
        expect(displayedPastFdd(displayWindow(data, 1, 1))).toBeCloseTo(3);
        expect(displayedPastFdd(displayWindow(data, 3, 1))).toBeCloseTo(3); // only 1 past day in the data
    });
});

describe('wind direction', () => {
    it('averages directions as vectors and names the sector', () => {
        expect(prevailingDirection([10, 10], [350, 10])).toBeCloseTo(0);
        expect(prevailingDirection([10, 30], [270, 0])).toBeCloseTo(341.6, 1); // mostly north, a bit west
        expect(prevailingDirection([0, 0], [90, 90])).toBeNull();
        expect([0, 44, 90, 200, 315, 359].map(compassIndex)).toEqual([0, 1, 2, 4, 7, 0]);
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
        await store.save({ favorites: [] });
        expect(parseUserData(remote.value).favorites).toEqual([]);
        expect(parseUserData(local.value).favorites).toEqual([]);
        expect(newest(parseUserData(local.value), parseUserData(remote.value)).updated).toBeGreaterThan(5);
    });

    it('works offline', async () => {
        const local = memory();
        const store = new UserStore(local, async () => {
            throw new Error('offline');
        });
        await store.load();
        await store.save({
            favorites: [{ id: 'a', name: 'A', lat: 1, lon: 2, site: { altitude: null, aspect: 'none' } }],
        });
        expect(parseUserData(local.value).favorites).toHaveLength(1);
    });
});

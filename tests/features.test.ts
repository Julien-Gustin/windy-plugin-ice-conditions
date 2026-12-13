import { describe, expect, it } from 'vitest';
import { bestWindow, hourIssues } from '../src/scoring/best-window';
import { agreement, comparisonModels } from '../src/scoring/compare';
import { scoreIce } from '../src/scoring/ice-scoring';
import { scoringConfig } from '../src/scoring/scoring-config';
import { altitudeShift, applySite, DEFAULT_SITE, sunHours } from '../src/site/site';
import { COGNE, withPresets } from '../src/storage/presets';
import { rankFavorites, topFavorites } from '../src/ui/favorites-rank';
import { newest, parseUserData, UserStore, type Backend } from '../src/storage/user-data';
import type { Forecast } from '../src/types/weather';
import { parseCoords, searchPlaces } from '../src/weather/geocoding';
import { displayedPastFdd, displayWindow } from '../src/ui/display-window';
import { atDay, compassIndex, prevailingDirection } from '../src/utils/series';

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

describe('place search', () => {
    it('reads typed coordinates', () => {
        expect(parseCoords('45.98, 6.93')).toEqual({ lat: 45.98, lon: 6.93 });
        expect(parseCoords('45,98; 6,93')).toEqual({ lat: 45.98, lon: 6.93 });
        expect(parseCoords('-12.5 130')).toEqual({ lat: -12.5, lon: 130 });
        expect(parseCoords('Argentière')).toBeNull();
        expect(parseCoords('95, 6')).toBeNull();
    });

    it('maps geocoding results', async () => {
        const fake = (async () =>
            new Response(
                JSON.stringify({
                    results: [
                        {
                            name: 'Argentière',
                            latitude: 45.98,
                            longitude: 6.93,
                            elevation: 1245,
                            admin1: 'Auvergne-Rhône-Alpes',
                            country: 'France',
                        },
                    ],
                }),
            )) as unknown as typeof fetch;
        const [p] = await searchPlaces('Argen', 'fr', fake);
        expect(p).toEqual({
            name: 'Argentière',
            detail: 'Auvergne-Rhône-Alpes, France',
            lat: 45.98,
            lon: 6.93,
            elevation: 1245,
        });
        expect(await searchPlaces('A', 'fr', fake)).toEqual([]);
    });
});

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
        expect(w.quality).toBe('good');
        expect([w.start, w.end]).toEqual([8, 11]);
        expect([w.minC, w.maxC]).toEqual([-4, -4]);
    });

    it('ignores hours already past, and says when the day is over', () => {
        expect(bestWindow(make(() => -4, 10))!.start).toBe(10);
        const over = bestWindow(make(() => -4, 18))!;
        expect([over.quality, over.reason]).toEqual(['none', 'over']);
    });

    it('analyses tomorrow when seen from tomorrow', () => {
        const w = bestWindow(
            atDay(
                make(() => -4, 18),
                1,
            ),
        )!;
        expect(w.date).toBe('2026-12-03');
        expect([w.start, w.end]).toEqual([8, 17]);
    });

    it('explains a missing or marginal window', () => {
        expect(bestWindow(make(() => -2, 6, { rain: Array(72).fill(1) }))!.reason).toBe('rain');
        expect(bestWindow(make(() => 3))!.reason).toBe('warm');
        const fair = bestWindow(make(() => 2))!;
        expect([fair.quality, fair.reason]).toEqual(['fair', 'warm']);
        expect(bestWindow(make(() => -15))!.reason).toBe('cold');
        expect(bestWindow(make(() => -1))!.reason).toBe('sun'); // clear sky on ice close to 0 °C
        expect(bestWindow(make(() => -2, 6, { wind: Array(72).fill(35) }))!.reason).toBe('wind');
    });

    it('rates stable ice around 0 °C as ideal under clouds (ductile, Weiss et al. 2011)', () => {
        const w = bestWindow(make(() => 0, 6, { cloud: Array(72).fill(90) }))!;
        expect(w.quality).toBe('good');
    });

    it('flags hours of rapid cooling', () => {
        // +4 °C until 11 h, then −3 °C per hour
        const w = bestWindow(make((_, h) => (h <= 11 ? 4 : 4 - 3 * (h - 11)), 6, { cloud: Array(72).fill(90) }))!;
        expect(w.hours.find(s => s.hour === 14)!.cause).toBe('cooling');
    });
});

describe('today / tomorrow', () => {
    it('scores tomorrow from its own conditions', () => {
        // freezing today, rain and +4 °C tomorrow
        const data = make((d, _) => (d === 2 ? 4 : -6), 10, {
            rain: Array.from({ length: 72 }, (_, i) => (i >= 48 ? 1 : 0)),
        });
        const today = scoreIce(data);
        const tomorrow = scoreIce(atDay(data, 1));
        expect(tomorrow.today.date).toBe('2026-12-03');
        expect(tomorrow.today.score!).toBeLessThan(today.today.score!);
    });
});

describe('model comparison', () => {
    const run = (model: string, overall: number, weather: number | null = 50) => ({
        model,
        result: { overall, today: { score: weather } } as ReturnType<typeof scoreIce>,
    });

    it('measures reliability from the spread of scores', () => {
        expect(agreement([run('a', 60), run('b', 65)])!.reliability).toBe('high');
        expect(agreement([run('a', 60), run('b', 80)])!.reliability).toBe('medium');
        const low = agreement([run('a', 20), run('b', 70), run('c', 50)])!;
        expect(low.reliability).toBe('low');
        expect(low.spread).toBe(50);
        expect(agreement([run('a', 60)])).toBeNull();
    });

    it('measures the weather agreement separately', () => {
        const a = agreement([run('a', 60, 90), run('b', 62, 40)])!;
        expect(a.reliability).toBe('high');
        expect(a.weather).toEqual({ spread: 50, reliability: 'low' });
        expect(agreement([run('a', 60, 90), run('b', 62, null)])!.weather).toBeNull();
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

describe('ready-made favourites', () => {
    it('adds the Cogne sectors once, keeps user favourites and never brings back a deleted one', () => {
        const mine = { id: 'x', name: 'Mine', lat: 46, lon: 7, site: DEFAULT_SITE };
        const first = withPresets({ favorites: [mine], presets: [], updated: 0 })!;
        expect(first.favorites[0]).toBe(mine);
        expect(first.favorites.length).toBe(1 + COGNE.favorites.length);
        expect(first.presets).toEqual([COGNE.id]);
        const deleted = { ...first, favorites: first.favorites.slice(0, 3) };
        expect(withPresets(deleted)).toBeNull();
    });

    it('only lists WI2 to WI4 icefalls, each sector placed around Cogne', () => {
        for (const f of COGNE.favorites) {
            expect(f.lat).toBeGreaterThan(45.5);
            expect(f.lat).toBeLessThan(45.65);
            expect(f.lon).toBeGreaterThan(7.3);
            expect(f.lon).toBeLessThan(7.45);
            for (const r of f.routes ?? []) expect(r).toMatch(/WI(2|2\+|3|3\+|4)$/);
        }
    });
});

describe('favourites ranking', () => {
    const fav = (id: string) => ({ id, name: id, lat: 45.6, lon: 7.4, site: DEFAULT_SITE });
    const favs = ['a', 'b', 'c', 'd'].map(fav);
    const scores = { a: { overall: 40, today: 90 }, b: { overall: 80, today: 50 }, c: { overall: 40, today: 95 } };

    it('ranks by ice score, then weather; loading ones last', () => {
        expect(rankFavorites(favs, scores).map(f => f.id)).toEqual(['b', 'c', 'a', 'd']);
    });

    it('shows the top ones and keeps the selected one visible', () => {
        const ranked = rankFavorites(favs, scores);
        expect(topFavorites(ranked, 2, null).map(f => f.id)).toEqual(['b', 'c']);
        expect(topFavorites(ranked, 2, 'd').map(f => f.id)).toEqual(['b', 'c', 'd']);
    });
});

describe('why an hour is rated so', () => {
    const hour = { temp: -3, rain: 0, snow: 0, wind: 5, clear: false, coolingRate: 0 };

    it('a good hour has no issue', () => {
        expect(hourIssues(hour, true)).toEqual([]);
    });

    it('lists every issue, worst first', () => {
        const issues = hourIssues({ ...hour, temp: 2, rain: 1, wind: 35, snow: 2 }, true);
        expect(issues).toEqual([
            { cause: 'rain', quality: 'bad' },
            { cause: 'warm', quality: 'fair' },
            { cause: 'snow', quality: 'fair' },
            { cause: 'wind', quality: 'fair' },
        ]);
    });

    it('a storm wind is bad, not also fair', () => {
        expect(hourIssues({ ...hour, wind: 60 }, true)).toEqual([{ cause: 'wind', quality: 'bad' }]);
    });
});

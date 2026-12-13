import type { Favorite, UserData } from './user-data';

/**
 * Ready-made favourites, added once to the user's list (deleting one later does not bring it back).
 *
 * Cogne (Aosta valley), icefalls graded WI2 to WI4, grouped by sector: the falls of one sector share the same
 * weather cell (≈ 1 km), so one favourite per sector gives the same answer as one per fall, for a fraction
 * of the Open-Meteo requests. `altitude` is the typical base of the falls, `aspect` the side they face.
 *
 * Sources: iceclimbingcogne.com Lillaz and Valnontey ice maps (names, grades, positions on the map, located
 * with OpenStreetMap place names) and camptocamp.org "Cascades de glace Cogne" (waypoint 717317: grades,
 * aspects, base altitudes, and the falls missing from those maps). Positions are approximate (± 500 m).
 */
export interface Preset {
    id: string;
    favorites: Omit<Favorite, 'id'>[];
}

const fall = (name: string, grade: string) => `${name} WI${grade}`;

export const COGNE: Preset = {
    id: 'cogne-wi2-4',
    favorites: [
        {
            name: 'Cogne · Lillaz village',
            lat: 45.5955,
            lon: 7.3985,
            site: { altitude: 1600, aspect: 'S' },
            routes: [fall('Cascade de Lillaz', '3+'), fall('Taverona', '3'), fall('Gulliver', '3+')],
        },
        {
            name: 'Cogne · Valeille rive gauche (bas)',
            lat: 45.568,
            lon: 7.382,
            site: { altitude: 1750, aspect: 'E' },
            routes: [
                fall('Tuborg', '4'),
                fall('Il Mistomane', '4'),
                fall('Chandelle Levure', '2'),
                fall('Fenilia', '2'),
                fall('Per un amico', '3'),
                fall('Vertigine di porcellana', '4'),
                fall('Traffic', '3+'),
                fall('Gran Val', '3'),
                fall('Vello di cinghiale', '3'),
                fall('Pagine di gloria', '3'),
                fall('Isabella', '2'),
            ],
        },
        {
            name: 'Cogne · Valeille rive gauche (haut)',
            lat: 45.5375,
            lon: 7.378,
            site: { altitude: 2100, aspect: 'E' },
            routes: [
                fall('Gianduiotto by night', '3+'),
                fall('Pareri contrastanti', '4'),
                fall('La risposta', '4'),
                fall('Anick', '4'),
                fall('Athna', '4'),
                fall('Equilibri solari', '3+'),
                fall('Sottigliezze vetrate', '4'),
                fall('Coco Chanel', '4'),
                fall('Baltica', '4'),
                fall('Budello di mambo', '4'),
                fall('Ala di gelo', '4'),
                fall('Frigida', '3'),
            ],
        },
        {
            name: 'Cogne · Valeille rive droite (Loie)',
            lat: 45.5854,
            lon: 7.4063,
            site: { altitude: 1700, aspect: 'W' },
            routes: [
                fall('Hard ice in the rock', '4'),
                fall('Pattinaggio artistico', '3'),
                fall('Negative feeling', '4'),
                fall('Tutto relativo', '4'),
                fall('Cristal Giusi', '3'),
                fall('Eau des cristaux', '4'),
                fall('Lillaz gully', '4'),
                fall('Ibex gully', '4'),
                fall('Loie', '3'),
                fall('Prima', '2'),
            ],
        },
        {
            name: 'Cogne · Valeille (alpage 1892)',
            lat: 45.5532,
            lon: 7.4039,
            site: { altitude: 1950, aspect: 'W' },
            routes: [fall('Arolla', '2'), fall('Les piolets disparus', '2')],
        },
        {
            name: 'Cogne · Valeille fond (Arolla)',
            lat: 45.5284,
            lon: 7.3966,
            site: { altitude: 2300, aspect: 'none' },
            routes: [
                fall('Ricomincio da cento', '3'),
                fall('Dai che ce la fai', '2'),
                fall('La storia finita', '2'),
                fall('La clessidra dei Celsius', '3'),
                fall('Ayve Dzalaie', '2'),
                fall('100 gelato di stagione', '2'),
                fall('Il grande Calimero', '4'),
                fall('Grazie Albino', '2'),
                fall('Piccola Lella', '2'),
            ],
        },
        {
            name: 'Cogne · Valnontey Leutta',
            lat: 45.582,
            lon: 7.332,
            site: { altitude: 1700, aspect: 'E' },
            routes: [fall('Lauson', '3'), fall('Ingegneria', '3+'), fall('Thoule', '3+'), fall('Thoulette', '4')],
        },
        {
            name: 'Cogne · Valnontey Pra-Su-Pia – Vermiana',
            lat: 45.5728,
            lon: 7.326,
            site: { altitude: 1750, aspect: 'E' },
            routes: [
                fall('Non finisce mai', '2+'),
                fall('Crollo di un mito', '3'),
                fall('Valmiana', '3'),
                fall('Vivi gully', '3'),
                fall('Sentiero dei Trol', '3'),
                fall('Vivivoom', '3'),
            ],
        },
        {
            name: 'Cogne · Valnontey Grand Val',
            lat: 45.557,
            lon: 7.324,
            site: { altitude: 1800, aspect: 'E' },
            routes: [fall('Benedetto virus', '3'), fall('Gran Val', '3+'), fall('Ghost gully (≈ 2400 m)', '3+')],
        },
        {
            name: 'Cogne · Valnontey Money',
            lat: 45.546,
            lon: 7.325,
            site: { altitude: 1800, aspect: 'W' },
            routes: [
                fall('Dedica per Sara', '2+'),
                fall('Voglia di tenerezza', '3'),
                fall('Sweet Valentina', '3+'),
                fall('Rassegnazione', '3'),
                fall('Pazienza', '2'),
                fall('Coupé Money', '3+'),
                fall('Mistiria', '3'),
                fall('Fallo di Plutone', '3+'),
                fall('Fiumana di Money', '2+'),
                fall('Flash estivo', '3'),
                fall('Colonato centrale', '3+'),
                fall('Acheronte', '3+'),
            ],
        },
        {
            name: 'Cogne · Valnontey Patri',
            lat: 45.553,
            lon: 7.332,
            site: { altitude: 2000, aspect: 'W' },
            routes: [fall('Patri classica', '4')],
        },
        {
            name: 'Cogne · Valnontey Grèndzetta',
            lat: 45.58,
            lon: 7.3412,
            site: { altitude: 1800, aspect: 'W' },
            routes: [fall('Era glaciale', '4'), fall('Era mio padre', '4')],
        },
        {
            name: 'Cogne · Grauson',
            lat: 45.6288,
            lon: 7.377,
            site: { altitude: 2200, aspect: 'W' },
            routes: [fall('Hey Joe', '4'), fall('Oceano polare', '3')],
        },
        {
            name: 'Cogne · Urtier (Bardoney)',
            lat: 45.5973,
            lon: 7.4292,
            site: { altitude: 2300, aspect: 'W' },
            routes: [fall('Cascata di Bardoney', '3')],
        },
        {
            name: 'Cogne · Lacrime per Carla',
            lat: 45.629,
            lon: 7.3253,
            site: { altitude: 1500, aspect: 'N' },
            routes: [fall('Lacrime per Carla', '3')],
        },
        {
            name: 'Cogne · Parto gemellare',
            lat: 45.6083,
            lon: 7.3559,
            site: { altitude: null, aspect: 'none' },
            routes: [fall('Parto gemellare', '4')],
        },
    ],
};

export const PRESETS: Preset[] = [COGNE];

/**
 * The data with every preset not applied yet added to the favourites (ids are stable, so a preset never
 * duplicates), or null when there is nothing to add.
 */
export function withPresets(data: UserData, presets: Preset[] = PRESETS): UserData | null {
    const todo = presets.filter(p => !data.presets.includes(p.id));
    if (!todo.length) return null;
    const ids = new Set(data.favorites.map(f => f.id));
    const added = todo.flatMap(p =>
        p.favorites.map((f, i) => ({ ...f, id: `${p.id}-${i}` })).filter(f => !ids.has(f.id)),
    );
    return { ...data, favorites: [...data.favorites, ...added], presets: [...data.presets, ...todo.map(p => p.id)] };
}

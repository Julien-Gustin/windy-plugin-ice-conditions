/**
 * Place search for phones, where the plugin covers the map: Open-Meteo geocoding (GeoNames, CORS enabled),
 * or coordinates typed as "45.98, 6.93".
 */
const URL_BASE = 'https://geocoding-api.open-meteo.com/v1/search';

export interface Place {
    name: string;
    /** Region and country, for telling homonyms apart. */
    detail: string;
    lat: number;
    lon: number;
    elevation: number | null;
}

/** "45.98, 6.93" / "45.98 6.93" / "45,98; 6,93" → coordinates, or null. */
export function parseCoords(text: string): { lat: number; lon: number } | null {
    const m = text.trim().match(/^(-?\d{1,2}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)$/);
    if (!m) return null;
    const [lat, lon] = [m[1], m[2]].map(v => Number(v.replace(',', '.')));
    return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

type Json = Record<string, unknown>;

export async function searchPlaces(query: string, lang: string, fetchImpl: typeof fetch = fetch): Promise<Place[]> {
    const q = query.trim();
    if (q.length < 2) return [];
    const res = await fetchImpl(`${URL_BASE}?name=${encodeURIComponent(q)}&count=6&language=${lang}&format=json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const results = ((await res.json()) as { results?: Json[] }).results ?? [];
    return results
        .filter(r => typeof r.latitude === 'number' && typeof r.longitude === 'number')
        .map(r => ({
            name: String(r.name ?? ''),
            detail: [r.admin1, r.country].filter(Boolean).join(', '),
            lat: r.latitude as number,
            lon: r.longitude as number,
            elevation: typeof r.elevation === 'number' ? r.elevation : null,
        }));
}

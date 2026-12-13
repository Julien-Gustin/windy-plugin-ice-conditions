import type { Favorite } from '../storage/user-data';

export type FavScores = Record<string, { overall: number; today: number | null } | undefined>;

/** Best first: ice score, then the day's weather; favourites still loading go last, in their own order. */
export function rankFavorites(favorites: Favorite[], scores: FavScores): Favorite[] {
    const key = (f: Favorite) => {
        const s = scores[f.id];
        return s ? s.overall * 1000 + (s.today ?? 0) : -1;
    };
    return favorites
        .map((f, i) => ({ f, i, k: key(f) }))
        .sort((a, b) => b.k - a.k || a.i - b.i)
        .map(x => x.f);
}

/** The first `top` of a ranked list, plus the selected favourite when it ranks lower (so it stays visible). */
export function topFavorites(ranked: Favorite[], top: number, activeId: string | null): Favorite[] {
    const shown = ranked.slice(0, top);
    const active = ranked.find(f => f.id === activeId);
    return active && !shown.includes(active) ? [...shown, active] : shown;
}

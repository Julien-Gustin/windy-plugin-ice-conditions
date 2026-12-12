import { en } from './en';
import { fr } from './fr';
import type { Dict, Lang } from './types';

export type { Dict, Lang, Levels } from './types';

export const dictionaries: Record<Lang, Dict> = { fr, en };

/** French if the browser is set to French, English otherwise. */
export function detectLang(
    nav: { language?: string } | undefined = typeof navigator !== 'undefined' ? navigator : undefined,
): Lang {
    return nav?.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

/** 0 (very unfavourable) … 3 (favourable). */
export const levelIndex = (score: number): 0 | 1 | 2 | 3 => (score < 25 ? 0 : score < 50 ? 1 : score < 75 ? 2 : 3);

/** Format a number for the dictionary's locale with a fixed number of decimals (3,5 in French, 3.5 in English). */
export const num = (t: Dict, value: number, digits = 0): string =>
    value.toLocaleString(t.app.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** One decimal under 100, none above: for measured values shown in sentences. */
export const measure = (t: Dict, value: number): string => num(t, value, Math.abs(value) >= 100 ? 0 : 1);

/** Fill `{name}` placeholders. */
export const fill = (template: string, values: Record<string, string | number>): string =>
    template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));

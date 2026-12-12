import { afterEach, describe, expect, it } from 'vitest';
import { PersistentTtlCache } from '../src/utils/cache';

/** Minimal localStorage for node: Object.keys() lists the stored keys like the browser one. */
function fakeStorage() {
    const s: Record<string, string> = {};
    Object.defineProperties(s, {
        getItem: { value: (k: string) => (k in s ? s[k] : null) },
        setItem: { value: (k: string, v: string) => (s[k] = v) },
        removeItem: { value: (k: string) => delete s[k] },
    });
    return s;
}

describe('persistent cache', () => {
    afterEach(() => {
        delete (globalThis as { localStorage?: unknown }).localStorage;
    });

    it('survives a new instance (plugin reopened) and keeps at most max entries', () => {
        (globalThis as { localStorage?: unknown }).localStorage = fakeStorage();
        const a = new PersistentTtlCache<number>(60_000, 'x:', 2);
        a.set('one', 1);
        a.set('two', 2);
        a.set('three', 3);
        const b = new PersistentTtlCache<number>(60_000, 'x:', 2);
        expect(b.get('three')).toBe(3);
        expect(Object.keys(localStorage).filter(k => k.startsWith('x:'))).toHaveLength(2);
    });

    it('works without localStorage', () => {
        const c = new PersistentTtlCache<number>(60_000, 'x:', 2);
        c.set('a', 1);
        expect(c.get('a')).toBe(1);
    });
});

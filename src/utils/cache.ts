/** Tiny in-memory TTL cache. */
export class TtlCache<T> {
    private store = new Map<string, { at: number; value: T }>();
    constructor(protected ttl: number) {}
    get(key: string): T | undefined {
        const e = this.store.get(key);
        if (!e) return undefined;
        if (Date.now() - e.at > this.ttl) {
            this.store.delete(key);
            return undefined;
        }
        return e.value;
    }
    set(key: string, value: T, at = Date.now()): void {
        this.store.set(key, { at, value });
    }
    clear(): void {
        this.store.clear();
    }
}

/**
 * TTL cache also kept in localStorage, so reopening the plugin or reloading the page (phones do it often)
 * does not hit the weather API again. Keeps at most `max` entries; storage errors (quota, private mode) are ignored.
 */
export class PersistentTtlCache<T> extends TtlCache<T> {
    constructor(
        ttlMs: number,
        private prefix: string,
        private max: number,
    ) {
        super(ttlMs);
    }
    private keys(): string[] {
        try {
            return Object.keys(localStorage).filter(k => k.startsWith(this.prefix));
        } catch {
            return [];
        }
    }
    override get(key: string): T | undefined {
        const hit = super.get(key);
        if (hit !== undefined) return hit;
        try {
            const raw = localStorage.getItem(this.prefix + key);
            if (!raw) return undefined;
            const e = JSON.parse(raw) as { at: number; value: T };
            if (Date.now() - e.at > this.ttl) {
                localStorage.removeItem(this.prefix + key);
                return undefined;
            }
            super.set(key, e.value, e.at);
            return e.value;
        } catch {
            return undefined;
        }
    }
    override set(key: string, value: T): void {
        super.set(key, value);
        try {
            const stored = this.keys()
                .map(k => ({ k, at: (JSON.parse(localStorage.getItem(k) ?? '{}') as { at?: number }).at ?? 0 }))
                .sort((a, b) => a.at - b.at);
            for (const { k } of stored.slice(0, Math.max(0, stored.length - this.max + 1))) localStorage.removeItem(k);
            localStorage.setItem(this.prefix + key, JSON.stringify({ at: Date.now(), value }));
        } catch {
            // storage full or unavailable: the memory copy is enough
        }
    }
    override clear(): void {
        super.clear();
        try {
            this.keys().forEach(k => localStorage.removeItem(k));
        } catch {
            // ignore
        }
    }
}

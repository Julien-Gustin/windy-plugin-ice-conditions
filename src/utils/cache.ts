/** Tiny in-memory TTL cache. */
export class TtlCache<T> {
    private store = new Map<string, { at: number; value: T }>();
    constructor(private ttlMs: number) {}
    get(key: string): T | undefined {
        const e = this.store.get(key);
        if (!e) return undefined;
        if (Date.now() - e.at > this.ttlMs) {
            this.store.delete(key);
            return undefined;
        }
        return e.value;
    }
    set(key: string, value: T): void {
        this.store.set(key, { at: Date.now(), value });
    }
    clear(): void {
        this.store.clear();
    }
}

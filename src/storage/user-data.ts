import type { Observation } from '../scoring/calibration';
import type { Site } from '../types/weather';

export interface Favorite {
    id: string;
    name: string;
    lat: number;
    lon: number;
    site: Site;
}

/** Everything the plugin keeps for the user, stored as one JSON value. */
export interface UserData {
    favorites: Favorite[];
    observations: Observation[];
    /** Use the threshold calibrated from the observations. */
    useCalibration: boolean;
    /** Last change, ms since 1970: the newest copy wins when syncing. */
    updated: number;
}

export const EMPTY: UserData = { favorites: [], observations: [], useCalibration: false, updated: 0 };

export const newId = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Parse stored JSON, dropping anything malformed. */
export function parseUserData(raw: string | null | undefined): UserData {
    if (!raw) return { ...EMPTY };
    try {
        const v = JSON.parse(raw) as Partial<UserData>;
        return {
            favorites: Array.isArray(v.favorites) ? v.favorites.filter(f => f && typeof f.lat === 'number') : [],
            observations: Array.isArray(v.observations)
                ? v.observations.filter(o => o && typeof o.date === 'string')
                : [],
            useCalibration: v.useCalibration === true,
            updated: typeof v.updated === 'number' ? v.updated : 0,
        };
    } catch {
        return { ...EMPTY };
    }
}

/** The most recently changed copy wins. */
export const newest = (a: UserData, b: UserData): UserData => (b.updated > a.updated ? b : a);

/** Where a copy of the data can be read and written. */
export interface Backend {
    read(): Promise<string | null>;
    write(value: string): Promise<void>;
}

export const localBackend = (key: string, storage: Storage = localStorage): Backend => ({
    read: async () => storage.getItem(key),
    write: async value => storage.setItem(key, value),
});

/**
 * Local copy (always) + remote copy (Windy account, when logged in) so favourites and field reports follow
 * the user to every device. Remote failures never block the plugin.
 */
export class UserStore {
    data: UserData = { ...EMPTY };

    constructor(
        private local: Backend,
        private remote: () => Promise<Backend | null>,
    ) {}

    async load(): Promise<UserData> {
        this.data = parseUserData(await this.local.read());
        try {
            const remote = await this.remote();
            if (remote) {
                const theirs = parseUserData(await remote.read());
                this.data = newest(this.data, theirs);
                await this.local.write(JSON.stringify(this.data));
            }
        } catch {
            // offline or logged out: keep the local copy
        }
        return this.data;
    }

    async save(change: Partial<UserData>): Promise<UserData> {
        this.data = { ...this.data, ...change, updated: Date.now() };
        const json = JSON.stringify(this.data);
        await this.local.write(json);
        try {
            await (await this.remote())?.write(json);
        } catch {
            // the next save or load will sync
        }
        return this.data;
    }
}

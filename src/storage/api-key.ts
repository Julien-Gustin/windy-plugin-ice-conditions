/**
 * The user's optional Open-Meteo API key, kept on this device only (localStorage): never in the synced
 * favourites, never sent anywhere but Open-Meteo.
 */
const KEY = 'ice-open-meteo-apikey';

export function loadApiKey(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): string {
    try {
        return storage?.getItem(KEY)?.trim() ?? '';
    } catch {
        return '';
    }
}

export function saveApiKey(
    key: string,
    storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined = globalThis.localStorage,
): void {
    try {
        if (key.trim()) storage?.setItem(KEY, key.trim());
        else storage?.removeItem(KEY);
    } catch {
        // storage unavailable (private mode): the key lasts for this session only
    }
}

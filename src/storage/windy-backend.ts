import { HttpError } from '@windy/errors';
import { get, put } from '@windy/http';
import { getUserId, isLoggedInPromise } from '@windy/user';
import type { Backend } from './user-data';

const KEY = 'user-data';
const options = { withCredentials: true, cache: false };

/**
 * Windy plugin storage (per-user key/value store, see the template's example 08).
 * Namespace `<author id>:<plugin name>`: the plugin is private, so the author is the logged-in user.
 * Returns null when the user is not logged in.
 */
export async function windyBackend(pluginName: string): Promise<Backend | null> {
    if (!(await isLoggedInPromise())) return null;
    const url = `/plugins/v1/storage/${getUserId()}:${pluginName}/items/${KEY}`;
    return {
        read: async () => {
            try {
                const { data } = await get<{ value: string }>(url, options);
                return data.value;
            } catch (e) {
                if (e instanceof HttpError && e.status === 404) return null;
                throw e;
            }
        },
        write: async value => {
            await put(url, { ...options, data: { value } });
        },
    };
}

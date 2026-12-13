import { afterEach, describe, expect, it } from 'vitest';
import { loadApiKey, saveApiKey } from '../src/storage/api-key';
import {
    WeatherError,
    authorize,
    clearWeatherCache,
    fetchWeather,
    hasApiKey,
    setApiKey,
    setRetryDelays,
} from '../src/weather/open-meteo-client';

setRetryDelays([0, 0]);
afterEach(() => {
    setApiKey('');
    clearWeatherCache();
});

describe('optional Open-Meteo API key', () => {
    it('without a key, requests go to the free API unchanged', () => {
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=45&longitude=7';
        expect(hasApiKey()).toBe(false);
        expect(authorize(url)).toBe(url);
    });

    it('with a key, requests go to the customer server with the key', () => {
        setApiKey('  a b&c ');
        expect(hasApiKey()).toBe(true);
        expect(authorize('https://api.open-meteo.com/v1/forecast?latitude=45')).toBe(
            'https://customer-api.open-meteo.com/v1/forecast?latitude=45&apikey=a%20b%26c',
        );
    });

    it('a refused key is reported as such, without retrying', async () => {
        setApiKey('wrong');
        let calls = 0;
        const f = (async () => {
            calls++;
            return new Response('{"error":true,"reason":"API key invalid"}', { status: 400 });
        }) as unknown as typeof fetch;
        const err = await fetchWeather(45, 7, { pastDays: 1, forecastDays: 1, model: 'best_match' }, f).catch(e => e);
        expect(err).toBeInstanceOf(WeatherError);
        expect((err as WeatherError).code).toBe('api-key');
        expect(calls).toBe(1);
    });

    it('is kept on the device, and removed when emptied', () => {
        const map = new Map<string, string>();
        const storage = {
            getItem: (k: string) => map.get(k) ?? null,
            setItem: (k: string, v: string) => void map.set(k, v),
            removeItem: (k: string) => void map.delete(k),
        };
        expect(loadApiKey(storage)).toBe('');
        saveApiKey(' key1 ', storage);
        expect(loadApiKey(storage)).toBe('key1');
        saveApiKey('', storage);
        expect(map.size).toBe(0);
    });
});

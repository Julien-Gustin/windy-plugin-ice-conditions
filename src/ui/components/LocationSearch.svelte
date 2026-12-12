<form class="search" on:submit|preventDefault={submit}>
    <input
        type="search"
        bind:value={query}
        on:input={debounced}
        placeholder={t.search.placeholder}
        enterkeyhint="search"
        autocomplete="off"
    />
    <button type="button" class="gps" title={t.search.gps} aria-label={t.search.gps} on:click={() => dispatch('gps')}
        >◎</button
    >
</form>
{#if message}<div class="size-xs muted">{message}</div>{/if}
{#if places.length}
    <ul>
        {#each places as place}
            <li>
                <button on:click={() => pick(place)}>
                    <b>{place.name}</b>
                    <span class="muted"
                        >{place.detail}{place.elevation !== null ? ` · ${Math.round(place.elevation)} m` : ''}</span
                    >
                </button>
            </li>
        {/each}
    </ul>
{/if}

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import type { Dict } from '../../i18n';
    import { parseCoords, searchPlaces, type Place } from '../../weather/geocoding';

    export let t: Dict;
    export let lang: string;

    const dispatch = createEventDispatcher<{ pick: { lat: number; lon: number; name?: string }; gps: void }>();
    let query = '';
    let places: Place[] = [];
    let message = '';
    let timer: ReturnType<typeof setTimeout> | undefined;
    let token = 0;

    function pick(p: { lat: number; lon: number; name?: string }) {
        dispatch('pick', { lat: p.lat, lon: p.lon, name: p.name });
        places = [];
        query = '';
        message = '';
    }

    async function run() {
        const coords = parseCoords(query);
        if (coords) return pick(coords);
        const mine = ++token;
        try {
            const found = await searchPlaces(query, lang);
            if (mine !== token) return;
            places = found;
            message = query.trim().length >= 2 && !found.length ? t.search.none : '';
        } catch {
            if (mine === token) message = t.search.error;
        }
    }

    function debounced() {
        clearTimeout(timer);
        if (parseCoords(query)) return; // wait for Enter: the user may still be typing digits
        timer = setTimeout(run, 400);
    }

    function submit() {
        clearTimeout(timer);
        if (places.length && !parseCoords(query)) pick(places[0]);
        else run();
    }
</script>

<style lang="less">
    .search {
        display: flex;
        gap: 6px;
        margin-bottom: 6px;
    }
    input {
        flex: 1;
        min-width: 0;
        border-radius: 8px;
        border: 1px solid rgba(128, 128, 128, 0.35);
        padding: 8px 10px;
        background: rgba(255, 255, 255, 0.06);
        color: inherit;
        font-size: 16px; /* ≥ 16 px: iOS does not zoom into the field */
    }
    .gps {
        border: 0;
        border-radius: 8px;
        background: #29b6f6;
        color: #fff;
        width: 40px;
        font-size: 18px;
        cursor: pointer;
    }
    ul {
        list-style: none;
        margin: 0 0 8px;
        padding: 0;
        border-radius: 8px;
        overflow: hidden;
        border: 1px solid rgba(128, 128, 128, 0.25);
    }
    li button {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        width: 100%;
        border: 0;
        border-bottom: 1px solid rgba(128, 128, 128, 0.18);
        background: none;
        color: inherit;
        padding: 8px 10px;
        text-align: left;
        cursor: pointer;
        span {
            font-size: 11px;
        }
    }
</style>

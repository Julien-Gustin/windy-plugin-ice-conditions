<Card>
    {#if location}
        <div class="loc">
            <svg class="pin" viewBox="0 0 24 24" aria-hidden="true"
                ><path d="M12 21s-7-6.3-7-12a7 7 0 0 1 14 0c0 5.7-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg
            >
            <div class="where">
                <b>{placeName ?? `${num(t, location.lat, 4)}, ${num(t, location.lon, 4)}`}</b>
                <span class="muted"
                    >{placeName
                        ? `${num(t, location.lat, 3)}, ${num(t, location.lon, 3)}`
                        : ''}{#if elevation !== null}{placeName ? ' · ' : ''}{Math.round(elevation)} m{/if}</span
                >
            </div>
            <button
                class="refresh"
                on:click={() => dispatch('refresh')}
                title={t.app.refresh}
                aria-label={t.app.refresh}
                ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg
                ></button
            >
        </div>
    {:else}
        <p class="hint">{t.app.pickHint}</p>
    {/if}
    <LocationSearch {t} {lang} on:pick on:gps />

    <button class="fold" aria-expanded={siteOpen} on:click={() => (siteOpen = !siteOpen)}>
        <span class="ttl">{t.siteBox.title}</span>
        <span class="sum">{summary}</span>
        <svg class="chev" class:up={siteOpen} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </button>
    {#if siteOpen}
        <div class="grid2">
            <label
                >{t.site.altitude}<input
                    type="number"
                    min="0"
                    max="8000"
                    step="10"
                    placeholder={elevation !== null ? fill(t.site.altitudeHint, { v: Math.round(elevation) }) : ''}
                    value={site.altitude ?? ''}
                    on:change={setAltitude}
                /></label
            >
            <div class="field">
                <span class="label"
                    >{t.site.aspect}<button class="info-btn" aria-label="info" on:click={() => (siteInfo = !siteInfo)}
                        >ⓘ</button
                    ></span
                >
                <div class="seg">
                    {#each ASPECTS as a}<button class:active={site.aspect === a} on:click={() => setAspect(a)}
                            >{t.site.aspects[a]}</button
                        >{/each}
                </div>
            </div>
        </div>
        {#if siteInfo}<p class="infobox">{t.site.info}</p>{/if}
        {#if correction}<div class="size-xs muted">{correction}</div>{/if}

        <label class="full">
            {t.settings.model}
            <select bind:value={model} on:change={() => dispatch('change')}>
                {#each models as m}<option value={m}>{t.settings.models[m] ?? m}</option>{/each}
            </select>
        </label>
        {#if modelUsed}
            <div class="size-xs muted">
                {t.settings.modelUsed} : <b>{t.settings.models[modelUsed] ?? modelUsed}</b>{#if model === 'auto'}
                    ({t.settings.auto}){/if}
            </div>
        {/if}
    {/if}

    <label class="switch">
        <input type="checkbox" bind:checked={layerOn} on:change={() => dispatch('layer')} />
        <span>{t.settings.mapLayer}</span>
    </label>
    {#if layerOn}
        <div class="size-xs muted">{layerMessage}</div>
        {#if canAnalyse}<button class="analyse" on:click={() => dispatch('analyse')}>↻ {t.settings.mapAnalyse}</button
            >{/if}
        <div class="icx-legend">
            <span style="background:#e53935" /><span style="background:#fb8c00" /><span
                style="background:#fdd835"
            /><span style="background:#43a047" />
        </div>
    {/if}
</Card>

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import Card from './Card.svelte';
    import LocationSearch from './LocationSearch.svelte';
    import type { LatLon } from '@windy/interfaces';
    import { fill, num, type Dict } from '../../i18n';
    import { ASPECTS } from '../../site/site';
    import type { Aspect, Site, SiteCorrection } from '../../types/weather';

    export let t: Dict;
    export let lang: string;
    export let location: LatLon | null;
    /** Name from the search or a favourite; coordinates otherwise. */
    export let placeName: string | null = null;
    export let elevation: number | null = null;
    export let models: readonly string[];
    export let site: Site;
    /** Correction applied to the data, for the summary line. */
    export let applied: SiteCorrection | undefined = undefined;
    export let model: string;
    export let modelUsed = '';
    export let layerOn: boolean;
    export let layerMessage = '';
    export let canAnalyse = false;

    const dispatch = createEventDispatcher<{ change: void; refresh: void; layer: void; analyse: void; site: Site }>();
    let siteInfo = false;
    /** Altitude, aspect and model: folded, with their values in the summary line. */
    let siteOpen = false;

    $: summary = [
        site.altitude !== null ? `${site.altitude} m` : t.siteBox.point,
        site.aspect !== 'none' ? fill(t.siteBox.aspect, { a: t.site.aspects[site.aspect] }) : '',
        modelUsed ? (t.settings.models[modelUsed] ?? modelUsed).replace(/\s*\(.*\)$/, '') : '',
    ]
        .filter(Boolean)
        .join(' · ');

    function setAltitude(e: Event) {
        const v = parseFloat((e.target as HTMLInputElement).value);
        dispatch('site', { ...site, altitude: Number.isFinite(v) ? Math.round(v) : null });
    }
    const setAspect = (aspect: Aspect) => dispatch('site', { ...site, aspect });

    $: correction = describe(applied, t);
    function describe(c: SiteCorrection | undefined, d: Dict): string {
        if (!c) return '';
        const parts: string[] = [];
        if (Math.abs(c.shiftC) >= 0.05)
            parts.push(fill(d.site.shift, { v: (c.shiftC > 0 ? '+' : '') + num(d, c.shiftC, 1) }));
        if (c.aspect !== 'none') parts.push(fill(d.site.sun, { a: d.site.aspects[c.aspect] }));
        return parts.join(' · ');
    }
</script>

<style lang="less">
    .analyse {
        margin: 6px 0 2px;
        padding: 6px 12px;
        border: 0;
        border-radius: 8px;
        background: #1e88e5;
        color: #fff;
        font-weight: 600;
        cursor: pointer;
    }
    .muted {
        opacity: 0.65;
    }
    .hint {
        margin: 4px 0;
    }
    .loc {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
    }
    .where {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        b {
            font-size: 15px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .muted {
            font-size: 12px;
            color: #a4a9b3;
            opacity: 1;
        }
    }
    svg {
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
    }
    .pin {
        width: 20px;
        height: 20px;
        flex: none;
        color: #29b6f6;
    }
    .refresh {
        flex: none;
        display: grid;
        place-items: center;
        border: 1px solid #3a3e46;
        background: none;
        color: #fff;
        width: 36px;
        height: 36px;
        border-radius: 10px;
        cursor: pointer;
        svg {
            width: 18px;
            height: 18px;
        }
    }
    .fold {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        min-height: 40px;
        margin: 10px 0 4px;
        padding: 0 10px;
        border: 1px solid #343840;
        border-radius: 10px;
        background: #1b1d21;
        color: #fff;
        font: inherit;
        font-size: 13px;
        cursor: pointer;
        text-align: left;
        .ttl {
            font-weight: 600;
            flex: none;
        }
        .sum {
            flex: 1;
            min-width: 0;
            color: #a4a9b3;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            text-align: right;
        }
        .chev {
            width: 16px;
            height: 16px;
            flex: none;
            color: #a4a9b3;
            transition: transform 0.2s;
            &.up {
                transform: rotate(180deg);
            }
        }
    }
    .grid2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
    }
    label {
        display: flex;
        flex-direction: column;
        font-size: 11px;
        opacity: 0.85;
        gap: 2px;
        margin: 4px 0;
    }
    .field {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin: 4px 0;
    }
    .label {
        font-size: 11px;
        opacity: 0.85;
    }
    .seg {
        display: flex;
        border-radius: 8px;
        overflow: hidden;
        border: 1px solid rgba(128, 128, 128, 0.35);
        button {
            flex: 1;
            border: 0;
            background: none;
            color: inherit;
            padding: 4px 0;
            cursor: pointer;
            font-size: 12px;
            &.active {
                background: #29b6f6;
                color: #fff;
                font-weight: 700;
            }
        }
    }
    label.full {
        margin-top: 6px;
    }
    input[type='number'],
    select {
        border-radius: 8px;
        border: 1px solid rgba(128, 128, 128, 0.35);
        padding: 4px 6px;
        background: rgba(255, 255, 255, 0.06);
        color: inherit;
        font-size: 13px;
        max-width: 100%;
    }
    label.switch {
        flex-direction: row;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        margin-top: 8px;
        opacity: 1;
    }
    .icx-legend {
        display: flex;
        height: 6px;
        border-radius: 3px;
        overflow: hidden;
        margin-top: 4px;
        span {
            flex: 1;
        }
    }
</style>

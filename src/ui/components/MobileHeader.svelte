<!-- Phones: always-visible summary at the top of the bottom sheet (the map stays visible above it). -->
<header class="head">
    <div class="row">
        <div class="place">
            {#if loc}
                <b>📍 {placeName ?? `${num(t, loc.lat, 3)}, ${num(t, loc.lon, 3)}`}</b>
                {#if elevation !== null}<span class="muted"> · {Math.round(elevation)} m</span>{/if}
            {:else}
                <b>🧊 {t.app.title}</b>
            {/if}
        </div>
        <button class="close" aria-label="close" on:click={() => dispatch('close')}>✕</button>
    </div>
    {#if loc}
        <div class="days"><DayTabs {t} {day} scores={dayScores} small on:day={e => dispatch('day', e.detail)} /></div>
    {/if}

    {#if !loc}
        <p class="hint">{t.mobile.hint} <span class="muted">v{config.version}</span></p>
    {:else if loading && !result}
        <p class="hint">{t.app.loading}</p>
    {:else if result}
        <button
            class="summary"
            class:stale={loading}
            aria-expanded={expanded}
            on:click={() => dispatch(expanded ? 'shrink' : 'expand')}
        >
            <span class="score" style:color={scoreColor(result.overall)}>{result.overall}</span>
            <span class="what">
                <b style:color={scoreColor(result.overall)}>{t.app.levels[levelIndex(result.overall)]}</b>
                <small>
                    {#if best}<span
                            class="dot {best.quality}"
                        />{#if best.start !== null && best.end !== null}{best.start}–{best.end} h{:else}{t.window
                                .quality.none}{/if}{/if}
                    {#if result.today.score !== null}
                        · {t.mobile.weather}
                        <b style:color={scoreColor(result.today.score)}>{result.today.score}</b>{/if}
                </small>
            </span>
            <svg class="chev" class:up={!expanded} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg
            >
        </button>
        {#if best}
            <div class="mini" aria-label={t.window.title}>
                {#each best.hours as slot}
                    <button
                        class="h {slot.quality}"
                        class:past={slot.past}
                        class:picked={picked === slot}
                        class:chosen={best.start !== null &&
                            best.end !== null &&
                            slot.hour >= best.start &&
                            slot.hour < best.end}
                        aria-label={fill(t.window.hour, { h: slot.hour })}
                        on:click={() => (picked = picked === slot ? null : slot)}><small>{slot.hour}</small></button
                    >
                {/each}
            </div>
            {#if picked}<HourDetail {t} slot={picked} />{/if}
        {/if}
        <div class="type">
            <span>{t.iceType.types[result.pattern].icon} {t.iceType.types[result.pattern].name}</span>
            <span class="ver">v{config.version}</span>
        </div>
    {/if}

    {#if picking}
        <div class="picking">
            <span>👆 {t.mobile.picking}</span>
            <button class="act" on:click={() => dispatch('expand')}>{t.mobile.cancel}</button>
        </div>
    {:else}
        <div class="actions">
            {#if expanded}
                <button class="act" on:click={() => dispatch('pick')}>📍 {t.mobile.pick}</button>
                <button class="act" on:click={() => dispatch('shrink')}>⌄ {t.mobile.shrink}</button>
            {:else}
                <button class="act" class:on={layerOn} aria-pressed={layerOn} on:click={() => dispatch('layer')}
                    >🗺️ {t.mobile.layer}</button
                >
                <button class="act primary" on:click={() => dispatch('expand')}>⌃ {t.mobile.expand}</button>
            {/if}
        </div>
        {#if !expanded && layerMessage}
            <div class="layer-msg">
                <span>{layerMessage}</span>
                {#if canAnalyse}<button class="act primary" on:click={() => dispatch('analyse')}
                        >↻ {t.settings.mapAnalyse}</button
                    >{/if}
            </div>
        {/if}
    {/if}
</header>

<script lang="ts">
    import config from '../../pluginConfig';
    import { createEventDispatcher } from 'svelte';
    import type { LatLon } from '@windy/interfaces';
    import { fill, levelIndex, num, type Dict } from '../../i18n';
    import DayTabs from './DayTabs.svelte';
    import HourDetail from './HourDetail.svelte';
    import type { HourSlot } from '../../scoring/best-window';
    import { scoreColor } from '../../map/grid';
    import type { BestWindow } from '../../scoring/best-window';
    import type { ScoreResult } from '../../types/scoring';

    export let t: Dict;
    export let loc: LatLon | null;
    export let placeName: string | null = null;
    export let elevation: number | null = null;
    export let result: ScoreResult | null;
    export let best: BestWindow | null;
    /** Hour tapped in the mini strip (its detail is shown below). */
    let picked: HourSlot | null = null;
    $: (best, (picked = null)); // new data or another day: forget the tapped hour
    /** Waiting for a tap on the map (sheet shrunk on purpose). */
    export let picking = false;
    /** Map layer of ice scores (toggled from here when the sheet is small, so the map is visible). */
    export let layerOn = false;
    export let layerMessage = '';
    export let canAnalyse = false;
    export let day: 0 | 1;
    /** Ice score of today and tomorrow, on the day switch. */
    export let dayScores: [number | null, number | null] = [null, null];
    export let loading: boolean;
    export let expanded: boolean;

    const dispatch = createEventDispatcher<{
        day: 0 | 1;
        expand: void;
        shrink: void;
        pick: void;
        layer: void;
        analyse: void;
        close: void;
    }>();
</script>

<style lang="less">
    .close {
        margin-left: 6px;
        padding: 2px 6px;
        border: 0;
        background: none;
        color: inherit;
        font-size: 16px;
        opacity: 0.7;
        cursor: pointer;
    }
    .head {
        flex: none;
        /* clear of Windy's close button in the top right corner */
        padding: 10px 32px 10px 12px;
        border-bottom: 1px solid #2f333a;
    }
    .row {
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .place {
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 14px;
    }
    .muted {
        opacity: 0.65;
    }
    .hint {
        margin: 8px 0 2px;
        font-size: 13px;
        opacity: 0.85;
    }
    .mini {
        display: flex;
        gap: 2px;
        margin: 6px 0 2px;
        .h {
            flex: 1;
            min-width: 0;
            height: 24px;
            padding: 0;
            border: 0;
            border-radius: 4px;
            text-align: center;
            line-height: 24px;
            color: #fff;
            cursor: pointer;
            opacity: 0.55;
            &.good {
                background: #43a047;
            }
            &.fair {
                background: #fb8c00;
            }
            &.bad {
                background: #e53935;
            }
            &.chosen {
                opacity: 1;
            }
            &.past {
                opacity: 0.3;
            }
            &.picked {
                opacity: 1;
                outline: 2px solid #fff;
                outline-offset: -2px;
            }
        }
        small {
            font-size: 11px;
            color: #fff;
        }
    }
    .days {
        display: flex;
        margin-top: 8px;
    }
    .summary {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        margin-top: 8px;
        padding: 6px 10px;
        border: 1px solid #343840;
        border-radius: 12px;
        background: #26292f;
        color: inherit;
        text-align: left;
        cursor: pointer;
        &.stale {
            opacity: 0.5;
        }
        .score {
            font-size: 28px;
            font-weight: 800;
            line-height: 1;
            font-variant-numeric: tabular-nums;
        }
        .what {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 2px;
            > b {
                font-size: 15px;
            }
            small {
                font-size: 12px;
                color: #c9cdd4;
                display: flex;
                align-items: center;
                gap: 4px;
                flex-wrap: wrap;
            }
        }
        .chev {
            width: 18px;
            height: 18px;
            flex: none;
            fill: none;
            stroke: #a4a9b3;
            stroke-width: 2;
            &.up {
                transform: rotate(180deg);
            }
        }
    }
    .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #e53935;
        &.good {
            background: #43a047;
        }
        &.fair {
            background: #fb8c00;
        }
    }
    .actions,
    .picking {
        display: flex;
        gap: 6px;
        margin-top: 8px;
    }
    .picking {
        align-items: center;
        justify-content: space-between;
        padding: 6px 8px;
        border-radius: 8px;
        background: rgba(66, 165, 245, 0.18);
        font-weight: 600;
    }
    .act {
        flex: 1;
        min-height: 40px;
        padding: 8px 10px;
        border: 1px solid #3a3e46;
        border-radius: 10px;
        background: #26292f;
        color: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        &.primary {
            background: #e8eaed;
            border-color: #e8eaed;
            color: #1b1d21;
        }
        &.on {
            background: rgba(102, 187, 106, 0.25);
            border-color: #66bb6a;
        }
    }
    .layer-msg {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 6px;
        font-size: 11px;
        span {
            flex: 1;
            opacity: 0.75;
        }
        .act {
            flex: 0 0 auto;
        }
    }
    .picking .act {
        flex: 0 0 auto;
    }
    .type {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        margin-top: 4px;
        font-size: 12px;
        opacity: 0.85;
    }
    .ver {
        opacity: 0.5;
        font-size: 11px;
    }
</style>

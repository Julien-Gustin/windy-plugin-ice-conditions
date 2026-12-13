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
        <div class="seg">
            {#each t.app.days as label, i}<button class:active={day === i} on:click={() => dispatch('day', i ? 1 : 0)}
                    >{label}</button
                >{/each}
        </div>
        <button class="close" aria-label="close" on:click={() => dispatch('close')}>✕</button>
    </div>

    {#if !loc}
        <p class="hint">{t.mobile.hint} <span class="muted">v{config.version}</span></p>
    {:else if loading && !result}
        <p class="hint">{t.app.loading}</p>
    {:else if result}
        <button class="summary" class:stale={loading} on:click={() => dispatch(expanded ? 'shrink' : 'expand')}>
            <span class="chip" style:--c={scoreColor(result.overall)}>
                <small>{t.mobile.ice}</small><b>{result.overall}</b>
            </span>
            {#if result.today.score !== null}
                <span class="chip" style:--c={scoreColor(result.today.score)}>
                    <small>{t.mobile.weather}</small><b>{result.today.score}</b>
                </span>
            {/if}
            {#if best}
                <span class="chip icx-win {best.quality}">
                    <small>🕘</small><b
                        >{#if best.start !== null && best.end !== null}{best.start}–{best.end} h{:else}—{/if}</b
                    >
                </span>
            {/if}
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
    import { fill, num, type Dict } from '../../i18n';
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
        padding: 8px 32px 6px 12px;
        border-bottom: 1px solid rgba(128, 128, 128, 0.25);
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
    .seg {
        flex: none;
        display: inline-flex;
        background: rgba(128, 128, 128, 0.25);
        border-radius: 999px;
        padding: 2px;
        button {
            border: 0;
            background: none;
            color: inherit;
            padding: 6px 12px;
            border-radius: 999px;
            font-size: 13px;
            opacity: 0.75;
            &.active {
                background: #29b6f6;
                color: #fff;
                opacity: 1;
                font-weight: 700;
            }
        }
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
    .summary {
        display: flex;
        align-items: stretch;
        gap: 6px;
        width: 100%;
        margin-top: 8px;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        cursor: pointer;
        &.stale {
            opacity: 0.5;
        }
    }
    .chip {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 4px 0;
        border-radius: 10px;
        background: rgba(128, 128, 128, 0.18);
        border-bottom: 3px solid var(--c, #888);
        small {
            font-size: 10px;
            opacity: 0.75;
        }
        b {
            font-size: 18px;
            line-height: 1.1;
        }
        /* Not ".window": Windy hides every .window of its own. */
        &.icx-win {
            --c: #43a047;
            &.fair {
                --c: #fb8c00;
            }
            &.none {
                --c: #e53935;
            }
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
        padding: 8px 10px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.06);
        color: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        &.primary {
            background: #1e88e5;
            border-color: #1e88e5;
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

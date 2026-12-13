<div class="icx-hours" class:alone>
    <div class="head">
        <b>{t.window.title}</b>
        <button class="info-btn" aria-label="info" on:click={() => (info = !info)}>ⓘ</button>
        <span class="when {w.quality}">
            {#if w.start !== null && w.end !== null}{fill(t.window.best, { s: hour(w.start), e: hour(w.end) })}{:else}{t
                    .window.quality.none}{/if}
        </span>
    </div>
    {#if info}<p class="infobox">{t.window.info}</p>{/if}
    {#if w.quality !== 'good' && w.reason}<div class="sub">{t.window.reason[w.reason]}</div>{/if}

    <div class="strip">
        {#each w.hours as slot}
            <button
                class="col"
                class:past={slot.past}
                class:chosen={w.start !== null && w.end !== null && slot.hour >= w.start && slot.hour < w.end}
                class:picked={picked === slot}
                aria-label={hour(slot.hour)}
                on:click={() => (picked = picked === slot ? null : slot)}
            >
                <span class="h">{slot.hour}</span>
                <span class="sq {slot.quality}" />
                <span class="t">{slot.temp === null ? '–' : Math.round(slot.temp)}°</span>
            </button>
        {/each}
    </div>
    {#if picked}<HourDetail {t} slot={picked} />{/if}
</div>

<script lang="ts">
    import { fill, type Dict } from '../../i18n';
    import type { BestWindow, HourSlot } from '../../scoring/best-window';
    import HourDetail from './HourDetail.svelte';

    export let t: Dict;
    export let w: BestWindow;
    /** In its own card (desktop): no separator lines. */
    export let alone = false;

    const hour = (h: number) => fill(t.window.hour, { h });
    let info = false;
    let picked: HourSlot | null = null;
    $: (w, (picked = null)); // new data or another day: forget the tapped hour
</script>

<style lang="less">
    @good: #43a047;
    @fair: #fb8c00;
    @bad: #e53935;

    /* Not ".window": Windy hides every .window of its own (visibility: hidden) until opened. */
    .icx-hours {
        margin: 10px 0;
        padding: 8px 0;
        border-top: 1px solid rgba(128, 128, 128, 0.18);
        border-bottom: 1px solid rgba(128, 128, 128, 0.18);
        font-size: 12px;
        &.alone {
            margin: 0;
            padding: 0;
            border: 0;
        }
    }
    .head {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
    }
    .when {
        margin-left: auto;
        font-size: 15px;
        font-weight: 800;
        color: @good;
        &.fair {
            color: @fair;
        }
        &.none {
            color: @bad;
        }
    }
    .sub {
        opacity: 0.8;
        text-align: right;
    }
    .strip {
        display: flex;
        gap: 2px;
        margin-top: 8px;
    }
    .col {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        cursor: pointer;
        opacity: 0.6;
        &.chosen {
            opacity: 1;
        }
        &.past {
            opacity: 0.4;
        }
        &.picked .sq {
            box-shadow: 0 0 0 2px #fff;
        }
    }
    .h,
    .t {
        font-size: 10px;
        line-height: 1;
    }
    .h {
        opacity: 0.7;
    }
    .t {
        font-weight: 700;
    }
    .sq {
        width: 100%;
        height: 16px;
        border-radius: 3px;
        &.good {
            background: @good;
        }
        &.fair {
            background: @fair;
        }
        &.bad {
            background: @bad;
        }
    }
</style>

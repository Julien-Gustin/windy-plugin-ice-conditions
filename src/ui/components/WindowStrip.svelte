<div class="window">
    <div class="label">
        {t.window.title}<button class="info-btn" aria-label="info" on:click={() => (info = !info)}>ⓘ</button>
    </div>
    {#if info}<p class="infobox">{t.window.info}</p>{/if}
    <div class="hero {w.quality}">
        {#if w.start !== null && w.end !== null}
            <div class="hours">{hour(w.start)} – {hour(w.end)}</div>
            <div class="sub">
                {t.window.quality[w.quality]}{#if w.minC !== null && w.maxC !== null}
                    · {fill(t.window.temps, { min: num(t, w.minC), max: num(t, w.maxC) })}{/if}{#if w.reason}
                    · {t.window.reason[w.reason]}{/if}
            </div>
        {:else}
            <div class="hours">{t.window.quality.none}</div>
            {#if w.reason}<div class="sub">{t.window.reason[w.reason]}</div>{/if}
        {/if}
    </div>

    <div class="strip">
        {#each w.hours as slot}
            {@const chosen = w.start !== null && w.end !== null && slot.hour >= w.start && slot.hour < w.end}
            <div class="slot" class:past={slot.past} class:chosen>
                <span class="temp">{slot.temp === null ? '' : num(t, slot.temp)}</span>
                <span class="block {slot.quality}" title={slot.cause ? t.window.reason[slot.cause] : ''}
                    >{slot.cause ? ICONS[slot.cause] : ''}</span
                >
                <span class="h">{slot.hour}</span>
            </div>
        {/each}
    </div>

    <div class="legend">
        <span><span class="sw good" />{t.window.legend.good}</span>
        <span><span class="sw fair" />{t.window.legend.fair}</span>
        <span><span class="sw bad" />{t.window.legend.bad}</span>
        <span class="unit">°C · h</span>
    </div>
</div>

<script lang="ts">
    import { fill, num, type Dict } from '../../i18n';
    import type { BestWindow, HourCause } from '../../scoring/best-window';

    export let t: Dict;
    export let w: BestWindow;

    const ICONS: Record<HourCause, string> = {
        cooling: '⚠',
        rain: '🌧',
        snow: '🌨',
        wind: '💨',
        sun: '☀',
        warm: '💧',
        cold: '🥶',
    };
    let info = false;

    const hour = (h: number) => fill(t.window.hour, { h });
</script>

<style lang="less">
    .window {
        margin-bottom: 12px;
    }
    .label {
        font-size: 12px;
        font-weight: 700;
        margin-bottom: 4px;
    }
    @good: #43a047;
    @fair: #fb8c00;
    @bad: #e53935;

    .hero {
        border-radius: 10px;
        padding: 8px 10px;
        margin-bottom: 10px;
        border-left: 4px solid @good;
        background: fade(@good, 15%);
        &.fair {
            border-left-color: @fair;
            background: fade(@fair, 15%);
        }
        &.none {
            border-left-color: @bad;
            background: fade(@bad, 15%);
        }
    }
    .hours {
        font-size: 20px;
        font-weight: 800;
    }
    .sub {
        font-size: 12px;
        opacity: 0.85;
    }
    .good {
        background: @good;
    }
    .fair {
        background: @fair;
    }
    .bad {
        background: @bad;
    }
    .strip {
        display: flex;
        gap: 2px;
    }
    .slot {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        font-size: 9px;
        gap: 2px;
        .block {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            height: 18px;
            border-radius: 3px;
            opacity: 0.6;
            font-style: normal;
            font-size: 10px;
        }
        &.chosen .block {
            opacity: 1;
            box-shadow: 0 0 0 2px #fff inset;
        }
        &.past {
            opacity: 0.3;
        }
        .temp {
            opacity: 0.8;
        }
        .h {
            opacity: 0.65;
        }
    }
    .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 8px;
        font-size: 11px;
        opacity: 0.8;
        span {
            display: inline-flex;
            align-items: center;
            gap: 4px;
        }
        .sw {
            display: inline-block;
            width: 10px;
            height: 10px;
            border-radius: 2px;
        }
        .unit {
            margin-left: auto;
        }
    }
</style>

<div class="window">
    <div class="head">
        <b>{t.window.title}</b>
        <button class="info-btn" aria-label="info" on:click={() => (info = !info)}>ⓘ</button>
        <span class="when {w.quality}">
            {#if w.start !== null && w.end !== null}{hour(w.start)} – {hour(w.end)}{:else}{t.window.quality.none}{/if}
        </span>
    </div>
    {#if info}<p class="infobox">{t.window.info}</p>{/if}
    {#if w.quality !== 'good' && w.reason}<div class="sub">{t.window.reason[w.reason]}</div>{/if}

    <div class="strip">
        {#each w.hours as slot}
            <button
                class="sq {slot.quality}"
                class:past={slot.past}
                class:chosen={w.start !== null && w.end !== null && slot.hour >= w.start && slot.hour < w.end}
                class:picked={picked === slot}
                aria-label={hour(slot.hour)}
                on:click={() => (picked = picked === slot ? null : slot)}
            />
        {/each}
    </div>
    <div class="ticks">
        <span>{hour(w.hours[0].hour)}</span><span>{hour(w.hours[w.hours.length - 1].hour + 1)}</span>
    </div>
    {#if picked}
        <div class="detail">
            {hour(picked.hour)} · {picked.temp === null ? t.app.noData : `${num(t, picked.temp, 1)} °C`} · {picked.cause
                ? t.window.reason[picked.cause]
                : t.window.legend.good}
        </div>
    {/if}
</div>

<script lang="ts">
    import { fill, num, type Dict } from '../../i18n';
    import type { BestWindow, HourSlot } from '../../scoring/best-window';

    export let t: Dict;
    export let w: BestWindow;

    const hour = (h: number) => fill(t.window.hour, { h });
    let info = false;
    let picked: HourSlot | null = null;
    $: (w, (picked = null)); // new data or another day: forget the tapped hour
</script>

<style lang="less">
    @good: #43a047;
    @fair: #fb8c00;
    @bad: #e53935;

    .window {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid rgba(128, 128, 128, 0.18);
        font-size: 12px;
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
        gap: 3px;
        margin-top: 8px;
    }
    .sq {
        flex: 1;
        height: 16px;
        padding: 0;
        border: 0;
        border-radius: 3px;
        cursor: pointer;
        opacity: 0.55;
        &.good {
            background: @good;
        }
        &.fair {
            background: @fair;
        }
        &.bad {
            background: @bad;
        }
        &.chosen {
            opacity: 1;
        }
        &.past {
            opacity: 0.2;
        }
        &.picked {
            box-shadow: 0 0 0 2px #fff;
        }
    }
    .ticks {
        display: flex;
        justify-content: space-between;
        font-size: 10px;
        opacity: 0.65;
        margin-top: 2px;
    }
    .detail {
        margin-top: 4px;
        text-align: center;
        font-weight: 600;
    }
</style>

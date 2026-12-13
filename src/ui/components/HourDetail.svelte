<!-- A tapped hour: its rating, its weather and every reason behind the rating. -->
<div class="detail {slot.quality}">
    <div class="top">
        <b>{fill(t.window.hour, { h: slot.hour })}</b>
        <span class="q">{t.window.legend[slot.quality]}</span>
        <span class="temp">{slot.temp === null ? t.app.noData : `${num(t, slot.temp, 1)} °C`}</span>
    </div>
    <div class="wx">
        {#each facts as f}<span>{f}</span>{/each}
    </div>
    {#if slot.issues.length}
        <ul>
            {#each slot.issues as issue}<li class={issue.quality}>{t.window.reason[issue.cause]}</li>{/each}
        </ul>
    {:else if slot.temp !== null}
        <p class="ok">{t.window.ok}</p>
    {/if}
</div>

<script lang="ts">
    import { fill, num, type Dict } from '../../i18n';
    import type { HourSlot } from '../../scoring/best-window';

    export let t: Dict;
    export let slot: HourSlot;

    $: facts = describe(slot);

    function describe({ weather: w }: HourSlot): string[] {
        const v = (key: keyof Dict['window']['wx'], value: number, digits = 0) =>
            fill(t.window.wx[key], { v: num(t, value, digits) });
        const out = [v('rain', w.rain, 1), v('snow', w.snow, 1), v('wind', Math.round(w.wind))];
        if (w.cloud !== null) out.push(v('cloud', Math.round(w.cloud)));
        if (w.coolingRate >= 0.5) out.push(v('cooling', w.coolingRate, 1));
        else if (w.coolingRate <= -0.5) out.push(v('warming', -w.coolingRate, 1));
        return out;
    }
</script>

<style lang="less">
    @good: #43a047;
    @fair: #fb8c00;
    @bad: #e53935;

    .detail {
        margin-top: 6px;
        padding: 6px 8px;
        border-radius: 8px;
        border-left: 3px solid @good;
        background: rgba(128, 128, 128, 0.14);
        font-size: 12px;
        text-align: left;
        &.fair {
            border-color: @fair;
        }
        &.bad {
            border-color: @bad;
        }
    }
    .top {
        display: flex;
        gap: 8px;
        align-items: baseline;
    }
    .q {
        font-weight: 700;
        .good & {
            color: @good;
        }
        .fair & {
            color: @fair;
        }
        .bad & {
            color: @bad;
        }
    }
    .temp {
        margin-left: auto;
        font-weight: 700;
    }
    .wx {
        display: flex;
        flex-wrap: wrap;
        gap: 2px 10px;
        margin-top: 3px;
        opacity: 0.85;
    }
    ul {
        margin: 4px 0 0;
        padding: 0;
        list-style: none;
    }
    li::before {
        content: '● ';
    }
    li.fair::before {
        color: @fair;
    }
    li.bad::before {
        color: @bad;
    }
    .ok {
        margin: 4px 0 0;
        color: @good;
    }
</style>

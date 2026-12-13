<!-- Today / tomorrow, each with its ice score, so the better day shows before switching. -->
<div class="icx-days" class:small role="tablist">
    {#each t.app.days as label, i}
        {@const s = scores[i]}
        <button
            role="tab"
            aria-selected={day === i}
            class:active={day === i}
            on:click={() => dispatch('day', i ? 1 : 0)}
        >
            <span class="lbl">{label}</span>
            <span class="n" style:color={s == null ? null : scoreColor(s)}>{s ?? '–'}</span>
            <span class="bar" style:background={s == null ? 'transparent' : scoreColor(s)} />
        </button>
    {/each}
</div>

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import type { Dict } from '../../i18n';
    import { scoreColor } from '../../map/grid';

    export let t: Dict;
    export let day: 0 | 1;
    /** Ice score of today and tomorrow (null while loading). */
    export let scores: [number | null, number | null];
    /** Phone header: one line, less height. */
    export let small = false;

    const dispatch = createEventDispatcher<{ day: 0 | 1 }>();
</script>

<style lang="less">
    .icx-days {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        flex: 1;
        button {
            display: grid;
            grid-template-columns: 1fr auto;
            grid-template-rows: auto 3px;
            align-items: center;
            gap: 4px 8px;
            min-height: 44px;
            padding: 6px 12px 5px;
            border-radius: 12px;
            border: 1px solid #343840;
            background: #1b1d21;
            color: #c9cdd4;
            cursor: pointer;
            text-align: left;
            font: inherit;
            &.active {
                background: #2c3037;
                border-color: #e8eaed;
                color: #fff;
            }
        }
        .lbl {
            font-size: 13px;
            font-weight: 600;
        }
        .n {
            font-size: 18px;
            font-weight: 800;
            font-variant-numeric: tabular-nums;
        }
        .bar {
            grid-column: span 2;
            height: 3px;
            border-radius: 2px;
            opacity: 0.9;
        }
        &.small button {
            min-height: 40px;
            padding: 4px 10px 4px;
        }
        &.small .n {
            font-size: 16px;
        }
    }
</style>

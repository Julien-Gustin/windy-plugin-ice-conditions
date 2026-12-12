<Card title={'☀️ ' + t.today.title[day]} info={t.today.info}>
    {#if result.today.score === null}
        <p class="muted">{t.today.none}</p>
    {:else}
        <div class="head">
            <div class="big" style:color={scoreColor(result.today.score)}>{result.today.score}<small>/100</small></div>
            <div class="grow">
                <div class="level" style:color={scoreColor(result.today.score)}>
                    {t.app.levels[levelIndex(result.today.score)]}
                </div>
                <div class="track">
                    <div
                        class="fill"
                        style:width="{result.today.score}%"
                        style:background={scoreColor(result.today.score)}
                    />
                </div>
            </div>
        </div>
        {#if best}<WindowStrip {t} w={best} />{/if}
        <ul>
            {#each result.today.factors as factor}
                <li>
                    <span class="dot" class:neg={factor.pts < 0} />
                    <span class="txt">{fill(t.today.factors[factor.key], { v: format(factor.value) })}</span>
                    <b class:neg={factor.pts < 0}>{factor.pts < 0 ? Math.round(factor.pts) : '✓'}</b>
                </li>
            {/each}
        </ul>
    {/if}
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import WindowStrip from './WindowStrip.svelte';
    import type { BestWindow } from '../../scoring/best-window';
    import { fill, levelIndex, measure, type Dict } from '../../i18n';
    import { scoreColor } from '../../map/grid';
    import type { ScoreResult } from '../../types/scoring';

    export let t: Dict;
    export let result: ScoreResult;
    /** 0 = today, 1 = tomorrow. */
    export let day: 0 | 1 = 0;
    export let best: BestWindow | null = null;

    const format = (v: number) => measure(t, v);
</script>

<style lang="less">
    .head {
        display: flex;
        align-items: center;
        gap: 14px;
    }
    .grow {
        flex: 1;
    }
    .big {
        font-size: 34px;
        font-weight: 800;
        line-height: 1;
        small {
            font-size: 12px;
            opacity: 0.6;
            font-weight: 400;
        }
    }
    .level {
        font-size: 14px;
        font-weight: 800;
        margin-bottom: 4px;
    }
    .track {
        background: rgba(128, 128, 128, 0.28);
        height: 8px;
        border-radius: 4px;
        overflow: hidden;
    }
    .fill {
        height: 100%;
        border-radius: 4px;
    }
    ul {
        list-style: none;
        margin: 8px 0 0;
        padding: 0;
        font-size: 12px;
    }
    li {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        padding: 3px 0;
        border-bottom: 1px solid rgba(128, 128, 128, 0.18);
    }
    b {
        color: #66bb6a;
    }
    b.neg {
        color: #ef5350;
    }
    .dot {
        flex: none;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #66bb6a;
        align-self: center;
        &.neg {
            background: #ef5350;
        }
    }
    .txt {
        flex: 1;
    }
</style>

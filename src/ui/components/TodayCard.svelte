<Card title={'☀️ ' + t.today.title} info={t.today.info}>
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
        <ul>
            {#each result.today.factors as factor}
                <li>
                    <span>{fill(t.today.factors[factor.key], { v: format(factor.value) })}</span>
                    <b class:neg={factor.pts < 0}>{factor.pts > 0 ? '+' : ''}{Math.round(factor.pts)}</b>
                </li>
            {/each}
        </ul>
    {/if}

    {#if best}
        <div class="win">
            <div class="win-head">
                <b>{t.window.title}</b>
                <button class="info-btn" aria-label="info" on:click={() => (winInfo = !winInfo)}>ⓘ</button>
                <span class="when" class:none={best.quality === 'none'}>
                    {t.window.days[best.dayOffset]}{#if best.start !== null && best.end !== null}
                        · {hour(best.start)} – {hour(best.end)}{/if} · {t.window.quality[best.quality]}
                </span>
            </div>
            {#if winInfo}<p class="infobox">{t.window.info}</p>{/if}
            <div class="strip">
                {#each best.hours as slot}
                    <i
                        class={slot.quality}
                        class:past={slot.past}
                        class:chosen={best.start !== null &&
                            best.end !== null &&
                            slot.hour >= best.start &&
                            slot.hour < best.end}
                        title="{hour(slot.hour)} · {slot.temp === null ? t.app.noData : num(t, slot.temp, 1) + ' °C'}"
                    />
                {/each}
            </div>
            <div class="ticks size-xs muted">
                <span>{hour(best.hours[0].hour)}</span><span>{hour(best.hours[best.hours.length - 1].hour + 1)}</span>
            </div>
        </div>
    {/if}
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import { fill, levelIndex, measure, num, type Dict } from '../../i18n';
    import type { BestWindow } from '../../scoring/best-window';
    import { scoreColor } from '../../map/grid';
    import type { ScoreResult } from '../../types/scoring';

    export let t: Dict;
    export let result: ScoreResult;
    export let best: BestWindow | null = null;

    let winInfo = false;
    const hour = (h: number) => fill(t.window.hour, { h });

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
    .win {
        margin-top: 12px;
        font-size: 12px;
    }
    .win-head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px;
        margin-bottom: 6px;
    }
    .when {
        flex-basis: 100%;
        font-weight: 600;
        color: #66bb6a;
        &.none {
            color: #ef5350;
        }
    }
    .strip {
        display: flex;
        gap: 2px;
        i {
            flex: 1;
            height: 14px;
            border-radius: 3px;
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
                box-shadow: 0 0 0 1px #fff inset;
            }
            &.past {
                opacity: 0.2;
            }
        }
    }
    .ticks {
        display: flex;
        justify-content: space-between;
        margin-top: 2px;
    }
</style>

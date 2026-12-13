<Card title={`${t.score.title} · ${t.app.days[day]}`} info={overallInfo}>
    <div class="row">
        <svg viewBox="0 0 100 100" class="ring" role="img" aria-label="{result.overall}/100">
            <circle cx="50" cy="50" r="42" class="bg" />
            <circle
                cx="50"
                cy="50"
                r="42"
                class="fg"
                stroke={scoreColor(result.overall)}
                stroke-dasharray={CIRCUMFERENCE}
                stroke-dashoffset={CIRCUMFERENCE * (1 - result.overall / 100)}
                transform="rotate(-90 50 50)"
            />
            <text x="50" y="57" text-anchor="middle" class="n">{result.overall}</text>
            <text x="50" y="72" text-anchor="middle" class="s">/100</text>
        </svg>
        <div class="verdict">
            <div class="level" style:color={scoreColor(result.overall)}>{t.app.levels[levelIndex(result.overall)]}</div>
            <div class="type">{type.icon} {type.name}</div>
            {#if best}
                <div class="line">
                    <span class="dot {best.quality}" />
                    {#if best.start !== null && best.end !== null}{fill(t.window.best, {
                            s: hour(best.start),
                            e: hour(best.end),
                        })}{:else}{t.window.quality.none}{/if}
                </div>
            {/if}
            {#if result.today.score !== null}
                <div class="line muted">
                    {t.mobile.weather} <b style:color={scoreColor(result.today.score)}>{result.today.score}</b>/100
                </div>
            {/if}
        </div>
    </div>

    <!-- Reasons to give up or to be careful: shown first, not only in the advice tab. -->
    {#if alerts.length}
        <ul class="alerts">
            {#each alerts as a}<li class={a.kind}>{a.text}</li>{/each}
        </ul>
    {/if}

    <div class="bars">
        {#each bars as bar}
            <div class="bar">
                <span class="lbl"
                    >{bar.label}<button class="info-btn" aria-label="info" on:click={() => toggle(bar.key)}>ⓘ</button
                    ></span
                >
                <b>{bar.value}</b>
                <div class="track">
                    <div
                        class="fill"
                        style:width="{bar.value}%"
                        style:background={scoreColor(bar.bad ? 100 - bar.value : bar.value)}
                    />
                </div>
            </div>
            {#if open === bar.key}
                <p class="infobox">
                    {t.score.info[bar.key]}<br /><b>{t.score.explain.yours}</b><br />{explain(bar.key, result, t)}
                </p>
            {/if}
        {/each}
    </div>

    <!-- Shown only when hours are missing; the model comparison gives the forecast reliability. -->
    {#if result.confidence < 0.9}
        <div class="size-xs muted conf">
            {t.score.confidence} : {num(t, result.confidence * 100)} %
            <button class="info-btn" on:click={() => toggle('confidence')}>ⓘ</button>
        </div>
        {#if open === 'confidence'}<p class="infobox">{t.score.info.confidence}</p>{/if}
    {/if}
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import { fill, levelIndex, measure, num, type Dict } from '../../i18n';
    import type { BestWindow } from '../../scoring/best-window';
    import { scoreColor } from '../../map/grid';
    import type { ScoreResult } from '../../types/scoring';
    import { explain } from '../explain';

    export let t: Dict;
    export let result: ScoreResult;
    export let day: 0 | 1 = 0;
    /** Suggested climbing window of the day, summarised under the verdict. */
    export let best: BestWindow | null = null;

    const hour = (h: number) => fill(t.window.hour, { h });
    $: type = t.iceType.types[result.pattern];
    $: alerts = [
        ...result.decision.bail.map(r => ({
            kind: 'bail',
            text: fill(t.advice.bail[r.key], { v: measure(t, r.value) }),
        })),
        ...result.decision.warnings.map(r => ({
            kind: 'warn',
            text: fill(t.advice.warn[r.key], { v: measure(t, r.value) }),
        })),
    ];

    const CIRCUMFERENCE = 2 * Math.PI * 42;
    type Key = 'formation' | 'preservation' | 'thaw';
    let open: Key | 'confidence' | null = null;
    const toggle = (k: Key | 'confidence') => (open = open === k ? null : k);

    $: overallInfo = `${t.score.info.overall}\n\n${t.score.explain.yours}\n${explain('overall', result, t)}`;
    $: bars = [
        { key: 'formation' as Key, label: t.score.formation, value: result.formation, bad: false },
        { key: 'preservation' as Key, label: t.score.preservation, value: result.preservation, bad: false },
        { key: 'thaw' as Key, label: t.score.thawRisk, value: result.thawRisk, bad: true },
    ];
</script>

<style lang="less">
    .row {
        display: flex;
        align-items: center;
        gap: 16px;
        margin: 4px 0 10px;
    }
    .ring {
        width: 108px;
        height: 108px;
        flex: none;
    }
    .bg {
        fill: none;
        stroke: #33373f;
        stroke-width: 9;
    }
    .fg {
        fill: none;
        stroke-width: 9;
        stroke-linecap: round;
        transition: stroke-dashoffset 0.6s ease;
    }
    .n {
        font-size: 32px;
        font-weight: 800;
        fill: #fff;
    }
    .s {
        font-size: 10px;
        fill: #a4a9b3;
    }
    .verdict {
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
    }
    .level {
        font-size: 22px;
        font-weight: 800;
        line-height: 1.1;
    }
    .type {
        font-size: 13px;
        font-weight: 600;
    }
    .line {
        font-size: 13px;
        display: flex;
        align-items: center;
        gap: 6px;
        b {
            font-weight: 800;
        }
    }
    .muted {
        color: #a4a9b3;
    }
    .dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        flex: none;
        background: #e53935;
        &.good {
            background: #43a047;
        }
        &.fair {
            background: #fb8c00;
        }
    }
    .alerts {
        list-style: none;
        margin: 0 0 10px;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
        li {
            font-size: 13px;
            line-height: 1.4;
            padding: 6px 10px;
            border-radius: 10px;
            background: rgba(251, 140, 0, 0.14);
            color: #ffcc80;
            &.bail {
                background: rgba(229, 57, 53, 0.16);
                color: #ff9e9b;
                font-weight: 600;
            }
        }
    }
    .bars {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    .bar {
        display: grid;
        grid-template-columns: 1fr auto;
        align-items: center;
        gap: 4px 8px;
        font-size: 13px;
        .lbl {
            color: #c9cdd4;
        }
        b {
            font-size: 15px;
            font-variant-numeric: tabular-nums;
        }
        .info-btn {
            padding: 0 6px;
            font-size: 13px;
        }
    }
    .track {
        grid-column: span 2;
        background: #33373f;
        height: 6px;
        border-radius: 3px;
        overflow: hidden;
    }
    .fill {
        height: 100%;
        border-radius: 3px;
        transition: width 0.5s ease;
    }
    .conf {
        margin-top: 8px;
    }
</style>

<Card title={`${t.score.title} · ${t.app.days[day]}`} info={overallInfo}>
    <div class="row">
        <svg viewBox="0 0 100 100" class="ring">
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
            <text x="50" y="55" text-anchor="middle" class="n" fill={scoreColor(result.overall)}>{result.overall}</text>
            <text x="50" y="70" text-anchor="middle" class="s">/100</text>
        </svg>
        <div class="level" style:color={scoreColor(result.overall)}>{t.app.levels[levelIndex(result.overall)]}</div>
    </div>

    {#each bars as bar}
        <div class="bar">
            <span>{bar.label} <button class="info-btn" on:click={() => toggle(bar.key)}>ⓘ</button></span>
            <div class="track">
                <div
                    class="fill"
                    style:width="{bar.value}%"
                    style:background={scoreColor(bar.bad ? 100 - bar.value : bar.value)}
                />
            </div>
            <b>{bar.value}<small>/100</small></b>
        </div>
        {#if open === bar.key}
            <p class="infobox">
                {t.score.info[bar.key]}<br /><b>{t.score.explain.yours}</b><br />{explain(bar.key, result, t)}
            </p>
        {/if}
    {/each}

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
    import { levelIndex, num, type Dict } from '../../i18n';
    import { scoreColor } from '../../map/grid';
    import type { ScoreResult } from '../../types/scoring';
    import { explain } from '../explain';

    export let t: Dict;
    export let result: ScoreResult;
    export let day: 0 | 1 = 0;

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
        gap: 14px;
        margin-bottom: 8px;
    }
    .ring {
        width: 104px;
        height: 104px;
        flex: none;
    }
    .bg {
        fill: none;
        stroke: rgba(128, 128, 128, 0.25);
        stroke-width: 9;
    }
    .fg {
        fill: none;
        stroke-width: 9;
        stroke-linecap: round;
        transition: stroke-dashoffset 0.6s ease;
    }
    .n {
        font-size: 30px;
        font-weight: 800;
    }
    .s {
        font-size: 10px;
        fill: currentColor;
        opacity: 0.6;
    }
    .level {
        font-size: 18px;
        font-weight: 800;
    }
    .bar {
        display: grid;
        grid-template-columns: 120px 1fr 52px;
        gap: 8px;
        align-items: center;
        font-size: 13px;
        margin: 5px 0;
        small {
            opacity: 0.6;
            font-weight: 400;
            font-size: 10px;
        }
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
        transition: width 0.5s ease;
    }
    .conf {
        margin-top: 6px;
    }
</style>

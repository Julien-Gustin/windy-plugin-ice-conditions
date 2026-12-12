<Card title={t.chart.title} info={t.chart.info}>
    <div class="range">
        <label
            >{t.settings.pastDays}<input
                type="number"
                min="1"
                max="14"
                bind:value={pastDays}
                on:change={() => dispatch('range')}
            /></label
        >
        <label
            >{t.settings.forecastDays}<input
                type="number"
                min="1"
                max="10"
                bind:value={forecastDays}
                on:change={() => dispatch('range')}
            /></label
        >
    </div>
    <svg viewBox="0 0 {chart.width} {chart.height}" class="chart">
        <rect
            x={chart.plot.x0}
            y={chart.zeroY}
            width={chart.plot.x1 - chart.plot.x0}
            height={Math.max(0, chart.plot.y1 - chart.zeroY)}
            class="cold"
        />
        {#each chart.yTicks as tick}
            <line x1={chart.plot.x0} x2={chart.plot.x1} y1={tick.y} y2={tick.y} class="grid" />
            <text x="24" y={tick.y + 3} text-anchor="end">{tick.label}</text>
        {/each}
        {#each chart.xTicks as tick}<text x={tick.x} y={chart.height - 3} text-anchor="middle">{tick.label}</text
            >{/each}
        <line x1={chart.plot.x0} x2={chart.plot.x1} y1={chart.zeroY} y2={chart.zeroY} class="zero" />
        {#if chart.nowX !== null}<line
                x1={chart.nowX}
                x2={chart.nowX}
                y1={chart.plot.y0}
                y2={chart.plot.y1}
                class="now"
            />{/if}
        <path d={chart.historyPath} class="hist" />
        <path d={chart.forecastPath} class="fcst" />
    </svg>
    <div class="size-xs muted">
        <span class="dot hist-dot" />{t.chart.history} <span class="dot fcst-dot" />{t.chart.forecast}
    </div>
    <div class="kpis">
        <div><span>{fill(t.chart.fddPast, { n: pastDays })}</span><b>{num(t, displayedPastFdd(data), 1)}</b></div>
        <div><span>{t.chart.fddForecast}</span><b>{num(t, result.fddForecast, 1)}</b></div>
        <div><span>{t.chart.freezingDays}</span><b>{result.consecutiveFreezingDays}</b></div>
    </div>
</Card>

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import Card from './Card.svelte';
    import { fill, num, type Dict } from '../../i18n';
    import { displayedPastFdd } from '../display-window';
    import type { ScoreResult } from '../../types/scoring';
    import type { Forecast } from '../../types/weather';
    import { buildChart } from '../chart';

    export let t: Dict;
    export let data: Forecast;
    export let result: ScoreResult;
    /** Displayed range only: scores always use fixed analysis windows. */
    export let pastDays: number;
    export let forecastDays: number;

    const dispatch = createEventDispatcher<{ range: void }>();

    $: chart = buildChart(data);
</script>

<style lang="less">
    .range {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin-bottom: 6px;
        label {
            display: flex;
            flex-direction: column;
            font-size: 11px;
            opacity: 0.85;
            gap: 2px;
        }
        input {
            border-radius: 8px;
            border: 1px solid rgba(128, 128, 128, 0.35);
            padding: 4px 6px;
            background: rgba(255, 255, 255, 0.06);
            color: inherit;
            font-size: 13px;
        }
    }
    .chart {
        width: 100%;
        border-radius: 8px;
        text {
            fill: currentColor;
            font-size: 8px;
            opacity: 0.8;
        }
        .cold {
            fill: rgba(41, 182, 246, 0.12);
        }
        .grid {
            stroke: rgba(128, 128, 128, 0.22);
        }
        .zero {
            stroke: #29b6f6;
            stroke-dasharray: 3 2;
        }
        .now {
            stroke: rgba(128, 128, 128, 0.7);
            stroke-dasharray: 1 2;
        }
        .hist,
        .fcst {
            fill: none;
            stroke-width: 1.8;
            stroke-linejoin: round;
        }
        .hist {
            stroke: #b0bec5;
        }
        .fcst {
            stroke: #ff9800;
        }
    }
    .dot {
        display: inline-block;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        margin: 0 3px 0 6px;
    }
    .hist-dot {
        background: #b0bec5;
    }
    .fcst-dot {
        background: #ff9800;
    }
    .kpis {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        margin-top: 10px;
        div {
            background: rgba(128, 128, 128, 0.14);
            border-radius: 10px;
            padding: 6px 8px;
            display: flex;
            flex-direction: column;
        }
        span {
            font-size: 10px;
            opacity: 0.7;
        }
        b {
            font-size: 18px;
        }
    }
</style>

<Card title={`📋 ${t.bulletin.title} · ${t.app.days[day]}`} info={t.bulletin.info}>
    {#if best}<WindowStrip {t} w={best} />{/if}
    {#each lines as line}<p class="line">{line}</p>{/each}

    <table>
        <tr><th /><th>{t.bulletin.table.past}</th><th>{t.bulletin.table.next}</th></tr>
        <tr
            ><td>❄️ {t.bulletin.table.snow}</td><td>{value(report.snowPastCm, report.hasPrecipData, 1)}</td><td
                >{value(report.snowNextCm, report.hasPrecipData, 1)}</td
            ></tr
        >
        <tr
            ><td>🌧️ {t.bulletin.table.rain}</td><td>{value(report.rainPastMm, report.hasPrecipData, 1)}</td><td
                >{value(report.rainNextMm, report.hasPrecipData, 1)}</td
            ></tr
        >
        <tr
            ><td>💨 {t.bulletin.table.wind}</td><td>–</td><td
                >{value(report.maxWindKmh, report.hasWindData, 0)}{#if report.hasWindData && report.maxWindDir !== null}
                    <span class="dir" title="{Math.round(report.maxWindDir)}°"
                        ><span class="arrow" style:transform="rotate({report.maxWindDir + 180}deg)">↑</span>
                        {t.bulletin.compass[compassIndex(report.maxWindDir)]}</span
                    >{/if}</td
            ></tr
        >
        <tr><td>💨 {t.bulletin.table.gust}</td><td>–</td><td>{value(report.maxGustKmh, report.hasWindData, 0)}</td></tr>
        <tr
            ><td>⛄ {t.bulletin.table.depth}</td><td colspan="2"
                >{report.snowDepthCm === null ? t.app.noData : num(t, report.snowDepthCm)}</td
            ></tr
        >
    </table>
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import WindowStrip from './WindowStrip.svelte';
    import type { BestWindow } from '../../scoring/best-window';
    import { num, type Dict } from '../../i18n';
    import type { Bulletin } from '../../scoring/bulletin';
    import type { WeatherReport } from '../../types/weather';
    import { compassIndex } from '../../utils/series';
    import { bulletinLines } from '../bulletin-text';

    export let t: Dict;
    export let bulletin: Bulletin;
    export let report: WeatherReport;
    export let day: 0 | 1 = 0;
    export let best: BestWindow | null = null;

    $: lines = bulletinLines(t, bulletin, day);
    const value = (v: number, available: boolean, digits: number) => (available ? num(t, v, digits) : t.app.noData);
</script>

<style lang="less">
    /* Arrow points where the wind blows to. */
    .dir {
        margin-left: 4px;
        opacity: 0.85;
        .arrow {
            display: inline-block;
        }
    }
    .line {
        margin: 0 0 6px;
        font-size: 13px;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
        margin-top: 8px;
    }
    th {
        font-size: 11px;
        opacity: 0.65;
        font-weight: 500;
    }
    th,
    td {
        padding: 4px;
        text-align: left;
        border-bottom: 1px solid rgba(128, 128, 128, 0.2);
    }
</style>

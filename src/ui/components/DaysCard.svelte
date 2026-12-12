<Card title={`📅 ${t.days.title}`} info={t.days.info}>
    <table>
        <thead>
            <tr>
                <th />
                <th>{t.days.temp}</th>
                <th>🌧️ mm</th>
                <th>❄️ cm</th>
                <th>💨 km/h</th>
            </tr>
        </thead>
        <tbody>
            {#each rows as r}
                <tr class:past={r.offset < 0} class:chosen={r.offset === day}>
                    <td>{label(r)}</td>
                    <td
                        ><span style:color={tempColor(r.min)}>{Math.round(r.min)}</span> /
                        <span style:color={tempColor(r.max)}>{Math.round(r.max)}</span>°</td
                    >
                    <td class:hl={r.rainMm >= 0.2}>{r.rainMm >= 0.1 ? num(t, r.rainMm, 1) : '–'}</td>
                    <td class:hl={r.snowCm >= 1}>{r.snowCm >= 0.5 ? num(t, r.snowCm) : '–'}</td>
                    <td class:hl={r.gustKmh >= 50}>
                        {Math.round(r.windKmh)}{#if r.gustKmh > r.windKmh + 10}<small>
                                ({Math.round(r.gustKmh)})</small
                            >{/if}
                        {#if r.windDir !== null}<span
                                class="arrow"
                                title={t.days.compass[compassIndex(r.windDir)]}
                                style:transform="rotate({r.windDir + 180}deg)">↑</span
                            >{/if}
                    </td>
                </tr>
            {/each}
        </tbody>
    </table>
    {#if snowDepthCm !== null}<p class="depth">⛄ {fill(t.days.depth, { v: num(t, snowDepthCm) })}</p>{/if}
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import { fill, num, type Dict } from '../../i18n';
    import type { DayRow } from '../../scoring/days';
    import { compassIndex } from '../../utils/series';

    export let t: Dict;
    export let rows: DayRow[];
    export let day: 0 | 1 = 0;
    export let snowDepthCm: number | null = null;

    const label = (r: DayRow) =>
        r.offset === 0 || r.offset === 1
            ? t.app.days[r.offset]
            : new Date(`${r.date}T12:00`).toLocaleDateString(t.app.locale, { weekday: 'short', day: 'numeric' });
    /** Blue when freezing, orange when thawing. */
    const tempColor = (v: number) => (v > 0.5 ? '#ff9800' : v < -0.5 ? '#64b5f6' : null);
</script>

<style lang="less">
    table {
        width: 100%;
        font-size: 12px;
        border-collapse: collapse;
    }
    th {
        font-weight: 400;
        opacity: 0.65;
        text-align: right;
        white-space: nowrap;
    }
    td {
        padding: 3px 0;
        text-align: right;
        border-top: 1px solid rgba(128, 128, 128, 0.18);
        white-space: nowrap;
    }
    td:first-child {
        text-align: left;
    }
    td:nth-child(2) {
        font-weight: 700;
    }
    .hl {
        font-weight: 700;
        color: #ef5350;
    }
    tr.past {
        opacity: 0.5;
    }
    tr.chosen td {
        background: rgba(128, 128, 128, 0.15);
        font-weight: 700;
    }
    small {
        opacity: 0.7;
    }
    .arrow {
        display: inline-block;
        margin-left: 2px;
    }
    .depth {
        margin: 6px 0 0;
        font-size: 12px;
        opacity: 0.8;
    }
</style>

<Card title={t.compare.title} info={t.compare.info}>
    {#if status === 'loading'}
        <p class="muted">{t.compare.loading}</p>
    {:else if status === 'error' || !result}
        <p class="muted">{t.compare.error}</p>
    {:else}
        <table>
            <thead><tr><th>{t.compare.model}</th><th>{t.compare.overall}</th><th>{t.compare.today}</th></tr></thead>
            <tbody>
                {#each result.runs as run, i}
                    <tr class:used={i === 0}>
                        <td>{t.settings.models[run.model] ?? run.model}</td>
                        <td style:color={scoreColor(run.result.overall)}>{run.result.overall}</td>
                        <td style:color={run.result.today.score == null ? null : scoreColor(run.result.today.score)}>
                            {run.result.today.score ?? t.app.noData}
                        </td>
                    </tr>
                {/each}
            </tbody>
            <tfoot>
                <tr>
                    <td>{t.compare.agreement}</td>
                    <td
                        ><span class="badge {result.reliability}" title={fill(t.compare.spread, { v: result.spread })}
                            >{t.compare.reliability[result.reliability]}</span
                        ></td
                    >
                    <td>
                        {#if result.weather}
                            <span
                                class="badge {result.weather.reliability}"
                                title={fill(t.compare.spread, { v: result.weather.spread })}
                                >{t.compare.reliability[result.weather.reliability]}</span
                            >
                        {/if}
                    </td>
                </tr>
            </tfoot>
        </table>
    {/if}
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import { fill, type Dict } from '../../i18n';
    import { scoreColor } from '../../map/grid';
    import type { Agreement } from '../../scoring/compare';

    export let t: Dict;
    export let status: 'loading' | 'error' | 'ready';
    export let result: Agreement | null;
</script>

<style lang="less">
    .badge {
        font-size: 11px;
        font-weight: 700;
        &.high {
            color: #66bb6a;
        }
        &.medium {
            color: #fdd835;
        }
        &.low {
            color: #ef5350;
        }
    }
    table {
        width: 100%;
        font-size: 12px;
        border-collapse: collapse;
    }
    th {
        text-align: left;
        font-weight: 400;
        opacity: 0.65;
    }
    th:not(:first-child),
    td:not(:first-child) {
        text-align: right;
        font-weight: 700;
    }
    td {
        padding: 3px 0;
        border-top: 1px solid rgba(128, 128, 128, 0.18);
    }
    tfoot td {
        border-top: 1px solid rgba(128, 128, 128, 0.45);
        padding-top: 5px;
    }
    tfoot td:first-child {
        opacity: 0.65;
    }
    tr.used td:first-child {
        font-weight: 700;
    }
</style>

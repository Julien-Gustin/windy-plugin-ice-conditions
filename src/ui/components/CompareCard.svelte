<Card title={t.compare.title} info={t.compare.info}>
    {#if status === 'loading'}
        <p class="muted">{t.compare.loading}</p>
    {:else if status === 'error' || !result}
        <p class="muted">{t.compare.error}</p>
    {:else}
        <div class="verdict {result.reliability}">
            {fill(t.compare.reliability[result.reliability], { v: result.spread })}
        </div>
        <table>
            <thead><tr><th>{t.compare.model}</th><th>{t.compare.overall}</th><th>{t.compare.today}</th></tr></thead>
            <tbody>
                {#each result.runs as run, i}
                    <tr class:used={i === 0}>
                        <td>{t.settings.models[run.model] ?? run.model}</td>
                        <td style:color={scoreColor(run.result.overall)}>{run.result.overall}</td>
                        <td>{run.result.today.score ?? t.app.noData}</td>
                    </tr>
                {/each}
            </tbody>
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
    .verdict {
        font-weight: 700;
        margin-bottom: 6px;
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
    tr.used td:first-child {
        font-weight: 700;
    }
</style>

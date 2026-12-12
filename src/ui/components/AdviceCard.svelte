<Card title={'💡 ' + t.advice.title} info={t.advice.info}>
    <p class="lead">{t.advice.byType[result.pattern]}</p>

    {#if hasAttention}
        <div class="sub">{t.advice.attention}</div>
        <ul>
            {#each result.decision.bail as r}<li class="bail">
                    ⛔ {fill(t.advice.bail[r.key], { v: format(r.value) })}
                </li>{/each}
            {#each result.decision.warnings as r}<li class="warn">
                    ⚠️ {fill(t.advice.warn[r.key], { v: format(r.value) })}
                </li>{/each}
            {#each result.decision.consider as r}<li>
                    • {fill(t.advice.consider[r.key], { v: format(r.value) })}
                </li>{/each}
        </ul>
    {/if}

    <div class="sub">🔎 {t.advice.onSiteTitle}</div>
    <ul class="small">
        {#each t.advice.onSite as item}<li>• {item}</li>{/each}
    </ul>

    <p class="size-xs muted disclaimer">⚠️ {t.advice.disclaimer}</p>
    <p class="size-xs muted">{t.app.source} {t.advice.credit}</p>
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import { fill, measure, type Dict } from '../../i18n';
    import type { ScoreResult } from '../../types/scoring';

    export let t: Dict;
    export let result: ScoreResult;

    const format = (v: number) => measure(t, v);

    $: hasAttention =
        result.decision.bail.length + result.decision.warnings.length + result.decision.consider.length > 0;
</script>

<style lang="less">
    .lead {
        margin: 0 0 6px;
        font-weight: 600;
    }
    .sub {
        font-weight: 700;
        font-size: 12px;
        margin: 10px 0 4px;
        opacity: 0.85;
    }
    ul {
        list-style: none;
        margin: 4px 0;
        padding: 0;
        font-size: 13px;
        &.small {
            font-size: 12px;
            opacity: 0.85;
        }
    }
    .bail {
        color: #ef5350;
    }
    .warn {
        color: #ffa726;
    }
    .disclaimer {
        border-top: 1px solid rgba(128, 128, 128, 0.3);
        padding-top: 6px;
    }
</style>

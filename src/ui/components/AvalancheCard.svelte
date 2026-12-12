<Card title={'🏔️ ' + t.avalanche.title} info={t.avalanche.info}>
    {#if avalanche.level === null}
        <p class="muted size-s">{t.avalanche.none}</p>
    {:else}
        <div class="scale">
            {#each COLORS as color, i}
                <div class="step" class:on={avalanche.level === i + 1} style:background={color}>
                    {t.avalanche.levels[i]}
                </div>
            {/each}
        </div>
        <div class="size-xs muted">{detail}</div>
        <p class="size-s">
            {t.avalanche.advice[avalanche.level - 1]}{#if avalanche.rainOnSnow}
                {t.avalanche.rainOnSnow}{/if}
        </p>
    {/if}
    <p class="size-s"><a href={t.avalanche.url} target="_blank" rel="noopener noreferrer">🔗 {t.avalanche.link}</a></p>
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import { fill, num, type Dict } from '../../i18n';
    import type { AvalancheIndicator } from '../../types/weather';

    export let t: Dict;
    export let avalanche: AvalancheIndicator;

    /** Colours of the European avalanche danger scale, levels 1-4. */
    const COLORS = ['#7cb342', '#fdd835', '#fb8c00', '#e53935'];

    $: detail = fill(t.avalanche.detail, {
        s24: num(t, avalanche.snow24Cm),
        s72: num(t, avalanche.snow72Cm),
        w: num(t, avalanche.windKmh),
    });
</script>

<style lang="less">
    .scale {
        display: flex;
        gap: 3px;
        margin-bottom: 6px;
    }
    .step {
        flex: 1;
        text-align: center;
        font-size: 10px;
        padding: 6px 2px;
        border-radius: 6px;
        color: #000;
        opacity: 0.28;
        font-weight: 600;
        &.on {
            opacity: 1;
            transform: scale(1.06);
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
        }
    }
    a {
        color: #29b6f6;
    }
</style>

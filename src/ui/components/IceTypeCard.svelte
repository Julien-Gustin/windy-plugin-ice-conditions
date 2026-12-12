<Card title={`${t.iceType.title} · ${t.app.days[day]}`}>
    <div class="row">
        <svg viewBox="0 0 90 44" class="mini">
            <line x1="0" x2="90" y1="22" y2="22" class="zero" />
            <path d={curvePath(pattern)} class="curve" />
        </svg>
        <div>
            <div class="name">{type.icon} {type.name}</div>
            <div class="size-s">{type.desc}</div>
        </div>
    </div>
    {#if cooling}
        <div class="evidence" class:drastic={cooling.kind === 'drastic'}>
            {cooling.kind === 'drastic' ? '💥' : '📉'}
            {fill(t.iceType.cooling[cooling.kind], {
                v: num(t, cooling.dropC),
                h: cooling.hours,
                n: Math.max(1, Math.round(cooling.hours / 24)),
                end: num(t, cooling.endC),
                when: fill(cooling.future ? t.iceType.cooling.future : t.iceType.cooling.past, {
                    date: formatDate(cooling.date),
                }),
            })}
        </div>
    {/if}
    <div class="size-xs muted">{t.iceType.note}</div>
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import { fill, num, type Dict } from '../../i18n';
    import type { CoolingEvent } from '../../scoring/cooling';
    import type { Pattern } from '../../types/scoring';
    import { curvePath } from '../ice-type';

    export let t: Dict;
    export let pattern: Pattern;
    export let day: 0 | 1 = 0;
    export let cooling: CoolingEvent | null = null;

    const formatDate = (date: string) =>
        new Date(`${date}T12:00:00Z`).toLocaleDateString(t.app.locale, {
            day: 'numeric',
            month: 'short',
            timeZone: 'UTC',
        });

    $: type = t.iceType.types[pattern];
</script>

<style lang="less">
    .evidence {
        font-size: 12px;
        font-weight: 600;
        padding: 6px 8px;
        margin-bottom: 6px;
        border-radius: 8px;
        background: rgba(251, 140, 0, 0.15);
        border-left: 3px solid #fb8c00;
        &.drastic {
            background: rgba(229, 57, 53, 0.15);
            border-left-color: #e53935;
        }
    }
    .row {
        display: flex;
        gap: 12px;
        align-items: center;
        margin-bottom: 6px;
    }
    .mini {
        width: 90px;
        flex: none;
        background: rgba(41, 182, 246, 0.08);
        border-radius: 8px;
    }
    .zero {
        stroke: #29b6f6;
        stroke-dasharray: 3 2;
        stroke-width: 0.8;
    }
    .curve {
        fill: none;
        stroke: #ff9800;
        stroke-width: 2;
        stroke-linejoin: round;
    }
    .name {
        font-weight: 800;
        font-size: 15px;
        margin-bottom: 2px;
    }
</style>

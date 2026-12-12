<Card title={t.iceType.title}>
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
    <div class="size-xs muted">{t.iceType.note}</div>
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import type { Dict } from '../../i18n';
    import type { Pattern } from '../../types/scoring';
    import { curvePath } from '../ice-type';

    export let t: Dict;
    export let pattern: Pattern;

    $: type = t.iceType.types[pattern];
</script>

<style lang="less">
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

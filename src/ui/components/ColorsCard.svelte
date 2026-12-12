<Card title={'🎨 ' + t.colors.title}>
    {#each t.colors.items as item}
        <div class="row">
            <span class="dot" style:background={item.dot} />
            <div><b>{item.name}</b><br /><span class="size-xs">{item.text}</span></div>
        </div>
    {/each}
</Card>

<script lang="ts">
    import Card from './Card.svelte';
    import type { Dict } from '../../i18n';

    export let t: Dict;
</script>

<style lang="less">
    .row {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        margin: 8px 0;
    }
    .dot {
        flex: none;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        margin-top: 2px;
        border: 1px solid rgba(128, 128, 128, 0.5);
    }
</style>

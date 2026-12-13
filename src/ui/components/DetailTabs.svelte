<!-- Groups the detail cards, instead of one long scroll. -->
<div class="icx-tabs" role="tablist">
    {#each TABS as key}
        <button role="tab" aria-selected={tab === key} class:active={tab === key} on:click={() => (tab = key)}
            >{t.tabs[key]}</button
        >
    {/each}
</div>

<script lang="ts" context="module">
    export const TABS = ['overview', 'ice', 'weather', 'snow', 'models'] as const;
    export type Tab = (typeof TABS)[number];
</script>

<script lang="ts">
    import type { Dict } from '../../i18n';

    export let t: Dict;
    export let tab: Tab;
</script>

<style lang="less">
    /* Own background: readable whatever the pane colour behind it. */
    .icx-tabs {
        display: flex;
        gap: 2px;
        margin: 14px 0 0;
        padding: 4px;
        border-radius: 12px;
        border: 1px solid #2f333a;
        background: #23262b;
        overflow-x: auto;
        scrollbar-width: none;
        button {
            flex: 1 0 auto;
            min-height: 36px;
            padding: 0 8px;
            border: 0;
            border-radius: 9px;
            background: none;
            color: #c9cdd4;
            font: inherit;
            font-size: 13px;
            cursor: pointer;
            &.active {
                background: #e8eaed;
                color: #1b1d21;
                font-weight: 700;
            }
        }
    }
</style>

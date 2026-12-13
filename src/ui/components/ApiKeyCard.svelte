<!-- Optional Open-Meteo API key, folded by default: almost nobody needs one. -->
<Card>
    <button class="toggle" aria-expanded={open} on:click={() => (open = !open)}>
        <span>🔑 {t.apiKey.title}</span>
        <span class="state" class:on={active}>{active ? t.apiKey.active : t.apiKey.none}</span>
    </button>
    {#if open}
        <p class="text">{t.apiKey.info}</p>
        <form on:submit|preventDefault={save}>
            <input
                type="password"
                autocomplete="off"
                spellcheck="false"
                placeholder={t.apiKey.placeholder}
                bind:value={draft}
            />
            <button type="submit" class="primary" disabled={!draft.trim()}>{t.apiKey.save}</button>
        </form>
        {#if active}<button class="remove" on:click={remove}>{t.apiKey.remove}</button>{/if}
    {/if}
</Card>

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import Card from './Card.svelte';
    import type { Dict } from '../../i18n';

    export let t: Dict;
    /** A key is set (it is never shown back). */
    export let active: boolean;

    const dispatch = createEventDispatcher<{ key: string }>();
    let open = false;
    let draft = '';

    function save() {
        dispatch('key', draft.trim());
        draft = '';
    }
    function remove() {
        dispatch('key', '');
    }
</script>

<style lang="less">
    .toggle {
        display: flex;
        width: 100%;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font-weight: 700;
        cursor: pointer;
        text-align: left;
    }
    .state {
        font-size: 11px;
        font-weight: 400;
        opacity: 0.65;
        &.on {
            color: #43a047;
            opacity: 1;
        }
    }
    .text {
        margin: 8px 0;
        font-size: 12px;
        opacity: 0.8;
        white-space: pre-line;
    }
    form {
        display: flex;
        gap: 6px;
    }
    input {
        flex: 1;
        min-width: 0;
        padding: 6px 8px;
        border-radius: 8px;
        border: 1px solid rgba(128, 128, 128, 0.35);
        background: rgba(0, 0, 0, 0.25);
        color: inherit;
    }
    button.primary,
    .remove {
        padding: 6px 12px;
        border-radius: 8px;
        border: 0;
        cursor: pointer;
        color: #fff;
    }
    button.primary {
        background: #29b6f6;
        &:disabled {
            opacity: 0.4;
            cursor: default;
        }
    }
    .remove {
        margin-top: 6px;
        background: rgba(229, 57, 53, 0.8);
    }
</style>

<Card title={'⭐ ' + t.favorites.title} info={t.favorites.info}>
    {#if favorites.length}
        <ul>
            {#each shown as fav (fav.id)}
                {@const s = scores[fav.id]}
                <li class:active={fav.id === activeId}>
                    <span class="rank">{s ? ranked.indexOf(fav) + 1 : ''}</span>
                    <button class="name" on:click={() => dispatch('select', fav)}>
                        {fav.name}
                        <small class="muted"
                            >{fav.site.altitude !== null ? `${fav.site.altitude} m` : ''}{fav.site.aspect !== 'none'
                                ? ` · ${t.site.aspects[fav.site.aspect]}`
                                : ''}</small
                        >
                    </button>
                    {#if s}
                        <span class="pill" style:background={scoreColor(s.overall)} title={t.score.title}
                            >{s.overall}</span
                        >
                        <span class="pill today" title={t.today.title[day]}>{s.today ?? '–'}</span>
                    {:else}
                        <span class="muted">…</span>
                    {/if}
                    <button
                        class="x"
                        aria-label={t.favorites.remove}
                        title={t.favorites.remove}
                        on:click={() => dispatch('remove', fav.id)}>✕</button
                    >
                    {#if fav.id === activeId && fav.routes?.length}
                        <p class="routes">{fav.routes.join(' · ')}</p>
                    {/if}
                </li>
            {/each}
        </ul>
        {#if ranked.length > TOP}
            <button class="more" on:click={() => (showAll = !showAll)}>
                {showAll ? t.favorites.less : fill(t.favorites.more, { n: ranked.length - TOP })}
            </button>
        {/if}
    {:else}
        <p class="muted">{t.favorites.empty}</p>
    {/if}

    {#if canAdd}
        <form class="add" on:submit|preventDefault={add}>
            <input bind:value={name} placeholder={t.favorites.name} maxlength="60" />
            <button type="submit" disabled={!name.trim()}>☆ {t.favorites.add}</button>
        </form>
    {/if}
</Card>

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import Card from './Card.svelte';
    import { fill, type Dict } from '../../i18n';
    import { rankFavorites, topFavorites } from '../favorites-rank';
    import { scoreColor } from '../../map/grid';
    import type { Favorite } from '../../storage/user-data';

    export let t: Dict;
    export let favorites: Favorite[];
    /** Overall / today score per favourite id (missing = loading). */
    export let scores: Record<string, { overall: number; today: number | null } | undefined>;
    export let activeId: string | null;
    export let day: 0 | 1 = 0;
    /** A location is selected and is not a favourite yet. */
    export let canAdd: boolean;

    const dispatch = createEventDispatcher<{ select: Favorite; remove: string; add: string }>();

    /** Ranked best first; the top ones only, unless the user asks for all. */
    const TOP = 5;
    let showAll = false;
    $: ranked = rankFavorites(favorites, scores);
    $: shown = showAll ? ranked : topFavorites(ranked, TOP, activeId);
    let name = '';

    function add() {
        if (!name.trim()) return;
        dispatch('add', name.trim());
        name = '';
    }
</script>

<style lang="less">
    .rank {
        min-width: 14px;
        font-size: 11px;
        font-weight: 700;
        opacity: 0.6;
        text-align: right;
    }
    .more {
        width: 100%;
        margin-top: 4px;
        padding: 6px;
        border: 1px solid rgba(128, 128, 128, 0.3);
        border-radius: 8px;
        background: none;
        color: inherit;
        font-size: 12px;
        cursor: pointer;
    }
    .routes {
        flex-basis: 100%;
        margin: 2px 0 4px;
        font-size: 11px;
        line-height: 1.4;
        opacity: 0.75;
    }
    ul {
        list-style: none;
        margin: 0;
        padding: 0;
    }
    li {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        padding: 4px 6px;
        border-radius: 8px;
        &.active {
            background: rgba(41, 182, 246, 0.15);
        }
    }
    .name {
        flex: 1;
        text-align: left;
        border: 0;
        background: none;
        color: inherit;
        cursor: pointer;
        font-size: 13px;
        padding: 0;
        small {
            margin-left: 4px;
        }
    }
    .pill {
        min-width: 26px;
        text-align: center;
        border-radius: 999px;
        padding: 1px 6px;
        font-size: 12px;
        font-weight: 700;
        color: #111;
        &.today {
            background: rgba(128, 128, 128, 0.3);
            color: inherit;
        }
    }
    .x {
        border: 0;
        background: none;
        color: inherit;
        opacity: 0.5;
        cursor: pointer;
    }
    .add {
        display: flex;
        gap: 6px;
        margin-top: 8px;
        input {
            flex: 1;
            min-width: 0;
            border-radius: 8px;
            border: 1px solid rgba(128, 128, 128, 0.35);
            padding: 4px 6px;
            background: rgba(255, 255, 255, 0.06);
            color: inherit;
        }
        button {
            border: 0;
            border-radius: 8px;
            background: #29b6f6;
            color: #fff;
            padding: 4px 10px;
            cursor: pointer;
            &:disabled {
                opacity: 0.4;
                cursor: default;
            }
        }
    }
</style>

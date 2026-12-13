<section class="icx-card">
    {#if title}
        <header>
            {title}
            {#if info}<button class="info-btn" aria-label="info" on:click={() => (open = !open)}>ⓘ</button>{/if}
        </header>
        {#if open && info}<p class="infobox">{info}</p>{/if}
    {/if}
    <slot />
</section>

<script lang="ts">
    export let title = '';
    /** Explanation shown when ⓘ is clicked (newlines are kept). */
    export let info = '';
    let open = false;
</script>

<style lang="less">
    /* Not ".card": Windy styles its own .card (text colour, background). */
    .icx-card {
        color: #fff;
        background: rgba(128, 128, 128, 0.12);
        border: 1px solid rgba(128, 128, 128, 0.18);
        border-radius: 14px;
        padding: 12px 14px;
        margin: 10px 0;
    }
    header {
        font-weight: 700;
        font-size: 14px;
        margin-bottom: 8px;
    }
    /* Shared by every card: the ⓘ button and its explanation box. */
    :global(.info-btn) {
        background: none;
        border: 0;
        cursor: pointer;
        color: #29b6f6;
        padding: 2px 6px; /* comfortable touch target */
        font-size: 15px;
    }
    :global(.infobox) {
        white-space: pre-line;
        background: rgba(41, 182, 246, 0.12);
        border-left: 3px solid #29b6f6;
        padding: 6px 8px;
        margin: 0 0 8px;
        font-size: 12px;
        border-radius: 0 8px 8px 0;
    }
</style>

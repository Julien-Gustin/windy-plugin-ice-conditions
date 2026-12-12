<Card title={'📝 ' + t.field.title} info={t.field.info}>
    {#if canReport}
        <div class="label">{t.field.question}</div>
        <div class="choices">
            {#each OBSERVED_ICE as ice}
                <button class:active={choice === ice} on:click={() => (choice = ice)}>{t.field.ice[ice]}</button>
            {/each}
        </div>
        <div class="row">
            <input bind:value={note} placeholder={t.field.note} maxlength="200" />
            <button class="save" disabled={!choice} on:click={save}>{saved ? t.field.saved : t.field.save}</button>
        </div>
    {/if}

    <p class="calib">
        {#if calibration.status === 'ready'}
            {fill(t.field.ready, { value: calibration.value, current: calibration.current })}
            <label><input type="checkbox" checked={useCalibration} on:change={toggle} /> {t.field.use}</label>
        {:else}
            {fill(t.field.pending, { good: calibration.good, needed: calibration.needed })}
        {/if}
    </p>

    {#if observations.length}
        <ul>
            {#each recent as o (o.id)}
                <li>
                    <span>{o.date} · {o.name ?? `${num(t, o.lat, 2)}, ${num(t, o.lon, 2)}`}</span>
                    <b class={o.ice}>{t.field.ice[o.ice]}</b>
                    <span class="muted">{Math.round(o.freezingPotential)} {t.field.unit}</span>
                    <button
                        class="x"
                        aria-label={t.field.remove}
                        title={t.field.remove}
                        on:click={() => dispatch('remove', o.id)}>✕</button
                    >
                </li>
            {/each}
        </ul>
        <a class="export" href={exportUrl} download="ice-field-reports.json"
            >⬇ {t.field.export} ({observations.length})</a
        >
    {/if}
</Card>

<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import Card from './Card.svelte';
    import { fill, num, type Dict } from '../../i18n';
    import { OBSERVED_ICE, type Calibration, type Observation, type ObservedIce } from '../../scoring/calibration';

    export let t: Dict;
    export let observations: Observation[];
    export let calibration: Calibration;
    export let useCalibration: boolean;
    /** A location with results is selected. */
    export let canReport: boolean;

    const dispatch = createEventDispatcher<{
        save: { ice: ObservedIce; note: string };
        remove: string;
        calibrate: boolean;
    }>();

    let choice: ObservedIce | null = null;
    let note = '';
    let saved = false;

    $: recent = [...observations].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    $: exportUrl = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(observations, null, 2))}`;

    function save() {
        if (!choice) return;
        dispatch('save', { ice: choice, note: note.trim() });
        choice = null;
        note = '';
        saved = true;
        setTimeout(() => (saved = false), 2000);
    }
    const toggle = (e: Event) => dispatch('calibrate', (e.target as HTMLInputElement).checked);
</script>

<style lang="less">
    .label {
        font-size: 11px;
        opacity: 0.85;
        margin-bottom: 4px;
    }
    .choices {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 4px;
        button {
            border: 1px solid rgba(128, 128, 128, 0.35);
            border-radius: 8px;
            background: none;
            color: inherit;
            padding: 4px 0;
            cursor: pointer;
            font-size: 12px;
            &.active {
                background: #29b6f6;
                border-color: #29b6f6;
                color: #fff;
                font-weight: 700;
            }
        }
    }
    .row {
        display: flex;
        gap: 6px;
        margin-top: 6px;
        input {
            flex: 1;
            min-width: 0;
            border-radius: 8px;
            border: 1px solid rgba(128, 128, 128, 0.35);
            padding: 4px 6px;
            background: rgba(255, 255, 255, 0.06);
            color: inherit;
        }
    }
    .save {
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
    .calib {
        font-size: 12px;
        margin: 10px 0 6px;
        label {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 4px;
        }
    }
    ul {
        list-style: none;
        margin: 0;
        padding: 0;
        font-size: 12px;
    }
    li {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 3px 0;
        border-top: 1px solid rgba(128, 128, 128, 0.18);
        span:first-child {
            flex: 1;
        }
    }
    b.good {
        color: #66bb6a;
    }
    b.thin {
        color: #fdd835;
    }
    b.wet,
    b.none {
        color: #ef5350;
    }
    .x {
        border: 0;
        background: none;
        color: inherit;
        opacity: 0.5;
        cursor: pointer;
    }
    .export {
        display: inline-block;
        margin-top: 6px;
        font-size: 12px;
        color: #29b6f6;
    }
</style>

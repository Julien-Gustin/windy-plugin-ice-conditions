<!-- Desktop / tablet: Windy's right pane. Phone: a sheet fixed to the bottom of the screen (see floatSheet),
     small (summary header, map usable) or full screen (all cards). -->
<section
    class={compact ? 'icx-sheet' : 'plugin__content'}
    class:ice={true}
    class:icx-open={compact && sheetOpen}
    use:floatSheet={compact}
    hidden={!visible}
>
    {#if compact}
        <MobileHeader
            {t}
            {loc}
            {placeName}
            elevation={raw?.elevation ?? null}
            {result}
            {best}
            {day}
            {dayScores}
            {loading}
            expanded={sheetOpen}
            on:day={e => pickDay(e.detail)}
            {picking}
            {layerOn}
            layerMessage={layerOn ? layerMessage : ''}
            canAnalyse={layerOn && canAnalyse}
            on:analyse={layer.analyse}
            on:expand={openSheet}
            on:shrink={() => (sheetOpen = false)}
            on:pick={() => ((sheetOpen = false), (picking = true))}
            on:layer={() => setLayer(!layerOn)}
            on:close={() => bcast.emit('rqstClose', name)}
        />
    {:else}
        <div
            class="plugin__title plugin__title--chevron-back"
            role="button"
            tabindex="0"
            on:click={backToMenu}
            on:keydown={e => e.key === 'Enter' && backToMenu()}
        >
            {t.app.title} <small class="ver">v{config.version}</small>
        </div>
    {/if}

    <div class:icx-body={compact} bind:this={body}>
        <div class="topbar">
            {#if !compact}<DayTabs {t} {day} scores={dayScores} on:day={e => pickDay(e.detail)} />{:else}<span />{/if}
            <div class="seg">
                {#each LANGS as l}<button class:active={lang === l} on:click={() => setLang(l)}
                        >{l.toUpperCase()}</button
                    >{/each}
            </div>
        </div>

        <SettingsCard
            {t}
            {lang}
            on:pick={e => goTo(e.detail)}
            on:gps={useGps}
            location={loc}
            {placeName}
            elevation={raw?.elevation ?? null}
            {site}
            applied={data?.site}
            models={WEATHER_MODELS}
            modelUsed={data?.model ?? ''}
            {layerMessage}
            canAnalyse={layerOn && canAnalyse}
            on:analyse={layer.analyse}
            bind:model
            bind:layerOn
            on:change={onSettingsChange}
            on:refresh={() => load(true)}
            on:layer={() => setLayer(layerOn)}
            on:site={e => setSite(e.detail)}
        />

        {#if loading && !result}<div class="status">{t.app.loading}</div>{/if}
        {#if error}<div class="status error">
                {error}{#if retryIn > 0}<br /><small>{fill(t.errors.retry, { s: retryIn })}</small>{/if}
            </div>{/if}

        <!-- The answer first: verdict, then (desktop) the hour by hour strip; phones have the strip in the header.
             Cards stay in place while reloading (dimmed), so the panel keeps its scroll position. -->
        {#if result}
            <div class="results" class:stale={loading}>
                <ScoreCard {t} {result} {day} {best} />
                {#if !compact && best}<Card><WindowStrip {t} w={best} alone /></Card>{/if}
            </div>
        {/if}

        <FavoritesCard
            {t}
            favorites={user.favorites}
            scores={favScores}
            activeId={activeFavId}
            {day}
            canAdd={!!loc && !activeFavId}
            on:select={e => openFavorite(e.detail)}
            on:add={e => addFavorite(e.detail)}
            on:remove={e => removeFavorite(e.detail)}
        />

        <!-- Details, grouped in tabs instead of one long scroll. -->
        {#if result && baseResult && shown && dayShown}
            <div class="results" class:stale={loading}>
                <DetailTabs {t} bind:tab />
                {#if tab === 'overview'}
                    <TodayCard {t} {result} {day} best={compact ? best : null} />
                    <AdviceCard {t} {result} />
                {:else if tab === 'ice'}
                    <IceTypeCard {t} pattern={result.pattern} cooling={result.cooling} {day} />
                    <ColorsCard {t} />
                {:else if tab === 'weather'}
                    <ChartCard
                        {t}
                        data={shown}
                        result={baseResult}
                        bind:pastDays
                        bind:forecastDays
                        on:range={clampRange}
                    />
                    <DaysCard {t} rows={dayRows} snowDepthCm={buildReport(dayShown).snowDepthCm} {day} />
                {:else if tab === 'snow'}
                    <AvalancheCard {t} avalanche={result.avalanche} />
                {:else}
                    <CompareCard {t} status={compareStatus} result={modelAgreement} />
                {/if}
            </div>
        {/if}

        <ApiKeyCard {t} active={keyActive} on:key={e => setKey(e.detail)} />
    </div>
</section>

<script lang="ts">
    import bcast from '@windy/broadcast';
    import { centerMap, map, markers } from '@windy/map';
    import { register, release, singleclick } from '@windy/singleclick';
    import { getGPSlocation, getMyLatestPos } from '@windy/geolocation';
    import { isMobile } from '@windy/rootScope';

    /** Bottom-sheet layout: phones, and narrow screens that Windy treats as a tablet. */
    const compact = isMobile || (typeof window !== 'undefined' && window.innerWidth < 600);
    import { floatSheet } from './ui/float-sheet';
    import { withPresets } from './storage/presets';
    /** The phone sheet lives outside Windy's container: hide it whenever Windy closes the plugin. */
    let visible = true;
    const onPluginClosed = (id: string) => id === name && (visible = false);
    const onPluginOpened = (id: string) => id === name && (visible = true);
    import { setUrl } from '@windy/location';
    import type { LatLon } from '@windy/interfaces';
    import { onDestroy, onMount, tick } from 'svelte';

    import config from './pluginConfig';
    import { dictionaries, detectLang, fill, type Lang } from './i18n';
    import { IceMapLayer, type LayerStatus } from './map/ice-layer';
    import { bestWindow } from './scoring/best-window';
    import { dailyRows } from './scoring/days';
    import { agreement, comparisonModels } from './scoring/compare';
    import { scoreIce } from './scoring/ice-scoring';
    import { buildReport } from './scoring/report';
    import { requestWindow, scoringConfig } from './scoring/scoring-config';
    import { applySite, DEFAULT_SITE } from './site/site';
    import { EMPTY, localBackend, newId, UserStore, type Favorite, type UserData } from './storage/user-data';
    import { windyBackend } from './storage/windy-backend';
    import type { Forecast, Site } from './types/weather';
    import { displayWindow } from './ui/display-window';
    import { atDay } from './utils/series';
    import {
        DEFAULT_MODEL,
        WEATHER_MODELS,
        WeatherError,
        clearWeatherCache,
        fetchWeather,
        hasApiKey,
        setApiKey,
        type WeatherModel,
    } from './weather/open-meteo-client';

    import AdviceCard from './ui/components/AdviceCard.svelte';
    import AvalancheCard from './ui/components/AvalancheCard.svelte';
    import DaysCard from './ui/components/DaysCard.svelte';
    import ChartCard from './ui/components/ChartCard.svelte';
    import ColorsCard from './ui/components/ColorsCard.svelte';
    import CompareCard from './ui/components/CompareCard.svelte';
    import FavoritesCard from './ui/components/FavoritesCard.svelte';
    import IceTypeCard from './ui/components/IceTypeCard.svelte';
    import MobileHeader from './ui/components/MobileHeader.svelte';
    import ScoreCard from './ui/components/ScoreCard.svelte';
    import SettingsCard from './ui/components/SettingsCard.svelte';
    import TodayCard from './ui/components/TodayCard.svelte';
    import ApiKeyCard from './ui/components/ApiKeyCard.svelte';
    import { loadApiKey, saveApiKey } from './storage/api-key';
    import Card from './ui/components/Card.svelte';
    import WindowStrip from './ui/components/WindowStrip.svelte';
    import DayTabs from './ui/components/DayTabs.svelte';
    import DetailTabs, { type Tab } from './ui/components/DetailTabs.svelte';

    const { name } = config;
    const LANGS: Lang[] = ['fr', 'en'];
    const LANG_KEY = `${name}:lang`;
    /** Same request for every location, so favourites, comparison and main view share the cache. */
    const WINDOW = requestWindow(3, 1);

    // ── State ────────────────────────────────────────────────────────────────
    let lang: Lang = (localStorage.getItem(LANG_KEY) as Lang | null) ?? detectLang();
    let loc: LatLon | null = null;
    let site: Site = DEFAULT_SITE;
    /** 0 = today, 1 = tomorrow: day analysed by the score, conditions, window and ice type cards. */
    let day: 0 | 1 = 0;
    /** Once the user picks a day it is kept; until then the evening opens on tomorrow. */
    let dayPicked = false;
    function pickDay(d: 0 | 1) {
        day = d;
        dayPicked = true;
    }
    let pastDays = 3;
    let forecastDays = 1;
    let model: WeatherModel = DEFAULT_MODEL;
    let loading = false;
    let error = '';
    /** Weather of the data point, before the correction to the icefall. */
    let raw: Forecast | null = null;
    let marker: L.Marker | null = null;
    /** Name of the place when it comes from the search or a favourite (map taps only give coordinates). */
    let placeName: string | null = null;
    /** Phones: the bottom sheet is enlarged. */
    /** Phones: false = header only (map visible), true = whole screen. */
    let sheetOpen = false;
    /** Detail tab shown under the verdict. */
    let tab: Tab = 'overview';
    /** Phones: shrunk to let the user tap the map; the sheet opens again on the tap. */
    let picking = false;
    let body: HTMLElement | undefined;

    const cfg = scoringConfig;
    const store = new UserStore(localBackend(`${name}:data`), () => windyBackend(name));
    let user: UserData = { ...EMPTY };
    let activeFavId: string | null = null;
    let favScores: Record<string, { overall: number; today: number | null } | undefined> = {};

    let compareStatus: 'loading' | 'error' | 'ready' = 'loading';
    let compareRaw: Forecast[] = [];

    let layerOn = false;
    let layerStatus: LayerStatus = 'off';
    let layerResolutionKm: number | null = null;
    let layerModel = '';
    const layer = new IceMapLayer(
        () => ({ model, cfg, day }),
        (status, resolutionKm, usedModel) => {
            layerStatus = status;
            if (resolutionKm !== undefined) layerResolutionKm = resolutionKm;
            if (usedModel) layerModel = usedModel;
        },
    );

    // ── Derived ──────────────────────────────────────────────────────────────
    $: t = dictionaries[lang];
    /** Weather corrected to the icefall, seen from now. */
    $: data = raw ? applySite(raw, site) : null;
    /** The same, analysed from the chosen day (today / tomorrow). */
    $: dayData = data ? atDay(data, day) : null;
    $: baseResult = data ? scoreIce(data, cfg) : null;
    $: tomorrowResult = data ? scoreIce(atDay(data, 1), cfg) : null;
    $: result = day ? tomorrowResult : baseResult;
    /** Ice score of each day, shown on the day switch. */
    $: dayScores = [baseResult?.overall ?? null, tomorrowResult?.overall ?? null] as [number | null, number | null];
    $: best = dayData ? bestWindow(dayData, cfg) : null;
    /** Chart: real time line. Bulletin: from the chosen day. */
    $: shown = data ? displayWindow(data, pastDays, forecastDays) : null;
    /** Day-by-day table: always reaches tomorrow. */
    $: dayRows = data ? dailyRows(displayWindow(data, pastDays, Math.max(forecastDays, 2))) : [];
    $: dayShown = dayData ? displayWindow(dayData, pastDays, forecastDays) : null;
    $: modelAgreement =
        result && data
            ? agreement([
                  { model: data.model, result },
                  ...compareRaw.map(f => ({ model: f.model, result: scoreIce(atDay(applySite(f, site), day), cfg) })),
              ])
            : null;
    /** A new analysis is worth offering: the map moved, or the last one failed. */
    $: canAnalyse = layerStatus === 'moved' || layerStatus === 'limit' || layerStatus === 'error';
    $: layerMessage = describeLayer(layerStatus, layerResolutionKm, layerModel, t);
    $: scoreFavorites(user.favorites, cfg, day);
    $: (day, layerOn && layer.schedule()); // the map layer follows the today / tomorrow switch

    // ── Helpers ──────────────────────────────────────────────────────────────
    /** Map layer of ice scores, from the settings card or the phone header. */
    function setLayer(on: boolean) {
        layerOn = on;
        if (on) layer.enable();
        else layer.disable();
    }

    function describeLayer(status: LayerStatus, km: number | null, used: string, d: typeof t): string {
        const s = d.settings;
        if (status === 'zoom') return s.mapZoom;
        if (status === 'loading') return s.mapLoading;
        if (status === 'moved') return s.mapMoved;
        if (status === 'limit') return s.mapLimit;
        if (status === 'error') return s.mapError;
        const parts = [s.mapLegend];
        if (km !== null) parts.push(fill(s.mapResolution, { v: km }));
        if (used) parts.push(s.models[used] ?? used);
        return parts.join(' · ');
    }

    function errorMessage(e: unknown): string {
        const code = e instanceof WeatherError ? e.code : 'network';
        if (code === 'invalid-coords') return t.errors.coords;
        if (code === 'bad-data') return t.errors.data;
        if (code === 'rate-limit') return t.errors.rate;
        if (code === 'api-key') return t.errors.apiKey;
        return t.errors.network;
    }

    const backToMenu = () => bcast.emit('rqstOpen', 'menu');

    const setLang = (l: Lang) => {
        lang = l;
        localStorage.setItem(LANG_KEY, l);
    };

    // ── Weather ──────────────────────────────────────────────────────────────
    /** Days of data held by `raw`, to reload only when a longer displayed range needs more. */
    let loaded = requestWindow(pastDays, forecastDays);

    /** Optional Open-Meteo API key, from this device (see ApiKeyCard). */
    setApiKey(loadApiKey());
    let keyActive = hasApiKey();
    function setKey(key: string) {
        setApiKey(key);
        saveApiKey(key);
        keyActive = hasApiKey();
        if (error) void load(true); // e.g. rate limit or refused key: try again with the new setting
    }

    async function load(force: boolean, rangeOnly = false) {
        if (!loc) return;
        const at = loc;
        const window = requestWindow(pastDays, forecastDays);
        if (retryTimer) clearInterval(retryTimer);
        retryTimer = null;
        retryIn = 0;
        loading = true;
        error = '';
        try {
            if (force) clearWeatherCache();
            const forecast = await fetchWeather(at.lat, at.lon, { ...window, model });
            if (at !== loc) return; // another location was picked meanwhile
            raw = forecast;
            loaded = window;
            if (!dayPicked) day = bestWindow(applySite(forecast, site), cfg)?.reason === 'over' ? 1 : 0;
            if (!rangeOnly) void compare(at, forecast.model);
        } catch (e) {
            raw = null;
            error = errorMessage(e);
            if (e instanceof WeatherError && e.code === 'rate-limit') retryLater();
        } finally {
            loading = false;
        }
    }

    /** Open-Meteo rate limit: try again by itself after a minute, with a countdown instead of a dead end. */
    let retryIn = 0;
    let retryTimer: ReturnType<typeof setInterval> | null = null;
    function retryLater() {
        if (retryTimer) clearInterval(retryTimer);
        retryIn = 60;
        retryTimer = setInterval(() => {
            retryIn -= 1;
            if (retryIn > 0) return;
            clearInterval(retryTimer!);
            retryTimer = null;
            load(false);
        }, 1000);
    }

    /** Same location with other models, for the reliability estimate. */
    async function compare(at: LatLon, used: string) {
        compareStatus = 'loading';
        compareRaw = [];
        const runs = await Promise.all(
            comparisonModels(used).map(m =>
                fetchWeather(at.lat, at.lon, { ...requestWindow(pastDays, forecastDays), model: m }).catch(() => null),
            ),
        );
        if (at !== loc) return;
        compareRaw = runs.filter((f): f is Forecast => !!f);
        compareStatus = compareRaw.length ? 'ready' : 'error';
    }

    function clampRange() {
        pastDays = Math.min(14, Math.max(1, Math.round(pastDays) || 3));
        forecastDays = Math.min(10, Math.max(1, Math.round(forecastDays) || 1));
        const need = requestWindow(pastDays, forecastDays);
        // The scores always use fixed windows: only a range longer than the data held needs a reload.
        if (raw && (need.pastDays > loaded.pastDays || need.forecastDays > loaded.forecastDays)) load(false, true);
    }

    function onSettingsChange() {
        load(false);
        if (layerOn) layer.schedule();
    }

    // ── Favourites ───────────────────────────────────────────────────────────
    async function save(change: Partial<UserData>) {
        user = await store.save(change);
    }

    function setSite(next: Site) {
        site = next;
        if (activeFavId) {
            save({ favorites: user.favorites.map(f => (f.id === activeFavId ? { ...f, site: next } : f)) });
        }
    }

    function addFavorite(favName: string) {
        if (!loc) return;
        const fav: Favorite = { id: newId(), name: favName, lat: loc.lat, lon: loc.lon, site };
        activeFavId = fav.id;
        save({ favorites: [...user.favorites, fav] });
    }

    function removeFavorite(id: string) {
        if (activeFavId === id) activeFavId = null;
        save({ favorites: user.favorites.filter(f => f.id !== id) });
    }

    function openFavorite(fav: Favorite) {
        centerMap({ lat: fav.lat, lon: fav.lon, zoom: 12 });
        setLocation({ lat: fav.lat, lon: fav.lon }, fav);
    }

    /** Scores of every favourite, two requests at a time (results are cached). */
    let scoringToken = 0;
    async function scoreFavorites(favorites: Favorite[], config: typeof cfg, offset: 0 | 1) {
        const token = ++scoringToken;
        const queue = [...favorites];
        const worker = async () => {
            for (let fav = queue.shift(); fav; fav = queue.shift()) {
                try {
                    const f = await fetchWeather(fav.lat, fav.lon, { ...WINDOW, model: DEFAULT_MODEL });
                    const r = scoreIce(atDay(applySite(f, fav.site), offset), config);
                    if (token === scoringToken)
                        favScores = { ...favScores, [fav.id]: { overall: r.overall, today: r.today.score } };
                } catch {
                    // keep "…" for this one
                }
            }
        };
        await Promise.all([worker(), worker()]);
    }

    // ── Windy integration ────────────────────────────────────────────────────
    function setLocation(p: LatLon, fav: Favorite | null = null, label: string | null = null) {
        loc = { lat: p.lat, lon: p.lon };
        placeName = fav?.name ?? label;
        body?.scrollTo({ top: 0 }); // phones: show the new summary, not the bottom of the previous one
        activeFavId = fav?.id ?? null;
        site = fav?.site ?? DEFAULT_SITE;
        marker?.remove();
        marker = new L.Marker({ lat: p.lat, lng: p.lon }, { icon: markers.pulsatingIcon }).addTo(map);
        setUrl(name, loc);
        load(false);
    }

    /** Phones: full screen, from the top of the cards (the body is hidden while the sheet is small). */
    async function openSheet() {
        picking = false;
        sheetOpen = true;
        await tick();
        body?.scrollTo({ top: 0 });
    }

    const onClick = (p: LatLon) => {
        setLocation(p);
        if (picking) void openSheet();
    };

    /** From the place search (phones: the plugin covers the map). */
    function goTo(p: LatLon & { name?: string }) {
        centerMap({ lat: p.lat, lon: p.lon, zoom: 11 });
        setLocation(p, null, p.name ?? null);
    }

    async function useGps() {
        try {
            const p = await getGPSlocation();
            goTo({ lat: p.lat, lon: p.lon });
        } catch {
            error = t.search.gpsError;
        }
    }

    /** Called by Windy with the URL / context-menu location, or nothing when opened from the menu. */
    export const onopen = (params?: LatLon) => {
        // Reopened from the menu: keep the place already chosen; the GPS position is only a first default.
        const p = params ?? (loc ? null : getMyLatestPos());
        if (!p) return;
        centerMap({ lat: p.lat, lon: p.lon, zoom: 9 });
        setLocation(p);
    };

    onMount(() => {
        // Phones: the bottom-sheet layout is not always registered for map taps by Windy, so ask for them
        // explicitly; taps outside a listener (topic 'click') would otherwise open Windy's weather picker.
        register(name, 'high');
        singleclick.on(name, onClick);
        bcast.on('pluginClosed', onPluginClosed);
        bcast.on('pluginOpened', onPluginOpened);
        void store.load().then(async d => {
            const seeded = withPresets(d);
            user = seeded ? await store.save(seeded) : d;
        });
    });
    onDestroy(() => {
        layer.disable();
        marker?.remove();
        singleclick.off(name, onClick);
        release(name, 'high');
        bcast.off('pluginClosed', onPluginClosed);
        bcast.off('pluginOpened', onPluginOpened);
        if (retryTimer) clearInterval(retryTimer);
    });
</script>

<style lang="less">
    .ver {
        font-size: 11px;
        font-weight: 400;
        opacity: 0.5;
    }
    .ice {
        padding-bottom: 24px;
        :global(.muted) {
            opacity: 0.65;
        }
    }
    /* Stays visible while scrolling, so the day can be switched from any card (useful on phones). */
    .topbar {
        position: sticky;
        top: 0;
        z-index: 2;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 0;
        margin: 0 0 2px;
        background: rgba(32, 34, 38, 0.96);
        backdrop-filter: blur(4px);
    }
    .seg {
        display: inline-flex;
        background: rgba(128, 128, 128, 0.2);
        border-radius: 999px;
        padding: 2px;
        button {
            border: 0;
            background: none;
            color: inherit;
            padding: 2px 12px;
            border-radius: 999px;
            cursor: pointer;
            font-size: 12px;
            opacity: 0.7;
            &.active {
                background: #29b6f6;
                color: #fff;
                opacity: 1;
                font-weight: 600;
            }
        }
    }
    /* Fixed to the bottom of the screen, outside of Windy's container (see floatSheet). Class names are
       prefixed (icx-) so that no rule of Windy's own (.sheet, .expanded…) can apply to them, and the
       background is fully opaque: the map must never show through the text. */
    .icx-sheet {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        max-height: 100vh;
        max-height: 100dvh;
        padding-bottom: env(safe-area-inset-bottom);
        border-radius: 12px 12px 0 0;
        background: #1b1d21 !important;
        opacity: 1 !important;
        filter: none !important;
        isolation: isolate;
        box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.5);
        color: #fff;
        font-size: 13px;
        &[hidden] {
            display: none;
        }
        /* Small: the summary header only, the map stays usable above it. */
        .icx-body {
            display: none;
        }
        /* Enlarged: almost the whole screen, but below the notch / status bar (the app may not report the
           safe area, hence the minimum), with a strip of map left visible at the top. */
        &.icx-open {
            top: max(12vh, calc(env(safe-area-inset-top, 0px) + 24px));
            top: max(12dvh, calc(env(safe-area-inset-top, 0px) + 24px));
            .icx-body {
                display: block;
            }
        }
        /* Full screen: solid cards and a plain top bar, for readability. */
        .topbar {
            background: #1b1d21;
            backdrop-filter: none;
        }
        :global(.icx-card) {
            background: #23262b;
        }
    }
    .icx-body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 0 12px 16px;
        background: #1b1d21;
    }
    .results {
        transition: opacity 0.2s;
        &.stale {
            opacity: 0.5;
            pointer-events: none;
        }
    }
    .status {
        text-align: center;
        padding: 12px;
        border-radius: 14px;
        margin: 10px 0;
        background: rgba(128, 128, 128, 0.12);
        &.error {
            color: #ef5350;
            border: 1px solid #e53935;
        }
    }
</style>

<div class="plugin__mobile-header">{t.app.title}</div>
<section class="plugin__content ice">
    <div
        class="plugin__title plugin__title--chevron-back"
        role="button"
        tabindex="0"
        on:click={backToMenu}
        on:keydown={e => e.key === 'Enter' && backToMenu()}
    >
        🧊 {t.app.title}
    </div>

    <div class="topbar">
        <div class="lang">
            {#each LANGS as l}<button class:active={lang === l} on:click={() => setLang(l)}>{l.toUpperCase()}</button
                >{/each}
        </div>
    </div>

    <SettingsCard
        {t}
        location={loc}
        elevation={raw?.elevation ?? null}
        {site}
        applied={data?.site}
        models={WEATHER_MODELS}
        modelUsed={data?.model ?? ''}
        {layerMessage}
        bind:model
        bind:layerOn
        on:change={onSettingsChange}
        on:refresh={() => load(true)}
        on:layer={() => (layerOn ? layer.enable() : layer.disable())}
        on:site={e => setSite(e.detail)}
    />

    <FavoritesCard
        {t}
        favorites={user.favorites}
        scores={favScores}
        activeId={activeFavId}
        canAdd={!!loc && !activeFavId}
        on:select={e => openFavorite(e.detail)}
        on:add={e => addFavorite(e.detail)}
        on:remove={e => removeFavorite(e.detail)}
    />

    {#if loading}<div class="status">{t.app.loading}</div>{/if}
    {#if error}<div class="status error">{error}</div>{/if}

    {#if result && data && shown && !loading}
        <ScoreCard {t} {result} />
        <CompareCard {t} status={compareStatus} result={modelAgreement} />
        <TodayCard {t} {result} {best} />
        <BulletinCard {t} bulletin={buildBulletin(shown)} report={buildReport(shown)} />
        <ChartCard {t} data={shown} {result} bind:pastDays bind:forecastDays on:range={clampRange} />
        <IceTypeCard {t} pattern={result.pattern} />
        <AvalancheCard {t} avalanche={result.avalanche} />
        <AdviceCard {t} {result} />
    {/if}
    <FieldCard
        {t}
        observations={user.observations}
        {calibration}
        useCalibration={user.useCalibration}
        canReport={!!result && !loading}
        on:save={e => addObservation(e.detail.ice, e.detail.note)}
        on:remove={e => save({ observations: user.observations.filter(o => o.id !== e.detail) })}
        on:calibrate={e => save({ useCalibration: e.detail })}
    />
    {#if result && !loading}<ColorsCard {t} />{/if}
</section>

<script lang="ts">
    import bcast from '@windy/broadcast';
    import { centerMap, map, markers } from '@windy/map';
    import { singleclick } from '@windy/singleclick';
    import { getMyLatestPos } from '@windy/geolocation';
    import { setUrl } from '@windy/location';
    import type { LatLon } from '@windy/interfaces';
    import { onDestroy, onMount } from 'svelte';

    import config from './pluginConfig';
    import { dictionaries, detectLang, fill, type Lang } from './i18n';
    import { IceMapLayer, type LayerStatus } from './map/ice-layer';
    import { bestWindow } from './scoring/best-window';
    import { buildBulletin } from './scoring/bulletin';
    import { calibrate, type ObservedIce } from './scoring/calibration';
    import { agreement, comparisonModels } from './scoring/compare';
    import { scoreIce } from './scoring/ice-scoring';
    import { buildReport } from './scoring/report';
    import { requestWindow, withFullPotential } from './scoring/scoring-config';
    import { applySite, DEFAULT_SITE } from './site/site';
    import { EMPTY, localBackend, newId, UserStore, type Favorite, type UserData } from './storage/user-data';
    import { windyBackend } from './storage/windy-backend';
    import type { Forecast, Site } from './types/weather';
    import { displayWindow } from './ui/display-window';
    import {
        DEFAULT_MODEL,
        WEATHER_MODELS,
        WeatherError,
        clearWeatherCache,
        fetchWeather,
        type WeatherModel,
    } from './weather/open-meteo-client';

    import AdviceCard from './ui/components/AdviceCard.svelte';
    import AvalancheCard from './ui/components/AvalancheCard.svelte';
    import BulletinCard from './ui/components/BulletinCard.svelte';
    import ChartCard from './ui/components/ChartCard.svelte';
    import ColorsCard from './ui/components/ColorsCard.svelte';
    import CompareCard from './ui/components/CompareCard.svelte';
    import FavoritesCard from './ui/components/FavoritesCard.svelte';
    import FieldCard from './ui/components/FieldCard.svelte';
    import IceTypeCard from './ui/components/IceTypeCard.svelte';
    import ScoreCard from './ui/components/ScoreCard.svelte';
    import SettingsCard from './ui/components/SettingsCard.svelte';
    import TodayCard from './ui/components/TodayCard.svelte';

    const { name } = config;
    const LANGS: Lang[] = ['fr', 'en'];
    const LANG_KEY = `${name}:lang`;
    /** Same request for every location, so favourites, comparison and main view share the cache. */
    const WINDOW = requestWindow(3, 1);

    // ── State ────────────────────────────────────────────────────────────────
    let lang: Lang = (localStorage.getItem(LANG_KEY) as Lang | null) ?? detectLang();
    let loc: LatLon | null = null;
    let site: Site = DEFAULT_SITE;
    let pastDays = 3;
    let forecastDays = 1;
    let model: WeatherModel = DEFAULT_MODEL;
    let loading = false;
    let error = '';
    /** Weather of the data point, before the correction to the icefall. */
    let raw: Forecast | null = null;
    let marker: L.Marker | null = null;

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
        () => ({ pastDays, forecastDays, model, cfg }),
        (status, resolutionKm, usedModel) => {
            layerStatus = status;
            if (resolutionKm !== undefined) layerResolutionKm = resolutionKm;
            if (usedModel) layerModel = usedModel;
        },
    );

    // ── Derived ──────────────────────────────────────────────────────────────
    $: t = dictionaries[lang];
    $: calibration = calibrate(user.observations);
    $: cfg = withFullPotential(user.useCalibration && calibration.status === 'ready' ? calibration.value : null);
    $: data = raw ? applySite(raw, site) : null;
    $: result = data ? scoreIce(data, cfg) : null;
    $: best = data ? bestWindow(data, cfg) : null;
    $: shown = data ? displayWindow(data, pastDays, forecastDays) : null;
    $: modelAgreement =
        result && data
            ? agreement([
                  { model: data.model, result },
                  ...compareRaw.map(f => ({ model: f.model, result: scoreIce(applySite(f, site), cfg) })),
              ])
            : null;
    $: layerMessage = describeLayer(layerStatus, layerResolutionKm, layerModel, t);
    $: scoreFavorites(user.favorites, cfg);

    // ── Helpers ──────────────────────────────────────────────────────────────
    function describeLayer(status: LayerStatus, km: number | null, used: string, d: typeof t): string {
        const s = d.settings;
        if (status === 'zoom') return s.mapZoom;
        if (status === 'loading') return s.mapLoading;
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
        return t.errors.network;
    }

    const backToMenu = () => bcast.emit('rqstOpen', 'menu');

    const setLang = (l: Lang) => {
        lang = l;
        localStorage.setItem(LANG_KEY, l);
    };

    // ── Weather ──────────────────────────────────────────────────────────────
    async function load(force: boolean) {
        if (!loc) return;
        const at = loc;
        loading = true;
        error = '';
        compareRaw = [];
        try {
            if (force) clearWeatherCache();
            const forecast = await fetchWeather(at.lat, at.lon, { ...requestWindow(pastDays, forecastDays), model });
            if (at !== loc) return; // another location was picked meanwhile
            raw = forecast;
            void compare(at, forecast.model);
        } catch (e) {
            raw = null;
            error = errorMessage(e);
        } finally {
            loading = false;
        }
    }

    /** Same location with other models, for the reliability estimate. */
    async function compare(at: LatLon, used: string) {
        compareStatus = 'loading';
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
        load(false); // longer ranges may need more data; cached otherwise
    }

    function onSettingsChange() {
        load(false);
        if (layerOn) layer.schedule();
    }

    // ── Favourites & field reports ───────────────────────────────────────────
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
    async function scoreFavorites(favorites: Favorite[], config: typeof cfg) {
        const token = ++scoringToken;
        const queue = [...favorites];
        const worker = async () => {
            for (let fav = queue.shift(); fav; fav = queue.shift()) {
                try {
                    const f = await fetchWeather(fav.lat, fav.lon, { ...WINDOW, model: DEFAULT_MODEL });
                    const r = scoreIce(applySite(f, fav.site), config);
                    if (token === scoringToken)
                        favScores = { ...favScores, [fav.id]: { overall: r.overall, today: r.today.score } };
                } catch {
                    // keep "…" for this one
                }
            }
        };
        await Promise.all([worker(), worker()]);
    }

    function addObservation(ice: ObservedIce, note: string) {
        if (!result || !data || !loc) return;
        const fav = user.favorites.find(f => f.id === activeFavId);
        save({
            observations: [
                ...user.observations,
                {
                    id: newId(),
                    date: data.nowIso.slice(0, 10),
                    lat: loc.lat,
                    lon: loc.lon,
                    name: fav?.name,
                    ice,
                    note: note || undefined,
                    freezingPotential: result.details.formation.freezingPotential,
                    overall: result.overall,
                    pattern: result.pattern,
                    model: data.model,
                },
            ],
        });
    }

    // ── Windy integration ────────────────────────────────────────────────────
    function setLocation(p: LatLon, fav: Favorite | null = null) {
        loc = { lat: p.lat, lon: p.lon };
        activeFavId = fav?.id ?? null;
        site = fav?.site ?? DEFAULT_SITE;
        marker?.remove();
        marker = new L.Marker({ lat: p.lat, lng: p.lon }, { icon: markers.pulsatingIcon }).addTo(map);
        setUrl(name, loc);
        load(false);
    }

    const onClick = (p: LatLon) => setLocation(p);

    /** Called by Windy with the URL / context-menu location, or nothing when opened from the menu. */
    export const onopen = (params?: LatLon) => {
        const p = params ?? getMyLatestPos();
        if (!p) return;
        centerMap({ lat: p.lat, lon: p.lon, zoom: 9 });
        setLocation(p);
    };

    onMount(() => {
        singleclick.on(name, onClick);
        store.load().then(d => (user = d));
    });
    onDestroy(() => {
        layer.disable();
        marker?.remove();
        singleclick.off(name, onClick);
    });
</script>

<style lang="less">
    .ice {
        padding-bottom: 24px;
        :global(.muted) {
            opacity: 0.65;
        }
    }
    .topbar {
        display: flex;
        justify-content: flex-end;
        margin: 6px 0;
    }
    .lang {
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

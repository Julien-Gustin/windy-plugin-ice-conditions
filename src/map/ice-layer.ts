import { map } from '@windy/map';
import { buildGrid, stepKm } from './grid';
import { renderRaster, smoothGrid } from './raster';
import { fetchWeatherGrid, WeatherError } from '../weather/open-meteo-client';
import { requestWindow, type ScoringConfig } from '../scoring/scoring-config';
import { scoreIce } from '../scoring/ice-scoring';
import { atDay } from '../utils/series';

/** `moved`: the map left the analysed area (or the zoom changed): a new analysis is needed. */
export type LayerStatus = 'off' | 'zoom' | 'loading' | 'ready' | 'moved' | 'limit' | 'error';

export interface LayerParams {
    model: string;
    cfg?: ScoringConfig;
    /** 0 = today, 1 = tomorrow. */
    day?: number;
}

/** Minimum Leaflet zoom for the layer (below this the grid would cover too much area). */
export const MIN_ZOOM = 5;

/**
 * Points per analysis. Each point costs about 3 Open-Meteo calls (hourly + season means), and the free API
 * allows 600 calls per minute: 64 points stay well below. The step adapts to the visible area, so zooming in
 * gives a finer grid (≈ 8 km for a valley, ≈ 1–2 km for a single cirque).
 */
export const MAX_CELLS = 64;

type Area = ReturnType<typeof buildGrid> & { km: number };

/**
 * Leaflet overlay: smooth heat-map of the ice score over an area the user asks for (the visible map), never
 * recomputed by itself when the map moves, to spare the API's rate limit. Scores are lightly smoothed and
 * bilinearly interpolated into an image. Changing the day or the settings redraws the same area from cached points.
 */
export class IceMapLayer {
    private overlay: L.ImageOverlay | null = null;
    private active = false;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private token = 0;
    private area: Area | null = null;

    constructor(
        private getParams: () => LayerParams,
        private onStatus: (s: LayerStatus, resolutionKm?: number, model?: string) => void,
    ) {}

    enable(): void {
        if (this.active) return;
        this.active = true;
        map.on('moveend', this.onMove);
        this.analyse();
    }

    disable(): void {
        map.off('moveend', this.onMove);
        clearTimeout(this.timer);
        this.token++;
        this.active = false;
        this.area = null;
        this.overlay?.remove();
        this.overlay = null;
        this.onStatus('off');
    }

    /** Analyse the visible map: a new area, at the finest step that keeps ≤ MAX_CELLS points. */
    analyse = (): void => {
        if (!this.active) return;
        if (map.getZoom() < MIN_ZOOM) {
            this.onStatus('zoom');
            return;
        }
        this.area = this.visibleArea();
        void this.draw();
    };

    /** Redraw the same area (day, model or settings changed): its points are cached, so this is free. */
    schedule = (): void => {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => (this.area ? void this.draw() : this.analyse()), 300);
    };

    private visibleArea(): Area {
        const b = map.getBounds();
        const grid = buildGrid(
            { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() },
            MAX_CELLS,
        );
        return { ...grid, km: stepKm(grid.step, (b.getSouth() + b.getNorth()) / 2) };
    }

    /** The map moved: say so when the analysed area no longer matches the view, without fetching anything. */
    private onMove = (): void => {
        if (!this.active || !this.area?.cells.length) return;
        if (map.getZoom() < MIN_ZOOM) return this.onStatus('zoom');
        const view = this.visibleArea();
        const a = this.area;
        const first = a.cells[0];
        const inside = view.cells.every(
            c =>
                c.lat >= first.south &&
                c.lat <= first.south + a.rows * a.step &&
                c.lon >= first.west &&
                c.lon <= first.west + a.cols * a.step,
        );
        this.onStatus(view.step === a.step && inside ? 'ready' : 'moved', a.km);
    };

    private async draw(): Promise<void> {
        const area = this.area;
        if (!this.active || !area?.cells.length) return;
        const token = ++this.token;
        const { step, rows, cols, cells, km } = area;
        this.onStatus('loading');
        const { model, cfg, day = 0 } = this.getParams();
        try {
            // The shortest windows the scores need: the display range does not matter for the map.
            const data = await fetchWeatherGrid(cells, { ...requestWindow(1, 1, cfg), model });
            if (token !== this.token) return; // superseded by a newer request
            const raw = data.map(f => (f ? scoreIce(atDay(f, day), cfg).overall : null));
            const values = smoothGrid(raw, rows, cols, 1);

            const scale = Math.max(4, Math.floor(512 / Math.max(rows, cols)));
            const width = Math.min(768, cols * scale);
            const height = Math.min(768, rows * scale);
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const south = cells[0].south;
            const west = cells[0].west;
            const pixels = renderRaster({ values, rows, cols, south, west, step, width, height });
            const img = ctx.createImageData(width, height);
            img.data.set(pixels);
            ctx.putImageData(img, 0, 0);

            const bounds = new L.LatLngBounds(
                { lat: south, lng: west },
                { lat: south + rows * step, lng: west + cols * step },
            );
            this.overlay?.remove();
            this.overlay = new L.ImageOverlay(canvas.toDataURL(), bounds, { opacity: 1, interactive: false }).addTo(
                map,
            );
            this.onStatus('ready', km, data.find(f => f)?.model);
            this.onMove(); // the map may have moved while loading
        } catch (e) {
            if (token === this.token)
                this.onStatus(e instanceof WeatherError && e.code === 'rate-limit' ? 'limit' : 'error');
        }
    }
}

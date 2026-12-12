import { map } from '@windy/map';
import { buildGrid, stepKm } from './grid';
import { renderRaster, smoothGrid } from './raster';
import { fetchWeatherGrid, WeatherError } from '../weather/open-meteo-client';
import { requestWindow, type ScoringConfig } from '../scoring/scoring-config';
import { scoreIce } from '../scoring/ice-scoring';
import { atDay } from '../utils/series';

export type LayerStatus = 'off' | 'zoom' | 'loading' | 'ready' | 'limit' | 'error';

export interface LayerParams {
    pastDays: number;
    forecastDays: number;
    model: string;
    cfg?: ScoringConfig;
    /** 0 = today, 1 = tomorrow. */
    day?: number;
}

/** Minimum Leaflet zoom for the layer (below this the grid would cover too much area). */
export const MIN_ZOOM = 5;

/**
 * Leaflet overlay: smooth heat-map of the ice score. Scores are computed on a grid (one Open-Meteo point per
 * cell, as fine as ~500 m when zoomed in), lightly smoothed and bilinearly interpolated into an image.
 */
export class IceMapLayer {
    private overlay: L.ImageOverlay | null = null;
    private active = false;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private token = 0;

    constructor(
        private getParams: () => LayerParams,
        private onStatus: (s: LayerStatus, resolutionKm?: number, model?: string) => void,
    ) {}

    enable(): void {
        if (this.active) return;
        this.active = true;
        map.on('moveend', this.schedule);
        this.schedule();
    }

    disable(): void {
        map.off('moveend', this.schedule);
        clearTimeout(this.timer);
        this.token++;
        this.active = false;
        this.overlay?.remove();
        this.overlay = null;
        this.onStatus('off');
    }

    /** Re-draw (e.g. after parameters changed). */
    schedule = (): void => {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => void this.refresh(), 1000);
    };

    private async refresh(): Promise<void> {
        if (!this.active) return;
        const token = ++this.token;
        if (map.getZoom() < MIN_ZOOM) {
            this.overlay?.remove();
            this.overlay = null;
            this.onStatus('zoom');
            return;
        }
        const b = map.getBounds();
        const { step, rows, cols, cells } = buildGrid({
            south: b.getSouth(),
            west: b.getWest(),
            north: b.getNorth(),
            east: b.getEast(),
        });
        if (!cells.length) return;
        this.onStatus('loading');
        const { pastDays, forecastDays, model, cfg, day = 0 } = this.getParams();
        try {
            const data = await fetchWeatherGrid(cells, { ...requestWindow(pastDays, forecastDays), model });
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
            const used = data.find(f => f)?.model;
            this.onStatus('ready', stepKm(step, (b.getSouth() + b.getNorth()) / 2), used);
        } catch (e) {
            if (token === this.token)
                this.onStatus(e instanceof WeatherError && e.code === 'rate-limit' ? 'limit' : 'error');
        }
    }
}

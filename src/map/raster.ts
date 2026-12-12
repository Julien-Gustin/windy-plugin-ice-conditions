/** Pure helpers to turn a coarse grid of scores into a smooth, interpolated heat-map image. */

const STOPS: [number, [number, number, number]][] = [
    [10, [229, 57, 53]], // red
    [37, [251, 140, 0]], // orange
    [62, [253, 216, 53]], // yellow
    [87, [67, 160, 71]], // green
];

/** Continuous colour for a 0-100 score (category colours at the middle of each class). */
export function colorAt(score: number): [number, number, number] {
    if (score <= STOPS[0][0]) return STOPS[0][1];
    for (let i = 1; i < STOPS.length; i++) {
        const [s1, c1] = STOPS[i];
        const [s0, c0] = STOPS[i - 1];
        if (score <= s1) {
            const t = (score - s0) / (s1 - s0);
            return [0, 1, 2].map(k => Math.round(c0[k] + (c1[k] - c0[k]) * t)) as [number, number, number];
        }
    }
    return STOPS[STOPS.length - 1][1];
}

type Field = (number | null)[];

/** 3×3 (1-2-1) smoothing that ignores missing cells; `passes` times. */
export function smoothGrid(values: Field, rows: number, cols: number, passes = 1): Field {
    let cur = values.slice();
    for (let p = 0; p < passes; p++) {
        const next: Field = new Array(values.length).fill(null);
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                let sum = 0;
                let w = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        const rr = r + dr;
                        const cc = c + dc;
                        if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
                        const v = cur[rr * cols + cc];
                        if (v === null) continue;
                        const k = (dr === 0 ? 2 : 1) * (dc === 0 ? 2 : 1);
                        sum += v * k;
                        w += k;
                    }
                }
                next[r * cols + c] = w ? sum / w : null;
            }
        }
        cur = next;
    }
    return cur;
}

/** Bilinear sample at fractional cell-centre coordinates (row, col); null if all 4 neighbours are missing. */
export function sample(values: Field, rows: number, cols: number, fr: number, fc: number): number | null {
    const r = Math.min(rows - 1, Math.max(0, fr));
    const c = Math.min(cols - 1, Math.max(0, fc));
    const r0 = Math.floor(r);
    const c0 = Math.floor(c);
    const r1 = Math.min(rows - 1, r0 + 1);
    const c1 = Math.min(cols - 1, c0 + 1);
    const tr = r - r0;
    const tc = c - c0;
    const pts: [number | null, number][] = [
        [values[r0 * cols + c0], (1 - tr) * (1 - tc)],
        [values[r0 * cols + c1], (1 - tr) * tc],
        [values[r1 * cols + c0], tr * (1 - tc)],
        [values[r1 * cols + c1], tr * tc],
    ];
    let sum = 0;
    let w = 0;
    for (const [v, k] of pts) {
        if (v !== null && k > 0) {
            sum += v * k;
            w += k;
        }
    }
    return w > 0 ? sum / w : null;
}

const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const unmerc = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;

export interface RasterInput {
    values: Field; // row-major, row 0 = southernmost
    rows: number;
    cols: number;
    south: number; // outer edges of the grid
    west: number;
    step: number;
    width: number;
    height: number;
    alpha?: number; // 0-255
}

/** RGBA pixels (row 0 = north). Mercator-aware so the image lines up with Leaflet's projection. */
export function renderRaster(i: RasterInput): Uint8ClampedArray {
    const { rows, cols, step, width, height } = i;
    const north = i.south + rows * step;
    const east = i.west + cols * step;
    const yN = merc(north);
    const yS = merc(i.south);
    const out = new Uint8ClampedArray(width * height * 4);
    const alpha = i.alpha ?? 150;
    for (let py = 0; py < height; py++) {
        const lat = unmerc(yN + (yS - yN) * ((py + 0.5) / height));
        const fr = (lat - i.south) / step - 0.5;
        for (let px = 0; px < width; px++) {
            const lon = i.west + (east - i.west) * ((px + 0.5) / width);
            const v = sample(i.values, rows, cols, fr, (lon - i.west) / step - 0.5);
            if (v === null) continue;
            const [r, g, b] = colorAt(v);
            const o = (py * width + px) * 4;
            out[o] = r;
            out[o + 1] = g;
            out[o + 2] = b;
            out[o + 3] = alpha;
        }
    }
    return out;
}

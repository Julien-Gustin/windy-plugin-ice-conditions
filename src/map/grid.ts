export interface Bounds {
    south: number;
    west: number;
    north: number;
    east: number;
}
export interface Cell {
    lat: number; // centre
    lon: number;
    south: number;
    west: number;
    north: number;
    east: number;
}

/** Finest step 0.005° ≈ 500 m: finer than the ~1 km native models, but Open-Meteo still corrects temperature for the 90 m terrain model, so cells keep resolving valleys vs ridges. */
const STEPS = [0.005, 0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5];

/**
 * Snap a viewport to a regular lat/lon grid with the finest step that keeps cells ≤ maxCells.
 * Cells are aligned on multiples of the step so cached points are reused while panning.
 */
export function buildGrid(b: Bounds, maxCells = 300): { step: number; rows: number; cols: number; cells: Cell[] } {
    const south = Math.max(-85, b.south);
    const north = Math.min(85, b.north);
    const west = Math.max(-180, b.west);
    const east = Math.min(180, b.east);
    if (!(north > south) || !(east > west)) return { step: 0, rows: 0, cols: 0, cells: [] };
    let step = STEPS[STEPS.length - 1];
    for (const s of STEPS) {
        const rows = Math.ceil((north - south) / s) + 1;
        const cols = Math.ceil((east - west) / s) + 1;
        if (rows * cols <= maxCells) {
            step = s;
            break;
        }
    }
    const cells: Cell[] = [];
    const r = (v: number) => Math.round(v * 1e5) / 1e5;
    const la0 = Math.floor(south / step) * step;
    const lo0 = Math.floor(west / step) * step;
    const rows = Math.ceil((north - la0) / step - 1e-9);
    const cols = Math.ceil((east - lo0) / step - 1e-9);
    for (let i = 0; i < rows; i++) {
        const la = la0 + i * step;
        for (let j = 0; j < cols; j++) {
            const lo = lo0 + j * step;
            cells.push({
                lat: r(la + step / 2),
                lon: r(lo + step / 2),
                south: r(la),
                west: r(lo),
                north: r(la + step),
                east: r(lo + step),
            });
        }
    }
    return { step, rows, cols, cells };
}

export const stepKm = (stepDeg: number, lat: number): number =>
    Math.round(stepDeg * 111 * Math.cos((lat * Math.PI) / 180) * 10) / 10;

/** Colour for a 0–100 score. */
export const scoreColor = (v: number): string =>
    v < 25 ? '#e53935' : v < 50 ? '#fb8c00' : v < 75 ? '#fdd835' : '#43a047';

import type { Pattern } from '../types/scoring';

/**
 * Characteristic temperature curves (−1 = intense cold … 0 = freezing point … +1 = mild),
 * 12 points each, after the five Petzl "what is the ice like" schemas.
 */
export const ICE_CURVES: Record<Pattern, number[]> = {
    'insufficient-data': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    sorbet: [0.1, 0.25, 0.1, -0.1, -0.15, 0, 0.2, 0.1, -0.1, -0.1, 0, 0.1],
    'prolonged-thaw': [0.3, 0.7, 0.8, 0.5, 0.2, 0.3, 0.7, 0.9, 0.5, 0.3, 0.4, 0.3],
    'thaw-incoming': [-0.5, -0.6, -0.5, -0.6, -0.4, -0.2, 0, 0.3, 0.6, 0.7, 0.6, 0.7],
    'sudden-cooling': [0.5, 0.45, 0.3, 0.25, -0.3, -0.6, -0.9, -0.8, -0.7, -0.75, -0.7, -0.8],
    'progressive-cooling': [0.1, 0, -0.2, -0.3, -0.35, -0.4, -0.5, -0.6, -0.7, -0.75, -0.8, -0.8],
    'cold-brittle': [-0.6, -0.7, -0.8, -0.85, -0.9, -0.85, -0.9, -0.95, -0.9, -0.9, -0.95, -0.9],
    'no-ice': [0.8, 0.9, 0.85, 0.95, 0.9, 0.95, 0.9, 0.85, 0.95, 0.9, 0.9, 0.95],
    'rain-wash': [0.3, 0.5, 0.45, 0.6, 0.5, 0.55, 0.45, 0.6, 0.5, 0.55, 0.5, 0.55],
    'freeze-thaw': [-0.4, 0.4, -0.4, 0.5, -0.45, 0.45, -0.4, 0.5, -0.4, 0.45, -0.45, 0.5],
    'snow-covered': [-0.3, -0.4, -0.35, -0.45, -0.4, -0.5, -0.4, -0.45, -0.4, -0.5, -0.45, -0.4],
    'dry-ice': [-0.3, -0.2, -0.35, -0.3, -0.25, -0.35, -0.3, -0.2, -0.3, -0.35, -0.25, -0.3],
    refreezing: [0.6, 0.4, 0.1, -0.2, -0.4, -0.5, -0.45, -0.55, -0.5, -0.6, -0.55, -0.6],
    'cold-stable': [-0.4, -0.5, -0.45, -0.55, -0.5, -0.45, -0.5, -0.55, -0.5, -0.45, -0.5, -0.5],
};

/** SVG polyline path of a pattern's curve in a w×h box (0 °C line at mid height). */
export function curvePath(pattern: Pattern, w = 90, h = 44): string {
    const pts = ICE_CURVES[pattern];
    return pts
        .map(
            (v, i) =>
                `${i ? 'L' : 'M'}${((i / (pts.length - 1)) * w).toFixed(1)},${(h / 2 - (v * (h - 6)) / 2).toFixed(1)}`,
        )
        .join('');
}

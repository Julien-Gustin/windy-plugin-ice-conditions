import type { Forecast } from '../types/weather';

export interface ChartGeometry {
    width: number;
    height: number;
    historyPath: string;
    forecastPath: string;
    zeroY: number;
    /** Plot area, for the sub-zero tint. */
    plot: { x0: number; x1: number; y0: number; y1: number };
    nowX: number | null;
    yTicks: { y: number; label: string }[];
    xTicks: { x: number; label: string }[];
}

/** Pure SVG geometry for the temperature chart (no DOM needed, unit-testable). */
export function buildChart(data: Forecast, width = 300, height = 140): ChartGeometry {
    const pad = { l: 28, r: 6, t: 8, b: 16 };
    const n = data.hourly.time.length;
    const vals = data.hourly.temp.filter((v): v is number => typeof v === 'number');
    const lo = Math.floor(Math.min(0, ...vals) - 1);
    const hi = Math.ceil(Math.max(0, ...vals) + 1);
    const x = (i: number) => pad.l + (n > 1 ? (i / (n - 1)) * (width - pad.l - pad.r) : 0);
    const y = (v: number) => pad.t + ((hi - v) / (hi - lo || 1)) * (height - pad.t - pad.b);
    const nowIdx = data.hourly.time.findIndex(t => t >= data.nowIso);
    const split = nowIdx < 0 ? n : nowIdx;

    const path = (from: number, to: number) => {
        let d = '';
        let pen = false;
        for (let i = from; i <= to && i < n; i++) {
            const v = data.hourly.temp[i];
            if (typeof v !== 'number') {
                pen = false; // gap for missing data
                continue;
            }
            d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
            pen = true;
        }
        return d;
    };

    const step = Math.max(5, Math.ceil((hi - lo) / 5 / 5) * 5);
    const yTicks: ChartGeometry['yTicks'] = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) yTicks.push({ y: y(v), label: String(v) });

    const xTicks: ChartGeometry['xTicks'] = [];
    data.hourly.time.forEach((t, i) => {
        if (t.endsWith('T00:00')) xTicks.push({ x: x(i), label: t.slice(8, 10) + '/' + t.slice(5, 7) });
    });

    return {
        width,
        height,
        historyPath: path(0, split), // overlaps by 1 point for continuity
        forecastPath: path(Math.max(0, split - 1 + 1), n - 1),
        zeroY: y(0),
        plot: { x0: pad.l, x1: width - pad.r, y0: pad.t, y1: height - pad.b },
        nowX: nowIdx >= 0 ? x(nowIdx) : null,
        yTicks,
        xTicks,
    };
}

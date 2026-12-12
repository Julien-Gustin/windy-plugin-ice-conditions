import { fill, num, type Dict } from '../i18n';
import type { Bulletin, PeriodSummary, TodaySummary } from '../scoring/bulletin';
import { compassIndex } from '../utils/series';

/** Wind (km/h, max of wind and gusts) under which it is "calm", and from which it is "strong". */
const CALM_KMH = 15;
const STRONG_KMH = 35;
/** Mean daytime cloud cover (%) for a clear / variable sky. */
const CLEAR_SKY = 30;
const VARIABLE_SKY = 70;

function precipitation(t: Dict, rainMm: number, snowCm: number): string {
    const b = t.bulletin;
    const parts = [
        rainMm >= 0.1 ? fill(b.rain, { v: num(t, rainMm, 1) }) : '',
        snowCm >= 0.5 ? fill(b.snow, { v: num(t, snowCm) }) : '',
    ].filter(Boolean);
    return parts.length ? parts.join(', ') : b.dry;
}

const range = (t: Dict, min: number, max: number) => fill(t.bulletin.range, { min: num(t, min), max: num(t, max) });

function today(t: Dict, d: TodaySummary, day: 0 | 1): string {
    const b = t.bulletin;
    const wind = Math.max(d.windMax, d.gustMax);
    const values = { v: num(t, wind), d: d.windDir === null ? '' : `, ${b.compass[compassIndex(d.windDir)]}` };
    const windText =
        wind >= STRONG_KMH
            ? fill(b.wind.strong, values)
            : wind >= CALM_KMH
              ? fill(b.wind.moderate, values)
              : b.wind.calm;
    const sky =
        d.cloud === null
            ? ''
            : d.cloud <= CLEAR_SKY
              ? b.sky.clear
              : d.cloud <= VARIABLE_SKY
                ? b.sky.mixed
                : b.sky.overcast;
    const parts = [
        range(t, d.min, d.max),
        fill(b.freezing, { h: d.freezingHours, n: d.hours }),
        sky,
        windText,
        precipitation(t, d.rainMm, d.snowCm),
    ];
    return `${fill(b.today, { d: t.app.days[day] })} ${parts.filter(Boolean).join(', ')}.`;
}

function period(t: Dict, label: string, p: PeriodSummary): string {
    const parts = [range(t, p.min, p.max), t.bulletin.trend[p.trend], precipitation(t, p.rainMm, p.snowCm)];
    if (p.thawDays > 0) parts.push(fill(t.bulletin.thaw, { n: p.thawDays }));
    return `${label} ${parts.join(', ')}.`;
}

/** The bulletin as up to three readable sentences: today, the chosen past range, the coming days. */
export function bulletinLines(t: Dict, b: Bulletin, day: 0 | 1 = 0): string[] {
    const lines: string[] = [];
    if (b.today) lines.push(today(t, b.today, day));
    if (b.past) lines.push(period(t, fill(t.bulletin.past, { n: b.past.days }), b.past));
    if (b.upcoming) lines.push(period(t, t.bulletin.upcoming, b.upcoming));
    return lines;
}

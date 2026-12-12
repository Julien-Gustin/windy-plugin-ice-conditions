import type { Forecast } from '../types/weather';
import type { BailKey, ConsiderKey, Decision, Reason, WarningKey } from '../types/decision';
import { scoringConfig, type ScoringConfig } from './scoring-config';
import { buildReport } from './report';
import { addDays, hasData, maxOf, nowIndex, slice, sum, todayOf } from '../utils/series';
import { toDailyStats } from '../utils/temperature';

/**
 * Rule-based decision aid after "Should you go ice climbing?" (D. DeBruin, 2023), limited to what weather
 * data can tell. Ice presence and thickness, ice angle, pillars and the avalanche bulletin are NOT assessed.
 */
export function decide(data: Forecast, cfg: ScoringConfig = scoringConfig): Decision {
    const d = cfg.decision;
    const h = data.hourly;
    const now = nowIndex(data);
    const days = toDailyStats(h);
    const today = todayOf(data);
    const dayAt = (offset: number) => days.find(x => x.date === addDays(today, offset));

    const bail: Reason<BailKey>[] = [];
    const warnings: Reason<WarningKey>[] = [];
    const consider: Reason<ConsiderKey>[] = [];

    // ── Too warm? ────────────────────────────────────────────────────────────
    const rain = sum(slice(h.rain, now - 12, now + 24));
    if (rain >= d.rainMm) bail.push({ key: 'rain', value: rain });

    const warmNights = [-1, 0, 1].map(dayAt).filter(x => x && x.min > d.overnightAbove);
    if (warmNights.length) bail.push({ key: 'overnight-warm', value: Math.min(...warmNights.map(x => x!.min)) });

    let run = 0;
    let longestWarmRun = 0;
    for (let k = -2; k <= 2; k++) {
        const day = dayAt(k);
        run = day && day.max > d.warmDayMax ? run + 1 : 0;
        longestWarmRun = Math.max(longestWarmRun, run);
    }
    if (longestWarmRun >= d.warmDays) bail.push({ key: 'warm-days', value: longestWarmRun });

    // ── Too cold? (bail only if pillars / steep ice — unknown here) ──────────
    // Drop of the DAILY MEAN: a day/night swing is not a drastic cooling.
    let runMax = -Infinity;
    let drop = 0;
    for (let k = -3; k <= 1; k++) {
        const day = dayAt(k);
        if (!day) continue;
        runMax = Math.max(runMax, day.mean);
        drop = Math.max(drop, runMax - day.mean);
    }
    if (drop > d.dropC) warnings.push({ key: 'cold-drop', value: drop });

    const hi = maxOf(slice(h.temp, now - 24, now + 24));
    if (hi !== null && hi < d.veryColdMax) warnings.push({ key: 'very-cold', value: hi });

    // ── Ice conditions / CONSIDER ────────────────────────────────────────────
    if (hi !== null && hi < d.brittleMax) consider.push({ key: 'brittle', value: hi });

    const depth = buildReport(data).snowDepthCm;
    if (depth !== null && depth > d.snowDepthCm) consider.push({ key: 'snow-depth', value: depth });

    const snow = sum(slice(h.snowfall, now - 24, now + 24));
    const wind = maxOf(slice(h.wind, now - 24, now + 24)) ?? 0;
    if (snow >= d.snow24hCm) consider.push({ key: 'avalanche-precip', value: snow });
    else if (snow >= d.snowWindCm && wind >= d.windKmh) consider.push({ key: 'avalanche-wind', value: wind });

    // Dry cold spell → little water, the ice may be dried out (sublimation)
    const hasPrecip = hasData(h.rain) || hasData(h.snowfall);
    if (hasPrecip && now >= 24 && (hi ?? Infinity) < 0) {
        const pastSnow = sum(slice(h.snowfall, 0, now - 1));
        const pastRain = sum(slice(h.rain, 0, now - 1));
        if (pastSnow < cfg.dry.snowCm && pastRain < cfg.dry.rainMm)
            consider.push({ key: 'dry', value: pastSnow + pastRain });
    }

    const verdict = bail.length ? 'bail' : warnings.length || consider.length ? 'consider' : 'normal';
    return { verdict, bail, warnings, consider };
}

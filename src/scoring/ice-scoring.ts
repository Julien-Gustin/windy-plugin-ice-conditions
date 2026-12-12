import type { DayStats, Forecast } from '../types/weather';
import type { Decision } from '../types/decision';
import type { Pattern, ScoreDetails, ScoreResult } from '../types/scoring';
import { scoringConfig, type ScoringConfig } from './scoring-config';
import { avalancheIndicator } from './avalanche';
import { decide } from './decision';
import { scoreToday } from './today';
import { todayOf } from '../utils/series';
import { clamp, consecutiveFreezingDays, fdd, netFreezingPotential, toDailyStats } from '../utils/temperature';

/**
 * Split the hourly series at "now" into the fixed analysis windows:
 * history = the last `analysis.historyDays` days before today, forecast = today + the next days.
 */
export function splitDays(data: Forecast, cfg: ScoringConfig = scoringConfig) {
    const today = todayOf(data);
    const days = toDailyStats(data.hourly).filter(d => d.validHours >= 24 * cfg.minDayCoverage);
    return {
        history: days.filter(d => d.date < today).slice(-cfg.analysis.historyDays),
        forecast: days.filter(d => d.date >= today).slice(0, cfg.analysis.forecastDays),
    };
}

/** Daily mean temperatures of the formation window (before today): the long daily series if present, else the hourly history. */
export function formationMeans(data: Forecast, history: DayStats[], cfg: ScoringConfig = scoringConfig): number[] {
    const today = todayOf(data);
    const daily = data.daily?.time
        .map((date, i) => ({ date, mean: data.daily!.mean[i] }))
        .filter((d): d is { date: string; mean: number } => d.date < today && typeof d.mean === 'number')
        .map(d => d.mean);
    const means = daily && daily.length >= history.length ? daily : history.map(d => d.mean);
    return means.slice(-cfg.formation.windowDays);
}

// ── Ice type ─────────────────────────────────────────────────────────────────

/** Ice type from the shape of the temperature curve alone (history + the next 3 days). */
export function detectPattern(history: DayStats[], forecast: DayStats[], cfg: ScoringConfig = scoringConfig): Pattern {
    const p = cfg.patterns;
    const combined = [...history, ...forecast.slice(0, 3)];
    if (combined.length < 3) return 'insufficient-data';

    // Drastic cooling: big drop of the daily mean within 2 days, then still cold
    for (let i = 1; i < combined.length; i++) {
        const before = Math.max(combined[i - 1].mean, i > 1 ? combined[i - 2].mean : -Infinity);
        if (before - combined[i].mean >= p.shockDrop && combined.slice(i).every(d => d.mean < p.shockAfterMax)) {
            return 'sudden-cooling';
        }
    }

    // Far too warm: the ice has melted / cannot form
    const warm = combined.filter(d => d.mean >= p.noIceMean).length;
    if (warm / combined.length >= 0.8 && combined.every(d => d.min > 0)) return 'no-ice';

    // Prolonged mild spell: nights above 0 °C for 2+ days up to the present, no cold buffer left
    let mildRun = 0;
    for (let i = history.length - 1; i >= 0 && history[i].min > 0; i--) mildRun++;
    const mildForecast = forecast.slice(0, 3).filter(d => d.min > 0).length;
    const mildDays = mildRun + (mildRun === history.length ? mildForecast : 0);
    if (mildDays >= 2 && (mildRun > 0 || history.every(d => d.mean > -2))) return 'prolonged-thaw';

    // Warming ahead after a cold period
    const w = p.warmingAhead;
    const warmDays = forecast.slice(0, 5).filter(d => d.max > w.maxAbove).length;
    if ((warmDays >= w.days || mildForecast >= 2) && history.some(d => d.mean < -2)) return 'thaw-incoming';

    // Stable around 0 °C: ductile "sorbet"
    const s = p.sorbet;
    const recent = [...history.slice(-3), ...forecast.slice(0, 2)];
    if (recent.every(d => Math.abs(d.mean) <= s.maxAbsMean && d.max <= s.maxTemp && d.min >= s.minTemp))
        return 'sorbet';

    // Intense cold established
    const last2 = history.slice(-2);
    if (last2.length && last2.every(d => d.mean <= p.brittleMean)) return 'cold-brittle';

    // Progressive cooling over several days: steady decline, no single shock
    if (history.length >= 3) {
        const decline = history[0].mean - history[history.length - 1].mean;
        if (decline >= p.progressive.minDecline && history[history.length - 1].mean <= p.progressive.endMean) {
            return 'progressive-cooling';
        }
    }

    // Recovery: a thaw, then freezing days up to now (the ice rebuilds if water still flows)
    const lastThaw = history.reduce((idx, d, i) => (d.max > cfg.decision.warmDayMax || d.min > 0 ? i : idx), -1);
    const after = history.slice(lastThaw + 1);
    if (lastThaw >= 0 && after.length >= p.refreezing.minDays && after.every(d => d.mean < p.refreezing.maxMean)) {
        return 'refreezing';
    }

    return 'cold-stable';
}

/**
 * The ice type must agree with the other weather signals, whatever the cold of the previous days:
 * rain or warm weather today means thaw, fresh snow hides the ice, a dry spell starves it.
 */
export function refinePattern(pattern: Pattern, decision: Decision): Pattern {
    if (pattern === 'no-ice' || pattern === 'sudden-cooling') return pattern;
    const bail = decision.bail.map(r => r.key);
    if (bail.includes('rain')) return 'rain-wash';

    const calm: Pattern[] = ['cold-stable', 'refreezing', 'cold-brittle', 'progressive-cooling'];
    if (bail.length && calm.includes(pattern))
        return bail.includes('overnight-warm') ? 'prolonged-thaw' : 'freeze-thaw';

    if (!bail.length) {
        const consider = decision.consider.map(r => r.key);
        const buried = consider.includes('snow-depth') || consider.includes('avalanche-precip');
        if (buried && ['cold-stable', 'refreezing', 'progressive-cooling'].includes(pattern)) return 'snow-covered';
        if (consider.includes('dry') && pattern === 'cold-stable') return 'dry-ice';
    }
    return pattern;
}

// ── Sub-scores ───────────────────────────────────────────────────────────────

/**
 * Share (0-1) of night hours in the history that are clear, calm and cold: the ice surface then cools below
 * the air temperature. null if cloud or wind data are missing.
 */
export function radiativeShare(data: Forecast, cfg: ScoringConfig = scoringConfig): number | null {
    const h = data.hourly;
    if (!h.cloud || !h.wind) return null;
    const r = cfg.formation.radiative;
    let nights = 0;
    let good = 0;
    h.time.forEach((t, i) => {
        if (t >= data.nowIso) return; // history only
        const hour = Number(t.slice(11, 13));
        if (hour < r.nightFrom && hour >= r.nightTo) return;
        const cloud = h.cloud![i];
        const wind = h.wind![i];
        const temp = h.temp[i];
        if (typeof cloud !== 'number' || typeof wind !== 'number' || typeof temp !== 'number') return;
        nights++;
        if (cloud <= r.cloudMax && wind <= r.windMax && temp <= r.tempMax) good++;
    });
    return nights ? good / nights : null;
}

function scoreFormation(data: Forecast, history: DayStats[], forecast: DayStats[], cfg: ScoringConfig) {
    const f = cfg.formation;
    // No history at all (0 past days): fall back on the near forecast.
    const means = history.length ? formationMeans(data, history, cfg) : forecast.slice(0, 3).map(d => d.mean);
    const potential = netFreezingPotential(means);
    // Square root: growth is fast at first, then slows down (Stefan's law, asymptotic growth).
    const fddPts = f.parts.fdd * clamp(Math.sqrt(potential / f.fullFreezingPotential), 0, 1);

    let consecutive = 0;
    for (let i = means.length - 1; i >= 0 && means[i] < 0; i--) consecutive++;
    if (consecutive === means.length) consecutive += consecutiveFreezingDays(forecast.slice(0, 1));
    const consecutivePts =
        f.parts.consecutive * (Math.min(consecutive, f.consecutiveDaysForFull) / f.consecutiveDaysForFull);

    const share = radiativeShare(data, cfg);
    const radiativePts = share === null ? null : f.parts.radiative * share;
    // Without cloud/wind data the radiative part is dropped and the other two are rescaled to 100.
    const score =
        radiativePts === null
            ? ((fddPts + consecutivePts) * 100) / (f.parts.fdd + f.parts.consecutive)
            : fddPts + consecutivePts + radiativePts;
    return {
        score: clamp(score),
        consecutive,
        details: {
            days: means.length,
            freezingPotential: potential,
            fullPotential: f.fullFreezingPotential,
            fddPts,
            consecutive,
            consecutivePts,
            radiativeShare: share,
            radiativePts,
        } satisfies ScoreDetails['formation'],
    };
}

function scorePreservation(forecast: DayStats[], cfg: ScoringConfig) {
    const near = forecast.slice(0, cfg.preservation.horizonDays);
    const hours = near.reduce((s, d) => s + d.validHours, 0);
    const coldShare = hours ? near.reduce((s, d) => s + d.hoursBelow0, 0) / hours : 0;
    const posMax = near.reduce((s, d) => s + Math.max(0, d.max), 0) / (near.length || 1);
    const penalty = cfg.preservation.penaltyPerDegree * posMax;
    return {
        score: clamp(100 * coldShare - penalty),
        near,
        details: { coldSharePct: 100 * coldShare, coldPts: 100 * coldShare, posMax, penalty, days: near.length },
    };
}

function scoreThaw(history: DayStats[], near: DayStats[], pattern: Pattern, cfg: ScoringConfig) {
    const t = cfg.thaw;
    const window = [...history.slice(-t.lookBehindDays), ...near];
    const hours = window.reduce((s, d) => s + d.validHours, 0);
    const above = window.reduce((s, d) => s + d.hoursAbove0, 0);
    const maxT = window.length ? Math.max(...window.map(d => d.max)) : 0;
    const share = hours ? above / hours : 0;
    const hoursPts = t.hoursWeight * share;
    const intensityPts = (t.intensityWeight * clamp(t.intensityPerDegree * Math.max(0, maxT))) / 100;
    const raw = clamp(hoursPts + intensityPts);
    const floorValue = t.floors[pattern] ?? 0;
    return {
        score: Math.max(raw, floorValue),
        details: { hoursSharePct: 100 * share, hoursPts, maxT, intensityPts, floor: raw < floorValue },
    };
}

/** Weighted mean of the sub-scores, then the effect of the ice type and of the decision aid. */
function combine(f: number, p: number, thaw: number, pattern: Pattern, decision: Decision, cfg: ScoringConfig) {
    const w = cfg.weights;
    const a = cfg.adjustments;
    let score = w.formation * f + w.preservation * p + w.thawSafety * (100 - thaw);
    if (pattern === 'sudden-cooling') score -= a.shockPenalty;
    else if (pattern === 'cold-brittle') score -= a.brittlePenalty;
    else if (pattern === 'progressive-cooling') score -= a.progressivePenalty;
    else if (pattern === 'sorbet') score = Math.min(score, a.sorbetCap);
    const base = clamp(score);

    let cap: number | null = null;
    if (decision.verdict === 'bail') cap = cfg.decision.bailCap;
    else if (decision.warnings.length) cap = cfg.decision.warningCap;
    if (pattern === 'sudden-cooling') cap = Math.min(cap ?? 100, a.shockCap); // fragile even when frozen afterwards
    if (pattern === 'no-ice') cap = Math.min(cap ?? 100, a.noIceCap);
    if (cap !== null) score = Math.min(score, cap);

    const penalty = Math.min(cfg.decision.considerPenaltyMax, cfg.decision.considerPenalty * decision.consider.length);
    return { overall: clamp(score - penalty), base, cap, penalty };
}

// ── Entry point ──────────────────────────────────────────────────────────────

/** Score the ice potential of a location from its hourly weather. Pure function: same data → same score. */
export function scoreIce(data: Forecast, cfg: ScoringConfig = scoringConfig): ScoreResult {
    const { history, forecast } = splitDays(data, cfg);
    const decision = decide(data, cfg);
    const pattern = refinePattern(detectPattern(history, forecast, cfg), decision);

    const formation = scoreFormation(data, history, forecast, cfg);
    const preservation = scorePreservation(forecast, cfg);
    const thaw = scoreThaw(history, preservation.near, pattern, cfg);
    const overall = combine(formation.score, preservation.score, thaw.score, pattern, decision, cfg);

    const validHours = data.hourly.temp.filter(v => typeof v === 'number').length;
    return {
        overall: Math.round(overall.overall),
        formation: Math.round(formation.score),
        preservation: Math.round(preservation.score),
        thawRisk: Math.round(thaw.score),
        pattern,
        today: scoreToday(data, cfg),
        decision,
        avalanche: avalancheIndicator(data, cfg),
        details: {
            formation: formation.details,
            preservation: preservation.details,
            thaw: thaw.details,
            overall: { base: overall.base, cap: overall.cap, penalty: overall.penalty },
        },
        fddHistory: fdd(history),
        fddForecast: fdd(forecast),
        consecutiveFreezingDays: formation.consecutive,
        confidence: data.hourly.time.length ? validHours / data.hourly.time.length : 0,
        history,
        forecast,
    };
}

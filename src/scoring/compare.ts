import type { ScoreResult } from '../types/scoring';
import { scoringConfig, type ScoringConfig } from './scoring-config';

export interface ModelRun {
    model: string;
    result: ScoreResult;
}

export type Reliability = 'high' | 'medium' | 'low';

export interface Spread {
    /** Max − min of the scores (pts). */
    spread: number;
    reliability: Reliability;
}

export interface Agreement extends Spread {
    runs: ModelRun[];
    /** Same for the climbers' weather of the day (null when a model has no data for it). */
    weather: Spread | null;
}

function spreadOf(scores: number[], cfg: ScoringConfig): Spread {
    const spread = Math.max(...scores) - Math.min(...scores);
    const c = cfg.compare;
    return { spread, reliability: spread <= c.highSpread ? 'high' : spread <= c.mediumSpread ? 'medium' : 'low' };
}

/** Models to compare with the one in use: the configured references, without duplicates. */
export function comparisonModels(used: string, cfg: ScoringConfig = scoringConfig): string[] {
    return cfg.compare.models.filter(m => m !== used).slice(0, cfg.compare.maxModels - 1);
}

/**
 * Agreement between weather models: when independent models give close scores, the forecast is more
 * trustworthy; a large spread means the situation is uncertain (typically a temperature close to 0 °C).
 */
export function agreement(runs: ModelRun[], cfg: ScoringConfig = scoringConfig): Agreement | null {
    if (runs.length < 2) return null;
    const weather = runs.map(r => r.result.today.score);
    return {
        runs,
        ...spreadOf(
            runs.map(r => r.result.overall),
            cfg,
        ),
        weather: weather.every((v): v is number => v != null) ? spreadOf(weather, cfg) : null,
    };
}

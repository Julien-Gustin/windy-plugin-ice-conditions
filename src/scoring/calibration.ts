import type { Pattern } from '../types/scoring';
import { scoringConfig, type ScoringConfig } from './scoring-config';

export type ObservedIce = 'good' | 'thin' | 'wet' | 'none';
export const OBSERVED_ICE: ObservedIce[] = ['good', 'thin', 'wet', 'none'];

/** A field report: what the climber saw, with what the model said at that moment. */
export interface Observation {
    id: string;
    /** YYYY-MM-DD */
    date: string;
    lat: number;
    lon: number;
    name?: string;
    ice: ObservedIce;
    note?: string;
    /** Model values when the report was made. */
    freezingPotential: number;
    overall: number;
    pattern: Pattern;
    model: string;
}

export type Calibration =
    | { status: 'pending'; good: number; needed: number }
    | { status: 'ready'; value: number; good: number; current: number };

const median = (v: number[]) => {
    const s = [...v].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Personal value of `fullFreezingPotential`: the median freezing potential at which the user found good ice.
 * Only "good" reports calibrate formation; wet ice is a thaw problem, not a lack of cold.
 */
export function calibrate(observations: Observation[], cfg: ScoringConfig = scoringConfig): Calibration {
    const c = cfg.calibration;
    const good = observations.filter(o => o.ice === 'good').map(o => o.freezingPotential);
    if (good.length < c.minGood) return { status: 'pending', good: good.length, needed: c.minGood };
    const value = Math.round(Math.min(c.max, Math.max(c.min, median(good))));
    return { status: 'ready', value, good: good.length, current: cfg.formation.fullFreezingPotential };
}

import type { AvalancheIndicator, DayStats } from './weather';
import type { Decision } from './decision';
import type { CoolingEvent } from '../scoring/cooling';

export type Pattern =
    | 'insufficient-data'
    | 'prolonged-thaw'
    | 'thaw-incoming'
    | 'sudden-cooling'
    | 'cold-brittle'
    | 'progressive-cooling'
    | 'refreezing'
    | 'no-ice'
    | 'rain-wash'
    | 'freeze-thaw'
    | 'snow-covered'
    | 'dry-ice'
    | 'sorbet'
    | 'cold-stable';

/** Numbers behind each sub-score, shown to the user so the computation is transparent. */
export interface ScoreDetails {
    formation: {
        /** Days of daily means actually used (≤ the configured window). */
        days: number;
        /** Net freezing potential over those days (°C·day). */
        freezingPotential: number;
        /** Potential that earns the full points. */
        fullPotential: number;
        fddPts: number; // out of parts.fdd
        consecutive: number;
        consecutivePts: number; // out of parts.consecutive
        radiativeShare: number | null; // 0-1 of clear/calm/cold night hours, null = no data
        radiativePts: number | null; // out of parts.radiative
    };
    /** Positive degree-days (°C·day) over the next `days` days, and the decay scale. */
    preservation: { pdd: number; scale: number; days: number };
    /** Positive degree-days over the last days and today; floor = minimum imposed by the ice type. */
    thaw: { pdd: number; scale: number; days: number; floor: boolean };
    overall: { base: number; cap: number | null; penalty: number };
}

export type TodayKey = 'rain' | 'snow' | 'wind' | 'chill' | 'melt' | 'overcast';

/** Weather for the climbers on the analysed day (not the state of the ice). */
export interface TodayScore {
    /** 0-100, null when there is no data for today. */
    score: number | null;
    /** Every criterion with its value and the points it removes (0 = fine). */
    factors: { key: TodayKey; value: number; pts: number }[];
    date: string;
}

export interface ScoreResult {
    today: TodayScore;
    details: ScoreDetails;
    overall: number; // 0-100 meteorological ice potential
    formation: number; // 0-100
    preservation: number; // 0-100
    thawRisk: number; // 0-100 (higher = worse)
    pattern: Pattern;
    /** Drastic or progressive cooling found in the analysis window. */
    cooling: CoolingEvent | null;
    fddHistory: number;
    fddForecast: number;
    consecutiveFreezingDays: number;
    /** 0-1 share of expected hours with data. */
    confidence: number;
    decision: Decision;
    avalanche: AvalancheIndicator;
    history: DayStats[];
    forecast: DayStats[];
}

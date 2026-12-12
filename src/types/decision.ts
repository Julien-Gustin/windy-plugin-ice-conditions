/** Reasons for BAIL (flowchart "Too warm?"). */
export type BailKey = 'rain' | 'overnight-warm' | 'warm-days';
/** Conditions that only mean BAIL if a detail we cannot see from weather data is true. */
export type WarningKey = 'cold-drop' | 'very-cold';
/** Triggers of the CONSIDER box. */
export type ConsiderKey = 'brittle' | 'snow-depth' | 'avalanche-precip' | 'avalanche-wind' | 'dry';

export type Verdict = 'bail' | 'consider' | 'normal';

export interface Reason<K extends string> {
    key: K;
    /** Measured value for display (mm, °C, days…). */
    value: number;
}

export interface Decision {
    verdict: Verdict;
    bail: Reason<BailKey>[];
    warnings: Reason<WarningKey>[];
    consider: Reason<ConsiderKey>[];
}

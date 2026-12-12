import { fill, num, type Dict } from '../i18n';
import type { ScoreResult } from '../types/scoring';

export type Explainable = 'overall' | 'formation' | 'preservation' | 'thaw';

/** The score's own numbers, spelled out with the dictionary's templates. */
export function explain(key: Explainable, r: ScoreResult, t: Dict): string {
    const f0 = (v: number) => num(t, v, 0);
    const f1 = (v: number) => num(t, v, 1);
    const x = t.score.explain;
    const d = r.details;
    switch (key) {
        case 'formation': {
            const f = d.formation;
            const radiative =
                f.radiativePts === null
                    ? x.radiativeOff
                    : fill(x.radiativeOn, { share: f0(100 * (f.radiativeShare ?? 0)), pts: f1(f.radiativePts) });
            return fill(x.formation, {
                total: r.formation,
                days: f.days,
                fp: f0(f.freezingPotential),
                full: f.fullPotential,
                fddPts: f1(f.fddPts),
                consec: f.consecutive,
                consecPts: f1(f.consecutivePts),
                radiative,
            });
        }
        case 'preservation': {
            const p = d.preservation;
            return fill(x.preservation, {
                total: r.preservation,
                days: p.days,
                share: f0(p.coldSharePct),
                coldPts: f0(p.coldPts),
                posMax: f1(p.posMax),
                penalty: f0(p.penalty),
            });
        }
        case 'thaw': {
            const h = d.thaw;
            return fill(x.thaw, {
                total: r.thawRisk,
                share: f0(h.hoursSharePct),
                hoursPts: f1(h.hoursPts),
                maxT: f1(h.maxT),
                intensityPts: f1(h.intensityPts),
                floor: h.floor ? x.thawFloor : '',
            });
        }
        case 'overall': {
            const o = d.overall;
            const adjust =
                (o.cap !== null ? fill(x.overallCap, { cap: o.cap }) : '') +
                (o.penalty > 0 ? fill(x.overallPenalty, { pen: o.penalty }) : '');
            return fill(x.overall, {
                base: Math.round(o.base),
                F: r.formation,
                P: r.preservation,
                T: r.thawRisk,
                adjust,
            });
        }
    }
}

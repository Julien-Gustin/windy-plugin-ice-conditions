import type { BailKey, ConsiderKey, WarningKey } from '../types/decision';
import type { Pattern, TodayKey } from '../types/scoring';
import type { Trend } from '../scoring/bulletin';
import type { ObservedIce } from '../scoring/calibration';
import type { Reliability } from '../scoring/compare';
import type { Aspect } from '../types/weather';

export type Lang = 'fr' | 'en';

/** Four-step wording of a 0-100 score, low → high. */
export type Levels = [string, string, string, string];

export interface Dict {
    app: {
        /** BCP 47 locale used to format numbers. */
        locale: string;
        title: string;
        pickHint: string;
        loading: string;
        refresh: string;
        noData: string;
        levels: Levels;
        source: string;
    };
    errors: { network: string; rate: string; coords: string; data: string };
    settings: {
        pastDays: string;
        forecastDays: string;
        model: string;
        modelUsed: string;
        auto: string;
        elevation: string;
        mapLayer: string;
        mapLegend: string;
        mapZoom: string;
        mapLoading: string;
        mapError: string;
        mapLimit: string;
        mapResolution: string; // {v}
        models: Record<string, string>;
    };
    score: {
        title: string;
        formation: string;
        preservation: string;
        thawRisk: string;
        confidence: string;
        info: Record<'overall' | 'formation' | 'preservation' | 'thaw' | 'confidence', string>;
        /** Templates filled with the user's own numbers (see ui/explain.ts). */
        explain: {
            yours: string;
            overall: string;
            overallCap: string;
            overallPenalty: string;
            formation: string;
            radiativeOn: string;
            radiativeOff: string;
            preservation: string;
            thaw: string;
            thawFloor: string;
        };
    };
    today: { title: string; none: string; info: string; factors: Record<TodayKey, string> };
    bulletin: {
        title: string;
        info: string;
        today: string;
        past: string; // {n}
        upcoming: string;
        range: string; // {min} {max}
        freezing: string; // {h} {n}
        sky: Record<'clear' | 'mixed' | 'overcast', string>;
        wind: Record<'calm' | 'moderate' | 'strong', string>; // {v}
        trend: Record<Trend, string>;
        dry: string;
        rain: string;
        snow: string;
        thaw: string; // {n}
        table: { past: string; next: string; snow: string; rain: string; wind: string; gust: string; depth: string };
    };
    iceType: { title: string; note: string; types: Record<Pattern, { icon: string; name: string; desc: string }> };
    avalanche: {
        title: string;
        info: string;
        levels: Levels;
        detail: string; // {s24} {s72} {w}
        none: string;
        advice: Levels;
        rainOnSnow: string;
        link: string;
        url: string;
    };
    chart: {
        title: string;
        info: string;
        history: string;
        forecast: string;
        fddPast: string;
        fddForecast: string;
        freezingDays: string;
    };
    advice: {
        title: string;
        info: string;
        byType: Record<Pattern, string>;
        attention: string;
        bail: Record<BailKey, string>;
        warn: Record<WarningKey, string>;
        consider: Record<ConsiderKey, string>;
        onSiteTitle: string;
        onSite: string[];
        disclaimer: string;
        credit: string;
    };
    site: {
        altitude: string;
        /** {v} = elevation of the data point */
        altitudeHint: string;
        aspect: string;
        aspects: Record<Aspect, string>;
        info: string;
        /** {v} = shift in °C */
        shift: string;
        sun: string; // {a}
    };
    favorites: {
        title: string;
        info: string;
        name: string;
        add: string;
        remove: string;
        empty: string;
    };
    window: {
        title: string;
        info: string;
        days: [string, string];
        hour: string; // {h}
        quality: Record<'good' | 'fair' | 'none', string>;
    };
    compare: {
        title: string;
        info: string;
        model: string;
        overall: string;
        today: string;
        reliability: Record<Reliability, string>; // {v}
        loading: string;
        error: string;
    };
    field: {
        title: string;
        info: string;
        question: string;
        ice: Record<ObservedIce, string>;
        note: string;
        save: string;
        saved: string;
        pending: string; // {good} {needed}
        ready: string; // {value} {current}
        use: string;
        unit: string;
        export: string;
        remove: string;
    };
    colors: { title: string; items: { name: string; dot: string; text: string }[] };
}

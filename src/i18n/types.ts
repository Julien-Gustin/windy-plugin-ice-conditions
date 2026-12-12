import type { BailKey, ConsiderKey, WarningKey } from '../types/decision';
import type { Pattern, TodayKey } from '../types/scoring';
import type { Trend } from '../scoring/bulletin';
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
        /** Labels of the today / tomorrow switch. */
        days: [string, string];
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
    today: { title: [string, string]; none: string; info: string; factors: Record<TodayKey, string> };
    bulletin: {
        title: string;
        info: string;
        today: string; // {d} = day label
        past: string; // {n}
        upcoming: string;
        range: string; // {min} {max}
        freezing: string; // {h} {n}
        sky: Record<'clear' | 'mixed' | 'overcast', string>;
        wind: Record<'calm' | 'moderate' | 'strong', string>; // {v} speed, {d} ', NW' or ''
        /** 8-point compass, from north clockwise. */
        compass: [string, string, string, string, string, string, string, string];
        trend: Record<Trend, string>;
        dry: string;
        rain: string;
        snow: string;
        thaw: string; // {n}
        table: { past: string; next: string; snow: string; rain: string; wind: string; gust: string; depth: string };
    };
    iceType: {
        title: string;
        note: string;
        /** Evidence line: {v} fall °C, {n} days, {end} °C reached, {when} = past/future. */
        cooling: { drastic: string; progressive: string; past: string; future: string }; // drastic: {h} hours
        types: Record<Pattern, { icon: string; name: string; desc: string }>;
    };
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
        fddPast: string; // {n} = displayed past days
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
    mobile: { hint: string; ice: string; weather: string };
    search: { placeholder: string; gps: string; none: string; error: string; gpsError: string };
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
        hour: string; // {h}
        temps: string; // {min} {max}
        quality: Record<'good' | 'fair' | 'none', string>;
        reason: Record<'cooling' | 'rain' | 'snow' | 'wind' | 'sun' | 'warm' | 'cold' | 'over', string>;
        legend: Record<'good' | 'fair' | 'bad', string>;
    };
    compare: {
        title: string;
        info: string;
        model: string;
        overall: string;
        today: string;
        agreement: string;
        spread: string; // {v}
        reliability: Record<Reliability, string>;
        loading: string;
        error: string;
    };
    colors: { title: string; items: { name: string; dot: string; text: string }[] };
}

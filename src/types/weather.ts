/**
 * Hourly series. `time` is local ISO ("2026-12-12T14:00"), temps in °C, null = missing.
 * Optional series: rain (mm), snowfall (cm), wind / gust (km/h), snowDepth (m).
 */
export interface HourlySeries {
    time: string[];
    temp: (number | null)[];
    rain?: (number | null)[];
    snowfall?: (number | null)[];
    wind?: (number | null)[];
    gust?: (number | null)[];
    /** Direction the wind comes FROM, degrees (0 = north, 90 = east). */
    windDir?: (number | null)[];
    snowDepth?: (number | null)[];
    /** Cloud cover (%) and relative humidity (%), used for the radiative-cooling estimate. */
    cloud?: (number | null)[];
    humidity?: (number | null)[];
    /** 1 = daylight, 0 = night. */
    isDay?: (number | null)[];
}

/** Main orientation of the icefall; 'none' = unknown (generic sun penalty). */
export type Aspect = 'none' | 'N' | 'E' | 'S' | 'W';

/** What the user knows about the icefall itself. */
export interface Site {
    /** Altitude of the icefall (m); null = use the elevation of the data point. */
    altitude: number | null;
    aspect: Aspect;
}

/** Correction applied by applySite(), kept for display. */
export interface SiteCorrection extends Site {
    /** Temperature shift from the altitude difference (°C). */
    shiftC: number;
}

export interface Forecast {
    lat: number;
    lon: number;
    /** Elevation of the model grid cell (m), as reported by the provider. */
    elevation: number | null;
    /** Local ISO hour of "now", used to split history / forecast. */
    nowIso: string;
    hourly: HourlySeries;
    /** Daily mean temperatures over the formation window (longer than the hourly series), when available. */
    daily?: { time: string[]; mean: (number | null)[] };
    /** Provider id, e.g. "open-meteo (modelled)". */
    source: string;
    /** Weather model actually used (resolved when the user picked "auto"). */
    model: string;
    /** Set when the data was corrected to the icefall's altitude / aspect. */
    site?: SiteCorrection;
}

export interface DayStats {
    date: string; // YYYY-MM-DD
    min: number;
    max: number;
    mean: number;
    hoursBelow0: number;
    hoursAbove0: number;
    validHours: number;
    rainMm: number;
    snowCm: number;
    maxWind: number;
    maxGust: number;
}

/** Precipitation / wind summary shown in the report. */
export interface AvalancheIndicator {
    /** 1 low · 2 moderate · 3 considerable · 4 high; null when no snow data. */
    level: 1 | 2 | 3 | 4 | null;
    snow24Cm: number;
    snow72Cm: number;
    windKmh: number;
    rainOnSnow: boolean;
}

export interface WeatherReport {
    snowPastCm: number;
    snowNextCm: number;
    rainPastMm: number;
    rainNextMm: number;
    /** Max wind / gust (km/h) over the next 48 h. */
    maxWindKmh: number;
    maxGustKmh: number;
    /** Direction (°, from) at the hour of the max wind; null without data. */
    maxWindDir: number | null;
    /** Modelled snow depth now, cm (null if unavailable). */
    snowDepthCm: number | null;
    hasPrecipData: boolean;
    hasWindData: boolean;
}

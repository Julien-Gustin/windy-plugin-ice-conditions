/**
 * Every tunable number of the rule-based model lives here, grouped by topic.
 * Temperatures in °C, snow in cm, rain in mm, wind in km/h.
 */
export const scoringConfig = {
    /** A day needs at least this share of valid hours to be used. */
    minDayCoverage: 0.5,

    /**
     * Fixed analysis windows: the score never depends on the range the user chooses to DISPLAY.
     * historyDays/forecastDays drive the ice type, preservation and thaw risk.
     */
    analysis: { historyDays: 7, forecastDays: 3 },

    /** Weights of the overall score (sum = 1). */
    weights: { formation: 0.35, preservation: 0.35, thawSafety: 0.3 },

    /**
     * Formation = cold accumulated over a fixed, long window.
     * Waterfall ice grows with the cumulative negative air temperature since the start of the season
     * ("freezing potential", Montagnat et al. 2010, J. Glaciol.), fast at first then asymptotically once the
     * ice isolates the water from the air (Gauthier et al. 2013, J. Glaciol.); ice thickness grows like the
     * square root of freezing degree days (Stefan's law). Hence: a net freezing potential over `windowDays`
     * (warm days subtract their positive degrees) scored on its square root.
     */
    formation: {
        /** Length of the freezing-potential window (days). */
        windowDays: 30,
        /** Net freezing potential (°C·day) that earns the full points. Heuristic calibration (≈ 30 days at −5 °C). */
        fullFreezingPotential: 150,
        /** Consecutive freezing days that earn the full points. */
        consecutiveDaysForFull: 5,
        /** Points: FDD / consecutive days / radiative cooling (sum = 100). */
        parts: { fdd: 60, consecutive: 30, radiative: 10 },
        /** A night hour is "radiative" when the sky is clear, the air calm and cold:
         *  the ice surface then cools below the air temperature. */
        radiative: { cloudMax: 30, windMax: 15, tempMax: 3, nightFrom: 20, nightTo: 7 },
    },

    /**
     * Melt, with the degree-day (temperature-index) model used in glaciology (Hock 2003, J. Hydrol. 282): melt is
     * proportional to the positive degree-days (PDD, Σ max(0, T) / 24 per hour). +0.2 °C for a few hours barely
     * matters, +8 °C all afternoon does. Scores decay exponentially with the PDD; `scalePdd` (°C·day) is a
     * heuristic scale: 1 °C·day → 61, 2 → 37, 4 → 14.
     */
    preservation: { horizonDays: 3, scalePdd: 2 },

    /** Thaw risk = melt over the last days and today (damage already done or under way). */
    thaw: {
        lookBehindDays: 2,
        scalePdd: 2,
        /** Minimum thaw risk imposed by some ice types. */
        floors: { 'no-ice': 95, 'rain-wash': 85, 'prolonged-thaw': 80, 'freeze-thaw': 55 } as Record<string, number>,
    },

    /**
     * Cooling that weakens the ice (see cooling.ts), measured on 24 h running means so the day/night cycle
     * does not count. Drastic: ≥ 10 °C lost within 24 h, then cold (thermal contraction, cracks, columns may
     * collapse). Progressive: ≥ 8 °C lost over 2 to 6 days, ending in intense cold (brittle ice).
     */
    cooling: {
        /**
         * Rapid air cooling (Weiss et al. 2011: "several °C h−1 over several hours"): ≥ rapidDropC within
         * rapidHours (≥ 1.7 °C/h, faster than a usual evening cooling), ending ≤ rapidEndMax.
         */
        rapidDropC: 10,
        rapidHours: 6,
        rapidEndMax: -5,
        drop24: 10,
        drasticAfterMax: -6,
        progressiveMinDrop: 8,
        progressiveMinHours: 48,
        progressiveLookbackDays: 6,
        progressiveEndMax: -8,
    },

    /** Thresholds that decide the ice type (see detectPattern). */
    patterns: {
        /** Daily mean at or below which cold is "intense" (brittle). */
        brittleMean: -10,
        /** "No ice": ≥ 80 % of days with a mean at least this warm and no night frost. */
        noIceMean: 5,
        /** "Sorbet": stable around 0 °C. */
        sorbet: { maxAbsMean: 2, maxTemp: 3, minTemp: -4 },
        /** Refreezing: freezing days needed after the last thaw, and their maximum mean. */
        refreezing: { minDays: 2, maxMean: -2 },
        /** Warming ahead: forecast days warmer than this (°C), and how many. */
        warmingAhead: { maxAbove: 3, days: 2 },
    },

    /** Effect of the ice type on the overall score. */
    adjustments: {
        shockPenalty: 25,
        /** Cap kept for as long as a drastic cooling is in the window: the ice stays fragile. */
        shockCap: 40,
        brittlePenalty: 10,
        progressivePenalty: 8,
        /** Stable around 0 °C: ductile ice, favourable (Weiss et al. 2011; Petzl/LGGE study) but close to thawing. */
        sorbetCap: 75,
        noIceCap: 5,
    },

    /** Dry cold spell → little water, the ice may be dried out. */
    dry: { snowCm: 1, rainMm: 0.5 },

    /**
     * Weather for the climbers on the chosen day (daylight hours): 100 minus penalties.
     * Wind chill: Environment Canada index; frostbite of exposed skin within 10-30 min from −28, within
     * 5-10 min from −40. Wind: Beaufort 6 (≥ 39 km/h, strong breeze) and 8 (≥ 62 km/h, gale).
     */
    today: {
        rainMinMm: 0.2,
        rainPerMm: 15,
        rainMax: 50,
        /** Snowfall over the day (cm) → points lost. */
        snowSteps: [
            [1, 10],
            [5, 20],
            [15, 30],
        ] as [number, number][],
        /** Gusts count for this share (a gust of 60 ≈ a wind of 45). */
        gustFactor: 0.75,
        windSteps: [
            [25, 5],
            [39, 15],
            [62, 35],
        ] as [number, number][],
        /** −wind chill (°C) → points lost: biting cold, frostbite in 10-30 min, frostbite in 5-10 min. */
        chillSteps: [
            [20, 5],
            [28, 20],
            [40, 40],
        ] as [number, number][],
        /** Above 0 °C the ice drips and the climbers get wet. */
        meltPerDegree: 5,
        meltMax: 25,
        overcastMin: 90,
        overcastPts: 5,
    },

    /** Weather-based avalanche indicator (NOT the official bulletin). */
    avalanche: {
        snow24: [5, 15, 30], // cm over −24 h…+24 h → +1 / +2 / +3 points
        snow72: 60, // cm over −72 h…+24 h → +1
        windKmh: 40, // with ≥ snow24[0] of snow → +1 (wind slabs)
        rainOnSnowMm: 1, // → +2
        rainOnSnowMinSnowCm: 5,
        warmSpikeSnowCm: 20, // max above 0 °C over that much snow → +1
        levels: [1, 3, 5], // points needed for level 2 / 3 / 4
    },

    /** "Should you go ice climbing?" decision aid (D. DeBruin), thresholds converted to °C. */
    decision: {
        rainMm: 0.5, // rain over −12 h…+24 h = "rain at the climbing site"
        overnightAbove: 0, // daily min above this = warm night
        // DeBruin uses 33 °F (0.56 °C). Ice stable around 0 °C with maxima ≤ +3 °C is ductile and favourable
        // ("sorbet", Petzl / LGGE study, Weiss et al. 2011), so a warm day here is one with a maximum above +3 °C.
        warmDayMax: 3,
        warmDays: 3,
        dropC: 11.1, // 20 °F drop of the daily mean over 3 days
        veryColdMax: -17.8, // 0 °F
        brittleMax: -10, // DeBruin: 10 °F (−12.2 °C); Weiss et al. 2011: brittleness below −10 °C
        snowDepthCm: 20,
        snow24hCm: 20, // snowfall over −24 h…+24 h
        snowWindCm: 10, // smaller snowfall that matters with wind ≥ windKmh
        windKmh: 30,
        bailCap: 20,
        warningCap: 45,
        considerPenalty: 5,
        considerPenaltyMax: 15,
    },

    /**
     * Correction to the icefall itself (see site/site.ts).
     * Altitude: standard atmosphere lapse rate (ICAO, 6.5 °C/km). Real winter profiles often have inversions,
     * so the correction is an estimate. Sun: direct sun warms the ice surface above the air temperature; the
     * gains below (°C under a clear sky, scaled by 1 − cloud cover) are heuristic.
     */
    site: {
        lapseRatePerM: 0.0065,
        /** Snow / water ratio used when the correction flips rain ↔ snow (Open-Meteo: 0.7 cm per mm). */
        snowCmPerMm: 0.7,
        /** Rain becomes snow at or below this corrected temperature, snow becomes rain at or above `snowToRainC`. */
        rainToSnowC: 0,
        snowToRainC: 2,
        sunGainC: { N: 0, E: 2, S: 3, W: 2 },
        /** Daylight hours when `is_day` is missing. */
        dayFrom: 8,
        dayTo: 16,
    },

    /** Best climbing window of the day (hourly, on corrected temperatures). */
    /**
     * Best climbing window, hour by hour (on corrected temperatures).
     * Weiss et al. 2011 (J. Glaciol. 57(203), "Waterfall ice: mechanical stability of vertical structures"):
     * ice around 0 °C is ductile and soft (favourable when stable), below −10 °C tensile stresses make it
     * brittle, and a dramatic cooling of several °C per hour over several hours can trigger a collapse.
     * Gauthier et al. 2013: direct sun melts the ice surface. Wind, rain and snowfall limits are practical.
     */
    window: {
        /** Good: brittleMin … goodMax. Fair: goodMax … fairMax (wet, soft) or colder than brittleMin. Bad: above fairMax. */
        goodMax: 0.5,
        fairMax: 3,
        brittleMin: -10,
        rainMm: 0.2,
        /** Cooling at least this fast (°C/h, averaged over 3 h) is an hour to avoid. */
        coolingRateCH: 2,
        /** Snowfall (cm/h) that makes an hour marginal. */
        snowCmH: 1,
        /** Wind or gusts (km/h): marginal from windFair, to avoid from windBad (same as today's score). */
        windFair: 30,
        windBad: 50,
        /** Direct sun (clear sky) on ice warmer than sunTempMin makes an hour marginal, when the aspect is unknown. */
        sunCloudMax: 30,
        sunTempMin: -3,
        /** Minimum length (h) of a window worth suggesting. */
        minHours: 2,
    },

    /** Agreement between weather models: spread of the overall score (pts) → reliability. */
    compare: {
        models: ['ecmwf_ifs', 'gfs_seamless', 'icon_seamless'],
        maxModels: 3,
        highSpread: 10,
        mediumSpread: 25,
    },
};

export type ScoringConfig = typeof scoringConfig;

/**
 * Days to request so that the fixed analysis windows are always covered, whatever range the user displays.
 */
export function requestWindow(
    displayPastDays: number,
    displayForecastDays: number,
    cfg: ScoringConfig = scoringConfig,
) {
    return {
        pastDays: Math.max(displayPastDays, cfg.analysis.historyDays),
        // +1: the same analysis must also be possible from tomorrow (today / tomorrow switch)
        forecastDays: Math.max(displayForecastDays, cfg.analysis.forecastDays) + 1,
        seasonDays: cfg.formation.windowDays,
    };
}

# windy-plugin-ice-conditions

A [Windy](https://www.windy.com) plugin that estimates **meteorological ice-climbing conditions** for any point on the map, in French and English.

> ⚠️ This is a weather index. It says nothing about the real ice: thickness, cohesion, bonding or climbing safety. It replaces neither the avalanche bulletin nor judgement on site.

## Features

| Card | Content |
|---|---|
| Phone layout | Sheet fixed to the bottom of the screen, outside of Windy's container (`ui/float-sheet.ts`): tap the map, the header shows the place, ice score, weather score, hour strip and ice type. Two sizes: small (header only, map usable) and full screen (all cards). Expand / Shrink buttons; a “Score map” button turns the map layer on while the sheet is small; in full screen, “Pick on the map” shrinks the sheet, and the tap on the map opens it again |
| Settings | Place search, coordinates or GPS, clicked location, icefall altitude and aspect, weather model (auto = finest model covering the spot), map layer toggle |
| Favourite icefalls | Saved icefalls with their overall and today scores, synced with the Windy account |
| Ice potential | Score 0–100 with formation, preservation and thaw-risk sub-scores. Each ⓘ shows the formula with the location's own numbers |
| Model comparison | Ice potential and day weather with 2 other models; the spread of each gives its reliability |
| Today / tomorrow | Switch at the top: score, day conditions, best window and ice type for today or tomorrow |
| Today's conditions | Weather for the climbers on the chosen day (rain, falling snow, wind, wind chill, dripping ice, overcast), each with a green or red dot and its points, and the best climbing window (green / orange / red hours; tap an hour for its weather and every reason behind its colour) |
| Day by day | One row per day shown: min / max, rain, snow, max wind with gusts and direction, model snow depth |
| Likely ice type | 14 types (sorbet, detached, rain-washed, freeze/thaw, fragile after a drastic cooling, brittle, recovering, snow-covered, no ice, …) with their typical temperature curve |
| Temperature chart | Displayed range (past / forecast days), hourly history and forecast, 0 °C line, FDD indicators |
| Avalanche indicator | 1–4 from model snow, wind and rain-on-snow, with a link to the official bulletin |
| Advice | What to do for this ice type, points of attention, on-site checks |
| Ice colour | Glossary: blue, white, clear, dirty ice |
| Ready-made favourites | Cogne icefalls WI2–WI4 (iceclimbingcogne.com maps + camptocamp), one favourite per sector with its base altitude, aspect and list of falls; added once (`storage/presets.ts`). Favourites are ranked by ice score then weather; the top 5 are shown, the rest behind “Show the N others” |
| Map layer | Smooth heat-map of the score over the visible map, computed on demand (“Analyse this area”), never by itself when the map moves. At most 64 points per analysis (about 200 weighted Open-Meteo calls, under the free 600/min limit); the step follows the zoom (≈ 20 km for a region, 1–4 km for a valley). Switching day or settings redraws from cached points at no cost |

## Development

```bash
npm install
npm start              # dev server on https://localhost:9999 (rebuilds on save)
npm test               # unit tests (vitest)
npm run check          # TypeScript + svelte-check
npm run format         # prettier
npm run build          # dist/plugin.min.js
```

To try it in Windy:

1. Run `npm start`.
2. Open `https://localhost:9999/plugin.min.js` once and accept the self-signed certificate.
3. Open <https://www.windy.com/developer-mode> in the same browser and load the plugin.
4. Click the map, or right-click and choose the plugin.

## Architecture

```
src/
  plugin.svelte            Windy integration (click, marker, URL, map layer) and state
  pluginConfig.ts          plugin metadata (name, version, private flag…)
  weather/                 Open-Meteo client: retries, cache, auto model, batch requests
  site/                    correction to the icefall: altitude (lapse rate), sun on its aspect
  scoring/                 pure functions, no DOM:
    scoring-config.ts        every threshold and weight, documented
    ice-scoring.ts           sub-scores, ice type, overall score
    today.ts  best-window.ts  compare.ts
    decision.ts  avalanche.ts  days.ts  report.ts
  storage/                 favourites: localStorage and Windy plugin storage
  map/                     grid, smoothed raster, Leaflet overlay
  ui/                      Svelte cards + pure helpers (chart, explanations)
  i18n/                    fr.ts / en.ts (typed dictionaries)
  utils/                   series helpers, daily stats, cache
tests/                     unit tests
```

Scores are always computed on fixed analysis windows: 30 days of daily means for formation, 7 days of hourly history and 3 days of forecast for everything else. The past and forecast days chosen by the user only change what is displayed.

## Scoring methodology

**Formation (0–100).** Waterfall ice grows with the cumulative negative air temperature since the start of the season, the "freezing potential" ([Montagnat et al. 2010, J. Glaciol.](https://www.cambridge.org/core/journals/journal-of-glaciology/article/waterfall-ice-formation-structure-and-evolution/40B6A986541E1A24626192F68A5EED2F)). Growth is fast at first, then asymptotic once the ice isolates the water from the air ([Gauthier et al. 2013, J. Glaciol.](https://www.cambridge.org/core/journals/journal-of-glaciology/article/ice-cascade-growth-and-decay-a-thermodynamic-approach/271F447D2A799666FAE9A272ECC3D58F)). Ice thickness grows like √(freezing degree days), which is [Stefan's law](https://en.wikipedia.org/wiki/Stefan%27s_equation). The score is made of:
- **60 pts:** √(net freezing potential over 30 days ÷ 150 °C·day). The potential is a running balance: freezing days add their degrees, warm days remove theirs.
- **30 pts:** consecutive freezing days, full at 5.
- **10 pts:** clear, calm, cold nights. Radiative cooling makes the ice surface colder than the air (Lacrux, P. von Känel).

**Preservation.** Temperature-index melt model ([Hock 2003, J. Hydrol. 282](https://doi.org/10.1016/S0022-1694(03)00257-9)): melt is proportional to positive degree-days (PDD). Score = 100 · exp(−PDD over today and the next 3 days ÷ 2 °C·day). A day peaking at +1 °C barely counts; a long thaw drives the score to 0.

**Thaw risk.** 100 · (1 − exp(−PDD over the last 2 days and tomorrow ÷ 2 °C·day)). Some ice types impose a minimum.

**Overall score.** 0.35 formation + 0.35 preservation + 0.30 (100 − thaw), then adjusted:
- **Ice type:** drastic cooling caps at 40, intense cold −10, progressive cooling −8, sorbet capped at 75, no ice capped at 5.
- **Decision aid:** the "Should you go ice climbing?" flowchart (D. DeBruin, 2023). A bail case caps at 20, a conditional case at 45, and each "consider" point removes 5. Warm days mean peaks above +3 °C (a sorbet day around +1 °C is tolerated), and brittle means a maximum below −10 °C (Weiss et al. 2011). The confidence is shown only when it is below 90 %.

**Icefall correction.** The data point's temperature is moved to the icefall's altitude with the standard lapse rate (−0.65 °C per 100 m); rain and snow are re-split when that crosses 0 °C. On E, S and W faces, sunny daylight hours (east: morning, west: afternoon, south: midday) get +2 to +3 °C × (1 − cloud cover) to mimic the sun warming the ice. With a known aspect, today's generic sun penalty is dropped.

**Day conditions.** Weather for the climbers over daylight hours: 100 minus penalties for rain, falling snow, wind (Beaufort 6 / 8), wind chill (Environment Canada index; frostbite within 10–30 min from −28 °C), temperatures above 0 °C (dripping ice) and an overcast sky. The state of the ice is left to the overall score and the ice type.

**Hour by hour (best window).** On a computer, shown right under the place (no scrolling); on a phone, in the sheet's header. Tapping an hour shows its corrected temperature, rain, snow, wind, cloud cover and temperature trend, and lists every reason for its rating, worst first. After sunset the plugin opens on tomorrow. Hour by hour, on the chosen day (today or tomorrow), on site-corrected temperatures. Ice stable around 0 °C is ductile and favourable, and it becomes brittle below −10 °C ([Weiss et al. 2011, J. Glaciol. 57(203)](https://www.cambridge.org/core/product/BA97B8E2B265C97A5EE9531506CE4F58/core-reader)); direct sun melts the surface ([Gauthier et al. 2013](https://www.cambridge.org/core/journals/journal-of-glaciology/article/ice-cascade-growth-and-decay-a-thermodynamic-approach/271F447D2A799666FAE9A272ECC3D58F)). Ideal: −10 to +0.5 °C, no rain. Marginal: up to +3 °C, below −10 °C, wind ≥ 30 km/h, snow ≥ 1 cm/h, full sun on ice above −3 °C. Avoid: rain, above +3 °C, wind ≥ 50 km/h, cooling ≥ 2 °C/h. The longest run of ideal hours (≥ 2 h) is suggested, else of marginal hours. Wind, snow and sun limits are practical, not from a study.

**Cooling.** Weiss et al. 2011 link icefall collapses to low temperatures (< −10 °C) and to dramatic air cooling of "several °C per hour over several hours" (e.g. +6 → −9 °C in one night). Drastic: ≥ 10 °C within 6 h, or a 10 °C fall of the 24 h mean within a day, with no thaw afterwards. Progressive: ≥ 8 °C over 2–6 days into ≤ −8 °C.

**Model comparison.** The location is scored again with ECMWF IFS, NOAA GFS or DWD ICON. The ice score and the day weather score each get their own reliability: spread ≤ 10 pts reliable, ≤ 25 fair, above uncertain.

All thresholds are in `src/scoring/scoring-config.ts`.

### Limitations

- Data is modelled (Open-Meteo), at about 1–13 km resolution with a 90 m terrain correction. It is not station data, and the microclimate of a gully is unknown.
- The lapse rate is an average: winter inversions can make valleys colder than slopes. The sun gains are estimates.
- The 150 °C·day calibration and most thresholds are heuristics, not validated against field observations.
- Snow depth is missing for some models (shown as n/a). The avalanche indicator is not the official bulletin.

## Publishing (private)

`private: true` in `src/pluginConfig.ts` keeps the plugin out of the public gallery: it is published, but only people with its installation URL can load it.

1. Create an API key at <https://api.windy.com/keys>.
2. In the GitHub repository, add the key as the secret `WINDY_API_KEY` (Settings → Secrets and variables → Actions).
3. Run the **publish-plugin** action (Actions tab). It checks, tests, builds and uploads the plugin, then prints the installation URL in its log.
4. On windy.com, open the plugin menu, choose to install a plugin from a URL, and paste it.
5. For updates, raise `version` in both `package.json` and `pluginConfig.ts` and run the action again.

Without GitHub: put `export WINDY_API_KEY=...` in `.secret-api-key.sh` (git-ignored) and run `npm run publish:windy`. It raises the patch version (1.0.1 → 1.0.2) in `package.json` and `pluginConfig.ts`, runs the same checks, uploads, commits the version and prints the new install URL. `DRY_RUN=1 npm run publish:windy` does everything but the upload.

To make it public later: set `private: false`, replace `src/screenshot.jpg`, publish, and announce it on the [Windy community forum](https://community.windy.com/topic/31066/list-of-finished-windy-plugins-v42). See <https://docs.windy-plugins.com/getting-started/publishing-plugin.html>.

The free [Open-Meteo](https://open-meteo.com) API is for non-commercial use, with daily and per-minute limits, and requires attribution (CC BY 4.0).

No API key is needed: each user's browser calls Open-Meteo directly, so the free limits (600/min, 5 000/h, 10 000/day) count per internet connection, and each user has their own. Users with a paid Open-Meteo plan can paste their key in the “Open-Meteo API key” card at the bottom of the panel. The key is kept in that device's localStorage only (never in the synced favourites), and forecast requests then go to `customer-api.open-meteo.com` with `&apikey=`. A refused key (HTTP 400/401/403) is reported as such. Place search (geocoding) always uses the free API.

## License

MIT. Weather data © Open-Meteo (CC BY 4.0).

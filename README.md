# 🧊 Ice climbing conditions: a Windy plugin

**English** · [Français](README.fr.md)

A plugin for [Windy](https://www.windy.com) that estimates **ice-climbing conditions from the weather** at any point on the map: is there ice, is it holding, and which hours are best today or tomorrow. Free, in French and English, on computer and phone.

> ⚠️ **This is a weather index, not an ice report.** It cannot see the real ice: its thickness, cohesion, bonding or safety. It replaces neither the avalanche bulletin nor your judgement on site.

<!-- latest:start -->
**Latest published version: 1.0.24** (2026-12-13)

Install URL, to paste in Windy (see [Install](#install)):

```
https://windy-plugins.com/17214180/windy-plugin-ice-conditions/1.0.24/plugin.min.js
```

What changed: [CHANGELOG.md](CHANGELOG.md).
<!-- latest:end -->

| Computer | Phone |
|---|---|
| <img src="docs/screenshots/windy-desktop.png" alt="The plugin in Windy on a computer: today / tomorrow scores, place and site settings, score map, and the verdict" width="560"> | <img src="docs/screenshots/phone-small-en.png" alt="The plugin on a phone: small summary at the bottom of the map" width="220"> |

<sub>Computer: in Windy (v1.0.23). Phone and close-ups below: the project's test page, over an OpenStreetMap background; in Windy the plugin looks the same, over Windy's own map.</sub>

## Contents

- [Install](#install)
- [How to use](#how-to-use)
- [Reading the scores](#reading-the-scores)
- [Share it, cost and limits](#share-it-cost-and-limits)
- [For developers](#for-developers)
- [Publishing a new version](#publishing-a-new-version)
- [How the scores are computed](#how-the-scores-are-computed)
- [Limitations](#limitations)
- [Credits and licence](#credits-and-licence)

## Install

The plugin has been submitted to Windy's public plugin gallery and is waiting for approval. Once it is approved, find it in the menu ☰ → **Plugins**. Until then, install it from its address:

1. Copy the **install URL** above. It always points to one exact version.
2. On [windy.com](https://www.windy.com) (computer) or in Windy on your phone, open the menu ☰ → **Plugins**, and choose to install a plugin **from a URL**. Sign in to Windy if asked.
3. Paste the address and confirm. The 🧊 **Ice climbing conditions** plugin appears in your plugins.

**Which version do I have?** It is written next to the title on a computer (`Ice climbing conditions v1.0.22`), and at the bottom right of the small view on a phone.

**Updating:** Windy keeps the version you installed and does not update it by itself. To update, remove the plugin, then install the new address from the top of this page. Do it on each device (computer and phone).

## How to use

A tour of the panel in Windy (French interface): score map, verdict, hour by hour, favourites, each tab, then tomorrow:

<img src="docs/screenshots/windy-demo.gif" alt="The plugin panel in Windy: score map, verdict, hour by hour, favourites, then each detail tab (Overview, Ice, Weather, Snow, Models) and the switch to tomorrow" width="820">

### 1. Choose a place

Open the plugin, then **click the map** where the icefall is. You can also type a place or coordinates (`45.98, 6.93`), use your GPS (◎), or open a favourite.

Then open **Site settings** (its summary line shows the current values) and set the **icefall altitude** and its **aspect** (N, E, S, W). Weather models give the weather of a grid cell, often lower than the icefall. The plugin corrects the temperature to the altitude you give, and adds the sun's warming on that face.

### 2. Read the summary

<img src="docs/screenshots/hours-en.png" alt="Hour by hour strip with the detail of a tapped hour" width="420" align="right">

- **Verdict**, at the top: the ice score ring, its level, the likely ice type, the suggested window and the weather score. Reasons to give up or to be careful (rain on the ice, a night above 0 °C…) are listed right under it.
- **Ice** (0–100): is there ice, and is it holding? It combines formation, preservation and thaw risk over the last weeks and the next days.
- **Weather** (0–100): is the day itself pleasant and safe to climb (rain, snow, wind, cold, dripping)?
- **🕘 Hour by hour:** one coloured square per daylight hour. Green is ideal, orange is marginal, red is to avoid. The suggested window is written above, for example `Window 14:00 – 17:00`.
- **Tap an hour** to see why it has that colour: its temperature, rain, snow, wind, clouds, temperature trend, and every reason, worst first.
- **Today / Tomorrow:** each button shows that day's ice score; it switches every score to the other day. In the evening the plugin opens on tomorrow by itself.

<br clear="right">

### 3. The detailed cards

The verdict card stays at the top. Below the favourites, the other cards are grouped in **tabs** (Overview, Ice, Weather, Snow, Models), so the panel stays short. Each card has an ⓘ button that explains it with the place's own numbers:

| Where | Card | What it tells you |
|---|---|---|
| Top | Meteorological ice potential | The verdict: ice score, its three parts (formation, preservation, thaw risk), ice type, window, warnings |
| Overview | Today's conditions | Each weather factor of the day, with its points |
| Overview | Advice | What to do with this ice type, what to watch and check on site |
| Ice | Likely ice type | 14 types (sorbet, rain-washed, brittle, freeze/thaw…), with their usual temperature curve |
| Ice | Terminology: ice colour | What blue, white, clear or dirty ice usually means |
| Weather | 2 m temperature | Hourly history and forecast, with the 0 °C line |
| Weather | Day by day | Min / max, rain, snow and wind per day, past and coming |
| Snow | Avalanche risk (weather indicator) | A 1–4 weather indicator, with a link to the official bulletin |
| Models | Model comparison | The same scores with other weather models. Close scores mean a reliable forecast; a big gap means uncertain, often around 0 °C |

<img src="docs/screenshots/windy-tabs.png" alt="The Weather tab: 2 m temperature chart" width="300">

### 4. Favourite icefalls

Tap **☆ Add** to save the current place with its altitude and aspect. Favourites are synced with your Windy account, **ranked from best to worst** for the chosen day, and the 5 best are shown first (“Show the N others” for the rest).

The plugin comes with the **Cogne** icefalls (Italy) graded WI2 to WI4, grouped by sector, with the list of falls of each sector.

### 5. Score map

Tick **Map layer: ice score** (on a phone: **🗺️ Score map**), then **Analyse this area**. The plugin colours the visible map by ice score, with finer detail when you zoom in. It never reloads by itself when you move the map: press **Analyse this area** again. This keeps the number of weather requests low.

<img src="docs/screenshots/map-layer-en.png" alt="Score map over a region" width="560">

### 6. On a phone

| Small | Tap an hour | Full screen |
|---|---|---|
| <img src="docs/screenshots/phone-small-en.png" width="200" alt="Small view"> | <img src="docs/screenshots/phone-hour-en.png" width="200" alt="Hour detail"> | <img src="docs/screenshots/phone-full-en.png" width="200" alt="Full screen"> |

- **Small** (at the bottom, the map stays usable): place, Today / Tomorrow with their scores, the verdict line (score, level, window, weather), hour by hour. Tap the map to change place.
- **⌃ Expand** shows every card; **⌄ Shrink** goes back to small.
- **📍 Pick on the map** (in full screen): the sheet shrinks, you tap the map, and it opens again on that place.
- **🗺️ Score map**: the map layer, while the sheet is small.
- **✕** closes the plugin.

## Reading the scores

| Score | Colour | Meaning |
|---|---|---|
| 75–100 | 🟩 green | Favourable |
| 50–74 | 🟨 yellow | Fairly favourable |
| 25–49 | 🟧 orange | Unfavourable |
| 0–24 | 🟥 red | Very unfavourable |

Hours: 🟩 **ideal** from −10 to +0.5 °C without rain · 🟧 **marginal** (up to +3 °C, below −10 °C, wind from 30 km/h, snowfall, full sun on ice close to 0 °C) · 🟥 **avoid** (rain, above +3 °C, wind from 50 km/h, cooling of 2 °C per hour or more).

## Share it, cost and limits

- **To share the plugin**, send the install URL from the top of this page. That's all.
- **Free, no key needed.** The weather comes from [Open-Meteo](https://open-meteo.com), free for non-commercial use. Each phone or computer calls Open-Meteo directly, so its limits (600 requests per minute, 10 000 per day) count per internet connection: each user has their own.
- **If you hit the limit** (“request limit reached”), the plugin waits and tries again by itself. Results already loaded stay in a 30-minute cache on the device.
- **Optional API key:** with a paid Open-Meteo plan, paste your key in the **🔑 Open-Meteo API key** card at the bottom of the panel. It is kept on that device only and sent only to Open-Meteo.

## For developers

### Requirements

- Node.js 18 or newer, and npm.
- A Windy account, to try the plugin in Windy's developer mode.

### Quick start

```bash
git clone https://github.com/Julien-Gustin/windy-plugin-ice-conditions.git
cd windy-plugin-ice-conditions
npm install
npm start          # dev server on https://localhost:9999, rebuilds on every save
```

To try it in Windy:

1. While `npm start` runs, open <https://localhost:9999/plugin.min.js> once and accept the self-signed certificate.
2. Open <https://www.windy.com/developer-mode> in the same browser and load the plugin from that address.
3. Click the map.

### Commands

| Command | What it does |
|---|---|
| `npm start` | Dev server with rebuild on save |
| `npm test` | Unit tests (vitest) |
| `npm run check` | TypeScript and svelte-check, must show 0 errors |
| `npm run format` | Formats the code (prettier) |
| `npm run build` | Builds `dist/plugin.min.js` |
| `npm run publish:windy` | Publishes a new version (see [below](#publishing-a-new-version)) |

### How the code is organised

The plugin is written in **Svelte 4 + TypeScript**, built with rollup from the [official Windy plugin template](https://docs.windy-plugins.com). The weather maths is kept apart from the screen: `scoring/` holds pure functions with no DOM, so they are easy to test.

```mermaid
flowchart LR
    A[Click on the map<br>search, GPS, favourite] --> B[weather/<br>Open-Meteo client<br>cache, retries, model choice]
    B --> C[site/<br>correction to the icefall<br>altitude, sun on its face]
    C --> D[scoring/<br>pure functions<br>scores, ice type, best hours]
    D --> E[ui/components/<br>Svelte cards]
    D --> F[map/<br>score map layer]
```

```
src/
  plugin.svelte          Entry point: Windy integration (map clicks, marker, URL, layer) and the app state
  pluginConfig.ts        Plugin name, version, icon, private flag
  weather/               Open-Meteo client (cache, retries, batches, optional API key) and place search
  site/                  Temperature correction to the icefall: altitude (lapse rate) and sun on its aspect
  scoring/               Pure functions, no DOM:
    scoring-config.ts      every threshold and weight, documented (start here to tune the model)
    ice-scoring.ts         formation, preservation, thaw risk, ice type, overall score
    best-window.ts         hour-by-hour rating and the suggested window
    today.ts compare.ts decision.ts avalanche.ts days.ts cooling.ts report.ts
  storage/               Favourites (localStorage + Windy account), ready-made Cogne favourites, API key
  map/                   Grid, smoothed raster and Leaflet overlay of the score map
  ui/                    Svelte cards (components/) and small pure helpers
  i18n/                  fr.ts and en.ts, typed by types.ts: a missing text is a compile error
  utils/                 Time series, temperatures, caches
tests/                   Unit tests (scoring, cache, client, favourites…)
scripts/                 publish.sh, release-notes.mjs
```

### Things worth knowing

- **Scores use fixed analysis windows** (30 days of daily means for formation, 7 days of history and 3 days of forecast for the rest). The days chosen for the chart only change what is displayed.
- **Tuning the model:** every threshold is in `src/scoring/scoring-config.ts`, with its source or reasoning. Change it there, then run `npm test`.
- **Texts:** add or change a text in `src/i18n/types.ts`, then in `fr.ts` and `en.ts`. `npm run check` tells you what is missing.
- **Phone layout:** Windy's phone container is small and clips its content. The action in `src/ui/float-sheet.ts` moves the plugin into `<body>` as a sheet fixed to the bottom of the screen, and puts everything back on close.
- **CSS class names:** Windy's own stylesheet is global and styles common names. For example `.window` is hidden and `.card` gets a text colour. Classes that clash are prefixed `icx-` (for example `icx-card`, `icx-hours`). Prefer specific names for new ones.
- **LESS does maths:** `grid-column: 1 / -1` is compiled to `-1`. Write `span 2` (or escape it with `~'1 / -1'`).
- **Request budget:** Open-Meteo limits requests per minute and per day. Forecasts are cached on the device for 30 minutes, the map layer is computed only on demand (at most 64 points, sent in batches), and a rate-limit error retries by itself after a minute.

## Publishing a new version

Each upload to Windy is a new version with its own install URL. The version must increase every time.

**From your computer:**

1. Create a Windy API key at <https://api.windy.com/keys>.
2. Put it in a `.secret-api-key.sh` file at the root of the project, which git ignores:
   ```bash
   export WINDY_API_KEY=your-key
   ```
3. Run:
   ```bash
   npm run publish:windy          # or DRY_RUN=1 npm run publish:windy to try without uploading
   ```

The script:
- raises the version (1.0.22 → 1.0.23) in `package.json` and `pluginConfig.ts`;
- runs the checks, the tests and the build, then uploads;
- updates the “latest published version” block at the top of both READMEs and `CHANGELOG.md`;
- commits all of this, tags it `v1.0.23`, and prints the install URL.

Then push: `git push --follow-tags`.

**From GitHub:** add the key as the repository secret `WINDY_API_KEY` (Settings → Secrets and variables → Actions), raise the version in `package.json` and `src/pluginConfig.ts`, and run the **publish-plugin** action from the Actions tab.

**Public gallery:** the plugin is public (`private: false` in `src/pluginConfig.ts`) and was submitted in Windy's forum thread [List of finished Windy plugins](https://community.windy.com/topic/31066/list-of-finished-windy-plugins-v42), as [Windy's publishing guide](https://docs.windy-plugins.com/getting-started/publishing-plugin.html) asks. For an update, publish as usual, then post the new install URL in that thread. Until approval, the install URL at the top of this page stays the way to get it.

## How the scores are computed

**Formation (0–100).** Waterfall ice grows with the cumulative negative air temperature since the start of the season, the “freezing potential” ([Montagnat et al. 2010, J. Glaciol.](https://www.cambridge.org/core/journals/journal-of-glaciology/article/waterfall-ice-formation-structure-and-evolution/40B6A986541E1A24626192F68A5EED2F)). Growth is fast at first, then slows once the ice isolates the water from the air ([Gauthier et al. 2013, J. Glaciol.](https://www.cambridge.org/core/journals/journal-of-glaciology/article/ice-cascade-growth-and-decay-a-thermodynamic-approach/271F447D2A799666FAE9A272ECC3D58F)). Thickness grows like √(freezing degree-days), as in [Stefan's law](https://en.wikipedia.org/wiki/Stefan%27s_equation). The score is made of:
- **60 points:** √(net freezing potential over 30 days ÷ 150 °C·day). Freezing days add their degrees, warm days remove theirs.
- **30 points:** consecutive freezing days, full at 5.
- **10 points:** clear, calm, cold nights. Radiative cooling makes the ice colder than the air (Lacrux, P. von Känel).

**Preservation.** Temperature-index melt model ([Hock 2003, J. Hydrol. 282](https://doi.org/10.1016/S0022-1694(03)00257-9)): melt is proportional to positive degree-days (PDD). Score = 100 · exp(−PDD over today and the next 3 days ÷ 2 °C·day). A day peaking at +1 °C barely counts; a long thaw drives the score to 0.

**Thaw risk.** 100 · (1 − exp(−PDD over the last 2 days and tomorrow ÷ 2 °C·day)). Some ice types impose a minimum.

**Overall ice score.** 0.35 × formation + 0.35 × preservation + 0.30 × (100 − thaw risk), then adjusted:
- **Ice type:** drastic cooling caps it at 40, intense cold removes 10, progressive cooling removes 8, sorbet is capped at 75, no ice at 5.
- **Decision aid:** the “Should you go ice climbing?” flowchart (D. DeBruin, 2023). A bail case caps it at 20, a conditional case at 45, and each point to consider removes 5. Warm days mean peaks above +3 °C (a sorbet day around +1 °C is tolerated); brittle means a maximum below −10 °C (Weiss et al. 2011). The confidence is shown only below 90 %.

**Correction to the icefall.** The temperature of the weather cell is moved to the icefall's altitude with the standard lapse rate (−0.65 °C per 100 m); rain and snow are re-split when that crosses 0 °C. On E, S and W faces, sunny daylight hours (east: morning, west: afternoon, south: midday) get +2 to +3 °C × (1 − cloud cover).

**Day weather.** Over daylight hours: 100 minus penalties for rain, falling snow, wind (Beaufort 6 and 8), wind chill (Environment Canada index; frostbite within 10–30 min from −28 °C), temperatures above 0 °C (dripping ice) and an overcast sky.

**Hour by hour.** Each daylight hour, on corrected temperatures. Ice stable around 0 °C is ductile and good to climb; it becomes brittle below −10 °C ([Weiss et al. 2011, J. Glaciol. 57(203)](https://www.cambridge.org/core/product/BA97B8E2B265C97A5EE9531506CE4F58/core-reader)); direct sun melts the surface (Gauthier et al. 2013). The limits are in [Reading the scores](#reading-the-scores). The longest run of ideal hours (2 h or more) is suggested, otherwise of marginal hours. The wind, snow and sun limits are practical, not from a study.

**Cooling.** Weiss et al. 2011 link icefall collapses to low temperatures (below −10 °C) and to dramatic cooling of “several °C per hour over several hours”. Drastic: 10 °C or more within 6 h, or a 10 °C fall of the 24 h mean within a day, with no thaw afterwards. Progressive: 8 °C or more over 2–6 days, down to −8 °C or below.

**Model comparison.** The place is scored again with ECMWF IFS, NOAA GFS or DWD ICON. The ice score and the day weather score each get their own reliability: a spread up to 10 points is reliable, up to 25 fair, above that uncertain.

## Limitations

- The data is modelled (Open-Meteo), about 1–13 km resolution with a 90 m terrain correction. It is not station data, and the microclimate of a gully is unknown.
- The lapse rate is an average: winter inversions can make valleys colder than slopes. The sun gains are estimates.
- The 150 °C·day calibration and most thresholds are heuristics, not validated against field observations.
- Snow depth is missing for some models (shown as n/a). The avalanche indicator is not the official bulletin.

## Credits and licence

- Code: MIT licence.
- Weather data: [Open-Meteo](https://open-meteo.com), CC BY 4.0.
- Cogne icefalls: [iceclimbingcogne.com](https://www.iceclimbingcogne.com) maps and [camptocamp.org](https://www.camptocamp.org/waypoints/717317).
- Screenshot backgrounds: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

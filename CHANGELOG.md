# Changelog

Every version published to Windy, newest first. Generated from the commit messages by `scripts/release-notes.mjs`; install a version with `https://windy-plugins.com/17214180/windy-plugin-ice-conditions/<version>/plugin.min.js`.

## 1.0.25 (2026-12-13)

- Docs: new Windy screenshots and GIF of the 1.0.24 design
- New: make the plugin public for Windy's plugin gallery

## 1.0.24 (2026-12-13)

- Docs: real Windy screenshot and a GIF tour of the panel in both READMEs
- New (ui): verdict first, day scores and detail tabs

## 1.0.23 (2026-12-13)

- Docs: README in English and French with screenshots, CHANGELOG, latest version block

## 1.0.22 (2026-12-13)

- New (api): optional Open-Meteo API key, kept on the device

## 1.0.21 (2026-12-13)

- Fix (ui): hour strip hidden by Windy's .window rule; grey text from its .card rule; sheet below the notch

## 1.0.20 (2026-12-13)

- New (hours): tap an hour to see why it is rated so; hour strip at the top on desktop

## 1.0.19 (2026-12-13)

- New (mobile): show the plugin version in the small phone sheet
- Fix (mobile): opaque full-screen sheet, prefixed class names

## 1.0.18 (2026-12-13)

- Maintenance

## 1.0.17 (2026-12-13)

- New (favorites): ranked best first, top 5 with show more

## 1.0.16 (2026-12-13)

- New (favorites): ready-made Cogne sectors (WI2–WI4 icefalls) with their list of falls

## 1.0.15 (2026-12-13)

- New (map): score layer analyses the visible area on demand, 64 points max, step follows the zoom

## 1.0.14 (2026-12-13)

- Fix (mobile): sheet floats outside Windy's container so it can really go full screen; score map button

## 1.0.13 (2026-12-12)

- New (mobile): small / full-screen sheet with expand, shrink and pick-on-map buttons

## 1.0.12 (2026-12-12)

- Fix: keep weather data on the device and retry by itself after the Open-Meteo rate limit

## 1.0.11 (2026-12-12)

- New (mobile): hour strip in the sheet header

## 1.0.10 (2026-12-12)

- Fix (mobile): map taps reach the plugin, sheet never covers the map, keep chosen place on reopen

## 1.0.9 (2026-12-12)

- Fix: day-by-day table always includes tomorrow

## 1.0.8 (2026-12-12)

- New: hour-by-hour strip at the top of the conditions card, evening opens on tomorrow

## 1.0.7 (2026-12-12)

- New: day-by-day table replaces the weather bulletin

## 1.0.6 (2026-12-12)

- New: model comparison for ice and day weather, hourly strip shows hour and temperature

## 1.0.5 (2026-12-12)

- New (scoring): degree-day preservation and thaw, Weiss thresholds, map layer follows day

## 1.0.4 (2026-12-12)

- New: phone bottom sheet under the map with a summary header

## 1.0.3 (2026-12-12)

- New: day conditions score the weather for the climbers

## 1.0.2 (2026-12-12)

- Fix: simple best-window strip back in the day conditions card

## 1.0.1 (2026-12-12)

- New: ice-climbing conditions plugin for Windy
- New: wind direction, display-range FDD, local publish script
- Fix: tell progressive from drastic cooling on 24 h running means
- New: today/tomorrow switch, clearer best window, mobile place search

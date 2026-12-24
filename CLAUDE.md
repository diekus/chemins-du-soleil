# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Serve the app (required — fetch() won't work on file://)
npx serve .
# or: python3 -m http.server 8000

# Run unit tests (graph + pathfinder)
node --test src/*.test.js          # or: npm test

# Validate network data integrity + locale dictionaries (key/placeholder parity across en/fr/es/it/nl)
npm run validate                          # runs both validators, exits 0/1
node scripts/validate-network.js --verbose
node scripts/validate-locales.js --verbose

# Smoke-test the pathfinding engine
node scripts/smoke-test.js         # or: npm run smoke

# Regenerate data/network.json from OSM source data (only when refreshing the network)
node scripts/generate-from-osm.js
```

No build step. No install required for the app itself (`devDependencies` only contains `sharp` for icon generation).

## Architecture

**Stack**: Vanilla JS · HTML · CSS · Web Components · PWA. No framework, no transpiler, no bundler.

**App structure** (`src/app.js` wires everything together): five tabs —
- **Home**: a `<whats-new-card>` at the top after an update (see "Release notes" below), then the route finder — a `<swipe-panel>` with two pages, **Route** (one `.route-ends` box holding two `<station-input>`s, start above destination, with a `.route-swap` button that exchanges their `selection`s) and **Meet up** (location sharing, see below) — then `<difficulty-selector>` and `<preference-selector>` (segmented controls) and Find. Home shows no results: a search opens the Routes tab. Plus the live weather card (`<weather-hero>`) for whichever resort was resolved via geolocation or manually picked. From 900px wide Home is two columns (`#view-home` grid in `layout.css`): the search form on the left, and a `.home-aside` holding the "What's new" card, `<location-gate>` and `<weather-hero>` on the right. `.home-aside` is `display: contents` below 900px, and the DOM order (cards first) is the same at every width, so focus and reading order never change. Chosen by width only, never by foldable posture.
- **Routes**: the routes found for one search, in `<route-detail>` inside `#view-routes`, always in the tab bar. Addressed as `#route?from=..&to=..&max=..&pref=..&i=..[&mlat&mlon]` (shareable); the tab bar's bare `#routes` resolves to the last search, kept in `localStorage` as `cds:last-route` (the link's query string; routes are always found again from it, never cached) and rewritten to the full link with `replaceState`. Before any search it shows an empty state pointing back to Home. Route 1 | 2 | 3 tabs (only as many as found, none for one route) fire `routechange`; `app.js` answers with `replaceState` (no history entry per tab), updates `cds:last-route`, sets `<route-detail>`'s `index` and restarts tracking. A station no longer in the network shows "route not found", not "no route". Layout: the route tabs and graph (`.detail-top`) sit at the top of `.detail-body`, beside the map on wide screens and in the scrollable panel on foldables; on phones `.detail-body` becomes `display: contents` so they move above the map (the `max-width: 899.98px and not (device-posture: folded)` rule in `components.css`).

- **Resorts**: `<resort-conditions-list>`, a live weather + avalanche overview for all 13 Portes du Soleil resorts, loaded lazily on first visit.
- **Alerts**: `<avalanche-banner>` with the full risk detail; the tab itself only appears in `<tab-bar>` when there's something to show (risk level ≥ 2).
- **Settings**: `<settings-panel>`: language picker (English/French/Spanish/Italian/Dutch), theme picker (System/Light/Dark) and an Install button (only shown where `navigator.install` exists and the app isn't already running installed). Always visible, unlike Alerts.

**Standalone pages** (linked from Settings, no tab-bar): `setup.html` (`src/setup.js`, per-platform install guide), `disclaimer.html` (`src/disclaimer.js`, the safety disclaimer: no guarantee of accuracy, user responsibility, limitation of liability, emergency number 112 — rendered from the `disclaimer.*` locale keys in all five languages, also linked from every footer), `changelog.html` (`src/changelog-page.js`, every release in `data/changelog.json`, newest first) and `reference.html` (`src/reference-page.js`, every lift and named slope grouped by resort, with a name filter). The reference page is built at load time from `data/network.json` by `reference.js:buildReference()` — never hand-maintain a lift/slope list. network.json has no resort field, so each lift/slope goes to the nearest same-country resort centroid in `data/resorts.json`, except that a self-contained sub-graph with ≥ 5 lifts (Roc d'Enfer, La Chapelle) is assigned wholesale to the resort nearest its centre and nothing else can land there. `src/reference.test.js` runs against the real network.json, so a regeneration that leaves a lift/slope off the page fails `npm test`.

**Route-finding data flow**:
1. `app.js` fetches `data/network.json` on load.
2. `graph.js:loadGraph()` converts the JSON into a `Map<nodeId, Edge[]>` adjacency list. Bidirectional edges are auto-expanded on the second pass.
3. `pathfinder.js:findRoutes()` runs **Yen's K-Shortest Simple Paths** (built on Dijkstra) against that graph. `maxDifficulty` prunes edges above the weight threshold before pathfinding. `preferDifficulty` re-ranks results after collection.
4. The search form navigates to the Routes tab's `#route?…` link; `showRoutes()` in `app.js` runs `findRoutes()` again from the link and hands the results (and `index`) to `<route-detail>`.

**Meet up (location sharing) data flow** (`src/meetup.js`, wired in `app.js`'s "Meet up" section):
1. The sharer taps "Share my location" on the Meet up page. Their position is checked with `geo.js:isInPortesDuSoleil()` (within `PDS_AREA_KM` of any network node) and, if inside, `buildMeetUrl()` writes it into a `#meet?lat=..&lon=..&t=..` link sent via `navigator.share`. Sharing is Web Share API only, with no clipboard fallback: where `navigator.share` is missing (`CAN_SHARE_LOCATION` in `app.js`), the share block is hidden and the whole Meet up page (and the Route/Meet up switcher) is hidden via `<swipe-panel>`'s `setPageHidden()` unless an incoming link has been opened — receiving needs no Web Share. If a slow GPS fix outlasts the tap's user activation (`NotAllowedError`), the link is kept and a second tap shares it. There is no server — the position exists only in that link.
2. Opening the link lands on Home with the Meet up page showing an incoming-location card (with "Shared N minutes ago"); the difficulty selects and submit button ("Find route to them") only appear on that page once a valid in-area location has been received.
3. On submit, the receiver's own position is taken (and also must be inside Portes du Soleil), then `findMeetupRoutes()` routes from one of the receiver's nearest `lift-base` nodes to one of the nodes nearest the shared spot (within 300 m), trying a few candidates of each so a self-contained sub-graph or a difficulty ceiling doesn't immediately dead-end it. Returns `already-there` (< 100 m apart) / `at-start` (shared spot is the receiver's nearest lift) without routing.
4. The search opens the Routes tab at `#route?...&mlat=..&mlon=..`; `<route-detail>`'s `meetPoint` draws the shared spot as a pin with a dashed connector from the route's last node, since that node only approximates it.

**Live conditions data flow** (independent of route-finding):
1. `data/resorts.json` lists all 13 resorts (centroid + elevation) — used both for `<location-gate>`'s nearest-resort geolocation match and as the Resorts tab's overview list.
2. `weather.js:fetchWeather()` hits Open-Meteo (no key required) for live temperature/snow/wind for any lat/lon — always live, works for every resort.
3. `conditions.js:fetchOpenPiste()` + `readAvalanche()` get live avalanche risk from the `open-piste` API, **via our own Cloudflare Worker proxy** (`workers/open-piste-proxy/`, deployed separately with `wrangler`, not by GitHub Pages). open-piste only sends CORS headers to localhost pages, so calling `open-piste.raed.workers.dev` directly works locally but fails on the live site; the proxy re-serves the record unchanged with `Access-Control-Allow-Origin` for the production origin and localhost only, and only for the slugs in `data/resorts.json` (its `SLUGS` list; `npm test` checks they match, so adding a resort means updating and redeploying the proxy). Data is CC BY 4.0 — the credit lives on `privacy.html`. Coverage is partial (see `data/resorts.json` `_meta` for which resorts it currently has records for); where there's no record, the UI says "unavailable" rather than guessing.
4. `geo.js` provides `nearestResort()`/`haversineKm()`/`VICINITY_KM`, used both by `<location-gate>` (initial resort resolution) and `app.js` (re-checking on every load whether the device is actually near a resort, to decide whether to show the live weather card at all).
5. There is **no lift open/closed status feature** — it was removed deliberately because no live or otherwise-accurate feed exists for it (see `specs/mission.md` non-goals). Don't reintroduce it without a real data source.
6. Nothing in the live-conditions UI ever shows fabricated/example data — a missing reading is always shown as "unavailable," never a placeholder number.

**Waking after a phone lock**: the page (GPS watch included) is suspended while the phone is locked, and web apps can't track in the background. `app.js` uses `wake.js:onWake()` to catch up: `route-tracking.js`'s `resume()` restarts the watch and re-emits the last position with `stale: true`, which `<route-detail>` shows greyed out with "Updating position…" until a usable fix arrives. Never re-set `<route-detail>`'s `routes` or `index` on wake, since that re-renders and resets the map. The selected resort's weather/avalanche also refresh if last requested over 15 minutes ago; the Alerts overview deliberately doesn't (see `openspec/backlog.md`).

**Snow on the weather card**: when `weather.js:isSnowingNow()` says the selected resort's reading is snow and at most an hour old, `<weather-hero>` draws a decorative `.hero-snow` layer behind its content. It is CSS-only: each flake falls once and settles in the card's bottom padding. Keep every snowfall within 5 seconds (`SNOWFALL_MS`); WCAG 2.2.2 requires a pause control for anything longer. Because the card re-renders its whole `innerHTML`, the `--elapsed` custom property carries the snowfall across renders so it doesn't start over.

**Difficulty weights** (defined in `graph.js`): silver (lifts) = 1, green = 1, blue = 2, red = 3, black = 4. `silver` difficulty is used exclusively for lift edges.

**Avalanche risk colors**: `--color-avalanche-1` through `-5` in `base.css` follow the official EAWS 5-level danger scale (green/yellow/orange/red/near-black-red — level 5 is officially red with black hatching, which a flat swatch can't reproduce). Fixed across light/dark, like the slope-difficulty tokens, and never reused for general UI. Applied via `[data-level="N"]` on `.resort-ava-dot`, `.hero-avalanche-block`/`.hero-avalanche-icon`/`.hero-avalanche-line`, and `.warning-banner`/`.warning-icon-badge`.

**Node types in `data/network.json`**: `lift-base`, `lift-top`, `junction`, `village`. Junction nodes are routing-internal (slope–slope connections clustered within 75 m) and are filtered out of the station search UI — only lift and village nodes appear to users.

**Roc d'Enfer / Saint-Jean-d'Aulps**: a member resort that is fully routable but is its own self-contained sub-graph — it has no ski-lift link to the rest of Portes du Soleil (only a shuttle bus in real life), so routes never cross between it and the main network. It still appears in the Resorts tab.

**La Chapelle-d'Abondance / Crêt-Béni**: same situation as Roc d'Enfer above — its own self-contained sub-graph (Crêt Béni, Prés, Fontaines, Combe, Bambi, Dahu, Cerf, etc.), linked to Châtel/Torgon/the rest of Portes du Soleil only by a free shuttle bus in real life, confirmed against resort trip-planning sources. Don't treat this as a missing-edge bug.

**Web Components** (`src/components/`, each self-registers via `customElements.define`):
| Component | Role |
|---|---|
| `<station-input>` | ARIA combobox for lift/village/place search. Items are `{ key, nodeId, name, country, place? }`: `key` is the option's own id, `nodeId` what routing uses (`value` returns it, `selection` the whole item), so a place and the lift it stands in for stay separate options |
| `<difficulty-selector>` / `<preference-selector>` | Max difficulty (Green/Blue/Red/Black) and preferred difficulty (Any + the four) as segmented radio groups, both built on `segmented-control.js` (arrow keys, roving tabindex, `value` + `change`). `<preference-selector>`'s `max` disables harder options and resets to Any when the maximum drops below the preference; `app.js` keeps it in sync |
| `<route-detail>` | The Routes tab: route tabs, altitude graph (`altitude-profile.js`, inline SVG, pistes in slope colours, lifts dashed), Leaflet map, live progress, compass, share. Set `index`, then `routes` (undefined = loading, null = not found, [] = no route) |
| `<tab-bar>` | Bottom nav (Home / Routes / Resorts / Alerts / Settings); never wider than the screen, scrolls sideways at very large text sizes |
| `<location-gate>` | Initial resort resolution prompt (geolocate or pick manually) |
| `<weather-hero>` | Home tab's live weather card — collapsible (single-line strip) / expandable (full detail incl. avalanche badge). Starts expanded from 900px wide and collapsed below, following the width (same query as Home's two columns in `layout.css`) until the user toggles it; that choice lasts until the next page load |
| `<avalanche-banner>` | Avalanche risk banner (used standalone in the Alerts tab) |
| `<resort-conditions-list>` | Resorts tab's per-resort weather + avalanche overview |
| `<settings-panel>` | Settings tab: language picker, theme picker, Web Install API button |
| `<whats-new-card>` | Home's "the app has been updated" card for the latest release, with a link to the Changelog and a close button (`dismiss` event; `app.js` records it and moves focus) |
| `<swipe-panel>` | Swipeable pages (`data-swipe-page` children) with an ARIA tabs switcher; transform inside `overflow-x: clip` so dropdowns can still overflow vertically |

**Shared modules** (`src/`, not components): `graph.js`, `pathfinder.js` (route engine), `weather.js`, `conditions.js`, `geo.js` (live-conditions data), `route-tracking.js` (GPS watch along the open route), `wake.js` (`onWake()`, page shown again after being hidden), `meetup.js` (location-sharing links + routing), `places.js` (après-ski places: search items + the link check shared with the validator and tests), `reference.js` (per-resort lift/slope reference built from the network), `release-notes.js` (loads `data/changelog.json`, localized release text, and `whatsNewState()`: whether the "What's new" card shows), `countries.js` (flag/country-name lookups), `format.js` (`relativeTime()`, locale-aware via `i18n.js`), `icons.js` (the custom SVG icon set — see below), `route-view.js` (route-step/badge rendering used by `<route-detail>` and the reference page), `altitude-profile.js` (`profilePoints()`/`profileSummary()`: the Routes tab's graph from node elevations, evenly spaced because the network has no piste lengths; nodes without elevation are skipped, never invented).

**Localization** (`src/i18n.js` + `locale/{en,fr,es,it,nl}.json`): flat JSON dictionaries, no framework. `t(key, params?)` looks up the active locale's string (falling back to English, never to the raw key) and interpolates `{placeholder}` tokens; `params.count` selects a `_one`/`_other` pluralized variant when present. `setLocale(code)` persists the choice to `localStorage` (`cds:locale`) and dispatches a `localechange` event on `window` — every component that renders translatable text listens for it in `connectedCallback()` and re-renders. The active locale is resolved once at module-evaluation time via a real top-level `await` in `i18n.js`, so every Web Component module (which upgrades already-parsed DOM elements the instant it calls `customElements.define()`) waits for the dictionary before its first render — this is what prevents a flash of raw translation keys or English text on a non-English first load. `navigator.language` picks the initial locale when there's no stored override. Proper nouns (lift/piste/resort/village names) are never translated. Run `node scripts/validate-locales.js` after editing any `locale/*.json` file — it checks key-set and `{placeholder}` parity across all five dictionaries. `SUPPORTED_LOCALES` in `i18n.js` is the single list to extend when adding another language.

**Icons**: `src/icons.js` exports `ICONS` (raw inline-SVG strings) and `liftIcon(liftType)`, sourced from the "Ski app icon set" design project (claude.ai/design). No emoji is used for meaningful UI glyphs (tab-bar, route steps) — emoji rendering varies too much across platforms, and it can't distinguish lift types anyway. All icons share one convention: 24×24 viewBox, stroke-only, `currentColor`, 2px stroke width, round caps/joins (so they inherit color automatically, including tab-bar's selected/unselected state — no per-icon CSS needed). Lift icons (`chairlift`/`gondola`/`surface`) additionally share a cable motif and differ only in what hangs from it. When adding a new icon, match this convention rather than introducing a new visual style.

**Chevrons**: every chevron (expand/collapse toggles, dropdowns) follows the weather card's: `ICONS.chevronDown` wrapped in the shared `.chevron` class (`css/components.css`: 1.375rem, 60% opacity; add `.chevron--up` to rotate it). Never use a text glyph (`⌄`, `▾`, `v`) or the browser's native `<select>` arrow; selects draw the same glyph via the themed `--select-chevron` token in `base.css` (stroke colour baked in, so keep its light/dark values in sync with `--color-text`). Give the chevron enough clear space (at least `--sp-3`) from adjacent text.

Wherever routes are shown (`<route-detail>`'s route panel) a one-line safety reminder linking to `disclaimer.html` follows them, from `route-view.js:safetyNoteHTML()`. It's deliberately quiet and non-blocking — keep it that way, and don't show it for loading/no-route states.

Route slope steps also carry a `data-d="{difficulty}"` attribute on the `<li class="route-step">`, tinting the row background to the piste-difficulty colour (`--color-slope-*-bg` tokens in `base.css`, themed for light/dark). Lift steps carry no `data-d` and get no tint.

**CSS architecture**: four files loaded in order — `base.css` (design tokens, reset, Nunito font), `layout.css` (page structure, responsive breakpoints), `components.css` (Web Component styles), `foldable.css` (foldable-device layout overrides — see below). Light/dark mode follows `prefers-color-scheme` by default; the Settings theme picker (`src/theme.js`, stored in `localStorage` as `cds:theme`) can force either via `[data-theme="light|dark"]` on `<html>`, applied pre-paint by an inline script in `index.html`. Any dark-only CSS rule therefore needs both `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) … }` and `:root[data-theme="dark"] …`. Elements with a scheme-dependent `media` attribute (theme-color metas, header logo `<source>`) carry `data-scheme` so `theme.js` can retarget them. The `--color-hero-*` tokens are a fixed "photo card" surface, deliberately unchanged between light/dark.

**Foldable device support**: `css/foldable.css` adapts the Routes tab (`#view-routes`) for foldables used half-open, in two postures. *Flip-style* (Galaxy Z Flip and equivalents — one horizontal fold, 2 segments stacked top/bottom): the map pins to the top segment, the route steps/share button to the bottom segment as their own scrollable panel; gated by `@media (device-posture: folded) and (vertical-viewport-segments: 2) and (horizontal-viewport-segments: 1)`. *Book-style* (Galaxy Z Fold 8 / Fold 8 Ultra and equivalents — one vertical fold, 2 segments side by side): the map pins to the left segment, the route to the right segment as its own scrollable panel, and below 900px the tab-bar pill re-centres on the right segment (only while the Routes tab is showing) so it doesn't straddle the fold; gated by `@media (device-posture: folded) and (horizontal-viewport-segments: 2) and (vertical-viewport-segments: 1)`. The layout is pure CSS (posture and `env(viewport-segment-*)` geometry are native CSS features). The only JS is in `route-detail.js`: `matchMedia` listeners on those same two queries rebuild the Leaflet map when the posture changes, because folding resizes the map card without resizing the viewport. Has zero effect on any device that doesn't match either query. The Home tab (and Resorts/Alerts/Settings) are deliberately out of scope — Home's layout and its tab-bar pill stay identical regardless of posture, by design (an earlier version relocated the pill and pinned the search form/results too; removed at the user's request). See `specs/2026-09-28-foldable-support/` for the full spec.

**Release notes** (`data/changelog.json`, hand-maintained): every user-visible release adds an entry at the top — `id` (the release date, `-2`, `-3`… for more on the same day), `date`, a one-line `summary` and a list of `changes`, each written in all five languages as plain text (no HTML) — **and bumps `CACHE_NAME` in `sw.js`**: the service worker is cache-first, so without a bump installed apps never see the entry. Write user-facing benefits, not commit messages. `src/release-notes.test.js` checks every entry against the real file (all languages, unique ids, valid dates, newest first). Returning users see the newest entry's summary on Home's `<whats-new-card>` until they close it or follow its Changelog link (`cds:whats-new-seen` holds the last id seen); first-time users don't see it — "returning" means `localStorage` already had another `cds:` key when the page loaded, snapshotted in `app.js` before this visit writes its own caches. The Changelog is also linked from Settings.

**PWA**: `sw.js` is the service worker (cache-first for app shell + data; live-conditions API calls to Open-Meteo and the open-piste proxy are always network-only — see the `NETWORK_ONLY_ORIGINS` comment in `sw.js`). `manifest.json` configures installability. `offline.html` is the fallback page. Bump `CACHE_NAME` in `sw.js` whenever `PRECACHE` changes.

## Data

`data/network.json` is the single source of truth for the resort route-finding network at runtime. Schema v3: each node has `id`, `name`, `country`, `station_type`, `lift_type`, `lat`, `lon`, and `connections[]`; every node also carries `elevation` (altitude in metres, from the Copernicus DEM via `enrich-osm-source.js` — not a surveyed height, ±~10 m; the official resort map publishes none). Lift stations, junctions and villages all have one. Connection fields: `to`, `name`, `type` (`lift`|`slope`), `difficulty`, `bidirectional` (optional, default false). It is **generated, not hand-edited** — see below.

**Node coordinates (`lat`/`lon`, schema v3)**: lift-base/lift-top nodes use their OSM base/top station coordinates; junction nodes use the centroid of the piste endpoints clustered into them; village nodes reuse the matching resort's centroid from `data/resorts.json` (there's no OSM point for a village itself). These back the live GPS route-progress feature on the route detail page (`geo.js:projectOntoRoute()`) — a device position is matched to the nearest point along the selected route's node-to-node polyline to estimate progress. Coordinates are approximate (junction centroids and village centroids, not surveyed piste centerlines), so progress matching is inherently a nearest-node approximation, not turn-by-turn navigation.

`data/portes_du_soleil_graph.json` is the raw OSM/Overpass source data (`lifts`, `pistes`, `edges`) that `network.json` is built from.

The original extract (from the Swiss `overpass.osm.ch` mirror) missed most of Les Gets, Morzine's Pléney/Super-Morzine sectors and all of Abondance. `scripts/augment-osm-source.js` appends those from the main Overpass API: lifts only from its `ADD_LIFTS` allow-list (OSM way ids each confirmed against an independent lift register — a bounding-box sweep would pull in Praz de Lys–Sommand/Bernex/Hirmentaz), plus any piste chaining within 100 m to the existing network or those lifts. It only ever appends (existing records keep their ids, so the manual bridges stay valid) and is a no-op once everything is in; run it, then `generate-from-osm.js`. Abondance is a self-contained sub-graph (shuttle-only link in real life), like Roc d'Enfer.

`data/resorts.json` is hand-maintained resort metadata (name, country, elevation, lat/lon) for all 13 Portes du Soleil resorts — read its `_meta` field for current open-piste coverage notes.

`data/places.json` is hand-maintained: places that are not lifts (currently après-ski spots) offered as start/destination options in the station search. Each is only a search-time alias for one lift station (`node`, a `lift-base`/`lift-top` id) within `_meta.max_link_m` (550 m) — choosing it is an ordinary lift-to-lift search, and the route engine never sees places. Every entry names the OpenStreetMap element its position comes from (`osm`); never add a place without one. `scripts/validate-network.js` and `src/places.test.js` (against the real files) check every link, so a regeneration that drops or moves a linked lift fails `npm test`. Two ends that resolve to the same lift (e.g. two bars at the Pléney gondola) are blocked with a message naming that lift.

When editing `network.json` directly (rare — prefer regenerating), run the validator afterwards. The validator checks referential integrity, enum validity, coordinate sanity (each node's lat/lon falls within the Portes du Soleil bounding box), and bidirectional edge consistency. It also checks `data/places.json` (each place links to a real lift station within the distance limit and has an OSM source).

`scripts/generate-from-osm.js` regenerates `data/network.json` from `data/portes_du_soleil_graph.json`. It clusters piste endpoints within 75 m into routing junctions, auto-bridges lift-to-lift gaps within 400 m, and corrects piste direction using OSM lift-proximity evidence. Where OSM's piste tracing has a genuine, real-world-verified gap (confirmed against an official trip-planning source, not guessed), a small manually-specified edge bridges it — see the `CROSS_SECTOR`, `SJA_SECTOR`, `CHATEL_SECTOR`, and `CHATEL_VILLAGE_SECTOR` arrays near the bottom of the script for examples and the reasoning behind each one. Only add to these when OSM genuinely lacks the geometry, not as a shortcut around debugging the clustering.

**Morzine/Les Gets village transfers**: `MORZINE_VILLAGE_GONDOLAS` links `morzine-village` to the Pléney and Super-Morzine gondola bases (both in the village centre, on opposite sides of the valley); `LES_GETS_VILLAGE_SECTOR` adds a `les-gets-village` node linking the Chavannes and Mont Chéry gondolas.

**Châtel village node (`chatel-village`)**: Châtel's own lift network has no shared lift/piste between its two sectors — Super-Châtel/Barbossine (gondola from the village centre) and Linga/Pré-la-Joux (chairlift ~1.8km away) — skiers transfer via the village itself, same as Morzine's village bridges. `CHATEL_VILLAGE_SECTOR` models this. Without it, the entire Super-Châtel/Barbossine sector (Morclan, Panthiaz, Corbeau, Coqs, Conches, Petit Châtel, etc.) was an orphaned sub-graph unreachable from the rest of Portes du Soleil, discovered via a full connected-components audit.

## Design constraints

- No JS frameworks. Reusable UI → Web Components only.
- WCAG 2.1 AA compliance required. Every interactive element needs keyboard/ARIA support.
- Mobile-first (primary use case: on-mountain with gloves).
- Country indicators use emoji flags (🇫🇷 🇨🇭) throughout the UI.
- `window-controls-overlay` display mode with graceful fallback.
- Never fabricate data. If a live source has nothing for a given resort/field, say "unavailable" — don't fall back to a hand-maintained placeholder presented as real.

## Specs

`specs/` (gitignored, local reference only) contains phase-by-phase requirements and validation checklists. `specs/tech-stack.md` is the authoritative architecture decision record. `specs/mission.md` defines scope boundaries, including the non-goals (e.g. real-time lift status).

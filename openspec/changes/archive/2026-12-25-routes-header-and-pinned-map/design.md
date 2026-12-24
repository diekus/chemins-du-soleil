# Design

## Context

`<route-detail>` renders, in order: `.detail-map-section` (map card + "smaller/larger map" toggle) and `.detail-body`, whose first child `.detail-top` holds the route tabs and the altitude graph (`#detailHTML()`, `#tabsHTML()`, `#profileHTML()`). From 900 px, `layout.css` makes `route-detail:has(.detail-map-card)` a flex row (map 45 %, body 55 %, max 1040 px) and the whole page scrolls; the map card has a fixed height (440 / 220 px). Below 900 px, `components.css` sets `.detail-body { display: contents }` and `order: -1` on `.detail-top`, so tabs and graph sit above the map. The two foldable postures in `foldable.css` pin `.detail-map-section` and `.detail-body` with `position: fixed` and give the map card `height: 100%`.

At ≥ 900 px the tab bar lives inside the sticky `.app-header`, `body` has no bottom padding, and the header goes compact on scroll (`app.js`, `updateHeaderCompact`). `foldable.css` already derives the header height from tokens (`--fold-header-h`).

## Goals / Non-Goals

**Goals:**
- One DOM structure that serves phones, wide screens and both foldable postures through CSS only.
- Map + graph fill exactly the visible height on wide screens, tracking `dvh` changes.
- Leaflet and the compass rotor stay correct when the map card's size changes for any reason.

**Non-Goals:**
- Changing the phone layout beyond the tab header styling.
- Changing Home, Resorts, Alerts or Settings, or the tab bar.
- Preserving map zoom/pan across a resize-triggered rebuild (the existing size toggle doesn't either).

## Decisions

### 1. New DOM order: tabs header → map section (map, toggle, graph) → route body
`#detailHTML()` emits `#tabsHTML()` first, as its own `.detail-route-header` element, then `.detail-map-section` containing the map card, the size toggle and `#profileHTML()`, then `.detail-body` without `.detail-top`. The graph lives in the map section because that is the column that is pinned on wide screens and in book posture, so it travels with the map without cross-container tricks.
- *Alternative*: keep the graph in `.detail-body` and use `display: contents` + grid areas to pull it under the map. Rejected: `.detail-body` must be the scroll container on wide screens, and `display: contents` would destroy it.
- Phones: `.detail-profile { order: -1 }` inside the map section's flex column puts the graph above the map visually. The graph has no focusable parts, so focus order is unaffected; DOM order (map, then graph) matches the wide layout.
- Tabs first in the DOM also gives the "focus reaches the selected tab first" scenario for free.

### 2. Route tabs as a header strip
`.detail-route-header` is a full-width strip: tabs laid out as an underlined tab row (selected tab with a bottom border in `--color-text`, a 1px `--color-border` baseline across the strip), rather than the current pills. Tabs stay ≥ 44 px tall and keep the roving-tabindex/arrow-key behaviour already in `route-detail.js` (event handlers find `.detail-route-tab`, unchanged). With one route nothing is rendered, as today.

### 3. Wide layout: viewport-height grid, page does not scroll
Scoped to `@media (min-width: 900px) and (not (device-posture: folded))` and `#view-routes route-detail:has(.detail-map-card)`:
- `body` (only while the Routes tab shows a map) becomes a flex column exactly `100dvh` tall with `overflow: hidden`; `#view-routes` and its `.app-main` take whatever height the header leaves (`flex: 1; min-height: 0`), and `route-detail` fills that. *Changed during implementation* from the planned `calc(100dvh - var(--header-h))`: the flex column follows the real header height (window-controls-overlay, large text) with no token to keep in step, so `foldable.css`'s `--fold-header-h` is left as it was.
- `route-detail` is a grid: `grid-template-rows: auto 1fr; grid-template-columns: minmax(0, 45fr) minmax(0, 55fr)`. The header spans both columns; the map section and body take row 2.
- Map section: flex column, `min-height: 0`; map card `flex: 1 1 auto; min-height: 0; height: auto` (overriding `--large/--small`); size toggle hidden; graph keeps its natural height.
- Body: `overflow-y: auto; min-height: 0`, with the same `flex-shrink: 0` fix on its children that `foldable.css` already documents (the step card's `overflow: hidden` otherwise collapses it).
- Because the page no longer scrolls on this tab, the header never goes compact here.
- *Alternative*: `position: sticky` left column with normal page scrolling. Rejected: the header's compact toggle changes its height while scrolling, so the sticky column's `top`/height would be wrong by ~40 px, and the map would not truly "fill the dynamic viewport height".

### 4. Footer on the wide Routes view
The page-level `.app-footer` would sit below a non-scrolling page. It is hidden from 900 px while the Routes tab shows a map (`body:has(#view-routes:not([hidden]) .detail-map-card) .app-footer { display: none }`). The disclaimer link stays reachable through the route's safety reminder; privacy and install links remain on every other tab.

### 5. Map follows its card's size (ResizeObserver)
A `ResizeObserver` on `.detail-map-card`, set up after each `#initMap` and disconnected in `#teardownMap`, rebuilds the map (teardown + init, the pattern `#toggleMapSize` already uses) when width or height changes by ≥ 2 px, debounced ~150 ms. This covers window resizes, mobile toolbar `dvh` changes, and the wide/phone breakpoint crossing. The existing `FOLD_QUERIES` listeners can stay (harmless) or be removed if the observer covers them; decide during implementation by testing a posture change in DevTools.
- *Alternative*: `map.invalidateSize()`. Rejected because the compass rotor is sized from the card's diagonal at init and would also need recomputing; rebuild is the known-good path.

### 6. Foldable postures
Both postures pin the map section and the route body with `position: fixed`, so a header left in normal flow would end up hidden behind them.
- Tabs header: in both postures it is pinned (`position: fixed`) at the top of the route panel's segment (right segment in book, bottom segment in flip), and `.detail-body`'s `top` moves down by a `--route-header-h` token (one row of ≤ 3 tabs, 44 px + padding). With one route there is no header and the token is 0 (`:has(.detail-route-header)`).
- Book: `.detail-map-section` already fills the left segment; its map card changes from `height: 100%` to `flex: 1; min-height: 0` so the graph fits below it.
- Flip: the top segment is short, so the graph there uses a compact chart height (~56 px) and keeps its scale and note. The map takes the rest of the space.
- Check both in DevTools' foldable emulation.

## Risks / Trade-offs

- [Header height differs in window-controls-overlay mode or with a large text setting] → handled by the body flex column, which uses the header's real height.
- [Rebuilding the map on every resize resets zoom/pan] → debounced and only on real size changes; live position marker is re-applied by `#initMap` via `#updateMapMarker()`.
- [Very short wide windows (e.g. 900 × 500) leave little map] → graph has fixed height; give the map card `min-height: 120px` (keeps the graph fully visible down to ~585 px tall) and let the left column overflow-clip rather than scroll (acceptable edge case).
- [Hiding the footer on one tab] → links remain elsewhere; noted in CLAUDE.md.
- [`:has()` support] → already relied on throughout the CSS.

## Migration Plan

Pure front-end; ships with a `data/changelog.json` entry and a `CACHE_NAME` bump in `sw.js`. Rollback is a revert of the CSS/JS commit.

## Open Questions

- Whether the `FOLD_QUERIES` listeners become redundant once the ResizeObserver exists (decision 5) — answerable by testing, doesn't change the plan.

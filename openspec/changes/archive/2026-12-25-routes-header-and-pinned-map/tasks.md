# Tasks

The layout is CSS plus template changes in `<route-detail>`, which has no DOM test harness. Each task is checked in the browser (`npx serve .`, open a `#route?…` link that finds three routes, e.g. Morzine village → Champéry, max Black) at 390 px, 1280 × 800 and 900 × 600. `npm test` and `npm run validate` must stay green throughout.

## 1. Restructure the route-detail template

- [x] 1.1 In `src/components/route-detail.js` `#detailHTML()`, emit `#tabsHTML()` first as its own `.detail-route-header` element (nothing when there is one route), move `#profileHTML()` into `.detail-map-section` after the size toggle, and remove `.detail-top`. Verify in the browser that Route 1/2/3 still switch routes (click and arrow keys), the link updates, and with a one-route search no header renders.
- [x] 1.2 In the offline branch (no map), keep the tabs header first and render the graph above the route as before. Verify with DevTools "Offline" that the single narrow column shows tabs, graph, then steps.
- [x] 1.3 Update the phone rule in `css/components.css` (the `max-width: 899.98px and not (device-posture: folded)` block): drop the `.detail-body { display: contents }` / `.detail-top` ordering, put `.detail-profile` above the map with `order: -1` inside the map section, keep the map-size toggle. Verify at 390 px: tabs, graph, map, toggle, route, in that order; tab order reaches the selected route tab before map controls.

## 2. Route tabs as a header strip

- [x] 2.1 Restyle `.detail-route-tabs` / `.detail-route-tab` in `css/components.css` as a full-width underlined tab row (baseline border across the strip, selected tab underlined in `--color-text`, ≥ 44 px tall, visible focus ring), in light and dark (`[data-theme]` and `prefers-color-scheme`). Verify at 390 px and 1280 px in both themes; check the selected tab contrast meets WCAG AA.

## 3. Wide-screen pinned map column

- [x] 3.1 Size the wide Routes view from the real header height: `body` becomes a `100dvh` flex column while the Routes tab shows a map, so no `--header-h` token is needed (changed from the plan, see design.md decision 3). Verify the foldable layouts still line up under the header with their existing `--fold-header-h`.
- [x] 3.2 In `css/layout.css`, replace the `#view-routes route-detail:has(.detail-map-card)` flex row (≥ 900 px, not folded) with the design's grid: `.app-main` at `calc(100dvh - var(--header-h))`, header row spanning both columns, map section as a flex column with the map card filling the remaining height (min 120 px) and the graph below, size toggle hidden. Verify at 1280 × 800: no page scrollbar, map + graph reach the bottom of the window, graph directly under the map.
- [x] 3.3 Make `.detail-body` the scroll container in that layout (`overflow-y: auto; min-height: 0`, children `flex-shrink: 0`). Verify at 1280 × 800 with a long route that only the right column scrolls, reaching the share button and safety note, while map, graph and tabs stay put; with a short route no scrollbar shows.
- [x] 3.4 Hide `.app-footer` from 900 px while the Routes tab shows a map (`body:has(#view-routes:not([hidden]) .detail-map-card)`). Verify the footer still shows on Home/Resorts/Settings and on the Routes empty state.
- [x] 3.5 Check the empty state, "no route" and "route not found" states at 1280 px still render in the normal narrow column (no grid, footer visible).

## 4. Map follows its card's size

- [x] 4.1 In `route-detail.js`, add a `ResizeObserver` on `.detail-map-card` created after `#initMap` and disconnected in `#teardownMap`/`disconnectedCallback`, rebuilding the map (as `#toggleMapSize` does) when its size changes by ≥ 2 px, debounced ~150 ms. Verify by resizing the window height at ≥ 900 px and crossing the 900 px breakpoint: tiles fill the card with no grey band, the route line is fitted, the live position marker and compass still work.
- [ ] 4.2 Test a posture change in DevTools' foldable emulation; if the observer already rebuilds the map correctly, remove the now-redundant `FOLD_QUERIES` listeners and their comment, otherwise keep them. Verify the map redraws on fold/unfold either way.

## 5. Foldable postures

- [x] 5.1 In `css/foldable.css`, pin `.detail-route-header` at the top of the route panel's segment in both postures and offset `.detail-body`'s top by a `--route-header-h` token (0 when there is no header). Verify in book and flip emulation that the tabs are visible and tappable above the scrolling route panel.
- [x] 5.2 Book posture: map card `flex: 1; min-height: 0` instead of `height: 100%`, so the graph sits below the map in the left segment. Flip posture: compact graph chart height (~56 px), scale and note kept. Verify both in emulation, map still usable.

## 6. Docs and release

- [x] 6.1 Update `CLAUDE.md`: Routes tab layout (tabs header, wide two-column pinned map + graph, scrolling route column, footer hidden there), the phone rule, the foldable notes, and the map ResizeObserver. Verify the described selectors exist in the code.
- [x] 6.2 Add a `data/changelog.json` entry at the top (id `2026-12-25`, all five languages, plain user-facing text) and bump `CACHE_NAME` in `sw.js` to v53. Verify with `node --test src/release-notes.test.js`.

## 7. Integration check

- [x] 7.1 Run `npm test` and `npm run validate` (both pass), then walk through every scenario in `specs/routes-section/spec.md` at 390 px, 1280 × 800 and 900 × 600 in light and dark, plus a keyboard-only pass on the Routes tab.

## Workflow follow-up

- Archive `redesign-search-and-routes` before archiving this change: `routes-section` doesn't exist in `openspec/specs/` yet, and this change's MODIFIED requirements need it.

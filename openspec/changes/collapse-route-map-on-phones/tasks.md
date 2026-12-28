# Tasks

## 1. Map creation

- [x] 1.1 In `src/components/route-detail.js`, have `#render()` observe the map card and let the observer create the map when the card has a size, ignore a zero-sized card, and rebuild on size changes as today; move the observer's cleanup from `#teardownMap()` to `#render()`. Verify at 390 px and 1280 px that the map still appears, that resizing and the size button still redraw it, and that switching route tabs leaves one map
- [x] 1.2 In `#initMap()`, after Leaflet loads, stop if the container is disconnected, a map already exists or the box is zero-sized. Verify with a throttled network that changing language or resizing while the map loads ends with exactly one working map

## 2. Collapsible panel

- [x] 2.1 Add `detail.mapAndAltitude` to all five `locale/*.json` files with the wording in design.md; verify `npm run validate` exits 0
- [x] 2.2 In `route-detail.js`, add the `.detail-map-toggle` button and `.detail-map-content` wrapper, `#mapOpen` (reset in the `routes` setter only) and the in-place toggle, stopping the compass on collapse; put the offline note and graph in the same wrapper. Update the comments there that describe the old order. Verify `aria-expanded` follows each tap and focus stays on the button
- [x] 2.3 In `css/components.css`, hide the button and use `display: contents` on the wrapper by default; in the phone query, style the row (48 px minimum, shared chevron, focus outline) and hide the wrapper when collapsed. Verify at 390 px that the route starts directly below the row, that Tab skips the collapsed contents, and that the row holds up at 200% text size in all five languages and both themes
- [x] 2.4 Update CLAUDE.md's Routes bullet, `<route-detail>` row and foldable section for the panel, map creation and offline placement; verify the text matches the code

## 3. Release

- [x] 3.1 Add an entry at the top of `data/changelog.json` in all five languages and bump `CACHE_NAME` in `sw.js`; verify `npm test` passes

## 4. Integration check

- [x] 4.1 On a 390 px phone view, check the spec's panel scenarios: a new search starts collapsed with no tile requests in the network log; opening shows the whole route; zoom survives closing and reopening; the panel stays open across route tabs and a language change; a Meet up link shows its pin once opened; a simulated position shows on the map when opened. Verify the console has no errors
- [x] 4.2 Check the other layouts: 1280 × 800 and 1280 × 600 look as before with no row and no page scrollbar; widening from 800 px while collapsed shows a correctly sized map; both half-open postures in Chrome DevTools' foldable emulation show the map and graph as before, including when folding while collapsed
- [x] 4.3 Check offline at 390 px, 1280 px and in both half-open postures: the graph and note are in the panel on phones and visible elsewhere, nothing overlaps, and reconnecting with the panel open brings the map in with the panel still open

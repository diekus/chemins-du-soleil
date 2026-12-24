# Tasks

## 1. Altitude profile logic

- [x] 1.1 Create `src/altitude-profile.js` with `profilePoints()` and `profileSummary()` as in design.md decision 5. Verify with `src/altitude-profile.test.js` against the real `data/network.json`: Morzine village → Champéry (max blue) Route 1 starts at 1000 m, tops at 2189 m, finishes at 1055 m, has 2 lifts and 7 pistes, and has `climbed` rounded to 10 m. Also test that a node without elevation is skipped and that fewer than two points gives `[]`.

## 2. Home form controls

- [x] 2.1 Rework `<difficulty-selector>` into a four-part `role="radiogroup"` (Green/Blue/Red/Black), keeping its tag, `value` and `change` event. Verify in the browser that arrow keys move and select, VoiceOver announces "radio, 2 of 4, checked", each part is at least 48 px tall, and it looks right in light and dark.
- [x] 2.2 Rework `<preference-selector>` into a five-part radiogroup (Any + four), add the `max` property (harder parts `aria-disabled`, skipped by arrows, reset to Any with a `change` event when `max` drops below the value), and keep `prefEl.max` in sync in `app.js`. Verify the `route-search` preference scenarios in the browser (max Blue disables Red and Black; Red → max Blue resets to Any).
- [x] 2.3 Build the From/To box in `index.html` and `css/components.css` (two `<station-input>`s in one bordered box with a divider and labels) and the swap button (44 px or more, `aria-label` from a new locale key) that exchanges the two `selection`s, adding a `selection` setter to `<station-input>` if needed. Verify both swap scenarios in the browser, including a place (après-ski spot) swapping as a place.
- [x] 2.4 Add new locale keys (swap label, Any, segment names if they differ, routes tab, empty state, approximate-elevation note, profile summary) to all five `locale/*.json` files. Verify with `npm run validate`.

## 3. Routes tab

- [x] 3.1 Add `ICONS.routes` to `src/icons.js` (the C path icon, matching the icon conventions) and the Routes entry in `TABS` after Home in `src/components/tab-bar.js`. Verify the tab bar shows Home · Routes · Resorts · [Alerts] · Settings, and at 320 px width with 200% text the labels still fit.
- [x] 3.2 Rename `#view-route-detail` to `#view-routes` as a `role="tabpanel"` (in `index.html`, `src/app.js`, `src/components/route-detail.js`, `css/layout.css`, `css/components.css`, `css/foldable.css`), and make `showView('routes')` mark the tab active. Verify `grep -r view-route-detail` finds nothing, and in DevTools device-posture emulation both foldable postures still lay out the map and route as before.
- [x] 3.3 Give `<route-detail>` `routes` + `index` (replacing `route`), the route tablist (only when more than one route; ARIA tabs with arrow keys) and the `routechange` event. In `app.js`, answer it with `history.replaceState` on the `#route?…` hash, a map rebuild and a tracking restart. Verify the `routes-section` switching scenarios (3, 2, 1 and 0 routes) and the shared-link scenarios in the browser, and that locking and unlocking the phone on Route 2 keeps Route 2, zoom and scroll (live-route-tracking).
- [x] 3.4 Draw the altitude graph above the map in `<route-detail>` from `profilePoints()`/`profileSummary()` as inline SVG in a `<figure>` (pistes in slope colours, lifts dashed, caption row, `aria-label` summary, approximate note; no graph when there are no points). Verify against the Morzine → Champéry scenario in light and dark, and with VoiceOver reading the summary.
- [x] 3.5 Remember the last search in `cds:last-route` (on submit, Meet up submit and tab change), resolve `#routes` to it, and show the empty state with a link to Home when there is none or it's invalid. Verify the empty-state, "coming back the next day" and "station no longer exists" scenarios in the browser (edit the stored value in DevTools for the last one).

## 4. Search flow and clean-up

- [x] 4.1 Change the submit handlers in `src/app.js` (route and Meet up) to navigate to the Routes tab on route 0 instead of rendering `<route-result>`. Keep the missing-station error on Home. Verify the three `route-search` submit scenarios in the browser.
- [x] 4.2 Remove `<route-result>` (`src/components/route-result.js`, its import, markup and CSS), `.search-summary` (markup, `updateSummaryText()`, CSS) and any route-view helpers or locale keys left unused, from all five locale files. Remove the file from `PRECACHE` in `sw.js`. Verify with `grep -r "route-result\|search-summary" src css index.html sw.js` finding nothing, and with `npm test` and `npm run validate` passing.

## 5. Release and docs

- [x] 5.1 Add a `data/changelog.json` entry in all five languages (simpler search, Routes tab, altitude graph) and bump `CACHE_NAME` in `sw.js`, since `PRECACHE` changed. Verify with `npm test` (`release-notes.test.js`).
- [x] 5.2 Update `CLAUDE.md`: five tabs, the Routes tab replacing the route-detail page, the new Home form and segmented controls, `altitude-profile.js` under shared modules, `cds:last-route`, the removed `<route-result>` row, and the corrected note that every node (not just lift stations) has an elevation. Verify by reading it.
- [x] 5.3 Final check: `npm test`, `npm run validate` and `openspec validate redesign-search-and-routes --strict` pass. In the browser, do one end-to-end pass: search, switch tabs, share a link, open it in a new tab, reload, then tap Routes.

## Workflow follow-up

- Archive the change after review and merge, which creates `openspec/specs/route-search/spec.md` and `openspec/specs/routes-section/spec.md`.

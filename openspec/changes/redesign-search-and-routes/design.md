# Design

## Context

See proposal.md (Why). Current state:

- Home (`index.html`, `#view-home`): `<weather-hero>`, then a form with a `<swipe-panel>` (Route: two `<station-input>`s in separate `.form-row`s; Meet up), then `<difficulty-selector>` and `<preference-selector>` (both `<select>` wrappers), then Find. After a search, `<route-result>` cards render below and the form collapses into `.search-summary`.
- Each card links to `#route?from=..&to=..&max=..&pref=..&i=..[&mlat&mlon]`. `parseHash()` maps that to the `routeDetail` view, which isn't a tab (`showView()` leaves the tab bar on Home). `showRouteDetail()` re-runs `findRoutes()` and hands `routes[i]` to `<route-detail>`, and starts `routeTracker`. Leaving the view stops tracking.
- `<route-detail>` owns the Leaflet map, live position, compass, share, the safety note and the foldable `matchMedia` rebuilds. `css/foldable.css` targets `#view-route-detail`.
- Every node in `network.json` has `elevation` (lift stations, junctions and villages; checked 2026-12-24). `steps.js` has `dedupeSteps()` and `verticalChange()`.
- `<tab-bar>` renders from a static `TABS` list, filtering out Alerts when unavailable.

## Goals / Non-Goals

**Goals:**
- Reuse `<route-detail>` whole, so live tracking, wake handling, compass, share and the foldable layouts keep working untouched.
- Keep the URL format of shared route links.
- Keep the altitude-profile maths pure and unit-tested.

**Non-Goals:**
- Restyling the rest of the app to direction A (fonts, palette, blob background). Only the shapes come over.
- Changing the route engine or adding route ranking by terrain (still in the backlog).
- Swiping between route tabs. Tabs are tapped. Swiping would fight the map's own panning.

## Decisions

### 1. The Routes tab is the route-detail view, renamed
`#view-route-detail` becomes `#view-routes`, a real `role="tabpanel"` labelled by the new tab, and `TABS` gains `{ view: 'routes', labelKey: 'tabs.routes', icon: ICONS.routes }` after Home. The view holds an empty-state block plus `<route-detail>`.
- `parseHash()`: `#route?…` → `routes` with params (unchanged format). A bare `#routes` → `routes` with the remembered params, or the empty state when there are none.
- `showView('routes')` now sets `tabBar.active = 'routes'`. Tracking still stops whenever another view is shown, as today.
- `css/foldable.css` and `route-detail.js` selectors move from `#view-route-detail` to `#view-routes`, with no change to the layout rules. The tab-bar re-centring on book-style foldables keeps applying "only while the Routes view is showing".
*Alternative*: a new results component that links to the detail page. Rejected by the user: two levels, steps shown twice.

### 2. Route tabs live in `<route-detail>`
`<route-detail>` gains a `routes` property (the found routes) and `index`, replacing the single `route`. It renders an ARIA tablist (`role="tab"`, arrow-key movement, roving `tabindex`) only when `routes.length > 1`. Selecting a tab fires a `routechange` event with the new index. `app.js` answers by rewriting the hash with `history.replaceState`, so it doesn't add a history entry for each tab, and by updating `cds:last-route`. Then it sets `index`, which re-renders the route panel and rebuilds the map for that route and restarts tracking with its points.
The "Route view is preserved on wake" rule (`live-route-tracking`) still holds: `onWake` never sets `routes` or `index`.
*Alternative*: keep `route` and let `app.js` swap it. That spreads the tab UI across two places.

### 3. Remembering the last search: `cds:last-route`
After each successful submit (route or Meet up) and each tab change, `app.js` stores the hash query string (`from`, `to`, `max`, `pref`, `i`, `mlat`, `mlon`). The tab bar's Routes button links to `#routes`, which resolves to that string. Routes are always found again with `findRoutes()`, so nothing derived is cached and a changed network can't show an outdated route. Missing or invalid stored data → the empty state. A station that no longer exists → the existing `detail.routeNotFound*` message.

### 4. Home form
- **From/To box**: one `.route-ends` container with two `<station-input>`s separated by a hairline, each with its visible label, and a swap `<button>` positioned on the right over the divider. Swapping exchanges the two inputs' `selection` (the whole item, so a place stays a place). `<station-input>` gains a public `selection` setter if it doesn't have one.
- **Segmented controls**: `<difficulty-selector>` and `<preference-selector>` keep their tags, `value` property and `change` event, so `app.js` barely changes. Inside, each renders a `role="radiogroup"` of `role="radio"` buttons (arrow keys move and select, roving `tabindex`, `aria-checked`), each with a difficulty dot and a translated name. `<preference-selector>` gains a `max` property. Options harder than `max` get `aria-disabled="true"` and are skipped by arrow keys. When `max` drops below the current value, it sets the value to `''` (Any) and fires `change`. `app.js` keeps `prefEl.max` in sync from the difficulty selector's `change`.
- Colours come from the existing `--color-slope-*` tokens; the selected part uses `--color-text` on `--color-background` inverted, like A. Both themes are covered through the tokens. The touch target is at least 48 px.
- `.search-summary`, `<route-result>` and their CSS and locale keys are removed (keys only once unused).

### 5. Altitude profile: `src/altitude-profile.js`
- `profilePoints(route, nodes)`: one point per node in `route.path` that has a numeric `elevation`, with the cumulative step index as x. Each segment carries its step's `type` and `difficulty`. Nodes without elevation are skipped (the spec requires this). Returns `[]` when fewer than two points remain.
- `profileSummary(route, nodes)`: `{ start, top, finish, lifts, pistes, climbed }`. `lifts` and `pistes` are counted from `dedupeSteps(route.steps, nodes)`, so they match the step list. `climbed` is the sum of every rise between consecutive points, lifts and uphill transfers alike, rounded to 10 m (1436 m → 1440 m for Morzine–Champéry). It's labelled "climbed", not "by lift".
- x is evenly spaced by point, not by distance, because the network has no piste lengths. The graph shows the order of ups and downs, not real distances; the approximate note says so too.
- Drawn by `<route-detail>` as inline SVG in a `<figure>` with `role="img"`, an `aria-label` built from `profileSummary` and a visible caption row. Pistes are solid strokes in `--color-slope-*`, lifts dashed in `--color-text`, with a fill under the line in `--color-surface`. It scales with `viewBox` and `preserveAspectRatio="none"` for the area, with fixed-size text outside the SVG.

### 6. Icon
`ICONS.routes`: the mockup C path (two end circles joined by an S-curve), on a 24×24 viewBox, stroke-only, `currentColor`, 2 px, round caps, matching the icon set's rules.

## Risks / Trade-offs

- [Renaming `#view-route-detail` breaks foldable CSS or tests that use the old id] → One search-and-replace in a single task, checked on the foldable emulation in DevTools for both postures.
- [Five tabs crowd narrow phones at large text sizes] → Labels are short in all five languages; check at 320 px width and 200% text, and let labels wrap to two lines before shrinking icons.
- [Rebuilding the map on each tab switch feels slow] → Same cost as opening a detail page today. Acceptable.
- [An evenly spaced x-axis can be misread as distance] → The approximate note, and no distance axis is drawn.
- [`replaceState` for tab changes means Back leaves the Routes tab rather than going to the previous route] → Intended: route tabs are one place, not a history.

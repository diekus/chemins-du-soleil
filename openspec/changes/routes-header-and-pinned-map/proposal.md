# Proposal

## Why

On wide screens the Routes tab puts the Route 1 | 2 | 3 tabs and the altitude graph at the top of the right-hand column, and the whole page scrolls, so a long route pushes the map off screen. The map and graph are what the skier looks at to orient themselves, so they should always be visible while the step list scrolls beside them. The route tabs choose what the whole page shows, so they should read as the page's header, not as a control inside one column.

## What Changes

- The Route 1 | 2 | 3 tabs become a header strip at the top of the Routes tab, spanning the full width of the content (above both columns on wide screens, above everything on phones). Still shown only when more than one route is found, still accessible tabs.
- From 900px wide (not in a folded posture), the Routes tab is two columns:
  - **Left**: the map with the altitude graph directly below it. This column is pinned: it never scrolls, and together map and graph fill the full dynamic viewport height left under the app header and route tabs header. The map takes whatever height the graph does not.
  - **Right**: the route (step list, progress, share, safety note). It scrolls on its own when it is taller than the space available.
  - The page itself does not scroll on this tab at that width. The "smaller/larger map" toggle is hidden there, since the map fills its column.
- Phones (< 900px) keep the current order (graph above the map, then the route), apart from the tabs' new header styling.
- Foldable postures (flip and book) keep their current layouts; the graph moves with the map into the pinned map segment in book posture, as it does on wide screens.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `routes-section`: the route tabs requirement gains the header placement; the altitude graph requirement changes from "above its map" to "below the map on wide screens"; a new requirement defines the wide-screen two-column layout with a pinned map column and a scrolling route column.

Note: `routes-section` is introduced by the change `redesign-search-and-routes`, which is complete but not yet archived. Archive that change before this one so the base spec exists.

## Impact

- `src/components/route-detail.js`: template restructure (tabs header out of `.detail-top`, graph next to the map), resize handling so Leaflet and the compass rotor follow the map card's size when the viewport changes.
- `css/components.css`, `css/layout.css`: route tab header styling, wide-screen two-column layout with viewport-height columns; phone order rule updated.
- `css/foldable.css`: check the book/flip layouts still hold with the new DOM.
- `CLAUDE.md`: Routes tab layout description.
- `data/changelog.json` entry and `CACHE_NAME` bump in `sw.js` (user-visible change).
- No data, routing or locale key changes expected.

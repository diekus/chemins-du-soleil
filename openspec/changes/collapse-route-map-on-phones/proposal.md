# Proposal

## Why

On a phone, the altitude graph and a 440 px map fill the first screen of the Routes tab, so the route itself (the lifts and pistes to follow) starts below the fold. On the mountain the steps are what people need first; the map and graph are for a closer look.

## What Changes

- On phones, the altitude graph and the map move into one collapsible panel, "Map and altitude", between the search summary/route tabs and the route.
- The panel is collapsed whenever a search's routes are opened, so the route appears directly below a single slim row.
- Tapping the row opens the panel: graph first, then the map with its existing controls, including the smaller/larger map button. The route stays below it.
- The panel keeps its open or closed state when switching between Route 1, 2 and 3.
- Offline, the same panel holds the altitude graph and the "Map unavailable while offline" note.
- Map images are only downloaded once the map is actually shown, which saves mobile data.
- Wide screens (900 px and up) and half-open foldables keep the map and graph always visible, with no panel row.

Assumptions made: "mobile" means the existing phone layout (narrower than 900 px and not half-open), which also covers small tablets; the open state is not remembered between searches or visits; Meet up routes start collapsed too, so the shared spot's pin shows once the panel is opened.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `routes-section`: adds the collapsible panel on phones; changes where the altitude graph and map appear there, and what selecting a route tab shows while the panel is collapsed.

## Impact

- `src/components/route-detail.js`: panel markup and state, and when the map is created.
- `src/app.js`: a language change no longer finds the open routes again.
- `css/components.css`: panel row and collapsed state, in the existing phone-only media query.
- `locale/*.json`: one new label in five languages.
- `data/changelog.json`, `sw.js` (`CACHE_NAME`) and `CLAUDE.md`.
- No new dependencies and no change to routing, links or stored data.
- `add-route-search-summary` is finished but not archived and modifies the same "Switching between found routes" requirement. This change builds on its wording, so it must be archived after that one.

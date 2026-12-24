# Proposal

## Why

Home does too much. Search results stack under the form, which then collapses into a summary bar. Each result opens a separate page that isn't part of the tab bar, so it's easy to lose. The inputs are four separate selects that are fiddly with gloves. Nothing shows the overall shape of a route, how high it goes or how much it climbs, even though every node in the network has an elevation. The redesign mockups (direction A) showed a calmer, clearer form and an altitude graph, and the user picked those parts.

## What Changes

- **Home is simpler.** The weather card stays as it is, with the Route / Meet up swipe panel under it. The Route page holds only:
  - **one From/To box**: two stacked station fields in a single bordered box, with a swap button that exchanges start and destination;
  - **Hardest piste** as a four-part control, `[Green | Blue | Red | Black]`, replacing the max-difficulty select;
  - **Prefer** as a matching five-part control, `[Any | Green | Blue | Red | Black]`, replacing the preference select. Colours harder than the chosen maximum are disabled. Lowering the maximum below the current preference resets it to Any;
  - **Find routes**.
- **A new Routes tab**, always in the tab bar (Home · Routes · Resorts · [Alerts] · Settings), with a winding-path icon taken from mockup C.
  - It is the existing route-detail page (map, live position, compass, share, foldable layouts) promoted to a tab, with **Route 1 | Route 2 | Route 3** tabs at the top (only as many as were found; none shown for a single route).
  - An **altitude graph** sits above the map: the route's elevation from start to finish, pistes in their difficulty colour and lifts dashed, labelled with the start, highest and finish altitudes, the number of lifts and pistes, and the metres climbed.
  - Searching (by route or Meet up) opens the Routes tab on Route 1. The tab remembers the last search across visits. Before any search it shows a short empty state that points back to Home.
  - Existing `#route?…` links keep working and open the matching route tab.
- **Removed:** the `<route-result>` cards on Home and the collapsed `search-summary` bar.
- The new controls use the app's current colours, font and light/dark themes. Only the shapes come from the mockup.
- Locale strings in all five languages, a Changelog entry and a `CACHE_NAME` bump.

## Capabilities

### New Capabilities
- `route-search`: the Home search form. Covers the From/To box and swap, the difficulty and preference controls and how they constrain each other, and what happens on submit.
- `routes-section`: the Routes tab. Covers when it is shown and what it remembers, the empty and no-route states, switching between found routes, shared links, and the altitude graph.

### Modified Capabilities
<!-- None. live-route-tracking's requirements still hold: the Routes tab is the same route page, now reached from the tab bar. -->

## Impact

- **Changed**:
  - `index.html`: Home form markup, the Routes view, removing `<route-result>` and `search-summary`;
  - `src/app.js`: search submit, navigation and hash handling (`#routes` plus the existing `#route?…`), remembering the last search, wiring the new controls;
  - `src/components/tab-bar.js`: the fifth tab;
  - `src/components/route-detail.js`: route tabs and the altitude graph;
  - `src/components/difficulty-selector.js`, `src/components/preference-selector.js`: segmented controls instead of `<select>`;
  - `src/icons.js`: the routes icon;
  - `css/components.css`, `css/layout.css`, `css/foldable.css` (selector names if the view id changes);
  - `locale/{en,fr,es,it,nl}.json`, `data/changelog.json`, `sw.js`, `CLAUDE.md`.
- **New**: `src/altitude-profile.js` (pure: profile points and summary from a route) with `src/altitude-profile.test.js`.
- **Removed**: `src/components/route-result.js` and its styles, once nothing uses it.
- **Storage**: a new `cds:last-route` key.
- No changes to the route engine, the network data or the proxy.

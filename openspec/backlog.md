# Backlog

Ideas worth doing that are not yet an OpenSpec change. When work starts on one, create a change and remove it from here.

## Routing quality: rank routes by terrain

Added 2026-12-23.

Station elevations and per-step vertical drop are in the data but are only displayed. Use them to help choose routes, for example:

- least climbing
- longest descent
- estimated time

To work out first:

- Which of these skiers want, and how it fits with the existing difficulty and preference selectors.
- Whether time can be estimated honestly. The network has no lift durations or real piste lengths.
- Elevations are approximate (about ±10 m) and exist only for lift stations, not junctions or villages.

## Bug: Alerts tab loses real warnings when requests fail

Added 2026-12-23.

`loadResortAlertData()` in `src/app.js` turns each failed request into "no data", so the cached fallback in `loadAlertsOverview()` is never reached. Opening the app with no signal therefore hides the Alerts tab and overwrites the cached warnings with an empty list.

To work out first:

- Telling "request failed" apart from "no avalanche record for this resort", per resort.
- Showing cached warnings with their original time when a refresh fails.
- Once fixed, refreshing the Alerts overview on wake, which `resume-live-position-on-wake` leaves out for this reason.

## "Centre on me" button on the route map

Added 2026-12-23.

The route map does not follow the user. If they have zoomed in and then skied out of view, the live dot updates off-screen, which is most noticeable after unlocking the phone. Add a map button that pans to the current position.

To work out first:

- One-off centring, or a follow mode that ends when the user drags the map.
- What it does with no position, an out-of-date one, or when the user is off the route (no dot is shown then).
- How it behaves in compass mode, where dragging is disabled and the map rotates.

## Points of interest as start and destination

Added 2026-12-23. Narrowed 2026-12-24.

The `add-apres-ski-spots` change added the first places: a few après-ski spots in `data/places.json`, each an alias for one nearby lift station (OSM-sourced, within 550 m). What is left:

- Other kinds of place (car parks such as Ardent, restaurants, ski schools, viewpoints), and how many before the search gets slow to use with gloves.
- Keeping places current: re-checking OSM positions, and venues that close or are renamed.
- Places further than a short walk from any lift, or only reachable on foot or by road, and how to say so honestly. Meet up's nearest-node routing and dashed last stretch may be reusable.
- Showing places on the route map and the reference page.
- Place names in shared `#route?…` links and on the route detail page. Today these show the linked lift's name.

## L'Express (Avoriaz) has no checkable position

Added 2026-12-24.

Requested as an après-ski spot in `add-apres-ski-spots`, but there is no OpenStreetMap entry or other checkable source for its position, so it was left out. Add it to `data/places.json` once one exists.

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

Added 2026-12-23.

Skiers think in places, not lift names. Let them search for popular spots in Portes du Soleil and use them as a start or destination, for example La Folie Douce in Avoriaz (restaurant and après-ski) or the Ardent car park. Today the station search only offers lifts and villages.

To work out first:

- Which kinds of place to include (car parks, restaurants, ski schools, viewpoints) and how many, so the search stays quick to use with gloves.
- Where the data comes from. Names and positions must be real and checkable, for example from OpenStreetMap, and there needs to be a way to keep them current. Opening hours are out unless there is a reliable source.
- How a place connects to the network. Meet up already routes to the nodes nearest a shared position and draws a dashed line for the last stretch, so that approach may be reusable.
- Places skiers can only reach on foot or by road, and how to say so honestly.
- How places are told apart from lifts in search results, and whether they also appear on the map or the reference page.

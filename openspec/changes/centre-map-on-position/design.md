# Design

## Context

- `projectOntoRoute()` returns the nearest point on the route as `lat`/`lon`; the tracker emits that and drops the real position. The marker uses it and is hidden beyond 1.5 km (`OFF_ROUTE_KM`).
- `#initMap()` fits the whole route each time the map is built, and the map is rebuilt whenever its card changes size.
- Leaflet draws into an oversized "rotor" centred on the card, so the map's centre is the card's centre and the point that compass mode turns around. Compass mode disables dragging, but moving the map from code still works.
- `<route-detail>` gets `'waiting'`, `'denied'`, `null` or a position object (with `stale`) through `progress`.

## Goals / Non-Goals

**Goals:** all following logic in `<route-detail>`, driven by the existing `progress` updates.

**Non-Goals:** no second location watch, and no change to how progress is measured.

## Decisions

### Pass on the real position

The tracker adds `position: { lat, lon }` to what it emits. `projectOntoRoute()` is unchanged. The marker always uses `position`. Showing the snapped point until following starts was rejected: the dot would jump, or vanish beyond 1.5 km, on every start and stop.

### State

- `#following`: on or off. Reset when `routes` or `index` changes; kept by re-renders.
- `#followZoom`: `null` until first centred, then the zoom to keep. The first centring uses the larger of the current zoom and 15.
- `#locationOffShown`: whether the "turn on location" message is showing.

One method, `#updateFollow()`, runs after every progress update, tap and map creation. It sets the button and message, and centres the map when following with a position. `detail.findingPosition` is reused; the location-off text under the route is too long for a small map, so `detail.turnOnLocation` is a short one.

### Centring

`setView()` at `#followZoom`, without animation under reduced motion. While a zoom is under way, centring waits for `zoomend`, which also records the new zoom. While following, Leaflet's `touchZoom` and `doubleClickZoom` options are `'center'`, so zooming never moves the user off-centre. Rebuilding goes straight to the user rather than fitting the route first, so no extra images are downloaded.

### Stopping

The map's `dragstart` fires only for the user's own drags, not for `setView()`. Arrow keys are caught through the map's `keydown`.

### No Leaflet resize tracking

The map is created with `trackResize: false`. The rotor has a fixed size and the card's observer already rebuilds the map. Leaflet's own tracking reacts to window resizes, such as a browser toolbar hiding, and would measure 0 × 0 while the panel is collapsed, shifting the map before it is reopened.

### Placement

The button sits bottom-left with the compass beside it, in one row. The right side is taken by the zoom buttons and attribution, which already nearly meet on the shortest maps. Both are 48 px. The message sits top-left, clear of the zoom buttons.

Label `detail.followPosition`, constant because `aria-pressed` carries the state, and `detail.turnOnLocation`:

| en | fr | es | it | nl |
|---|---|---|---|---|
| Keep the map centred on you | Garder la carte centrée sur vous | Mantener el mapa centrado en ti | Mantieni la mappa centrata su di te | Kaart op jou gecentreerd houden |
| Turn on location | Activez la localisation | Activa la ubicación | Attiva la posizione | Zet locatie aan |

## Risks / Trade-offs

- [The dot no longer sits on the route line] → More honest, and it matches the pistes on the map images; the line itself only joins stations with straight segments.
- [Following downloads more map images] → Only while the user has it on.
- [Emulated positions differ from real GPS] → A check on a real phone is still worthwhile after release.

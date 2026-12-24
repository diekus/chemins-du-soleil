# Proposal

## Why

Skiers often plan the end of the day around a place, not a lift: "meet at La Folie Douce", "ski back to Happy Hours". Right now the station search only offers lifts and villages, so they have to know which lift a bar is next to. This is a first, small step toward the backlog's "Points of interest as start and destination" idea, limited to popular après-ski spots that each sit next to a real lift.

## What Changes

- Add a small, hand-maintained list of après-ski spots. Each one has a real, checkable position (an OpenStreetMap element) and is linked to one existing lift station in `data/network.json`.
- Show each spot as its own option in the From and To search, alongside lifts and villages. The option is clearly marked as an après-ski spot and names the lift it uses, for example "near Pléney (base)".
- Choosing a spot routes from or to its linked lift station, with no change to the route engine. A search with a spot is a normal lift-to-lift search.
- Picking two ends that resolve to the same lift station (for example Bar Robinson → Le Tremplin, both at the Pléney base) shows a clear message instead of the generic "must be different stations" error.
- A validator and a test check that every spot links to a real `lift-base`/`lift-top` node within a set distance of the spot's position. This way a network regeneration or a bad edit can't quietly break a spot.
- The first set has five spots:

  | Spot | Resort | Linked lift station | Distance |
  |---|---|---|---|
  | La Folie Douce Avoriaz | Avoriaz | Dromonts 2 (summit) | ~63 m |
  | Le Tremplin | Morzine | Pléney (base) | ~39 m |
  | Bar Robinson | Morzine | Pléney (base) | ~459 m |
  | Bar Les Rhodos | Morzine | Pléney (base) | ~507 m |
  | Happy Hours | Ardent | Ardent (base) | ~49 m |

  Bar Robinson and Bar Les Rhodos are in Morzine village centre. The user chose to link them to the Pléney gondola, the lift skiers actually use there, rather than the nearer small village tows. The distance limit is set to 550 m so they qualify.
- **Deferred:** "L'Express" (Avoriaz) was requested but has no OpenStreetMap entry or other checkable position. It is left out until one exists and is recorded in `openspec/backlog.md`.
- "Le Tremplain" in the request is spelled "Le Tremplin", as in OpenStreetMap and on the venue.

## Capabilities

### New Capabilities
- `points-of-interest`: named places that are not lifts (starting with après-ski spots). Covers where their data comes from and how it is checked, how they appear in the station search, and how they resolve to a network node for routing.

### Modified Capabilities
<!-- None: no existing spec covers station search or route-finding. -->

## Impact

- **New data**: `data/places.json` (hand-maintained, each entry with an OSM source id).
- **Code**: `src/components/station-input.js` (option id vs. routed node id, secondary "near …" line, spot icon), `src/app.js` (loads places, builds the search list, same-lift check, summary label), a new `src/places.js` module (loading and resolving places, plus a distance check shared with the validator), `src/icons.js` (an après-ski icon in the existing stroke style), `css/components.css`.
- **Tooling**: `scripts/validate-network.js` (or a sibling validator run by `npm run validate`), a new `src/places.test.js` run against the real `network.json`.
- **Locales**: new keys in all five `locale/*.json` files. Venue names are proper nouns and are never translated.
- **PWA**: add `/data/places.json` to `PRECACHE` in `sw.js` and bump `CACHE_NAME`.
- **Unchanged**: `graph.js`, `pathfinder.js`, `network.json`, route detail, Meet up, reference page.

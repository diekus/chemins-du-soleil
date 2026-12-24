# Design

## Context

- `app.js:init()` builds the search list from `network.nodes` (junctions filtered out) as `{ id, name, country }` and gives the same list to both `<station-input>`s.
- `<station-input>` uses `id` both as the option key (`data-id`, the lookup in `#commit`) and as its `value`, the node id passed to `findRoutes()`. A place that reused its lift's node id as its option id would clash with the lift's own option, so the option key and the routed node id have to be separate.
- The search summary, the same-station error and analytics all call `stationLabel(nodeId)`, which only knows node names.
- `node_id`s for lift stations come from OSM lift way ids (`lift_<wayId>_base|_top`) and stay the same when `generate-from-osm.js` reruns. That makes them safe to reference from a hand-maintained file.
- Positions for the five spots were looked up in OpenStreetMap on 2026-12-24 (see the table under Decisions). No OSM element exists for "L'Express" in Avoriaz.

## Goals / Non-Goals

**Goals:**
- No change to `graph.js`, `pathfinder.js` or `network.json`: a place is only a search-time alias.
- One distance rule (550 m), checked in two places from one shared helper: by the validator and by a test against the real `network.json`.

**Non-Goals:**
- Showing place names on the route detail page or in `#route?…` links. Those links keep using node ids, and the detail page shows lift steps only. A shared link to a route ending at a bar opens on the lift's name. This is acceptable for a first step and can be revisited later.
- Places on the map, on the reference page or in Meet up.
- Walking directions or walking-time estimates for the last stretch from lift to venue. There is no honest source for these.
- Opening hours, or any kind of place other than après-ski.

## Decisions

### 1. A separate hand-maintained `data/places.json`, not new nodes in `network.json`

```json
{
  "_meta": { "scope": "…", "schema_version": "1", "max_link_m": 550 },
  "places": [
    { "id": "folie-douce-avoriaz", "name": "La Folie Douce Avoriaz", "kind": "apres-ski",
      "osm": "way/225315259", "lat": 46.19365, "lon": 6.77383,
      "node": "lift_704966472_top" }
  ]
}
```

`network.json` is generated, and adding nodes would need another manual sector in `generate-from-osm.js` plus edges, which would make places real routing nodes. A separate file keeps routing unchanged, as the user asked. It follows `resorts.json`, which is also hand-maintained. `lat`/`lon` are stored, not fetched at runtime, so the app makes no Overpass calls. `osm` records where each position came from. `kind` is always `apres-ski` for now, but having the field lets later points of interest share the file.

Alternative considered: alias strings on the lift node (`aliases: [...]`). Rejected because they would be lost on every regeneration and can't carry a source position or kind.

### 2. Data for the first set

| id | name | osm | lat, lon | node | dist |
|---|---|---|---|---|---|
| `folie-douce-avoriaz` | La Folie Douce Avoriaz | way/225315259 | 46.19365, 6.77383 | `lift_704966472_top` Dromonts 2 (summit) | 63 m |
| `le-tremplin-morzine` | Le Tremplin | node/9942134308 | 46.18017, 6.70161 | `lift_30752181_base` Pléney (base) | 39 m |
| `bar-robinson-morzine` | Bar Robinson | node/10028369047 | 46.17913, 6.70780 | `lift_30752181_base` Pléney (base) | 459 m |
| `bar-les-rhodos-morzine` | Bar Les Rhodos | node/10028369043 | 46.17901, 6.70840 | `lift_30752181_base` Pléney (base) | 507 m |
| `happy-hours-ardent` | Happy Hours | node/7255585565 | 46.21422, 6.76104 | `lift_446569623_base` Ardent (base) | 49 m |

Display names follow the user's request ("Bar Robinson", "Bar Les Rhodos"). OSM tags them as `name=Robinson` and `name=Rhodos`, `amenity=bar`. All three target stations were checked as routable both ways between each other at max difficulty black.

For Folie Douce, the nearest station is the top of a short surface lift (Dromonts 2), not a chairlift. It is still the right end of the route: it is where a skier arriving in that part of Avoriaz ends up. The Plateau chairlift top is 127 m away and could be used instead if it reads better in practice, since both are well within the limit.

### 3. Option key vs. routed node: `{ key, nodeId, name, country, place? }`

`<station-input>`'s `stations` items gain a `key` (unique option id: the node id for lifts and villages, `place:<id>` for places) and a `nodeId` (what routing uses). `value` keeps returning the node id, so `app.js`'s submit handler and `findRoutes()` call are unchanged. A new `selection` getter returns the whole chosen item, so the caller can label it. The `change` event detail already includes `station`.

For place items, `place` holds `{ kind, nearName }`. The option renders the après-ski icon, the name and a secondary line `t('place.near', { lift })`. The kind label (`t('place.kind.apres-ski')`) is set as visually hidden text so screen readers announce "La Folie Douce Avoriaz, après-ski, near Dromonts 2 (summit)". The icon is decorative (`aria-hidden`). Filtering matches on `name` only.

Alternative considered: keep `id` and add a separate places list or component. Rejected because it duplicates combobox logic and its ARIA handling for no gain.

### 4. `src/places.js`: pure helpers shared by app, validator and test

- `linkDistanceM(place, node)` uses `geo.js:haversineKm`.
- `checkPlaces(places, nodeMap, maxM)` returns a list of problems (missing node, not `lift-base`/`lift-top`, too far, missing `osm`, duplicate id). The validator and `places.test.js` both use it.
- `placeSearchItems(places, nodeMap)` builds the station-input items. A place whose node is missing is left out at runtime, so the app never breaks. The test makes sure this doesn't happen in practice.

It has no DOM dependency, so it can be imported by Node scripts the way `reference.js` is.

### 5. Validation runs inside `npm run validate` and `npm test`

Add a "Places" section to `scripts/validate-network.js` (it already loads the network and `nodeMap`) that reads `data/places.json` and reports each problem from `checkPlaces`. `src/places.test.js` runs `checkPlaces` against the real files and also checks a couple of alias searches through `findRoutes`, matching how `reference.test.js` guards regenerations.

### 6. Same-station message names the station

In the submit handler, the existing `startId === endId` check uses `t('place.sameStation', { a, b, lift })` when either end is a place, and keeps `app.errorSameStation` otherwise. `a`/`b` are the selection labels.

### 7. Labels follow the selection, not the node

Add `selectionLabel(item)`: the flag plus the place name for places, otherwise the current `stationLabel`. It is used by the search summary and the route-search analytics event (which already logs station names, so logging a public venue name is the same kind of data). `lastSearch` keeps the two selections next to the ids.

### 8. Icon

Add `ICONS.apresSki` (a tilted mug or glass) to `src/icons.js`, following the existing convention: 24×24, stroke only, `currentColor`, 2px, round caps and joins. No emoji.

## Risks / Trade-offs

- [OSM positions or venues change (a bar closes or is renamed)] → `osm` ids make each entry easy to re-check. The file is small and hand-maintained, and `_meta` records the date positions were checked.
- [The 550 m limit is loose for most spots] → It is set by the two Morzine village bars, as the user chose. The validator still catches a link pointing at the wrong resort. If later spots should be stricter, a per-place limit can be added without changing the spec's upper bound.
- [Shared `#route` links lose the place name] → Accepted for this first step (see Non-Goals).
- [Three spots share the Pléney base] → Searches between them are blocked with a message that explains why (spec: "Two ends at the same lift station are explained").
- [A regeneration renames a lift node id] → `places.test.js` and the validator fail with the place's name, so it can't ship broken.

## Migration Plan

Additive only. Add `/data/places.json` to `PRECACHE` and bump `CACHE_NAME` in `sw.js` so installed copies pick it up. To roll back, revert the change. No stored state depends on it.

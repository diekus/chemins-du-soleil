# Tasks

## 1. Data and checks

- [x] 1.1 Create `data/places.json` with `_meta` (scope, `schema_version: "1"`, `max_link_m: 550`, positions checked against OSM on 2026-12-24) and the five places from design.md §2 (id, name, `kind: "apres-ski"`, `osm`, lat, lon, node). Verify it parses with `node -e "JSON.parse(require('fs').readFileSync('data/places.json'))"`
- [x] 1.2 Add `src/places.js` with `linkDistanceM`, `checkPlaces` and `placeSearchItems` (design.md §3–4, no DOM use). Verify with unit tests in `src/places.test.js` that use made-up fixtures: missing node, junction/village node, distance over the limit, missing `osm`, duplicate id, and a valid place each give the expected result
- [x] 1.3 In `src/places.test.js`, run `checkPlaces` against the real `data/places.json` + `data/network.json` and assert that there are no problems. Also assert that `findRoutes` from `lift_446569623_base` (Ardent base) to the Folie Douce node returns at least one route. Verify `npm test` passes
- [x] 1.4 Add a "Places" section to `scripts/validate-network.js` that loads `data/places.json` and reports each `checkPlaces` problem through `fail()`. Verify `npm run validate` passes, and that temporarily pointing one place at a junction id makes it fail with the place's name (then revert)

## 2. Search UI

- [x] 2.1 Add `ICONS.apresSki` to `src/icons.js`, following the icon convention (24×24, stroke only, `currentColor`, 2px, round caps and joins). Verify by viewing it next to the existing icons in the running app, in light and dark mode
- [x] 2.2 Update `<station-input>`: items carry `key`/`nodeId`, `data-id` uses `key`, `value` returns `nodeId`, there is a new `selection` getter, and place options render the icon (`aria-hidden`), the name, a visually hidden kind label and a "near {lift}" secondary line. Style the secondary line in `css/components.css` (smaller, muted) so it still meets AA contrast in light and dark mode. Verify by hand in `npx serve .`: typing "folie" lists the place, arrow keys and Enter select it, and VoiceOver announces the name, "après-ski" and the lift
- [x] 2.3 Add locale keys `place.kind.apres-ski`, `place.near` (`{lift}`) and `place.sameStation` (`{a}`, `{b}`, `{lift}`) to all five `locale/*.json`. Verify `npm run validate` (locale parity) passes

## 3. App wiring

- [x] 3.1 In `app.js:init()`, fetch `data/places.json` next to `network.json`, build lift and village items with `key = nodeId = id`, append `placeSearchItems(...)`, and give the list to both inputs. If places fail to load, the app keeps working with lifts and villages only. Verify by hand that "Happy Hours" → "Bar Robinson" returns the same routes as "Ardent (base)" → "Pléney (base)"
- [x] 3.2 Add `selectionLabel()` and use it for the search summary and the route-search analytics label. Keep both selections in `lastSearch`. Verify by hand that the summary bar reads "🇫🇷 Happy Hours → 🇫🇷 Bar Robinson"
- [x] 3.3 Use `place.sameStation` when start and destination resolve to the same node and either end is a place, and keep `app.errorSameStation` otherwise. Verify by hand that "Bar Robinson" → "Le Tremplin" and "Happy Hours" → "Ardent (base)" each show the new message naming the lift, and that lift → same lift still shows the old one
- [x] 3.4 Add `/data/places.json` to `PRECACHE` in `sw.js` and bump `CACHE_NAME`. Verify that after one online load, reloading with DevTools set to offline still offers places in the search

## 4. Docs and follow-up

- [x] 4.1 Update `CLAUDE.md`: describe `data/places.json` in the Data section (hand-maintained, OSM-sourced, linked node within 550 m, checked by the validator and tests), list `places.js` under Shared modules, and say that `<station-input>` items separate the option key from the routed node. Verify by reading the updated sections
- [x] 4.2 Update `openspec/backlog.md`: narrow "Points of interest as start and destination" to what is left (other kinds of place, map/reference display, place names in shared links) and add "L'Express (Avoriaz): no checkable position yet". Verify by reading the backlog

## 5. Integration check

- [x] 5.1 Run `npm test`, `npm run validate` and `npm run smoke`, and check each spec scenario in `specs/points-of-interest/spec.md` once in the running app (search, option content, a French locale check, routing with a place at each end, the same-station message, offline). Verify all commands exit 0 and every scenario behaves as specified

## Workflow follow-up

- Archive the change once implemented and reviewed (`/openspec-archive-change`).

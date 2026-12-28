# Proposal

## Why

The route map never follows the skier. After zooming in and skiing on, the live dot moves off-screen, and finding it again means dragging a map with gloves on. The dot is also moved onto the nearest point of the route line, so it can sit hundreds of metres from where the user really is.

## What Changes

- A button on the route map centres it on the user and keeps following them. Tapping it again, dragging the map or moving it with the arrow keys stops following.
- Following survives anything that redraws the map (resizing, rotating or folding the phone, closing and reopening the panel), a phone lock and a language change. It ends when another route or search is opened.
- When there is no position, a short message on the map says that it is being found or that location is off.
- The live dot shows the user's real position, on or off the route. Progress along the route is still measured from the nearest point on it.
- The map still opens showing the whole route.
- The compass button grows from 40 to 48 px to match the new button beside it, for use with gloves.

Out of scope: opening the map already centred, arrows or directions back to the route, and showing GPS accuracy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `live-route-tracking`: adds following the user on the map, its messages, and showing the real position.

## Impact

- `src/route-tracking.js` (passes on the real position) and its tests.
- `src/components/route-detail.js`, `css/components.css`, `src/icons.js`, `locale/*.json` (two short texts).
- `data/changelog.json`, `sw.js` (`CACHE_NAME`), `CLAUDE.md`, `openspec/backlog.md` (item removed).
- No new dependencies, and the position still never leaves the device.

# Tasks

## 1. Position

- [x] 1.1 In `src/route-tracking.js`, add the real `position` to emitted results, including out-of-date ones; verify with new tests in `src/route-tracking.test.js` for a position off the route line and after `resume()`
- [x] 1.2 In `src/components/route-detail.js`, draw the marker at `position` at any distance and update related comments; verify in the browser beside the route and more than 1.5 km away

## 2. Follow button

- [x] 2.1 Add `ICONS.locate`, `detail.followPosition` and `detail.turnOnLocation` in all five locales; verify `npm run validate` exits 0
- [x] 2.2 Add the button and message to the map card and style them, with the compass beside the button and both at 48 px; verify nothing overlaps at 390 px, on the small map, at 1280 × 600, at 200% text size and in both themes
- [x] 2.3 Implement following, stopping, zoom handling, messages and restoring after a rebuild as in design.md, and set `trackResize: false`; verify every follow scenario in the spec in the browser
- [x] 2.4 Update CLAUDE.md and remove the item from `openspec/backlog.md`; verify the text matches the code

## 3. Release

- [x] 3.1 Add a changelog entry in all five languages and bump `CACHE_NAME`; verify `npm test` passes

## 4. Integration check

- [x] 4.1 Check compass mode with emulated orientation, wide and both half-open layouts, a phone lock, and reduced motion; verify the console has no errors

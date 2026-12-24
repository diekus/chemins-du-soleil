# Tasks

## 1. Make `hidden` reliable

- [x] 1.1 Add `[hidden] { display: none !important; }` to the reset in `css/base.css`, with a short comment saying why `!important` is needed. Verify at 1280px that after showing a route with a map, `getComputedStyle(document.querySelector('#view-routes')).display` is `none` on Home, Resorts, Alerts and Settings.
- [x] 1.2 Add `src/hidden-attribute.test.js`, which reads `css/base.css` and asserts the global `[hidden]` rule sets `display: none !important`. Verify it passes, and fails when the rule is temporarily removed.
- [x] 1.3 Add a line to "CSS architecture" in `CLAUDE.md`: `hidden` always wins through the global rule in `base.css`, so new components need no `[hidden]` rule of their own. Verify it matches the code.

## 2. Check in the browser

- [x] 2.1 At 1280px and 390px, open a route, visit each other tab and return to Routes. Verify each tab shows only its own content, focus on Settings never reaches a route control, and on return the map fills its column with tiles drawn.
- [x] 2.2 With no remembered search, open `#route?from=nope&to=nada&max=blue`, then Home, then Routes. Verify only the empty state shows, at both widths.
- [x] 2.3 Verify elements that toggle `hidden` still appear and disappear: station suggestions, the "What's new" card, the location prompt, the Meet up incoming card (from a `#meet?…` link) and the name filter on `reference.html`.
- [x] 2.4 Emulate both folded postures in DevTools. Verify the Routes tab keeps its pinned layout and the other tabs show none of it.

## 3. Release

- [x] 3.1 Add an entry at the top of `data/changelog.json` in en/fr/es/it/nl, saying that on wide screens the map and route no longer stay visible on other tabs, and bump `CACHE_NAME` in `sw.js`. Verify `npm test` passes and `npm run validate` exits 0.

## Workflow follow-up

- Archive the change once reviewed, so the new requirements merge into `openspec/specs/routes-section/spec.md`.

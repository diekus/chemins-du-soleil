# Tasks

## 1. Search summary

- [x] 1.1 Add `routes.summaryMax` and `routes.summaryPrefer` to all five `locale/*.json` files with the wording in design.md; verify `npm run validate` exits 0
- [x] 1.2 Add `ICONS.arrowRight` to `src/icons.js` following the icon convention (24×24, stroke-only, `currentColor`); verify it renders in light and dark themes
- [x] 1.3 In `src/components/route-detail.js`, add a `search` setter (`{ from, to, max }`) and a summary template: an `<h2>` with the two names, arrow and From/To `aria-label`, then the maximum and optional preference with their dots, skipping difficulties that aren't own keys of `DIFFICULTY_NAME_KEY`, and "Shared location" as destination when `meetPoint` is set. Set `search` in `showRoutes()` in `src/app.js` before `routes`; verify the summary text for `#route?from=morzine-village&to=champery&max=red&pref=blue&i=0`, without `pref`, and with `max=<b>x</b>` (that part is left out)
- [x] 1.4 Always render `.detail-route-header` when routes are found, with the summary first and the tablist only for two or more routes; render the summary without that wrapper above the "no route" message, and not at all for "route not found" or while loading; verify each of these states in the browser, that arrow keys still switch route tabs, and that the summary follows a language change

## 2. Layout

- [x] 2.1 Style the summary in `css/components.css` (two compact lines, names wrap, no sideways scrolling); verify at 390 px with the two longest station names, at 200% text size, and at 1280 × 800 and 1280 × 600 that the map and graph still fill the height with no page scrollbar
- [x] 2.2 In `css/foldable.css`, limit the summary to single lines with an ellipsis and set `--route-header-h` from the summary height in `rem`, plus the tabs' 49px when `.detail-route-tabs` is present, updating the comment there; verify with Chrome DevTools' foldable emulation in both postures, with one route and with three, that the header covers neither the map nor the first step

## 3. Release

- [x] 3.1 Add an entry at the top of `data/changelog.json` in all five languages and bump `CACHE_NAME` in `sw.js`; verify `npm test` passes
- [x] 3.2 Update CLAUDE.md's Routes bullet, `<route-detail>` row and foldable section to describe the summary in the header; verify the text matches the implementation

## 4. Integration check

- [x] 4.1 Serve the app and check the whole flow at 390 px and 1280 px in both themes: search from Home, switch route tabs (summary unchanged), leave and return through the tab bar, open a shared link in a fresh tab, open a Meet up route link (`mlat`/`mlon`), and go offline; verify the summary is correct each time and the console shows no errors

# Tasks

## 1. Wake detection

- [x] 1.1 Add `src/wake.js` with `onWake(callback)` as in design decision 2, plus `src/wake.test.js`; verify `npm test` covers hidden then visible, `pagehide` then `pageshow`, both events firing on one return (one callback), and the initial `pageshow` (no callback)

## 2. Route tracker

- [x] 2.1 Move the GPS watch from `src/app.js` into `src/route-tracking.js` with `start`, `stop` and the existing accuracy and error handling; verify with `src/route-tracking.test.js` using a fake geolocation, and confirm a route still tracks in the browser
- [x] 2.2 Add `resume()` as in design decisions 1, 3 and 4; verify tests cover a stale re-emit, a fresh fix clearing it, a poor fix and a timeout leaving it stale, `'waiting'` and `'denied'` before sleep, denial after wake, no active route, and a late callback from the old watch being ignored
- [x] 2.3 Call `resume()` from `onWake()` in `src/app.js`; verify in the browser that hiding and showing the tab with a route open issues a new watch and leaves zoom, map size and scroll unchanged

## 3. Out-of-date position UI

- [x] 3.1 Add `detail.updatingPosition` to all five `locale/*.json` files; verify `npm run validate-locales` passes
- [x] 3.2 Handle `stale` in `<route-detail>` for the marker, progress dot and status text, with dimmed styles in `css/components.css`; verify in light and dark themes, with the map both shown and hidden offline, and with a last position that was off the route

## 4. Conditions refresh

- [x] 4.1 On wake, refresh the selected resort's weather and avalanche readings when the last attempt was over 15 minutes ago, with the age check as a small tested function; verify `npm test` covers old, recent and no resort, and that the browser shows no loading state and keeps the old reading and its time when offline

## 5. Release and documentation

- [x] 5.1 Add both new modules to `PRECACHE` in `sw.js` and bump `CACHE_NAME`; verify the app loads and opens a route offline after the new service worker activates
- [x] 5.2 Document wake handling and the new modules in `CLAUDE.md`; verify the names match the code

## 6. Device checks

- [ ] 6.1 On an iPhone, in Safari and as an installed app: open a route, lock, move at least 200 m, unlock; verify the dot dims, then moves to the correct position and keeps updating
- [ ] 6.2 Repeat 6.1 on an Android phone in Chrome and as an installed app

# Tasks

## 1. Tell "no record" apart from a failed request

- [ ] 1.1 Make `fetchOpenPiste()` in `src/conditions.js` resolve to `null` on a 404 and keep throwing on network errors and other non-OK statuses. Verify with new tests in `src/conditions.test.js` (stubbed `fetch`: 200, 404, 502, network rejection) and confirm `readAvalanche(null)` gives `{ avalanche: null }`.

## 2. Pure fallback logic

- [ ] 2.1 Create `src/alerts-cache.js` with `isStale()`, `usableReading()`, `mergeReading()`, `mergeResults()` and `buildAlertsOverview()`, plus `AVALANCHE_STALE_MS` (24 h), `CAUTION_STALE_MS` (3 h), `AVALANCHE_EXPIRE_MS` (72 h) and `WEATHER_EXPIRE_MS` (12 h), as in design.md decisions 2–3. Verify with `src/alerts-cache.test.js`, covering each `alerts-offline-fallback` scenario: no record clears; failure keeps; every request fails, nothing changes; level 3→1 drops out of alerts; mixed results; failed with nothing stored; 30 h avalanche is stale and 2 h is not; 4 h caution is stale; 80 h avalanche and 14 h weather are not shown; 30 h avalanche still shown.
- [ ] 2.2 Add `readStore()`/`writeStore()` to `src/alerts-cache.js`, taking the storage as a parameter. Verify with tests using a fake storage: invalid JSON, a missing `resorts` object, an unknown `version`, and a `getItem` that throws all read as an empty store; a `setItem` that throws (quota) doesn't throw out of `writeStore()`.
- [ ] 2.3 Test lost updates: start from one store, take an Alerts result (Avoriaz failed) and a Resorts result (Avoriaz level 1), and apply them through read → `mergeResults()` → write, in the opposite order to the one they started in. Verify that Avoriaz ends up at the new level 1 either way.
- [ ] 2.4 Run `npm test` and confirm every test passes, the new ones included.

## 3. Wire up the Alerts overview

- [ ] 3.1 In `src/app.js`, make `loadResortAlertData()` report `{ ok }` for weather and for avalanche, and add `updatedAt` to weather readings. Rebuild `loadAlertsOverview()` so that once its requests have settled it does `readStore()` → `mergeResults()` → `writeStore()` → `buildAlertsOverview()` in one synchronous step, with no `await` between the read and the write. Remove the unreachable `try/catch` fallback. Verify in the browser: with DevTools offline after one online load, the Alerts tab stays and shows the earlier warnings with their original times. With `localStorage.setItem` stubbed to throw, the Alerts tab still shows the fresh readings.
- [ ] 3.2 Remove the old `cds:alerts-overview` and `cds:resorts-overview` keys inside `initLocation()`, after the `PRIOR_USE` snapshot, with a comment explaining why the order matters. Verify with a test in `src/release-notes.test.js` that a storage holding only `cds:alerts-overview` counts as prior use. In the browser, starting from a storage holding only that key, confirm that this release's What's new card appears.
- [ ] 3.3 Update `<avalanche-banner>` for `stale` items (`warning-banner--stale`, `alerts.lastKnown` provenance, level colour kept) and add a provenance line to `<weather-caution-list>` groups. Add the muted style to `css/components.css` in both light and dark themes. Verify by editing a stored `updatedAt` to over 24 h old (or a weather reading to over 3 h old) in DevTools and reloading offline.
- [ ] 3.4 Add `alerts.lastKnown` to all five `locale/*.json` files and update the JSDoc of the changed components. Verify with `npm run validate`.

## 4. Resorts overview

- [ ] 4.1 Rebuild `loadResortSummary()`/`loadResortsOverview()` on the same store, with the same synchronous read → merge → write step and `usableReading()` for expiry, and make `<resort-conditions-list>` show `common.updated` for a source that came from the store. Verify in the browser: block `api.open-meteo.com` for one load after an online load; affected resorts show stored weather with their age, and a resort with nothing stored, or weather over 12 h old, shows "unavailable".

## 5. Refresh on wake

- [ ] 5.1 Record `alertsAttemptedAt`, add a quiet (no skeleton) mode and an in-flight guard to `loadAlertsOverview()`, and call it from `onWake` when `conditionsRefreshDue()` says so. Replace the comment above `onWake` explaining why it doesn't refresh. Verify the `live-conditions-refresh` delta scenarios in the browser: hide and show the tab with a backdated `alertsAttemptedAt` (refresh, no skeleton), a recent one (no request), and offline (warnings stay).

## 6. Release and docs

- [ ] 6.1 Add a `data/changelog.json` entry in all five languages ("Avalanche warnings stay visible without signal…") and bump `CACHE_NAME` in `sw.js`. Verify with `npm test` (`release-notes.test.js`).
- [ ] 6.2 Update `CLAUDE.md` ("Waking after a phone lock" no longer says the Alerts overview isn't refreshed; mention the shared readings store under Live conditions). Verify by reading it.
- [ ] 6.3 Final check: `npm test` and `npm run validate` pass, and `openspec validate fix-alerts-offline-fallback --strict` passes.

## Workflow follow-up

- Archive the change after review and merge, which creates `openspec/specs/alerts-offline-fallback/spec.md` and adds the new requirement to `live-conditions-refresh`.

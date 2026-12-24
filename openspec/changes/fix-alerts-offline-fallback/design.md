# Design

## Context

See proposal.md (Why). Current state in `src/app.js`:

- `loadResortAlertData()` and `loadResortSummary()` each fetch Open-Meteo weather and the open-piste record for one resort. They use `.catch(() => null)` and `.catch(() => ({}))`, so `Promise.all` never rejects, and the `catch` blocks in `loadAlertsOverview()` and `loadResortsOverview()` that fall back to the cache can never run.
- `cds:alerts-overview` caches only what has already been filtered (resorts at level ≥ 2, resorts with cautions). Because of that, a fallback resort by resort isn't possible.
- `fetchOpenPiste()` throws on any non-OK status. The proxy passes on open-piste's 404 for a resort it has no record for, and returns its own 502 when the upstream fails.
- Avalanche readings get `updatedAt: Date.now()` when they are received. Weather readings and cautions have no timestamp on these paths.
- `onWake()` refreshes the selected resort through `conditionsRefreshDue()` and deliberately skips the Alerts overview.

## Goals / Non-Goals

**Goals:**
- Keep the fallback logic pure and covered by unit tests in Node, with no DOM or `localStorage`.
- Share one store of readings between the Alerts and Resorts overviews, so they never disagree about a resort's last real reading.

**Non-Goals:**
- Sharing the network requests themselves between the two overviews. Each still fetches separately.
- Judging how old open-piste's own bulletin is. "Updated" means when the app received the reading, as it does today.
- Changing the selected resort's weather card, which `live-conditions-refresh` already covers.
- Any change to the proxy.

## Decisions

### 1. `fetchOpenPiste()` returns `null` for "no record" and throws for everything else
A 404 resolves to `null`. Network errors, other non-OK statuses and the proxy's 502 still throw. `readAvalanche(null)` already gives `{ avalanche: null }`, because it uses optional chaining.
*Alternative*: return a `{ status }` object. It's more general, but every caller would change, and "no record" is the only case that needs telling apart.

### 2. One store of readings per resort: `cds:resort-readings`
```
{ version: 1,
  resorts: { [slug]: { avalanche: { level, updatedAt } | null,
                       weather:   { ...fetchWeather(), updatedAt } | null } } }
```
Avalanche and weather are stored separately because they fail separately (different hosts). Weather cautions are **not** stored. They are worked out from the stored weather when the overview is drawn, so each caution's age is simply `weather.updatedAt`, and cautions stay translatable.
*Alternative*: keep two caches, one per overview. That would duplicate the merge logic and let the two tabs disagree.
The old `cds:alerts-overview` and `cds:resorts-overview` keys are removed when the app loads. Their contents can't be merged resort by resort, so they're dropped rather than migrated. The removal MUST run **after** the `PRIOR_USE = hasPriorUse()` snapshot in `app.js`. For a user who never picked a resort, `cds:alerts-overview` can be their only `cds:` key, and deleting it first would turn them into a "first-time" user who never sees this release's What's new card. The removal sits in `initLocation()` (which runs after the snapshot), next to the first store access, and a test in `src/release-notes.test.js` pins that a storage holding only `cds:alerts-overview` counts as prior use.

**Reading and writing safely.** `readStore(storage)` and `writeStore(storage, store)` in `alerts-cache.js` wrap every `localStorage` access:
- A failed read, invalid JSON, a missing `resorts` object or any `version` other than 1 gives an empty store.
- A failed write (quota, Safari private mode) is caught and logged. The caller still draws the fresh readings.

This replaces the `try/catch` the old code had for the cache, so no storage error can leave an overview on its loading skeleton.

**No lost updates between loaders.** The Alerts load, the Resorts load and the wake refresh can overlap, and each finishes its requests at a different time. A loader never writes back the copy of the store it started with. Once its own requests have settled, it does read store → `mergeResults(store, results, now)` → write store → draw, all in one synchronous step with no `await` in between. JavaScript runs one task at a time, so no other loader's write can land between that read and that write, and it only changes the sources its own requests succeeded for (or that came back as no data). A newer reading saved by another loader in the meantime is kept.
*Alternative*: store each resort under its own key. It narrows the window but doesn't close it (one key still holds both avalanche and weather), and it spreads the store over 13 keys.

### 3. A new pure module, `src/alerts-cache.js`
- `mergeReading(stored, fresh, now)`: for each source (avalanche or weather), `fresh` is either `{ ok: true, value }` (where `value` may be `null`, meaning no data, which clears the stored value) or `{ ok: false }` (failed, which keeps the stored value). Returns the new stored entry plus a `fromStore` flag for each source.
- `mergeResults(store, results, now)`: applies `mergeReading()` to each resort in `results` and returns the new store. Resorts not in `results` are left as they are.
- `usableReading(reading, expireMs, now)`: returns `null` for a stored reading older than its expiry (`AVALANCHE_EXPIRE_MS = 72 h`, `WEATHER_EXPIRE_MS = 12 h`), otherwise the reading. Applied whenever a stored reading is used on either tab, so an expired reading behaves exactly like "nothing stored". It stays in the store until a later successful request replaces it. That's harmless, because it's never shown again.
- `buildAlertsOverview(entries, now)`: drops expired readings, filters to level ≥ `ALERT_RISK_THRESHOLD`, sorts by level, works out cautions, and marks `stale` on each item using `AVALANCHE_STALE_MS = 24 h` and `CAUTION_STALE_MS = 3 h`.
- `isStale(updatedAt, maxAgeMs, now)`: shared by both.
- `readStore()` / `writeStore()`: see decision 2.

`app.js` keeps the fetching and wiring. `loadResortAlertData()` and `loadResortSummary()` now report `{ ok }` for each source instead of swallowing errors. The overview is always drawn from the merged entries, so the old `try/catch` fallback is removed.

### 4. Showing it
- `<avalanche-banner>`: an item with `stale: true` gets the `warning-banner--stale` class (muted text, `[data-level]` colour kept) and the provenance line `alerts.lastKnown` ("Last known · updated {time}") instead of `common.updated`.
- `<weather-caution-list>`: each resort's group gets a provenance line, `common.updated` or `alerts.lastKnown` when stale. Cautions have none today.
- `<resort-conditions-list>`: when a source came from the store, the resort's row shows `common.updated` with its age. Live rows look the same as today.
- The Alerts tab is offered whenever there is at least one warning or caution to show, stale ones included.
- First load with no signal and nothing stored: as today, "No avalanche data available", and the tab isn't offered.

### 5. Wake refresh
`app.js` records `alertsAttemptedAt` when `loadAlertsOverview()` starts. `onWake` calls it when `conditionsRefreshDue(alertsAttemptedAt, now)` is true, with a `quiet` option that skips setting the elements back to `undefined`, so no loading skeleton appears. An in-flight guard stops a wake refresh from overlapping the first load. The comment in `app.js` explaining why the Alerts overview isn't refreshed on wake is replaced.

## Risks / Trade-offs

- [A warning that has since been lifted can stay visible while offline] → This is what was decided: it shows its age, and after 24 h it's marked "Last known". Hiding a real warning is the worse failure, within the bulletin's useful life. After 72 h (12 h for weather) it stops being shown, so a months-old warning can't keep bringing up the Alerts tab.
- [After the cut-off, a skier offline for days sees no warning at all] → Accepted. A bulletin that old describes conditions that no longer hold, and the app never presents data it can't stand behind.
- [Proxy misconfiguration returning 404 for a covered resort would clear its stored reading] → `npm test` already checks that the proxy's `SLUGS` match `data/resorts.json`, which covers this.
- [The proxy is deployed separately, so its status codes could change] → Decision 1 relies only on 404 versus everything else, which the proxy's tests pin (`an upstream 404 passes through`).
- [Users with only the old cache keys lose their cached alerts once, on upgrade] → Acceptable. The next successful load fills the new store.

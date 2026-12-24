# Proposal

## Why

When a request fails, the Alerts overview treats it as "no data". Its fallback to cached data is never reached. If the app opens with no signal, which is common on the mountain, the Alerts tab disappears and the cached avalanche warnings are overwritten with an empty list. A skier then sees no warning exactly when they can't get a new one. The Resorts tab has the same flaw. Because of it, the Alerts overview is also never refreshed on wake.

## What Changes

- **Tell a failed request apart from real "no data"**, resort by resort:
  - A 404 from the open-piste proxy (no record for that resort), or a record with no avalanche risk, is real "no data".
  - A network error, a 5xx, or the proxy's own error response is a failed request.
- **Keep each resort's last real reading.** Every resort's last successful avalanche and weather result is cached. A resort's entry is replaced only when its own request succeeds. Which resorts count as an alert is decided when the overview is drawn, not when it is cached.
- **Fall back resort by resort.** If a resort's request fails, the overview uses that resort's cached reading with its original update time. Resorts whose requests succeeded show their new readings as usual.
- **Mark readings that are out of date.** A cached avalanche warning older than 24 hours, or a cached weather caution older than 3 hours, is shown as "Last known" with its age, and in a muted style. The avalanche danger colour stays. Weather cautions get an update time, which they don't have today.
- **Stop showing very old readings.** A stored reading older than 72 hours (avalanche) or 12 hours (weather) is no longer shown on either tab, as if nothing were stored.
- **Survive storage problems.** Damaged or unreadable stored readings count as empty, and a failed save never stops fresh readings from showing.
- **Resorts tab**: the same resort-by-resort fallback. A resort whose reading comes from the cache shows its age instead of looking live.
- **Refresh on wake**: the Alerts overview now refreshes when the app wakes, with the same 15-minute rule as the selected resort's readings. It keeps showing the current warnings while it refreshes.
- Add a Changelog entry and bump `CACHE_NAME`.

## Capabilities

### New Capabilities
- `alerts-offline-fallback`: how the Alerts and Resorts overviews handle failed requests. Covers telling a failure from no data, keeping the last real reading per resort, and marking readings that are out of date.

### Modified Capabilities
- `live-conditions-refresh`: on wake, the Alerts overview also refreshes after 15 minutes, not only the selected resort's readings.

## Impact

- **Changed**:
  - `src/conditions.js`: tell a 404 (no record) apart from a failed request;
  - `src/app.js`: `loadAlertsOverview`/`loadResortAlertData`, `loadResortsOverview`/`loadResortSummary`, the cache format, and the `onWake` handler;
  - `src/components/avalanche-banner.js`, `src/components/weather-caution-list.js`, `src/components/resort-conditions-list.js`: show age and the "Last known" state;
  - `css/components.css`: the muted out-of-date style;
  - `locale/{en,fr,es,it,nl}.json`: the "Last known" label;
  - `data/changelog.json`, `sw.js` (`CACHE_NAME`).
- **Tests**: new unit tests for the fallback logic (for example in a new `src/alerts-cache.js` with `src/alerts-cache.test.js`), plus `src/conditions.test.js`.
- **Storage**: the `cds:alerts-overview` and `cds:resorts-overview` caches are replaced by one shared `cds:resort-readings` store. The old keys are removed, not migrated.
- No changes to the open-piste proxy.

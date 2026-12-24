# Proposal

## Why

Skiers open a route, lock the phone, ski, then unlock it to check where they are. The page was suspended while locked and nothing in the app reacts to it waking, so the map marker and progress dot still show the old position as if it were live. On a mountain, a wrong position that looks current is worse than no position.

## What Changes

- When the app becomes visible again with a route open, it immediately requests a new position and resumes live tracking.
- The route page stays exactly as the user left it (map view, map size, scroll position); only the marker, progress and status text update.
- Until a new position arrives, the last known one is shown as visibly out of date, with an "Updating position…" status. This is a new string in all five languages.
- Weather and avalanche readings for the selected resort refresh on wake when they are more than 15 minutes old.

Out of scope:

- Tracking while the phone is locked. Web apps cannot read location in the background.
- Keeping the screen awake.
- Restoring map size, zoom and compass mode when the operating system has discarded the page and it reloads. The route itself already comes back from the URL.
- Refreshing the Alerts and Resorts overviews on wake (see design.md).

## Capabilities

### New Capabilities

- `live-route-tracking`: showing the user's live position and progress on an open route, including what happens when the app sleeps and wakes.
- `live-conditions-refresh`: when the selected resort's live weather and avalanche readings are refreshed, and what is shown if a refresh fails.

### Modified Capabilities

None.

## Impact

- `src/app.js`: GPS watch code moves out; wake handling and conditions refresh are wired in.
- New `src/route-tracking.js` and `src/wake.js`, with unit tests.
- `src/components/route-detail.js`, `css/components.css`: out-of-date position state.
- `locale/*.json`: one new string.
- `sw.js`: precache the new modules and bump `CACHE_NAME`.
- No new dependencies or external services.

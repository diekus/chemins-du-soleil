# Proposal

## Why

On Android, in the installed app, a skier who opens a route, locks the phone, skis and unlocks it still sees the old position, shown as if it were live. An earlier change (`2026-12-24-resume-live-position-on-wake`) was meant to fix this and is live, but its checks on real phones were never done, and it trusts any position the phone delivers after unlocking, however old.

## What Changes

- After unlocking, a position the phone measured earlier no longer counts as new. The dot stays dimmed with "Updating position…" until a current position arrives.
- A position is never shown as live for more than about 45 seconds without a new one. After that it is dimmed the same way, whether or not the phone was locked.
- When location updates stop arriving while a route is on screen, the app restarts them by itself, without the user leaving and reopening the route.
- The fix is only done once it has been checked on a real Android phone, in the installed app.

Out of scope:

- Tracking while the phone is locked. Web apps cannot read location in the background.
- Moving the map to follow the user (already in `openspec/backlog.md`).
- Restoring the route when Android has closed the app completely and it opens on Home. The Routes tab still reopens the last search.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `live-route-tracking`: positions measured before the unlock are not accepted as new, a position that stops being updated is shown as out of date at any time, and tracking restarts itself when updates stop.

## Impact

- `src/route-tracking.js` and `src/route-tracking.test.js`: the fix itself.
- `src/app.js`: passes page visibility to the tracker.
- `src/components/route-detail.js`: comments only; it already draws the out-of-date state.
- `data/changelog.json`, `sw.js` (`CACHE_NAME`), `CLAUDE.md`: release entry, cache bump, documentation.
- No new text in the locale files, no new dependencies.

# Design

## Context

See proposal.md for motivation. Current behaviour:

- `startRouteTracking()` in `src/app.js` starts one `watchPosition()` when a route opens. No code handles `visibilitychange` or `pageshow`.
- Fixes with accuracy worse than 100 m are dropped, and timeouts are ignored, so the previous position stays up unmarked.
- `<route-detail>` already updates in place through its `progress` setter. Its `route` setter re-renders everything and resets map size, so it must not be used on wake.
- `app.js` cannot be unit tested because it touches the DOM on import. Tests are plain `node --test` with no DOM library.

## Goals / Non-Goals

**Goals:**

- Recover whether or not the suspended watch comes back by itself.
- Keep tracking and wake logic testable without a browser.

**Non-Goals:**

- Panning the map to follow the user. It does not do this today.
- Changing how positions are matched to the route.

## Decisions

### 1. Restart the watch on wake

On wake, call `clearWatch()` and then `watchPosition()` with `maximumAge: 0`.

A suspended watch may resume slowly or not at all, and this varies by browser. Restarting is cheap and does not depend on that behaviour. The alternatives were trusting the old watch, which is the bug, or adding a one-off `getCurrentPosition()`, which gives one fix but leaves a possibly dead watch.

### 2. One wake signal, in `src/wake.js`

`onWake(callback)` records when the page is hidden (`visibilitychange` to hidden, or `pagehide`) and calls back once on the next `visibilitychange` to visible or `pageshow`. Browsers can fire both on return; the recorded flag prevents a double restart. The initial `pageshow` on load is ignored because the page was never hidden. `document` and `window` are injectable for tests.

Polling with a timer was rejected: it wastes battery and timers are suspended too.

### 3. Move tracking to `src/route-tracking.js`

`createRouteTracker({ geolocation, onProgress })` exposes `start(points)`, `stop()` and `resume()`, and owns the watch id, route points and last state. `resume()` does nothing when no route is active. Callbacks from a watch that has been replaced or stopped are ignored, so a late old fix cannot clear the out-of-date state.

### 4. Out-of-date is a flag on the existing progress value

On `resume()`, a last known position is re-emitted as `{ ...last, stale: true }`. The next usable fix is emitted without the flag. A `'waiting'` state stays `'waiting'`, and `'denied'` stays until a fix proves access is back.

`<route-detail>` toggles a modifier class on the marker and dot, and shows `detail.updatingPosition`. The status text means the state is not conveyed by appearance alone, and it is announced through the existing live region. If the last position was off the route there is no marker to dim, so only the text changes.

Hiding the dot was rejected because it feels like a restart. Leaving it unchanged was rejected because it presents an old position as current.

The state applies after every wake, however short. A time threshold would add a case where an old position looks live.

### 5. Refresh only the selected resort's conditions

`app.js` remembers the selected resort and the last attempt time, and on wake calls the existing `loadConditions()`. This skips the reset to a loading state in `onResortResolved()`. Both loaders already fall back to the cached reading with its original time. Timing by attempt rather than success avoids repeated requests when each unlock has no signal.

The Alerts overview is excluded on purpose. `loadResortAlertData()` turns each failed request into "no data", so refreshing with no signal would clear real warnings and hide the Alerts tab. That needs its own fix first.

## Risks / Trade-offs

- [iOS may behave differently in Safari and as an installed app] → Test both on a real iPhone; unit tests cannot cover this.
- [A browser may return a cached fix despite `maximumAge: 0`] → Check during device testing by locking, moving at least 200 m, then unlocking.
- [Restarting could prompt for permission again if access was granted only once] → Check on device. The prompt is acceptable, since tracking could not continue without it.
- [The dot dims briefly after very short locks] → Accepted; it clears with the first fix.
- [Users on the old cached app shell do not get the fix] → Bump `CACHE_NAME` and precache both new modules.

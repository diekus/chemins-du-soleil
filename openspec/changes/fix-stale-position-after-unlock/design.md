# Design

## Context

See proposal.md for motivation. What the code does today:

- `wake.js` calls `routeTracker.resume()`, which re-emits the last position with `stale: true` and restarts `watchPosition()` with `maximumAge: 0`.
- The next fix with accuracy of 100 m or better clears `stale`. Its `timestamp` is never read, so an old fix delivered on restart makes the old position look live again almost at once.
- After that nothing ages a position. If only poor fixes, timeouts or nothing arrive, the last one stays on screen as live indefinitely.
- If the browser never reports the wake, `resume()` is not called and the position is never marked at all.

The reported symptom (old position, no dimming, no "Updating position…") fits either an old fix being accepted or a missed wake. The design covers both.

Findings on an Android 17 emulator (Chrome 145, browser tab, 2026-12-25), before the fix:

- Normal lock and unlock: `visibilitychange` fired both ways, the position was dimmed for about 7 seconds, then moved correctly. No missed wake.
- A 20-second-old position delivered after the unlock (injected through Android's test location providers): Chrome passed it on despite `maximumAge: 0`, "Updating position…" cleared at once, and the old place showed as live until the next fix. This matches the report.

Whether the user's own phone does the same, in the installed app, has **not** been confirmed (task 1.1).

## Goals / Non-Goals

**Goals:**

- An old position can never look live, whatever the browser does on wake.
- All new logic stays in `createRouteTracker()` and runs under `node --test`.

**Non-Goals:**

- Changing `wake.js`. Decision 2 covers a missed wake without relying on more browser events.
- Changing the 100 m accuracy limit or how positions are matched to the route.

## Decisions

### 1. Check when each fix was measured

A fix is current when `now() - pos.timestamp` is at most 15 seconds. Older ones are ignored, like poor fixes. The rule applies to every fix, not only the first after wake, because a phone may deliver several saved ones.

A phone clock that disagrees with the fix times would otherwise block tracking for good. So an old-looking fix is also accepted when the same watch delivered an earlier old-looking one at least 3 seconds before, by both arrival time and timestamp, and both are equally far behind the clock (within 5 seconds). A steady offset means a wrong clock. Saved fixes delivered together fail this because they arrive together. A fix without a numeric timestamp is accepted.

Rejected: requiring a timestamp later than the last fix shown. A position saved shortly after locking would pass.

### 2. One 5-second check for ageing and recovery

While a route is tracked, a `setInterval` compares times using the wall clock:

- No usable fix for 45 seconds: re-emit the last position with `stale: true`, once.
- No usable position and no live callback for 20 seconds: restart the watch with `maximumAge: 0`. Each restart without a callback doubles the wait (20, 40, 80, then 120 seconds), so a slow GPS start is not interrupted repeatedly. Any success callback, even one too poor to use, shows that the watch is alive and resets the wait. Errors do not.

Timers are suspended with the page, so the first check after a missed wake sees the elapsed time and does both at once. The check does nothing while the page is hidden, and stops on `stop()` and on denied access, so it cannot trigger repeated permission prompts. For the same reason it restarts nothing until a fix or a timeout shows that access is allowed, since the prompt may still be open. `resume()` starts it again and resets the wait.

Old fixes rejected under decision 1 do not count as live callbacks, since a watch that only repeats a saved position needs restarting.

Rejected: polling `getCurrentPosition()`. It would run a second location request beside the watch and use more battery.

### 3. Injected clock, timers and visibility

`createRouteTracker()` gains optional `now`, `setInterval`, `clearInterval` and `isVisible`, defaulting to the real clock and timers and to always visible. `app.js` passes `() => document.visibilityState === 'visible'`. Tests advance a fake clock.

### 4. No interface changes

`<route-detail>` already draws `stale` and has the text in all five languages. Its `routes` and `index` are still never set on wake, so zoom, map size and scroll position are kept.

## Risks / Trade-offs

- [The cause on the user's phone is something else, such as an old app version still open] → Task 1.1 reproduces it on the phone before the fix, and 3.1 repeats the same steps after.
- [A phone that sends nothing while the skier stands still would dim the dot] → The restart at 20 seconds asks for a new fix before the 45-second limit.
- [Restarting uses battery] → Only while a route is visible and updates have stopped, with growing waits.
- [The new position may be outside the visible map] → Unchanged; "Centre on me" is in the backlog.

## Migration Plan

Bump `CACHE_NAME` and add a changelog entry. An app left open keeps running its old code until it is closed and reopened, so close it fully before checking the fix. To roll back, revert the commit and bump `CACHE_NAME` again.

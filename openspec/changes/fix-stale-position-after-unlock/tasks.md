# Tasks

## 1. Reproduce

- [ ] 1.1 On an Android phone with the installed app and remote debugging (`chrome://inspect`), open a route, lock, move at least 200 m, unlock; log `visibilitychange`, `pageshow` and each fix's arrival time, `timestamp` and accuracy, and verify the finding (old fix accepted, missed wake, or other) is recorded in design.md's Context. If it is something else, stop and update the design before group 2

## 2. Tracker

- [x] 2.1 Add the injected clock, timers and visibility to `createRouteTracker()` (design decision 3) and pass visibility from `src/app.js`; verify the existing tests in `src/route-tracking.test.js` pass with a fake clock and timestamped fixes
- [x] 2.2 Ignore old fixes (design decision 1); verify tests cover an old fix after `resume()` staying stale, a current fix clearing it, several saved fixes delivered together, a wrong phone clock, and a missing timestamp
- [x] 2.3 Add the 5-second check (design decision 2); verify tests cover going stale at 45 seconds (emitted once), only poor fixes arriving, restart at 20 seconds, growing waits and their reset, a missed wake after a long gap, and no restart when hidden, stopped or denied
- [x] 2.4 Update the comments on `stale` in `src/route-tracking.js` and `src/components/route-detail.js`, and "Waking after a phone lock" in `CLAUDE.md`; verify they describe the 15, 20 and 45-second rules as coded
- [x] 2.5 Add an entry in all five languages to `data/changelog.json` and bump `CACHE_NAME` in `sw.js`; verify `npm test` and `npm run validate` pass

## 3. Check the result

- [ ] 3.1 Repeat 1.1 with the fix, after fully closing and reopening the app; verify the dot dims with "Updating position…", moves to the correct place, keeps updating while skiing or walking on, and that zoom, map size and scroll position are unchanged
- [x] 3.2 In desktop Chrome with a simulated location, open a route, then stop location updates for a minute; verify the dot dims and recovers when updates return, in light and dark themes

import { projectOntoRoute } from './geo.js';

// Low-accuracy fixes are ignored rather than shown as a jumpy, misleading position.
const MAX_ACCURACY_M = 100;
// Phones can deliver a saved fix first, even with maximumAge: 0 (seen in
// Chrome on Android), so a fix measured longer ago than this isn't current.
const MAX_FIX_AGE_MS = 15_000;
// Without a usable fix for this long, the position is shown as out of date.
const STALE_AFTER_MS = 45_000;
// A silent watch is restarted after this long, doubling up to the maximum so
// a slow GPS start isn't interrupted again and again.
const RESTART_AFTER_MS     = 20_000;
const MAX_RESTART_AFTER_MS = 120_000;
const CHECK_EVERY_MS       = 5_000;
// Telling a wrong phone clock from saved fixes, see isCurrent().
const CLOCK_MIN_GAP_MS   = 3_000;
const CLOCK_TOLERANCE_MS = 5_000;

/**
 * Follows the device's position along one route at a time.
 *
 * onProgress receives 'waiting' (no fix yet), 'denied' (no permission or
 * support), or projectOntoRoute()'s result plus `position`, the device's real
 * { lat, lon } (the result's own is on the route). It carries `stale: true`
 * when it may no longer be where the user is: from resume(), or once no
 * usable fix has arrived for STALE_AFTER_MS, until the next usable fix.
 *
 * The clock, timers and visibility are parameters so tests can control them.
 */
export function createRouteTracker({
  geolocation,
  onProgress,
  isVisible = () => true,
  now = () => Date.now(),
  setInterval = (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval = id => globalThis.clearInterval(id),
}) {
  let points  = null; // null = no route being tracked
  let watchId = null;
  let last    = null;
  let currentWatch = null;
  let timerId = null;
  let usableAt = 0;     // when the last usable fix arrived
  let aliveAt  = 0;     // when the watch last delivered a current fix, or was (re)started
  let restartAfter = RESTART_AFTER_MS;
  // Whether location access is known to be allowed: a restart while the
  // permission prompt is still open could prompt again.
  let allowed = false;

  function emit(progress) {
    last = progress;
    onProgress(progress);
  }

  function markStale() {
    if (last && typeof last === 'object' && !last.stale) emit({ ...last, stale: true });
  }

  function unwatch() {
    if (watchId != null) geolocation.clearWatch(watchId);
    watchId = null;
  }

  /**
   * Whether a fix was measured recently. If the phone's clock is wrong every
   * fix looks old, so an old-looking one also counts when it is as far behind
   * the clock as an earlier one: a steady offset means they're measured live.
   * `watchState` holds that earlier fix.
   */
  function isCurrent(timestamp, watchState) {
    if (typeof timestamp !== 'number') return true;
    const at = now();
    const age = at - timestamp;
    if (age <= MAX_FIX_AGE_MS) return true;

    const ref = watchState.oldFix;
    if (!ref || Math.abs(age - ref.age) > CLOCK_TOLERANCE_MS) {
      watchState.oldFix = { at, age, timestamp };
      return false;
    }
    return at - ref.at >= CLOCK_MIN_GAP_MS && timestamp - ref.timestamp >= CLOCK_MIN_GAP_MS;
  }

  function watch(maximumAge) {
    unwatch();
    aliveAt = now();
    // Identifies this watch, so a late callback from a replaced one is
    // ignored: it could otherwise pass an old position off as a new one.
    const token = currentWatch = { oldFix: null };
    watchId = geolocation.watchPosition(
      pos => {
        if (token !== currentWatch) return;
        allowed = true;
        startChecking();
        if (!isCurrent(pos.timestamp, token)) return;
        aliveAt = now();
        restartAfter = RESTART_AFTER_MS;
        if (pos.coords.accuracy > MAX_ACCURACY_M) return;
        const { latitude: lat, longitude: lon } = pos.coords;
        const result = projectOntoRoute(lat, lon, points);
        if (!result) return;
        usableAt = now();
        emit({ ...result, position: { lat, lon } });
      },
      err => {
        if (token !== currentWatch) return;
        // PERMISSION_DENIED is a real "can't track" state; POSITION_UNAVAILABLE/
        // TIMEOUT are transient blips on the mountain, left to check() below.
        if (err.code === err.PERMISSION_DENIED) {
          allowed = false;
          stopChecking();
          emit('denied');
        } else {
          allowed = true;
        }
      },
      { enableHighAccuracy: true, maximumAge, timeout: 15000 },
    );
  }

  /**
   * Keeps an old position from looking live, and revives a watch that went
   * silent. Compares clock times rather than counting ticks, so it also
   * catches up after a sleep the browser never reported as a wake.
   */
  function check() {
    if (!isVisible()) return;
    const at = now();
    if (at - usableAt >= STALE_AFTER_MS) markStale();
    if (allowed && at - aliveAt >= restartAfter) {
      restartAfter = Math.min(restartAfter * 2, MAX_RESTART_AFTER_MS);
      watch(0);
    }
  }

  function startChecking() {
    timerId ??= setInterval(check, CHECK_EVERY_MS);
  }

  function stopChecking() {
    if (timerId != null) clearInterval(timerId);
    timerId = null;
  }

  return {
    start(routePoints) {
      points = routePoints;
      if (!geolocation) { emit('denied'); return; }
      emit('waiting');
      allowed = false;
      restartAfter = RESTART_AFTER_MS;
      watch(5000);
      startChecking();
    },

    stop() {
      unwatch();
      stopChecking();
      currentWatch = null;
      points = null;
      last   = null;
    },

    /**
     * Call when the page wakes. The watch is restarted because a suspended
     * one isn't guaranteed to recover, and cached positions are refused.
     */
    resume() {
      if (!points || !geolocation) return;
      markStale();
      restartAfter = RESTART_AFTER_MS;
      watch(0);
      startChecking();
    },
  };
}

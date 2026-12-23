import { projectOntoRoute } from './geo.js';

// Low-accuracy fixes are ignored rather than shown as a jumpy, misleading position.
const MAX_ACCURACY_M = 100;

/**
 * Follows the device's position along one route at a time.
 *
 * onProgress receives 'waiting' (no fix yet), 'denied' (no permission or
 * support), or projectOntoRoute()'s result. That result carries `stale: true`
 * from resume() until the next usable fix, because it then describes where
 * the user was before the phone was locked.
 */
export function createRouteTracker({ geolocation, onProgress }) {
  let points  = null; // null = no route being tracked
  let watchId = null;
  let last    = null;
  let currentWatch = null;

  function emit(progress) {
    last = progress;
    onProgress(progress);
  }

  function unwatch() {
    if (watchId != null) geolocation.clearWatch(watchId);
    watchId = null;
  }

  function watch(maximumAge) {
    unwatch();
    // Identifies this watch, so a late callback from a replaced one is
    // ignored: it could otherwise pass an old position off as a new one.
    const token = currentWatch = {};
    watchId = geolocation.watchPosition(
      pos => {
        if (token !== currentWatch || pos.coords.accuracy > MAX_ACCURACY_M) return;
        const result = projectOntoRoute(pos.coords.latitude, pos.coords.longitude, points);
        if (result) emit(result);
      },
      err => {
        // PERMISSION_DENIED is a real "can't track" state; POSITION_UNAVAILABLE/
        // TIMEOUT are transient blips on the mountain — leave the last state showing.
        if (token === currentWatch && err.code === err.PERMISSION_DENIED) emit('denied');
      },
      { enableHighAccuracy: true, maximumAge, timeout: 15000 },
    );
  }

  return {
    start(routePoints) {
      points = routePoints;
      if (!geolocation) { emit('denied'); return; }
      emit('waiting');
      watch(5000);
    },

    stop() {
      unwatch();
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
      if (last && typeof last === 'object') emit({ ...last, stale: true });
      watch(0);
    },
  };
}

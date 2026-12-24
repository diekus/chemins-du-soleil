// Our own proxy for open-piste (workers/open-piste-proxy/): open-piste only
// sends CORS headers to localhost pages, so the deployed app can't call it directly.
const OPEN_PISTE_BASE = 'https://open-piste-proxy.open-piste-proxy.workers.dev';

/** Fetch a resort's open-piste record. Throws on a network or non-OK response. */
export async function fetchOpenPiste(slug) {
  const res = await fetch(`${OPEN_PISTE_BASE}/resorts/${slug}`);
  if (!res.ok) throw new Error(`open-piste request failed: ${res.status}`);
  return res.json();
}

/**
 * Read the live avalanche risk out of an open-piste record.
 * `openPiste` may be `{}` (e.g. after a failed fetch) — there's then no
 * reading to report, not a fabricated one.
 *
 * Returns:
 *   avalanche: null | { level }
 */
export function readAvalanche(openPiste) {
  const level = openPiste?.weather?.avalanche_risk ?? null;
  return { avalanche: level == null ? null : { level } };
}

const REFRESH_AFTER_MS = 15 * 60 * 1000;

/**
 * Whether live conditions last requested at `attemptedAt` are old enough to
 * request again. Counts attempts, not successes, so repeatedly unlocking the
 * phone with no signal doesn't fire a request each time.
 */
export function conditionsRefreshDue(attemptedAt, now) {
  return now - attemptedAt > REFRESH_AFTER_MS;
}

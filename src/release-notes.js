// Release notes (data/changelog.json): loading, localized text, and whether
// Home's "What's new" card should show. Deliberately free of i18n.js and of
// any DOM use at import time, so `node --test` can exercise it directly.

export const SEEN_KEY = 'cds:whats-new-seen';
const STORAGE_PREFIX = 'cds:';
const FALLBACK_LOCALE = 'en';

let releasesPromise = null;

/** Fetches data/changelog.json once and resolves to its `releases` array (newest first). */
export function loadReleaseNotes() {
  releasesPromise ??= fetch('data/changelog.json')
    .then(res => {
      if (!res.ok) throw new Error(`changelog.json: HTTP ${res.status}`);
      return res.json();
    })
    .then(data => data.releases)
    .catch(err => {
      releasesPromise = null; // let a later call try again
      throw err;
    });
  return releasesPromise;
}

/** A release's text in `locale`, falling back to English like t() does. */
export function releaseText(field, locale) {
  return field?.[locale] || field?.[FALLBACK_LOCALE] || '';
}

/**
 * Whether to show the "What's new" card.
 * @param {{ releases: object[], seenId: string|null, hasPriorUse: boolean }} state
 * @returns {{ show: boolean, release?: object, markSeen?: string }}
 *   `markSeen` is set when the latest release should be recorded as seen
 *   without showing anything (a first-time user).
 */
export function whatsNewState({ releases, seenId, hasPriorUse }) {
  const latest = releases?.[0];
  if (!latest) return { show: false };
  if (seenId === latest.id) return { show: false };
  if (seenId == null && !hasPriorUse) return { show: false, markSeen: latest.id };
  // seenId is older, unknown (e.g. a removed release) or missing for someone
  // who used the app before this feature existed: show the latest once.
  return { show: true, release: latest };
}

// ── Storage ─────────────────────────────────────────────────────────────────
// Wrapped like theme.js: if localStorage throws (private mode, blocked
// storage) the choice is kept in memory for this visit only.

let memorySeenId = null;

function defaultStorage() {
  return globalThis.localStorage;
}

export function getSeenId(storage = defaultStorage()) {
  try {
    return storage.getItem(SEEN_KEY) ?? memorySeenId;
  } catch {
    return memorySeenId;
  }
}

export function markSeen(id, storage = defaultStorage()) {
  memorySeenId = id;
  try { storage.setItem(SEEN_KEY, id); } catch { /* storage unavailable */ }
}

/**
 * Whether this device has used the app before, judged by any of the app's
 * own `cds:` keys (weather/conditions caches are written on every normal
 * visit). Lets users from before this feature see its first card while
 * brand-new users don't.
 */
export function hasPriorUse(storage = defaultStorage()) {
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(STORAGE_PREFIX) && key !== SEEN_KEY) return true;
    }
  } catch { /* storage unavailable: treat as new */ }
  return false;
}

/** Releases' ids are dates, optionally with -2, -3… for same-day releases. */
export const RELEASE_ID_PATTERN = /^\d{4}-\d{2}-\d{2}(-\d+)?$/;

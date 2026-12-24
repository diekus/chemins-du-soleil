import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'fs';
import {
  whatsNewState, releaseText, hasPriorUse, getSeenId, markSeen, SEEN_KEY, RELEASE_ID_PATTERN,
} from './release-notes.js';

// ── whatsNewState ───────────────────────────────────────────────────────────

const releases = [{ id: 'c' }, { id: 'b' }, { id: 'a' }];

test('RN1 — no releases: no card', () => {
  assert.deepEqual(whatsNewState({ releases: [], seenId: null, hasPriorUse: true }), { show: false });
  assert.deepEqual(whatsNewState({ releases: undefined, seenId: 'a', hasPriorUse: true }), { show: false });
});

test('RN2 — latest already seen: no card', () => {
  assert.deepEqual(whatsNewState({ releases, seenId: 'c', hasPriorUse: true }), { show: false });
});

test('RN3 — first-time user: no card, latest marked seen', () => {
  assert.deepEqual(whatsNewState({ releases, seenId: null, hasPriorUse: false }), { show: false, markSeen: 'c' });
});

test('RN4 — returning user from before the feature: card shows latest', () => {
  assert.deepEqual(whatsNewState({ releases, seenId: null, hasPriorUse: true }), { show: true, release: releases[0] });
});

test('RN5 — older or unknown seen id: card shows latest only', () => {
  assert.deepEqual(whatsNewState({ releases, seenId: 'a', hasPriorUse: false }), { show: true, release: releases[0] });
  assert.deepEqual(whatsNewState({ releases, seenId: 'gone', hasPriorUse: true }), { show: true, release: releases[0] });
});

// ── releaseText ─────────────────────────────────────────────────────────────

test('RN6 — releaseText picks the locale and falls back to English', () => {
  const field = { en: 'Hello', fr: 'Bonjour', es: '' };
  assert.equal(releaseText(field, 'fr'), 'Bonjour');
  assert.equal(releaseText(field, 'es'), 'Hello');
  assert.equal(releaseText(field, 'nl'), 'Hello');
  assert.equal(releaseText(undefined, 'en'), '');
});

// ── Storage ─────────────────────────────────────────────────────────────────

function fakeStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    get length() { return map.size; },
    key: i => [...map.keys()][i] ?? null,
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

const throwingStorage = {
  get length() { throw new Error('blocked'); },
  key() { throw new Error('blocked'); },
  getItem() { throw new Error('blocked'); },
  setItem() { throw new Error('blocked'); },
};

test('RN7 — hasPriorUse: any cds: key except the seen key counts', () => {
  assert.equal(hasPriorUse(fakeStorage()), false);
  assert.equal(hasPriorUse(fakeStorage({ [SEEN_KEY]: 'x', other: '1' })), false);
  assert.equal(hasPriorUse(fakeStorage({ 'cds:weather:avoriaz': '{}' })), true);
  assert.equal(hasPriorUse(throwingStorage), false);
});

test('RN8 — markSeen/getSeenId round-trip, and survive blocked storage in memory', () => {
  const storage = fakeStorage();
  markSeen('2026-01-01', storage);
  assert.equal(storage.getItem(SEEN_KEY), '2026-01-01');
  assert.equal(getSeenId(storage), '2026-01-01');

  markSeen('2026-02-02', throwingStorage);
  assert.equal(getSeenId(throwingStorage), '2026-02-02');
});

// ── The real data/changelog.json ────────────────────────────────────────────

const { releases: real } = JSON.parse(readFileSync(new URL('../data/changelog.json', import.meta.url)));
// The app's languages are the locale dictionaries that exist.
const LOCALES = readdirSync(new URL('../locale/', import.meta.url))
  .filter(f => f.endsWith('.json'))
  .map(f => f.slice(0, -5));

function isValidDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

test('RN9 — changelog.json has releases and the five app languages are known', () => {
  assert.ok(Array.isArray(real) && real.length > 0);
  assert.deepEqual([...LOCALES].sort(), ['en', 'es', 'fr', 'it', 'nl']);
});

test('RN10 — every release has a unique well-formed id and a valid date', () => {
  const seen = new Set();
  for (const r of real) {
    assert.match(r.id, RELEASE_ID_PATTERN, `bad id "${r.id}"`);
    assert.ok(!seen.has(r.id), `duplicate id "${r.id}"`);
    seen.add(r.id);
    assert.ok(isValidDate(r.date), `release ${r.id}: invalid date "${r.date}"`);
    assert.ok(r.id.startsWith(r.date), `release ${r.id}: id doesn't match date ${r.date}`);
  }
});

test('RN11 — releases are newest first', () => {
  for (let i = 1; i < real.length; i++) {
    assert.ok(real[i - 1].date >= real[i].date, `${real[i].id} (${real[i].date}) is newer than ${real[i - 1].id}, which is listed before it`);
  }
});

test('RN12 — every summary and change is written in every app language', () => {
  for (const r of real) {
    assert.ok(Array.isArray(r.changes) && r.changes.length > 0, `release ${r.id}: no changes`);
    const fields = [['summary', r.summary], ...r.changes.map((c, i) => [`change ${i + 1}`, c])];
    for (const [name, field] of fields) {
      for (const locale of LOCALES) {
        const text = field?.[locale];
        assert.ok(typeof text === 'string' && text.trim() !== '', `release ${r.id}: ${name} has no "${locale}" text`);
        assert.ok(!/[<>]/.test(text), `release ${r.id}: ${name} "${locale}" contains HTML`);
      }
    }
  }
});

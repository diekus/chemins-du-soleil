import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRouteTracker } from './route-tracking.js';

const POINTS = [{ lat: 46.20, lon: 6.70 }, { lat: 46.20, lon: 6.80 }];

function setup() {
  const watches = [];
  const cleared = [];
  const seen = [];
  const geolocation = {
    watchPosition(ok, fail, options) { watches.push({ ok, fail, options }); return watches.length - 1; },
    clearWatch(id) { cleared.push(id); },
  };
  const tracker = createRouteTracker({ geolocation, onProgress: p => seen.push(p) });
  return {
    tracker, watches, cleared, seen,
    get last() { return seen.at(-1); },
    fix(lon, { accuracy = 10, watch = watches.length - 1 } = {}) {
      watches[watch].ok({ coords: { latitude: 46.20, longitude: lon, accuracy } });
    },
    error(code, watch = watches.length - 1) { watches[watch].fail({ code, PERMISSION_DENIED: 1 }); },
  };
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.01, `${actual} ≉ ${expected}`);

test('start waits, then reports progress and ignores poor fixes', () => {
  const s = setup();
  s.tracker.start(POINTS);
  assert.equal(s.last, 'waiting');
  s.fix(6.75, { accuracy: 500 });
  assert.equal(s.last, 'waiting');
  s.fix(6.75);
  near(s.last.progress, 0.5);
  assert.ok(!s.last.stale);
});

test('denied permission and missing geolocation report denied', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.error(1);
  assert.equal(s.last, 'denied');

  const seen = [];
  const tracker = createRouteTracker({ geolocation: undefined, onProgress: p => seen.push(p) });
  tracker.start(POINTS);
  tracker.resume();
  assert.deepEqual(seen, ['denied']);
});

test('stop clears the watch and ignores late fixes', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.tracker.stop();
  assert.deepEqual(s.cleared, [0]);
  s.fix(6.75);
  assert.deepEqual(s.seen, ['waiting']);
});

test('resume marks the last position stale, restarts the watch, and a fresh fix clears it', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.tracker.resume();
  assert.equal(s.last.stale, true);
  near(s.last.progress, 0.2);
  assert.deepEqual(s.cleared, [0]);
  assert.equal(s.watches.length, 2);
  assert.equal(s.watches[1].options.maximumAge, 0);

  s.fix(6.78);
  near(s.last.progress, 0.8);
  assert.ok(!s.last.stale);
  s.fix(6.79);
  near(s.last.progress, 0.9);
});

test('poor fixes and timeouts after resume leave the position stale', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.tracker.resume();
  s.fix(6.78, { accuracy: 500 });
  s.error(3);
  assert.equal(s.last.stale, true);
  near(s.last.progress, 0.2);
});

test('a late fix from the old watch does not clear the stale state', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.tracker.resume();
  s.fix(6.73, { watch: 0 });
  assert.equal(s.last.stale, true);
});

test('resume while waiting keeps waiting', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.tracker.resume();
  assert.equal(s.last, 'waiting');
  s.fix(6.75);
  near(s.last.progress, 0.5);
});

test('permission changes while asleep are picked up', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.error(1);
  s.tracker.resume();
  assert.equal(s.last, 'denied');
  s.fix(6.75);
  near(s.last.progress, 0.5);
  s.tracker.resume();
  s.error(1);
  assert.equal(s.last, 'denied');
});

test('resume without an active route does nothing', () => {
  const s = setup();
  s.tracker.resume();
  s.tracker.start(POINTS);
  s.tracker.stop();
  s.tracker.resume();
  assert.equal(s.watches.length, 1);
});

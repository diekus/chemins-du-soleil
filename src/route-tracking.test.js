import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRouteTracker } from './route-tracking.js';

const POINTS = [{ lat: 46.20, lon: 6.70 }, { lat: 46.20, lon: 6.80 }];

function setup() {
  const watches = [];
  const cleared = [];
  const seen = [];
  const timers = new Map();
  let clock = 1_800_000_000_000;
  let visible = true;
  let timerIds = 0;
  const geolocation = {
    watchPosition(ok, fail, options) { watches.push({ ok, fail, options }); return watches.length - 1; },
    clearWatch(id) { cleared.push(id); },
  };
  const tracker = createRouteTracker({
    geolocation,
    onProgress: p => seen.push(p),
    isVisible: () => visible,
    now: () => clock,
    setInterval: (fn, ms) => { timers.set(++timerIds, { fn, ms, due: clock + ms }); return timerIds; },
    clearInterval: id => timers.delete(id),
  });
  return {
    timers,
    set visible(v) { visible = v; },
    /** Lets time pass with the page running, firing the timers that fall due. */
    run(seconds) {
      for (let i = 0; i < seconds; i++) {
        clock += 1000;
        for (const t of [...timers.values()]) if (clock >= t.due) { t.due = clock + t.ms; t.fn(); }
      }
    },
    /** Lets time pass with the page suspended: no timers fire. */
    sleep(seconds) { clock += seconds * 1000; },
    tracker, watches, cleared, seen,
    get last() { return seen.at(-1); },
    fix(lon, { accuracy = 10, watch = watches.length - 1, age = 0, timestamp = clock - age * 1000 } = {}) {
      watches[watch].ok({ timestamp, coords: { latitude: 46.20, longitude: lon, accuracy } });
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

test('reports the real position as well as the nearest point on the route', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.watches[0].ok({ coords: { latitude: 46.23, longitude: 6.75, accuracy: 10 } });
  assert.deepEqual(s.last.position, { lat: 46.23, lon: 6.75 });
  assert.ok(Math.abs(s.last.lat - 46.20) < 1e-6);
  near(s.last.progress, 0.5);
  s.tracker.resume();
  assert.equal(s.last.stale, true);
  assert.deepEqual(s.last.position, { lat: 46.23, lon: 6.75 });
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

// ── Old fixes ───────────────────────────────────────────────────────────────

/** A route tracked at 20%, then a 5-minute lock and an unlock. */
function unlocked() {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.sleep(300);
  s.tracker.resume();
  return s;
}

test('an old fix after resume stays stale until a current one arrives', () => {
  const s = unlocked();
  s.fix(6.73, { age: 290 });
  assert.equal(s.last.stale, true);
  near(s.last.progress, 0.2);
  s.fix(6.78, { age: 2 });
  assert.ok(!s.last.stale);
  near(s.last.progress, 0.8);
});

test('the age limit is 15 seconds', () => {
  const s = unlocked();
  s.fix(6.78, { age: 16 });
  assert.equal(s.last.stale, true);
  s.fix(6.78, { age: 15 });
  assert.ok(!s.last.stale);
});

test('several saved fixes delivered together are all ignored', () => {
  const s = unlocked();
  for (const age of [290, 286, 282, 200, 100, 20]) s.fix(6.73, { age });
  assert.equal(s.last.stale, true);
  // Or spread out, but not in step with the clock.
  s.run(4);
  s.fix(6.73, { age: 60 });
  s.run(4);
  s.fix(6.73, { age: 30 });
  assert.equal(s.last.stale, true);
});

test('the same saved fix repeated is never accepted', () => {
  const s = unlocked();
  const timestamp = 1_800_000_000_000;
  for (let i = 0; i < 4; i++) { s.fix(6.73, { timestamp }); s.run(4); }
  assert.equal(s.last.stale, true);
});

test('a wrong phone clock does not block tracking', () => {
  const s = unlocked();
  s.fix(6.77, { age: 600 });
  assert.equal(s.last.stale, true);
  s.run(3);
  s.fix(6.78, { age: 600 });
  assert.ok(!s.last.stale);
  s.run(1);
  s.fix(6.79, { age: 600 });
  near(s.last.progress, 0.9);
});

test('a fix without a timestamp is accepted', () => {
  const s = unlocked();
  s.fix(6.78, { timestamp: null });
  assert.ok(!s.last.stale);
});

// ── Updates that stop ───────────────────────────────────────────────────────

test('a position goes stale after 45 seconds without a usable fix, once', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.run(44);
  assert.ok(!s.last.stale);
  s.run(1);
  assert.equal(s.last.stale, true);
  near(s.last.progress, 0.2);
  const count = s.seen.length;
  s.run(60);
  assert.equal(s.seen.length, count);
  s.fix(6.78);
  assert.ok(!s.last.stale);
});

test('poor fixes let the position go stale but keep the watch', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  for (let i = 0; i < 10; i++) { s.run(5); s.fix(6.78, { accuracy: 500 }); }
  assert.equal(s.last.stale, true);
  assert.equal(s.watches.length, 1);
});

test('steady fixes neither go stale nor restart the watch', () => {
  const s = setup();
  s.tracker.start(POINTS);
  for (let i = 0; i < 30; i++) { s.fix(6.72); s.run(10); }
  assert.ok(s.seen.every(p => !p.stale));
  assert.equal(s.watches.length, 1);
});

test('a silent watch restarts after 20 seconds, then with growing waits', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.run(19);
  assert.equal(s.watches.length, 1);
  s.run(1);
  assert.equal(s.watches.length, 2);
  assert.equal(s.watches[1].options.maximumAge, 0);
  assert.deepEqual(s.cleared, [0]);
  for (const wait of [40, 80, 120, 120]) {
    const n = s.watches.length;
    s.run(wait - 1);
    s.error(3); // a timeout doesn't count as the watch working
    assert.equal(s.watches.length, n, `before ${wait}s`);
    s.run(1);
    assert.equal(s.watches.length, n + 1, `at ${wait}s`);
  }
  // A current fix, even a poor one, resets the wait.
  s.fix(6.72, { accuracy: 500 });
  const n = s.watches.length;
  s.run(20);
  assert.equal(s.watches.length, n + 1);
});

test('a watch that only repeats old fixes is restarted', () => {
  const s = unlocked();
  const timestamp = 1_800_000_000_000;
  // 25 seconds: the 20-second limit plus up to one 5-second check.
  for (let i = 0; i < 5; i++) { s.run(5); s.fix(6.73, { timestamp }); }
  assert.equal(s.watches.length, 3);
});

test('a wake the browser never reported is caught by the next check', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.sleep(300);
  s.run(5);
  assert.equal(s.last.stale, true);
  assert.equal(s.watches.length, 2);
  s.fix(6.78);
  assert.ok(!s.last.stale);
});

test('nothing happens while hidden, and stopping clears the timer', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.visible = false;
  s.run(200);
  assert.equal(s.watches.length, 1);
  assert.ok(!s.last.stale);
  s.tracker.stop();
  assert.equal(s.timers.size, 0);
  s.visible = true;
  s.run(200);
  assert.equal(s.watches.length, 1);
});

test('denied access is not retried until the next wake', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.fix(6.72);
  s.error(1);
  assert.equal(s.timers.size, 0);
  s.run(300);
  assert.equal(s.watches.length, 1);
  assert.equal(s.last, 'denied');
  s.tracker.resume();
  assert.equal(s.watches.length, 2);
  s.fix(6.78);
  near(s.last.progress, 0.8);
  assert.equal(s.timers.size, 1);
});

test('an unanswered permission prompt is not repeated, but a timeout is retried', () => {
  const s = setup();
  s.tracker.start(POINTS);
  s.run(120);
  assert.equal(s.watches.length, 1);
  s.error(3);
  s.run(5);
  assert.equal(s.watches.length, 2);
  assert.equal(s.last, 'waiting');
});

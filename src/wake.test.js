import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onWake } from './wake.js';

function setup(visibilityState = 'visible') {
  const doc = new EventTarget();
  const win = new EventTarget();
  doc.visibilityState = visibilityState;
  let wakes = 0;
  onWake(() => { wakes++; }, { doc, win });
  return {
    visibility(state) { doc.visibilityState = state; doc.dispatchEvent(new Event('visibilitychange')); },
    page(type) { win.dispatchEvent(new Event(type)); },
    get wakes() { return wakes; },
  };
}

test('hidden then visible wakes once, every time', () => {
  const s = setup();
  s.visibility('hidden');
  assert.equal(s.wakes, 0);
  s.visibility('visible');
  assert.equal(s.wakes, 1);
  s.visibility('hidden');
  s.visibility('visible');
  assert.equal(s.wakes, 2);
});

test('pagehide then pageshow wakes', () => {
  const s = setup();
  s.page('pagehide');
  s.page('pageshow');
  assert.equal(s.wakes, 1);
});

test('both events on one return wake only once', () => {
  const s = setup();
  s.page('pagehide');
  s.visibility('hidden');
  s.page('pageshow'); // still hidden at this point
  assert.equal(s.wakes, 0);
  s.visibility('visible');
  s.page('pageshow');
  assert.equal(s.wakes, 1);
});

test('the initial pageshow is not a wake', () => {
  const s = setup();
  s.page('pageshow');
  assert.equal(s.wakes, 0);
});

test('a page loaded in the background wakes when first shown', () => {
  const s = setup('hidden');
  s.visibility('visible');
  assert.equal(s.wakes, 1);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSnowingNow } from './weather.js';

const MIN = 60 * 1000;
const NOW = 1_000 * MIN;
const snowing = (weatherCode, ageMs = 0) => isSnowingNow({ weatherCode, updatedAt: NOW - ageMs }, NOW);

test('snowfall, snow grains and snow showers count as snowing', () => {
  for (const code of [71, 73, 75, 77, 85, 86]) assert.equal(snowing(code), true, `code ${code}`);
});

test('other weather does not count as snowing', () => {
  // clear, fog, drizzle, freezing drizzle, rain, freezing rain, showers, thunderstorms, unknown
  for (const code of [0, 3, 45, 48, 51, 56, 57, 61, 66, 67, 80, 95, 96, 99, 42, undefined]) {
    assert.equal(snowing(code), false, `code ${code}`);
  }
});

test('a reading more than an hour old does not count as snowing now', () => {
  assert.equal(snowing(73, 59 * MIN), true);
  assert.equal(snowing(73, 60 * MIN), true);
  assert.equal(snowing(73, 61 * MIN), false);
});

test('a missing reading or missing time does not count as snowing', () => {
  assert.equal(isSnowingNow(null, NOW), false);
  assert.equal(isSnowingNow(undefined, NOW), false);
  assert.equal(isSnowingNow({ weatherCode: 73 }, NOW), false);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conditionsRefreshDue } from './conditions.js';

const MIN = 60 * 1000;

test('conditions are due for a refresh only after 15 minutes', () => {
  assert.equal(conditionsRefreshDue(0, 5 * MIN), false);
  assert.equal(conditionsRefreshDue(0, 15 * MIN), false);
  assert.equal(conditionsRefreshDue(0, 40 * MIN), true);
});

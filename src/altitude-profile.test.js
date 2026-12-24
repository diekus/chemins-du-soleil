import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGraph } from './graph.js';
import { findRoutes } from './pathfinder.js';
import { profilePoints, profileSummary } from './altitude-profile.js';

const network = JSON.parse(readFileSync(new URL('../data/network.json', import.meta.url), 'utf8'));
const graph   = loadGraph(network);
const nodes   = new Map(network.nodes.map(n => [n.id, n]));

test('AP1: Morzine village to Champéry (max blue), route 1, against the real network', () => {
  const [route] = findRoutes(graph, 'morzine-village', 'champery', 'blue', 3);
  const s = profileSummary(route, nodes);
  assert.equal(s.start, 1000);
  assert.equal(s.top, 2189);
  assert.equal(s.finish, 1055);
  assert.equal(s.lifts, 2);
  assert.equal(s.pistes, 7);
  assert.equal(s.climbed % 10, 0, 'climbed is rounded to 10 m');
  assert.ok(s.climbed >= 1252, 'at least the two lifts\u2019 rise');
});

test('AP2: every point after the first carries the step leading into it', () => {
  const [route] = findRoutes(graph, 'morzine-village', 'champery', 'blue', 3);
  const pts = profilePoints(route, nodes);
  assert.equal(pts.length, route.path.length);
  assert.equal(pts[0].type, null);
  assert.equal(pts[1].type, route.steps[0].type);
  assert.equal(pts[2].type, 'lift');
  assert.deepEqual(pts.map(p => p.x), route.path.map((_, i) => i));
});

const fake = new Map([
  ['a', { elevation: 1500 }],
  ['b', { elevation: null }],
  ['c', { elevation: 2000 }],
  ['d', { elevation: 1800 }],
]);
const steps = [
  { from: 'a', to: 'b', name: 'L', type: 'lift', difficulty: 'silver' },
  { from: 'b', to: 'c', name: 'L2', type: 'lift', difficulty: 'silver' },
  { from: 'c', to: 'd', name: 'P', type: 'slope', difficulty: 'red' },
];

test('AP3: a node without an elevation is skipped, never invented', () => {
  const pts = profilePoints({ path: ['a', 'b', 'c', 'd'], steps }, fake);
  assert.deepEqual(pts.map(p => p.x), [0, 2, 3]);
  assert.deepEqual(pts.map(p => p.elevation), [1500, 2000, 1800]);
  assert.equal(pts[1].type, 'lift');
  assert.equal(pts[2].difficulty, 'red');
  const s = profileSummary({ path: ['a', 'b', 'c', 'd'], steps }, fake);
  assert.equal(s.climbed, 500);
});

test('AP4: fewer than two points with an elevation gives no profile', () => {
  assert.deepEqual(profilePoints({ path: ['a', 'b'], steps: steps.slice(0, 1) }, fake), []);
  assert.equal(profileSummary({ path: ['a', 'b'], steps: steps.slice(0, 1) }, fake), null);
  assert.deepEqual(profilePoints(null, fake), []);
});

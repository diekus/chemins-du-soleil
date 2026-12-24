import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import { checkPlaces, placeSearchItems, linkDistanceM } from './places.js';
import { loadGraph } from './graph.js';
import { findRoutes } from './pathfinder.js';

// ── Fixtures ─────────────────────────────────────────────────────────────────

const fixtureNodes = new Map([
  ['lift_1_base', { id: 'lift_1_base', name: 'One (base)', country: 'FR', station_type: 'lift-base', lat: 46.2, lon: 6.7 }],
  ['j1',          { id: 'j1',          name: 'Junction',   country: 'FR', station_type: 'junction',  lat: 46.2, lon: 6.7 }],
  ['village',     { id: 'village',     name: 'Village',    country: 'FR', station_type: 'village',   lat: 46.2, lon: 6.7 }],
]);
const place = over => ({
  id: 'p', name: 'Bar', kind: 'apres-ski', osm: 'node/1', lat: 46.2001, lon: 6.7, node: 'lift_1_base', ...over,
});

test('PL1 — a valid place has no problems', () => {
  assert.deepEqual(checkPlaces([place()], fixtureNodes, 550), []);
});

test('PL2 — a node missing from the network is reported with the place name', () => {
  const [p] = checkPlaces([place({ node: 'nope' })], fixtureNodes, 550);
  assert.match(p, /"Bar".*isn't in the network/);
});

test('PL3 — junction and village nodes are not lift stations', () => {
  assert.equal(checkPlaces([place({ node: 'j1' })], fixtureNodes, 550).length, 1);
  assert.equal(checkPlaces([place({ node: 'village' })], fixtureNodes, 550).length, 1);
});

test('PL4 — a link beyond the limit is reported with its distance', () => {
  const far = place({ lat: 46.21 }); // ~1.1 km north
  const [p] = checkPlaces([far], fixtureNodes, 550);
  assert.match(p, /"Bar" is \d+ m from "One \(base\)" \(limit 550 m\)/);
});

test('PL5 — a place without an OpenStreetMap source is reported', () => {
  assert.equal(checkPlaces([place({ osm: undefined })], fixtureNodes, 550).length, 1);
  assert.equal(checkPlaces([place({ osm: 'somewhere' })], fixtureNodes, 550).length, 1);
});

test('PL6 — duplicate ids are reported', () => {
  const problems = checkPlaces([place(), place({ name: 'Other' })], fixtureNodes, 550);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /duplicate id/);
});

test('PL7 — search items use a place: key and route to the linked node', () => {
  const items = placeSearchItems([place(), place({ id: 'gone', node: 'nope' })], fixtureNodes);
  assert.deepEqual(items, [{
    key: 'place:p', nodeId: 'lift_1_base', name: 'Bar', country: 'FR',
    place: { kind: 'apres-ski', nearName: 'One (base)' },
  }]);
});

// ── Real data ────────────────────────────────────────────────────────────────
// Run against the shipped files, so a regenerated network.json that drops or
// moves a linked lift station fails here.

const network = JSON.parse(readFileSync(new URL('../data/network.json', import.meta.url)));
const placesFile = JSON.parse(readFileSync(new URL('../data/places.json', import.meta.url)));
const nodeMap = new Map(network.nodes.map(n => [n.id, n]));

test('PL8 — every shipped place links to a lift station within the limit', () => {
  assert.deepEqual(checkPlaces(placesFile.places, nodeMap, placesFile._meta.max_link_m), []);
});

test('PL9 — the limit is 550 m and every place stays within it', () => {
  assert.equal(placesFile._meta.max_link_m, 550);
  for (const p of placesFile.places) {
    assert.ok(linkDistanceM(p, nodeMap.get(p.node)) <= 550, p.name);
  }
});

test('PL10 — a place routes like its lift station', () => {
  const graph = loadGraph(network);
  const folie = placesFile.places.find(p => p.id === 'folie-douce-avoriaz');
  const routes = findRoutes(graph, 'lift_446569623_base', folie.node, 'black', 3, null);
  assert.ok(routes.length > 0, 'Ardent (base) → La Folie Douce has a route');
  const happy = placesFile.places.find(p => p.id === 'happy-hours-ardent');
  const back = findRoutes(graph, happy.node, 'lift_30752181_base', 'black', 3, null);
  assert.ok(back.length > 0, 'Happy Hours → Pléney (base) has a route');
});

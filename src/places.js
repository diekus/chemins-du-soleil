// Places that are not lifts (currently après-ski spots), from data/places.json.
// A place is only a search-time alias: choosing it routes from/to the one lift
// station it's linked to, so routing itself never sees places. No DOM here —
// scripts/validate-network.js and the tests import it too.

import { haversineKm } from './geo.js';

/** How far a place may be from its linked lift station, unless the file sets its own. */
export const DEFAULT_MAX_LINK_M = 550;

const LIFT_STATION_TYPES = new Set(['lift-base', 'lift-top']);

/** Distance in metres between a place and a network node. */
export function linkDistanceM(place, node) {
  return haversineKm(place.lat, place.lon, node.lat, node.lon) * 1000;
}

/**
 * Every problem with the places list, as human-readable strings (empty if none).
 * @param {Array} places          data/places.json `places`
 * @param {Map}   nodeMap         node id → network node
 * @param {number} maxM           largest allowed place → lift-station distance
 */
export function checkPlaces(places, nodeMap, maxM = DEFAULT_MAX_LINK_M) {
  const problems = [];
  const seen = new Set();
  for (const p of places ?? []) {
    const label = `"${p.name ?? p.id}"`;
    if (!p.id) problems.push(`${label} has no id`);
    else if (seen.has(p.id)) problems.push(`${label}: duplicate id "${p.id}"`);
    seen.add(p.id);
    if (!p.name) problems.push(`${label} has no name`);
    if (!/^(node|way|relation)\/\d+$/.test(p.osm ?? '')) {
      problems.push(`${label} has no OpenStreetMap source ("osm")`);
    }
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) {
      problems.push(`${label} has no valid lat/lon`);
      continue;
    }
    const node = nodeMap.get(p.node);
    if (!node) {
      problems.push(`${label} links to "${p.node}", which isn't in the network`);
      continue;
    }
    if (!LIFT_STATION_TYPES.has(node.station_type)) {
      problems.push(`${label} links to "${p.node}", a ${node.station_type} node, not a lift station`);
      continue;
    }
    const d = linkDistanceM(p, node);
    if (d > maxM) {
      problems.push(`${label} is ${Math.round(d)} m from "${node.name}" (limit ${maxM} m)`);
    }
  }
  return problems;
}

/**
 * <station-input> items for the places whose linked node exists: option key
 * `place:<id>`, routed to the lift station. Places with a missing node are
 * left out rather than breaking the search (the tests keep that from shipping).
 */
export function placeSearchItems(places, nodeMap) {
  return (places ?? []).flatMap(p => {
    const node = nodeMap.get(p.node);
    if (!node) return [];
    return [{
      key:     `place:${p.id}`,
      nodeId:  node.id,
      name:    p.name,
      country: node.country,
      place:   { kind: p.kind, nearName: node.name },
    }];
  });
}

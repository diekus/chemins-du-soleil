#!/usr/bin/env node
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { checkPlaces, DEFAULT_MAX_LINK_M } from '../src/places.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── ANSI colours ─────────────────────────────────────────────────────────────
const G = '\x1b[32m'; // green
const R = '\x1b[31m'; // red
const B = '\x1b[1m';  // bold
const D = '\x1b[2m';  // dim
const X = '\x1b[0m';  // reset

// ── Allowed values ────────────────────────────────────────────────────────────
const DIFFICULTIES   = new Set(['silver', 'green', 'blue', 'red', 'black']);
const LIFT_TYPES     = new Set(['chairlift', 'gondola', 'telecabin', 'surface', 'button', null]);
const COUNTRIES      = new Set(['FR', 'CH']);
const CONN_TYPES     = new Set(['lift', 'slope']);
const STATION_TYPES  = new Set(['village', 'lift-base', 'lift-top', 'junction']);

// ── State ─────────────────────────────────────────────────────────────────────
let totalErrors = 0;

function pass(msg) {
  // Only printed in verbose mode; suppress for cleaner default output.
  if (process.argv.includes('--verbose')) {
    process.stdout.write(`  ${G}✓${X} ${D}${msg}${X}\n`);
  }
}

function fail(msg) {
  totalErrors++;
  process.stderr.write(`  ${R}✗${X} ${msg}\n`);
}

function section(title) {
  process.stdout.write(`\n${B}${title}${X}\n`);
}

// ── Load file ─────────────────────────────────────────────────────────────────
const networkPath = resolve(__dirname, '..', 'data', 'network.json');

let raw;
try {
  raw = readFileSync(networkPath, 'utf8');
} catch (e) {
  process.stderr.write(`${R}✗ Cannot read ${networkPath}: ${e.message}${X}\n`);
  process.exit(1);
}

let network;
try {
  network = JSON.parse(raw);
} catch (e) {
  process.stderr.write(`${R}✗ Invalid JSON: ${e.message}${X}\n`);
  process.exit(1);
}

if (!network || !Array.isArray(network.nodes)) {
  process.stderr.write(`${R}✗ network.nodes must be a top-level array${X}\n`);
  process.exit(1);
}

const nodes = network.nodes;

// ── Check 1: Duplicate IDs ────────────────────────────────────────────────────
section('1  Duplicate node IDs');
const nodeIds = new Set();
const nodeMap = new Map();

for (const node of nodes) {
  if (nodeIds.has(node.id)) {
    fail(`Duplicate ID "${node.id}"`);
  } else {
    nodeIds.add(node.id);
    nodeMap.set(node.id, node);
    pass(`"${node.id}" is unique`);
  }
}
if (totalErrors === 0) process.stdout.write(`  ${G}✓${X} ${nodes.length} node IDs are unique\n`);

// ── Check 2: Node field enums ─────────────────────────────────────────────────
section('2  Node field enums');
let nodeEnumErrors = 0;
const schemaVersion = network._meta && network._meta.schema_version;

for (const node of nodes) {
  if (!COUNTRIES.has(node.country)) {
    fail(`Node "${node.id}": invalid country "${node.country}" — must be FR or CH`);
    nodeEnumErrors++;
  }
  if (!LIFT_TYPES.has(node.lift_type === undefined ? '__missing__' : node.lift_type)) {
    fail(`Node "${node.id}": invalid lift_type "${node.lift_type}" — must be chairlift, gondola, telecabin, surface, button, or null`);
    nodeEnumErrors++;
  } else {
    pass(`Node "${node.id}": lift_type "${node.lift_type}" valid`);
  }
  if (Number(schemaVersion) >= 2) {
    if (node.station_type === undefined) {
      fail(`Node "${node.id}": missing station_type (required since schema v2) — must be village, lift-base, lift-top, or junction`);
      nodeEnumErrors++;
    } else if (!STATION_TYPES.has(node.station_type)) {
      fail(`Node "${node.id}": invalid station_type "${node.station_type}" — must be village, lift-base, lift-top, or junction`);
      nodeEnumErrors++;
    } else {
      pass(`Node "${node.id}": station_type "${node.station_type}" valid`);
    }
  }
}

if (nodeEnumErrors === 0) process.stdout.write(`  ${G}✓${X} All node country, lift_type${Number(schemaVersion) >= 2 ? ', and station_type' : ''} values are valid\n`);

// ── Check 2b: Node coordinates (schema v3+) ───────────────────────────────────
// A loose bounding box around Portes du Soleil — wide enough for every real
// resort/lift/piste point, tight enough to catch a swapped lat/lon or a stray 0,0.
const LAT_RANGE = [45.9, 46.5];
const LON_RANGE = [6.4, 7.1];

if (Number(schemaVersion) >= 3) {
  section('2b Node coordinates');
  let coordErrors = 0;

  for (const node of nodes) {
    const { lat, lon } = node;
    const latOk = typeof lat === 'number' && Number.isFinite(lat) && lat >= LAT_RANGE[0] && lat <= LAT_RANGE[1];
    const lonOk = typeof lon === 'number' && Number.isFinite(lon) && lon >= LON_RANGE[0] && lon <= LON_RANGE[1];
    if (!latOk) { fail(`Node "${node.id}": lat "${lat}" is missing or outside the expected Portes du Soleil range`); coordErrors++; }
    if (!lonOk) { fail(`Node "${node.id}": lon "${lon}" is missing or outside the expected Portes du Soleil range`); coordErrors++; }
    if (latOk && lonOk) pass(`Node "${node.id}": lat/lon within range`);
  }

  if (coordErrors === 0) process.stdout.write(`  ${G}✓${X} All ${nodes.length} nodes have valid lat/lon\n`);
}

// ── Check 2c: Lift station elevations ─────────────────────────────────────────
// Every lift-base/lift-top node carries `elevation` (metres, DEM-derived). The
// range spans the lowest valley station (~900 m) to the highest summit
// (~2,470 m) with margin; it catches a missing value or feet/metre slips.
const ELEV_RANGE = [700, 2700];
{
  const liftNodes = nodes.filter(n => n.station_type === 'lift-base' || n.station_type === 'lift-top');
  if (liftNodes.some(n => 'elevation' in n)) {
    section('2c Lift station elevations');
    let elevErrors = 0;
    for (const node of liftNodes) {
      const e = node.elevation;
      if (typeof e !== 'number' || !Number.isFinite(e) || e < ELEV_RANGE[0] || e > ELEV_RANGE[1]) {
        fail(`Node "${node.id}": elevation "${e}" is missing or outside ${ELEV_RANGE[0]}–${ELEV_RANGE[1]} m`); elevErrors++;
      } else pass(`Node "${node.id}": elevation ${e} m`);
    }
    if (elevErrors === 0) process.stdout.write(`  ${G}✓${X} All ${liftNodes.length} lift stations have a valid elevation\n`);
  }
}

// ── Check 3: Connection referential integrity and enums ───────────────────────
section('3  Connection referential integrity and enums');
let connErrors = 0;

for (const node of nodes) {
  for (let i = 0; i < (node.connections || []).length; i++) {
    const conn = node.connections[i];
    const label = `Node "${node.id}" → connection[${i}] ("${conn.name || '?'}")`;

    if (conn.to === node.id) {
      fail(`${label}: self-referencing edge`);
      connErrors++;
      continue;
    }

    if (!nodeIds.has(conn.to)) {
      fail(`${label}: "to" references unknown node "${conn.to}"`);
      connErrors++;
    } else {
      pass(`${label}: "to" "${conn.to}" exists`);
    }

    if (!DIFFICULTIES.has(conn.difficulty)) {
      fail(`${label}: invalid difficulty "${conn.difficulty}" — must be green, blue, red, or black`);
      connErrors++;
    } else {
      pass(`${label}: difficulty "${conn.difficulty}" valid`);
    }

    if (!CONN_TYPES.has(conn.type)) {
      fail(`${label}: invalid type "${conn.type}" — must be "lift" or "slope"`);
      connErrors++;
    } else {
      pass(`${label}: type "${conn.type}" valid`);
    }
  }
}

if (connErrors === 0) {
  const totalConns = nodes.reduce((n, node) => n + (node.connections || []).length, 0);
  process.stdout.write(`  ${G}✓${X} All ${totalConns} connection references and enums are valid\n`);
}

// ── Check 4: Bidirectional reverse edges ──────────────────────────────────────
section('4  Bidirectional reverse edges');
let bidiErrors = 0;

for (const node of nodes) {
  for (const conn of (node.connections || [])) {
    if (!conn.bidirectional) continue;

    const dest = nodeMap.get(conn.to);
    if (!dest) continue; // already caught above

    const reverseExists = (dest.connections || []).some(
      c => c.to === node.id && c.bidirectional === true
    );

    if (reverseExists) {
      pass(`"${node.id}" ↔ "${conn.to}" (${conn.name}): reverse exists`);
    } else {
      fail(`"${node.id}" → "${conn.to}" ("${conn.name}"): bidirectional: true but no matching reverse edge from "${conn.to}" → "${node.id}" with bidirectional: true`);
      bidiErrors++;
    }
  }
}

if (bidiErrors === 0) {
  const bidiCount = nodes.reduce(
    (n, node) => n + (node.connections || []).filter(c => c.bidirectional).length,
    0
  );
  if (bidiCount === 0) {
    process.stdout.write(`  ${D}(no bidirectional edges found)${X}\n`);
  } else {
    process.stdout.write(`  ${G}✓${X} All ${bidiCount} bidirectional edges have matching reverse edges\n`);
  }
}

// ── Check 5: Places (data/places.json) ────────────────────────────────────────
// Each place is a search alias for one lift station; it must link to a real
// lift-base/lift-top within the distance limit and name its OSM source.
section('5  Places');
const placesPath = resolve(__dirname, '..', 'data', 'places.json');
let placesFile = null;
try {
  placesFile = JSON.parse(readFileSync(placesPath, 'utf8'));
} catch (e) {
  fail(`Cannot read ${placesPath}: ${e.message}`);
}
if (placesFile) {
  if (!Array.isArray(placesFile.places)) {
    fail('places.json: "places" must be a top-level array');
  } else {
    const maxM = placesFile._meta?.max_link_m ?? DEFAULT_MAX_LINK_M;
    const problems = checkPlaces(placesFile.places, nodeMap, maxM);
    for (const p of problems) fail(p);
    if (problems.length === 0) {
      for (const p of placesFile.places) pass(`"${p.name}" → "${p.node}"`);
      process.stdout.write(`  ${G}✓${X} All ${placesFile.places.length} places link to a lift station within ${maxM} m\n`);
    }
  }
}

// ── Summary ───────────────────────────────────────────────────────────────────
process.stdout.write(`\n${'─'.repeat(52)}\n`);

if (totalErrors === 0) {
  process.stdout.write(`${G}${B}✓ All checks passed. 0 errors.${X}\n`);
  process.exit(0);
} else {
  process.stderr.write(`${R}${B}✗ ${totalErrors} error(s) found.${X}\n`);
  process.exit(1);
}

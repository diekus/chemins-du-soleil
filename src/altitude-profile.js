/**
 * Pure altitude-profile helpers for the Routes tab's graph (no DOM, i18n or
 * storage), unit-tested in altitude-profile.test.js.
 *
 * Elevations come from network.json, where every node carries one taken from
 * a terrain model (about ±10 m). The network has no piste lengths, so points
 * are spaced evenly: the graph shows the order of climbs and descents, not
 * distance.
 */
import { dedupeSteps } from './steps.js';

/**
 * One point per node of `route.path` that has a numeric elevation, in order.
 * `x` is the node's position along the path. Every point after the first
 * carries the `type` and `difficulty` of the step that leads into it, which is
 * how the segment ending there is drawn. A node without an elevation is
 * skipped rather than drawn at an invented height. Returns [] when fewer than
 * two points remain, since a single point is no profile.
 */
export function profilePoints(route, nodes) {
  const path  = route?.path ?? [];
  const steps = route?.steps ?? [];
  const points = [];
  path.forEach((id, i) => {
    const elevation = nodes.get(id)?.elevation;
    if (typeof elevation !== 'number') return;
    const step = i > 0 ? steps[i - 1] : null;
    points.push({
      x: i,
      elevation,
      type:       points.length ? step?.type ?? null : null,
      difficulty: points.length ? step?.difficulty ?? null : null,
    });
  });
  return points.length >= 2 ? points : [];
}

/**
 * The figures shown with the graph, or null when there is no profile:
 *   start, top, finish: elevations in metres
 *   lifts, pistes: counted from the deduplicated steps, so they match the
 *     step list (a piste split by junctions counts once)
 *   climbed: every rise between consecutive points added up (lifts and
 *     uphill transfers alike), rounded to 10 m
 */
export function profileSummary(route, nodes) {
  const points = profilePoints(route, nodes);
  if (points.length === 0) return null;

  const elevations = points.map(p => p.elevation);
  let climbed = 0;
  for (let i = 1; i < elevations.length; i++) {
    const rise = elevations[i] - elevations[i - 1];
    if (rise > 0) climbed += rise;
  }

  const steps = dedupeSteps(route.steps ?? [], nodes);
  return {
    start:   elevations[0],
    top:     Math.max(...elevations),
    finish:  elevations[elevations.length - 1],
    lifts:   steps.filter(s => s.type === 'lift').length,
    pistes:  steps.filter(s => s.type !== 'lift').length,
    climbed: Math.round(climbed / 10) * 10,
  };
}

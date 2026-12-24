// The piece-start rule of the film recorder (Order 495aw, Ruling 538ys).
//
// A Gallery king swaps between his full and his lighter model by the distance of the eye, with a band between the
// two distances in which he keeps the model he has (src/world/gallery/kings/lod.ts). So the model a king wears at a
// tick depends on where the eye was before. A run that draws every tick from the start of the walk has that
// history; a film piece that opens the page afresh and steps, undrawn, to the middle of the walk has none, and a
// king that stands inside his band at that tick wears the model the page starts with, not the one the run has.
//
// The rule: tools/film-kings-scout.mjs measures, once, at which ticks of the continuous run each king changes
// model (the schedule). Before the first frame of a piece the recorder draws, unrecorded and through the walker's
// eye, at the tick of each king's last change before the piece, in rising order. At such a tick the eye stands
// outside that king's band, on the side that gives him the model the run has, whatever he wore before; a king that
// changed earlier is not changed back, because at that tick the run did not change him either. Then the recorder
// reads the kings' table of the page and refuses the piece unless every king wears what the schedule says.
//
// The room's mirror picture needs no rule of its own: in capture mode it is taken again at every drawn tick
// (src/world/gallery/lighting.ts, mirrorRetakeOnTick), from the room as it then stands, kings included.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** Checks a schedule object and returns it. Every change must really be one: a king never "changes" to what he wears. */
export function checkKingsSchedule(s) {
  const bad = (m) => { throw new Error(`film-kings: the schedule ${m}`); };
  if (!s || typeof s !== 'object') bad('is not an object');
  if (!Number.isInteger(s.fromTick) || !Number.isInteger(s.toTick) || s.fromTick < 0 || s.toTick <= s.fromTick) bad('needs whole fromTick and toTick, the second above the first');
  if (!Array.isArray(s.kings) || s.kings.length === 0) bad('names no king');
  const ids = new Set(s.kings.map((k) => k.id));
  if (ids.size !== s.kings.length) bad('names a king twice');
  if (!s.beforeFirstDraw || typeof s.beforeFirstDraw !== 'object') bad('does not say what the kings wear before the first draw');
  for (const id of ids) if (typeof s.beforeFirstDraw[id] !== 'boolean') bad(`does not say what ${id} wears before the first draw`);
  if (!Array.isArray(s.flips)) bad('has no list of changes');
  const now = { ...s.beforeFirstDraw }; let last = s.fromTick;
  for (const f of s.flips) {
    if (!ids.has(f.id)) bad(`changes ${f.id}, a king it does not name`);
    if (!Number.isInteger(f.tick) || f.tick < last || f.tick > s.toTick) bad(`has a change at tick ${f.tick}, out of order or out of its span`);
    if (typeof f.isLow !== 'boolean' || now[f.id] === f.isLow) bad(`has a change of ${f.id} at tick ${f.tick} that changes nothing`);
    now[f.id] = f.isLow; last = f.tick;
  }
  return s;
}

/** Reads and checks a schedule file; adds its name and sha256. */
export function readKingsSchedule(path) {
  const text = readFileSync(path);
  const s = checkKingsSchedule(JSON.parse(text.toString('utf8')));
  return { ...s, file: String(path).slice(String(path).lastIndexOf('/') + 1), sha256: createHash('sha256').update(text).digest('hex') };
}

/**
 * What the continuous run has at the start of a piece whose first frame is `tick`: every change before that tick
 * has happened; the draw at `tick` itself is the piece's own. `warmTicks` are the ticks to draw at, unrecorded and
 * through the walker's eye, on the way there. A piece that starts at or before the schedule's first tick needs
 * nothing: the run has not drawn the kings yet either.
 */
export function kingsAt(schedule, tick) {
  if (!Number.isInteger(tick) || tick < 0) throw new Error(`film-kings: a piece starts at a whole tick, 0 or more (got ${tick})`);
  if (tick <= schedule.fromTick) return { covered: false, why: `tick ${tick} is not after the schedule's first tick ${schedule.fromTick}: the kings are as a fresh page has them`, warmTicks: [], isLow: null };
  const isLow = { ...schedule.beforeFirstDraw }; const lastChange = new Map();
  for (const f of schedule.flips) { if (f.tick >= tick) break; isLow[f.id] = f.isLow; lastChange.set(f.id, f.tick); }
  const warmTicks = [...new Set(lastChange.values())].sort((x, y) => x - y);
  return { covered: true, pastEnd: tick > schedule.toTick + 1, warmTicks, isLow };
}

/**
 * The piece-start rule for the tier the page's kings' table reads when the page opens (Order 495bc: a film or a
 * preview page keeps every king on the full model at every distance). A table that reads rough switches by distance,
 * so the schedule decides, as before. A table that reads another tier has nothing to warm: the piece must start with
 * every king on the full model, whatever the schedule, which was scouted on a table that switches. A table that
 * reads both is refused.
 */
export function kingsStartRule(schedule, tick, tableTiers = []) {
  const tiers = [...new Set(tableTiers.map(String))].sort();
  if (tiers.every((t) => t === 'rough')) return { ...kingsAt(schedule, tick), by: 'schedule', tableTier: 'rough' };
  if (tiers.includes('rough')) throw new Error(`film-kings: the page's kings' table reads more than one tier (${tiers.join(', ')}); the piece-start rule needs one`);
  if (!Number.isInteger(tick) || tick < 0) throw new Error(`film-kings: a piece starts at a whole tick, 0 or more (got ${tick})`);
  return { covered: true, pastEnd: false, warmTicks: [], isLow: Object.fromEntries(schedule.kings.map((k) => [k.id, false])), by: 'tier', tableTier: tiers.join(', ') };
}

/** The kings whose model in the page's table is not the expected one (or who are missing from either side). */
export function kingsMismatch(isLow, table) {
  const out = []; const seen = new Set();
  for (const k of table) { seen.add(k.id); if (!(k.id in isLow)) out.push({ id: k.id, expected: 'not in the schedule', read: k.isLow ? 'lighter' : 'full' }); else if (isLow[k.id] !== k.isLow) out.push({ id: k.id, expected: isLow[k.id] ? 'lighter' : 'full', read: k.isLow ? 'lighter' : 'full' }); }
  for (const id of Object.keys(isLow)) if (!seen.has(id)) out.push({ id, expected: isLow[id] ? 'lighter' : 'full', read: 'not in the page\'s table' });
  return out;
}

/** The band rule itself, as src/world/gallery/kings/lod.ts has it: used by the test to prove the warm-up rule. */
export function nextModel(isLow, distM, switchToFullM, switchToLowM) {
  if (!isLow && distM >= switchToLowM) return true;
  if (isLow && distM <= switchToFullM) return false;
  return isLow;
}

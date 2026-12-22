// The edge of the dig camp's sand (Area 1), for hand-driven play.
//
// world/layout.json draws the camp's floor as one slab: "Open sand from the cliff out past the camp", 64 m along
// the cliff and 55 m out from it, turned 35 degrees (kit/sheets/camp.md, Open sand extent). The cliffs stand along
// its near side with the canyon gap between them. Its two ends and its far side had nothing: a walker on the keys
// or on a headset's stick walked off the slab, round the ends of the cliffs and on outside the tomb's walls, where
// the area and the state ids follow his place alone (MEASURED, Dec 22, 2026: 156 m in 60 s on a run, to
// `gallery_scorpion_fight` from outside the gallery, no set-back).
//
// The slab's floor is level and the drawn sand is not: outside the camp and the path to the gap dunes stand on it,
// up to 1.99 m over the floor, and a walker kept on the slab alone walked through them at eye height. Ruling 538ov
// (Dec 22, 2026): "The walker stops at the dune feet and stays on level sand." The walker is kept on the level
// sand of `campDuneFeet.ts`: the camp, the path to the canyon gap and the sand between. At the foot of a dune he
// stops and slides along it. Behind the line of the cliff face nothing here touches him: the canyon and the tomb
// have their own walls. No collider is added and the layout is read, not written.
import layout from '../../../world/layout.json';
import { CAMP_DUNE_FEET_ROWS, CAMP_DUNE_GRID_CELLS_ALONG, CAMP_DUNE_GRID_CELLS_OUT } from './campDuneFeet';

// The layout is read here and not through src/scenes/colliders.ts: colliders.ts reads the line of the cliff face
// from this file (one source for it, Ruling 538qd item 3d), so this file must not read colliders.ts back.
interface SandSlab { name: string; centre: readonly number[]; size: readonly number[]; turn_y_deg?: number }
const sand = (layout as unknown as { areas: { id: string; solids: SandSlab[] }[] }).areas
  .find((area) => area.id === '1')!.solids.find((solid) => /^Open sand\b/.test(solid.name));
if (!sand) throw new Error('world/layout.json: area 1 has no "Open sand" floor');

const TURN_RAD = ((sand.turn_y_deg ?? 0) * Math.PI) / 180;
const COS = Math.cos(TURN_RAD);
const SIN = Math.sin(TURN_RAD);
/** Half of the slab along the cliff (its own x) and half of it out from the cliff (its own z), in metres. */
export const CAMP_SAND_HALF_ALONG_M = sand.size[0] / 2;
export const CAMP_SAND_HALF_OUT_M = sand.size[2] / 2;

/**
 * A place on the floor plan in the slab's own frame, turned as the slab is drawn: [along the cliff, out from the
 * slab's middle]. The cliff face and the canyon gap lie at out = -CAMP_SAND_HALF_OUT_M.
 */
export function campSandLocal(x: number, z: number): [number, number] {
  const dx = x - sand!.centre[0];
  const dz = z - sand!.centre[2];
  return [dx * COS - dz * SIN, dx * SIN + dz * COS];
}

/**
 * The camp's side of the line of its cliff face; a place on the line itself, where the canyon gap is, is the camp's.
 * The one source of that line (Ruling 538qd item 3d): the keeping of the walker below, the area id in
 * src/scenes/colliders.ts and "back in the camp" in src/walk/live-states.ts all read it from this file.
 */
export function onCampSideOfCliffFace(x: number, z: number): boolean {
  return campSandLocal(x, z)[1] >= -CAMP_SAND_HALF_OUT_M;
}

/** The slab's own frame back to the floor plan. */
export function campSandWorld(along: number, out: number): [number, number] {
  return [sand!.centre[0] + along * COS + out * SIN, sand!.centre[2] - along * SIN + out * COS];
}

const CELL_ALONG_M = (2 * CAMP_SAND_HALF_ALONG_M) / CAMP_DUNE_GRID_CELLS_ALONG;
const CELL_OUT_M = (2 * CAMP_SAND_HALF_OUT_M) / CAMP_DUNE_GRID_CELLS_OUT;
/** The level sand as strips in the slab's frame, one to a row of the model: [out from, out to, along from, along to]. */
const LEVEL_STRIPS: readonly (readonly [number, number, number, number])[] = CAMP_DUNE_FEET_ROWS.map(([first, end], row) => [
  row * CELL_OUT_M - CAMP_SAND_HALF_OUT_M,
  (row + 1) * CELL_OUT_M - CAMP_SAND_HALF_OUT_M,
  first * CELL_ALONG_M - CAMP_SAND_HALF_ALONG_M,
  end * CELL_ALONG_M - CAMP_SAND_HALF_ALONG_M,
]);
/** A place this near the level sand counts as on it, in metres: the turn to the slab's frame and back is not exact. */
const ON_EDGE_M = 1e-9;

/**
 * Where a step to [x, z] may end: the same place, or, on a dune or past the slab, the nearest place of the level
 * sand. A place behind the line of the cliff face is given back as it came.
 */
export function keepOnCampSand(x: number, z: number): [number, number] {
  const [along, out] = campSandLocal(x, z);
  if (out < -CAMP_SAND_HALF_OUT_M) return [x, z];
  const own = LEVEL_STRIPS[Math.floor((out + CAMP_SAND_HALF_OUT_M) / CELL_OUT_M)];
  if (own && along >= own[2] && along <= own[3]) return [x, z];
  let nearest = Infinity, keptAlong = along, keptOut = out;
  for (const [outFrom, outTo, alongFrom, alongTo] of LEVEL_STRIPS) {
    const a = Math.max(alongFrom, Math.min(alongTo, along));
    const o = Math.max(outFrom, Math.min(outTo, out));
    const d = (a - along) * (a - along) + (o - out) * (o - out);
    if (d < nearest) { nearest = d; keptAlong = a; keptOut = o; }
  }
  if (nearest <= ON_EDGE_M * ON_EDGE_M) return [x, z];
  return campSandWorld(keptAlong, keptOut);
}

// The edge of the dig camp's sand (Area 1), for hand-driven play.
//
// world/layout.json draws the camp's floor as one slab: "Open sand from the cliff out past the camp", 64 m along
// the cliff and 55 m out from it, turned 35 degrees (kit/sheets/camp.md, Open sand extent). The cliffs stand along
// its near side with the canyon gap between them. Its two ends and its far side had nothing: a walker on the keys
// or on a headset's stick walked off the slab, round the ends of the cliffs and on outside the tomb's walls, where
// the area and the state ids follow his place alone (MEASURED, Dec 22, 2026: 156 m in 60 s on a run, to
// `gallery_scorpion_fight` from outside the gallery, no set-back).
//
// The walker is kept on the drawn sand. On its three open sides he stops `CAMP_SAND_EDGE_KEEP_M` short of the
// slab's edge and slides along it. Behind the line of the cliff face nothing here touches him: the canyon and the
// tomb have their own walls. No collider is added and the layout is read, not written.
import { LAYOUT_AREAS } from '../../scenes/colliders';

const sand = LAYOUT_AREAS.find((area) => area.id === '1')!.solids.find((solid) => /^Open sand\b/.test(solid.name));
if (!sand) throw new Error('world/layout.json: area 1 has no "Open sand" floor');

/**
 * How far in from the sand's open edges the walker's middle stops, in metres. The builder's number: the desktop's
 * let-go key puts a thing 0.75 m ahead of him, so a thing let go at the edge still lies on the drawn sand.
 */
export const CAMP_SAND_EDGE_KEEP_M = 1.0;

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

/** The slab's own frame back to the floor plan. */
export function campSandWorld(along: number, out: number): [number, number] {
  return [sand!.centre[0] + along * COS + out * SIN, sand!.centre[2] - along * SIN + out * COS];
}

/**
 * Where a step to [x, z] may end: the same place, or, past one of the sand's three open sides, the nearest place
 * `CAMP_SAND_EDGE_KEEP_M` inside it. A place behind the line of the cliff face is given back as it came.
 */
export function keepOnCampSand(x: number, z: number): [number, number] {
  const [along, out] = campSandLocal(x, z);
  if (out < -CAMP_SAND_HALF_OUT_M) return [x, z];
  const alongMost = CAMP_SAND_HALF_ALONG_M - CAMP_SAND_EDGE_KEEP_M;
  const keptAlong = Math.max(-alongMost, Math.min(alongMost, along));
  const keptOut = Math.min(CAMP_SAND_HALF_OUT_M - CAMP_SAND_EDGE_KEEP_M, out);
  if (keptAlong === along && keptOut === out) return [x, z];
  return campSandWorld(keptAlong, keptOut);
}

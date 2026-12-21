// King 1 and his plinth in ordinary play: the kit's own scripted walk carries the walker from Dig Camp to the
// gallery door (no state is seeded), then live steps (the same stepLiveTicks and layout colliders the engine
// uses) press him against the statue from the aisle, from the door side and from the far side.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision, type BoxCollider } from '../../../scenes/colliders';
import { liveNumbers, stepLiveTicks, type LiveMoveInput } from '../../../walk/live-step';
import { buildFullRouteScript, WalkSimulation } from '../../../walk/simulation';

const n = liveNumbers(config);
const R = n.bodyWidthM / 2;
const idle: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };
const KING = 'Gold king, left 1: King 1';
const PLINTH = 'Plinth, left 1';

function walkFromCampToGalleryDoor(): { sim: WalkSimulation; colliders: BoxCollider[] } {
  const full = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
  const cut = full.findIndex((c) => c.targetStateId === 'gallery_entry');
  const sim = new WalkSimulation(config.seed);
  sim.runScript(full.slice(0, cut + 1));
  return { sim, colliders: buildLayoutColliders() };
}
function face(sim: WalkSimulation, colliders: BoxCollider[], yaw: number): void {
  stepLiveTicks(sim, colliders, n, { ...idle, yawDelta: yaw - sim.state.walker.yaw }, 0);
}
/** Walk ahead until the walker stops gaining ground or `maxM` is covered. Returns metres covered. */
function ahead(sim: WalkSimulation, colliders: BoxCollider[], maxM: number): number {
  const w = sim.state.walker;
  const x0 = w.x, z0 = w.z;
  const ticks = Math.round((maxM * n.tickHz) / n.walkSpeedMps);
  for (let i = 0; i < ticks; i++) {
    const px = w.x, pz = w.z;
    stepLiveTicks(sim, colliders, n, { ...idle, forward: 1 }, 1);
    if (Math.hypot(w.x - px, w.z - pz) < 1e-9) break;
  }
  return Math.hypot(w.x - x0, w.z - z0);
}
function blockers(sim: WalkSimulation, colliders: BoxCollider[], dx: number, dz: number): string[] {
  const w = sim.state.walker;
  return resolveHorizontalCollision(w.x + dx * 0.01, w.y, w.z + dz * 0.01, R, n.eyeHeightM, colliders).collidedWith;
}
const box = (c: BoxCollider) => ({
  minX: c.centre[0] - c.size[0] / 2, maxX: c.centre[0] + c.size[0] / 2,
  minY: c.centre[1] - c.size[1] / 2, maxY: c.centre[1] + c.size[1] / 2,
  minZ: c.centre[2] - c.size[2] / 2, maxZ: c.centre[2] + c.size[2] / 2,
});

/** World bounds of the installed model, read from the file's own position ranges (its one node carries no transform). */
function modelBounds(): { min: number[]; max: number[] } {
  const buf = readFileSync('public/assets/gallery/bay1/king_left1.glb');
  const doc = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8')) as {
    nodes: Array<Record<string, unknown>>;
    meshes: Array<{ primitives: Array<{ attributes: { POSITION: number } }> }>;
    accessors: Array<{ min: number[]; max: number[] }>;
  };
  expect(doc.nodes).toHaveLength(1);
  for (const k of ['matrix', 'translation', 'rotation', 'scale']) expect(doc.nodes[0]).not.toHaveProperty(k);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const m of doc.meshes) for (const p of m.primitives) {
    const a = doc.accessors[p.attributes.POSITION]!;
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i]!, a.min[i]!); max[i] = Math.max(max[i]!, a.max[i]!); }
  }
  return { min, max };
}

describe('King 1 contact, walked from Dig Camp', () => {
  const { colliders: all } = walkFromCampToGalleryDoor();
  const king = box(all.find((c) => c.name === KING)!);
  const plinth = box(all.find((c) => c.name === PLINTH)!);

  it('reaches the gallery door by the scripted walk with nothing seeded', () => {
    const { sim } = walkFromCampToGalleryDoor();
    expect(sim.state.stateId).toBe('gallery_entry');
    expect(sim.state.areaId).toBe('7');
    expect(sim.state.tick).toBeGreaterThan(10000);
    expect(sim.state.visitedAreas).toEqual(expect.arrayContaining(['1', '2', '3', '4', '5', '6', '7']));
    expect(sim.state.mechanisms.escapeActive).toBe(false);
  });

  it('stops the walker at the plinth from the aisle', () => {
    const { sim, colliders } = walkFromCampToGalleryDoor();
    const w = sim.state.walker;
    face(sim, colliders, 0);
    expect(ahead(sim, colliders, 5.2)).toBeCloseTo(5.2, 6);
    face(sim, colliders, Math.PI / 2);
    ahead(sim, colliders, 6);
    expect(w.x).toBeCloseTo(plinth.maxX + R, 6);
    expect(w.z).toBeCloseTo(-75.4, 6);
    expect(blockers(sim, colliders, -1, 0)).toEqual([PLINTH]);
  });

  it('stops the walker at the plinth from the door side, in the gap behind pillar left 1', () => {
    const { sim, colliders } = walkFromCampToGalleryDoor();
    const w = sim.state.walker;
    face(sim, colliders, 0);
    ahead(sim, colliders, 4.35);
    face(sim, colliders, Math.PI / 2);
    ahead(sim, colliders, 3.9);
    expect(w.x).toBeLessThan(king.maxX - R); // beside the statue, past its aisle face
    face(sim, colliders, 0);
    ahead(sim, colliders, 3);
    expect(w.z).toBeCloseTo(plinth.maxZ + R, 6);
    expect(blockers(sim, colliders, 0, -1)).toContain(PLINTH);
  });

  it('stops the walker at the plinth from the far side', () => {
    const { sim, colliders } = walkFromCampToGalleryDoor();
    const w = sim.state.walker;
    face(sim, colliders, 0);
    ahead(sim, colliders, 6.95);
    face(sim, colliders, Math.PI / 2);
    ahead(sim, colliders, 3.6);
    expect(w.x).toBeLessThan(plinth.maxX - R);
    face(sim, colliders, Math.PI);
    ahead(sim, colliders, 3);
    expect(w.z).toBeCloseTo(plinth.minZ - R, 6);
    expect(blockers(sim, colliders, 0, 1)).toEqual([PLINTH]);
  });

  it('keeps the drawn king inside the plinth outline, so the body never meets or passes through the gold', () => {
    const m = modelBounds();
    expect(m.min[1]).toBeCloseTo(plinth.maxY, 3); // feet on the plinth top
    expect(m.max[1]! - m.min[1]!).toBeCloseTo(king.maxY - king.minY, 3); // 3.5 m, as the layout states
    expect(m.min[0]).toBeGreaterThanOrEqual(plinth.minX);
    expect(m.max[0]).toBeLessThanOrEqual(plinth.maxX);
    expect(m.min[2]).toBeGreaterThanOrEqual(plinth.minZ);
    expect(m.max[2]).toBeLessThanOrEqual(plinth.maxZ);
    // The statue's own box lies wholly inside the plinth's outline too: the plinth is what the body meets.
    expect(king.minX).toBeGreaterThanOrEqual(plinth.minX);
    expect(king.maxX).toBeLessThanOrEqual(plinth.maxX);
    expect(king.minZ).toBeGreaterThanOrEqual(plinth.minZ);
    expect(king.maxZ).toBeLessThanOrEqual(plinth.maxZ);
    // Both boxes stand in the walker's band (0.15 m above the floor to eye height).
    const floorY = plinth.minY;
    expect(plinth.maxY).toBeGreaterThan(floorY + 0.15);
    expect(king.minY).toBeLessThan(floorY + n.eyeHeightM);
    console.log('K1 MEASURE', JSON.stringify({ model: m, king, plinth,
      bodyGapFromAisleM: +(plinth.maxX + R - R - m.max[0]!).toFixed(4),
      modelPastStatueBoxTowardAisleM: +(m.max[0]! - king.maxX).toFixed(4) }));
  });
});

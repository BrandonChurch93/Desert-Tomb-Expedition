import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import {
  buildLayoutColliders,
  KEY_ROOM_SLABS,
  keyRoomSlabCentreY,
  resolveHorizontalCollision,
  type BoxCollider,
} from './colliders';

const BODY_R = config.walk.bodyWidthM * 0.5; // 0.20 m
const EYE_H = config.walk.eyeHeightM; // 1.65 m
const FLOOR_Y = -3.5;

function setKeyRoomSlabs(colliders: BoxCollider[], dropProgress: number): void {
  for (const c of colliders) {
    if (c.areaId !== '6') continue;
    const slab = KEY_ROOM_SLABS.find((k) => k.name.test(c.name));
    if (slab) {
      c.centre[1] = keyRoomSlabCentreY(slab, dropProgress);
      c.active = true;
    }
  }
}

/** Walk straight along Z from zStart toward zTarget in small horizontal steps (matching live-step substeps). */
function walkStraightZ(
  colliders: readonly BoxCollider[],
  startX: number,
  zStart: number,
  zTarget: number,
  stepM = 0.05,
  maxSteps = 200,
): { x: number; z: number; steps: number; reached: boolean } {
  const dir = zTarget > zStart ? 1 : -1;
  let x = startX;
  let z = zStart;
  for (let i = 1; i <= maxSteps; i++) {
    const nextZ = z + dir * stepM;
    const res = resolveHorizontalCollision(x, FLOOR_Y, nextZ, BODY_R, EYE_H, colliders, { x, z });
    x = res.x;
    z = res.z;
    if ((dir > 0 && z >= zTarget) || (dir < 0 && z <= zTarget)) {
      return { x, z, steps: i, reached: true };
    }
  }
  return { x, z, steps: maxSteps, reached: false };
}

describe('Order 208 — Key Room rounded & generous doorway collision', () => {
  it('widens both doorway openings while keeping walker centerline inside visible frames', () => {
    const colliders = buildLayoutColliders();
    const bridgeL = colliders.find((c) => c.areaId === '5' && c.name === 'Bridge chamber far wall, part left of opening 1')!;
    const bridgeR = colliders.find((c) => c.areaId === '5' && c.name === 'Bridge chamber far wall, part right of the openings')!;
    const farL = colliders.find((c) => c.areaId === '6' && c.name === 'Key room far wall, part left of opening 1')!;
    const farR = colliders.find((c) => c.areaId === '6' && c.name === 'Key room far wall, part right of the openings')!;

    const entryLeftEdge = bridgeL.centre[0] + bridgeL.size[0] / 2;
    const entryRightEdge = bridgeR.centre[0] - bridgeR.size[0] / 2;
    const entryWidth = entryRightEdge - entryLeftEdge;
    expect(entryWidth).toBeCloseTo(1.44, 3);
    expect(bridgeL.cornerRadius).toBeCloseTo(0.25, 3);
    expect(bridgeR.cornerRadius).toBeCloseTo(0.25, 3);
    // Max walker centerline inside entry doorway stays inside ±0.60 m visible opening
    expect(entryRightEdge - BODY_R).toBeLessThan(0.6);

    const exitLeftEdge = farL.centre[0] + farL.size[0] / 2;
    const exitRightEdge = farR.centre[0] - farR.size[0] / 2;
    const exitWidth = exitRightEdge - exitLeftEdge;
    expect(exitWidth).toBeCloseTo(1.36, 3);
    expect(farL.cornerRadius).toBeCloseTo(0.1, 3);
    expect(farR.cornerRadius).toBeCloseTo(0.1, 3);
    // Max walker centerline inside gallery doorway stays inside ±0.50 m visible opening
    expect(exitRightEdge - BODY_R).toBeLessThan(0.5);
  });

  it('slides off-centre walkers smoothly through the Bridge <-> Key Room doorway in both directions', () => {
    const colliders = buildLayoutColliders();
    setKeyRoomSlabs(colliders, 0);

    // Offsets well outside the old 0.40 m clear centerline and even outside the old 0.60 m jamb face
    for (const x0 of [-0.75, -0.62, -0.5, 0, 0.5, 0.62, 0.75]) {
      // Day walk: Bridge (-64.3) -> Key Room (-66.6)
      const intoKeyRoom = walkStraightZ(colliders, x0, -64.3, -66.6);
      expect(intoKeyRoom.reached, `bridge->keyroom at x=${x0} stuck at (${intoKeyRoom.x.toFixed(3)}, ${intoKeyRoom.z.toFixed(3)})`).toBe(true);

      // Escape sprint: Key Room (-66.6) -> Bridge (-64.3) with faster substep
      const outToBridge = walkStraightZ(colliders, x0, -66.6, -64.3, 0.08);
      expect(outToBridge.reached, `keyroom->bridge at x=${x0} stuck at (${outToBridge.x.toFixed(3)}, ${outToBridge.z.toFixed(3)})`).toBe(true);
    }
  });

  it('slides off-centre walkers smoothly through the Key Room <-> Gallery doorway in both directions (day & escape)', () => {
    const colliders = buildLayoutColliders();
    setKeyRoomSlabs(colliders, 0);

    // Offsets well outside the old 0.30 m clear centerline and outside the old 0.50 m jamb face
    for (const x0 of [-0.65, -0.55, -0.4, 0, 0.4, 0.55, 0.65]) {
      // Day walk: Key Room (-69.3) -> Gallery (-71.2)
      const intoGallery = walkStraightZ(colliders, x0, -69.3, -71.2);
      expect(intoGallery.reached, `keyroom->gallery at x=${x0} stuck at (${intoGallery.x.toFixed(3)}, ${intoGallery.z.toFixed(3)})`).toBe(true);

      // Night escape sprint: Gallery (-71.2) -> Key Room (-69.3)
      const intoKeyRoomEscape = walkStraightZ(colliders, x0, -71.2, -69.3, 0.08);
      expect(
        intoKeyRoomEscape.reached,
        `gallery->keyroom escape at x=${x0} stuck at (${intoKeyRoomEscape.x.toFixed(3)}, ${intoKeyRoomEscape.z.toFixed(3)})`,
      ).toBe(true);
    }
  });

  it('blocks both entry and exit completely when the trap slabs are shut (no gap around widened jambs)', () => {
    const colliders = buildLayoutColliders();
    setKeyRoomSlabs(colliders, 1);

    // Sweep across the entire widened opening width on both slabs
    for (let x0 = -0.8; x0 <= 0.801; x0 += 0.1) {
      // Cannot exit to Gallery while trap is shut
      const tryExit = walkStraightZ(colliders, x0, -69.3, -71.0, 0.05, 80);
      expect(tryExit.reached, `shut far slab leaked at x=${x0.toFixed(2)} -> z=${tryExit.z.toFixed(3)}`).toBe(false);
      expect(tryExit.z).toBeGreaterThan(-70.0);

      // Cannot exit back to Bridge while trap is shut
      const tryBack = walkStraightZ(colliders, x0, -66.6, -64.5, 0.05, 80);
      expect(tryBack.reached, `shut entry slab leaked at x=${x0.toFixed(2)} -> z=${tryBack.z.toFixed(3)}`).toBe(false);
      expect(tryBack.z).toBeLessThan(-66.0);
    }
  });
});

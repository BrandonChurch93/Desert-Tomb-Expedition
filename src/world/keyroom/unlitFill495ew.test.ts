/**
 * Order 495ew, try 2 (lead's Ruling 72 of Dec 25 2026): the Key Room's unlit fill is steady. In the darkest
 * state (no wall torch of the room lit, the Bridge unlit, the torch let go on the far side of the Bridge) it is
 * on in full and the same at every tick: it reads neither the Hall of Pillars' fires nor that far torch. A torch
 * lying nearer dims it smoothly with its distance. Its strength is about 0.84 times the Gallery Hall's unlit
 * floor, in the Gallery's own hue.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { hashString, smoothNoise } from '../../core/random';
import {
  KEYROOM_UNLIT_FILL_FULL_BELOW,
  KEYROOM_UNLIT_FILL_OFF_ABOVE,
  KEYROOM_UNLIT_FILL_OVER_GALLERY,
  KEYROOM_UNLIT_FILL_READ_FULL_WITHIN,
  KEYROOM_UNLIT_FILL_READ_NONE_BEYOND,
  KEYROOM_UNLIT_FLOOR,
  KEYROOM_UNLIT_SAMPLE_POINTS,
  keyroomFireLight,
  keyroomFireReach,
  keyroomUnlitFillShare,
  wearKeyroomUnlitFill,
  type UnlitFillLightEntry,
} from './unlitFill';

/** `unlitEmissiveFloor` in `src/world/gallery/architecture/loader.ts`. */
const GALLERY_UNLIT_FLOOR = [0.0055, 0.007, 0.011] as const;

/** The world steps 60 times a second (`clock.tickHz`). */
const TICK_SECONDS = 1 / 60;

// Cameras of the walk and of the judged views; the reading must not depend on where the walker looks from.
const cameras = (
  [
    [0, -1.9, -65.368, -0.1, 0],
    [0, -1.9, -66, -0.1, 0],
    [0, -1.9, -66, -0.9, 0],
    [0.4, -1.9, -68.5, 0.2, 2.4],
    [-1.5, -1.9, -55.2, -0.1, 1.457],
    [0, -1.9, -71.2, 0, Math.PI],
  ] as const
).map(([x, y, z, pitch, yaw]) => {
  const c = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  c.position.set(x, y, z);
  c.rotation.set(pitch, yaw, 0, 'YXZ');
  c.updateMatrixWorld(true);
  return c;
});

/** A light entry as three hands it over: world position taken into the camera's view space. */
function entry(camera: THREE.Camera, world: readonly [number, number, number], lum: number, reach: number, decay: number): UnlitFillLightEntry {
  return {
    position: new THREE.Vector3(world[0], world[1], world[2]).applyMatrix4(camera.matrixWorldInverse),
    // A grey of the given luminance: the reading uses luminance only.
    color: { r: lum, g: lum, b: lum },
    distance: reach,
    decay,
  };
}

// The hand torch's light as `src/hands/models.ts` makes it: '#ffae54' (luminance 0.5215), reach 16, falloff 1.65,
// strength 10.5 + 1.1 n1(7.5 t) + 0.45 n2(13 t), sitting 0.305 m over the torch and trembling by a centimetre.
const TORCH_LUM_PER_STRENGTH = 0.2126 * 1 + 0.7152 * new THREE.Color('#ffae54').g + 0.0722 * new THREE.Color('#ffae54').b;
const flickerStream = hashString('hands.torch.flicker');
function torchAt(camera: THREE.Camera, lying: readonly [number, number, number], tick: number): UnlitFillLightEntry {
  const t = tick * TICK_SECONDS;
  const n1 = smoothNoise(495, flickerStream, 0, t * 7.5);
  const n2 = smoothNoise(495, flickerStream, 1, t * 13.0);
  const n3 = smoothNoise(495, flickerStream, 2, t * 5.2);
  const strength = 10.5 + n1 * 1.1 + n2 * 0.45;
  return entry(camera, [lying[0] + n3 * 0.01, lying[1] + 0.305 + n1 * 0.012, lying[2] + n2 * 0.01], strength * TORCH_LUM_PER_STRENGTH, 16, 1.65);
}

// The far lights of the darkest state as the page listed them (Order 495ez, tick 16,692): the two Hall of Pillars
// trough fires nearest the Bridge (luminance 3.0 to 3.7 there; made to swing far wider here) and the Hall's roof light.
const troughStream = hashString('test.495ew.troughs');
function farLights(camera: THREE.Camera, tick: number): UnlitFillLightEntry[] {
  const t = tick * TICK_SECONDS;
  const a = 3.5 + 2.5 * smoothNoise(495, troughStream, 0, t * 6.1);
  const b = 3.5 + 2.5 * smoothNoise(495, troughStream, 1, t * 9.7);
  return [entry(camera, [2.15, -2.28, -51.6], a, 26, 1.35), entry(camera, [-2.15, -2.28, -51.6], b, 26, 1.35), entry(camera, [0, 4.85, -40], 7.517, 30, 1.15)];
}

/** Where the let-go torch lies. A: this builder's walk (Order 495ez). B: the Judge's walk (his walker at x 1.4, z -38.08). */
const TORCH_A = [0, -3.42, -52.987] as const;
const TORCH_B = [1.4, -3.42, -38.082] as const;
/** The Key Room's entry doorway on the walk line. */
const DOORWAY_Z = -66;

const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const nearestSample = (p: readonly number[]) => Math.min(...KEYROOM_UNLIT_SAMPLE_POINTS.map((s) => dist(s, p)));

describe('Key Room unlit fill, Order 495ew try 2 (steady)', () => {
  it('stands about 0.84 times the Gallery\'s unlit floor, inside the fitted window, in the Gallery\'s hue', () => {
    expect(KEYROOM_UNLIT_FILL_OVER_GALLERY).toBeGreaterThanOrEqual(0.808);
    expect(KEYROOM_UNLIT_FILL_OVER_GALLERY).toBeLessThanOrEqual(0.861);
    for (let i = 0; i < 3; i++) expect(KEYROOM_UNLIT_FLOOR[i]).toBeCloseTo(GALLERY_UNLIT_FLOOR[i] * KEYROOM_UNLIT_FILL_OVER_GALLERY, 15);
    const [r, g, b] = KEYROOM_UNLIT_FLOOR;
    expect(r / b).toBeCloseTo(GALLERY_UNLIT_FLOOR[0] / GALLERY_UNLIT_FLOOR[2], 12);
    expect(g / b).toBeCloseTo(GALLERY_UNLIT_FLOOR[1] / GALLERY_UNLIT_FLOOR[2], 12);
  });

  it('a material never wears more than the full fill, and gets its own emissive back', () => {
    const stone = new THREE.MeshStandardMaterial({ color: 0x6a5a48 });
    for (const fire of [0, KEYROOM_UNLIT_FILL_FULL_BELOW / 2, KEYROOM_UNLIT_FILL_FULL_BELOW]) {
      const share = keyroomUnlitFillShare(fire, 0);
      expect(share).toBe(1);
      wearKeyroomUnlitFill(stone, share);
      expect([stone.emissive.r, stone.emissive.g, stone.emissive.b]).toEqual([...KEYROOM_UNLIT_FLOOR]);
    }
    wearKeyroomUnlitFill(stone, 0);
    expect([stone.emissive.r, stone.emissive.g, stone.emissive.b]).toEqual([0, 0, 0]);
  });

  it('the marks: full below 0.08, off from 0.3; a light is read in full within 10.5 m, not at all from 12.5 m', () => {
    expect(KEYROOM_UNLIT_FILL_FULL_BELOW).toBe(0.08);
    expect(KEYROOM_UNLIT_FILL_OFF_ABOVE).toBe(0.3);
    expect(KEYROOM_UNLIT_FILL_READ_FULL_WITHIN).toBe(10.5);
    expect(KEYROOM_UNLIT_FILL_READ_NONE_BEYOND).toBe(12.5);
    expect(keyroomUnlitFillShare(KEYROOM_UNLIT_FILL_OFF_ABOVE, 0)).toBe(0);
    expect(keyroomUnlitFillShare(0, 1)).toBe(0);
    expect(keyroomFireReach(0)).toBe(1);
    expect(keyroomFireReach(10.5)).toBe(1);
    expect(keyroomFireReach(11.5)).toBeCloseTo(0.5, 12);
    expect(keyroomFireReach(12.5)).toBe(0);
    expect(keyroomFireReach(40)).toBe(0);
    expect(keyroomFireReach(Number.NaN)).toBe(0);
    let last = 1;
    for (let d = 10; d <= 13; d += 0.01) {
      const r = keyroomFireReach(d);
      expect(r).toBeLessThanOrEqual(last);
      expect(last - r).toBeLessThan(0.008);
      last = r;
    }
  });

  it('the far fires and the far torch lie beyond what is read, with room to spare', () => {
    const lightA = [TORCH_A[0], TORCH_A[1] + 0.305, TORCH_A[2]];
    const lightB = [TORCH_B[0], TORCH_B[1] + 0.305, TORCH_B[2]];
    const headroomA = nearestSample(lightA) - KEYROOM_UNLIT_FILL_READ_NONE_BEYOND;
    console.info(`495ew try 2: torch A lies ${nearestSample(lightA).toFixed(2)} m from the nearest sample point, ${headroomA.toFixed(2)} m beyond what is read; torch B ${nearestSample(lightB).toFixed(2)} m; the Hall of Pillars fires ${nearestSample([2.15, -2.28, -51.6]).toFixed(2)} m`);
    expect(headroomA).toBeGreaterThan(1);
    expect(nearestSample(lightB)).toBeGreaterThan(nearestSample(lightA));
    expect(nearestSample([2.15, -2.28, -51.6]) - KEYROOM_UNLIT_FILL_READ_NONE_BEYOND).toBeGreaterThan(2.5);
    expect(nearestSample([-2.15, -2.28, -51.6]) - KEYROOM_UNLIT_FILL_READ_NONE_BEYOND).toBeGreaterThan(2.5);
  });

  it('is full and identical over 100,000 ticks with the torch at A and at B, from any camera', () => {
    for (const [name, lying] of [['A', TORCH_A], ['B', TORCH_B]] as const) {
      let lo = Infinity;
      let hi = -Infinity;
      let mostRead = 0;
      for (let tick = 0; tick < 100_000; tick++) {
        const camera = cameras[Math.floor(tick / 500) % cameras.length];
        const reading = keyroomFireLight([torchAt(camera, lying, tick), ...farLights(camera, tick)], camera.matrixWorld.elements);
        const share = keyroomUnlitFillShare(reading, 0);
        if (share < lo) lo = share;
        if (share > hi) hi = share;
        if (reading > mostRead) mostRead = reading;
      }
      console.info(`495ew try 2: torch ${name}, 100,000 ticks: fill ${lo} to ${hi} (max minus min ${hi - lo}); largest reading ${mostRead}, ${KEYROOM_UNLIT_FILL_FULL_BELOW - mostRead} under the full mark ${KEYROOM_UNLIT_FILL_FULL_BELOW}`);
      expect(lo).toBe(1);
      expect(hi).toBe(1);
      expect(hi - lo).toBe(0);
      expect(mostRead).toBe(0);
    }
  });

  it('a torch lying nearer dims the fill smoothly with its distance: no switch from inside the room back to B', () => {
    const camera = cameras[0];
    // The torch laid down every 0.25 m along the walk line, steady flame (strength 10.5), from inside the room to B.
    const steady = (z: number) => entry(camera, [0, TORCH_A[1] + 0.305, z], 10.5 * TORCH_LUM_PER_STRENGTH, 16, 1.65);
    let last: number | null = null;
    let worstStep = 0;
    let worstAt = 0;
    let leavesFullAt: number | null = null;
    let offFrom: number | null = null;
    for (let z = -68; z <= TORCH_B[2] + 1e-9; z += 0.25) {
      const share = keyroomUnlitFillShare(keyroomFireLight([steady(z), ...farLights(camera, 0)], camera.matrixWorld.elements), 0);
      if (last !== null) {
        expect(share).toBeGreaterThanOrEqual(last);
        if (share - last > worstStep) { worstStep = share - last; worstAt = z; }
      }
      if (share > 0 && offFrom === null) offFrom = z - 0.25;
      if (share === 1 && leavesFullAt === null) leavesFullAt = z;
      last = share;
    }
    expect(last).toBe(1);
    expect(worstStep).toBeLessThan(0.13);
    expect(leavesFullAt).not.toBeNull();
    const fullZ = leavesFullAt as number;
    console.info(`495ew try 2: torch in 0.25 m steps from z -68 to z ${TORCH_B[2]}: largest change of the fill between neighbouring steps ${worstStep.toFixed(4)} (at z ${worstAt}); off up to z ${offFrom} (${((offFrom as number) - DOORWAY_Z).toFixed(2)} m before the doorway); full from z ${fullZ} on (${(fullZ - DOORWAY_Z).toFixed(2)} m before the doorway, ${nearestSample([0, TORCH_A[1] + 0.305, fullZ]).toFixed(2)} m from the nearest sample point); torch A lies ${(TORCH_A[2] - fullZ).toFixed(2)} m farther`);
    // Full well before A: A keeps a margin even at the flame's brightest.
    expect(TORCH_A[2] - fullZ).toBeGreaterThan(2);
    // The same line with the torch's brightest possible flame (strength 12.05).
    const bright = entry(camera, [0, TORCH_A[1] + 0.305 + 0.012, TORCH_A[2] + 1], 12.05 * TORCH_LUM_PER_STRENGTH, 16, 1.65);
    expect(keyroomFireLight([bright], camera.matrixWorld.elements)).toBe(0);
  });

  it('in the fade zone the flame\'s flicker moves the fill a little, tick to tick, never by a jump', () => {
    const camera = cameras[1];
    let worstTick = 0;
    let worstTickZ = 0;
    const report: string[] = [];
    for (const before of [4, 5, 6, 7, 8, 9]) {
      const lying = [0, TORCH_A[1], DOORWAY_Z + before] as const;
      let lo = Infinity;
      let hi = -Infinity;
      let last: number | null = null;
      let worst = 0;
      for (let tick = 0; tick < 1000; tick++) {
        const share = keyroomUnlitFillShare(keyroomFireLight([torchAt(camera, lying, tick), ...farLights(camera, tick)], camera.matrixWorld.elements), 0);
        if (share < lo) lo = share;
        if (share > hi) hi = share;
        if (last !== null && Math.abs(share - last) > worst) worst = Math.abs(share - last);
        last = share;
      }
      report.push(`${before} m: fill ${lo.toFixed(3)} to ${hi.toFixed(3)} (max minus min ${(hi - lo).toFixed(3)}), largest change between neighbouring ticks ${worst.toFixed(4)}`);
      if (worst > worstTick) { worstTick = worst; worstTickZ = before; }
    }
    console.info(`495ew try 2: torch lying before the doorway, 1,000 ticks each: ${report.join('; ')}; worst tick-to-tick change ${worstTick.toFixed(4)} (at ${worstTickZ} m)`);
    expect(worstTick).toBeLessThan(0.06);
  });

  it('still goes off for the fires of the walk that reach the room', () => {
    const camera = cameras[2];
    const w = camera.matrixWorld.elements;
    const bowls = [entry(camera, [-2.1, -2.9, -64.2], 5.2, 18, 1.46), entry(camera, [2.1, -2.9, -64.2], 5.2, 18, 1.46)];
    expect(keyroomUnlitFillShare(keyroomFireLight(bowls, w), 0)).toBe(0);
    expect(keyroomUnlitFillShare(keyroomFireLight([torchAt(camera, [0.25, -3.5, -65.4], 0)], w), 0)).toBe(0);
    expect(keyroomUnlitFillShare(0, 0.01)).toBe(0);
  });
});

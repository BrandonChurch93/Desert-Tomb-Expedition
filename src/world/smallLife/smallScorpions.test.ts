// Small scorpions of the Hall of Pillars (area 4) and the Blade Bridge (area 5): where they sit, where they hide,
// when they run, and how they are drawn. The walk state table has them scatter away from the walker's light.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { createInitialMechanismState } from '../../scenes/mechanisms';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import { BRIDGE_SMALL_SCORPIONS } from '../bridge/spec';
import { buildBridgeUnit } from '../bridge';
import { PILLARS_MIRRORS, PILLARS_SMALL_SCORPIONS } from '../pillars/spec';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { computeSmallCreaturePose, type SmallCreatureSpec } from '../treasury/spec';
import { attachRoomSmallScorpions, ScatterClock, SMALL_SCORPIONS_PART_ID } from './roomScorpions';
import {
  bridgeSmallScorpionsScattered,
  carriedTorchLight,
  pillarsSmallScorpionsScattered,
  scatterNearLight,
  SMALL_SCORPION_LIGHT_REACH_M,
  stepSmallScorpions,
} from './scatter';

const colliders = buildLayoutColliders().filter((c) => !c.escapeOnly);
const FLOOR_Y = -3.5;
/** The solid whose box holds the point just above the floor, or null on open floor. */
function solidAt(x: number, z: number, areaId: string): BoxCollider | null {
  for (const c of colliders) {
    if (c.areaId !== areaId) continue;
    const inX = Math.abs(x - c.centre[0]) <= c.size[0] / 2;
    const inZ = Math.abs(z - c.centre[2]) <= c.size[2] / 2;
    const inY = FLOOR_Y + 0.05 >= c.centre[1] - c.size[1] / 2 && FLOOR_Y + 0.05 <= c.centre[1] + c.size[1] / 2;
    if (inX && inZ && inY) return c;
  }
  return null;
}

const rooms: ReadonlyArray<{ name: string; areaId: string; specs: readonly SmallCreatureSpec[]; minX: number; maxX: number; minZ: number; maxZ: number }> = [
  { name: 'Hall of Pillars', areaId: '4', specs: PILLARS_SMALL_SCORPIONS, minX: -5, maxX: 5, minZ: -53, maxZ: -28 },
  { name: 'Blade Bridge', areaId: '5', specs: BRIDGE_SMALL_SCORPIONS, minX: -2.75, maxX: 2.75, minZ: -65, maxZ: -54 },
];

describe('small scorpions of areas 4 and 5: placement against world/layout.json', () => {
  for (const room of rooms) {
    it(`${room.name}: each sits on open floor in the room, off the walker's line, and runs straight into one dark solid`, () => {
      expect(room.specs.length).toBeGreaterThanOrEqual(3);
      for (const spec of room.specs) {
        const [hx, hy, hz] = spec.homePos;
        expect(spec.kind).toBe('scorpion');
        expect(hy).toBeLessThan(-3.4); // on the floor: Treasury's pose keeps it at the floor level, -3.5
        expect(hx).toBeGreaterThan(room.minX); expect(hx).toBeLessThan(room.maxX);
        expect(hz).toBeGreaterThan(room.minZ); expect(hz).toBeLessThan(room.maxZ);
        expect(solidAt(hx, hz, room.areaId), `${spec.id} home`).toBeNull();
        expect(Math.abs(hx), `${spec.id} off the centre line`).toBeGreaterThanOrEqual(0.9);
        const hide = solidAt(spec.hidePos[0], spec.hidePos[2], room.areaId);
        expect(hide, `${spec.id} hide`).not.toBeNull();
        // Away from the centre line, and no other solid on the way.
        expect(Math.abs(spec.hidePos[0])).toBeGreaterThan(Math.abs(hx));
        for (let k = 1; k <= 40; k++) {
          const u = k / 40;
          const at = solidAt(hx + (spec.hidePos[0] - hx) * u, hz + (spec.hidePos[2] - hz) * u, room.areaId);
          if (at) { expect(at.name, `${spec.id} first solid met`).toBe(hide!.name); break; }
        }
        // A short run: under 2 m.
        expect(Math.hypot(spec.hidePos[0] - hx, spec.hidePos[2] - hz)).toBeLessThan(2.0);
      }
    });
  }
  it('Hall of Pillars: none within 0.9 m of a mirror', () => {
    for (const spec of PILLARS_SMALL_SCORPIONS) {
      for (const mirror of PILLARS_MIRRORS) {
        expect(Math.hypot(spec.homePos[0] - mirror.centre[0], spec.homePos[2] - mirror.centre[2])).toBeGreaterThan(0.9);
      }
    }
  });
  it('Blade Bridge: none over the shaft or on the span (z -56 to -63.5)', () => {
    for (const spec of BRIDGE_SMALL_SCORPIONS) {
      expect(spec.homePos[2] > -56 || spec.homePos[2] < -63.5).toBe(true);
      expect(spec.hidePos[2] > -56 || spec.hidePos[2] < -63.5).toBe(true);
    }
  });
  it('the game state holds one flag per scorpion, all false at the start', () => {
    const m = createInitialMechanismState(1);
    expect(m.pillarsSmallScorpionsScattered).toEqual(PILLARS_SMALL_SCORPIONS.map(() => false));
    expect(m.bridgeSmallScorpionsScattered).toEqual(BRIDGE_SMALL_SCORPIONS.map(() => false));
  });
});

describe('small scorpions of areas 4 and 5: when they run', () => {
  it('the walker\'s light is a burning torch in a hand or riding, not one left lying or unlit', () => {
    expect(carriedTorchLight({ lit: true, location: 'other_hand' }, '4', 1, -30)).toEqual({ areaId: '4', x: 1, z: -30 });
    expect(carriedTorchLight({ lit: true, location: 'rides_at' }, '5', 0, -55)).not.toBeNull();
    expect(carriedTorchLight({ lit: false, location: 'main_hand' }, '4', 1, -30)).toBeNull();
    expect(carriedTorchLight({ lit: true, location: 'ground' }, '4', 1, -30)).toBeNull();
  });
  it('only the scorpions within reach of the light run, and they stay run', () => {
    const flags = PILLARS_SMALL_SCORPIONS.map(() => false);
    // The last one down the hall, lit from the far side: no other scorpion is within reach of that point.
    const [x, , z] = PILLARS_SMALL_SCORPIONS[3].homePos;
    expect(scatterNearLight(flags, PILLARS_SMALL_SCORPIONS, x, z - SMALL_SCORPION_LIGHT_REACH_M - 0.05)).toBe(0);
    expect(scatterNearLight(flags, PILLARS_SMALL_SCORPIONS, x, z - SMALL_SCORPION_LIGHT_REACH_M + 0.05)).toBe(1);
    expect(flags).toEqual([false, false, false, true]);
    expect(scatterNearLight(flags, PILLARS_SMALL_SCORPIONS, 0, -200)).toBe(0);
    expect(flags).toEqual([false, false, false, true]);
  });
  it('a light in another room, or no light, moves none', () => {
    const m = createInitialMechanismState(1);
    stepSmallScorpions(m, null);
    stepSmallScorpions(m, { areaId: '3', x: PILLARS_SMALL_SCORPIONS[0].homePos[0], z: PILLARS_SMALL_SCORPIONS[0].homePos[2] });
    stepSmallScorpions(m, { areaId: '4', x: BRIDGE_SMALL_SCORPIONS[0].homePos[0], z: BRIDGE_SMALL_SCORPIONS[0].homePos[2] });
    expect(m.pillarsSmallScorpionsScattered).toEqual([false, false, false, false]);
    expect(m.bridgeSmallScorpionsScattered).toEqual([false, false, false]);
  });
  it('the hall\'s trough fire sends them off in the order of its run: down the left side, back up the right', () => {
    const m = createInitialMechanismState(1);
    m.pillarsOilLit = true;
    const seen: string[] = [];
    for (const p of [0, 0.05, 0.1, 0.2, 0.3, 0.6, 0.65, 0.8, 0.9, 1]) {
      m.pillarsOilFireProgress = p;
      stepSmallScorpions(m, null);
      seen.push(m.pillarsSmallScorpionsScattered.map((f) => (f ? 1 : 0)).join(''));
    }
    // scorpions 1 and 3 sit by the left trough, 4 and 2 by the right (PILLARS_FIRE_RACE in src/world/pillars/spec.ts)
    expect(seen).toEqual(['0000', '0000', '1000', '1000', '1010', '1010', '1011', '1011', '1111', '1111']);
    expect(m.bridgeSmallScorpionsScattered).toEqual([false, false, false]);
  });
  it('the bridge room\'s basin sends off the near ledge, the far bowls the far ledge', () => {
    const m = createInitialMechanismState(1);
    m.bridgeOilBasinLit = true;
    stepSmallScorpions(m, null);
    expect(m.bridgeSmallScorpionsScattered).toEqual([true, true, false]);
    m.bridgeFarBowlsLit = true;
    stepSmallScorpions(m, null);
    expect(m.bridgeSmallScorpionsScattered).toEqual([true, true, true]);
  });
  it('a view staged with the fires lit and no tick run draws none out on the floor', () => {
    const m = createInitialMechanismState(1);
    expect(pillarsSmallScorpionsScattered(m)).toEqual([false, false, false, false]);
    expect(bridgeSmallScorpionsScattered(m)).toEqual([false, false, false]);
    m.pillarsOilLit = true; m.pillarsOilFireProgress = 1;
    m.bridgeOilBasinLit = true; m.bridgeFarBowlsLit = true;
    expect(pillarsSmallScorpionsScattered(m)).toEqual([true, true, true, true]);
    expect(bridgeSmallScorpionsScattered(m)).toEqual([true, true, true]);
    expect(m.pillarsSmallScorpionsScattered).toEqual([false, false, false, false]); // the state itself is not written by a draw
  });
});

/** A scorpion-shaped stand for the file read: one small mesh with uv. */
function fakeIo(fail = false): BlenderAssetIo & { glbReads: string[]; mapReads: string[] } {
  const glbReads: string[] = []; const mapReads: string[] = [];
  return {
    glbReads, mapReads,
    loadGlb: async (url) => {
      glbReads.push(url);
      if (fail) throw new Error('no file');
      const root = new THREE.Group();
      root.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.06), new THREE.MeshStandardMaterial()));
      return root;
    },
    loadTexture: async (url) => { mapReads.push(url); return new THREE.Texture(); },
  };
}

describe('small scorpions of areas 4 and 5: how they are drawn', () => {
  it('the scatter clock: true on the first call is already hidden, a later turn starts the run then', () => {
    const clock = new ScatterClock(3);
    clock.tick(5);
    clock.set([true, false, false]);
    expect(clock.times()[0]).toBeLessThan(-1000);
    expect(clock.times().slice(1)).toEqual([null, null]);
    clock.tick(7.5);
    clock.set([true, true, false]);
    expect(clock.times()[1]).toBe(7.5);
    clock.tick(9);
    clock.set([true, true, false]);
    expect(clock.times()[1]).toBe(7.5);
    clock.set([true, false, false]);
    expect(clock.times()[1]).toBeNull();
  });
  it('one instanced mesh per room with the built scorpion part; each scorpion runs from home to its dark place', async () => {
    const group = new THREE.Group();
    const io = fakeIo();
    const handle = await attachRoomSmallScorpions(group, { unit: 'pillars', areaId: '4', specs: PILLARS_SMALL_SCORPIONS }, io, () => true);
    expect(handle).not.toBeNull();
    const h = handle!;
    expect(io.glbReads).toEqual(['assets/treasury/small_scorpion.glb']);
    expect(io.mapReads.length).toBe(3);
    expect(h.mesh.name).toBe('pillars_small_scorpions');
    expect(h.mesh.count).toBe(PILLARS_SMALL_SCORPIONS.length);
    expect(group.getObjectByName('pillars_small_scorpions')).toBe(h.mesh);
    expect(h.mesh.userData.isStandIn).toBe(false);
    expect(resolveObjectPartId(h.mesh)).toBe(SMALL_SCORPIONS_PART_ID);
    expect(isPartStandIn(SMALL_SCORPIONS_PART_ID)).toBe(false);

    const at = (i: number): THREE.Vector3 => {
      const mat = new THREE.Matrix4(); h.mesh.getMatrixAt(i, mat);
      return new THREE.Vector3().setFromMatrixPosition(mat);
    };
    h.update(2);
    h.setScattered([false, false, false, false]);
    for (let i = 0; i < PILLARS_SMALL_SCORPIONS.length; i++) {
      const spec = PILLARS_SMALL_SCORPIONS[i];
      expect(Math.hypot(at(i).x - spec.homePos[0], at(i).z - spec.homePos[2])).toBeLessThan(0.05);
      expect(at(i).y).toBeCloseTo(FLOOR_Y, 5);
    }
    h.setScattered([false, true, false, false]);
    expect(h.scatterStartTimes()).toEqual([null, 2, null, null]);
    const spec = PILLARS_SMALL_SCORPIONS[1];
    h.update(2 + spec.scatterDelayS + spec.scatterDurationS / 2);
    const mid = at(1);
    expect(Math.hypot(mid.x - spec.homePos[0], mid.z - spec.homePos[2])).toBeGreaterThan(0.2);
    h.update(2 + spec.scatterDelayS + spec.scatterDurationS + 0.01);
    expect(at(1).x).toBeCloseTo(spec.hidePos[0], 5);
    expect(at(1).z).toBeCloseTo(spec.hidePos[2], 5);
    expect(Math.hypot(at(0).x - PILLARS_SMALL_SCORPIONS[0].homePos[0], at(0).z - PILLARS_SMALL_SCORPIONS[0].homePos[2])).toBeLessThan(0.05);
    // Treasury's own run is what moved it
    const pose = computeSmallCreaturePose(spec, 1, 2 + spec.scatterDelayS + spec.scatterDurationS + 0.01, 2);
    expect(at(1).x).toBeCloseTo(pose.x, 5);
    expect(at(1).y).toBeCloseTo(pose.y, 5);
    expect(at(1).z).toBeCloseTo(pose.z, 5);

    h.dispose();
    expect(group.getObjectByName('pillars_small_scorpions')).toBeUndefined();
  });
  it('files that cannot be read: nothing is drawn, nothing is added', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const group = new THREE.Group();
    expect(await attachRoomSmallScorpions(group, { unit: 'bridge', areaId: '5', specs: BRIDGE_SMALL_SCORPIONS }, fakeIo(true), () => true)).toBeNull();
    expect(await attachRoomSmallScorpions(group, { unit: 'bridge', areaId: '5', specs: BRIDGE_SMALL_SCORPIONS }, null, () => true)).toBeNull();
    expect(await attachRoomSmallScorpions(group, { unit: 'bridge', areaId: '5', specs: BRIDGE_SMALL_SCORPIONS }, fakeIo(), () => false)).toBeNull();
    expect(group.children.length).toBe(0);
    warn.mockRestore();
  });
  it('the bridge unit puts its three on, keeps the scatter time set before they were read, and takes them off', async () => {
    const unit = buildBridgeUnit({ smallScorpionAssets: fakeIo() });
    unit.update(3);
    unit.setSmallScorpionsScattered([false, false, false]);
    unit.update(4);
    unit.setSmallScorpionsScattered([true, false, false]);
    expect(await unit.smallScorpionsReady).toBe(true);
    const h = unit.getSmallScorpions()!;
    expect(h.mesh.name).toBe('bridge_small_scorpions');
    expect(h.mesh.count).toBe(3);
    expect(h.scatterStartTimes()).toEqual([4, null, null]);
    expect(unit.group.getObjectByName('bridge_small_scorpions')).toBe(h.mesh);
    unit.dispose();
    expect(unit.getSmallScorpions()).toBeNull();
    expect(unit.group.getObjectByName('bridge_small_scorpions')).toBeUndefined();
    const none = buildBridgeUnit({ smallScorpionAssets: false });
    expect(await none.smallScorpionsReady).toBe(false);
    none.dispose();
  });
});

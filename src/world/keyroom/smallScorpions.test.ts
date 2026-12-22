// The key room's small scorpions in hand-driven play: they sit still until the walker carries his lit torch into
// the room, then scatter from it to the foot of the walls, each a little differently, and never touch him
// (config/showcase.json, creatures.small; kit/09-QA-GAUNTLET.md, row 8; src/walk/STATE-TABLE.md, area 6).
// Every walk here goes through what a person's input reaches: the live tick on desktop keys and the session frame
// on a headset's stick. How one moves is the treasury's `computeSmallCreaturePose`; this file holds no copy of it.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { buildLayoutColliders, keyRoomSide } from '../../scenes/colliders';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { computeSmallCreaturePose } from '../treasury/spec';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from '../treasury/smallScorpionsAsset';
import { KEYROOM_BUILT_ASSETS } from './assetManifest';
import { buildKeyroomUnit } from './index';
import { KEYROOM_BOUNDS, KEYROOM_PEDESTAL } from './spec';
import { KEYROOM_SMALL_CREATURES, keyroomSmallCreaturePose } from './smallScorpions';
import {
  attachKeyroomSmallScorpions,
  KEYROOM_SMALL_SCORPIONS_MESH_NAME,
  KEYROOM_SMALL_SCORPIONS_PART_ID,
} from './smallScorpionsMount';

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(config);
const colliders = buildLayoutColliders();
const N = KEYROOM_SMALL_CREATURES.length;
/** The walker's body is 0.2 m round him; a small scorpion is 0.16 m long. Nearer than this is a touch. */
const TOUCH_M = 0.2 + 0.08;

/** A walker on the far ledge before the key room's doorway, with what he carries there in ordinary play. */
function onFarLedge(torchLit = true, x = 0): WalkSimulation {
  const sim = new WalkSimulation(config.seed);
  const s = sim.state;
  s.areaId = '5';
  s.walker.x = x; s.walker.y = -3.5; s.walker.z = -65.0; s.walker.yaw = 0;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = torchLit;
  s.tools.inventory.prybar.location = 'main_hand';
  return sim;
}
const startOf = (sim: WalkSimulation): number | null => {
  const m = sim.state.mechanisms;
  return m.keyRoomSmallCreaturesScattered ? m.keyRoomSmallCreaturesScatteredAtS : null;
};
const poses = (sim: WalkSimulation) =>
  KEYROOM_SMALL_CREATURES.map((_, i) => keyroomSmallCreaturePose(i, sim.state.elapsedSeconds, startOf(sim)));
/** The nearest a scorpion that is still drawn comes to the walker now. */
function nearest(sim: WalkSimulation): number {
  const w = sim.state.walker;
  return Math.min(Infinity, ...poses(sim).filter((p) => p.shown > 0).map((p) => Math.hypot(p.x - w.x, p.z - w.z)));
}
/** Walks (or runs) toward a point of the floor for some ticks through the live tick; `each` after every tick. */
function toward(sim: WalkSimulation, target: () => readonly [number, number], ticks: number, run: boolean, each?: () => void): void {
  for (let i = 0; i < ticks; i++) {
    const w = sim.state.walker;
    const [tx, tz] = target();
    if (Math.hypot(tx - w.x, tz - w.z) < 0.02) { sim.stepOneTick(); each?.(); continue; }
    w.yaw = Math.atan2(-(tx - w.x), -(tz - w.z));
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run }, 1);
    each?.();
  }
}

describe('where the key room small scorpions sit and hide', () => {
  it('the walk starts with them sitting', () => {
    const m = new WalkSimulation(config.seed).state.mechanisms;
    expect(m.keyRoomSmallCreaturesScattered).toBe(false);
    expect(m.keyRoomSmallCreaturesScatteredAtS).toBe(-1);
    expect(N).toBe(3);
  });

  it('each sits on the floor of the room, clear of the way through, the pedestal and the walls', () => {
    for (const s of KEYROOM_SMALL_CREATURES) {
      const [x, y, z] = s.homePos;
      expect(s.kind).toBe('scorpion');
      expect(y).toBe(KEYROOM_BOUNDS.floorLevel);
      expect(x).toBeGreaterThan(KEYROOM_BOUNDS.min[0] + 0.3);
      expect(x).toBeLessThan(KEYROOM_BOUNDS.max[0] - 0.3);
      expect(z).toBeGreaterThan(KEYROOM_BOUNDS.min[2] + 0.3);
      expect(z).toBeLessThan(KEYROOM_BOUNDS.max[2] - 0.3);
      // The way through the two doorways is x 0; the walker's body is 0.2 m round him.
      expect(Math.abs(x)).toBeGreaterThan(0.2 + 0.3);
      expect(Math.hypot(x - KEYROOM_PEDESTAL.center[0], z - KEYROOM_PEDESTAL.center[2])).toBeGreaterThan(0.9);
      expect(s.scale * 0.157).toBeGreaterThan(0.1);
      expect(s.scale * 0.157).toBeLessThan(0.16);
    }
  });

  it('each crack is at the foot of a wall, out of the doorways, and each run misses the pedestal', () => {
    for (const s of KEYROOM_SMALL_CREATURES) {
      const [x, y, z] = s.hidePos;
      expect(y).toBe(KEYROOM_BOUNDS.floorLevel);
      const toWall = Math.min(x - KEYROOM_BOUNDS.min[0], KEYROOM_BOUNDS.max[0] - x, z - KEYROOM_BOUNDS.min[2], KEYROOM_BOUNDS.max[2] - z);
      expect(toWall).toBeGreaterThan(0);
      expect(toWall).toBeLessThan(0.1);
      expect(Math.abs(x)).toBeGreaterThan(0.6);
      for (let u = 0; u <= 1; u += 0.05) {
        const px = s.homePos[0] + (x - s.homePos[0]) * u, pz = s.homePos[2] + (z - s.homePos[2]) * u;
        expect(Math.max(Math.abs(px - KEYROOM_PEDESTAL.center[0]), Math.abs(pz - KEYROOM_PEDESTAL.center[2]))).toBeGreaterThan(0.4 + 0.3);
      }
    }
  });

  it('each runs a little differently, and away from the doorway the light comes in by', () => {
    const len = (i: number) => Math.hypot(
      KEYROOM_SMALL_CREATURES[i].hidePos[0] - KEYROOM_SMALL_CREATURES[i].homePos[0],
      KEYROOM_SMALL_CREATURES[i].hidePos[2] - KEYROOM_SMALL_CREATURES[i].homePos[2],
    );
    expect(new Set(KEYROOM_SMALL_CREATURES.map((s) => s.scatterDelayS)).size).toBe(N);
    expect(new Set(KEYROOM_SMALL_CREATURES.map((s) => s.scatterDurationS)).size).toBe(N);
    expect(new Set(KEYROOM_SMALL_CREATURES.map((_, i) => len(i).toFixed(2))).size).toBe(N);
    for (const s of KEYROOM_SMALL_CREATURES) {
      // Away from the middle line of the room, where he comes in.
      expect(Math.abs(s.hidePos[0])).toBeGreaterThan(Math.abs(s.homePos[0]) + 0.5);
      // Deep in the room: farther from the entry doorway than he runs in the time of its run.
      const fromDoor = Math.min(...[-0.4, 0, 0.4].map((dx) => Math.hypot(s.hidePos[0] - dx, s.hidePos[2] - KEYROOM_BOUNDS.max[2])));
      expect(fromDoor).toBeGreaterThan((s.scatterDelayS + s.scatterDurationS) * config.walk.runSpeedMps + TOUCH_M);
    }
  });
});

describe('how a key room small scorpion moves is the treasury\'s', () => {
  it('the place and the turn at every time are what computeSmallCreaturePose gives for the key room\'s spec', () => {
    for (let i = 0; i < N; i++) {
      for (const start of [null, 10]) {
        for (const t of [0, 3.3, 10, 10.05, 10.2, 10.5, 10.9, 12]) {
          const mine = keyroomSmallCreaturePose(i, t, start);
          const theirs = computeSmallCreaturePose(KEYROOM_SMALL_CREATURES[i], i, t, start);
          expect([mine.x, mine.y, mine.z, mine.yaw]).toEqual([theirs.x, theirs.y, theirs.z, theirs.yaw]);
          expect(mine.y).toBe(KEYROOM_BOUNDS.floorLevel);
        }
      }
    }
  });

  it('it sits within a finger of its place until the light comes', () => {
    for (let i = 0; i < N; i++) {
      for (let t = 0; t < 30; t += 0.37) {
        const p = keyroomSmallCreaturePose(i, t, null);
        expect(Math.hypot(p.x - KEYROOM_SMALL_CREATURES[i].homePos[0], p.z - KEYROOM_SMALL_CREATURES[i].homePos[2])).toBeLessThan(0.03);
        expect(p.shown).toBe(1);
      }
    }
  });

  it('it runs to its crack facing the way it goes, goes into it and is gone', () => {
    for (let i = 0; i < N; i++) {
      const s = KEYROOM_SMALL_CREATURES[i];
      const dx = s.hidePos[0] - s.homePos[0], dz = s.hidePos[2] - s.homePos[2];
      const len = Math.hypot(dx, dz);
      // The run is on a line where the step in x equals the step in z.
      expect(dx).toBeCloseTo(dz, 6);
      const at = (u: number) => keyroomSmallCreaturePose(i, 20 + s.scatterDelayS + u * s.scatterDurationS, 20);
      expect(at(0).x).toBeCloseTo(s.homePos[0], 9);
      expect(at(0).z).toBeCloseTo(s.homePos[2], 9);
      expect(at(0).shown).toBe(1);
      for (const u of [0.25, 0.4, 0.6, 0.8]) {
        const p = at(u);
        // The model's claws are on +z: turned by yaw about the upright it faces (sin yaw, cos yaw).
        expect((Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / len).toBeGreaterThan(Math.cos(0.2));
        expect(p.shown).toBe(1);
        // On the straight line from its place to its crack.
        expect(Math.abs((p.x - s.homePos[0]) * dz - (p.z - s.homePos[2]) * dx) / len).toBeLessThan(1e-9);
      }
      expect(at(0.95).shown).toBeGreaterThan(0);
      expect(at(0.95).shown).toBeLessThan(0.5);
      const end = at(1.001);
      expect(end.shown).toBe(0);
      expect(end.x).toBeCloseTo(s.hidePos[0], 9);
      expect(end.z).toBeCloseTo(s.hidePos[2], 9);
      expect(keyroomSmallCreaturePose(i, 99, 20).shown).toBe(0);
    }
  });
});

describe('the key room small scorpions in hand-driven play: desktop keys', () => {
  it('they sit while he stands outside with his light, and scatter at the tick he carries it in', () => {
    const sim = onFarLedge();
    for (let i = 0; i < 2 * nums.tickHz; i++) sim.stepOneTick();
    expect(sim.state.mechanisms.keyRoomSmallCreaturesScattered).toBe(false);
    let inAt = -1;
    toward(sim, () => [0, -67.0], 3 * nums.tickHz, false, () => {
      const inside = keyRoomSide(sim.state.walker.z) === 1;
      if (inside && inAt < 0) inAt = sim.state.elapsedSeconds;
      expect(sim.state.mechanisms.keyRoomSmallCreaturesScattered).toBe(inside || inAt >= 0);
    });
    expect(inAt).toBeGreaterThan(0);
    expect(sim.state.mechanisms.keyRoomSmallCreaturesScatteredAtS).toBe(inAt);
    // A second and a half on, each is in its crack.
    for (let i = 0; i < 1.5 * nums.tickHz; i++) sim.stepOneTick();
    expect(poses(sim).map((p) => p.shown)).toEqual([0, 0, 0]);
  });

  it('with the torch unlit, or lit but not in a hand, they sit as he walks the room', () => {
    for (const how of ['unlit', 'put away'] as const) {
      const sim = onFarLedge(how !== 'unlit');
      if (how === 'put away') sim.state.tools.inventory.torch.location = 'rides_at';
      toward(sim, () => [0, -69.5], 5 * nums.tickHz, false);
      expect(keyRoomSide(sim.state.walker.z)).toBe(1);
      expect(sim.state.walker.z).toBeLessThan(-69.3);
      expect(sim.state.mechanisms.keyRoomSmallCreaturesScattered).toBe(false);
      expect(poses(sim).map((p) => p.shown)).toEqual([1, 1, 1]);
    }
  });

  it('none touches the walker: he runs in from each side of the doorway at each one, and after it as it runs', () => {
    let least = Infinity, runs = 0, worst = '';
    for (const x of [-0.35, -0.2, 0, 0.2, 0.35]) {
      for (let target = 0; target < N; target++) {
        for (const run of [true, false]) {
          const sim = onFarLedge(true, x);
          // After it, wherever it is; when it is gone, on to the next that is left.
          toward(sim, () => {
            const all = poses(sim);
            const p = all[target].shown > 0 ? all[target] : all.find((q) => q.shown > 0);
            return p ? [p.x, p.z] : [sim.state.walker.x, sim.state.walker.z];
          }, 5 * nums.tickHz, run, () => {
            const n = nearest(sim);
            if (n < least) {
              least = n;
              worst = `from x ${x} at ${target} run ${run} tick ${sim.state.tick} walker ${sim.state.walker.x.toFixed(2)}, ${sim.state.walker.z.toFixed(2)} ${JSON.stringify(poses(sim))}`;
            }
          });
          expect(sim.state.mechanisms.keyRoomSmallCreaturesScattered).toBe(true);
          expect(poses(sim).map((p) => p.shown)).toEqual([0, 0, 0]);
          runs++;
        }
      }
    }
    expect(runs).toBe(30);
    expect(least, worst).toBeGreaterThan(TOUCH_M);
  });

  it('where each is follows from the walk alone: the same walk twice gives the same places at every tick', () => {
    const walk = (): string[] => {
      const sim = onFarLedge();
      const seen: string[] = [];
      toward(sim, () => [-0.6, -67.3], 4 * nums.tickHz, false, () => { seen.push(JSON.stringify(poses(sim))); });
      return seen;
    };
    const a = walk();
    expect(walk()).toEqual(a);
    expect(new Set(a).size).toBeGreaterThan(30);
  });

  it('once in their cracks they stay there: through the ceiling set-back and his next way in', () => {
    const sim = onFarLedge();
    toward(sim, () => [-0.6, -67.3], 3 * nums.tickHz, false);
    const at = sim.state.mechanisms.keyRoomSmallCreaturesScatteredAtS;
    expect(at).toBeGreaterThan(0);
    while (interactLive(sim, nums).action === 'light_keyroom_torch') { /* light what is in reach first */ }
    expect(sim.state.mechanisms.keyTaken).toBe(true);
    for (let i = 0; i < 22 * nums.tickHz && sim.state.danger.setBackCount === 0; i++) sim.stepOneTick();
    expect(sim.state.danger.lastSetBack?.id).toBe('sb_keyroom_ceiling');
    expect(sim.state.mechanisms.keyTaken).toBe(false);
    toward(sim, () => [0, -66.6], 2 * nums.tickHz, false);
    expect(sim.state.mechanisms.keyRoomSmallCreaturesScattered).toBe(true);
    expect(sim.state.mechanisms.keyRoomSmallCreaturesScatteredAtS).toBe(at);
    expect(poses(sim).map((p) => p.shown)).toEqual([0, 0, 0]);
  });
});

describe('the key room small scorpions in hand-driven play: a headset', () => {
  const session = sessionNumbers(config);
  const hand = (position: [number, number, number], stick: [number, number] = [0, 0]): SessionHandSample => ({
    kind: 'controller', position, quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick, stickPressed: false,
  });
  const head = { position: [0, 1.6, 0] as [number, number, number], quaternion: [0, 0, 0, 1] as [number, number, number, number] };

  it('the other hand\'s stick walks him in with the lit torch, and they scatter at the tick he is in', () => {
    const sim = onFarLedge();
    const rig = newSessionRigState();
    const still: SessionSample = { head, left: hand([-0.2, 1.2, -0.3]), right: hand([0.2, 1.0, -0.2]) };
    const walking: SessionSample = { ...still, left: hand([-0.2, 1.2, -0.3], [0, -1]) };
    for (let i = 0; i < nums.tickHz; i++) stepSessionFrame(sim, colliders, nums, session, rig, still, 1);
    expect(sim.state.walker.z).toBeCloseTo(-65.0, 6);
    expect(sim.state.mechanisms.keyRoomSmallCreaturesScattered).toBe(false);
    let inAt = -1;
    for (let i = 0; i < 3 * nums.tickHz; i++) {
      stepSessionFrame(sim, colliders, nums, session, rig, walking, 1);
      const inside = keyRoomSide(sim.state.walker.z) === 1;
      if (inside && inAt < 0) inAt = sim.state.elapsedSeconds;
      expect(sim.state.mechanisms.keyRoomSmallCreaturesScattered).toBe(inAt >= 0);
    }
    expect(inAt).toBeGreaterThan(0);
    expect(sim.state.walker.z).toBeLessThan(-67);
    expect(sim.state.mechanisms.keyRoomSmallCreaturesScatteredAtS).toBe(inAt);
    expect(poses(sim).map((p) => p.shown)).toEqual([0, 0, 0]);
  });
});

describe('the key room small scorpions as drawn', () => {
  const paths = [TREASURY_SMALL_SCORPION_GLB, TREASURY_SMALL_SCORPION_ALBEDO, TREASURY_SMALL_SCORPION_NORMAL, TREASURY_SMALL_SCORPION_ORM];

  it('the treasury\'s built model and its maps are on disk and listed for the key room; the part is built', () => {
    expect(KEYROOM_BUILT_ASSETS[KEYROOM_SMALL_SCORPIONS_PART_ID]).toEqual(paths.map((p) => `/${p}`));
    for (const p of paths) expect(existsSync(new URL(`../../../public/${p}`, import.meta.url))).toBe(true);
    const parts = JSON.parse(readFileSync(new URL('../../../parts/PARTS.json', import.meta.url), 'utf8'));
    const part = parts.units.treasury.parts.find((p: { id: string }) => p.id === KEYROOM_SMALL_SCORPIONS_PART_ID);
    expect(part.state).toBe('built');
  });

  function fakeIo(read: string[]): { io: BlenderAssetIo; geometry: THREE.BufferGeometry; maps: THREE.Texture[] } {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.05, 0, 0, 0, 0, 0.08], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    const maps: THREE.Texture[] = [];
    return {
      geometry,
      maps,
      io: {
        loadGlb: async (url) => {
          read.push(url);
          const scene = new THREE.Group();
          scene.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial()));
          return scene;
        },
        loadTexture: async (url) => {
          read.push(url);
          const t = new THREE.Texture({ width: 4, height: 4 } as unknown as HTMLImageElement);
          maps.push(t);
          return t;
        },
      },
    };
  }

  it('one instanced mesh of the three on the built part, placed by the pose; in its crack one is drawn at no size', async () => {
    const group = new THREE.Group();
    const read: string[] = [];
    const { io } = fakeIo(read);
    const handle = await attachKeyroomSmallScorpions(group, io, () => true);
    expect(handle).not.toBeNull();
    if (!handle) return;
    expect(read.sort()).toEqual([...paths].sort());
    expect(group.children).toEqual([handle.mesh]);
    expect(handle.mesh.name).toBe(KEYROOM_SMALL_SCORPIONS_MESH_NAME);
    expect(handle.mesh.count).toBe(N);
    expect(resolveObjectPartId(handle.mesh)).toBe(KEYROOM_SMALL_SCORPIONS_PART_ID);
    expect(isDrawnAsStandIn(handle.mesh, resolveObjectPartId(handle.mesh))).toBe(false);
    expect(handle.mesh.userData.isStandIn).toBe(false);

    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    const check = (t: number, start: number | null): void => {
      handle.update(t, start);
      for (let i = 0; i < N; i++) {
        const pose = keyroomSmallCreaturePose(i, t, start);
        handle.mesh.getMatrixAt(i, m);
        if (pose.shown === 0) {
          expect(Math.hypot(m.elements[0], m.elements[1], m.elements[2])).toBe(0);
          expect(Math.hypot(m.elements[8], m.elements[9], m.elements[10])).toBe(0);
          continue;
        }
        m.decompose(p, q, s);
        expect(p.x).toBeCloseTo(pose.x, 4);
        expect(p.y).toBeCloseTo(KEYROOM_BOUNDS.floorLevel, 4);
        expect(p.z).toBeCloseTo(pose.z, 4);
        expect(s.x).toBeCloseTo(KEYROOM_SMALL_CREATURES[i].scale * pose.shown, 4);
      }
    };
    check(4, null);
    check(5.3, 5);
    check(60, 5);
    expect(keyroomSmallCreaturePose(0, 60, 5).shown).toBe(0);

    handle.dispose();
    expect(group.children.length).toBe(0);
  });

  it('a read that fails, or a unit already put away, draws none', async () => {
    const group = new THREE.Group();
    const { io } = fakeIo([]);
    expect(await attachKeyroomSmallScorpions(group, io, () => false)).toBeNull();
    const failing: BlenderAssetIo = { ...io, loadTexture: async () => { throw new Error('no map'); } };
    expect(await attachKeyroomSmallScorpions(group, failing, () => true)).toBeNull();
    expect(group.children.length).toBe(0);
  });

  it('with no page the unit takes the state and draws none: no shape in code stands in for them', async () => {
    const unit = buildKeyroomUnit({ seed: 7, tier: 'rough', torchesLit: false });
    unit.update(1);
    unit.setCreaturesScattered(true, 0.5);
    unit.update(2);
    unit.setCreaturesScattered(false);
    await unit.blenderReady;
    expect(unit.group.getObjectByName(KEYROOM_SMALL_SCORPIONS_MESH_NAME)).toBeUndefined();
    unit.dispose();
  });
});

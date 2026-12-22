// Ruling 538nr: in live play (desktop keys and headset hands) the scene's time is the walk tick, and the units'
// updates run as the film frame runs them. Measured before this fix: on both live paths the scene's time stood at
// 0, so no flame, light or small creature moved. No wall clock is read: the same ticks give the same values.

import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { Engine } from './engine';
import { FixedClock } from './clock';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { newSessionRigState, type SessionSample } from '../walk/session-input';
import type { BlenderAssetIo } from '../world/pillarsTreasury/blenderAssets';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from '../world/treasury/smallScorpionsAsset';
import { buildRampUnit } from '../world/ramp';
import { hideCorridorsStaging, loadCorridors } from '../world/corridors/corridorsLoader';
import { buildPillarsUnit } from '../world/pillars';
import { buildTreasuryUnit } from '../world/treasury';
import { loadAndAttachHeroMechanisms } from '../world/mechanisms/mechanismLoader';
import { buildBridgeUnit } from '../world/bridge';
import { buildKeyroomUnit } from '../world/keyroom';
import { buildGalleryLookSample } from '../world/gallery';
import { buildBurialUnit } from '../world/burial';
import { buildEscapeUnit } from '../world/escape';
import { ScorpionRig } from '../creatures/scorpion';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import { GALLERY_SMALL_SCORPIONS } from '../world/gallery/smallScorpions';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);
const TICK_S = 1 / showcaseConfig.clock.tickHz;

const STILL_SAMPLE: SessionSample = {
  head: { position: [0, 1.65, 0], quaternion: [0, 0, 0, 1] },
  left: {
    kind: 'controller',
    position: [-0.25, 1.1, -0.3],
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
  },
  right: {
    kind: 'controller',
    position: [0.25, 1.1, -0.3],
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
  },
};

type Path = 'desktop' | 'headset';

/** An engine with the real live step, session step and scene sync, on a real scene and a real walk. */
function makeLiveHarness(blockout: BlockoutScene, mode = 'live') {
  const walkSim = new WalkSimulation(showcaseConfig.seed);
  const clock = new FixedClock(showcaseConfig.clock);
  clock.takeOver();
  const proto = Engine.prototype as any;
  const stub: any = {
    mode,
    config: showcaseConfig,
    clock,
    walkSim,
    blockout,
    scene: { background: new THREE.Color(0x000000), userData: {} },
    readingTestView: null,
    readingTestMessages: [],
    activePhase3View: null,
    inSession: false,
    torchLightLocalPos: new THREE.Vector3(),
    syncCarriedTorchLightWorldPosition: () => {},
    desktopEncounter: { driving: false, reset: () => {} },
    ordinaryDesktop: () => false,
    sessionState: newSessionRigState(),
    sessionCount: { frames: 0, steppedFrames: 0, ticks: 0 },
    sessionQueue: 0,
    sessionPerFrame: 60,
    sessionActions: [],
    sessionTrace: [],
    sessionPrev: null,
    sessionCur: null,
    sessionAlpha: 1,
    sessionPace: null,
    sessionBlendDrawn: false,
    sessionTurnNumbers: () => ({
      tickHz: showcaseConfig.clock.tickHz,
      turn: 'snap',
      snapDeg: 30,
      smoothDegPerS: 90,
    }),
    sessionDrawnNow: () => ({
      x: walkSim.state.walker.x,
      y: walkSim.state.walker.y,
      z: walkSim.state.walker.z,
      yaw: walkSim.state.walker.yaw,
      progress: {},
    }),
  };
  stub.syncBlockoutVisuals = (mech?: unknown) => proto.syncBlockoutVisuals.call(stub, mech);
  return {
    stub,
    walkSim,
    /** A person's input on one of the two live paths: `ticks` whole ticks, nothing pressed. */
    step(path: Path, ticks: number) {
      if (path === 'desktop') {
        proto.stepBlockoutLive.call(stub, { forward: 0, right: 0, turn: 0, run: false }, ticks);
      } else {
        stub.inSession = true;
        stub.sessionQueue = ticks;
        stub.sessionPerFrame = ticks;
        proto.stepSession.call(stub, STILL_SAMPLE, 0);
      }
    },
  };
}

function distinct(values: readonly number[]): number {
  return new Set(values.map((v) => v.toFixed(6))).size;
}

function namedLight(root: THREE.Object3D, name: string): THREE.PointLight {
  const light = root.getObjectByName(name) as THREE.PointLight | undefined;
  expect(light, name).toBeDefined();
  return light!;
}

/** Every shader time value under a group, by material: what a flame is drawn from. */
function timeValues(root: THREE.Object3D): number[] {
  const seen = new Set<THREE.Material>();
  const out: number[] = [];
  root.traverse((o) => {
    const mat = (o as THREE.Mesh).material;
    for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      if (seen.has(m)) continue;
      seen.add(m);
      const u = (m as THREE.ShaderMaterial).uniforms?.uTime;
      if (u && typeof u.value === 'number') out.push(u.value);
    }
  });
  return out;
}

const wallTorchLightName = `gallery_torch_light_${GALLERY_TORCHES[0]!.side}_${GALLERY_TORCHES[0]!.pillarNumber}`;

describe('Ruling 538nr: live play moves the scene by the walk tick', () => {
  for (const path of ['desktop', 'headset'] as const) {
    it(`${path}: the camp lamp light changes over 120 ticks`, () => {
      const scene = new BlockoutScene(showcaseConfig.seed);
      try {
        const h = makeLiveHarness(scene);
        const lamp = namedLight(scene.root, 'camp_oil_lamp_light');
        const seen: number[] = [];
        for (let i = 0; i < 120; i++) {
          h.step(path, 1);
          seen.push(lamp.intensity);
        }
        expect(h.walkSim.state.tick).toBe(120);
        expect(Math.min(...seen)).toBeGreaterThan(0);
        expect(distinct(seen)).toBeGreaterThan(60);
      } finally {
        scene.dispose();
      }
    });

    it(`${path}: a lit Gallery wall torch's light changes over 120 ticks`, () => {
      const scene = new BlockoutScene(showcaseConfig.seed);
      try {
        const h = makeLiveHarness(scene);
        h.walkSim.state.mechanisms.galleryTorchesLit[0] = true;
        const light = namedLight(scene.root, wallTorchLightName);
        const seen: number[] = [];
        for (let i = 0; i < 120; i++) {
          h.step(path, 1);
          seen.push(light.intensity);
        }
        expect(Math.min(...seen)).toBeGreaterThan(0);
        expect(distinct(seen)).toBeGreaterThan(60);
      } finally {
        scene.dispose();
      }
    });

    it(`${path}: the Hall of Pillars trough fire runs`, () => {
      const scene = new BlockoutScene(showcaseConfig.seed);
      try {
        const h = makeLiveHarness(scene);
        const pillars = scene.pillarsUnit;
        h.walkSim.state.mechanisms.pillarsOilLit = true;
        h.walkSim.state.mechanisms.pillarsOilFireProgress = 1;
        h.step(path, 1);
        const time0 = timeValues(pillars.group);
        expect(time0.length).toBeGreaterThan(0);
        const litLights = pillars.lights.filter((l) => l.visible && l.intensity > 0);
        expect(litLights.length).toBeGreaterThan(0);
        const seen: number[][] = litLights.map(() => []);
        for (let i = 0; i < 120; i++) {
          h.step(path, 1);
          litLights.forEach((l, k) => seen[k]!.push(l.intensity));
        }
        // The flames' own time has moved on by the 120 ticks, and the trough lights flicker with it
        const time1 = timeValues(pillars.group);
        for (let k = 0; k < time0.length; k++) expect(time1[k]! - time0[k]!).toBeCloseTo(120 * TICK_S, 6);
        expect(Math.max(...seen.map(distinct))).toBeGreaterThan(60);
      } finally {
        scene.dispose();
      }
    });

    it(`${path}: the Gallery's small scorpions run from the light`, async () => {
      const io: BlenderAssetIo = {
        loadGlb: async (url) => {
          if (url !== TREASURY_SMALL_SCORPION_GLB) throw new Error(`not in this test: ${url}`);
          const buf = readFileSync(resolve(process.cwd(), 'public', url));
          const gltf = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12))) as {
            meshes: Array<{ primitives: Array<{ attributes: Record<string, number> }> }>;
            accessors: Array<{ count: number }>;
          };
          const n = gltf.accessors[gltf.meshes[0]!.primitives[0]!.attributes.POSITION!]!.count;
          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
          geom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
          const root = new THREE.Group();
          root.add(new THREE.Mesh(geom, new THREE.MeshStandardMaterial()));
          return root;
        },
        loadTexture: async (url) => {
          if (
            url !== TREASURY_SMALL_SCORPION_ALBEDO &&
            url !== TREASURY_SMALL_SCORPION_NORMAL &&
            url !== TREASURY_SMALL_SCORPION_ORM
          ) {
            throw new Error(`not in this test: ${url}`);
          }
          return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
        },
      };
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      // The scene as the tests' wrapper wires it (scenes/blockout.ts), with the hall given this test's loader
      const scene = new BlockoutScene(showcaseConfig.seed, 'rough', false, undefined, {
        ramp: { buildRampUnit },
        corridors: { loadCorridors, hideCorridorsStaging },
        pillars: { buildPillarsUnit },
        treasury: { buildTreasuryUnit },
        bridge: { buildBridgeUnit },
        keyroom: { buildKeyroomUnit },
        mechanisms: { loadAndAttachHeroMechanisms },
        gallery: { buildGalleryLookSample: (o) => buildGalleryLookSample({ ...o, io }) },
        burial: { buildBurialUnit },
        escape: { buildEscapeUnit },
        scorpion: { ScorpionRig },
      });
      try {
        await scene.galleryUnit.bay1Ready;
        const instanced = scene.galleryUnit.group.getObjectByName(
          'gallery_small_scorpions_instanced',
        ) as THREE.InstancedMesh;
        expect(instanced).toBeInstanceOf(THREE.InstancedMesh);
        const h = makeLiveHarness(scene);
        const place = (i: number): THREE.Vector3 => {
          const m = new THREE.Matrix4();
          instanced.getMatrixAt(i, m);
          return new THREE.Vector3().setFromMatrixPosition(m);
        };
        h.step(path, 30);
        const home = GALLERY_SMALL_SCORPIONS.map((_, i) => place(i));
        // Torchlight reaches the hall: the walk state says the scorpions run (walk/simulation.ts, area 7)
        h.walkSim.state.mechanisms.galleryTorchesLit[0] = true;
        h.walkSim.state.mechanisms.gallerySmallScorpionsScattered = true;
        for (let i = 0; i < 600; i++) h.step(path, 1);
        for (let i = 0; i < GALLERY_SMALL_SCORPIONS.length; i++) {
          expect(place(i).distanceTo(home[i]!), `scorpion ${i}`).toBeGreaterThan(0.3);
        }
      } finally {
        scene.dispose();
        warn.mockRestore();
      }
    });
  }

  it('the same ticks give the same values on desktop keys and headset hands, however the ticks are cut up', () => {
    const read = (path: Path, cuts: readonly number[]): number[] => {
      const scene = new BlockoutScene(showcaseConfig.seed);
      try {
        const h = makeLiveHarness(scene);
        h.walkSim.state.mechanisms.galleryTorchesLit[0] = true;
        h.walkSim.state.mechanisms.pillarsOilLit = true;
        h.walkSim.state.mechanisms.pillarsOilFireProgress = 1;
        for (const n of cuts) h.step(path, n);
        expect(h.walkSim.state.tick).toBe(120);
        return [
          namedLight(scene.root, 'camp_oil_lamp_light').intensity,
          namedLight(scene.root, wallTorchLightName).intensity,
          ...scene.pillarsUnit.lights.map((l) => l.intensity),
          ...timeValues(scene.pillarsUnit.group),
        ];
      } finally {
        scene.dispose();
      }
    };
    const a = read('desktop', new Array(120).fill(1));
    const b = read('desktop', [120]);
    const c = read('headset', [7, 13, 40, 60]);
    const d = read('headset', new Array(120).fill(1));
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    expect(d).toEqual(a);
  });

  it('live play holds the time of the Gallery made light; the film frame hands it the moving time', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeLiveHarness(scene);
      const calls: Array<[number | undefined, number | undefined]> = [];
      const gallery = scene.galleryUnit as any;
      const real = gallery.setLitTorches;
      gallery.setLitTorches = (lit: readonly boolean[], timeS?: number, madeLightTimeS?: number) => {
        calls.push([timeS, madeLightTimeS]);
        real(lit, timeS, madeLightTimeS);
      };
      h.step('desktop', 90);
      expect(calls.length).toBeGreaterThan(0);
      expect(calls[calls.length - 1]![0]).toBeCloseTo(90 * TICK_S, 9);
      expect(calls[calls.length - 1]![1]).toBe(0);
      // The film's own path (the scene by a walk state): one time for everything, as before
      calls.length = 0;
      scene.syncFromWalkState(h.walkSim.state);
      const [timeS, madeS] = calls[calls.length - 1]!;
      expect(timeS).toBeCloseTo(90 * TICK_S, 9);
      expect(madeS === undefined || madeS === timeS).toBe(true);
    } finally {
      scene.dispose();
    }
  });

  it('a still view in live mode is not moved: the reading test view keeps the scene as it stands', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeLiveHarness(scene);
      h.stub.readingTestView = 'bright';
      const lamp = namedLight(scene.root, 'camp_oil_lamp_light');
      const at0 = lamp.intensity;
      for (let i = 0; i < 30; i++) h.step('desktop', 1);
      expect(lamp.intensity).toBe(at0);
    } finally {
      scene.dispose();
    }
  });
});

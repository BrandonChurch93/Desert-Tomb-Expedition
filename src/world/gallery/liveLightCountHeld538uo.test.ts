/**
 * Ruling 538uo (Job 494ws): in live play the count of point lights handed to the renderer is held at the
 * target while the Gallery's wall torches are lit and walked past; in the fixed capture views it is exactly
 * as it was on the 121st join (padded up to the target, never cut down).
 *
 * The count is what three.js writes into every shading program as NUM_POINT_LIGHTS: each change of it builds
 * new programs on the main thread, which froze the lit Gallery (45 frames over 1 s on the 7-leg walk).
 *
 * The engine's own draw call is used (`applyPointLightCullingFor(camera)`, as the main draw makes it), on an
 * engine that has only what that call reads. `src/scene/lightCulling.ts` is not changed by the ruling, so a
 * pool driven directly with the cap off is the 121st's behaviour, and the capture half is held against it.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Engine } from '../../core/engine';
import { CONSTANT_POINT_LIGHT_TARGET, ConstantPointLightPool } from '../../scene/lightCulling';
import { CULL_ROOM_BOUNDS } from '../../scene/roomCulling';

type EngineMode = 'live' | 'capture';

interface Hall {
  scene: THREE.Scene;
  torches: THREE.PointLight[];
  fills: THREE.PointLight[];
  carried: THREE.PointLight;
}

/** Fire point of the wall torch at pillar p (2..9): x +-3.4, y -1.0, z -77.35 - 3.5 (p - 2). */
const torchZ = (p: number): number => -77.35 - 3.5 * (p - 2);

/** The Gallery's 20 point lights and the carried torch; every wall torch and fill starts unlit. */
function hall(): Hall {
  const scene = new THREE.Scene();
  const torches: THREE.PointLight[] = [];
  for (const x of [-3.4, 3.4]) {
    for (let p = 2; p <= 9; p++) {
      const l = new THREE.PointLight(0xffa050, 2.4, 14, 2);
      l.name = `torch_${x < 0 ? 'left' : 'right'}_${p}`;
      l.position.set(x, -1.0, torchZ(p));
      l.visible = false;
      torches.push(l);
    }
  }
  const fills: THREE.PointLight[] = [];
  for (const z of [-78, -86, -94, -101]) {
    const fill = new THREE.PointLight(0xffb070, 0.6, 9, 2);
    fill.name = `fill_${-z}`;
    fill.position.set(0, -2.6, z);
    fill.visible = false;
    fills.push(fill);
  }
  const carried = new THREE.PointLight(0xffa050, 2.0, 10, 2);
  carried.name = 'carried';
  for (const l of [...torches, ...fills, carried]) scene.add(l);
  scene.updateMatrixWorld(true);
  return { scene, torches, fills, carried };
}

function eye(z: number, towardZ: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 400);
  cam.position.set(0, -1.9, z);
  cam.lookAt(0, -1.9, towardZ);
  cam.updateMatrixWorld(true);
  return cam;
}

/** What the renderer would count for this camera: every visible point light on one of its layers. */
function handed(scene: THREE.Scene, camera: THREE.Camera): { count: number; real: string[] } {
  let count = 0;
  const real: string[] = [];
  scene.traverseVisible((o) => {
    if ((o as THREE.PointLight).isPointLight !== true || !o.layers.test(camera.layers)) return;
    count += 1;
    if (o.name && !o.name.startsWith('engine_point_light_pad_')) real.push(o.name);
  });
  return { count, real: real.sort() };
}

interface EngineLightParts {
  mode: EngineMode;
  pointLightPool: ConstantPointLightPool;
  lastRoomVisibility: { zone: 'rooms'; standingIn: string[]; visible: string[] };
  walkSim: { state: { mechanisms: { escapeActive: boolean } } };
  roomCullingEnabled: boolean;
}

/** An engine with only what its light call reads, standing in the Gallery with the Gallery drawn. */
function engineFor(mode: EngineMode, scene: THREE.Scene): EngineLightParts {
  const stub = Object.create(Engine.prototype) as EngineLightParts;
  stub.mode = mode;
  stub.pointLightPool = new ConstantPointLightPool(scene);
  stub.lastRoomVisibility = { zone: 'rooms', standingIn: ['gallery'], visible: ['gallery'] };
  stub.walkSim = { state: { mechanisms: { escapeActive: false } } };
  stub.roomCullingEnabled = true;
  return stub;
}

const engineLightCall = (
  Engine.prototype as unknown as {
    applyPointLightCullingFor: (camera: THREE.Camera, targetOverride?: number, capToTarget?: boolean) => void;
  }
).applyPointLightCullingFor;

/**
 * The walk: stand at the entry unlit, then light the 16 wall torches in the order the walk lights them
 * (pillars 2 to 9, left then right), standing by each and looking north then south, then walk back south
 * with all 16 lit. `draw` is called once for each look.
 */
function walk(h: Hall, draw: (cam: THREE.PerspectiveCamera, lit: number) => void): void {
  const at = (z: number, lit: number): void => {
    h.carried.position.set(0.3, -2.0, z - 0.4);
    h.carried.updateMatrixWorld(true);
    for (const toward of [-200, 200]) draw(eye(z, toward), lit);
  };
  at(-71, 0);
  at(-76, 0);
  let lit = 0;
  for (let p = 2; p <= 9; p++) {
    for (const side of [0, 8]) {
      h.torches[side + (p - 2)]!.visible = true;
      for (const fill of h.fills) fill.visible = true;
      lit += 1;
      at(torchZ(p), lit);
    }
  }
  for (const z of [-103, -98.8, -94, -90, -86, -82, -78, -76, -74, -71]) at(z, 16);
}

describe('Ruling 538uo: the point-light count handed to the renderer', () => {
  it('live play: stays at the target while the 16 wall torches are lit and walked past', () => {
    const h = hall();
    const engine = engineFor('live', h.scene);
    const counts: number[] = [];
    let mostReal = 0;
    walk(h, (cam) => {
      engineLightCall.call(engine, cam);
      const got = handed(h.scene, cam);
      counts.push(got.count);
      mostReal = Math.max(mostReal, got.real.length);
      // The carried torch beside the camera is never one of the lights left out.
      expect(got.real).toContain('carried');
      engine.pointLightPool.restore();
    });
    expect(counts.length).toBe(2 * (2 + 16 + 10));
    expect([...new Set(counts)]).toEqual([CONSTANT_POINT_LIGHT_TARGET]);
    // With all 16 lit there are 21 real lights; the hall really is cut down, not just padded up.
    expect(mostReal).toBe(CONSTANT_POINT_LIGHT_TARGET);
    // After each draw every real light has its own mask back: nothing is switched off for good.
    for (const l of [...h.torches, ...h.fills, h.carried]) expect(l.layers.mask).toBe(1);
  });

  it('capture views: exactly as on the 121st join, padded up to the target and never cut down', () => {
    const h = hall();
    const engine = engineFor('capture', h.scene);
    // The 121st's behaviour: the same pool code (unchanged by the ruling), driven directly with the cap off.
    const twin = hall();
    const pool121 = new ConstantPointLightPool(twin.scene);
    const bounds = [CULL_ROOM_BOUNDS.gallery];

    const got: Array<{ count: number; real: string[] }> = [];
    walk(h, (cam) => {
      engineLightCall.call(engine, cam);
      got.push(handed(h.scene, cam));
      engine.pointLightPool.restore();
    });
    const want: Array<{ count: number; real: string[] }> = [];
    walk(twin, (cam) => {
      pool121.apply(cam, bounds, CONSTANT_POINT_LIGHT_TARGET, false);
      want.push(handed(twin.scene, cam));
      pool121.restore();
    });

    expect(got).toEqual(want);
    // And in plain numbers: the target while that many real lights or fewer are kept for the view, the real
    // count above that; with all 16 lit, all 21 real lights are handed on.
    for (const g of got) expect(g.count).toBe(Math.max(CONSTANT_POINT_LIGHT_TARGET, g.real.length));
    expect(Math.max(...got.map((g) => g.count))).toBe(21);
  });

  it('a draw that already asks for the cap (a room-capture face) is cut down in either mode, as before', () => {
    for (const mode of ['live', 'capture'] as const) {
      const h = hall();
      const engine = engineFor(mode, h.scene);
      for (const l of [...h.torches, ...h.fills]) l.visible = true;
      h.carried.position.set(0.3, -2.0, -88.8);
      h.scene.updateMatrixWorld(true);
      const cam = eye(-88.4, -200);
      engineLightCall.call(engine, cam, CONSTANT_POINT_LIGHT_TARGET, true);
      expect(handed(h.scene, cam).count).toBe(CONSTANT_POINT_LIGHT_TARGET);
      engine.pointLightPool.restore();
    }
  });
});

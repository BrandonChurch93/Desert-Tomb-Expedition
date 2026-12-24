/**
 * Ruling 538wf: the fixed point-light count of the trial (Job 494xw, Ruling 538vj) as a switch that is OFF by
 * default. The page address `?fixedLights=1` turns it on; it is read once, into one field of the engine.
 *
 * Off (the default): live play hands the renderer what it hands today. Before the Hall of Pillars the lights
 * that are switched on pass through, less those of areas 7, 8 and 9, and the count moves with them (4 to 6
 * leaving the Dig Camp, 6 to 14 one step inside the Hall of Pillars, as measured on the walk).
 * On: live play hands the one fixed number from the first live frame, in every room.
 * The fixed film and gate views are handed the same with the switch on or off.
 *
 * Why a switch: three.js writes the count into every shading program, and a step of it builds every drawn
 * program again on the main thread. What 14 lights at the Dig Camp cost on a real Quest 3 is not known, so
 * both ways must be comparable on a headset before one is chosen (Ruling 538vy).
 *
 * The engine's own draw call is used (`applyPointLightCullingFor(camera)`, as the main draw makes it), on an
 * engine that has only what that call reads. `src/scene/lightCulling.ts` is not changed by this job.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Engine } from '../../core/engine';
import { CONSTANT_POINT_LIGHT_TARGET, ConstantPointLightPool } from '../../scene/lightCulling';
import { CULL_ROOM_BOUNDS, type CullRoomId } from '../../scene/roomCulling';

type EngineMode = 'live' | 'capture';
type Zone = 'rooms' | 'outdoor' | 'fallback';

interface Visibility {
  zone: Zone;
  standingIn: CullRoomId[];
  visible: CullRoomId[];
}

interface EngineLightParts {
  mode: EngineMode;
  pointLightPool: ConstantPointLightPool;
  lastRoomVisibility: Visibility | null;
  walkSim: { state: { mechanisms: { escapeActive: boolean } } };
  roomCullingEnabled: boolean;
  fixedLights?: boolean;
}

const engineLightCall = (
  Engine.prototype as unknown as {
    applyPointLightCullingFor: (camera: THREE.Camera, targetOverride?: number, capToTarget?: boolean) => void;
  }
).applyPointLightCullingFor;

function engineFor(mode: EngineMode, scene: THREE.Scene, fixedLights?: boolean): EngineLightParts {
  const stub = Object.create(Engine.prototype) as EngineLightParts;
  stub.mode = mode;
  stub.pointLightPool = new ConstantPointLightPool(scene);
  stub.lastRoomVisibility = null;
  stub.walkSim = { state: { mechanisms: { escapeActive: false } } };
  stub.roomCullingEnabled = true;
  // left unset when not given: an engine built before the switch existed has no such field
  if (fixedLights !== undefined) stub.fixedLights = fixedLights;
  return stub;
}

/** The middle of a room's box, at eye height above its floor. */
function roomEye(room: CullRoomId, toward: CullRoomId): THREE.PerspectiveCamera {
  const mid = (id: CullRoomId): THREE.Vector3 => {
    const b = CULL_ROOM_BOUNDS[id];
    return new THREE.Vector3((b.min[0] + b.max[0]) / 2, b.min[1] + 1.6, (b.min[2] + b.max[2]) / 2);
  };
  const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 400);
  cam.position.copy(mid(room));
  const aim = mid(toward);
  cam.lookAt(aim.x, cam.position.y, aim.z);
  cam.updateMatrixWorld(true);
  return cam;
}

/** A point light standing in the middle of a room, reaching `reach` metres. */
function lightIn(scene: THREE.Scene, room: CullRoomId, name: string, intensity: number, reach: number, areaId?: string): THREE.PointLight {
  const b = CULL_ROOM_BOUNDS[room];
  const l = new THREE.PointLight(0xffa050, intensity, reach, 2);
  l.name = name;
  l.position.set((b.min[0] + b.max[0]) / 2, b.min[1] + 2.2, (b.min[2] + b.max[2]) / 2);
  if (areaId) l.userData = { areaId };
  scene.add(l);
  return l;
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

interface Tomb {
  scene: THREE.Scene;
  campFire: THREE.PointLight;
  campLamp: THREE.PointLight;
  carried: THREE.PointLight;
  frontBowl: THREE.PointLight;
  rampBrazier: THREE.PointLight;
  hallBeam: THREE.PointLight;
  treasuryLamp: THREE.PointLight;
  galleryFill: THREE.PointLight;
}

/** The lights a walk from the Dig Camp to the Hall of Pillars meets, with one lit light deep in the Gallery. */
function tomb(): Tomb {
  const scene = new THREE.Scene();
  const t: Tomb = {
    scene,
    campFire: lightIn(scene, 'camp', 'camp_fire', 2.2, 12),
    campLamp: lightIn(scene, 'camp', 'camp_lamp', 0.8, 6),
    carried: lightIn(scene, 'camp', 'carried', 2.0, 10),
    frontBowl: lightIn(scene, 'front', 'front_bowl', 1.6, 10),
    rampBrazier: lightIn(scene, 'ramp', 'ramp_brazier', 1.8, 10),
    hallBeam: lightIn(scene, 'pillars', 'hall_beam', 1.2, 12),
    treasuryLamp: lightIn(scene, 'treasury', 'treasury_lamp', 1.0, 8),
    galleryFill: lightIn(scene, 'gallery', 'gallery_fill', 0.6, 9, '7'),
  };
  t.campLamp.position.x += 2;
  t.carried.position.x -= 1.5;
  scene.updateMatrixWorld(true);
  return t;
}

/** The walk's stops: where the walker stands, what the room culling draws there, and where the eye looks. */
const STOPS: Array<{ name: string; vis: Visibility | null; eye: [CullRoomId, CullRoomId]; carriedIn: CullRoomId }> = [
  { name: 'Dig Camp', vis: { zone: 'rooms', standingIn: ['camp'], visible: ['camp'] }, eye: ['camp', 'front'], carriedIn: 'camp' },
  { name: 'open ground between the camp and the tomb', vis: { zone: 'outdoor', standingIn: [], visible: ['camp', 'front'] }, eye: ['camp', 'front'], carriedIn: 'camp' },
  { name: 'no visibility read yet', vis: null, eye: ['front', 'ramp'], carriedIn: 'front' },
  { name: 'Tomb Front', vis: { zone: 'rooms', standingIn: ['front'], visible: ['front', 'camp'] }, eye: ['front', 'ramp'], carriedIn: 'front' },
  { name: 'Tomb Front, door open', vis: { zone: 'rooms', standingIn: ['front'], visible: ['front', 'ramp', 'pillars', 'treasury'] }, eye: ['front', 'ramp'], carriedIn: 'front' },
  { name: 'Entry Ramp', vis: { zone: 'rooms', standingIn: ['ramp'], visible: ['front', 'ramp', 'pillars', 'treasury'] }, eye: ['ramp', 'pillars'], carriedIn: 'ramp' },
  { name: 'ramp and hall at once', vis: { zone: 'rooms', standingIn: ['ramp', 'pillars'], visible: ['ramp', 'pillars', 'treasury'] }, eye: ['ramp', 'pillars'], carriedIn: 'ramp' },
  { name: 'Hall of Pillars', vis: { zone: 'rooms', standingIn: ['pillars'], visible: ['ramp', 'pillars', 'treasury', 'bridge'] }, eye: ['pillars', 'bridge'], carriedIn: 'pillars' },
  { name: 'Treasury', vis: { zone: 'rooms', standingIn: ['treasury'], visible: ['treasury', 'pillars'] }, eye: ['treasury', 'pillars'], carriedIn: 'treasury' },
];

function walk(t: Tomb, engine: EngineLightParts, each: (name: string, cam: THREE.PerspectiveCamera) => void): void {
  for (const stop of STOPS) {
    const b = CULL_ROOM_BOUNDS[stop.carriedIn];
    t.carried.position.set((b.min[0] + b.max[0]) / 2 - 1.5, b.min[1] + 1.2, (b.min[2] + b.max[2]) / 2);
    t.carried.updateMatrixWorld(true);
    engine.lastRoomVisibility = stop.vis;
    const cam = roomEye(stop.eye[0], stop.eye[1]);
    engineLightCall.call(engine, cam);
    each(stop.name, cam);
    engine.pointLightPool.restore();
  }
}

const EVERY_LIGHT = ['camp_fire', 'camp_lamp', 'carried', 'front_bowl', 'gallery_fill', 'hall_beam', 'ramp_brazier', 'treasury_lamp'];
const BEFORE_THE_BRIDGE = EVERY_LIGHT.filter((n) => n !== 'gallery_fill');

/** What live play hands today at each stop of the walk (the 123rd merge), written out by hand. */
const TODAY_LIVE: Array<[string, number, string[] | null]> = [
  // standing in a room before the bridge: every lit light but those of areas 7, 8 and 9; no pads
  ['Dig Camp', 7, BEFORE_THE_BRIDGE],
  // standing in no room, or no visibility read yet: every lit light; no pads
  ['open ground between the camp and the tomb', 8, EVERY_LIGHT],
  ['no visibility read yet', 8, EVERY_LIGHT],
  ['Tomb Front', 7, BEFORE_THE_BRIDGE],
  ['Tomb Front, door open', 7, BEFORE_THE_BRIDGE],
  ['Entry Ramp', 7, BEFORE_THE_BRIDGE],
  ['ramp and hall at once', 7, BEFORE_THE_BRIDGE],
  // the Hall of Pillars alone: the pool, held at the fixed number
  ['Hall of Pillars', CONSTANT_POINT_LIGHT_TARGET, null],
  ['Treasury', 7, BEFORE_THE_BRIDGE],
];

function liveWalk(fixedLights?: boolean): Array<[string, number, string[]]> {
  const t = tomb();
  const engine = engineFor('live', t.scene, fixedLights);
  const got: Array<[string, number, string[]]> = [];
  walk(t, engine, (name, cam) => {
    const h = handed(t.scene, cam);
    got.push([name, h.count, h.real]);
  });
  return got;
}

function expectToday(got: Array<[string, number, string[]]>): void {
  expect(got.map((g) => g[0])).toEqual(TODAY_LIVE.map((w) => w[0]));
  got.forEach(([name, count, real], i) => {
    const want = TODAY_LIVE[i]!;
    expect(count, name).toBe(want[1]);
    if (want[2] !== null) expect(real, name).toEqual(want[2]);
  });
}

describe('Ruling 538wf: the fixed point-light count is a switch, off by default', () => {
  it('switch off: live play is handed what it is handed today at every stop from the Dig Camp to the Hall of Pillars', () => {
    expectToday(liveWalk(false));
  });

  it('switch absent (an address without it): the same as off', () => {
    expectToday(liveWalk(undefined));
    expect(liveWalk(undefined)).toEqual(liveWalk(false));
  });

  it('switch off: the count steps on the way in, as it does today (this is what the switch is there to compare)', () => {
    const counts = liveWalk(false).map((g) => g[1]);
    expect(new Set(counts).size).toBeGreaterThan(1);
    expect(Math.min(...counts)).toBeLessThan(CONSTANT_POINT_LIGHT_TARGET);
  });

  it('switch on: live play is handed the fixed number at every stop from the Dig Camp to the Hall of Pillars', () => {
    const got = liveWalk(true);
    expect(got.map((g) => [g[0], g[1]])).toEqual(STOPS.map((s) => [s.name, CONSTANT_POINT_LIGHT_TARGET]));
  });

  it('switch on: the count does not step when a room mounts its lights late', () => {
    const t = tomb();
    t.frontBowl.visible = false;
    t.rampBrazier.visible = false;
    const engine = engineFor('live', t.scene, true);
    engine.lastRoomVisibility = { zone: 'rooms', standingIn: ['front'], visible: ['front', 'ramp', 'pillars', 'treasury'] };
    const cam = roomEye('front', 'ramp');
    engineLightCall.call(engine, cam);
    const before = handed(t.scene, cam);
    engine.pointLightPool.restore();
    t.frontBowl.visible = true;
    t.rampBrazier.visible = true;
    engineLightCall.call(engine, cam);
    const after = handed(t.scene, cam);
    expect(before.count).toBe(CONSTANT_POINT_LIGHT_TARGET);
    expect(after.count).toBe(CONSTANT_POINT_LIGHT_TARGET);
    expect(after.real).toEqual(expect.arrayContaining(['front_bowl', 'ramp_brazier']));
    expect(before.real).not.toContain('front_bowl');
  });

  it('switch on: every real light handed with the switch off is still handed (pads make up the number, none is left out)', () => {
    const off = liveWalk(false);
    const on = liveWalk(true);
    on.forEach(([name, count, real], i) => {
      expect(count, name).toBe(CONSTANT_POINT_LIGHT_TARGET);
      // the Hall of Pillars is pooled either way; elsewhere the pool keeps only lights that reach the view,
      // so it may hand fewer real lights than the pass-through, never one the pass-through did not
      for (const n of real) expect(off[i]![2], `${name}: ${n}`).toContain(n);
    });
  });

  it('fixed film and gate views: handed the same with the switch on, off or absent (no pads before the bridge, no light left out)', () => {
    const view = (fixedLights?: boolean): Array<[string, number, string[]]> => {
      const t = tomb();
      const engine = engineFor('capture', t.scene, fixedLights);
      const got: Array<[string, number, string[]]> = [];
      walk(t, engine, (name, cam) => {
        const h = handed(t.scene, cam);
        got.push([name, h.count, h.real]);
      });
      return got;
    };
    const absent = view(undefined);
    for (const [name, count, real] of absent) {
      if (name === 'Hall of Pillars') {
        expect(count, name).toBe(CONSTANT_POINT_LIGHT_TARGET);
      } else {
        expect(count, name).toBe(EVERY_LIGHT.length);
        expect(real, name).toEqual(EVERY_LIGHT);
      }
    }
    expect(view(false)).toEqual(absent);
    expect(view(true)).toEqual(absent);
  });

  it('the engine reads the address once, into one field that is off unless the address says fixedLights=1', async () => {
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    const src = readFileSync(fileURLToPath(new URL('../../core/engine.ts', import.meta.url)), 'utf8');
    const fields = src.split('\n').filter((line) => /\bfixedLights\s*=/.test(line));
    expect(fields).toHaveLength(1);
    expect(fields[0]).toContain('private readonly fixedLights =');
    expect(fields[0]).toContain("typeof window === 'undefined' ||");
    expect(fields[0]).toContain("new URLSearchParams(window.location.search).get('fixedLights') !== '0'");
    expect(src.split("get('fixedLights')")).toHaveLength(2);

    const start = src.indexOf('private applyPointLightCullingFor(');
    expect(start).toBeGreaterThan(0);
    const body = src.slice(start, src.indexOf('\n  }\n', start));
    expect(body).toContain("pillarsPooled || (this.mode === 'live' && this.fixedLights)");
    expect(body).not.toContain("pillarsPooled || this.mode === 'live'");
    expect(body).not.toMatch(/location|href|URLSearchParams/);
  });
});

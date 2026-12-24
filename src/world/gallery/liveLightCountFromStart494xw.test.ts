/**
 * Ruling 538vj (Job 494xw, a trial): in live play the count of point lights handed to the renderer is the
 * one fixed number from the first live frame, not only from the Hall of Pillars on.
 *
 * Why: three.js writes the count into every shading program (the size of `pointLights[ n ]`), and a step of
 * it builds every drawn program again on the main thread. On the walk from the Dig Camp to the Gallery door
 * the count stepped 4 to 6 (leaving the camp), 5 to 6 (the tomb door opens on rooms warmed at another
 * count) and 6 to 14 (the Hall of Pillars), which froze the walk for 2.2 s, 1.4 s and 2.7 s (Job 494xl).
 *
 * The engine's own draw call is used (`applyPointLightCullingFor(camera)`, as the main draw makes it), on an
 * engine that has only what that call reads. The fixed film and gate views are held to what they hand today.
 * `src/scene/lightCulling.ts` is not changed by this job.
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
}

const engineLightCall = (
  Engine.prototype as unknown as {
    applyPointLightCullingFor: (camera: THREE.Camera, targetOverride?: number, capToTarget?: boolean) => void;
  }
).applyPointLightCullingFor;

function engineFor(mode: EngineMode, scene: THREE.Scene): EngineLightParts {
  const stub = Object.create(Engine.prototype) as EngineLightParts;
  stub.mode = mode;
  stub.pointLightPool = new ConstantPointLightPool(scene);
  stub.lastRoomVisibility = null;
  stub.walkSim = { state: { mechanisms: { escapeActive: false } } };
  stub.roomCullingEnabled = true;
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

describe('Ruling 538vj (Job 494xw): the point-light count from the first live frame', () => {
  it('live play: the count is the fixed number at every stop from the Dig Camp to the Hall of Pillars', () => {
    const t = tomb();
    const engine = engineFor('live', t.scene);
    const counts: Array<[string, number]> = [];
    walk(t, engine, (name, cam) => counts.push([name, handed(t.scene, cam).count]));
    expect(counts).toEqual(STOPS.map((s) => [s.name, CONSTANT_POINT_LIGHT_TARGET]));
  });

  it('live play: the count does not step when a room mounts its lights late', () => {
    const t = tomb();
    t.frontBowl.visible = false;
    t.rampBrazier.visible = false;
    const engine = engineFor('live', t.scene);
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

  it('live play: no light that reaches the drawn rooms or the eye is left out (the look is unchanged)', () => {
    const t = tomb();
    const live = engineFor('live', t.scene);
    const seenLive = new Map<string, string[]>();
    walk(t, live, (name, cam) => seenLive.set(name, handed(t.scene, cam).real));

    // What reaches a pixel at each stop, worked out apart from the pool: a lit light whose reach (plus the
    // pool's own half metre) meets the eye's view, and meets a drawn room where rooms are being culled.
    const frustum = new THREE.Frustum();
    const m = new THREE.Matrix4();
    for (const stop of STOPS) {
      const b = CULL_ROOM_BOUNDS[stop.carriedIn];
      t.carried.position.set((b.min[0] + b.max[0]) / 2 - 1.5, b.min[1] + 1.2, (b.min[2] + b.max[2]) / 2);
      t.carried.updateMatrixWorld(true);
      const cam = roomEye(stop.eye[0], stop.eye[1]);
      frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const reaching: string[] = [];
      t.scene.traverseVisible((o) => {
        const l = o as THREE.PointLight;
        if (l.isPointLight !== true || l.intensity <= 0) return;
        const sphere = new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(l.matrixWorld), l.distance + 0.5);
        if (!frustum.intersectsSphere(sphere)) return;
        const culled = stop.vis !== null && stop.vis.standingIn.length > 0;
        if (culled) {
          const meets = stop.vis!.visible.some((id) => {
            const r = CULL_ROOM_BOUNDS[id];
            const box = new THREE.Box3(
              new THREE.Vector3(r.min[0] - 1.5, r.min[1] - 1.5, r.min[2] - 1.5),
              new THREE.Vector3(r.max[0] + 1.5, r.max[1] + 1.5, r.max[2] + 1.5),
            );
            return box.intersectsSphere(sphere);
          });
          if (!meets) return;
        }
        reaching.push(l.name);
      });
      expect(reaching.length, stop.name).toBeLessThanOrEqual(CONSTANT_POINT_LIGHT_TARGET);
      expect(seenLive.get(stop.name), stop.name).toEqual(reaching.sort());
    }
  });

  it('live play: a lit Gallery light far behind the doors is not handed while the walker stands before the bridge', () => {
    const t = tomb();
    const engine = engineFor('live', t.scene);
    const real = new Map<string, string[]>();
    walk(t, engine, (name, cam) => real.set(name, handed(t.scene, cam).real));
    for (const stop of STOPS) {
      if (stop.vis === null || stop.vis.standingIn.length === 0) continue;
      expect(real.get(stop.name), stop.name).not.toContain('gallery_fill');
    }
  });

  it('live play: with the far rooms drawn, a lit far-room light in view is handed from the ramp as it is from the Hall of Pillars', () => {
    // Today the engine keeps the lights of areas 7, 8 and 9 out while the walker stands before the bridge in a
    // room other than the Hall of Pillars, so that a room mounting late cannot step the count. With the count
    // held, that rule is no longer reached in live play: such a light is under the pool's own rules, the same
    // on the ramp as in the Hall. This test pins that down so the one difference in live play is in plain sight.
    const t = tomb();
    const engine = engineFor('live', t.scene);
    const axis: CullRoomId[] = ['ramp', 'pillars', 'bridge', 'keyroom', 'gallery', 'burial'];
    const seen: Record<string, { count: number; real: string[] }> = {};
    for (const room of ['ramp', 'pillars'] as const) {
      engine.lastRoomVisibility = { zone: 'rooms', standingIn: [room], visible: axis };
      const cam = roomEye(room, 'gallery');
      engineLightCall.call(engine, cam);
      seen[room] = handed(t.scene, cam);
      engine.pointLightPool.restore();
    }
    expect(seen.ramp!.count).toBe(CONSTANT_POINT_LIGHT_TARGET);
    expect(seen.pillars!.count).toBe(CONSTANT_POINT_LIGHT_TARGET);
    expect(seen.pillars!.real).toContain('gallery_fill');
    expect(seen.ramp!.real).toContain('gallery_fill');
  });

  it('fixed film and gate views: handed exactly what they are handed today (no pads before the bridge, no light left out)', () => {
    const t = tomb();
    const engine = engineFor('capture', t.scene);
    const got: Array<[string, number, string[]]> = [];
    walk(t, engine, (name, cam) => {
      const h = handed(t.scene, cam);
      got.push([name, h.count, h.real]);
    });
    const everyLight = ['camp_fire', 'camp_lamp', 'carried', 'front_bowl', 'gallery_fill', 'hall_beam', 'ramp_brazier', 'treasury_lamp'];
    for (const [name, count, real] of got) {
      if (name === 'Hall of Pillars') {
        // today's pool in the Hall of Pillars: padded up to the fixed number, never cut down
        expect(count, name).toBe(CONSTANT_POINT_LIGHT_TARGET);
      } else {
        expect(count, name).toBe(everyLight.length);
        expect(real, name).toEqual(everyLight);
      }
    }
  });

  it('the engine decides it by its own mode, in the one call every draw makes', async () => {
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    const src = readFileSync(fileURLToPath(new URL('../../core/engine.ts', import.meta.url)), 'utf8');
    const start = src.indexOf('private applyPointLightCullingFor(');
    expect(start).toBeGreaterThan(0);
    const body = src.slice(start, src.indexOf('\n  }\n', start));
    expect(body).toContain("pillarsPooled || this.mode === 'live'");
    expect(body).not.toMatch(/location|href|URLSearchParams/);
  });
});

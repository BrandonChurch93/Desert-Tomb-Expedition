// Phase 4 builder for Area 6 (The key room / Spiked Ceiling).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { setTorchPlumeTime } from '../shared/softFlames';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { buildKeyroomGeometry, countGeometryTriangles, makeTransform } from './geometry';
import { createKeyroomMaterials } from './materials';
import { KEYROOM_FORMS } from './forms';
import {
  KEYROOM_AREA_ID,
  KEYROOM_BOUNDS,
  KEYROOM_BUDGET,
  KEYROOM_DEFAULT_SEED,
  KEYROOM_DOORS,
  KEYROOM_GEAR_RECESS,
  KEYROOM_PEDESTAL,
  KEYROOM_SPIKED_CEILING,
  KEYROOM_TORCHES,
  KEYROOM_TORCH_LIGHT,
  KEYROOM_UNIT,
  type KeyroomTier,
} from './spec';
import { createKeyroomTextureAtlas } from './textures';
import { applyKeyroomBlender, loadBridgeKeyroom, BK_KEYROOM_NODES, type BkApplied } from '../bridge_keyroom/loader';
import {
  addFarJambShade,
  addFireShare,
  addSlabShade,
  applyPatinaLookUnder,
  createSlabShade,
  createFireShare,
  createFarDoorReliefTexture,
  addBronzeShade,
  KEYROOM_LOOK,
  KEYROOM_LOOK_FIRE_LINEAR,
  type KeyroomSlabShade,
} from './look';

const FLICKER_STREAM = hashString('keyroom.torches.flicker');

export interface KeyroomBuildOptions {
  readonly seed?: number;
  readonly tier?: KeyroomTier;
  /** Whether the two wall torches start lit (defaults to true for S07 inspection; set false for SP5 dark start). */
  readonly torchesLit?: boolean;
  /** Initial spiked ceiling underside height Y in metres (defaults to rest -0.5; use -1.2 for S07 state). */
  readonly initialCeilingY?: number;
}

export interface KeyroomBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly tier: KeyroomTier;
}

export interface KeyroomUnitResult {
  readonly group: THREE.Group;
  readonly spikedCeiling: THREE.Group;
  readonly keyPedestal: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly setCeilingHeight: (y: number) => void;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => KeyroomBudgetStats;
  readonly setTorchesLit: (lit: boolean) => void;
  readonly setDoorsShut: (entryShut: boolean, exitShut: boolean) => void;
  /** Each door slab at its place in its travel: 0 up, 1 shut (the walk's `keyRoomDoorDropProgress`). */
  readonly setDoorDrop: (entryProgress: number, exitProgress: number) => void;
  readonly setKeyTaken: (taken: boolean) => void;
  /** What the stone's shader is given of the two fires each frame (place, strength); strength 0 for a fire that is out. */
  readonly fireShade: KeyroomSlabShade;
  /**
   * Settles once the Blender-made parts (public/assets/bridge_keyroom) are on: true if they were put on,
   * false if the unit stays as built in code (no window, a failed fetch, a missing node).
   */
  readonly blenderReady: Promise<boolean>;
}

/**
 * Builds the complete Phase 4 Key Room / Spiked Ceiling unit (Area 6).
 * 100% deterministic from `seed` and `tier`; staging in code (stand-in); well within rough-tier budgets.
 */
/** True for the carved stone exit the mechanisms layer hangs on the far door (exitSlab.ts: its face material's name). */
function isInstalledCarvedExit(object: THREE.Object3D): boolean {
  if (!(object instanceof THREE.Mesh)) return false;
  const list: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
  return list.some((material) => material.name === 'keyroom_carved_exit_face');
}

export function buildKeyroomUnit(options: KeyroomBuildOptions = {}): KeyroomUnitResult {
  const seed = options.seed ?? KEYROOM_DEFAULT_SEED;
  const tier: KeyroomTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createKeyroomTextureAtlas(seed, tier);
  const materials = createKeyroomMaterials(atlas);
  const built = buildKeyroomGeometry(materials, rng, tier);

  const codeSpikeGeometry = (built.meshes.find((m) => m.name === 'keyroom_bronze_spikes') as THREE.Mesh).geometry;
  const codeSlabGeometry = (built.meshes.find((m) => m.name === 'keyroom_spiked_slab') as THREE.Mesh).geometry;

  const group = new THREE.Group();
  // ROUND 23 DIAGNOSTIC (work branch agent/keyroom-diag-r23 only, never merged): the reach of the key room's two torch
  // lights, set from the page for one drawing and put back by the same call. Asked by out/work/keyroom_r23/play23e.mjs.
  // ROUND 24 DIAGNOSTIC (work branch only, never merged): what the materials of the room's things whose name fits a
  // pattern would compile (asked on the renderer's plain standard shader), and the fires' numbers they are handed.
  (globalThis as unknown as { __KR_DIAG_MAT__?: unknown }).__KR_DIAG_MAT__ = (pattern: string) => {
    const re = new RegExp(pattern);
    const out: unknown[] = [];
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !re.test(o.name)) return;
      for (const one of Array.isArray(m.material) ? m.material : [m.material]) {
        const sh = { fragmentShader: THREE.ShaderLib.standard.fragmentShader, vertexShader: THREE.ShaderLib.standard.vertexShader, uniforms: {} as Record<string, { value: unknown }> };
        let err = '';
        try {
          one.onBeforeCompile(sh as never, null as never);
        } catch (e) {
          err = String(e);
        }
        const f = sh.fragmentShader;
        const num = (k: string): unknown => { const v = sh.uniforms[k]?.value as { toArray?: () => number[] } | undefined; return v && v.toArray ? v.toArray() : null; };
        out.push({ mesh: o.name, parent: o.parent?.name, shown: o.visible, material: one.name, type: one.type, id: one.id, shareLaid: one.userData.krFireShare === one.onBeforeCompile, key: one.customProgramCacheKey(), shareAt: f.indexOf('/*krFireShare<*/'), endAt: f.indexOf('#include <lights_fragment_end>'), slabAt: f.indexOf('krGone'), addA: num('krAddA'), addB: num('krAddB'), fireA: num('krFireA'), fireB: num('krFireB'), err });
      }
    });
    return { lights: lights.map((l) => ({ name: l.name, intensity: l.intensity, shown: l.visible })), things: out };
  };
  (globalThis as unknown as { __KR_DIAG_REACH__?: unknown }).__KR_DIAG_REACH__ = (reach?: number[]) => {
    const before = lights.map((l) => l.distance);
    if (reach) lights.forEach((l, i) => { l.distance = reach[i] ?? l.distance; });
    return lights.map((l, i) => {
      const p = l.getWorldPosition(new THREE.Vector3());
      return { name: l.name, shown: l.visible, intensity: l.intensity, decay: l.decay, before: before[i], now: l.distance, p: [p.x, p.y, p.z] };
    });
  };
  // ROUND 24 DIAGNOSTIC (work branch only, never merged): for ONE drawing, lights whose name fits a pattern give no light
  // (their strength reads 0 whatever the engine writes), and things whose name fits a pattern are not drawn. The next
  // call puts everything back first. Asked by out/work/keyroom_r24/play24.mjs.
  (globalThis as unknown as { __KR_DIAG_CTL__?: unknown }).__KR_DIAG_CTL__ = (off?: string | null, hide?: string | null, peek?: boolean) => {
    let root: THREE.Object3D = group;
    while (root.parent) root = root.parent;
    const g = globalThis as unknown as { __KR_DIAG_CTL_STORE__?: { lights: Array<[THREE.Light, number]>; hidden: Array<[THREE.Object3D, boolean]> } };
    const store = (g.__KR_DIAG_CTL_STORE__ ??= { lights: [], hidden: [] });
    if (!peek) {
      for (const [l, v] of store.lights) Object.defineProperty(l, 'intensity', { value: v, writable: true, enumerable: true, configurable: true });
      for (const [o, v] of store.hidden) o.visible = v;
      store.lights = [];
      store.hidden = [];
    }
    const out: { lights: unknown[]; hidden: unknown[] } = { lights: [], hidden: [] };
    const shown = (o: THREE.Object3D): boolean => { let q: THREE.Object3D | null = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
    root.traverse((o) => {
      const l = o as THREE.Light;
      if (l.isLight) {
        const hit = !peek && !!off && new RegExp(off).test(l.name);
        const p = l.getWorldPosition(new THREE.Vector3());
        out.lights.push({ name: l.name, type: l.type, shown: shown(l), intensity: l.intensity, distance: (l as THREE.PointLight).distance ?? null, off: hit, p: [p.x, p.y, p.z] });
        if (hit) {
          store.lights.push([l, l.intensity]);
          Object.defineProperty(l, 'intensity', { get: () => 0, set: () => undefined, enumerable: true, configurable: true });
        }
      } else if (hide && o.name && new RegExp(hide).test(o.name)) {
        if (peek) out.hidden.push({ name: o.name, visible: o.visible });
        else { store.hidden.push([o, o.visible]); out.hidden.push({ name: o.name, was: o.visible }); o.visible = false; }
      }
    });
    return out;
  };
  // ROUND 22 DIAGNOSTIC (work branch agent/keyroom-diag-r22 only, never merged): what the page holds, read from the
  // key room's own group upward. Nothing is drawn or changed. Asked by out/work/keyroom_r22 tools through the page.
  (globalThis as unknown as { __KR_DIAG__?: unknown }).__KR_DIAG__ = (pixels?: Array<[number, number]>, w = 128, h = 72, eye?: { p: [number, number, number]; at: [number, number, number]; vfov: number }) => {
    let root: THREE.Object3D = group;
    while (root.parent) root = root.parent;
    const path = (o: THREE.Object3D): string => {
      const names: string[] = [];
      let q: THREE.Object3D | null = o;
      while (q && names.length < 4) { names.push(q.name || q.type); q = q.parent; }
      return names.join(' < ');
    };
    const shown = (o: THREE.Object3D): boolean => { let q: THREE.Object3D | null = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
    const lightsOrder: unknown[] = [];
    let objects = 0;
    let meshes = 0;
    const idOrder: number[] = [];
    root.traverse((o) => {
      objects++;
      if ((o as THREE.Mesh).isMesh) meshes++;
      if (objects <= 4000) idOrder.push(o.id);
      const l = o as THREE.Light;
      if (l.isLight) lightsOrder.push({ type: l.type, path: path(l), id: l.id, shown: shown(l), intensity: l.intensity, color: l.color.getHex(), distance: (l as THREE.PointLight).distance ?? null, p: [l.position.x, l.position.y, l.position.z] });
    });
    const rootChildren = root.children.map((c) => `${c.id}:${c.name || c.type}`);
    // the gold things' mirrors: each material's reflection picture, by its number (numbers rise in the order the pictures were made)
    const mirrorsSeen = new Set<number>();
    const mirrors: Array<{ path: string; picture: number; share: number }> = [];
    root.traverse((o) => {
      const m = (o as THREE.Mesh).material as unknown as { id: number; envMap?: { id: number } | null; envMapIntensity?: number } | undefined;
      if (!(o as THREE.Mesh).isMesh || !m || Array.isArray(m) || !m.envMap || mirrorsSeen.has(m.id)) return;
      mirrorsSeen.add(m.id);
      mirrors.push({ path: path(o), picture: m.envMap.id, share: m.envMapIntensity ?? 0 });
    });
    mirrors.sort((a, b) => a.picture - b.picture);
    const picks: unknown[] = [];
    if (pixels && pixels.length) {
      const cam = new THREE.PerspectiveCamera(eye ? eye.vfov : 61.84, w / h, 0.05, 400);
      cam.position.set(...(eye ? eye.p : ([0.0, -2.014, -71.277] as [number, number, number])));
      cam.lookAt(...(eye ? eye.at : ([0.0, -0.918, -81.217] as [number, number, number])));
      cam.updateMatrixWorld(true);
      const ray = new THREE.Raycaster();
      for (const [x, y] of pixels) {
        ray.setFromCamera(new THREE.Vector2(((x + 0.5) / w) * 2 - 1, 1 - ((y + 0.5) / h) * 2), cam);
        const hits = ray.intersectObject(root, true).filter((i) => shown(i.object) && (i.object as THREE.Mesh).isMesh).slice(0, 3);
        picks.push({ x, y, hits: hits.map((i) => ({ path: path(i.object), id: i.object.id, material: Array.isArray((i.object as THREE.Mesh).material) ? 'many' : `${((i.object as THREE.Mesh).material as unknown as { id: number })?.id}:${((i.object as THREE.Mesh).material as THREE.Material)?.name}`, renderOrder: i.object.renderOrder, d: i.distance, p: [i.point.x, i.point.y, i.point.z] })) });
      }
    }
    // what is drawn after the solid things (see-through), with what decides its turn: renderOrder, depth of its own origin in the gallery.look camera, then its number
    const lookCam = new THREE.PerspectiveCamera(61.84, w / h, 0.05, 400);
    lookCam.position.set(0.0, -2.014, -71.277);
    lookCam.lookAt(0.0, -0.918, -81.217);
    lookCam.updateMatrixWorld(true);
    const viewProj = new THREE.Matrix4().multiplyMatrices(lookCam.projectionMatrix, lookCam.matrixWorldInverse);
    const seeThrough: unknown[] = [];
    const solidTurn: unknown[] = [];
    root.traverse((o) => {
      const m = (o as THREE.Mesh).material as unknown as { id: number; name: string; transparent: boolean; blending: number; depthWrite: boolean; visible: boolean } | undefined;
      if (!m || Array.isArray(m) || !shown(o) || !o.name.length || o.name.indexOf('gallery') < 0 && path(o).indexOf('gallery') < 0) return;
      const z = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(viewProj).z;
      const row = { path: path(o), id: o.id, material: m.id, materialShown: m.visible, renderOrder: o.renderOrder, z, blending: m.blending, depthWrite: m.depthWrite };
      if (m.transparent) seeThrough.push(row);
      else solidTurn.push(row);
    });
    return { objects, meshes, rootChildren, lightsOrder, idOrder, picks, mirrors, seeThrough, solidTurn };
  };
  group.name = `area_${KEYROOM_AREA_ID}_${KEYROOM_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    areaId: KEYROOM_AREA_ID,
    unit: KEYROOM_UNIT,
  };

  group.add(built.spikedCeiling);
  group.add(built.keyPedestal);
  for (const m of built.meshes) {
    if (m.parent !== built.spikedCeiling && m.parent !== built.keyPedestal && m.parent !== built.entryDoorMesh) {
      group.add(m);
    }
  }

  // Two warm flickering wall torch PointLights (config/look.json fires.kinds.wallTorch)
  const lights: THREE.PointLight[] = [];
  for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
    const spec = KEYROOM_TORCHES[i];
    const light = new THREE.PointLight(
      KEYROOM_TORCH_LIGHT.color,
      KEYROOM_TORCH_LIGHT.baseIntensity,
      KEYROOM_TORCH_LIGHT.distance,
      KEYROOM_TORCH_LIGHT.decay,
    );
    light.name = `${spec.id}_light`;
    light.decay = KEYROOM_LOOK.fireDecay;
    light.distance = KEYROOM_LOOK.fireReachM;
    // the gallery's fire colour (config/look.json galleryLighting.flameColorLinear), not the deep orange of
    // fires.kinds.wallTorch: beside S07 the orange turned every stone in the room one flat orange
    light.color.setRGB(KEYROOM_LOOK_FIRE_LINEAR[0], KEYROOM_LOOK_FIRE_LINEAR[1], KEYROOM_LOOK_FIRE_LINEAR[2]);
    light.position.set(
      spec.flamePos[0] + spec.wallNormal[0] * KEYROOM_LOOK.fireLightOutM,
      spec.flamePos[1] + KEYROOM_LOOK.fireLightUpM,
      spec.flamePos[2] + spec.wallNormal[2] * KEYROOM_LOOK.fireLightOutM,
    );
    light.userData = {
      isStandIn: true,
      standin: true,
      areaId: KEYROOM_AREA_ID,
      unit: KEYROOM_UNIT,
    };
    group.add(light);
    lights.push(light);
  }

  let areTorchesLit = options.torchesLit ?? true;
  let currentCeilingY: number = KEYROOM_SPIKED_CEILING.restUndersideY;

  // The slab's own shadow in the two fires' light (the scene draws no shadow maps): its box and the fires, each frame
  const slabShade = createSlabShade();
  // the bronze stands in the bank's shadow and by the fires' bodies as the stone does (look round 4)
  addBronzeShade(materials.spikeBronze, slabShade);
  // look round 15: the joints' bottoms stand in the slab's shadow as the stone beside them does (they drew as
  // orange lines where the stone was in shade and they were not)
  addSlabShade(materials.wallJoint, slabShade);
  // look round 7: the torches' own bronze and wood stand by the fires' bodies as well (no white shaft under the flame)
  addBronzeShade(materials.bracketBronze, slabShade);
  addBronzeShade(materials.torchWood, slabShade);
  const syncSlabShade = (): void => {
    const [sw, sh, sd] = KEYROOM_SPIKED_CEILING.slabSize;
    slabShade.krSlabMin.value.set(KEYROOM_SPIKED_CEILING.centerX - sw / 2, currentCeilingY, KEYROOM_SPIKED_CEILING.centerZ - sd / 2);
    slabShade.krSlabMax.value.set(KEYROOM_SPIKED_CEILING.centerX + sw / 2, currentCeilingY + sh, KEYROOM_SPIKED_CEILING.centerZ + sd / 2);
    const a = lights[0];
    const b = lights[1];
    // a fire that is not drawn gives no light: nothing of it is taken away
    if (a) slabShade.krFireA.value.set(a.position.x, a.position.y, a.position.z, a.visible ? fireFull[0] : 0);
    if (b) slabShade.krFireB.value.set(b.position.x, b.position.y, b.position.z, b.visible ? fireFull[1] : 0);
    if (a) slabShade.krFireColor.value.copy(a.color);
    // round 24 (a trial): what the renderer's two lights no longer carry (KEYROOM_LOOK.outsideFire), for the room's own things
    if (a) {
      a.getWorldPosition(firePlace);
      fireShare.krAddA.value.set(firePlace.x, firePlace.y, firePlace.z, a.visible ? Math.max(0, fireFull[0] - a.intensity) : 0);
      fireShare.krAddColor.value.copy(a.color);
    }
    if (b) {
      b.getWorldPosition(firePlace);
      fireShare.krAddB.value.set(firePlace.x, firePlace.y, firePlace.z, b.visible ? Math.max(0, fireFull[1] - b.intensity) : 0);
    }
    shareFires();
  };
  // round 24 (a trial): the two fires' full strength (as the room's own stone works them out), and the room's own
  // lit materials, each made to add back what the renderer's lights lack. Asked each frame: the model and the look
  // lay materials on after the room is built; one that already adds it back is passed over.
  const fireFull: [number, number] = [0, 0];
  const fireShare = createFireShare();
  const firePlace = new THREE.Vector3();
  const shareFires = (): void => {
    if (!KEYROOM_LOOK.outsideFire.on) return;
    group.traverse((o) => {
      const of = (o as THREE.Mesh).material;
      if (!(o as THREE.Mesh).isMesh || !of) return;
      for (const one of Array.isArray(of) ? of : [of]) addFireShare(one, fireShare);
    });
  };
  let lastTime = 0;
  const tmpMatrix = new THREE.Matrix4();

  const setCeilingHeight = (y: number): void => {
    const clamped = Math.max(
      KEYROOM_SPIKED_CEILING.minUndersideY,
      Math.min(KEYROOM_SPIKED_CEILING.restUndersideY, y),
    );
    currentCeilingY = clamped;
    built.spikedCeiling.position.y = clamped;
    syncSlabShade();

    const descentM = KEYROOM_SPIKED_CEILING.restUndersideY - clamped;
    // Counterweights rise inversely along their vertical guide rods as the slab descends
    built.counterweightsMesh.position.y = -2.9 + descentM * 0.78;
    // Interlocking bronze gears counter-rotate proportionally to slab travel
    const largeAngle = descentM * 2.5;
    built.largeGearMesh.rotation.x = largeAngle;
    built.smallGearMesh.rotation.x = -largeAngle * (KEYROOM_GEAR_RECESS.largeGearDiameter / KEYROOM_GEAR_RECESS.smallGearDiameter);
  };

  const applyTorchState = (t: number): void => {
    setTorchPlumeTime(materials, t);
    for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
      const spec = KEYROOM_TORCHES[i];
      const light = lights[i];
      const coreMesh = built.flameCoreMeshes[i];
      const outerMesh = built.flameOuterMeshes[i];

      light.visible = areTorchesLit;
      coreMesh.visible = areTorchesLit;
      outerMesh.visible = areTorchesLit;

      if (!areTorchesLit) {
        light.intensity = 0;
        fireFull[i] = 0;
        continue;
      }

      const n1 = smoothNoise(seed, FLICKER_STREAM, i * 2, t * KEYROOM_TORCH_LIGHT.primaryFlickerHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM, i * 2 + 1, t * KEYROOM_TORCH_LIGHT.secondaryFlickerHz);
      const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * KEYROOM_TORCH_LIGHT.flickerAmplitude;
      fireFull[i] = KEYROOM_TORCH_LIGHT.baseIntensity * KEYROOM_LOOK.torchLift * (KEYROOM_FORMS.torch.lightShare[i] ?? 1) * Math.max(0.65, flicker);
      // round 24 (a trial): things that are not the key room's take the sheet's plain torch (no lift, no share)
      light.intensity = KEYROOM_LOOK.outsideFire.on ? KEYROOM_TORCH_LIGHT.baseIntensity * Math.max(0.65, flicker) : fireFull[i];

      const swayX = n2 * 0.012;
      const swayZ = n1 * 0.012;
      const scaleY = 0.92 + (flicker - 1.0) * 1.1;

      coreMesh.scale.set(1.0, scaleY, 1.0);
      coreMesh.position.set(
        spec.flamePos[0] + swayX * 0.5,
        spec.flamePos[1] + 0.04,
        spec.flamePos[2] + swayZ * 0.5,
      );
      outerMesh.scale.set(1.0 + (flicker - 1.0) * 0.4, scaleY * 1.05, 1.0 + (flicker - 1.0) * 0.4);
      outerMesh.position.set(
        spec.flamePos[0] + swayX,
        spec.flamePos[1] + 0.08,
        spec.flamePos[2] + swayZ,
      );
    }
    built.dustSheetsMesh.visible = areTorchesLit;
    built.dustMotesMesh.visible = areTorchesLit;
    built.doorHazeMesh.visible = areTorchesLit;
    const shafts = built.meshes.find((m) => m.name === 'keyroom_light_shafts');
    if (shafts) shafts.visible = areTorchesLit;
  };

  // --- Grey clay (look round 2: large form first) ----------------------------------------------------------
  // A way to see the room's form alone: every solid in the unit in one matte grey, the flames, dust and haze
  // out of sight, the two fires' light white. Switched by `globalThis.__DTE_KEYROOM_CLAY__ = true` (a still
  // helper sets it; nothing in the film does). Off, every material and colour is as it was.
  const clayMaterial = new THREE.MeshStandardMaterial({ name: 'keyroom_clay', color: 0x808080, roughness: 0.95, metalness: 0 });
  const clayKept = new Map<THREE.Mesh, { material: THREE.Material | THREE.Material[]; visible: boolean }>();
  let clayOn = false;
  const isEffect = (m: THREE.Material | THREE.Material[]): boolean => {
    const one = Array.isArray(m) ? m[0] : m;
    if (!one || one.blending !== THREE.NormalBlending || one instanceof THREE.ShaderMaterial) return true;
    return one.transparent && (!one.depthWrite || one.opacity < 1);
  };
  const keepClay = (): void => {
    const want = (globalThis as { __DTE_KEYROOM_CLAY__?: boolean }).__DTE_KEYROOM_CLAY__ === true;
    if (!want && !clayOn) return;
    if (!want) {
      for (const [mesh, kept] of clayKept) {
        mesh.material = kept.material;
        mesh.visible = kept.visible;
      }
      clayKept.clear();
      clayOn = false;
      for (const l of lights) l.color.setRGB(KEYROOM_LOOK_FIRE_LINEAR[0], KEYROOM_LOOK_FIRE_LINEAR[1], KEYROOM_LOOK_FIRE_LINEAR[2]);
      return;
    }
    clayOn = true;
    for (const l of lights) l.color.setRGB(KEYROOM_LOOK.clayLight, KEYROOM_LOOK.clayLight, KEYROOM_LOOK.clayLight);
    group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || obj.material === clayMaterial) return;
      if (isEffect(obj.material)) {
        // a mesh that only carries others (the key's stand-in under the model) stays: hiding it hides them
        if (obj.children.length > 0) return;
        if (!clayKept.has(obj)) clayKept.set(obj, { material: obj.material, visible: obj.visible });
        obj.visible = false;
        return;
      }
      const kept = clayKept.get(obj);
      // a material set since the last frame (the door stone, the Blender parts) is the one to give back
      clayKept.set(obj, { material: obj.material, visible: kept ? kept.visible : obj.visible });
      obj.material = clayMaterial;
    });
  };

  // --- Look round 1 -------------------------------------------------------------------------------------
  // S07 shows the two doors as plain stone slabs. The mechanisms layer hangs the gilded leaf of the hall of
  // pillars on them; here the leaf is put out of sight and the slab draws again. The green bronze parts that
  // layer brings (gears, key) get the room's patina look, since the room has no reflection capture.
  let slabDoorMaterial: THREE.Material = materials.dropDoor;
  // look round 20: the far door's own face (dark aged stone, a faint relief); null: the slab stone as before
  let farDoorMaterial: THREE.Material | null = null;
  let gearsTuned = false;
  let keyTuned = false;
  let keyCarrier: THREE.Group | null = null;
  const shadedExitStones = new WeakSet<THREE.Material>();
  const keepLook = (): void => {
    for (const door of [built.entryDoorMesh, built.exitDoorMesh]) {
      let leafFound = false;
      // look round 21: the carved stone exit the mechanisms layer installs (exitSlab.ts, main a55b9185) is the far
      // door that is seen. It is left drawing, and the slab beneath it stays that layer's non-drawing carrier:
      // one door, not two.
      let carvedExitInstalled = false;
      for (const child of door.children) {
        if (child.name.startsWith('hero_door_keyroom')) {
          if (door === built.exitDoorMesh && isInstalledCarvedExit(child)) {
            carvedExitInstalled = true;
            // the installed slab's own two stones (exitSlab.ts, untouched) stand in the room's light as every other
            // stone of the room does: the slab's shadow, the lining's and the fires' own bodies (addSlabShade). Left
            // without it the far torch, 0.6 m off in its slot, burned the carved face white.
            const stones = (child as THREE.Mesh).material;
            for (const stone of Array.isArray(stones) ? stones : [stones]) {
              if (!shadedExitStones.has(stone)) {
                shadedExitStones.add(stone);
                addSlabShade(stone, slabShade);
              }
            }
            continue;
          }
          leafFound = true;
          if (child.visible) child.visible = false;
        }
      }
      if (carvedExitInstalled) continue;
      const wanted = door === built.exitDoorMesh && farDoorMaterial ? farDoorMaterial : slabDoorMaterial;
      if ((leafFound || door.material === materials.dropDoor || door.material === slabDoorMaterial) && door.material !== wanted) {
        door.material = wanted;
      }
    }
    if (!gearsTuned) {
      const gears = group.getObjectByName('hero_keyroom_gears_assembly');
      if (gears) {
        // Look round 3: S07's gears are heavy castings (thick rims, deep square teeth, a hub with a boss). The
        // mechanism layer's model (thin plates, thin spokes, a pale banded counterweight) is put out of sight and
        // the unit's own two castings draw in its place; they turn as before (update()), the room's chain hangs
        // before them. The model itself and its loader are untouched.
        gears.visible = false;
        built.largeGearMesh.visible = true;
        built.smallGearMesh.visible = true;
        gearsTuned = true;
      }
    }
    if (!keyTuned) {
      const heroKey = built.keyMesh.getObjectByName('hero_tomb_key');
      if (heroKey) {
        applyPatinaLookUnder(heroKey, KEYROOM_LOOK.keyPatinaLift);
        // Look round 16, the lead's note of 1:36 PM (no key lies on the pedestal in the clay): the engine's clay draw
        // puts every see-through mesh out of sight, and the key's stand-in is one (it only carries the model), so the
        // model and the ring of rays went with it. They hang under a plain carrier now, at the stand-in's own place,
        // turn and size, shown and hidden with it (setKeyTaken). No mesh is added, renamed or redrawn.
        const keyParent = built.keyMesh.parent;
        if (keyParent && !keyCarrier) {
          keyCarrier = new THREE.Group();
          keyCarrier.name = 'keyroom_key_carrier';
          keyCarrier.position.copy(built.keyMesh.position);
          keyCarrier.quaternion.copy(built.keyMesh.quaternion);
          keyCarrier.scale.copy(built.keyMesh.scale);
          keyCarrier.visible = built.keyMesh.visible;
          keyParent.add(keyCarrier);
          for (const child of [...built.keyMesh.children]) keyCarrier.add(child);
        }
        keyTuned = true;
      }
    }
    keepClay();
  };

  const update = (t: number): void => {
    lastTime = t;
    applyTorchState(t);
    keepLook();
    syncSlabShade();
    keepClay();

    if (areTorchesLit) {
      const topY = Math.max(KEYROOM_BOUNDS.floorLevel + 0.4, currentCeilingY + 0.15);
      const bottomY = KEYROOM_BOUNDS.floorLevel + 0.05;
      const spanY = Math.max(0.35, topY - bottomY);

      for (let i = 0; i < built.dustMoteSeeds.length; i++) {
        const m = built.dustMoteSeeds[i];
        let x: number;
        let y: number;
        let z: number;

        if (m.isFallingSheet) {
          // Continuous falling sand stream pouring from the slab edges to the floor
          const rawOffset = (t * m.fallSpeed + m.driftPhase) % spanY;
          const posOffset = rawOffset < 0 ? rawOffset + spanY : rawOffset;
          y = topY - posOffset;
          x = m.baseX + Math.sin(t * 1.4 + m.driftPhase) * 0.035;
          z = m.baseZ + Math.cos(t * 1.1 + m.driftPhase) * 0.035;
        } else {
          // Slow drifting air motes caught in the warm wall-torch light
          x = m.baseX + Math.sin(t * m.fallSpeed * 3.2 + m.driftPhase) * 0.08;
          y = m.baseY + Math.sin(t * m.fallSpeed * 2.1 + m.driftPhase * 1.3) * 0.06;
          z = m.baseZ + Math.cos(t * m.fallSpeed * 2.7 + m.driftPhase) * 0.08;
        }

        tmpMatrix.copy(
          makeTransform(x, y, z, 0, t * 0.4 + m.driftPhase, 0, m.size, m.size, m.size),
        );
        built.dustMotesMesh.setMatrixAt(i, tmpMatrix);
      }
      built.dustMotesMesh.instanceMatrix.needsUpdate = true;
    }
  };

  // Initialize deterministic state
  setCeilingHeight(options.initialCeilingY ?? KEYROOM_SPIKED_CEILING.restUndersideY);
  update(0);

  let triangles = 0;
  for (const m of built.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    triangles += m instanceof THREE.InstancedMesh ? baseTris * m.count : baseTris;
  }

  const budgetStats: KeyroomBudgetStats = {
    triangles,
    drawCalls: built.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    tier,
  };

  const setTorchesLit = (lit: boolean): void => {
    areTorchesLit = lit;
    applyTorchState(lastTime);
    keepLook();
    syncSlabShade();
  };

  // Look round 19 (the lead: the visible slab against the walk's solid): each door slab at its place in its travel,
  // 0 up and 1 shut, on the line the walk's solid goes down by (src/scenes/colliders.ts, keyRoomSlabCentreY). Until
  // this round the unit knew only up and shut, so a slab drew at one end while its solid was on its way.
  const setDoorDrop = (entryProgress: number, exitProgress: number): void => {
    const at = (d: { openCenterY: number; shutCenterY: number }, progress: number): number =>
      d.openCenterY + (d.shutCenterY - d.openCenterY) * Math.min(1, Math.max(0, progress));
    built.entryDoorMesh.position.y = at(KEYROOM_DOORS.entry, entryProgress);
    built.exitDoorMesh.position.y = at(KEYROOM_DOORS.exit, exitProgress);
    keepLook();
  };

  const setDoorsShut = (entryShut: boolean, exitShut: boolean): void => {
    setDoorDrop(entryShut ? 1 : 0, exitShut ? 1 : 0);
  };

  const setKeyTaken = (taken: boolean): void => {
    built.keyMesh.visible = !taken;
    if (keyCarrier) keyCarrier.visible = !taken;
    // its contact shadow on the pedestal's top goes with it
    slabShade.krKeyOn.value = taken ? 0 : 1;
  };

  // In the browser the Blender-made shell, doorway frames, pedestal, slab and spikes are put on; any failure
  // leaves the unit as it is. (Gated on window, so the Node tests see the unit as built in code.)
  let disposed = false;
  let blender: BkApplied | null = null;
  let lookUndo: (() => void) | null = null;

  /**
   * What this round sets over the Blender-made parts, and why (S07 wins over the words they were made from):
   * - the spikes go back to the slender ones made in code (the model's are twice as thick, with a wide flange);
   * - the pedestal is the rough-hewn block made in code, in the model's slab stone (the model's has steps, a
   *   cornice and a bronze band; S07 shows none);
   * - the slab doors take the model's slab stone;
   * - the stone gets a cool grey-tan cast, on copies, so the bridge's stone is untouched.
   */
  const applyLookOverBlender = (source: (name: string, hasVertexColour: boolean) => THREE.Material): (() => void) => {
    const undoList: Array<() => void> = [];
    const made: THREE.Material[] = [];
    const tinted = new Map<string, THREE.Material>();
    // look round 5: a base colour given as three linear numbers is the stone's whole colour (the model's speckled
    // picture is taken off the copy); `tone` reads the colour a point carries (each block its own tone)
    const tint = (m: THREE.Material, base: number | readonly [number, number, number], shade = false, tone = false): THREE.Material => {
      const key = `${m.uuid}:${String(base)}:${shade}:${tone}`;
      let c = tinted.get(key);
      if (!c) {
        c = m.clone();
        if (c instanceof THREE.MeshStandardMaterial) {
          if (typeof base === 'number') c.color.setHex(base);
          else {
            c.color.setRGB(base[0], base[1], base[2]);
            c.map = null;
          }
          if (tone) c.vertexColors = true;
        }
        if (shade) addSlabShade(c, slabShade);
        tinted.set(key, c);
        made.push(c);
      }
      return c;
    };

    // stone of the shell and the doorway frames
    for (const node of [BK_KEYROOM_NODES.shell, BK_KEYROOM_NODES.doorframes]) {
      group.getObjectByName(node)?.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || Array.isArray(obj.material)) return;
        const before = obj.material;
        const isFloorStone = node === BK_KEYROOM_NODES.shell && before.name === 'bk_sandstone_slab';
        obj.material = tint(before, isFloorStone ? KEYROOM_LOOK.stoneBase.floor : KEYROOM_LOOK.stoneBase.wall, true);
        undoList.push(() => {
          obj.material = before;
        });
      });
    }

    // the far wall's face toward the gallery: the same block stone as the shell
    const galleryFace = built.meshes.find((m) => m.name === 'keyroom_far_wall_gallery_face');
    if (galleryFace && !Array.isArray(galleryFace.material)) {
      const before = galleryFace.material;
      galleryFace.material = tint(source('bk_sandstone_blocks', false), KEYROOM_LOOK.stoneTint);
      // look round 21 (a trial): its two doorway sides and its head lie in the key room's doorway (look.ts farJamb)
      addFarJambShade(galleryFace.material, slabShade);
      undoList.push(() => {
        galleryFace.material = before;
      });
    }

    // slab and spikes
    // the slab: the hewn block made in code (look round 2), in the model's slab stone
    const slabMesh = built.meshes.find((m) => m.name === 'keyroom_spiked_slab');
    if (slabMesh && !Array.isArray(slabMesh.material)) {
      const before = slabMesh.material;
      const beforeGeo = slabMesh.geometry;
      slabMesh.geometry = codeSlabGeometry;
      // look round 3: the model's slab stone without vertex colours. The hewn block made in code carries none,
      // and the model's slab material reads them: its stone drew black (only its gloss showed, a dark mottle).
      slabMesh.material = tint(source('bk_sandstone_slab', false), KEYROOM_LOOK.stoneBase.slab, true);
      undoList.push(() => {
        slabMesh.material = before;
        slabMesh.geometry = beforeGeo;
      });
    }
    // the walls' facing blocks and the shelf under the recess: plain stone without painted joints
    for (const [name, hex, tone] of [
      ['keyroom_wall_blocks', KEYROOM_LOOK.stoneBase.wall, true],
      ['keyroom_floor_flags', KEYROOM_LOOK.stoneBase.floor, true],
      ['keyroom_recess_shelf', KEYROOM_LOOK.stoneBase.shelf, false],
      // look round 6: the fixed ceiling and the beams round the slab's opening drew as red brick at `keyroom.fit`: the walls' stone
      ['keyroom_fixed_ceiling', KEYROOM_LOOK.stoneBase.wall, false],
    ] as const) {
      const mesh = built.meshes.find((m) => m.name === name);
      if (!mesh || Array.isArray(mesh.material)) continue;
      const before = mesh.material;
      mesh.material = tint(source('bk_sandstone_slab', false), hex, true, tone);
      undoList.push(() => {
        mesh.material = before;
      });
    }
    const spikes = built.meshes.find((m) => m.name === 'keyroom_bronze_spikes');
    if (spikes) {
      const g = spikes.geometry;
      const m = spikes.material;
      spikes.geometry = codeSpikeGeometry;
      spikes.material = materials.spikeBronze;
      undoList.push(() => {
        spikes.geometry = g;
        spikes.material = m;
      });
    }

    // the doorways: S07 shows plain openings in the block walls, no dressed frame. The model's frames (smooth
    // slabs standing 2 m wide before the wall) go out of sight; the facing blocks line the openings.
    const bkFrames = group.getObjectByName(BK_KEYROOM_NODES.doorframes);
    if (bkFrames) {
      const was = bkFrames.visible;
      bkFrames.visible = false;
      undoList.push(() => {
        bkFrames.visible = was;
      });
    }

    // pedestal: the rough block made in code, in the slab stone
    const bkPedestal = group.getObjectByName(BK_KEYROOM_NODES.pedestal);
    const pedestal = built.meshes.find((m) => m.name === 'keyroom_pedestal_stone');
    if (bkPedestal && pedestal) {
      const wasBk = bkPedestal.visible;
      const was = pedestal.visible;
      const mat = pedestal.material;
      bkPedestal.visible = false;
      pedestal.visible = true;
      pedestal.material = tint(source('bk_sandstone_slab', false), KEYROOM_LOOK.stoneBase.pedestal, true);
      undoList.push(() => {
        bkPedestal.visible = wasBk;
        pedestal.visible = was;
        pedestal.material = mat;
      });
    }

    // look round 5: the ledge's soot is in the stone's shader (soft, no edge); the hard dark patches go out of sight
    const grease = built.meshes.find((m) => m.name === 'keyroom_recess_grease');
    if (grease) {
      const was = grease.visible;
      grease.visible = false;
      undoList.push(() => {
        grease.visible = was;
      });
    }

    // doors
    slabDoorMaterial = tint(source('bk_sandstone_slab', false), KEYROOM_LOOK.stoneBase.door, true);
    undoList.push(() => {
      slabDoorMaterial = materials.dropDoor;
    });
    // look round 20 (the lead's ruling, S07): the far door alone is dark aged stone with a faint shallow relief, a
    // picture of shade over the slab's own face; the way in keeps the slab stone (its gilding faces the bridge)
    {
      const far = source('bk_sandstone_slab', false).clone();
      const relief = createFarDoorReliefTexture();
      if (far instanceof THREE.MeshStandardMaterial) {
        far.name = 'keyroom_far_door_face';
        far.color.setRGB(KEYROOM_LOOK.farDoor.baseLinear[0], KEYROOM_LOOK.farDoor.baseLinear[1], KEYROOM_LOOK.farDoor.baseLinear[2]);
        far.map = relief;
      }
      addSlabShade(far, slabShade);
      made.push(far);
      farDoorMaterial = far;
      undoList.push(() => {
        if (built.exitDoorMesh.material === far) built.exitDoorMesh.material = slabDoorMaterial;
        farDoorMaterial = null;
        relief.dispose();
      });
    }
    keepLook();

    return () => {
      for (let i = undoList.length - 1; i >= 0; i--) undoList[i]();
      for (const m of made) m.dispose();
    };
  };
  const blenderReady: Promise<boolean> =
    typeof window !== 'undefined'
      ? loadBridgeKeyroom()
          .then((loaded) => {
            if (disposed) return false;
            blender = applyKeyroomBlender({ group, meshes: built.meshes }, loaded.keyroom, loaded.material);
            lookUndo = applyLookOverBlender(loaded.material);
            return true;
          })
          .catch((err) => {
            console.warn('[keyroom.blender] load failed; the unit stays as built in code:', err);
            return false;
          })
      : Promise.resolve(false);

  const dispose = (): void => {
    disposed = true;
    lookUndo?.();
    lookUndo = null;
    blender?.undo();
    blender = null;
    for (const d of built.disposables) d.dispose();
    clayMaterial.dispose();
    materials.dispose();
    atlas.dispose();
  };

  return {
    blenderReady,
    group,
    spikedCeiling: built.spikedCeiling,
    keyPedestal: built.keyPedestal,
    meshes: built.meshes,
    lights,
    setCeilingHeight,
    update,
    dispose,
    getBudgetStats: () => ({ ...budgetStats }),
    setTorchesLit,
    setDoorsShut,
    setDoorDrop,
    setKeyTaken,
    fireShade: slabShade,
  };
}

export {
  KEYROOM_AREA_ID,
  KEYROOM_BOUNDS,
  KEYROOM_BUDGET,
  KEYROOM_DEFAULT_SEED,
  KEYROOM_DOORS,
  KEYROOM_PEDESTAL,
  KEYROOM_SPIKED_CEILING,
  KEYROOM_TORCHES,
  KEYROOM_UNIT,
  type KeyroomTier,
};

// Phase 4 builder for Area 6 (The key room / Spiked Ceiling).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { setTorchPlumeTime } from '../shared/softFlames';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { buildKeyroomGeometry, countGeometryTriangles, makeTransform } from './geometry';
import { createKeyroomMaterials } from './materials';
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
import { applyKeyroomBlender, loadBridgeKeyroom, type BkApplied } from '../bridge_keyroom/loader';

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
  /** 0 is open, 1 is shut; both slab centres follow the walk's continuous travel. */
  readonly setDoorDrop: (entryProgress: number, exitProgress: number) => void;
  readonly setKeyTaken: (taken: boolean) => void;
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
export function buildKeyroomUnit(options: KeyroomBuildOptions = {}): KeyroomUnitResult {
  const seed = options.seed ?? KEYROOM_DEFAULT_SEED;
  const tier: KeyroomTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createKeyroomTextureAtlas(seed, tier);
  const materials = createKeyroomMaterials(atlas);
  const built = buildKeyroomGeometry(materials, rng, tier);

  const group = new THREE.Group();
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
    if (m.parent !== built.spikedCeiling && m.parent !== built.keyPedestal) {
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
    light.position.set(spec.flamePos[0], spec.flamePos[1], spec.flamePos[2]);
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
  let lastTime = 0;
  const tmpMatrix = new THREE.Matrix4();

  const setCeilingHeight = (y: number): void => {
    const clamped = Math.max(
      KEYROOM_SPIKED_CEILING.minUndersideY,
      Math.min(KEYROOM_SPIKED_CEILING.restUndersideY, y),
    );
    currentCeilingY = clamped;
    built.spikedCeiling.position.y = clamped;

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
        continue;
      }

      const n1 = smoothNoise(seed, FLICKER_STREAM, i * 2, t * KEYROOM_TORCH_LIGHT.primaryFlickerHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM, i * 2 + 1, t * KEYROOM_TORCH_LIGHT.secondaryFlickerHz);
      const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * KEYROOM_TORCH_LIGHT.flickerAmplitude;
      light.intensity = KEYROOM_TORCH_LIGHT.baseIntensity * Math.max(0.65, flicker);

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
  };

  const update = (t: number): void => {
    lastTime = t;
    applyTorchState(t);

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
  };

  const setDoorDrop = (entryProgress: number, exitProgress: number): void => {
    const { entry, exit } = KEYROOM_DOORS;
    built.entryDoorMesh.position.y = THREE.MathUtils.lerp(entry.openCenterY, entry.shutCenterY, THREE.MathUtils.clamp(entryProgress, 0, 1));
    built.exitDoorMesh.position.y = THREE.MathUtils.lerp(exit.openCenterY, exit.shutCenterY, THREE.MathUtils.clamp(exitProgress, 0, 1));
  };
  const setDoorsShut = (entryShut: boolean, exitShut: boolean): void =>
    setDoorDrop(entryShut ? 1 : 0, exitShut ? 1 : 0);

  const setKeyTaken = (taken: boolean): void => {
    built.keyMesh.visible = !taken;
  };

  // In the browser the Blender-made shell, doorway frames, pedestal, slab and spikes are put on; any failure
  // leaves the unit as it is. (Gated on window, so the Node tests see the unit as built in code.)
  let disposed = false;
  let blender: BkApplied | null = null;
  const blenderReady: Promise<boolean> =
    typeof window !== 'undefined'
      ? loadBridgeKeyroom()
          .then((loaded) => {
            if (disposed) return false;
            blender = applyKeyroomBlender({ group, meshes: built.meshes }, loaded.keyroom, loaded.material);
            return true;
          })
          .catch((err) => {
            console.warn('[keyroom.blender] load failed; the unit stays as built in code:', err);
            return false;
          })
      : Promise.resolve(false);

  const dispose = (): void => {
    disposed = true;
    blender?.undo();
    blender = null;
    for (const d of built.disposables) d.dispose();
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

/**
 * Runtime GLB loader & stand-in replacement for Interactive Hero Doors & Puzzle Mechanisms.
 *
 * Replaces primitive stand-in meshes across Pillars, Blade Bridge, and Key Room with
 * Cycles-baked 1024px PBR hero GLBs while preserving every existing animation pivot,
 * gear-rotation / counterweight linkage, key pickup toggle, and fire-lighting trigger.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BRIDGE_SOLIDS } from '../bridge/spec';
import { KEYROOM_DOORS, KEYROOM_GEAR_RECESS } from '../keyroom/spec';
import { createExitSlab } from '../keyroom/exitSlab';
import { KEYROOM_SECTION } from '../keyroom/madeFiles';
import { loadSection } from '../../core/sectionLoadRetry';
import { createPillarsDoorLeaf } from '../pillars/farDoorSlab';
import { PILLARS_BRAZIERS, PILLARS_FAR_DOOR } from '../pillars/spec';
import { loadSharedTombKeyGlb } from '../../hands/heroLoader';

export type MechanismAssetId =
  | 'gilded_tomb_door'
  | 'keyroom_gears'
  | 'tomb_key'
  | 'standing_brazier';

export interface MechanismAssetSpec {
  readonly id: MechanismAssetId;
  readonly filename: string;
  readonly triangleCap: number;
  readonly drawCalls: number;
  readonly textureResolution: number;
  readonly emissive: false;
}

export const MECHANISM_ASSETS: Readonly<Record<MechanismAssetId, MechanismAssetSpec>> = {
  gilded_tomb_door: {
    id: 'gilded_tomb_door',
    filename: 'gilded_tomb_door.glb',
    triangleCap: 4000,
    drawCalls: 1,
    textureResolution: 1024,
    emissive: false,
  },
  keyroom_gears: {
    id: 'keyroom_gears',
    filename: 'keyroom_gears.glb',
    triangleCap: 4000,
    drawCalls: 1,
    textureResolution: 1024,
    emissive: false,
  },
  tomb_key: {
    id: 'tomb_key',
    filename: 'tomb_key.glb',
    triangleCap: 2500,
    drawCalls: 1,
    textureResolution: 1024,
    emissive: false,
  },
  standing_brazier: {
    id: 'standing_brazier',
    filename: 'standing_brazier.glb',
    triangleCap: 3000,
    drawCalls: 1,
    textureResolution: 1024,
    emissive: false,
  },
} as const;

export interface MechanismMountTargets {
  readonly pillarsRoot?: THREE.Object3D | null;
  readonly bridgeRoot?: THREE.Object3D | null;
  readonly keyroomRoot?: THREE.Object3D | null;
}

export interface MechanismLoadResult {
  readonly loaded: readonly MechanismAssetId[];
  readonly failed: readonly MechanismAssetId[];
  readonly mountedCount: number;
  readonly sync: () => void;
  readonly dispose: () => void;
}

export interface MechanismLoaderOptions {
  readonly baseUrl?: string;
  readonly loadGlb?: (url: string) => Promise<THREE.Object3D>;
}

const DEFAULT_COUNTERWEIGHT_REST_Y = -2.9;

export const DEFAULT_MECHANISMS_BASE_URL = '/assets/mechanisms/';

export function resolveAssetBaseUrl(override?: string): string {
  if (override) return override.endsWith('/') ? override : `${override}/`;
  return DEFAULT_MECHANISMS_BASE_URL;
}

function sanitizeHeroObject(root: THREE.Object3D, tagPrefix: string): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1.0, 0.9);
          mat.needsUpdate = true;
        }
      }
      if (!obj.name) obj.name = `${tagPrefix}_mesh`;
    }
  });
}

/**
 * Turns a stand-in THREE.Mesh into a non-rendering transform proxy so child hero GLBs
 * inherit its exact position, rotation, and `.visible` toggle (e.g., key pickup or sliding doors)
 * without rendering the replaced primitive geometry.
 */
function makeMeshNonDrawingProxy(
  mesh: THREE.Mesh,
  disposables: { materials: THREE.Material[]; geometries?: THREE.BufferGeometry[] },
): void {
  const proxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    transparent: true,
    opacity: 0,
  });
  disposables.materials.push(proxyMat);
  mesh.material = proxyMat;
  if (disposables.geometries) {
    const emptyGeo = new THREE.BufferGeometry();
    disposables.geometries.push(emptyGeo);
    mesh.geometry = emptyGeo;
  }
  mesh.castShadow = false;
  mesh.receiveShadow = false;
}

function mountGildedDoors(
  doorTemplate: THREE.Object3D,
  targets: MechanismMountTargets,
  disposables: { objects: THREE.Object3D[]; materials: THREE.Material[]; cleanups: (() => void)[] },
): number {
  let count = 0;

  // 1. Pillars monumental double far door (sliding left/right pivots — carved sandstone twin slabs matching S04)
  if (targets.pillarsRoot) {
    const leftPivot = targets.pillarsRoot.getObjectByName('pillars_far_door_left_pivot');
    const rightPivot = targets.pillarsRoot.getObjectByName('pillars_far_door_right_pivot');
    const [leafW, leafH, leafD] = PILLARS_FAR_DOOR.leafSize;
    const sealRelY = PILLARS_FAR_DOOR.sealCentre[1] - PILLARS_FAR_DOOR.leafLeftCentre[1];
    const sealRadius = PILLARS_FAR_DOOR.sealDiameter * 0.5;

    if (leftPivot && !leftPivot.userData.bakedDoorLeafLoaded) {
      for (const child of leftPivot.children) {
        if (child.name === 'pillars_far_door_left_leaf' || child.name === 'hero_gilded_tomb_door_pillars_left') {
          child.visible = false;
        }
      }
      const slabL = createPillarsDoorLeaf(leafW, leafH, leafD, sealRelY, sealRadius);
      const leftLeaf = slabL.group;
      leftLeaf.name = 'hero_gilded_tomb_door_pillars_left';
      leftLeaf.position.set(0, 0, 0);
      leftLeaf.scale.set(1, 1, 1);
      sanitizeHeroObject(leftLeaf, 'hero_door_left');
      leftPivot.add(leftLeaf);
      disposables.objects.push(leftLeaf);
      disposables.cleanups.push(() => slabL.dispose());
      count++;
    }

    if (rightPivot && !rightPivot.userData.bakedDoorLeafLoaded) {
      for (const child of rightPivot.children) {
        if (child.name === 'pillars_far_door_right_leaf' || child.name === 'hero_gilded_tomb_door_pillars_right') {
          child.visible = false;
        }
      }
      const slabR = createPillarsDoorLeaf(leafW, leafH, leafD, sealRelY, sealRadius);
      const rightLeaf = slabR.group;
      rightLeaf.name = 'hero_gilded_tomb_door_pillars_right';
      rightLeaf.position.set(0, 0, 0);
      // Mirror on X so inner meeting seam & carved seal halo face symmetrically inward
      rightLeaf.scale.set(-1, 1, 1);
      sanitizeHeroObject(rightLeaf, 'hero_door_right');
      rightPivot.add(rightLeaf);
      disposables.objects.push(rightLeaf);
      disposables.cleanups.push(() => slabR.dispose());
      count++;
    }
  }

  // 2. Key Room entry & exit vertical-sliding stone/gold tomb doors
  if (targets.keyroomRoot) {
    const [canonW, canonH, canonD] = PILLARS_FAR_DOOR.leafSize;
    // Measure actual GLB bounds so asymmetric hardware (hinge knuckles, ring pulls, crossbars)
    // is centered and fitted cleanly inside the Key Room doorframe jambs with zero protrusion.
    doorTemplate.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(doorTemplate);
    const rawSize = rawBox.isEmpty()
      ? new THREE.Vector3(canonW, canonH, canonD)
      : rawBox.getSize(new THREE.Vector3());
    const rawCenter = rawBox.isEmpty()
      ? new THREE.Vector3(0, 0, 0)
      : rawBox.getCenter(new THREE.Vector3());
    const safeH = rawSize.y > 1e-4 ? rawSize.y : canonH;
    const safeD = rawSize.z > 1e-4 ? rawSize.z : canonD;

    const KEYROOM_PANEL_SEAL_FACTOR = 1.02;
    const KEYROOM_DEPTH_CLEARANCE = 0.88;
    const keyDoorConfigs = [
      {
        meshName: 'keyroom_door_entry',
        spec: KEYROOM_DOORS.entry,
        tag: 'hero_door_keyroom_entry',
        zRecess: 0.08, // recess into north wall (+Z) behind entry doorframe at z = -66.00
      },
      {
        meshName: 'keyroom_door_exit',
        spec: KEYROOM_DOORS.exit,
        tag: 'hero_door_keyroom_exit',
        zRecess: -0.08, // recess into south wall (-Z) behind exit doorframe at z = -70.00
      },
    ] as const;

    for (const cfg of keyDoorConfigs) {
      const standIn = targets.keyroomRoot.getObjectByName(cfg.meshName);
      if (standIn instanceof THREE.Mesh) {
        if (cfg.meshName === 'keyroom_door_exit') {
          // Keep the existing transform, depth recess, panel seal and travel. Only the visible leaf changes.
          const previous = {
            geometry: standIn.geometry,
            material: standIn.material,
            castShadow: standIn.castShadow,
            receiveShadow: standIn.receiveShadow,
          };
          const slab = createExitSlab(cfg.spec.width * KEYROOM_PANEL_SEAL_FACTOR, cfg.spec.height,
            cfg.spec.depth * KEYROOM_DEPTH_CLEARANCE);
          const proxyGeos: THREE.BufferGeometry[] = [];
          makeMeshNonDrawingProxy(standIn, { materials: disposables.materials, geometries: proxyGeos });
          slab.mesh.name = cfg.tag;
          slab.mesh.position.z = cfg.zRecess;
          standIn.add(slab.mesh);
          disposables.objects.push(slab.mesh);
          disposables.cleanups.push(() => {
            Object.assign(standIn, previous);
            for (const g of proxyGeos) g.dispose();
            slab.dispose();
          });
          count++;
          continue;
        }
        const prevEntry = {
          geometry: standIn.geometry,
          material: standIn.material,
          castShadow: standIn.castShadow,
          receiveShadow: standIn.receiveShadow,
        };
        const entryProxyGeos: THREE.BufferGeometry[] = [];
        makeMeshNonDrawingProxy(standIn, { materials: disposables.materials, geometries: entryProxyGeos });
        disposables.cleanups.push(() => {
          Object.assign(standIn, prevEntry);
          for (const g of entryProxyGeos) g.dispose();
        });
        const leaf = doorTemplate.clone(true);
        leaf.name = cfg.tag;
        // Scale to canonical panel width (canonW = 1.4 m) with a slight seal margin so the
        // stone panel fills the full doorway opening with zero side gap, while centering on
        // rawCenter.x and recessing in Z behind the doorframe jambs prevents crossbar overlap.
        const sx = (cfg.spec.width / canonW) * KEYROOM_PANEL_SEAL_FACTOR;
        const sy = cfg.spec.height / safeH;
        const sz = (cfg.spec.depth * KEYROOM_DEPTH_CLEARANCE) / safeD;
        leaf.scale.set(sx, sy, sz);
        leaf.position.set(
          -rawCenter.x * sx,
          -rawCenter.y * sy,
          -rawCenter.z * sz + cfg.zRecess,
        );
        sanitizeHeroObject(leaf, cfg.tag);
        standIn.add(leaf);
        disposables.objects.push(leaf);
        count++;
      }
    }
  }

  return count;
}

function mountKeyroomGears(
  gearsTemplate: THREE.Object3D,
  targets: MechanismMountTargets,
  disposables: { objects: THREE.Object3D[]; materials: THREE.Material[] },
): { count: number; sync: () => void } {
  if (!targets.keyroomRoot) return { count: 0, sync: () => {} };

  const largeGear = targets.keyroomRoot.getObjectByName('keyroom_gear_large');
  const smallGear = targets.keyroomRoot.getObjectByName('keyroom_gear_small');
  const counterweights = targets.keyroomRoot.getObjectByName('keyroom_counterweights_iron');

  if (!largeGear && !smallGear) return { count: 0, sync: () => {} };

  if (largeGear) largeGear.visible = false;
  if (smallGear) smallGear.visible = false;
  if (counterweights) counterweights.visible = false;

  const assembly = gearsTemplate;
  assembly.name = 'hero_keyroom_gears_assembly';
  assembly.position.set(
    KEYROOM_GEAR_RECESS.largeGearCenter[0],
    KEYROOM_GEAR_RECESS.largeGearCenter[1],
    KEYROOM_GEAR_RECESS.largeGearCenter[2],
  );
  sanitizeHeroObject(assembly, 'hero_keyroom_gears');
  targets.keyroomRoot.add(assembly);
  disposables.objects.push(assembly);

  const boneLarge = assembly.getObjectByName('gear_large');
  const boneSmall = assembly.getObjectByName('gear_small');
  const boneCounterweight = assembly.getObjectByName('counterweight_chain');
  const cwBaseY = boneCounterweight ? boneCounterweight.position.y : 0;

  const sync = (): void => {
    if (boneLarge && largeGear) {
      boneLarge.rotation.x = largeGear.rotation.x;
    }
    if (boneSmall && smallGear) {
      boneSmall.rotation.x = smallGear.rotation.x;
    }
    if (boneCounterweight && counterweights) {
      const deltaY = counterweights.position.y - DEFAULT_COUNTERWEIGHT_REST_Y;
      boneCounterweight.position.y = cwBaseY + deltaY;
    }
  };

  assembly.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const prev = obj.onBeforeRender;
      obj.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
        sync();
        prev.call(obj, renderer, scene, camera, geometry, material, group);
      };
    }
  });

  sync();
  return { count: 1, sync };
}

function mountTombKey(
  keyTemplate: THREE.Object3D,
  targets: MechanismMountTargets,
  disposables: { objects: THREE.Object3D[]; materials: THREE.Material[] },
): number {
  if (!targets.keyroomRoot) return 0;

  const standInKey = targets.keyroomRoot.getObjectByName('keyroom_bronze_key');
  if (!(standInKey instanceof THREE.Mesh)) return 0;

  makeMeshNonDrawingProxy(standInKey, { materials: disposables.materials });
  standInKey.geometry.setDrawRange(0, 0);
  const heroKey = keyTemplate.clone(true);
  heroKey.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
      // Isolate pedestal key geometry from the shared tomb_key.glb template so Key Room
      // vertex-color polishing cannot mutate the held key's BufferGeometry (Ruling 538hk).
      obj.geometry = obj.geometry.clone();
    }
  });
  heroKey.name = 'hero_tomb_key';
  heroKey.position.set(0, 0, 0);
  heroKey.scale.set(1, 1, 1);
  sanitizeHeroObject(heroKey, 'hero_tomb_key');
  standInKey.add(heroKey);
  disposables.objects.push(heroKey);
  return 1;
}

function mountStandingBraziers(
  brazierTemplate: THREE.Object3D,
  targets: MechanismMountTargets,
  disposables: { objects: THREE.Object3D[]; materials: THREE.Material[] },
): number {
  let count = 0;

  // 1. Pillars ceremonial tripod braziers flanking the far door:
  // Not present in S04; hide both stand-in and tripod meshes while keeping the two far door-area lights active.
  if (targets.pillarsRoot) {
    const standIn = targets.pillarsRoot.getObjectByName('pillars_braziers_standin');
    if (standIn) standIn.visible = false;

    for (const br of PILLARS_BRAZIERS) {
      const inst = brazierTemplate.clone(true);
      inst.name = `hero_brazier_${br.id}`;
      inst.position.set(br.basePos[0], br.basePos[1], br.basePos[2]);
      inst.scale.set(1, 1, 1);
      sanitizeHeroObject(inst, inst.name);
      inst.visible = false;
      targets.pillarsRoot.add(inst);
      disposables.objects.push(inst);
      count++;
    }
  }

  // 2. Blade Bridge far-ledge low-footed temple fire bowls
  if (targets.bridgeRoot) {
    const standIn = targets.bridgeRoot.getObjectByName('bridge_fire_bowls_standin');
    if (standIn) standIn.visible = false;

    const bowls = [
      { id: 'bridge_left', spec: BRIDGE_SOLIDS.leftFireBowl },
      { id: 'bridge_right', spec: BRIDGE_SOLIDS.rightFireBowl },
    ] as const;
    for (const b of bowls) {
      const [fx, fy, fz] = b.spec.centre;
      const baseY = fy - b.spec.size[1] * 0.5;
      const inst = brazierTemplate.clone(true);
      inst.name = `hero_brazier_${b.id}`;
      inst.position.set(fx, baseY, fz);
      // Scale into low wide temple fire bowl matching Bridge far ledge height (~0.62 m)
      inst.scale.set(1.25, 0.56, 1.25);
      sanitizeHeroObject(inst, inst.name);
      targets.bridgeRoot.add(inst);
      disposables.objects.push(inst);
      count++;
    }
  }

  return count;
}

/**
 * Loads all four sculpted Interactive Mechanism GLBs and mounts them onto the existing
 * runtime animation pivots. Any failed GLB leaves its primitive stand-in untouched.
 */
export async function loadAndAttachHeroMechanisms(
  targets: MechanismMountTargets,
  options: MechanismLoaderOptions = {},
): Promise<MechanismLoadResult> {
  const baseUrl = resolveAssetBaseUrl(options.baseUrl);
  const gltfLoader = new GLTFLoader();
  const loadGlb = (url: string, id: MechanismAssetId): Promise<THREE.Object3D> => {
    if (options.loadGlb) return options.loadGlb(url);
    return (
      id === 'tomb_key'
        ? loadSharedTombKeyGlb(url, gltfLoader)
        : gltfLoader.loadAsync(url)
    ).then((gltf) => gltf.scene);
  };

  const loaded: MechanismAssetId[] = [];
  const failed: MechanismAssetId[] = [];
  const syncCallbacks: Array<() => void> = [];
  const disposables: { objects: THREE.Object3D[]; materials: THREE.Material[]; cleanups: (() => void)[] } = {
    objects: [],
    materials: [],
    cleanups: [],
  };
  let mountedCount = 0;

  const ids: MechanismAssetId[] = [
    'gilded_tomb_door',
    'keyroom_gears',
    'tomb_key',
    'standing_brazier',
  ];

  const settled = await Promise.all(
    ids.map(async (id) => {
      const url = `${baseUrl}${MECHANISM_ASSETS[id].filename}`;
      try {
        // Read under the section rule (Ruling 538pa): the mechanisms are downloaded with Blade Bridge and Key Room.
        // In live play a refused model is asked again without end, this load stays open, both rooms stay hidden and
        // the door before them holds, so no primitive is drawn in the model's place. Elsewhere it is one try.
        const scene = await loadSection(KEYROOM_SECTION, () => loadGlb(url, id));
        return { id, scene, ok: true as const };
      } catch (err) {
        console.warn(`[mechanisms] Failed to load ${url}; keeping primitive stand-in.`, err);
        return { id, scene: null, ok: false as const };
      }
    }),
  );

  for (const item of settled) {
    if (!item.ok || !item.scene) {
      failed.push(item.id);
      continue;
    }
    loaded.push(item.id);

    switch (item.id) {
      case 'gilded_tomb_door':
        mountedCount += mountGildedDoors(item.scene, targets, disposables);
        break;
      case 'keyroom_gears': {
        const res = mountKeyroomGears(item.scene, targets, disposables);
        mountedCount += res.count;
        syncCallbacks.push(res.sync);
        break;
      }
      case 'tomb_key':
        mountedCount += mountTombKey(item.scene, targets, disposables);
        break;
      case 'standing_brazier':
        mountedCount += mountStandingBraziers(item.scene, targets, disposables);
        break;
    }
  }

  return {
    loaded,
    failed,
    mountedCount,
    sync: () => {
      for (const fn of syncCallbacks) fn();
    },
    dispose: () => {
      for (const obj of disposables.objects) {
        obj.parent?.remove(obj);
      }
      for (const cleanup of disposables.cleanups) cleanup();
      for (const mat of disposables.materials) {
        mat.dispose();
      }
    },
  };
}

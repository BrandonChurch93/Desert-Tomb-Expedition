/**
 * Rigged Blender GLB + PBR map drop-in for `treasury.scarabs` (`rigged-mesh`).
 *
 * Loads the 5-bone rigged tomb scarab prototype (`scarab.glb` + 3 PBR maps), clones
 * 5 independent rigged instances via SkeletonUtils.clone placed at the exact
 * `TREASURY_SMALL_CREATURES` scarab specs, hides `treasury_scarabs`, and drives
 * deterministic skitter + live head/elytra micro-articulation via `update(t)`.
 * Restores the stand-in cleanly on `dispose()`.
 */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { TREASURY_SMALL_CREATURES } from './spec';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_SCARAB_GLB = 'assets/treasury/scarab.glb';
export const TREASURY_SCARAB_ALBEDO = 'assets/treasury/scarab_albedo.png';
export const TREASURY_SCARAB_NORMAL = 'assets/treasury/scarab_normal.png';
export const TREASURY_SCARAB_ORM = 'assets/treasury/scarab_orm.png';

export interface TreasuryScarabsHandle {
  readonly object: THREE.Group;
  update(t: number): void;
  dispose(): void;
}

interface RiggedScarabSlot {
  readonly root: THREE.Object3D;
  readonly homePos: readonly [number, number, number];
  readonly headingRad: number;
  readonly scale: number;
  readonly head?: THREE.Object3D;
  readonly elytronL?: THREE.Object3D;
  readonly elytronR?: THREE.Object3D;
  readonly baseHeadY: number;
  readonly baseElytronLZ: number;
  readonly baseElytronRZ: number;
}

export async function attachTreasuryScarabs(
  group: THREE.Group,
  _atlas: TreasuryTextureAtlas,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasuryScarabsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let proto: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;
  let normal: THREE.Texture | null = null;
  let orm: THREE.Texture | null = null;

  try {
    [proto, albedo, normal, orm] = await Promise.all([
      activeIo.loadGlb(TREASURY_SCARAB_GLB),
      activeIo.loadTexture(TREASURY_SCARAB_ALBEDO),
      activeIo.loadTexture(TREASURY_SCARAB_NORMAL),
      activeIo.loadTexture(TREASURY_SCARAB_ORM),
    ]);
  } catch (err) {
    console.warn('[treasury] Scarabs asset not loaded; stand-in stays visible.', err);
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    return null;
  }

  if (!isCurrent() || !proto || !albedo || !normal || !orm) {
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    return null;
  }

  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  normal.flipY = false;
  orm.flipY = false;

  const mat = new THREE.MeshStandardMaterial({
    name: 'treasury_scarab_pbr',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: orm,
    aoMapIntensity: 0.9,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
  });

  let meshCount = 0;
  const sharedGeoms = new Set<THREE.BufferGeometry>();
  proto.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      meshCount++;
      const geom = node.geometry;
      if (geom instanceof THREE.BufferGeometry) {
        sharedGeoms.add(geom);
        const uv = geom.getAttribute('uv');
        if (uv && !geom.getAttribute('uv2')) {
          geom.setAttribute('uv2', uv);
        }
      }
      if (Array.isArray(node.material)) {
        for (const m of node.material) m.dispose();
      } else if (node.material) {
        node.material.dispose();
      }
      node.material = mat;
      node.castShadow = false;
      node.receiveShadow = true;
      node.frustumCulled = false;
    }
  });

  if (meshCount === 0) {
    mat.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  const container = new THREE.Group();
  container.name = 'treasury_scarabs_blender';
  container.userData.unit = 'treasury';
  container.userData.partId = 'treasury.scarabs';
  container.userData.isStandIn = false;

  const scarabSpecs = TREASURY_SMALL_CREATURES.filter((c) => c.kind === 'scarab');
  const slots: RiggedScarabSlot[] = [];

  for (let i = 0; i < scarabSpecs.length; i++) {
    const spec = scarabSpecs[i]!;
    const inst = i === 0 ? proto : cloneSkinned(proto);
    inst.name = `treasury_${spec.id}_rig`;
    inst.userData.unit = 'treasury';
    inst.userData.partId = 'treasury.scarabs';
    inst.userData.isStandIn = false;
    inst.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        n.material = mat;
        n.frustumCulled = false;
        n.userData.unit = 'treasury';
        n.userData.partId = 'treasury.scarabs';
        n.userData.isStandIn = false;
      }
    });

    const head = inst.getObjectByName('head');
    const elytronL = inst.getObjectByName('elytron_L');
    const elytronR = inst.getObjectByName('elytron_R');

    slots.push({
      root: inst,
      homePos: spec.homePos,
      headingRad: spec.headingRad,
      scale: spec.scale,
      head,
      elytronL,
      elytronR,
      baseHeadY: head?.rotation.y ?? 0,
      baseElytronLZ: elytronL?.rotation.z ?? 0,
      baseElytronRZ: elytronR?.rotation.z ?? 0,
    });
    container.add(inst);
  }

  const update = (t: number): void => {
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i]!;
      const skitter = Math.sin(t * (2.6 + i * 0.35) + i * 1.5) * 0.035;
      const yaw = s.headingRad + Math.cos(t * 1.4 + i) * 0.18;
      s.root.position.set(
        s.homePos[0] + Math.cos(s.headingRad) * skitter,
        -3.5,
        s.homePos[2] + Math.sin(s.headingRad) * skitter,
      );
      s.root.rotation.set(0, yaw, 0);
      s.root.scale.setScalar(s.scale);

      // Subtle deterministic head search & wing-cover flutter
      if (s.head) s.head.rotation.y = s.baseHeadY + Math.sin(t * (3.2 + i * 0.4) + i) * 0.12;
      const flutter = Math.max(0, Math.sin(t * (4.0 + i * 0.5) + i * 2.3)) * 0.06;
      if (s.elytronL) s.elytronL.rotation.z = s.baseElytronLZ - flutter;
      if (s.elytronR) s.elytronR.rotation.z = s.baseElytronRZ + flutter;
    }
  };
  update(0);

  let standInMesh: THREE.Object3D | null = null;
  let standInParent: THREE.Object3D | null = null;
  const found = group.getObjectByName('treasury_scarabs');
  if (found && found.parent) {
    standInMesh = found;
    standInParent = found.parent;
    standInParent.remove(found);
  }

  group.add(container);

  let disposed = false;
  return {
    object: container,
    update,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      group.remove(container);
      if (standInMesh && standInParent && !standInMesh.parent) {
        standInParent.add(standInMesh);
      }
      standInMesh = null;
      standInParent = null;
      for (const g of sharedGeoms) g.dispose();
      mat.dispose();
      albedo?.dispose();
      normal?.dispose();
      orm?.dispose();
    },
  };
}

/**
 * Rigged Blender GLB + PBR map drop-in for `treasury.small-scorpions` (`rigged-mesh`).
 *
 * Loads the 8-bone rigged desert scorpion prototype (`small_scorpion.glb` + 3 PBR maps),
 * clones 3 independent rigged instances via SkeletonUtils.clone placed at the exact
 * `TREASURY_SMALL_CREATURES` scorpion specs, hides `treasury_small_scorpions`, and
 * drives deterministic skitter + live bone articulation (curled tail sway & pincer
 * twitch) via `update(t)`. Restores the stand-in cleanly on `dispose()`.
 */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { TREASURY_SMALL_CREATURES } from './spec';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_SMALL_SCORPION_GLB = 'assets/treasury/small_scorpion.glb';
export const TREASURY_SMALL_SCORPION_ALBEDO = 'assets/treasury/small_scorpion_albedo.png';
export const TREASURY_SMALL_SCORPION_NORMAL = 'assets/treasury/small_scorpion_normal.png';
export const TREASURY_SMALL_SCORPION_ORM = 'assets/treasury/small_scorpion_orm.png';

export interface TreasurySmallScorpionsHandle {
  readonly object: THREE.Group;
  update(t: number): void;
  dispose(): void;
}

interface RiggedScorpionSlot {
  readonly root: THREE.Object3D;
  readonly homePos: readonly [number, number, number];
  readonly headingRad: number;
  readonly scale: number;
  readonly tail1?: THREE.Object3D;
  readonly tail2?: THREE.Object3D;
  readonly pincerL?: THREE.Object3D;
  readonly pincerR?: THREE.Object3D;
  readonly baseTail1X: number;
  readonly baseTail2X: number;
  readonly basePincerLY: number;
  readonly basePincerRY: number;
}

export async function attachTreasurySmallScorpions(
  group: THREE.Group,
  _atlas: TreasuryTextureAtlas,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasurySmallScorpionsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let proto: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;
  let normal: THREE.Texture | null = null;
  let orm: THREE.Texture | null = null;

  try {
    [proto, albedo, normal, orm] = await Promise.all([
      activeIo.loadGlb(TREASURY_SMALL_SCORPION_GLB),
      activeIo.loadTexture(TREASURY_SMALL_SCORPION_ALBEDO),
      activeIo.loadTexture(TREASURY_SMALL_SCORPION_NORMAL),
      activeIo.loadTexture(TREASURY_SMALL_SCORPION_ORM),
    ]);
  } catch (err) {
    console.warn('[treasury] Small scorpions asset not loaded; stand-in stays visible.', err);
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
    name: 'treasury_small_scorpion_pbr',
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
  container.name = 'treasury_small_scorpions_blender';
  container.userData.unit = 'treasury';
  container.userData.partId = 'treasury.small-scorpions';
  container.userData.isStandIn = false;

  const scorpSpecs = TREASURY_SMALL_CREATURES.filter((c) => c.kind === 'scorpion');
  const slots: RiggedScorpionSlot[] = [];

  for (let i = 0; i < scorpSpecs.length; i++) {
    const spec = scorpSpecs[i]!;
    const inst = i === 0 ? proto : cloneSkinned(proto);
    inst.name = `treasury_${spec.id}_rig`;
    inst.userData.unit = 'treasury';
    inst.userData.partId = 'treasury.small-scorpions';
    inst.userData.isStandIn = false;
    inst.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        n.material = mat;
        n.frustumCulled = false;
        n.userData.unit = 'treasury';
        n.userData.partId = 'treasury.small-scorpions';
        n.userData.isStandIn = false;
      }
    });

    const tail1 = inst.getObjectByName('tail_1');
    const tail2 = inst.getObjectByName('tail_2');
    const pincerL = inst.getObjectByName('pincer_L');
    const pincerR = inst.getObjectByName('pincer_R');

    slots.push({
      root: inst,
      homePos: spec.homePos,
      headingRad: spec.headingRad,
      scale: spec.scale,
      tail1,
      tail2,
      pincerL,
      pincerR,
      baseTail1X: tail1?.rotation.x ?? 0,
      baseTail2X: tail2?.rotation.x ?? 0,
      basePincerLY: pincerL?.rotation.y ?? 0,
      basePincerRY: pincerR?.rotation.y ?? 0,
    });
    container.add(inst);
  }

  const update = (t: number): void => {
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i]!;
      const twitch = Math.sin(t * (1.8 + i * 0.4) + i * 2.1) * 0.04;
      const yaw = s.headingRad + Math.sin(t * 0.9 + i * 1.7) * 0.14;
      // Floor scorpions rest directly on y = -3.500; chest scorpion rests at its homePos y (-3.04)
      const baseY = s.homePos[1] < -3.4 ? -3.5 : s.homePos[1];
      s.root.position.set(s.homePos[0] + twitch * 0.4, baseY, s.homePos[2] + twitch * 0.3);
      s.root.rotation.set(0, yaw, 0);
      s.root.scale.setScalar(s.scale);

      // Live bone articulation (curled tail sway + pincer poise)
      const tailSway = Math.sin(t * (2.2 + i * 0.5) + i * 1.3) * 0.09;
      if (s.tail1) s.tail1.rotation.x = s.baseTail1X + tailSway;
      if (s.tail2) s.tail2.rotation.x = s.baseTail2X + tailSway * 0.7;
      const clawTwitch = Math.sin(t * (3.1 + i * 0.6) + i * 0.9) * 0.07;
      if (s.pincerL) s.pincerL.rotation.y = s.basePincerLY + clawTwitch;
      if (s.pincerR) s.pincerR.rotation.y = s.basePincerRY - clawTwitch;
    }
  };
  update(0);

  let standInMesh: THREE.Object3D | null = null;
  let standInParent: THREE.Object3D | null = null;
  const found = group.getObjectByName('treasury_small_scorpions');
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

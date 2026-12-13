// Async browser-side loader for the Blender-built Area 9 Escape Sequence & Final Collapse hero GLBs:
//   - fractured_lintels.glb     (SR4 13a star-frieze cracked lintels + Area 4 lintel)
//   - falling_blocks.glb        (SR3 12 two-sided indigo/gold star-ceiling & limestone slab)
//   - broken_pillar_drums.glb   (SR3 12 & Area 4 cracked sandstone column drums + rubble chips)
//   - doorway_masonry.glb       (SR4 13a collapsing doorway boulder heap + 2 court boulders)
//   - sand_mounds.glb           (SR3 12 gallery sand cones + SR4 13a spilling doorway drift)
//   - doorway_frame.glb         (SR3 12 & SR4 13a fractured dust-choked doorway frames)
//
// Zero bpy, zero synchronous network I/O; safe no-op in headless Node/Vitest so 100% of existing
// escape.test.ts assertions and setEscapeProgress(0..1) animations stay intact.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ESCAPE_AREA_ID, ESCAPE_UNIT } from './spec';
import { setEscapeSandGrowth } from './sandGrowth';
import { shapeGalleryDrifts, finishGalleryDrifts } from './galleryDrifts';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import { acquireSharedKing2Assets } from '../gallery/kings/loader';

export type EscapeHeroAssetId =
  | 'fractured_lintels'
  | 'falling_blocks'
  | 'broken_pillar_drums'
  | 'doorway_masonry'
  | 'sand_mounds'
  | 'doorway_frame'
  | 'toppling_column';

export const ESCAPE_HERO_BASE_URL = '/assets/escape';

export interface EscapeHeroAssetSpec {
  readonly id: EscapeHeroAssetId;
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
}

export const ESCAPE_HERO_SPECS: readonly EscapeHeroAssetSpec[] = [
  {
    id: 'fractured_lintels',
    glb: 'fractured_lintels.glb',
    albedo: 'maps/fractured_lintels_albedo.png',
    normal: 'maps/fractured_lintels_normal.png',
    orm: 'maps/fractured_lintels_orm.png',
  },
  {
    id: 'falling_blocks',
    glb: 'falling_blocks.glb',
    albedo: 'maps/falling_blocks_albedo.png',
    normal: 'maps/falling_blocks_normal.png',
    orm: 'maps/falling_blocks_orm.png',
  },
  {
    id: 'broken_pillar_drums',
    glb: 'broken_pillar_drums.glb',
    albedo: 'maps/broken_pillar_drums_albedo.png',
    normal: 'maps/broken_pillar_drums_normal.png',
    orm: 'maps/broken_pillar_drums_orm.png',
  },
  {
    id: 'doorway_masonry',
    glb: 'doorway_masonry.glb',
    albedo: 'maps/doorway_masonry_albedo.png',
    normal: 'maps/doorway_masonry_normal.png',
    orm: 'maps/doorway_masonry_orm.png',
  },
  {
    id: 'sand_mounds',
    glb: 'sand_mounds.glb',
    albedo: 'maps/sand_mounds_albedo.png',
    normal: 'maps/sand_mounds_normal.png',
    orm: 'maps/sand_mounds_orm.png',
  },
  {
    id: 'doorway_frame',
    glb: 'doorway_frame.glb',
    albedo: 'maps/doorway_frame_albedo.png',
    normal: 'maps/doorway_frame_normal.png',
    orm: 'maps/doorway_frame_orm.png',
  },
  {
    id: 'toppling_column',
    glb: 'toppling_column.glb',
    albedo: 'maps/toppling_column_albedo.png',
    normal: 'maps/toppling_column_normal.png',
    orm: 'maps/toppling_column_orm.png',
  },
] as const;

export interface EscapeHeroManifestEntry {
  readonly id: EscapeHeroAssetId;
  readonly description: string;
  readonly glb: string;
  readonly glbBytes: number;
  readonly maps: {
    readonly albedo: string;
    readonly normal: string;
    readonly orm: string;
    readonly resolution: number;
    readonly bytes: number;
  };
  readonly metrics: {
    readonly triangles: number;
    readonly vertices: number;
    readonly drawCalls: number;
    readonly emissive: boolean;
    readonly aoMean: number;
    readonly roughnessMean: number;
    readonly metallicMean: number;
  };
  readonly bboxMeters: {
    readonly min: readonly [number, number, number];
    readonly max: readonly [number, number, number];
    readonly size: readonly [number, number, number];
  };
}

export interface EscapeHeroManifest {
  readonly unit: 'escape';
  readonly areaId: '9';
  readonly builtBy: 'blender';
  readonly blenderVersion: string;
  readonly totals: {
    readonly assets: number;
    readonly triangles: number;
    readonly drawCalls: number;
    readonly glbMb: number;
    readonly textureMb: number;
    readonly emissive: boolean;
  };
  readonly assets: readonly EscapeHeroManifestEntry[];
}

export interface LoadedEscapeHeroAsset {
  readonly spec: EscapeHeroAssetSpec;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export interface EscapeHeroTargets {
  readonly group: THREE.Group;
  readonly brokenLintelsMesh: THREE.Mesh;
  readonly ceilingChunksMesh: THREE.InstancedMesh;
  readonly rubbleBlocksMesh: THREE.InstancedMesh;
  readonly doorwayHeapMesh: THREE.Mesh;
  readonly sandConesMesh: THREE.Mesh;
  readonly fallingKingMesh?: THREE.Mesh;
  readonly fallenKingMesh?: THREE.Mesh;
}

async function loadPbrTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
  tex.colorSpace = colorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Removes degenerate/corrupted triangles whose maximum edge length exceeds `maxEdgeM`
 * (e.g. stray vertices left near world origin (±0.5, ±0.5, ±0.5) in Blender exports of
 * `doorway_frame.glb` [324 tris, ~71 m] and `fractured_lintels.glb` [31 tris, ~41 m]
 * that stretched across Areas 3-6 at eye height during escape).
 */
export function stripStretchedTriangles(
  geom: THREE.BufferGeometry,
  maxEdgeM: number = 12,
): number {
  const pos = geom.getAttribute('position');
  if (!pos) return 0;
  const maxSq = maxEdgeM * maxEdgeM;
  const edgeTooLong = (ia: number, ib: number): boolean => {
    const dx = pos.getX(ia) - pos.getX(ib);
    const dy = pos.getY(ia) - pos.getY(ib);
    const dz = pos.getZ(ia) - pos.getZ(ib);
    return dx * dx + dy * dy + dz * dz > maxSq;
  };
  const index = geom.getIndex();
  if (index) {
    const src = index.array;
    const kept: number[] = [];
    let removed = 0;
    for (let i = 0; i + 2 < src.length; i += 3) {
      const a = src[i];
      const b = src[i + 1];
      const c = src[i + 2];
      if (edgeTooLong(a, b) || edgeTooLong(b, c) || edgeTooLong(c, a)) {
        removed++;
      } else {
        kept.push(a, b, c);
      }
    }
    if (removed > 0) {
      geom.setIndex(kept);
      geom.computeBoundingBox();
      geom.computeBoundingSphere();
    }
    return removed;
  }
  return 0;
}

export async function loadEscapeHeroAsset(
  spec: EscapeHeroAssetSpec,
  baseUrl: string = ESCAPE_HERO_BASE_URL,
  gltfLoader: GLTFLoader = new GLTFLoader(),
  texLoader: THREE.TextureLoader = new THREE.TextureLoader(),
): Promise<LoadedEscapeHeroAsset> {
  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${spec.glb}`),
    loadPbrTexture(texLoader, `${baseUrl}/${spec.albedo}`, THREE.SRGBColorSpace),
    loadPbrTexture(texLoader, `${baseUrl}/${spec.normal}`, THREE.NoColorSpace),
    loadPbrTexture(texLoader, `${baseUrl}/${spec.orm}`, THREE.NoColorSpace),
  ]);

  let geometry: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!geometry && obj instanceof THREE.Mesh && obj.geometry) {
      geometry = obj.geometry;
    }
  });
  if (!geometry) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    throw new Error(`[escape.heroLoader] no mesh geometry found in ${spec.glb}`);
  }
  const geom: THREE.BufferGeometry = geometry;
  const strippedCount = stripStretchedTriangles(geom, 12);
  if (strippedCount > 0) {
    console.warn(`[escape.heroLoader] stripped ${strippedCount} stretched triangle(s) (>12 m) from ${spec.glb}`);
  }
  if (geom.attributes.uv && !geom.attributes.uv1) {
    geom.setAttribute('uv1', geom.attributes.uv);
  }

  const material = new THREE.MeshStandardMaterial({
    name: `escape_hero_${spec.id}_pbr`,
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: orm,
    aoMapIntensity: 0.85,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  return {
    spec,
    geometry: geom,
    material,
    dispose: () => {
      geom.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}

/**
 * Applies a loaded Blender escape hero asset onto its target runtime mesh(es), preserving
 * all existing setEscapeProgress(0..1) and update(t) animations.
 */
export function applyEscapeHeroAsset(
  targets: EscapeHeroTargets,
  loaded: LoadedEscapeHeroAsset,
): void {
  const tagHero = (mesh: THREE.Object3D) => {
    const resolved = resolveObjectPartId(mesh);
    const standin = isPartStandIn(resolved);
    mesh.userData = {
      ...mesh.userData,
      unit: ESCAPE_UNIT,
      areaId: ESCAPE_AREA_ID,
      builtBy: 'blender',
      heroAsset: loaded.spec.id,
      ...(resolved ? { partId: resolved } : {}),
      isStandIn: standin,
      standin,
    };
  };

  switch (loaded.spec.id) {
    case 'fractured_lintels':
      targets.brokenLintelsMesh.geometry = loaded.geometry;
      targets.brokenLintelsMesh.material = loaded.material;
      tagHero(targets.brokenLintelsMesh);
      break;
    case 'falling_blocks':
      targets.ceilingChunksMesh.geometry = loaded.geometry;
      targets.ceilingChunksMesh.material = loaded.material;
      tagHero(targets.ceilingChunksMesh);
      targets.rubbleBlocksMesh.geometry = loaded.geometry;
      targets.rubbleBlocksMesh.material = loaded.material;
      tagHero(targets.rubbleBlocksMesh);
      break;
    case 'doorway_masonry':
      targets.doorwayHeapMesh.geometry = loaded.geometry;
      targets.doorwayHeapMesh.material = loaded.material;
      tagHero(targets.doorwayHeapMesh);
      break;
    case 'sand_mounds':
      shapeGalleryDrifts(loaded.geometry);
      finishGalleryDrifts(loaded.material);
      targets.sandConesMesh.geometry = loaded.geometry;
      targets.sandConesMesh.material = loaded.material;
      setEscapeSandGrowth(targets.sandConesMesh, targets.sandConesMesh.userData.escapeSandGrowth ?? 0);
      tagHero(targets.sandConesMesh);
      break;
    case 'broken_pillar_drums':
    case 'doorway_frame': {
      const name = `escape_hero_${loaded.spec.id}`;
      const existing = targets.group.getObjectByName(name);
      if (existing) targets.group.remove(existing);
      const mesh = new THREE.Mesh(loaded.geometry, loaded.material);
      mesh.name = name;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tagHero(mesh);
      targets.group.add(mesh);
      break;
    }
    case 'toppling_column': {
      if (targets.fallingKingMesh) {
        targets.fallingKingMesh.geometry = loaded.geometry;
        targets.fallingKingMesh.material = loaded.material;
        tagHero(targets.fallingKingMesh);
      }
      if (targets.fallenKingMesh) {
        const laidGeo = loaded.geometry.clone();
        laidGeo.rotateZ(-Math.PI * 0.5);
        laidGeo.translate(-1.55, 0.08, 0.0);
        targets.fallenKingMesh.geometry = laidGeo;
        targets.fallenKingMesh.material = loaded.material;
        tagHero(targets.fallenKingMesh);
      }
      const hollow = targets.group.getObjectByName('escape_fallen_king_hollow');
      if (hollow) hollow.visible = false;
      break;
    }
  }
}

/**
 * Browser-only async upgrade for Area 9 Escape Sequence meshes.
 * Safe no-op in Node/Vitest environments when `window` is undefined.
 */
export async function upgradeEscapeUnitInBrowser(
  targets: EscapeHeroTargets,
  options: { baseUrl?: string; isDisposed?: () => boolean } = {},
): Promise<LoadedEscapeHeroAsset[]> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return [];
  }
  const baseUrl = options.baseUrl ?? ESCAPE_HERO_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const results = await Promise.all(
    ESCAPE_HERO_SPECS.map((spec) =>
      loadEscapeHeroAsset(spec, baseUrl, gltfLoader, texLoader).catch((err) => {
        console.warn(`[escape.heroLoader] failed to load ${spec.id}:`, err);
        return null;
      }),
    ),
  );
  const loaded = results.filter((a): a is LoadedEscapeHeroAsset => a !== null);

  if (options.isDisposed?.()) {
    for (const item of loaded) item.dispose();
    return [];
  }

  for (const item of loaded) {
    applyEscapeHeroAsset(targets, item);
  }

  // quality3 trial 137: upgrade escape_fallen_king from the plain stone toppling_column stub to
  // the real Blender-sculpted King 2 (ram-horned king with jewelled scale robe, P12 / SR3 12 Escape Inside B),
  // laid face-up across the aisle with crown on screen-left (local -X) and feet on screen-right (local +X).
  if (targets.fallenKingMesh) {
    const fallenKing = await loadFallenKingHeroAsset(gltfLoader, texLoader).catch((err) => {
      console.warn('[escape.heroLoader] failed to load King 2 for escape_fallen_king:', err);
      return null;
    });
    if (fallenKing) {
      if (options.isDisposed?.()) {
        fallenKing.dispose();
      } else {
        targets.fallenKingMesh.geometry = fallenKing.geometry;
        targets.fallenKingMesh.material = fallenKing.material;
        targets.fallenKingMesh.castShadow = false;
        targets.fallenKingMesh.renderOrder = 1;
        attachFallenKingWaistBreak(targets.fallenKingMesh, fallenKing.disposeCallbacks);
        loaded.push(fallenKing as unknown as LoadedEscapeHeroAsset);
      }
    }
  }

  return loaded;
}

const FALLEN_KING_SPEC: EscapeHeroAssetSpec = {
  id: 'toppling_column',
  glb: 'king2/king2.glb',
  albedo: 'king2/king2_albedo.png',
  normal: 'king2/king2_normal.png',
  orm: 'king2/king2_orm.png',
};

async function loadFallenKingHeroAsset(
  gltfLoader: GLTFLoader,
  texLoader: THREE.TextureLoader,
): Promise<{
  spec: EscapeHeroAssetSpec;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  disposeCallbacks: Array<() => void>;
  dispose: () => void;
}> {
  const kingsBase = '/assets/gallery/kings';
  const sharedKing2 = await acquireSharedKing2Assets(kingsBase, gltfLoader, texLoader);
  const { gltf, albedo, orm } = sharedKing2;

  let sourceGeom: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!sourceGeom && obj instanceof THREE.Mesh && obj.geometry) {
      sourceGeom = obj.geometry;
    }
  });
  if (!sourceGeom) {
    sharedKing2.release();
    throw new Error('[escape.heroLoader] no mesh geometry found in king2/king2.glb');
  }

  const geom = (sourceGeom as THREE.BufferGeometry).clone();
  geom.computeBoundingBox();
  const bb = geom.boundingBox!;
  const cx = 0.5 * (bb.min.x + bb.max.x);
  const cy = 0.5 * (bb.min.y + bb.max.y);
  const cz = 0.5 * (bb.min.z + bb.max.z);
  // Center king_right2 (standing +Y, front facing -X), flip front to +X, then lay +Y->-X and front +X->+Y (face-up)
  geom.translate(-cx, -cy, -cz);
  geom.rotateY(Math.PI);
  geom.rotateZ(Math.PI * 0.5);
  // Slight roll toward camera so face, lapis beard, ram horns & scale robe read cleanly above the sand flood
  geom.rotateX(-0.14);
  geom.translate(0, 0.36, 0);

  // Strip buried underside triangles AND carve the jagged broken-open waist fracture (SR3 12 Escape Inside B)
  // around x = -0.22 (mid-waist/lower torso, unobstructed in front of the scorpion claws)
  const posAttr = geom.getAttribute('position');
  const idxAttr = geom.getIndex();
  if (posAttr && idxAttr) {
    const kept: number[] = [];
    const arr = idxAttr.array;
    const minVisibleY = 0.12;
    for (let i = 0; i < arr.length; i += 3) {
      const a = arr[i];
      const b = arr[i + 1];
      const c = arr[i + 2];
      const ay = posAttr.getY(a);
      const by = posAttr.getY(b);
      const cy = posAttr.getY(c);
      if (ay < minVisibleY && by < minVisibleY && cy < minVisibleY) continue;
      const mx = (posAttr.getX(a) + posAttr.getX(b) + posAttr.getX(c)) / 3;
      const my = (ay + by + cy) / 3;
      const mz = (posAttr.getZ(a) + posAttr.getZ(b) + posAttr.getZ(c)) / 3;
      // Jagged V-notch torso/waist fracture opening across the unobstructed jewelled scale robe
      // (x around -0.52, camera-facing +Z & top +Y above the sand flood), plus matching north-flank (-Z)
      // waist fracture kept below the raised forearm (my < 0.46) so the arm & scroll stay 100% intact.
      const angle = Math.atan2(my - 0.34, mz);
      const jag = 0.042 * Math.sin(angle * 7.0 + 0.5) + 0.024 * Math.cos(angle * 13.0 - 0.3);
      const topBias = Math.max(0, Math.min(1, (my - 0.32) / 0.36));
      const halfWidth = (0.05 + 0.11 * topBias) + jag;
      if (my > 0.32 && mz > -0.10 && Math.abs(mx - (-0.52)) < halfWidth) {
        continue;
      }
      if (my > 0.24 && my < 0.48 && mz <= -0.05 && Math.abs(mx - (-0.18)) < (0.14 + jag * 0.65)) {
        continue;
      }
      kept.push(a, b, c);
    }
    geom.setIndex(kept);
  }

  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  if (geom.attributes.uv && !geom.attributes.uv1) {
    geom.setAttribute('uv1', geom.attributes.uv);
  }

  const material = new THREE.MeshPhongMaterial({
    name: 'escape_fallen_king2_phong',
    map: albedo,
    aoMap: orm,
    aoMapIntensity: 0.85,
    specular: new THREE.Color(0x9a7a38),
    shininess: 52,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  const disposeCallbacks: Array<() => void> = [];
  return {
    spec: FALLEN_KING_SPEC,
    geometry: geom,
    material,
    disposeCallbacks,
    dispose: () => {
      for (const fn of disposeCallbacks) fn();
      geom.dispose();
      material.dispose();
      sharedKing2.release();
    },
  };
}

/**
 * Adds the dark hollow interior cavity, jagged fractured bronze rim, and scattered enamel/gold
 * floor shards to the broken-open waist of escape_fallen_king (SR3 12 Escape Inside B).
 */
function attachFallenKingWaistBreak(
  fallenKingMesh: THREE.Mesh,
  disposeCallbacks: Array<() => void>,
): void {
  const existing = fallenKingMesh.getObjectByName('escape_fallen_king_waist_break');
  if (existing) fallenKingMesh.remove(existing);

  const tmpMat = new THREE.Matrix4();
  const tmpQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const tmpPos = new THREE.Vector3();
  const tmpScale = new THREE.Vector3();
  const tmpV = new THREE.Vector3();

  const appendNonIndexed = (dst: number[], src: THREE.BufferGeometry, mat4?: THREE.Matrix4) => {
    const nonIdx = src.index ? src.toNonIndexed() : src;
    const p = nonIdx.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      tmpV.set(p.getX(i), p.getY(i), p.getZ(i));
      if (mat4) tmpV.applyMatrix4(mat4);
      dst.push(tmpV.x, tmpV.y, tmpV.z);
    }
    if (nonIdx !== src) nonIdx.dispose();
  };

  const makeMergedGeo = (positions: number[]): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  };

  // Merge both dark hollow cavities into 1 draw call (exact cavityMat -> 0 px diff)
  const cavPositions: number[] = [];
  const cavityGeo = new THREE.CylinderGeometry(0.25, 0.27, 0.34, 9, 1, false);
  cavityGeo.rotateZ(Math.PI * 0.5);
  cavityGeo.scale(1.0, 0.86, 1.02);
  cavityGeo.translate(-0.52, 0.35, 0.04);
  appendNonIndexed(cavPositions, cavityGeo);
  cavityGeo.dispose();

  const northCavityGeo = new THREE.CylinderGeometry(0.18, 0.20, 0.32, 8, 1, false);
  northCavityGeo.rotateZ(Math.PI * 0.5);
  northCavityGeo.scale(1.0, 0.72, 0.95);
  northCavityGeo.translate(-0.18, 0.30, -0.10);
  appendNonIndexed(cavPositions, northCavityGeo);
  northCavityGeo.dispose();

  const mergedCavGeo = makeMergedGeo(cavPositions);
  const cavityMat = new THREE.MeshPhongMaterial({
    name: 'escape_fallen_king_cavity',
    color: new THREE.Color(0x20140b),
    specular: new THREE.Color(0x362413),
    shininess: 12,
    flatShading: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });
  const cavMesh = new THREE.Mesh(mergedCavGeo, cavityMat);
  cavMesh.name = 'escape_fallen_king_cavity';
  cavMesh.castShadow = false;
  cavMesh.receiveShadow = true;
  cavMesh.renderOrder = 1;

  // Merge shards by exact material (gold: 2->1, lapis: 2->1, crimson: 1 -> 0 px diff)
  const shardGeo = new THREE.DodecahedronGeometry(0.055, 0);
  const goldShardMat = new THREE.MeshPhongMaterial({
    name: 'escape_fallen_king_shard_gold',
    color: new THREE.Color(0x9a6e24),
    specular: new THREE.Color(0xd2a852),
    shininess: 38,
    flatShading: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });
  const lapisShardMat = new THREE.MeshPhongMaterial({
    name: 'escape_fallen_king_shard_lapis',
    color: new THREE.Color(0x1b3054),
    specular: new THREE.Color(0x4c6b9e),
    shininess: 28,
    flatShading: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });
  const crimsonShardMat = new THREE.MeshPhongMaterial({
    name: 'escape_fallen_king_shard_crimson',
    color: new THREE.Color(0x6b2518),
    specular: new THREE.Color(0x9e4b38),
    shininess: 24,
    flatShading: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  const buckets: Record<'gold' | 'lapis' | 'crimson', number[]> = { gold: [], lapis: [], crimson: [] };
  const shardSpecs: Array<{ pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number]; kind: 'gold' | 'lapis' | 'crimson' }> = [
    { pos: [-0.66, 0.34, 0.64], rot: [0.18, 0.52, -0.12], scale: [1.35, 0.28, 0.95], kind: 'gold' },
    { pos: [-0.46, 0.34, 0.74], rot: [-0.14, -0.68, 0.16], scale: [1.10, 0.26, 0.85], kind: 'lapis' },
    { pos: [-0.28, 0.34, 0.62], rot: [0.12, 0.95, -0.14], scale: [1.15, 0.26, 0.80], kind: 'crimson' },
    { pos: [-0.82, 0.34, 0.54], rot: [-0.15, -0.35, 0.10], scale: [0.95, 0.24, 0.75], kind: 'lapis' },
    { pos: [-0.55, 0.34, 0.88], rot: [0.10, 0.34, 0.14], scale: [1.20, 0.25, 0.85], kind: 'gold' },
  ];
  for (const s of shardSpecs) {
    tmpPos.set(s.pos[0], s.pos[1], s.pos[2]);
    tmpEuler.set(s.rot[0], s.rot[1], s.rot[2]);
    tmpQuat.setFromEuler(tmpEuler);
    tmpScale.set(s.scale[0], s.scale[1], s.scale[2]);
    tmpMat.compose(tmpPos, tmpQuat, tmpScale);
    appendNonIndexed(buckets[s.kind], shardGeo, tmpMat);
  }
  shardGeo.dispose();

  const goldGeo = makeMergedGeo(buckets.gold);
  const lapisGeo = makeMergedGeo(buckets.lapis);
  const crimsonGeo = makeMergedGeo(buckets.crimson);
  const goldMesh = new THREE.Mesh(goldGeo, goldShardMat);
  goldMesh.name = 'escape_fallen_king_shards_gold';
  goldMesh.castShadow = false;
  goldMesh.renderOrder = 1;
  const lapisMesh = new THREE.Mesh(lapisGeo, lapisShardMat);
  lapisMesh.name = 'escape_fallen_king_shards_lapis';
  lapisMesh.castShadow = false;
  lapisMesh.renderOrder = 1;
  const crimsonMesh = new THREE.Mesh(crimsonGeo, crimsonShardMat);
  crimsonMesh.name = 'escape_fallen_king_shards_crimson';
  crimsonMesh.castShadow = false;
  crimsonMesh.renderOrder = 1;

  const breakGroup = new THREE.Group();
  breakGroup.name = 'escape_fallen_king_waist_break';
  breakGroup.add(cavMesh, goldMesh, lapisMesh, crimsonMesh);
  fallenKingMesh.add(breakGroup);
  disposeCallbacks.push(() => {
    fallenKingMesh.remove(breakGroup);
    mergedCavGeo.dispose();
    cavityMat.dispose();
    goldGeo.dispose();
    goldShardMat.dispose();
    lapisGeo.dispose();
    lapisShardMat.dispose();
    crimsonGeo.dispose();
    crimsonShardMat.dispose();
  });
}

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
        loaded.push(fallenKing);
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
): Promise<LoadedEscapeHeroAsset> {
  const kingsBase = '/assets/gallery/kings';
  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(`${kingsBase}/${FALLEN_KING_SPEC.glb}`),
    loadPbrTexture(texLoader, `${kingsBase}/${FALLEN_KING_SPEC.albedo}`, THREE.SRGBColorSpace),
    loadPbrTexture(texLoader, `${kingsBase}/${FALLEN_KING_SPEC.normal}`, THREE.NoColorSpace),
    loadPbrTexture(texLoader, `${kingsBase}/${FALLEN_KING_SPEC.orm}`, THREE.NoColorSpace),
  ]);

  let sourceGeom: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!sourceGeom && obj instanceof THREE.Mesh && obj.geometry) {
      sourceGeom = obj.geometry;
    }
  });
  if (!sourceGeom) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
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

  // Strip buried underside triangles lying beneath the sand floor (invisible from above) to keep escape.s12 frame time within budget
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
      if (posAttr.getY(a) >= minVisibleY || posAttr.getY(b) >= minVisibleY || posAttr.getY(c) >= minVisibleY) {
        kept.push(a, b, c);
      }
    }
    geom.setIndex(kept);
  }

  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  if (geom.attributes.uv && !geom.attributes.uv1) {
    geom.setAttribute('uv1', geom.attributes.uv);
  }

  const material = new THREE.MeshStandardMaterial({
    name: 'escape_fallen_king2_pbr',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: orm,
    aoMapIntensity: 0.9,
    roughnessMap: orm,
    roughness: 0.92,
    metalnessMap: orm,
    metalness: 0.78,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  return {
    spec: FALLEN_KING_SPEC,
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

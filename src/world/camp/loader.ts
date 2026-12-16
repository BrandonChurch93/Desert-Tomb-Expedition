// Runtime loader for Blender-authored Dig Camp (Area 1), Tomb Front (Area 2),
// and Entry Ramp (Area 3) hero GLB meshes + baked 1024px Cycles PBR maps under public/assets/camp/.
// Clean fallback: when running outside a browser (e.g., Vitest) or if assets fail to fetch,
// callers keep their synchronous code-staged stand-in geometry untouched.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

export type CampAssetUnit = 'front' | 'ramp';

export const CAMP_ASSETS_BASE_URL = '/assets/camp';

export interface CampUnitAssetSpec {
  readonly unit: CampAssetUnit;
  readonly areaId: string;
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
  readonly metallicParts: readonly string[];
}

export const CAMP_UNIT_ASSET_SPECS: Record<CampAssetUnit, CampUnitAssetSpec> = {
  front: {
    unit: 'front',
    areaId: '2',
    glb: 'tomb_front_hero.glb',
    albedo: 'front_albedo.png',
    normal: 'front_normal.png',
    orm: 'front_orm.png',
    metallicParts: [],
  },
  ramp: {
    unit: 'ramp',
    areaId: '3',
    glb: 'entry_ramp_hero.glb',
    albedo: 'ramp_albedo.png',
    normal: 'ramp_normal.png',
    orm: 'ramp_orm.png',
    metallicParts: ['ramp_brazier_hero'],
  },
};

export interface LoadedCampHeroUnit {
  readonly unit: CampAssetUnit;
  readonly group: THREE.Group;
  readonly meshesByName: ReadonlyMap<string, THREE.Mesh>;
  readonly dispose: () => void;
}

export type CampLoaderTier = 'rough' | 'preview' | 'film';

function loadTexture(loader: THREE.TextureLoader, url: string, isColor: boolean, tier: CampLoaderTier = 'rough'): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = tier === 'film' ? 4 : 1;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load texture ${url}`)),
    );
  });
}

export const STRAIGHT_CANYON_CORRIDOR = {
  /** Strict interior clearance (< 1.25 m) so intact canyon wall faces on x = ±1.25 stay solid. */
  halfWidthX: 1.249,
  maxZ: 21.999,
} as const;

/**
 * Strips any triangle from `geometry` whose world-space surface touches or crosses the
 * Tomb Front straight canyon corridor (`|x| <= 1.25` for `z <= 22.0`), preserving all
 * cliff geometry outside that corridor unchanged. Returns the number of triangles removed.
 */
export function clearStraightCanyonCorridor(
  geometry: THREE.BufferGeometry,
  worldMatrix?: THREE.Matrix4,
  halfWidthX = STRAIGHT_CANYON_CORRIDOR.halfWidthX,
  maxZ = STRAIGHT_CANYON_CORRIDOR.maxZ,
): number {
  const pos = geometry.getAttribute('position');
  if (!pos || pos.count === 0) return 0;

  const corridorBox = new THREE.Box3(
    new THREE.Vector3(-halfWidthX, -1e6, -1e6),
    new THREE.Vector3(halfWidthX, 1e6, maxZ),
  );
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const tri = new THREE.Triangle(a, b, c);

  const index = geometry.getIndex();
  if (index) {
    const arr = index.array;
    const kept: number[] = [];
    let removed = 0;
    for (let i = 0; i + 2 < arr.length; i += 3) {
      const i0 = arr[i]!;
      const i1 = arr[i + 1]!;
      const i2 = arr[i + 2]!;
      a.fromBufferAttribute(pos, i0);
      b.fromBufferAttribute(pos, i1);
      c.fromBufferAttribute(pos, i2);
      if (worldMatrix) {
        a.applyMatrix4(worldMatrix);
        b.applyMatrix4(worldMatrix);
        c.applyMatrix4(worldMatrix);
      }
      if (corridorBox.intersectsTriangle(tri)) {
        removed++;
      } else {
        kept.push(i0, i1, i2);
      }
    }
    if (removed > 0) {
      const nextIndex =
        pos.count > 65535 ? new Uint32Array(kept) : new Uint16Array(kept);
      geometry.setIndex(new THREE.BufferAttribute(nextIndex, 1));
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }
    return removed;
  }

  // Non-indexed geometry: compact surviving triangle vertices across all attributes
  const keptTris: number[] = [];
  let removed = 0;
  for (let i = 0; i + 2 < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    if (worldMatrix) {
      a.applyMatrix4(worldMatrix);
      b.applyMatrix4(worldMatrix);
      c.applyMatrix4(worldMatrix);
    }
    if (corridorBox.intersectsTriangle(tri)) {
      removed++;
    } else {
      keptTris.push(i);
    }
  }
  if (removed > 0) {
    const newCount = keptTris.length * 3;
    for (const attrName of Object.keys(geometry.attributes)) {
      const attr = geometry.getAttribute(attrName) as THREE.BufferAttribute;
      const itemSize = attr.itemSize;
      const src = attr.array as Float32Array;
      const dst = new Float32Array(newCount * itemSize);
      let writeIdx = 0;
      for (const base of keptTris) {
        const start = base * itemSize;
        dst.set(src.subarray(start, start + 3 * itemSize), writeIdx);
        writeIdx += 3 * itemSize;
      }
      geometry.setAttribute(attrName, new THREE.BufferAttribute(dst, itemSize, attr.normalized));
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
  return removed;
}

function ensureUv2(geom: THREE.BufferGeometry): void {
  const uv = geom.getAttribute('uv');
  if (uv && !geom.getAttribute('uv1')) {
    geom.setAttribute('uv1', uv);
  }
}

/**
 * Loads one Blender-authored hero unit (`camp`, `front`, or `ramp`) with its baked
 * albedo, tangent-space normal, and packed ORM (R=AO, G=Roughness, B=Metalness) maps.
 * Matte stone/fabric/wood use strictly zero emissive (`emissive: 0x000000`, `emissiveIntensity: 0`).
 */
export async function loadCampAreaHero(
  unit: CampAssetUnit,
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampHeroUnit> {
  const spec = CAMP_UNIT_ASSET_SPECS[unit];
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${spec.glb}`),
    loadTexture(texLoader, `${baseUrl}/${spec.albedo}`, true, tier),
    loadTexture(texLoader, `${baseUrl}/${spec.normal}`, false, tier),
    loadTexture(texLoader, `${baseUrl}/${spec.orm}`, false, tier),
  ]);

  const matteMat = new THREE.MeshStandardMaterial({
    name: `${unit}_baked_matte`,
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: ormTex,
    aoMapIntensity: 0.72,
    roughnessMap: ormTex,
    roughness: 1.0,
    metalness: 0.04,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const metalMat =
    spec.metallicParts.length > 0
      ? new THREE.MeshStandardMaterial({
          name: `${unit}_baked_metal`,
          map: albedoTex,
          normalMap: normalTex,
          normalScale: new THREE.Vector2(0.85, 0.85),
          aoMap: ormTex,
          aoMapIntensity: 0.65,
          roughnessMap: ormTex,
          roughness: 0.52,
          metalness: 0.52,
          emissive: new THREE.Color(0x000000),
          emissiveIntensity: 0,
        })
      : null;

  const metallicSet = new Set(spec.metallicParts);
  const group = new THREE.Group();
  group.name = `${unit}_blender_hero`;
  group.userData = {
    unit: spec.unit,
    areaId: spec.areaId,
  };

  const meshesByName = new Map<string, THREE.Mesh>();
  const geometries: THREE.BufferGeometry[] = [];

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      const isMetal = metallicSet.has(obj.name);
      obj.material = isMetal && metalMat ? metalMat : matteMat;
      obj.castShadow = !obj.name.includes('sand_terrain') && !obj.name.includes('sand_drifts');
      obj.receiveShadow = true;
      const resolved = resolveObjectPartId(obj);
      const standin = isPartStandIn(resolved);
      obj.userData = {
        isStandIn: standin,
        standin,
        unit: spec.unit,
        areaId: spec.areaId,
        partId: resolved ?? obj.name,
      };
      meshesByName.set(obj.name, obj);
    }
  });

  group.add(gltf.scene);

  return {
    unit,
    group,
    meshesByName,
    dispose: () => {
      for (const g of geometries) g.dispose();
      matteMat.dispose();
      metalMat?.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}

export interface LoadedCampPropAsset {
  readonly group: THREE.Group;
  readonly dispose: () => void;
}

/**
 * Loads the Blender-authored map paperweight stones (`camp.stones-holding-the-map-down`)
 * and their baked 256px Cycles PBR maps from `public/assets/camp/`.
 */
export async function loadCampMapStones(
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampPropAsset> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/camp_map_stones.glb`),
    loadTexture(texLoader, `${baseUrl}/camp_map_stones_albedo.webp`, true, tier),
    loadTexture(texLoader, `${baseUrl}/camp_map_stones_normal.webp`, false, tier),
    loadTexture(texLoader, `${baseUrl}/camp_map_stones_orm.webp`, false, tier),
  ]);

  const stoneMat = new THREE.MeshStandardMaterial({
    name: 'camp_map_stones_pbr',
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(1.0, 1.0),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 0.72 } : {}),
    roughnessMap: ormTex,
    roughness: 1.0,
    metalness: 0.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const group = new THREE.Group();
  group.name = 'camp_map_stones_blender';
  group.userData = {
    unit: 'camp',
    areaId: '1',
    partId: 'camp.stones-holding-the-map-down',
    blenderAsset: true,
  };

  const geometries: THREE.BufferGeometry[] = [];
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      obj.name = 'camp_map_stones_hero';
      obj.material = stoneMat;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData = {
        isStandIn: false,
        standin: false,
        blenderAsset: true,
        unit: 'camp',
        areaId: '1',
        partId: 'camp.stones-holding-the-map-down',
      };
    }
  });

  group.add(gltf.scene);

  return {
    group,
    dispose: () => {
      for (const g of geometries) g.dispose();
      stoneMat.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}

export interface LoadedCampSandDunes {
  readonly group: THREE.Group;
  readonly mesh: THREE.Mesh | null;
  readonly dispose: () => void;
}

/**
 * Loads the Blender-authored Dig Camp dunes and sand ground (`camp.dunes-and-sand-ground`)
 * and its seamless 384px Cycles-baked PBR maps from `public/assets/camp/`.
 */
export async function loadCampSandDunes(
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampSandDunes> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/camp_sand_dunes.glb`),
    loadTexture(texLoader, `${baseUrl}/camp_sand_dunes_albedo.webp`, true, tier),
    loadTexture(texLoader, `${baseUrl}/camp_sand_dunes_normal.webp`, false, tier),
    loadTexture(texLoader, `${baseUrl}/camp_sand_dunes_orm.webp`, false, tier),
  ]);

  for (const tex of [albedoTex, normalTex, ormTex]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
  }

  const sandMat = new THREE.MeshStandardMaterial({
    name: 'camp_sand_dunes_pbr',
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(1.15, 1.15),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 0.65, roughnessMap: ormTex, roughness: 1.0 } : { roughness: 0.92 }),
    metalness: 0.0,
    vertexColors: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const group = new THREE.Group();
  group.name = 'camp_sand_dunes_blender';
  group.userData = {
    unit: 'camp',
    areaId: '1',
    partId: 'camp.dunes-and-sand-ground',
    blenderAsset: true,
  };

  let duneMesh: THREE.Mesh | null = null;
  const geometries: THREE.BufferGeometry[] = [];
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      obj.name = 'camp_sand_dunes_hero';
      obj.material = sandMat;
      obj.castShadow = false;
      obj.receiveShadow = true;
      obj.userData = {
        isStandIn: false,
        standin: false,
        blenderAsset: true,
        unit: 'camp',
        areaId: '1',
        partId: 'camp.dunes-and-sand-ground',
      };
      duneMesh = obj;
    }
  });

  group.add(gltf.scene);

  return {
    group,
    mesh: duneMesh,
    dispose: () => {
      for (const g of geometries) g.dispose();
      sandMat.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}

export interface LoadedCampAsset {
  readonly group: THREE.Group;
  readonly meshes: readonly THREE.Mesh[];
  readonly dispose: () => void;
}

/**
 * Heals the exposed `+X`-facing left canyon-mouth cheek bevel on
 * `camp_red_rock_cliffs_mesh` (Ruling 538ai defect 3 — "the canyon-mouth left gap").
 *
 * `slot_canyon.glb`'s left wall terminates at `z = 28.27`, leaving a ~0.62 m
 * `+X`-facing bevel (`z = 28.27..28.89`, `x ~ 1.5..3.2`) on `camp_red_rock_cliffs`
 * whose hard-creased `+X` normal, high open-sky vertex AO, and stretched UVs
 * catch direct sunset light and read as a bright vertical orange-tan gap between
 * the dark red-rock cliff face and the shadowed slot canyon wall.
 *
 * Smooths the cheek normals out of the hard `+X` crease and applies canyon-mouth
 * crevice AO to vertex colors while preserving original GLB UVs.
 */
export function healCampCanyonMouthLeftCheek(mesh: THREE.Mesh): number {
  const geom = mesh.geometry;
  const posAttr = geom.getAttribute('position');
  const normAttr = geom.getAttribute('normal');
  if (!posAttr || !normAttr) return 0;

  mesh.updateMatrixWorld(true);
  const worldMat = mesh.matrixWorld;
  const normalMat = new THREE.Matrix3().getNormalMatrix(worldMat);
  const invNormalMat = normalMat.clone().invert();

  const count = posAttr.count;
  const matched: number[] = [];
  const v = new THREE.Vector3();
  const wn = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    v.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)).applyMatrix4(worldMat);
    if (v.x < 0.4 || v.x > 3.6 || v.z < 24.8 || v.z > 29.6 || v.y < -2.5 || v.y > 7.6) {
      continue;
    }
    wn.set(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i))
      .applyMatrix3(normalMat)
      .normalize();
    if (wn.x > 0.48 && wn.z < 0.40) {
      matched.push(i);
    }
  }

  if (matched.length === 0) return 0;

  // Clone into writable Float32 BufferAttributes so quantized/interleaved GLB buffers are never mutated in place.
  const normArr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    normArr[i * 3] = normAttr.getX(i);
    normArr[i * 3 + 1] = normAttr.getY(i);
    normArr[i * 3 + 2] = normAttr.getZ(i);
  }
  const newNorm = new THREE.BufferAttribute(normArr, 3);

  const colAttr = geom.getAttribute('color');
  const colArr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colArr[i * 3] = colAttr ? colAttr.getX(i) : 0.78;
    colArr[i * 3 + 1] = colAttr ? colAttr.getY(i) : 0.73;
    colArr[i * 3 + 2] = colAttr ? colAttr.getZ(i) : 0.69;
  }
  const newCol = new THREE.BufferAttribute(colArr, 3);

  const targetNormal = new THREE.Vector3();
  for (const i of matched) {
    wn.set(normArr[i * 3], normArr[i * 3 + 1], normArr[i * 3 + 2])
      .applyMatrix3(normalMat)
      .normalize();

    // Rotate out of the harsh +X sun-catch crease toward the shadowed canyon-mouth wall normal.
    targetNormal.set(0.16, wn.y * 0.35, 0.96).normalize();
    wn.lerp(targetNormal, 0.86).normalize();
    wn.applyMatrix3(invNormalMat).normalize();
    normArr[i * 3] = wn.x;
    normArr[i * 3 + 1] = wn.y;
    normArr[i * 3 + 2] = wn.z;

    // Deepen vertex color with warm canyon-mouth crevice occlusion matching adjacent cliff & slot canyon.
    colArr[i * 3] *= 0.62;
    colArr[i * 3 + 1] *= 0.58;
    colArr[i * 3 + 2] *= 0.55;
  }

  geom.setAttribute('normal', newNorm);
  geom.setAttribute('color', newCol);

  return matched.length;
}

/**
 * Loads the offline-authored red sandstone cliffs (`camp.red-rock-cliffs`, Trial 235b)
 * with smooth horizontal sedimentary strata Albedo, Normal, and ORM maps.
 */
export async function loadCampRedRockCliffs(
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampAsset> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/camp_red_rock_cliffs.glb`),
    loadTexture(texLoader, `${baseUrl}/camp_red_rock_cliffs_albedo.webp`, true, tier),
    loadTexture(texLoader, `${baseUrl}/camp_red_rock_cliffs_normal.webp`, false, tier),
    loadTexture(texLoader, `${baseUrl}/camp_red_rock_cliffs_orm.webp`, false, tier),
  ]);

  for (const tex of [albedoTex, normalTex, ormTex]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.flipY = false;
    tex.needsUpdate = true;
  }

  const mat = new THREE.MeshStandardMaterial({
    name: 'camp_red_rock_cliffs_baked',
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 0.65 } : {}),
    roughnessMap: ormTex,
    roughness: 0.96,
    metalness: 0.02,
    vertexColors: true,
  });

  const group = new THREE.Group();
  group.name = 'camp_red_rock_cliffs_asset';
  const geometries: THREE.BufferGeometry[] = [];
  const meshes: THREE.Mesh[] = [];
  const partId = 'camp.red-rock-cliffs';
  const standin = isPartStandIn(partId);

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      healCampCanyonMouthLeftCheek(obj);
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      obj.material = mat;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData = {
        isStandIn: standin,
        standin,
        unit: 'camp',
        areaId: '1',
        partId,
      };
      meshes.push(obj);
    }
  });

  group.add(gltf.scene);

  return {
    group,
    meshes,
    dispose: () => {
      for (const g of geometries) g.dispose();
      mat.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}


/**
 * Loads the Blender-authored rayed sun medallions & brass crate fittings
 * (`camp.the-rayed-sun-shape-on-smaller-things`) with Cycles-baked bronze/gold PBR maps.
 */
export async function loadCampSunShape(
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampAsset> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/camp_sun_shape.glb`),
    loadTexture(texLoader, `${baseUrl}/camp_sun_shape_albedo.webp`, true, tier),
    loadTexture(texLoader, `${baseUrl}/camp_sun_shape_normal.webp`, false, tier),
    loadTexture(texLoader, `${baseUrl}/camp_sun_shape_orm.webp`, false, tier),
  ]);

  const mat = new THREE.MeshStandardMaterial({
    name: 'camp_sun_shape_baked',
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.85, 0.85),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 0.72 } : {}),
    roughnessMap: ormTex,
    roughness: 0.72,
    metalness: 0.52,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const group = new THREE.Group();
  group.name = 'camp_sun_shape_asset';
  const geometries: THREE.BufferGeometry[] = [];
  const meshes: THREE.Mesh[] = [];
  const partId = 'camp.the-rayed-sun-shape-on-smaller-things';
  const standin = isPartStandIn(partId);

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      obj.material = mat;
      obj.castShadow = false;
      obj.receiveShadow = true;
      obj.userData = {
        isStandIn: standin,
        standin,
        unit: 'camp',
        areaId: '1',
        partId,
      };
      meshes.push(obj);
    }
  });

  group.add(gltf.scene);

  return {
    group,
    meshes,
    dispose: () => {
      for (const g of geometries) g.dispose();
      mat.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}


/**
 * Loads the Blender-authored rolled parchment maps (`camp.rolled-maps`)
 * with Cycles-baked aged parchment & leather PBR maps.
 */
export async function loadCampRolledMaps(
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampAsset> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/camp_rolled_maps.glb`),
    loadTexture(texLoader, `${baseUrl}/camp_rolled_maps_albedo.webp`, true, tier),
    loadTexture(texLoader, `${baseUrl}/camp_rolled_maps_normal.webp`, false, tier),
    loadTexture(texLoader, `${baseUrl}/camp_rolled_maps_orm.webp`, false, tier),
  ]);

  const mat = new THREE.MeshStandardMaterial({
    name: 'camp_rolled_maps_baked',
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.7, 0.7),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 0.7 } : {}),
    roughnessMap: ormTex,
    roughness: 0.92,
    metalness: 0.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const group = new THREE.Group();
  group.name = 'camp_rolled_maps_asset';
  const geometries: THREE.BufferGeometry[] = [];
  const meshes: THREE.Mesh[] = [];
  const partId = 'camp.rolled-maps';
  const standin = isPartStandIn(partId);

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      obj.material = mat;
      obj.castShadow = false;
      obj.receiveShadow = true;
      obj.userData = {
        isStandIn: standin,
        standin,
        unit: 'camp',
        areaId: '1',
        partId,
      };
      meshes.push(obj);
    }
  });

  group.add(gltf.scene);

  return {
    group,
    meshes,
    dispose: () => {
      for (const g of geometries) g.dispose();
      mat.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}


/**
 * Loads the Blender-authored galvanized expedition metal cans (`camp.metal-cans`)
 * with Cycles-baked weathered zinc & Sahara dust PBR maps.
 */
export async function loadCampMetalCans(
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampAsset> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/camp_metal_cans.glb`),
    loadTexture(texLoader, `${baseUrl}/camp_metal_cans_albedo.webp`, true, tier),
    loadTexture(texLoader, `${baseUrl}/camp_metal_cans_normal.webp`, false, tier),
    loadTexture(texLoader, `${baseUrl}/camp_metal_cans_orm.webp`, false, tier),
  ]);

  const mat = new THREE.MeshStandardMaterial({
    name: 'camp_metal_cans_baked',
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.75, 0.75),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 0.7 } : {}),
    roughnessMap: ormTex,
    roughness: 0.85,
    metalness: 0.42,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const group = new THREE.Group();
  group.name = 'camp_metal_cans_asset';
  const geometries: THREE.BufferGeometry[] = [];
  const meshes: THREE.Mesh[] = [];
  const partId = 'camp.metal-cans';
  const standin = isPartStandIn(partId);

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      obj.material = mat;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData = {
        isStandIn: standin,
        standin,
        unit: 'camp',
        areaId: '1',
        partId,
      };
      meshes.push(obj);
    }
  });

  group.add(gltf.scene);

  return {
    group,
    meshes,
    dispose: () => {
      for (const g of geometries) g.dispose();
      mat.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}


/**
 * Loads the Blender-authored banded oak barrel in the tent mouth
 * (`camp.small-barrel-or-box-in-the-tent-mouth`) with Cycles-baked oak & iron PBR maps.
 */
export async function loadCampTentBarrel(
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampAsset> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/camp_tent_barrel.glb`),
    loadTexture(texLoader, `${baseUrl}/camp_tent_barrel_albedo.webp`, true, tier),
    loadTexture(texLoader, `${baseUrl}/camp_tent_barrel_normal.webp`, false, tier),
    loadTexture(texLoader, `${baseUrl}/camp_tent_barrel_orm.webp`, false, tier),
  ]);

  const mat = new THREE.MeshStandardMaterial({
    name: 'camp_tent_barrel_baked',
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.8, 0.8),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 0.72 } : {}),
    roughnessMap: ormTex,
    roughness: 0.92,
    metalnessMap: ormTex,
    metalness: 0.5,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const group = new THREE.Group();
  group.name = 'camp_tent_barrel_asset';
  const geometries: THREE.BufferGeometry[] = [];
  const meshes: THREE.Mesh[] = [];
  const partId = 'camp.small-barrel-or-box-in-the-tent-mouth';
  const standin = isPartStandIn(partId);

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      obj.material = mat;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData = {
        isStandIn: standin,
        standin,
        unit: 'camp',
        areaId: '1',
        partId,
      };
      meshes.push(obj);
    }
  });

  group.add(gltf.scene);

  return {
    group,
    meshes,
    dispose: () => {
      for (const g of geometries) g.dispose();
      mat.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}

interface CampBakedAssetOptions {
  readonly prefix: string;
  readonly groupName: string;
  readonly partId: string;
  readonly normalScale?: number;
  readonly aoIntensity?: number;
  readonly roughness?: number;
  readonly metalness?: number;
  readonly useMetalnessMap?: boolean;
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
  readonly doubleSided?: boolean;
}

async function loadCampBakedAsset(
  opts: CampBakedAssetOptions,
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampAsset> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${opts.prefix}.glb`),
    loadTexture(texLoader, `${baseUrl}/${opts.prefix}_albedo.webp`, true, tier),
    loadTexture(texLoader, `${baseUrl}/${opts.prefix}_normal.webp`, false, tier),
    loadTexture(texLoader, `${baseUrl}/${opts.prefix}_orm.webp`, false, tier),
  ]);

  const ns = opts.normalScale ?? 0.85;
  const mat = new THREE.MeshStandardMaterial({
    name: `${opts.prefix}_baked`,
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(ns, ns),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: opts.aoIntensity ?? 0.72 } : {}),
    roughnessMap: ormTex,
    roughness: opts.roughness ?? 0.92,
    metalnessMap: opts.useMetalnessMap ? ormTex : null,
    metalness: opts.metalness ?? 0.04,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  });

  const group = new THREE.Group();
  group.name = opts.groupName;
  const geometries: THREE.BufferGeometry[] = [];
  const meshes: THREE.Mesh[] = [];
  const standin = isPartStandIn(opts.partId);

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      ensureUv2(obj.geometry);
      geometries.push(obj.geometry);
      obj.material = mat;
      obj.castShadow = opts.castShadow ?? true;
      obj.receiveShadow = opts.receiveShadow ?? true;
      obj.userData = {
        isStandIn: standin,
        standin,
        unit: 'camp',
        areaId: '1',
        partId: opts.partId,
      };
      meshes.push(obj);
    }
  });

  group.add(gltf.scene);

  return {
    group,
    meshes,
    dispose: () => {
      for (const g of geometries) g.dispose();
      mat.dispose();
      albedoTex.dispose();
      normalTex.dispose();
      ormTex.dispose();
    },
  };
}

export function loadCampCanvasTent(baseUrl = CAMP_ASSETS_BASE_URL, tier: CampLoaderTier = 'rough'): Promise<LoadedCampAsset> {
  return loadCampBakedAsset(
    {
      prefix: 'camp_canvas_tent',
      groupName: 'camp_canvas_tent_asset',
      partId: 'camp.canvas-ridge-tent',
      normalScale: 0.75,
      aoIntensity: 0.65,
      roughness: 0.94,
      metalness: 0.02,
      castShadow: true,
      receiveShadow: true,
      doubleSided: true,
    },
    baseUrl,
    tier,
  );
}

export function loadCampClosedCrates(baseUrl = CAMP_ASSETS_BASE_URL, tier: CampLoaderTier = 'rough'): Promise<LoadedCampAsset> {
  return loadCampBakedAsset(
    {
      prefix: 'camp_closed_crates',
      groupName: 'camp_closed_crates_asset',
      partId: 'camp.closed-camp-crates',
      normalScale: 0.85,
      aoIntensity: 0.72,
      roughness: 0.92,
      metalness: 0.04,
      castShadow: true,
      receiveShadow: true,
    },
    baseUrl,
    tier,
  );
}

export function loadCampMapTable(baseUrl = CAMP_ASSETS_BASE_URL, tier: CampLoaderTier = 'rough'): Promise<LoadedCampAsset> {
  return loadCampBakedAsset(
    {
      prefix: 'camp_map_table',
      groupName: 'camp_map_table_asset',
      partId: 'camp.folding-trestle-map-table',
      normalScale: 0.78,
      aoIntensity: 0.7,
      roughness: 0.86,
      metalness: 0.04,
      castShadow: true,
      receiveShadow: true,
    },
    baseUrl,
    tier,
  );
}

export function loadCampOpenCrate(baseUrl = CAMP_ASSETS_BASE_URL, tier: CampLoaderTier = 'rough'): Promise<LoadedCampAsset> {
  return loadCampBakedAsset(
    {
      prefix: 'camp_open_crate',
      groupName: 'camp_open_crate_asset',
      partId: 'camp.open-crate-lined-with-straw',
      normalScale: 0.88,
      aoIntensity: 0.76,
      roughness: 0.94,
      metalness: 0.45,
      useMetalnessMap: true,
      castShadow: true,
      receiveShadow: true,
    },
    baseUrl,
    tier,
  );
}

export function loadCampFlatMap(baseUrl = CAMP_ASSETS_BASE_URL, tier: CampLoaderTier = 'rough'): Promise<LoadedCampAsset> {
  return loadCampBakedAsset(
    {
      prefix: 'camp_flat_map',
      groupName: 'camp_flat_map_asset',
      partId: 'camp.map-laid-flat-on-the-table',
      normalScale: 0.55,
      aoIntensity: 0.5,
      roughness: 0.92,
      metalness: 0.0,
      castShadow: false,
      receiveShadow: true,
      doubleSided: true,
    },
    baseUrl,
    tier,
  );
}

export function loadCampOilLamp(baseUrl = CAMP_ASSETS_BASE_URL, tier: CampLoaderTier = 'rough'): Promise<LoadedCampAsset> {
  return loadCampBakedAsset(
    {
      prefix: 'camp_oil_lamp',
      groupName: 'camp_oil_lamp_asset',
      partId: 'camp.oil-lamp-on-the-table',
      normalScale: 0.7,
      aoIntensity: 0.6,
      roughness: 0.75,
      metalness: 0.88,
      useMetalnessMap: true,
      castShadow: true,
      receiveShadow: true,
    },
    baseUrl,
    tier,
  );
}

export function loadCampShovel(baseUrl = CAMP_ASSETS_BASE_URL, tier: CampLoaderTier = 'rough'): Promise<LoadedCampAsset> {
  return loadCampBakedAsset(
    {
      prefix: 'camp_shovel',
      groupName: 'camp_shovel_asset',
      partId: 'camp.shovel',
      normalScale: 0.78,
      aoIntensity: 0.68,
      roughness: 0.85,
      metalness: 0.84,
      useMetalnessMap: true,
      castShadow: true,
      receiveShadow: true,
      doubleSided: true,
    },
    baseUrl,
    tier,
  );
}

export function loadCampDesertPebbles(baseUrl = CAMP_ASSETS_BASE_URL, tier: CampLoaderTier = 'rough'): Promise<LoadedCampAsset> {
  return loadCampBakedAsset(
    {
      prefix: 'camp_desert_pebbles',
      groupName: 'camp_desert_pebbles_asset',
      partId: 'camp.dunes-and-sand-ground',
      normalScale: 0.85,
      aoIntensity: 0.72,
      roughness: 0.94,
      metalness: 0.0,
      castShadow: false,
      receiveShadow: true,
    },
    baseUrl,
    tier,
  );
}

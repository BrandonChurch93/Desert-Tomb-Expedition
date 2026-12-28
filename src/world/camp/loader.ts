// Runtime loader for Blender-authored Dig Camp (Area 1), Tomb Front (Area 2),
// and Entry Ramp (Area 3) hero GLB meshes + baked 1024px Cycles PBR maps under public/assets/camp/.
// Clean fallback: when running outside a browser (e.g., Vitest) or if assets fail to fetch,
// callers keep their synchronous code-staged stand-in geometry untouched.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import { CAMP_LIGHT_SPEC, CAMP_OIL_LAMP } from './spec';
import { buildCampGravelScatterMesh, buildCampWindSandDriftsGeometry } from './campGroundPolish';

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

let unitWhiteMap: THREE.DataTexture | null = null;

/**
 * Shared 1x1 white texture (`r = g = b = 1.0`) so Dig Camp PBR materials share compiled WebGL
 * shader programs with exact `roughness * 1.0` / `metalness * 1.0` math and zero pixel delta:
 * - `camp_sand_dunes_pbr` (non-film) binds `roughnessMap` to share `camp_red_rock_cliffs_baked`'s program.
 * - `doubleSided` non-metallic props (`camp_canvas_tent`, `camp_flat_map`) bind `metalnessMap`
 *   to share `camp_shovel_baked`'s `DOUBLE_SIDED + USE_METALNESSMAP` program (Ruling 538av).
 */
function getUnitWhiteMap(): THREE.DataTexture {
  if (!unitWhiteMap) {
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    tex.colorSpace = THREE.NoColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    unitWhiteMap = tex;
  }
  return unitWhiteMap;
}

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
    normalScale: new THREE.Vector2(1.85, 1.85),
    aoMap: ormTex,
    aoMapIntensity: 1.2,
    roughnessMap: ormTex,
    roughness: 0.88,
    metalness: 0.04,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const metalMat =
    spec.metallicParts.length > 0
      ? new THREE.MeshStandardMaterial({
          name: `${unit}_baked_metal`,
          color: new THREE.Color(0xffe8c8),
          map: albedoTex,
          normalMap: normalTex,
          normalScale: new THREE.Vector2(1.85, 1.85),
          aoMap: ormTex,
          aoMapIntensity: 1.0,
          roughnessMap: ormTex,
          roughness: 0.38,
          metalness: 0.42,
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
 * Builds a seamless welded perimeter sand skirt around `camp_sand_dunes_hero` that bridges
 * the 16–29 m radial void between the camp sand patch (`r ~ 28..48 m`) and the inner rim of
 * `exterior_desert_horizon` (`r ~ 64..72 m`, `y = -1.60 m` around `(14, 50)`).
 *
 * Strictly excludes the Tomb Front slot-canyon corridor and underground tomb footprint
 * (`x in [-13.5, 13.5], z < 30.5`) so zero skirt triangles ever cross into Areas 2..8.
 */
export function buildCampSandDunesHorizonSkirt(duneMesh: THREE.Mesh): THREE.BufferGeometry | null {
  const geom = duneMesh.geometry;
  const posAttr = geom.getAttribute('position');
  const index = geom.getIndex();
  if (!posAttr || !index || posAttr.count === 0 || index.count < 3) return null;

  duneMesh.updateMatrixWorld(true);
  const worldMat = duneMesh.matrixWorld;
  const uvAttr = geom.getAttribute('uv');
  const colAttr = geom.getAttribute('color');

  // Find boundary half-edges (edges belonging to exactly 1 triangle)
  const edgeMap = new Map<string, { a: number; b: number; count: number }>();
  for (let i = 0; i + 2 < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    for (let k = 0; k < 3; k++) {
      const a = tri[k];
      const b = tri[(k + 1) % 3];
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      const prev = edgeMap.get(key);
      if (!prev) edgeMap.set(key, { a, b, count: 1 });
      else prev.count += 1;
    }
  }

  const boundaryEdges: Array<{ a: number; b: number }> = [];
  for (const e of edgeMap.values()) {
    if (e.count === 1) boundaryEdges.push({ a: e.a, b: e.b });
  }
  if (boundaryEdges.length === 0) return null;

  // Horizon inner-hole center (matches desert_horizon.glb) & outer overlap radius
  const CX = 14.0;
  const CZ = 50.0;
  const R_OUTER = 92.0;
  const RINGS = [0.0, 0.35, 0.72, 1.0];
  // Camp sand UV density (~0.125 UV/m aligned to 35-deg camp rotation)
  const UV_SCALE = 0.125;
  const COS35 = Math.cos((35 * Math.PI) / 180);
  const SIN35 = Math.sin((35 * Math.PI) / 180);

  const inTombCorridor = (x: number, z: number): boolean =>
    x >= -13.5 && x <= 13.5 && z <= 30.5;

  const tmp = new THREE.Vector3();
  const sampleVertex = (vIdx: number) => {
    tmp.set(posAttr.getX(vIdx), posAttr.getY(vIdx), posAttr.getZ(vIdx)).applyMatrix4(worldMat);
    const x = tmp.x;
    const y = tmp.y;
    const z = tmp.z;
    const u = uvAttr ? uvAttr.getX(vIdx) : 0;
    const v = uvAttr ? uvAttr.getY(vIdx) : 0;
    const cr = colAttr ? colAttr.getX(vIdx) : 0.94;
    const cg = colAttr ? colAttr.getY(vIdx) : 0.92;
    const cb = colAttr ? colAttr.getZ(vIdx) : 0.88;
    const rx = x - CX;
    const rz = z - CZ;
    const r0 = Math.max(1e-3, Math.hypot(rx, rz));
    const ux = rx / r0;
    const uz = rz / r0;
    return { x, y, z, u, v, cr, cg, cb, r0, ux, uz };
  };

  const evalRing = (
    base: ReturnType<typeof sampleVertex>,
    ringIdx: number,
  ): [number, number, number, number, number, number, number, number] => {
    const t = RINGS[ringIdx];
    const rTarget = Math.max(base.r0, R_OUTER);
    const r = base.r0 + (rTarget - base.r0) * t;
    const wx = CX + base.ux * r;
    const wz = CZ + base.uz * r;
    let wy = base.y;
    if (ringIdx === 1) {
      wy = base.y * 0.55 + -1.28 * 0.45;
    } else if (ringIdx === 2) {
      wy = -1.62;
    } else if (ringIdx === 3) {
      wy = -2.05;
    }
    const dx = wx - base.x;
    const dz = wz - base.z;
    const du = (dx * COS35 - dz * SIN35) * UV_SCALE;
    const dv = (dx * SIN35 + dz * COS35) * UV_SCALE;
    const blend = Math.min(1, t * 1.4);
    const cr = base.cr + (0.94 - base.cr) * blend;
    const cg = base.cg + (0.92 - base.cg) * blend;
    const cb = base.cb + (0.88 - base.cb) * blend;
    return [wx, wy, wz, base.u + du, base.v + dv, cr, cg, cb];
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  let vCursor = 0;

  const pushTriUpward = (
    p0: [number, number, number, number, number, number, number, number],
    p1: [number, number, number, number, number, number, number, number],
    p2: [number, number, number, number, number, number, number, number],
  ) => {
    // Check cross product Y to guarantee upward (+Y) FrontSide winding
    const ax = p1[0] - p0[0];
    const ay = p1[1] - p0[1];
    const az = p1[2] - p0[2];
    const bx = p2[0] - p0[0];
    const by = p2[1] - p0[1];
    const bz = p2[2] - p0[2];
    const ny = az * bx - ax * bz;
    const verts = ny >= 0 ? [p0, p1, p2] : [p0, p2, p1];
    // Suppress unused warning on ay/by
    void ay;
    void by;
    for (const v of verts) {
      positions.push(v[0], v[1], v[2]);
      uvs.push(v[3], v[4]);
      colors.push(v[5], v[6], v[7]);
    }
    indices.push(vCursor, vCursor + 1, vCursor + 2);
    vCursor += 3;
  };

  for (const edge of boundaryEdges) {
    const a = sampleVertex(edge.a);
    const b = sampleVertex(edge.b);
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.z + b.z) * 0.5;
    // Skip canyon-mouth / Tomb Front boundary edges
    if (midX > -13.5 && midX < 16.0 && midZ < 32.5) continue;

    for (let k = 0; k < RINGS.length - 1; k++) {
      const a0 = evalRing(a, k);
      const b0 = evalRing(b, k);
      const a1 = evalRing(a, k + 1);
      const b1 = evalRing(b, k + 1);
      if (
        inTombCorridor(a0[0], a0[2]) ||
        inTombCorridor(b0[0], b0[2]) ||
        inTombCorridor(a1[0], a1[2]) ||
        inTombCorridor(b1[0], b1[2])
      ) {
        continue;
      }
      pushTriUpward(a0, a1, b1);
      pushTriUpward(a0, b1, b0);
    }
  }

  if (indices.length === 0) return null;

  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  skirt.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  skirt.setAttribute('uv2', new THREE.Float32BufferAttribute(uvs, 2));
  skirt.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  skirt.setIndex(indices);
  skirt.computeVertexNormals();
  skirt.computeBoundingBox();
  skirt.computeBoundingSphere();
  return skirt;
}

/**
 * Heals the sharp diagonal sand crease along the canyon-mouth approach on
 * `camp_sand_dunes_hero` (Ruling 538hr Defect 8 / `d08`).
 *
 * `camp_sand_dunes.glb` is a 35x31 regular grid rotated 35 deg around
 * `(20.362, 51.08)` (`1.88 m x 1.83 m` spacing) whose flat canyon-approach
 * corridor (`across in [-3.8..+3.8]`, `y = -1.20 m`) meets the rising dune
 * flanks in a single coarse step (`19.1 deg - 20.4 deg` dihedral fold).
 *
 * Subdivides the grid 2x (`69x61`) in local mesh space and applies an
 * outward-feathered C2 Gaussian fillet strictly in the canyon approach
 * (`along in [-27.5..-3.7]`, `|across| in [2.6..14.0]`), keeping the walking
 * corridor (`|across| <= 2.6`) flat at `y = -1.20 m`, capping upward shift
 * inside `|across| <= 4.8` so approach pebbles stay unburied, and leaving the
 * entire Dig Camp apron (`along >= -3.7`) and outer perimeter untouched.
 */
export function healCampCanyonApproachSandCrease(duneMesh: THREE.Mesh): boolean {
  const geom = duneMesh.geometry;
  const posAttr = geom.getAttribute('position');
  const uvAttr = geom.getAttribute('uv');
  const normAttr = geom.getAttribute('normal');
  const colAttr = geom.getAttribute('color');
  const COLS = 35;
  const ROWS = 31;
  if (!posAttr || !uvAttr || posAttr.count !== COLS * ROWS) return false;

  duneMesh.updateMatrixWorld(true);
  const invWorld = new THREE.Matrix4().copy(duneMesh.matrixWorld).invert();
  const normMat = new THREE.Matrix3().getNormalMatrix(duneMesh.matrixWorld);
  const invNormMat = new THREE.Matrix3().copy(normMat).invert();

  const rad = (35 * Math.PI) / 180;
  const sinA = Math.sin(rad);
  const cosA = Math.cos(rad);
  const cx = 20.362;
  const cz = 51.08;

  // Map every vertex into its exact (row, col) cell of the 35x31 rotated grid.
  const grid: Int32Array[] = Array.from({ length: ROWS }, () => new Int32Array(COLS).fill(-1));
  const worldPos: THREE.Vector3[] = new Array(posAttr.count);
  const worldNorm: THREE.Vector3[] = new Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    const wp = new THREE.Vector3().fromBufferAttribute(posAttr, i).applyMatrix4(duneMesh.matrixWorld);
    worldPos[i] = wp;
    const wn = normAttr
      ? new THREE.Vector3().fromBufferAttribute(normAttr, i).applyMatrix3(normMat).normalize()
      : new THREE.Vector3(0, 1, 0);
    worldNorm[i] = wn;

    const dx = wp.x - cx;
    const dz = wp.z - cz;
    const across = dx * cosA - dz * sinA;
    const along = dx * sinA + dz * cosA;
    const col = Math.round((across + 32.0) / (64.0 / (COLS - 1)));
    const row = Math.round((along + 27.5) / (55.0 / (ROWS - 1)));
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS || grid[row][col] !== -1) {
      return false;
    }
    grid[row][col] = i;
  }

  const SCOLS = COLS * 2 - 1; // 69
  const SROWS = ROWS * 2 - 1; // 61
  const vCount = SROWS * SCOLS;
  const sx = new Float64Array(vCount);
  const sy = new Float64Array(vCount);
  const syOrig = new Float64Array(vCount);
  const sz = new Float64Array(vCount);
  const su = new Float32Array(vCount);
  const sv = new Float32Array(vCount);
  const scr = colAttr ? new Float32Array(vCount) : null;
  const scg = colAttr ? new Float32Array(vCount) : null;
  const scb = colAttr ? new Float32Array(vCount) : null;
  const snx = new Float32Array(vCount);
  const sny = new Float32Array(vCount);
  const snz = new Float32Array(vCount);

  for (let sr = 0; sr < SROWS; sr++) {
    const r0 = Math.floor(sr / 2);
    const r1 = Math.min(ROWS - 1, r0 + (sr & 1));
    for (let sc = 0; sc < SCOLS; sc++) {
      const c0 = Math.floor(sc / 2);
      const c1 = Math.min(COLS - 1, c0 + (sc & 1));
      const i00 = grid[r0][c0];
      const i10 = grid[r0][c1];
      const i01 = grid[r1][c0];
      const i11 = grid[r1][c1];
      const p00 = worldPos[i00];
      const p10 = worldPos[i10];
      const p01 = worldPos[i01];
      const p11 = worldPos[i11];
      const k = sr * SCOLS + sc;
      sx[k] = 0.25 * (p00.x + p10.x + p01.x + p11.x);
      const yVal = 0.25 * (p00.y + p10.y + p01.y + p11.y);
      sy[k] = yVal;
      syOrig[k] = yVal;
      sz[k] = 0.25 * (p00.z + p10.z + p01.z + p11.z);
      su[k] = 0.25 * (uvAttr.getX(i00) + uvAttr.getX(i10) + uvAttr.getX(i01) + uvAttr.getX(i11));
      sv[k] = 0.25 * (uvAttr.getY(i00) + uvAttr.getY(i10) + uvAttr.getY(i01) + uvAttr.getY(i11));
      if (colAttr && scr && scg && scb) {
        scr[k] = 0.25 * (colAttr.getX(i00) + colAttr.getX(i10) + colAttr.getX(i01) + colAttr.getX(i11));
        scg[k] = 0.25 * (colAttr.getY(i00) + colAttr.getY(i10) + colAttr.getY(i01) + colAttr.getY(i11));
        scb[k] = 0.25 * (colAttr.getZ(i00) + colAttr.getZ(i10) + colAttr.getZ(i01) + colAttr.getZ(i11));
      }
      const n00 = worldNorm[i00];
      const n10 = worldNorm[i10];
      const n01 = worldNorm[i01];
      const n11 = worldNorm[i11];
      const nx = n00.x + n10.x + n01.x + n11.x;
      const ny = n00.y + n10.y + n01.y + n11.y;
      const nz = n00.z + n10.z + n01.z + n11.z;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      snx[k] = nx / nLen;
      sny[k] = ny / nLen;
      snz[k] = nz / nLen;
    }
  }

  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  // Precompute fillet mask strictly inside the canyon approach corridor flanks.
  const mask = new Float32Array(vCount);
  for (let sr = 1; sr < SROWS - 1; sr++) {
    const along = -27.5 + (sr / (SROWS - 1)) * 55.0;
    if (along >= -3.7) continue;
    const wAlong = smoothstep(-27.5, -24.5, along) * (1 - smoothstep(-6.5, -3.7, along));
    if (wAlong <= 0) continue;
    for (let sc = 1; sc < SCOLS - 1; sc++) {
      const across = -32.0 + (sc / (SCOLS - 1)) * 64.0;
      const absA = Math.abs(across);
      if (absA <= 2.4 || absA >= 14.0) continue;
      const wAcross = smoothstep(2.4, 4.2, absA) * (1 - smoothstep(10.5, 14.0, absA));
      mask[sr * SCOLS + sc] = wAlong * wAcross;
    }
  }

  // 10-pass anisotropic Gaussian fillet heavier across the diagonal crease;
  // inside |across| <= 4.6, never raise above original + 0.015 m so pebbles stay unburied.
  const nextY = new Float64Array(vCount);
  for (let pass = 0; pass < 10; pass++) {
    nextY.set(sy);
    for (let sr = 1; sr < SROWS - 1; sr++) {
      for (let sc = 1; sc < SCOLS - 1; sc++) {
        const k = sr * SCOLS + sc;
        const w = mask[k];
        if (w <= 0) continue;
        const avg =
          0.32 * sy[k - 1] +
          0.32 * sy[k + 1] +
          0.08 * sy[k - SCOLS] +
          0.08 * sy[k + SCOLS] +
          0.20 * sy[k];
        let yNew = sy[k] * (1 - w) + avg * w;
        const across = -32.0 + (sc / (SCOLS - 1)) * 64.0;
        const absA = Math.abs(across);
        if (absA < 5.2) {
          // Smoothly relax upward cap from +0.012 m inside the pebble strip (|across| <= 3.6)
          // to uncapped at |across| >= 5.2 so no secondary kink forms at the cap edge.
          const relax = smoothstep(3.6, 5.2, absA);
          const cap = syOrig[k] + 0.012 + relax * 0.6;
          if (yNew > cap) yNew = cap;
        }
        nextY[k] = yNew;
      }
    }
    sy.set(nextY);
  }

  // Recompute smooth world normals in the filleted zone and blend cleanly into original normals.
  const accNx = new Float32Array(vCount);
  const accNy = new Float32Array(vCount);
  const accNz = new Float32Array(vCount);
  const indices: number[] = [];
  const pushTri = (a: number, b: number, c: number) => {
    const abx = sx[b] - sx[a];
    const aby = sy[b] - sy[a];
    const abz = sz[b] - sz[a];
    const acx = sx[c] - sx[a];
    const acy = sy[c] - sy[a];
    const acz = sz[c] - sz[a];
    let nx = aby * acz - abz * acy;
    let ny = abz * acx - abx * acz;
    let nz = abx * acy - aby * acx;
    if (ny < 0) {
      indices.push(a, c, b);
      nx = -nx;
      ny = -ny;
      nz = -nz;
    } else {
      indices.push(a, b, c);
    }
    accNx[a] += nx; accNy[a] += ny; accNz[a] += nz;
    accNx[b] += nx; accNy[b] += ny; accNz[b] += nz;
    accNx[c] += nx; accNy[c] += ny; accNz[c] += nz;
  };

  for (let sr = 0; sr < SROWS - 1; sr++) {
    for (let sc = 0; sc < SCOLS - 1; sc++) {
      const a0 = sr * SCOLS + sc;
      const a1 = a0 + 1;
      const b0 = a0 + SCOLS;
      const b1 = b0 + 1;
      pushTri(a0, a1, b1);
      pushTri(a0, b1, b0);
    }
  }

  // Write local-space positions, normals, UVs, and vertex colors into the replacement geometry.
  const outPos = new Float32Array(vCount * 3);
  const outNorm = new Float32Array(vCount * 3);
  const outUv = new Float32Array(vCount * 2);
  const outCol = colAttr ? new Float32Array(vCount * 3) : null;
  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();

  for (let k = 0; k < vCount; k++) {
    tmpV.set(sx[k], sy[k], sz[k]).applyMatrix4(invWorld);
    outPos[k * 3] = tmpV.x;
    outPos[k * 3 + 1] = tmpV.y;
    outPos[k * 3 + 2] = tmpV.z;

    const m = mask[k];
    if (m > 0) {
      const len = Math.hypot(accNx[k], accNy[k], accNz[k]) || 1;
      const gx = accNx[k] / len;
      const gy = accNy[k] / len;
      const gz = accNz[k] / len;
      // Blend toward smooth geometric normal across the filleted band
      const blend = Math.min(1, m * 1.5);
      tmpN.set(
        snx[k] * (1 - blend) + gx * blend,
        sny[k] * (1 - blend) + gy * blend,
        snz[k] * (1 - blend) + gz * blend,
      ).normalize();
    } else {
      tmpN.set(snx[k], sny[k], snz[k]);
    }
    tmpN.applyMatrix3(invNormMat).normalize();
    outNorm[k * 3] = tmpN.x;
    outNorm[k * 3 + 1] = tmpN.y;
    outNorm[k * 3 + 2] = tmpN.z;

    outUv[k * 2] = su[k];
    outUv[k * 2 + 1] = sv[k];
    if (outCol && scr && scg && scb) {
      outCol[k * 3] = scr[k];
      outCol[k * 3 + 1] = scg[k];
      outCol[k * 3 + 2] = scb[k];
    }
  }

  const nextGeom = new THREE.BufferGeometry();
  nextGeom.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  nextGeom.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  nextGeom.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  nextGeom.setAttribute('uv2', new THREE.BufferAttribute(outUv.slice(), 2));
  if (outCol) {
    nextGeom.setAttribute('color', new THREE.BufferAttribute(outCol, 3));
  }
  nextGeom.setIndex(indices);
  nextGeom.computeBoundingBox();
  nextGeom.computeBoundingSphere();

  geom.dispose();
  duneMesh.geometry = nextGeom;
  return true;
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
    normalScale: new THREE.Vector2(0.68, 0.68),
    ...(tier === 'film'
      ? { aoMap: ormTex, aoMapIntensity: 0.65, roughnessMap: ormTex, roughness: 1.0 }
      : { roughnessMap: getUnitWhiteMap(), roughness: 0.92 }),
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

  if (duneMesh) {
    const heroDune: THREE.Mesh = duneMesh;
    healCampCanyonApproachSandCrease(heroDune);
    geometries.length = 0;
    geometries.push(heroDune.geometry);
    const skirtGeom = buildCampSandDunesHorizonSkirt(heroDune);
    if (skirtGeom) {
      geometries.push(skirtGeom);
      const skirtMesh = new THREE.Mesh(skirtGeom, sandMat);
      skirtMesh.name = 'camp_sand_dunes_horizon_skirt';
      skirtMesh.castShadow = false;
      skirtMesh.receiveShadow = false;
      skirtMesh.frustumCulled = false;
      skirtMesh.userData = {
        isStandIn: false,
        standin: false,
        blenderAsset: true,
        unit: 'camp',
        areaId: '1',
        partId: 'camp.dunes-and-sand-ground',
      };
      group.add(skirtMesh);
    }
    const driftGeom = buildCampWindSandDriftsGeometry(heroDune);
    geometries.push(driftGeom);
    const driftMesh = new THREE.Mesh(driftGeom, sandMat);
    driftMesh.name = 'camp_sand_wind_drifts';
    driftMesh.castShadow = false;
    driftMesh.receiveShadow = true;
    driftMesh.userData = {
      isStandIn: false,
      standin: false,
      blenderAsset: true,
      unit: 'camp',
      areaId: '1',
      partId: 'camp.dunes-and-sand-ground',
    };
    group.add(driftMesh);
  }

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

export type CampNightMoonlightMode = 'cliff' | 'pebbles' | 'prop';

const CAMP_LAMP_WORLD_POS = new THREE.Vector3(
  CAMP_OIL_LAMP.firePoint[0],
  CAMP_OIL_LAMP.firePoint[1],
  CAMP_OIL_LAMP.firePoint[2],
);
const CAMP_LAMP_REACH_M = CAMP_LIGHT_SPEC.campLamp.rangeM;

/**
 * Installs a night-only moonlight grade on a Dig Camp PBR material (Rulings 538cb, 538hr).
 * At `uCampNightBlend === 0` (all daytime views), the branch is skipped so daytime
 * output is byte-identical. In escape night state (`uCampNightBlend -> 1`), outer
 * red-rock cliffs match Tomb Front's moonlit blue-grey canyon walls, scatter pebbles
 * cool to match the night sand/boulders, and camp props (tent, crates, table, tools)
 * enter the cool night palette with warm oil-lamp glow strictly confined to the lamp's
 * physical world-space reach (`CAMP_LIGHT_SPEC.campLamp.rangeM`).
 */
export function attachCampNightMoonlightGrade(
  mat: THREE.MeshStandardMaterial,
  mode: CampNightMoonlightMode,
): { value: number } {
  const existing = mat.userData.campNightBlendUniform as { value: number } | undefined;
  if (existing) return existing;

  const nightBlendUniform = { value: 0 };
  mat.userData.campNightBlendUniform = nightBlendUniform;
  mat.userData.campNightMoonlightMode = mode;

  const needsLampPos = mode === 'pebbles' || mode === 'prop';
  const prevCompile = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : 'mat'}-camp-night-${mode}-v2`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uCampNightBlend = nightBlendUniform;
    if (needsLampPos) {
      shader.uniforms.uCampLampPos = { value: CAMP_LAMP_WORLD_POS };
      shader.uniforms.uCampLampRange = { value: CAMP_LAMP_REACH_M };
    }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCampWorldPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 campNightWp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
campNightWp = instanceMatrix * campNightWp;
#endif
vCampWorldPos = (modelMatrix * campNightWp).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        needsLampPos
          ? `#include <common>
uniform float uCampNightBlend;
uniform vec3 uCampLampPos;
uniform float uCampLampRange;
varying vec3 vCampWorldPos;`
          : `#include <common>
uniform float uCampNightBlend;
varying vec3 vCampWorldPos;
float cgH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float cgN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(cgH(i),cgH(i+vec3(1,0,0)),f.x),mix(cgH(i+vec3(0,1,0)),cgH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cgH(i+vec3(0,0,1)),cgH(i+vec3(1,0,1)),f.x),mix(cgH(i+vec3(0,1,1)),cgH(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        mode === 'cliff'
          ? `if (uCampNightBlend > 0.001) {
  float cliffLuma = dot(gl_FragColor.rgb, vec3(0.32, 0.56, 0.12));
  float moonLuma = clamp(cliffLuma * 4.2 + 0.034, 0.028, 0.135);
  vec3 moonCliff = moonLuma * vec3(0.56, 0.72, 1.12);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, moonCliff, uCampNightBlend);
}
{
  float d = length(cameraPosition - vCampWorldPos);
  float footH = vCampWorldPos.y + 1.20;
  float footDistW = 1.0 - smoothstep(12.0, 22.0, d);
  if (footH < 0.68 && footDistW > 0.001) {
    float footWave = cgN(vCampWorldPos * vec3(2.2, 0.6, 2.2)) * 0.22;
    float footBand = 1.0 - smoothstep(0.0, 0.42 + footWave, max(footH, 0.0));
    float footCurve = footBand * footBand * footDistW;
    float crease = (1.0 - smoothstep(0.0, 0.14 + footWave * 0.25, max(footH, 0.0))) * footDistW;
    vec3 dayFoot = gl_FragColor.rgb * mix(vec3(1.0), vec3(1.14, 1.28, 1.04), footCurve * 0.55) * (1.0 - crease * 0.34);
    vec3 nightFoot = gl_FragColor.rgb * (1.0 - footCurve * 0.68) * (1.0 - crease * 0.32);
    gl_FragColor.rgb = mix(dayFoot, nightFoot, uCampNightBlend);
  }
  float wM = 1.0 - smoothstep(5.5, 11.5, d);
  if (wM > 0.001) {
    float nM = cgN(vCampWorldPos * vec3(10.0, 24.0, 10.0)) - 0.5;
    float wF = 1.0 - smoothstep(1.8, 4.8, d);
    float nF = wF > 0.001 ? (cgN(vCampWorldPos * vec3(34.0, 58.0, 34.0)) - 0.5) : 0.0;
    gl_FragColor.rgb *= (1.0 + nM * 0.24 * wM + nF * 0.20 * wF);
  }
}
#include <tonemapping_fragment>`
          : mode === 'pebbles'
            ? `if (uCampNightBlend > 0.001) {
  float pebbleLuma = dot(gl_FragColor.rgb, vec3(0.32, 0.56, 0.12));
  float moonLuma = clamp(pebbleLuma * 0.28 + 0.009, 0.008, 0.036);
  vec3 moonPebble = moonLuma * vec3(0.64, 0.76, 1.04);
  float lampReach = 1.0 - smoothstep(0.6, uCampLampRange, distance(vCampWorldPos, uCampLampPos));
  vec3 nightPebble = mix(moonPebble, gl_FragColor.rgb * 0.72, lampReach);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, nightPebble, uCampNightBlend);
}
#include <tonemapping_fragment>`
            : `if (uCampNightBlend > 0.001) {
  float propLuma = dot(gl_FragColor.rgb, vec3(0.32, 0.56, 0.12));
  float moonLuma = clamp(propLuma * 0.14 + 0.008, 0.007, 0.036);
  vec3 moonProp = moonLuma * vec3(0.64, 0.78, 1.12);
  float lampReach = 1.0 - smoothstep(0.6, uCampLampRange, distance(vCampWorldPos, uCampLampPos));
  vec3 nightProp = mix(moonProp, gl_FragColor.rgb * 0.58, lampReach);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, nightProp, uCampNightBlend);
}
#include <tonemapping_fragment>`,
      );
  };
  return nightBlendUniform;
}

/** Updates the night-only moonlight blend uniform on a loaded Dig Camp asset, if installed. */
export function setCampAssetNightBlend(asset: LoadedCampAsset | null, blend: number): void {
  if (!asset) return;
  const clamped = Math.min(1, Math.max(0, Number.isFinite(blend) ? blend : 0));
  for (const m of asset.meshes) {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      const uniform = (mat?.userData as { campNightBlendUniform?: { value: number } } | undefined)
        ?.campNightBlendUniform;
      if (uniform) {
        uniform.value = clamped;
      }
    }
  }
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
    normalScale: new THREE.Vector2(0.95, 0.95),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 0.65 } : {}),
    roughnessMap: ormTex,
    roughness: 0.96,
    metalness: 0.02,
    vertexColors: true,
  });
  attachCampNightMoonlightGrade(mat, 'cliff');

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
    color: new THREE.Color(0xffebc2),
    map: albedoTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(2.0, 2.0),
    ...(tier === 'film' ? { aoMap: ormTex, aoMapIntensity: 1.1 } : {}),
    roughnessMap: ormTex,
    roughness: 0.4,
    metalness: 0.42,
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
  attachCampNightMoonlightGrade(mat, 'prop');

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
  attachCampNightMoonlightGrade(mat, 'prop');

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
  readonly nightMoonlightMode?: CampNightMoonlightMode;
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
    metalnessMap: opts.useMetalnessMap ? ormTex : opts.doubleSided ? getUnitWhiteMap() : null,
    metalness: opts.metalness ?? 0.04,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (opts.nightMoonlightMode) {
    attachCampNightMoonlightGrade(mat, opts.nightMoonlightMode);
  } else {
    attachCampNightMoonlightGrade(mat, 'prop');
  }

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
      normalScale: 2.4,
      aoIntensity: 1.55,
      roughness: 0.98,
      metalness: 0.0,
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
      normalScale: 1.8,
      aoIntensity: 1.25,
      roughness: 0.85,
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
      normalScale: 2.2,
      aoIntensity: 1.35,
      roughness: 0.8,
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

export async function loadCampDesertPebbles(
  baseUrl = CAMP_ASSETS_BASE_URL,
  tier: CampLoaderTier = 'rough',
): Promise<LoadedCampAsset> {
  const asset = await loadCampBakedAsset(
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
      nightMoonlightMode: 'pebbles',
    },
    baseUrl,
    tier,
  );
  const pebbleMat = asset.meshes[0]?.material;
  if (pebbleMat instanceof THREE.Material) {
    const gravel = buildCampGravelScatterMesh(pebbleMat);
    asset.group.add(gravel);
    return {
      group: asset.group,
      meshes: [...asset.meshes, gravel],
      dispose: () => {
        gravel.geometry.dispose();
        gravel.dispose();
        asset.dispose();
      },
    };
  }
  return asset;
}

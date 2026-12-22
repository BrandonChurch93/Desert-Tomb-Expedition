// Runtime loader for the 360° Desert Valley Horizon & Distant Stratified Mesas (`desert_horizon.glb`)
// plus warm golden-hour desert sky gradient & atmospheric horizon fog (zero emissive on geometry).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadSection } from '../../core/sectionLoadRetry';
import { isPartStandIn } from '../../parts/register';

export const EXTERIOR_HORIZON_BASE_URL = '/assets/exterior';

/** The name the horizon's refused reads are reported under (Ruling 538pa). */
export const EXTERIOR_HORIZON_SECTION = 'exterior_horizon';

export const EXTERIOR_HORIZON_SPEC = {
  id: 'desert_horizon',
  glb: 'desert_horizon.glb',
  albedo: 'maps/desert_horizon_albedo.png',
  normal: 'maps/desert_horizon_normal.png',
  orm: 'maps/desert_horizon_orm.png',
  maxTriangles: 14_000,
  maxDrawCalls: 1,
  minMapResolution: 2048,
} as const;

export const EXTERIOR_ATMOSPHERE_SPEC = {
  backgroundFallbackHex: 0xdca56c,
  fogColorHex: 0xdca56c,
  fogNearM: 24,
  fogFarM: 145,
  zenithColor: '#3f5a82',
  upperSkyColor: '#7688a1',
  midSkyColor: '#c99973',
  horizonGlowColor: '#e9b77c',
  belowHorizonColor: '#c78a52',
} as const;

export interface ExteriorHorizonManifest {
  readonly unit: string;
  readonly builtBy: string;
  readonly asset: {
    readonly id: string;
    readonly glb: string;
    readonly albedo: string;
    readonly normal: string;
    readonly orm: string;
    readonly centerThree: readonly [number, number, number];
    readonly innerRadiusM: number;
    readonly outerRadiusM: number;
    readonly metrics: {
      readonly triangles: number;
      readonly vertices: number;
      readonly drawCalls: number;
      readonly emissive: boolean;
      readonly glbBytes: number;
      readonly mapsBytes: number;
      readonly resolution: number;
    };
  };
  readonly totals: {
    readonly assets: number;
    readonly triangles: number;
    readonly drawCalls: number;
    readonly emissive: boolean;
    readonly glbMb: number;
    readonly textureMb: number;
  };
}

export interface LoadedExteriorHorizonAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

function isBrowserEnv(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

/**
 * Computes area-weighted smooth vertex normals across co-located vertices (within 1 mm)
 * without welding UVs or altering triangle topology. Eliminates harsh flat-shaded facets
 * on split-vertex distant horizon mesas while preserving baked 2048px UV islands intact.
 */
export function smoothCoLocatedNormals(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute('position');
  if (!pos || pos.count === 0) return;

  const index = geometry.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);
  if (triCount === 0) return;

  const accum = new Map<string, [number, number, number]>();
  const keys = new Array<string>(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    keys[i] = k;
    if (!accum.has(k)) accum.set(k, [0, 0, 0]);
  }

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

    const ax = pos.getX(i0), ay = pos.getY(i0), az = pos.getZ(i0);
    const e1x = pos.getX(i1) - ax, e1y = pos.getY(i1) - ay, e1z = pos.getZ(i1) - az;
    const e2x = pos.getX(i2) - ax, e2y = pos.getY(i2) - ay, e2z = pos.getZ(i2) - az;

    // Cross product magnitude is 2x triangle area -> area-weighted normal accumulation
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;

    for (const vi of [i0, i1, i2]) {
      const sum = accum.get(keys[vi])!;
      sum[0] += nx;
      sum[1] += ny;
      sum[2] += nz;
    }
  }

  const normArr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const sum = accum.get(keys[i])!;
    const len = Math.hypot(sum[0], sum[1], sum[2]);
    if (len > 1e-12) {
      normArr[i * 3] = sum[0] / len;
      normArr[i * 3 + 1] = sum[1] / len;
      normArr[i * 3 + 2] = sum[2] / len;
    } else {
      normArr[i * 3] = 0;
      normArr[i * 3 + 1] = 1;
      normArr[i * 3 + 2] = 0;
    }
  }
  geometry.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
}

/**
 * Removes valley-floor triangles from `desert_horizon.glb` that intersect the underground
 * tomb interior envelope (world/layout.json Areas 3..8: Entry Ramp through Burial Chamber,
 * `x in [-12.5, 12.5], z in [-114.0, -1.0], y < 6.0`). Strictly preserves all exterior
 * desert terrain (`z >= -1.0`) and distant mesas (`y >= 6.0`) so exterior views stay identical.
 */
export function stripUndergroundTombTriangles(geometry: THREE.BufferGeometry): number {
  const pos = geometry.getAttribute('position');
  if (!pos || pos.count === 0) return 0;

  const MIN_X = -12.5;
  const MAX_X = 12.5;
  const MIN_Z = -114.0;
  const MAX_Z = -1.0;
  const MAX_Y = 6.0;

  const index = geometry.getIndex();
  if (!index) return 0;

  const kept: number[] = [];
  let removed = 0;
  for (let i = 0; i + 2 < index.count; i += 3) {
    const i0 = index.getX(i);
    const i1 = index.getX(i + 1);
    const i2 = index.getX(i + 2);

    const minX = Math.min(pos.getX(i0), pos.getX(i1), pos.getX(i2));
    const maxX = Math.max(pos.getX(i0), pos.getX(i1), pos.getX(i2));
    const maxY = Math.max(pos.getY(i0), pos.getY(i1), pos.getY(i2));
    const minZ = Math.min(pos.getZ(i0), pos.getZ(i1), pos.getZ(i2));
    const maxZ = Math.max(pos.getZ(i0), pos.getZ(i1), pos.getZ(i2));

    const hitsTombInterior =
      maxX >= MIN_X && minX <= MAX_X && maxZ >= MIN_Z && minZ <= MAX_Z && maxY < MAX_Y;

    if (hitsTombInterior) {
      removed += 1;
    } else {
      kept.push(i0, i1, i2);
    }
  }

  if (removed > 0) {
    geometry.setIndex(kept);
  }
  return removed;
}

function extractMergedGeometry(root: THREE.Object3D): THREE.BufferGeometry | null {
  root.updateMatrixWorld(true);
  let found: THREE.BufferGeometry | null = null;
  root.traverse((obj) => {
    if (found) return;
    if (obj instanceof THREE.Mesh && obj.geometry) {
      const cloned = obj.geometry.clone();
      cloned.applyMatrix4(obj.matrixWorld);
      stripUndergroundTombTriangles(cloned);
      if (!cloned.getAttribute('uv2') && cloned.getAttribute('uv')) {
        cloned.setAttribute('uv2', cloned.getAttribute('uv'));
      }
      smoothCoLocatedNormals(cloned);
      cloned.computeBoundingSphere();
      cloned.computeBoundingBox();
      found = cloned;
    }
  });
  return found;
}

export async function loadExteriorHorizonAsset(
  baseUrl: string = EXTERIOR_HORIZON_BASE_URL,
): Promise<LoadedExteriorHorizonAsset | null> {
  if (!isBrowserEnv()) return null;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  // Ruling 538pa: each of the four files is read under the section rule. In live play a refused one is asked again
  // without end and this stays open, so the horizon's mount never reports "nothing read" in its place; with no rule
  // set (capture, the film, tests) it is one try each, as before.
  const [gltf, albedo, normal, orm] = await Promise.all([
    loadSection(EXTERIOR_HORIZON_SECTION, () => gltfLoader.loadAsync(`${baseUrl}/${EXTERIOR_HORIZON_SPEC.glb}`)),
    loadSection(EXTERIOR_HORIZON_SECTION, () =>
      loadTexture(texLoader, `${baseUrl}/${EXTERIOR_HORIZON_SPEC.albedo}`, THREE.SRGBColorSpace),
    ),
    loadSection(EXTERIOR_HORIZON_SECTION, () =>
      loadTexture(texLoader, `${baseUrl}/${EXTERIOR_HORIZON_SPEC.normal}`, THREE.NoColorSpace),
    ),
    loadSection(EXTERIOR_HORIZON_SECTION, () =>
      loadTexture(texLoader, `${baseUrl}/${EXTERIOR_HORIZON_SPEC.orm}`, THREE.NoColorSpace),
    ),
  ]);

  const geometry = extractMergedGeometry(gltf.scene);
  if (!geometry) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  const material = new THREE.MeshStandardMaterial({
    name: 'mat_desert_horizon_baked',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    aoMap: orm,
    aoMapIntensity: 0.55,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 0.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
    fog: true,
    side: THREE.FrontSide,
  });

  return {
    geometry,
    material,
    dispose: () => {
      geometry.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}

/**
 * Mounts the loaded 360° desert valley horizon mesh into the exterior world group.
 * Marks it as a built Blender asset (`blenderAsset: true`, `isStandIn: false`) with zero emissive.
 */
export function applyExteriorHorizonAsset(
  parentGroup: THREE.Group,
  asset: LoadedExteriorHorizonAsset,
): THREE.Mesh {
  const existing = parentGroup.getObjectByName('exterior_desert_horizon');
  if (existing) {
    parentGroup.remove(existing);
  }

  const mesh = new THREE.Mesh(asset.geometry, asset.material);
  mesh.name = 'exterior_desert_horizon';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  const horizonStandIn = isPartStandIn('exterior.desert-horizon');
  mesh.userData = {
    unit: 'exterior',
    partId: 'exterior.desert-horizon',
    blenderAsset: true,
    isStandIn: horizonStandIn,
    standin: horizonStandIn,
  };
  parentGroup.add(mesh);
  return mesh;
}

/**
 * Loads and mounts `desert_horizon.glb` in browser environments; cleanly no-ops in headless Node.
 */
export async function mountExteriorHorizonInBrowser(
  parentGroup: THREE.Group,
  baseUrl: string = EXTERIOR_HORIZON_BASE_URL,
): Promise<LoadedExteriorHorizonAsset | null> {
  if (!isBrowserEnv()) return null;
  try {
    const asset = await loadExteriorHorizonAsset(baseUrl);
    if (!asset) return null;
    applyExteriorHorizonAsset(parentGroup, asset);
    return asset;
  } catch (err) {
    console.warn('[exterior] failed to load desert_horizon.glb:', err);
    return null;
  }
}

let cachedSkyTexture: THREE.CanvasTexture | null = null;

/**
 * Builds a deterministic equirectangular golden-hour desert sky gradient texture for `scene.background`.
 * Keeps all scene geometry strictly non-emissive while blending the distant sandstone mesas smoothly
 * into sunlit golden desert haze.
 */
export function createWarmDesertSkyTexture(): THREE.CanvasTexture | null {
  if (!isBrowserEnv()) return null;
  if (cachedSkyTexture) return cachedSkyTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, EXTERIOR_ATMOSPHERE_SPEC.zenithColor);
  grad.addColorStop(0.24, EXTERIOR_ATMOSPHERE_SPEC.upperSkyColor);
  grad.addColorStop(0.41, EXTERIOR_ATMOSPHERE_SPEC.midSkyColor);
  grad.addColorStop(0.50, EXTERIOR_ATMOSPHERE_SPEC.horizonGlowColor);
  grad.addColorStop(0.56, EXTERIOR_ATMOSPHERE_SPEC.belowHorizonColor);
  grad.addColorStop(1.0, EXTERIOR_ATMOSPHERE_SPEC.belowHorizonColor);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  cachedSkyTexture = tex;
  return tex;
}

/**
 * Applies warm golden-hour desert sky gradient and sunlit horizon distance fog to `scene`.
 * Leaves near camp/front geometry crisp (`fogNearM: 24`) while gently lifting canyon cliff shadows (`28..45 m`)
 * and melting distant mesas (`75..145 m`) into golden desert haze.
 */
export function applyExteriorAtmosphere(scene: THREE.Scene): void {
  const skyTex = createWarmDesertSkyTexture();
  scene.background = skyTex ?? new THREE.Color(EXTERIOR_ATMOSPHERE_SPEC.backgroundFallbackHex);
  scene.fog = new THREE.Fog(
    EXTERIOR_ATMOSPHERE_SPEC.fogColorHex,
    EXTERIOR_ATMOSPHERE_SPEC.fogNearM,
    EXTERIOR_ATMOSPHERE_SPEC.fogFarM,
  );
}

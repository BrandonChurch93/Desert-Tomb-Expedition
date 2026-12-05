// Runtime loader for the 360° Desert Valley Horizon & Distant Stratified Mesas (`desert_horizon.glb`)
// plus warm golden-hour desert sky gradient & atmospheric horizon fog (zero emissive on geometry).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn } from '../../parts/register';

export const EXTERIOR_HORIZON_BASE_URL = '/assets/exterior';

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
  fogNearM: 58,
  fogFarM: 215,
  zenithColor: '#3f5a82',
  upperSkyColor: '#7688a1',
  midSkyColor: '#c99973',
  horizonGlowColor: '#e9b77c',
  belowHorizonColor: '#c78a52',
} as const;

/**
 * The sun's gap in the far mesa (the lead's ruling, camp round 4). Seen from the camera of S01 (`camp.test`,
 * world/layout.json) the low sun stands at the bearings that fall at 0.93 to 1.0 of the picture's width, and S01
 * shows open sky there with a far pale mesa low under the sun. The baked mesa stood 15 degrees high at those
 * bearings and hid the sun (10 degrees). The mesa is lowered there, in a narrow window of bearings measured from
 * that camera in plan; the nearer dunes (under 88 m) are not touched. The horizon is a drawn backdrop with no
 * solid, so nothing a walker can touch moves.
 */
export const EXTERIOR_HORIZON_SUN_GAP = {
  /** x, z of the camera of S01 in plan: bearings and distances are measured from it. */
  fromXZ: [24.5, 56.118] as readonly [number, number],
  /** bearing = atan2(x, z) in degrees (0 toward +z, 90 toward +x): the window that is lowered in full. */
  bearingFromDeg: 175.0,
  bearingToDeg: 179.5,
  /** the window's soft edges, in degrees, below and above it */
  fadeLowDeg: 3,
  fadeHighDeg: 3,
  /** distance from the camera in plan: untouched nearer than nearM, lowered in full beyond fullM */
  nearM: 88,
  fullM: 108,
  /** heights are measured from the camp's sand floor */
  baseY: -1.2,
  /** share of its height the mesa keeps where the window is full (its top then stands about 4.5 degrees high) */
  keepShare: 0.3,
} as const;

function smooth01(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** How far a point of the horizon at (x, z) is lowered for the sun's gap: 0 not at all, 1 in full. */
export function exteriorHorizonSunGapWeight(x: number, z: number): number {
  const g = EXTERIOR_HORIZON_SUN_GAP;
  const dx = x - g.fromXZ[0];
  const dz = z - g.fromXZ[1];
  const d = Math.hypot(dx, dz);
  if (d <= g.nearM) return 0;
  let b = (Math.atan2(dx, dz) * 180) / Math.PI;
  if (b < 0) b += 360;
  const inWindow =
    smooth01(g.bearingFromDeg - g.fadeLowDeg, g.bearingFromDeg, b) *
    (1 - smooth01(g.bearingToDeg, g.bearingToDeg + g.fadeHighDeg, b));
  return inWindow * smooth01(g.nearM, g.fullM, d);
}

/** Lowers the mesa in the sun's gap, in place. Returns how many vertices moved. */
export function lowerExteriorHorizonAtSunGap(geometry: THREE.BufferGeometry): number {
  const g = EXTERIOR_HORIZON_SUN_GAP;
  const pos = geometry.getAttribute('position');
  if (!pos) return 0;
  let moved = 0;
  for (let i = 0; i < pos.count; i++) {
    const w = exteriorHorizonSunGapWeight(pos.getX(i), pos.getZ(i));
    if (w <= 0) continue;
    const y = pos.getY(i);
    if (y <= g.baseY) continue;
    pos.setY(i, g.baseY + (y - g.baseY) * (1 - (1 - g.keepShare) * w));
    moved++;
  }
  if (moved > 0) {
    pos.needsUpdate = true;
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
  }
  return moved;
}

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

function extractMergedGeometry(root: THREE.Object3D): THREE.BufferGeometry | null {
  root.updateMatrixWorld(true);
  let found: THREE.BufferGeometry | null = null;
  root.traverse((obj) => {
    if (found) return;
    if (obj instanceof THREE.Mesh && obj.geometry) {
      const cloned = obj.geometry.clone();
      cloned.applyMatrix4(obj.matrixWorld);
      if (!cloned.getAttribute('uv2') && cloned.getAttribute('uv')) {
        cloned.setAttribute('uv2', cloned.getAttribute('uv'));
      }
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

  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${EXTERIOR_HORIZON_SPEC.glb}`),
    loadTexture(texLoader, `${baseUrl}/${EXTERIOR_HORIZON_SPEC.albedo}`, THREE.SRGBColorSpace),
    loadTexture(texLoader, `${baseUrl}/${EXTERIOR_HORIZON_SPEC.normal}`, THREE.NoColorSpace),
    loadTexture(texLoader, `${baseUrl}/${EXTERIOR_HORIZON_SPEC.orm}`, THREE.NoColorSpace),
  ]);

  const geometry = extractMergedGeometry(gltf.scene);
  if (geometry) lowerExteriorHorizonAtSunGap(geometry);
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
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: orm,
    aoMapIntensity: 0.7,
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
 * Leaves near camp/front geometry crisp (`fogNearM: 58`) while gently melting distant mesas (`80..155 m`)
 * into golden desert haze.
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

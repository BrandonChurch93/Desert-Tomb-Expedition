// Runtime loader for the 360° Desert Valley Horizon & Distant Stratified Mesas (`desert_horizon.glb`)
// plus warm golden-hour desert sky gradient & atmospheric horizon fog (zero emissive on geometry).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn } from '../../parts/register';
import layout from '../../../world/layout.json';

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

/** The tomb's inside from the ramp's top inward (world/layout.json): ramp, hall, side room, bridge, key room, gallery, burial chamber. */
export const EXTERIOR_HORIZON_TOMB_AREA_IDS: readonly string[] = ['3', '4', '4a', '5', '6', '7', '8'];
/** Walls between those rooms (m): each room's box is widened by this much when the camera's place is tested. */
export const EXTERIOR_HORIZON_TOMB_MARGIN_M = 1.0;

type LayoutArea = { id: string | number; bounds: { min: number[]; max: number[] } };
const tombAreas = (): LayoutArea[] =>
  (layout as { areas: LayoutArea[] }).areas.filter((a) => EXTERIOR_HORIZON_TOMB_AREA_IDS.includes(String(a.id)));

/** The ramp's top: the plane of the tomb's front (z, m). Through the way in, only what lies before it is seen. */
export const tombFrontZ = (): number => Math.max(...tombAreas().map((a) => a.bounds.max[2]));

/** Whether a place lies inside the tomb, from the ramp's top inward (in one of its rooms' widened boxes). */
export function isInsideTomb(p: THREE.Vector3): boolean {
  const m = EXTERIOR_HORIZON_TOMB_MARGIN_M;
  return tombAreas().some(({ bounds: { min, max } }) =>
    p.x >= min[0] - m && p.x <= max[0] + m && p.y >= min[1] - m && p.y <= max[1] + m && p.z >= min[2] - m && p.z <= max[2]);
}

/**
 * The horizon's ground runs on behind the tomb's front and through its rooms (MEASURED: a slanted plane in the
 * key room, the bridge and the hall). Its triangles that lie wholly behind the front are put last in the index,
 * so that they can be left undrawn from inside; from inside, the sky is seen only out through the way in, and
 * all that is seen there lies before the front. Returns how many indices come before them.
 */
export function setHorizonTombTrianglesLast(geometry: THREE.BufferGeometry): number {
  const index = geometry.getIndex();
  const pos = geometry.getAttribute('position');
  if (!index || !pos) return Infinity;
  const frontZ = tombFrontZ();
  const keep: number[] = [];
  const aside: number[] = [];
  for (let i = 0; i + 2 < index.count; i += 3) {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    (Math.max(pos.getZ(a), pos.getZ(b), pos.getZ(c)) < frontZ ? aside : keep).push(a, b, c);
  }
  geometry.setIndex([...keep, ...aside]);
  return keep.length;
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
  // From inside the tomb the triangles behind its front are not drawn; from outside, all are.
  const beforeFrontCount = setHorizonTombTrianglesLast(asset.geometry);
  const eye = new THREE.Vector3();
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld);
    asset.geometry.setDrawRange(0, isInsideTomb(eye) ? beforeFrontCount : Infinity);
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

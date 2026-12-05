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
 * The sun's gap in the far mesa (the lead's rulings, camp rounds 4 and 5). Seen from the camera of S01 (`camp.test`,
 * world/layout.json) the low sun stands at the bearings that fall at 0.93 to 1.0 of the picture's width, and S01
 * shows open sky there with a far pale mesa low under the sun. The baked mesa stood 15 degrees high at those
 * bearings and hid the sun (10 degrees).
 *
 * Round 5: the mesa is cut down in level steps, as terraces. Each band of bearings has one level top; whatever of
 * the mesa stands above it is brought down onto that level, and everything below it is left exactly as baked. So
 * every drawn layer stays level from every side (round 4 scaled the heights by a weight that faded with the
 * bearing, which pulled the layers into slanted streaks as `front.test` showed). The nearer dunes (under nearM)
 * are not touched. The horizon is a drawn backdrop with no solid, so nothing a walker can touch moves.
 */
export const EXTERIOR_HORIZON_SUN_GAP = {
  /** x, z of the camera of S01 in plan: bearings and distances are measured from it. */
  fromXZ: [24.5, 56.118] as readonly [number, number],
  /** bearing = atan2(x, z) in degrees (0 toward +z, 90 toward +x): the window with the lowest terrace. */
  // camp round 10: wider (was 175.0 to 179.5): in the camp's views the steps stood in the sky as a pale stepped shape;
  // the step toward greater bearings now lies behind the near right massif, the one toward lesser bearings rises low
  // at the frame's right edge, as S01's far cliff does
  bearingFromDeg: 174.0,
  bearingToDeg: 181.5,
  /** distance from the camera in plan: untouched nearer than this */
  nearM: 88,
  /**
   * The terraces, from the window outward: within `outDeg` of the window (0 = inside it) the mesa's top stands at
   * `topY` (world height; the camp's sand floor is -1.2, the mesa's baked layers stand at about 7, 13, 17, 22, 26,
   * 28 and 33, its top near 39). At 120 m the lowest top stands about 4.6 degrees high from S01's camera.
   */
  terraces: [
    { outDeg: 0, topY: 10 },
    { outDeg: 1.6, topY: 13 },
    { outDeg: 3, topY: 19 },
    { outDeg: 4.5, topY: 28 },
  ] as readonly { readonly outDeg: number; readonly topY: number }[],
} as const;

/** The level the horizon's top is brought down to at (x, z) for the sun's gap; Infinity where nothing is lowered. */
export function exteriorHorizonSunGapTopAt(x: number, z: number): number {
  const g = EXTERIOR_HORIZON_SUN_GAP;
  const dx = x - g.fromXZ[0];
  const dz = z - g.fromXZ[1];
  if (Math.hypot(dx, dz) <= g.nearM) return Infinity;
  let b = (Math.atan2(dx, dz) * 180) / Math.PI;
  if (b < 0) b += 360;
  const out = Math.max(0, g.bearingFromDeg - b, b - g.bearingToDeg);
  for (const t of g.terraces) if (out <= t.outDeg) return t.topY;
  return Infinity;
}

/**
 * Cuts the mesa down to its terraces in the sun's gap, in place. Returns how many triangles were cut.
 *
 * The baked mesh is coarse there (its edges run about 5 m, some 25 m), so moving its vertices alone would leave
 * slanted faces between one terrace and the next. Each triangle that reaches into the gap is therefore split along
 * the upright planes between the bands of bearings and along each band's level top. What lies under the level top
 * keeps its place, normal and texture exactly; what stood above is laid flat onto the top; between two bands an
 * upright face closes the step. So every edge that is left is either level, upright, or as it was baked.
 */
export function lowerExteriorHorizonAtSunGap(geometry: THREE.BufferGeometry): number {
  const g = EXTERIOR_HORIZON_SUN_GAP;
  const pos = geometry.getAttribute('position');
  if (!pos) return 0;
  // the attributes, each once (uv2 may be the same attribute as uv)
  const names = Object.keys(geometry.attributes);
  const unique: THREE.BufferAttribute[] = [];
  for (const n of names) {
    const a = geometry.getAttribute(n) as THREE.BufferAttribute;
    if (!unique.includes(a)) unique.push(a);
  }
  // a vertex as one record: x, y, z first, then every other attribute's values
  const others = unique.filter((a) => a !== pos);
  const record = (i: number): number[] => {
    const r = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    for (const a of others) for (let k = 0; k < a.itemSize; k++) r.push(a.getComponent(i, k));
    return r;
  };
  const mix = (p: number[], q: number[], t: number): number[] => p.map((v, k) => v + (q[k] - v) * t);
  /** keeps the part of a polygon where val >= 0 */
  const clip = (poly: number[][], val: (v: number[]) => number): number[][] => {
    const out: number[][] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const fp = val(p);
      const fq = val(q);
      if (fp >= 0) out.push(p);
      if ((fp > 0 && fq < 0) || (fp < 0 && fq > 0)) out.push(mix(p, q, fp / (fp - fq)));
    }
    return out.length >= 3 ? out : [];
  };
  // the bands: upright planes through the camera of S01 at these bearings, and the level top between each pair
  const last = g.terraces.length - 1;
  const planes: number[] = [];
  const tops: number[] = [Infinity];
  for (let k = last; k >= 0; k--) {
    planes.push(g.bearingFromDeg - g.terraces[k].outDeg);
    tops.push(g.terraces[k].topY);
  }
  for (let k = 0; k <= last; k++) {
    planes.push(g.bearingToDeg + g.terraces[k].outDeg);
    tops.push(k < last ? g.terraces[k + 1].topY : Infinity);
  }
  /** > 0 where the bearing is greater than the plane's (for points on the gap's side of the camera) */
  const side = (deg: number) => {
    const c = Math.cos((deg * Math.PI) / 180);
    const sn = Math.sin((deg * Math.PI) / 180);
    return (v: number[]): number => (v[0] - g.fromXZ[0]) * c - (v[2] - g.fromXZ[1]) * sn;
  };
  const sides = planes.map(side);
  const lowest = g.terraces[0].topY;
  const bearingOf = (i: number): number => {
    let b = (Math.atan2(pos.getX(i) - g.fromXZ[0], pos.getZ(i) - g.fromXZ[1]) * 180) / Math.PI;
    if (b < 0) b += 360;
    return b;
  };

  const src = geometry.getIndex();
  const triCount = (src ? src.count : pos.count) / 3;
  const index: number[] = [];
  const added: number[][] = [];
  const emit = (poly: number[][]): void => {
    if (poly.length < 3) return;
    const base = pos.count + added.length;
    for (const v of poly) added.push(v);
    for (let k = 1; k + 1 < poly.length; k++) index.push(base, base + k, base + k + 1);
  };
  const withY = (v: number[], y: number): number[] => {
    const r = v.slice();
    r[1] = y;
    return r;
  };
  /** for each band's plane: the baked wall's edges that lie on it */
  const profiles: [number[], number[]][][] = [];
  const steps: { planeAt: number; toward: number; at: number[][]; y: number[] }[] = [];
  let cut = 0;
  for (let t = 0; t < triCount; t++) {
    const ia = src ? src.getX(t * 3) : t * 3;
    const ib = src ? src.getX(t * 3 + 1) : t * 3 + 1;
    const ic = src ? src.getX(t * 3 + 2) : t * 3 + 2;
    const ids = [ia, ib, ic];
    const bs = ids.map(bearingOf);
    const far = Math.hypot((pos.getX(ia) + pos.getX(ib) + pos.getX(ic)) / 3 - g.fromXZ[0], (pos.getZ(ia) + pos.getZ(ib) + pos.getZ(ic)) / 3 - g.fromXZ[1]) > g.nearM;
    const reaches =
      far &&
      Math.max(pos.getY(ia), pos.getY(ib), pos.getY(ic)) > lowest &&
      Math.max(...bs) > planes[0] &&
      Math.min(...bs) < planes[planes.length - 1] &&
      Math.min(...bs) > planes[0] - 60 &&
      Math.max(...bs) < planes[planes.length - 1] + 60;
    if (!reaches) {
      index.push(ia, ib, ic);
      continue;
    }
    cut++;
    const tri = ids.map(record);
    for (let k = 0; k < tops.length; k++) {
      let piece = tri;
      if (k > 0) piece = clip(piece, sides[k - 1]);
      if (k < planes.length && piece.length) piece = clip(piece, (v) => -sides[k](v));
      if (!piece.length) continue;
      const top = tops[k];
      if (top === Infinity) {
        emit(piece);
        continue;
      }
      // under the level top: as baked. Above it: laid flat onto the top.
      emit(clip(piece, (v) => top - v[1]));
      emit(clip(piece, (v) => v[1] - top).map((v) => withY(v, top)));
      // the upright face that closes the step up to a higher neighbour, along each edge that lies on a band's plane
      for (const nb of [k - 1, k + 1]) {
        const plane = nb < k ? sides[k - 1] : sides[k];
        const topNb = tops[nb];
        if (!(topNb > top)) continue;
        const planeAt = nb < k ? k - 1 : k;
        for (let e = 0; e < piece.length; e++) {
          const p = piece[e];
          const q = piece[(e + 1) % piece.length];
          if (Math.abs(plane(p)) > 1e-4 || Math.abs(plane(q)) > 1e-4) continue;
          // the baked wall where it meets this plane: what rock it shows at each height (read below, once all are known)
          if (Math.abs(p[1] - q[1]) > 1e-6) (profiles[planeAt] ??= []).push([p, q]);
          // the edge in runs between the heights where it crosses the two tops
          const stops = [0, 1];
          for (const h of [top, topNb]) if (h !== Infinity && (p[1] - h) * (q[1] - h) < 0) stops.push((h - p[1]) / (q[1] - p[1]));
          stops.sort((x, y) => x - y);
          for (let m = 0; m + 1 < stops.length; m++) {
            const u = mix(p, q, stops[m]);
            const w = mix(p, q, stops[m + 1]);
            if (u[1] <= top + 1e-6 && w[1] <= top + 1e-6) continue;
            steps.push({ planeAt, toward: nb < k ? 1 : -1, at: [u, w, w, u], y: [Math.min(u[1], top), Math.min(w[1], top), Math.min(w[1], topNb), Math.min(u[1], topNb)] });
          }
        }
      }
    }
  }
  // the steps' upright faces. Each corner shows the rock the baked wall has at that corner's height where it meets the
  // step's plane (the nearest such place to S01's camera), so a face's drawn layers depend on height alone: level.
  const normalAt = (() => {
    let at = 3;
    for (const a of others) {
      if (a === geometry.getAttribute('normal')) return at;
      at += a.itemSize;
    }
    return -1;
  })();
  const rockAt = (planeAt: number, h: number): number[] | null => {
    const list = profiles[planeAt];
    if (!list) return null;
    let best: number[] | null = null;
    let bestKey = Infinity;
    for (const [p, q] of list) {
      const t = Math.min(1, Math.max(0, (h - p[1]) / (q[1] - p[1])));
      const r = mix(p, q, t);
      // first the height's own miss (an edge that reaches the height wins), then the distance from the camera
      const key = Math.abs(r[1] - h) * 1e4 + Math.hypot(r[0] - g.fromXZ[0], r[2] - g.fromXZ[1]);
      if (key < bestKey) {
        bestKey = key;
        best = r;
      }
    }
    return best;
  };
  for (const st of steps) {
    const deg = planes[st.planeAt];
    const nx = Math.cos((deg * Math.PI) / 180) * st.toward;
    const nz = -Math.sin((deg * Math.PI) / 180) * st.toward;
    const quad = st.at.map((v, c) => {
      const r = (rockAt(st.planeAt, st.y[c]) ?? v).slice();
      r[0] = v[0];
      r[1] = st.y[c];
      r[2] = v[2];
      if (normalAt >= 0) {
        r[normalAt] = nx;
        r[normalAt + 1] = 0;
        r[normalAt + 2] = nz;
      }
      return r;
    });
    emit(quad);
    // (the same four records, the other way round: the step is seen from either side)
    emit(quad.slice().reverse());
  }
  if (cut === 0) return 0;
  // the attributes again, with the new vertices behind the baked ones
  const total = pos.count + added.length;
  let offset = 3;
  const rebuilt = new Map<THREE.BufferAttribute, THREE.BufferAttribute>();
  const grow = (a: THREE.BufferAttribute, at: number): void => {
    const arr = new Float32Array(total * a.itemSize);
    for (let i = 0; i < pos.count; i++) for (let k = 0; k < a.itemSize; k++) arr[i * a.itemSize + k] = a.getComponent(i, k);
    for (let i = 0; i < added.length; i++) for (let k = 0; k < a.itemSize; k++) arr[(pos.count + i) * a.itemSize + k] = added[i][at + k];
    rebuilt.set(a, new THREE.BufferAttribute(arr, a.itemSize, false));
  };
  grow(pos as THREE.BufferAttribute, 0);
  for (const a of others) {
    grow(a, offset);
    offset += a.itemSize;
  }
  for (const n of names) geometry.setAttribute(n, rebuilt.get(geometry.getAttribute(n) as THREE.BufferAttribute)!);
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return cut;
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

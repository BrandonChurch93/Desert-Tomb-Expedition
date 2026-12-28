// Firelit dusty air glow for Area 5 (The blade bridge), backed by a static 512x256 RGBA WebP atlas
// (`public/assets/bridge_keyroom/bridge_lit_air_glow.webp`, Ruling 537f) with plain THREE.MeshBasicMaterial
// (`-1` shader program, deferred load behind tomb door, 0 B in first download).
// - Zero constant light floor: when the chamber's fires are unlit (fireIntensity01 <= 0.001),
//   the mesh is hidden and opacity is 0.

import * as THREE from 'three';
import { BRIDGE_AREA_ID, BRIDGE_UNIT } from './spec';

export const BRIDGE_LIT_AIR_ASSET_URL = '/assets/bridge_keyroom/bridge_lit_air_glow.webp';

export interface BridgeLitAirRig {
  readonly mesh: THREE.Mesh;
  readonly update: (timeS: number, fireIntensity01: number) => void;
  readonly loadAsset: () => Promise<boolean>;
  readonly dispose: () => void;
}

function loadAirTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

/**
 * Creates a single-draw-call merged atmospheric firelit dust-glow volume streaming down over the
 * far gilded doorway, sun disc, and flanking columns (z in [-65.35, -62.45], y in [-3.5, 2.4]).
 * Driven solely by the far fire bowls' lit state and flicker (`fires` group, zero constant floor).
 */
export function createBridgeLitAir(seed: number): BridgeLitAirRig {
  // Plane 0: compact threshold haze quad inside the far doorway (left half of atlas, u in [0, 0.5])
  // Planes 1 & 2: two overhead golden dust-shaft planes (right half of atlas, u in [0.5, 1.0])
  // Planes 3 & 4: subtle mid-chasm firelit dust-haze veils bridging the abyss (left half of atlas, Order 495ec)
  // Planes 5 & 6: subtle warm amber-umber pit-haze veils descending below the bridge deck into the chasm (Merge 172 polish)
  const planes: Array<{
    z: number;
    y: number;
    w: number;
    h: number;
    u0: number;
    u1: number;
    feathered?: boolean;
    tint?: readonly [number, number, number];
  }> = [
    { z: -65.35, y: -2.35, w: 1.55, h: 2.55, u0: 0.002, u1: 0.498 },
    { z: -64.35, y: -0.50, w: 3.7, h: 5.4, u0: 0.502, u1: 0.998 },
    { z: -63.05, y: -0.40, w: 3.3, h: 4.8, u0: 0.502, u1: 0.998 },
    { z: -61.55, y: -3.05, w: 4.8, h: 2.8, u0: 0.002, u1: 0.498, feathered: true },
    { z: -59.85, y: -3.25, w: 5.0, h: 2.6, u0: 0.002, u1: 0.498, feathered: true },
    { z: -62.10, y: -4.45, w: 5.2, h: 2.5, u0: 0.002, u1: 0.498, feathered: true, tint: [0.112, 0.060, 0.021] },
    { z: -59.35, y: -4.65, w: 5.4, h: 2.4, u0: 0.002, u1: 0.498, feathered: true, tint: [0.074, 0.039, 0.014] },
    { z: -60.60, y: -5.85, w: 5.6, h: 2.5, u0: 0.002, u1: 0.498, feathered: true, tint: [0.006, 0.009, 0.022] },
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  for (const p of planes) {
    const hw = p.w * 0.5;
    const hh = p.h * 0.5;
    if (!p.feathered) {
      positions.push(
        -hw, p.y - hh, p.z,
         hw, p.y - hh, p.z,
         hw, p.y + hh, p.z,
        -hw, p.y + hh, p.z,
      );
      for (let i = 0; i < 4; i++) {
        normals.push(0, 0, 1);
        colors.push(1, 1, 1);
      }
      uvs.push(p.u0, 0, p.u1, 0, p.u1, 1, p.u0, 1);
      indices.push(
        vertOffset + 0, vertOffset + 1, vertOffset + 2,
        vertOffset + 0, vertOffset + 2, vertOffset + 3,
      );
      vertOffset += 4;
    } else {
      // 4x3 vertex grid whose outer perimeter fades to (0, 0, 0) under AdditiveBlending
      // so no straight top, bottom, or side quad edge can ever show (Order 495ee).
      const xs = [-hw, -hw * 0.42, hw * 0.42, hw];
      const ys = [p.y - hh, p.y - hh * 0.08, p.y + hh];
      const us = [p.u0, p.u0 + (p.u1 - p.u0) * 0.29, p.u0 + (p.u1 - p.u0) * 0.71, p.u1];
      const vs = [0, 0.46, 1];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          positions.push(xs[col], ys[row], p.z);
          normals.push(0, 0, 1);
          uvs.push(us[col], vs[row]);
          const inner = row === 1 && (col === 1 || col === 2);
          if (inner) {
            const [tr, tg, tb] = p.tint ?? [0.10, 0.092, 0.082];
            colors.push(tr, tg, tb);
          } else {
            colors.push(0.0, 0.0, 0.0);
          }
        }
      }
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          const a = vertOffset + row * 4 + col;
          const b = a + 1;
          const c = a + 4;
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
      vertOffset += 12;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = new THREE.MeshBasicMaterial({
    name: 'bridge_lit_air_glow_mat',
    color: 0xffdfa0,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bridge_lit_air_glow';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    areaId: BRIDGE_AREA_ID,
    unit: BRIDGE_UNIT,
    kind: 'fx',
    lightGroup: 'fires',
    warmupShownLater: true,
  };

  let disposed = false;
  let loadedTex: THREE.Texture | null = null;
  let lastTimeS = 0;
  let lastIntensity = 0;
  const seedPhase = (seed % 1000) * 0.137;

  const applyOpacity = (): void => {
    const clamped = Math.max(0, Math.min(1.5, lastIntensity));
    if (clamped <= 0.001 || !loadedTex) {
      mat.opacity = 0;
      mesh.visible = false;
      return;
    }
    const wisp = 0.94 + 0.06 * Math.sin(lastTimeS * 0.63 + seedPhase);
    mat.opacity = 0.62 * clamped * wisp;
    mesh.visible = true;
  };

  const update = (timeS: number, fireIntensity01: number): void => {
    lastTimeS = timeS;
    lastIntensity = fireIntensity01;
    applyOpacity();
  };

  const loadAsset = async (): Promise<boolean> => {
    if (disposed) return false;
    if (loadedTex) return true;
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    let tex: THREE.Texture;
    try {
      tex = await loadAirTexture(BRIDGE_LIT_AIR_ASSET_URL);
    } catch {
      return false;
    }
    if (disposed) {
      tex.dispose();
      return false;
    }
    loadedTex = tex;
    mat.map = tex;
    mat.needsUpdate = true;
    mesh.userData = {
      ...mesh.userData,
      isStandIn: false,
      standin: false,
    };
    applyOpacity();
    return true;
  };

  return {
    mesh,
    update,
    loadAsset,
    dispose: () => {
      disposed = true;
      if (loadedTex) {
        loadedTex.dispose();
        loadedTex = null;
      }
      geo.dispose();
      mat.dispose();
    },
  };
}

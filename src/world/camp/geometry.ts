// Pure Three.js BufferGeometry utilities and procedural builders for Area 1 (The dig camp).
// Deterministic from SeededRandom, zero external dependencies, zero bpy, disposes intermediates cleanly.

import * as THREE from 'three';
import type { SeededRandom } from '../../core/random';
import {
  CAMP_BOUNDS,
  CAMP_CANYON_OPENING,
  CAMP_CLIFFS,
  CAMP_CLOSED_CRATES,
  CAMP_MAP_TABLE,
  CAMP_METAL_CANS,
  CAMP_OIL_LAMP,
  CAMP_OPEN_CRATE,
  CAMP_SAND_GROUND,
  CAMP_TENT,
  CAMP_TIER_CONFIG,
  type BoxSolidSpec,
  type CampTier,
} from './spec';
import { CAMP_SHADOW_BOUNDS } from './textures';
import { clearStraightCanyonCorridor } from './loader';
import { sampleCampSandDriftShadowLiftY } from './campGroundPolish';

const DEG2RAD = Math.PI / 180;

export interface GeometryPart {
  geometry: THREE.BufferGeometry;
  matrix?: THREE.Matrix4;
}

/**
 * Merges an array of BufferGeometries (with optional world/local transforms) into one
 * non-indexed BufferGeometry with position, normal, and uv attributes.
 * Disposes all input geometries after copying.
 */
export function mergeGeometryParts(parts: GeometryPart[]): THREE.BufferGeometry {
  let totalVertices = 0;
  let hasColor = false;
  const prepared: THREE.BufferGeometry[] = [];

  for (const part of parts) {
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    if (part.matrix) {
      g.applyMatrix4(part.matrix);
    }
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    const pos = g.attributes.position;
    if (!g.attributes.uv) {
      const uvs = new Float32Array(pos.count * 2);
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    if (g.attributes.color) {
      hasColor = true;
    }
    totalVertices += pos.count;
    prepared.push(g);
    part.geometry.dispose();
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);
  const colors = hasColor ? new Float32Array(totalVertices * 3) : null;

  let offset = 0;
  for (const g of prepared) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const col = g.attributes.color as THREE.BufferAttribute | undefined;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const o3 = (offset + i) * 3;
      const o2 = (offset + i) * 2;
      positions[o3] = pos.getX(i);
      positions[o3 + 1] = pos.getY(i);
      positions[o3 + 2] = pos.getZ(i);
      normals[o3] = norm.getX(i);
      normals[o3 + 1] = norm.getY(i);
      normals[o3 + 2] = norm.getZ(i);
      uvs[o2] = uv.getX(i);
      uvs[o2 + 1] = uv.getY(i);
      if (colors) {
        colors[o3] = col ? col.getX(i) : 1;
        colors[o3 + 1] = col ? col.getY(i) : 1;
        colors[o3 + 2] = col ? col.getZ(i) : 1;
      }
    }

    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) {
    merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/** Convenience helper to build a YXZ TRS matrix cleanly. */
export function makeTransform(
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

/** Counts triangles in a single BufferGeometry. */
export function countGeometryTriangles(g: THREE.BufferGeometry): number {
  if (g.index) return Math.floor(g.index.count / 3);
  const pos = g.attributes.position;
  return pos ? Math.floor(pos.count / 3) : 0;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Distance from 2D point (px, pz) to segment (ax, az)-(bx, bz). */
function distToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const abLenSq = abx * abx + abz * abz;
  const t = abLenSq > 1e-8 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / abLenSq)) : 0;
  const dx = px - (ax + abx * t);
  const dz = pz - (az + abz * t);
  return Math.sqrt(dx * dx + dz * dz);
}

/**
 * Builds the wind-rippled desert sand ground and perimeter dune swells for Area 1.
 * Keeps the camp apron and walker path to the canyon mouth level at y = -1.2 m.
 */
export function buildGroundShadowGeometry(
  _tier: CampTier,
  rng: SeededRandom,
): { groundShadow: THREE.BufferGeometry } {
  const stream = rng.stream('camp-sand');
  const phaseA = stream.range(0, Math.PI * 2);
  const phaseB = stream.range(0, Math.PI * 2);


  const evalSandHeightOffset = (wx: number, wz: number): number => {
    // Flat camp apron around [21.0, 52.5] and flat path corridor to canyon mouth [4.589, 28.553]
    const dCamp = Math.hypot(wx - 21.2, wz - 52.8);
    const dPath = distToSegment2D(
      wx,
      wz,
      22.0,
      53.0,
      CAMP_CANYON_OPENING.centre[0],
      CAMP_CANYON_OPENING.centre[2],
    );
    const campBlend = smoothstep(5.8, 12.8, dCamp);
    const pathBlend = smoothstep(3.4, 8.2, dPath);
    const duneMask = campBlend * pathBlend;

    // Wind-carved rolling desert dunes + sculpted sand crests between camp and cliffs
    const duneWave =
      Math.sin(wx * 0.14 + wz * 0.1 + phaseA) * 0.72 +
      Math.cos(wx * 0.09 - wz * 0.15 + phaseB) * 0.58 +
      Math.sin((wx + wz) * 0.26 + phaseA * 0.5) * 0.28;
    const ripple = Math.sin(wx * 1.6 + wz * 1.1 + phaseB) * 0.022 * duneMask;
    return Math.max(0, (duneWave + 0.65) * 0.92) * duneMask + ripple;
  };


  // Projected sunset ground shadow + tight per-vertex contact AO conforming to the sand surface across CAMP_SHADOW_BOUNDS
  const shW = CAMP_SHADOW_BOUNDS.maxX - CAMP_SHADOW_BOUNDS.minX;
  const shD = CAMP_SHADOW_BOUNDS.maxZ - CAMP_SHADOW_BOUNDS.minZ;
  const shCx = (CAMP_SHADOW_BOUNDS.minX + CAMP_SHADOW_BOUNDS.maxX) * 0.5;
  const shCz = (CAMP_SHADOW_BOUNDS.minZ + CAMP_SHADOW_BOUNDS.maxZ) * 0.5;
  const shadowPlane = new THREE.PlaneGeometry(shW, shD, 120, 104);
  shadowPlane.rotateX(-Math.PI / 2);

  // Oriented box contact-AO collars around camp wood/canvas/metal bases (0.0 at footprint edge -> 1.0 outside falloff)
  const aoBoxes: readonly { cx: number; cz: number; hx: number; hz: number; deg: number; strength: number; falloff: number }[] = [
    { cx: 22.225, cz: 54.633, hx: 0.525, hz: 0.35, deg: 18, strength: 0.38, falloff: 0.28 }, // foreground open crate
    { cx: 19.997, cz: 51.318, hx: 0.825, hz: 0.40, deg: -3, strength: 0.36, falloff: 0.28 }, // 3-crate stack
    { cx: 20.984, cz: 51.558, hx: 0.30, hz: 0.175, deg: 35, strength: 0.34, falloff: 0.22 }, // metal cans
    { cx: 19.12, cz: 54.12, hx: 0.425, hz: 0.375, deg: 6, strength: 0.34, falloff: 0.26 },   // left closed crate
    { cx: 25.18, cz: 52.32, hx: 0.425, hz: 0.375, deg: 12, strength: 0.34, falloff: 0.26 },  // right closed crate
    { cx: 17.497, cz: 52.397, hx: 1.75, hz: 1.50, deg: 10, strength: 0.28, falloff: 0.34 },  // canvas tent hem
  ];
  const aoFeet: readonly (readonly [number, number])[] = [
    [23.519, 52.862],
    [23.487, 52.329],
    [24.529, 52.717],
    [24.497, 52.184],
  ];

  // Align UVs directly to (u=(x-minX)/shW, v=(z-minZ)/shD) matching buildCampGroundShadowMap
  const shPos = shadowPlane.attributes.position as THREE.BufferAttribute;
  const shUv = shadowPlane.attributes.uv as THREE.BufferAttribute;
  const shColors = new Float32Array(shPos.count * 3);
  for (let i = 0; i < shPos.count; i++) {
    const wx = shPos.getX(i) + shCx;
    const wz = shPos.getZ(i) + shCz;
    shPos.setY(i, evalSandHeightOffset(wx, wz) + sampleCampSandDriftShadowLiftY(wx, wz) + 0.014);
    shUv.setXY(i, (wx - CAMP_SHADOW_BOUNDS.minX) / shW, (wz - CAMP_SHADOW_BOUNDS.minZ) / shD);

    let ao = 0;
    for (const b of aoBoxes) {
      const rad = (-b.deg * Math.PI) / 180;
      const dx = wx - b.cx;
      const dz = wz - b.cz;
      const lx = dx * Math.cos(rad) - dz * Math.sin(rad);
      const lz = dx * Math.sin(rad) + dz * Math.cos(rad);
      const ox = Math.max(0, Math.abs(lx) - b.hx);
      const oz = Math.max(0, Math.abs(lz) - b.hz);
      const dist = Math.hypot(ox, oz);
      if (dist < b.falloff) {
        const w = 1 - smoothstep(0, b.falloff, dist);
        ao = Math.max(ao, w * b.strength);
      }
    }
    for (const [fx, fz] of aoFeet) {
      const dist = Math.hypot(wx - fx, wz - fz);
      if (dist < 0.30) {
        const w = 1 - smoothstep(0, 0.30, dist);
        ao = Math.max(ao, w * 0.36);
      }
    }
    // Warm-brown multiplicative contact shadow tint (1.0 on open sand)
    shColors[i * 3] = 1 - ao * 0.92;
    shColors[i * 3 + 1] = 1 - ao * 1.0;
    shColors[i * 3 + 2] = 1 - ao * 1.08;
  }
  shadowPlane.setAttribute('color', new THREE.BufferAttribute(shColors, 3));
  shadowPlane.computeVertexNormals();
  const groundShadow = mergeGeometryParts([
    {
      geometry: shadowPlane,
      matrix: makeTransform(shCx, CAMP_BOUNDS.floorLevel, shCz),
    },
  ]);

  return { groundShadow };
}

/**
 * Sculpted glowing teardrop inner & outer flame meshes nestled inside the oil lamp cage.
 * Converted to raw BufferGeometry with seam-free UVs into the shared Blender-rendered
 * flame_tongue.png (core) and flame_glow.png (outer halo) maps.
 */
function buildMappedFlameTeardrop(
  pts: THREE.Vector2[],
  uHalfSpan: number,
  vMin: number,
  vMax: number,
): THREE.BufferGeometry {
  const lathe = new THREE.LatheGeometry(pts, 10);
  const srcPos = lathe.attributes.position as THREE.BufferAttribute;
  const srcNorm = lathe.attributes.normal as THREE.BufferAttribute;
  const srcUv = lathe.attributes.uv as THREE.BufferAttribute;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(srcPos.array), 3));
  if (srcNorm) {
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(srcNorm.array), 3));
  }
  const uvArr = new Float32Array(srcPos.count * 2);
  for (let i = 0; i < srcPos.count; i++) {
    const uLathe = srcUv.getX(i);
    const vLathe = srcUv.getY(i);
    const theta = uLathe * Math.PI * 2;
    uvArr[i * 2] = 0.5 + uHalfSpan * Math.sin(theta);
    uvArr[i * 2 + 1] = vMin + (vMax - vMin) * vLathe;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  if (lathe.index) {
    const idxArray =
      lathe.index.array instanceof Uint32Array
        ? new Uint32Array(lathe.index.array)
        : new Uint16Array(lathe.index.array);
    geo.setIndex(new THREE.BufferAttribute(idxArray, 1));
  }
  lathe.dispose();
  return geo;
}

export function buildOilLampFlameGeometry(): {
  flameCore: THREE.BufferGeometry;
  flameOuter: THREE.BufferGeometry;
} {
  const corePts = [
    new THREE.Vector2(0.0, -0.072),
    new THREE.Vector2(0.013, -0.062),
    new THREE.Vector2(0.017, -0.045),
    new THREE.Vector2(0.012, -0.024),
    new THREE.Vector2(0.005, -0.008),
    new THREE.Vector2(0.0, 0.004),
  ];
  const outerPts = [
    new THREE.Vector2(0.0, -0.092),
    new THREE.Vector2(0.023, -0.078),
    new THREE.Vector2(0.029, -0.054),
    new THREE.Vector2(0.021, -0.026),
    new THREE.Vector2(0.009, -0.004),
    new THREE.Vector2(0.0, 0.014),
  ];
  return {
    flameCore: buildMappedFlameTeardrop(corePts, 0.14, 0.16, 0.76),
    flameOuter: buildMappedFlameTeardrop(outerPts, 0.22, 0.28, 0.72),
  };
}

export function buildDesertHazeGeometry(
  tier: CampTier,
  rng: SeededRandom,
): {
  hazeRibbons: THREE.BufferGeometry;
  dustMotes: THREE.BufferGeometry;
  sunsetSky: THREE.BufferGeometry;
  sunbeams: THREE.BufferGeometry;
} {
  const cfg = CAMP_TIER_CONFIG[tier];
  const stream = rng.stream('camp-haze');

  // Wide, softly feathered warm golden desert sand-drift veils (Cand 6: remove stacked foreground
  // ribbons so ground mist blends seamlessly into the sand, and add warm sunset canyon-mouth haze)
  const ribbonParts: GeometryPart[] = [];
  const fgLowVeils: Array<{ x: number; y: number; z: number; len: number; h: number; yaw: number }> = [
    // Two widely spaced, softly feathered low sand-mist veils (no overlapping diagonal stripe)
    { x: 22.35, y: CAMP_BOUNDS.floorLevel + 0.18, z: 54.45, len: 5.2, h: 0.72, yaw: 0.48 },
    { x: 18.05, y: CAMP_BOUNDS.floorLevel + 0.24, z: 53.35, len: 6.0, h: 0.88, yaw: 0.36 },
  ];
  const wispSpecs: Array<{ x: number; y: number; z: number; len: number; h: number; yaw: number }> =
    tier === 'film'
      ? [
          ...fgLowVeils,
          // Dust veil drifting past tent mouth & behind stacked crates / petrol cans
          { x: 19.6, y: CAMP_BOUNDS.floorLevel + 0.44, z: 50.4, len: 7.4, h: 1.25, yaw: 0.24 },
          // Wide sunlit golden wind-drift sheet sweeping across mid-ground dune valley & right cliff foot
          { x: 19.6, y: CAMP_BOUNDS.floorLevel + 1.05, z: 42.6, len: 13.5, h: 2.85, yaw: 0.24 },
          { x: 24.4, y: CAMP_BOUNDS.floorLevel + 0.78, z: 45.2, len: 11.2, h: 2.10, yaw: 0.19 },
          // Warm golden sunset atmospheric haze veils layered inside the canyon mouth opening (softens flat interior wall)
          { x: 4.59, y: CAMP_BOUNDS.floorLevel + 3.4, z: 27.6, len: 6.4, h: 8.2, yaw: 0.61 },
          { x: 3.65, y: CAMP_BOUNDS.floorLevel + 3.6, z: 26.2, len: 5.8, h: 8.6, yaw: 0.61 },
          { x: 15.2, y: CAMP_BOUNDS.floorLevel + 0.90, z: 36.8, len: 15.5, h: 2.25, yaw: 0.22 },
          // Distant rear-horizon golden wind-haze veils softening the sandstone mesa shoulders & silhouettes in 03-camp-back-rough (frustum-culled in camp.test)
          { x: 20.5, y: CAMP_BOUNDS.floorLevel + 12.5, z: 66.0, len: 105.0, h: 28.0, yaw: 0.27 },
          { x: 22.0, y: CAMP_BOUNDS.floorLevel + 7.5, z: 72.0, len: 92.0, h: 24.0, yaw: 0.26 },
          { x: 23.0, y: CAMP_BOUNDS.floorLevel + 16.5, z: 74.0, len: 120.0, h: 34.0, yaw: 0.25 },
          { x: 24.0, y: CAMP_BOUNDS.floorLevel + 15.0, z: 78.0, len: 115.0, h: 34.0, yaw: 0.25 },
          { x: 25.5, y: CAMP_BOUNDS.floorLevel + 10.5, z: 86.0, len: 108.0, h: 29.0, yaw: 0.24 },
          { x: 27.5, y: CAMP_BOUNDS.floorLevel + 19.5, z: 94.0, len: 132.0, h: 40.0, yaw: 0.23 },
          { x: 29.0, y: CAMP_BOUNDS.floorLevel + 13.0, z: 100.0, len: 122.0, h: 34.0, yaw: 0.22 },
          { x: 30.5, y: CAMP_BOUNDS.floorLevel + 23.0, z: 108.0, len: 148.0, h: 46.0, yaw: 0.21 },
          { x: 32.5, y: CAMP_BOUNDS.floorLevel + 15.5, z: 114.0, len: 136.0, h: 38.0, yaw: 0.20 },
          { x: 26.0, y: CAMP_BOUNDS.floorLevel + 17.5, z: 128.0, len: 150.0, h: 42.0, yaw: 0.18 },
        ]
      : [
          ...fgLowVeils,
          { x: 19.6, y: CAMP_BOUNDS.floorLevel + 1.05, z: 42.6, len: 13.5, h: 2.85, yaw: 0.24 },
          // Low-angle golden morning sunbeam dust-haze ribbons drifting across sunlit right dune & cliff foot (S01)
          { x: 24.4, y: CAMP_BOUNDS.floorLevel + 0.78, z: 45.2, len: 11.2, h: 2.1, yaw: 0.19 },
          { x: 25.6, y: CAMP_BOUNDS.floorLevel + 1.55, z: 41.8, len: 12.6, h: 2.65, yaw: 0.21 },
          // Warm golden-ochre atmospheric depth mist layered inside the canyon mouth opening on rough tier too
          { x: 4.95, y: CAMP_BOUNDS.floorLevel + 2.4, z: 28.6, len: 7.2, h: 5.8, yaw: 0.61 },
          { x: 4.59, y: CAMP_BOUNDS.floorLevel + 3.4, z: 27.6, len: 6.4, h: 8.2, yaw: 0.61 },
          { x: 4.1, y: CAMP_BOUNDS.floorLevel + 4.8, z: 27.0, len: 6.8, h: 9.8, yaw: 0.61 },
          { x: 3.65, y: CAMP_BOUNDS.floorLevel + 3.6, z: 26.2, len: 5.8, h: 8.6, yaw: 0.61 },
          { x: 15.2, y: CAMP_BOUNDS.floorLevel + 0.90, z: 36.8, len: 15.5, h: 2.25, yaw: 0.22 },
          // Distant rear-horizon golden wind-haze veils softening the sandstone mesa shoulders & silhouettes in 03-camp-back-rough (frustum-culled in camp.test)
          { x: 20.5, y: CAMP_BOUNDS.floorLevel + 12.5, z: 66.0, len: 105.0, h: 28.0, yaw: 0.27 },
          { x: 22.0, y: CAMP_BOUNDS.floorLevel + 7.5, z: 72.0, len: 92.0, h: 24.0, yaw: 0.26 },
          { x: 23.0, y: CAMP_BOUNDS.floorLevel + 16.5, z: 74.0, len: 120.0, h: 34.0, yaw: 0.25 },
          { x: 24.0, y: CAMP_BOUNDS.floorLevel + 15.0, z: 78.0, len: 115.0, h: 34.0, yaw: 0.25 },
          { x: 25.5, y: CAMP_BOUNDS.floorLevel + 10.5, z: 86.0, len: 108.0, h: 29.0, yaw: 0.24 },
          { x: 27.5, y: CAMP_BOUNDS.floorLevel + 19.5, z: 94.0, len: 132.0, h: 40.0, yaw: 0.23 },
          { x: 29.0, y: CAMP_BOUNDS.floorLevel + 13.0, z: 100.0, len: 122.0, h: 34.0, yaw: 0.22 },
          { x: 30.5, y: CAMP_BOUNDS.floorLevel + 23.0, z: 108.0, len: 148.0, h: 46.0, yaw: 0.21 },
          { x: 32.5, y: CAMP_BOUNDS.floorLevel + 15.5, z: 114.0, len: 136.0, h: 38.0, yaw: 0.20 },
          { x: 26.0, y: CAMP_BOUNDS.floorLevel + 17.5, z: 128.0, len: 150.0, h: 42.0, yaw: 0.18 },
        ];
  for (const w of wispSpecs) {
    const ribbon = new THREE.PlaneGeometry(w.len, w.h, 3, 2);
    const rp = ribbon.attributes.position as THREE.BufferAttribute;
    const curve = 0.22;
    for (let v = 0; v < rp.count; v++) {
      const x = rp.getX(v);
      rp.setZ(v, Math.sin((x / w.len) * Math.PI * 2) * curve);
    }
    ribbon.computeVertexNormals();
    ribbonParts.push({
      geometry: ribbon,
      matrix: makeTransform(w.x, w.y, w.z, 0, w.yaw, 0),
    });
  }

  // Subtle suspended sunlit dust motes hanging in the warm desert light
  const moteParts: GeometryPart[] = [];
  for (let i = 0; i < cfg.dustMoteCount; i++) {
    const mx = stream.range(13.5, 29.5);
    const my = CAMP_BOUNDS.floorLevel + stream.range(0.25, 2.2);
    const mz = stream.range(42.0, 56.5);
    const r = stream.range(0.0035, 0.0075);
    moteParts.push({
      geometry: new THREE.OctahedronGeometry(r, 0),
      matrix: makeTransform(mx, my, mz),
    });
  }

  // Curved golden sunset sky backdrop behind the canyon cliffs and distant mesas (sits behind outer mesas, inside camera.far=360)
  const skyArc = new THREE.CylinderGeometry(220, 220, 135, 24, 1, true, Math.PI * 0.56, Math.PI * 0.94);
  // Invert inward so inside face renders cleanly from the camp
  skyArc.scale(-1, 1, 1);
  const sunsetSky = mergeGeometryParts([
    {
      geometry: skyArc,
      matrix: makeTransform(18.0, 46.0, 52.0, 0, 0, 0),
    },
  ]);

  // Radiant upper-right golden sunset bloom & sweeping diagonal golden-hour shafts (S01)
  // Uses a single shared beamTex: u in [0..0.48] = radial solar bloom, u in [0.52..1.0] = crepuscular shafts.
  const remapU = (geo: THREE.BufferGeometry, uMin: number, uMax: number): THREE.BufferGeometry => {
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, uMin + uv.getX(i) * (uMax - uMin));
    }
    uv.needsUpdate = true;
    return geo;
  };

  const beamParts: GeometryPart[] = [];
  // Positioned right in the upper-right sky notch above the right cliff shoulder (visible in camp.test & walk view)
  const sunOriginX = 25.55;
  const sunOriginY = 4.05;
  const sunOriginZ = 36.2;
  const sunFaceYaw = 0.50;

  // Single compact radiant sunset bloom quad (core + corona baked into left half of beamTex; minimizes overdraw)
  beamParts.push({
    geometry: remapU(new THREE.PlaneGeometry(12.2, 11.2, 1, 1), 0.0, 0.48),
    matrix: makeTransform(sunOriginX, sunOriginY, sunOriginZ, 0, sunFaceYaw, -0.18),
  });

  // Sweeping diagonal golden-hour shafts radiating from the upper-right sun across right cliffs & far dune
  // Slightly wider feathered widths let adjacent Gaussian envelopes blend smoothly with no crisp dark stripe gaps.
  const raySpecs: Array<{ wTop: number; wBot: number; len: number; rz: number; dz: number }> = [
    { wTop: 2.0, wBot: 6.2, len: 16.4, rz: -0.34, dz: 0.24 },
    { wTop: 2.4, wBot: 7.2, len: 19.2, rz: -0.66, dz: 0.18 },
    { wTop: 2.5, wBot: 7.4, len: 19.8, rz: -0.98, dz: 0.12 },
    { wTop: 2.1, wBot: 6.4, len: 17.8, rz: -1.30, dz: 0.06 },
  ];
  const activeRays = tier === 'film' ? raySpecs : raySpecs.slice(0, 3);
  for (const r of activeRays) {
    const rayGeo = remapU(new THREE.PlaneGeometry(1, r.len, 1, 1), 0.52, 1.0);
    const rp = rayGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rp.count; i++) {
      const y = rp.getY(i);
      const isTop = y > 0;
      const w = isTop ? r.wTop : r.wBot;
      rp.setX(i, rp.getX(i) * w);
      // Pin top edge (v=1, near sun origin) slightly above origin so rays merge seamlessly into the sun bloom
      rp.setY(i, y - r.len * 0.45);
    }
    rayGeo.computeVertexNormals();
    beamParts.push({
      geometry: rayGeo,
      matrix: makeTransform(sunOriginX, sunOriginY, sunOriginZ + r.dz, 0, sunFaceYaw, r.rz),
    });
  }

  // Forward-sweeping diagonal golden shafts raking from the upper-right sky across the camp table, oil lamp & blowing sand (S01)
  const tableShaftSpecs: Array<{
    ox: number; oy: number; oz: number;
    wTop: number; wBot: number; len: number;
    rx: number; ry: number; rz: number;
  }> = [
    { ox: 26.3, oy: 2.9, oz: 47.4, wTop: 1.0, wBot: 3.1, len: 8.2, rx: 0.22, ry: 0.54, rz: -0.66 },
    { ox: 26.1, oy: 2.6, oz: 49.4, wTop: 1.0, wBot: 3.0, len: 7.8, rx: 0.22, ry: 0.54, rz: -0.96 },
  ];
  const activeTableShafts = tier === 'film' ? tableShaftSpecs : tableShaftSpecs.slice(0, 1);
  for (const s of activeTableShafts) {
    const shaftGeo = remapU(new THREE.PlaneGeometry(1, s.len, 1, 1), 0.52, 1.0);
    const sp = shaftGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const y = sp.getY(i);
      const isTop = y > 0;
      sp.setX(i, sp.getX(i) * (isTop ? s.wTop : s.wBot));
      sp.setY(i, y - s.len * 0.48);
    }
    shaftGeo.computeVertexNormals();
    beamParts.push({
      geometry: shaftGeo,
      matrix: makeTransform(s.ox, s.oy, s.oz, s.rx, s.ry, s.rz),
    });
  }
  const sunbeams = mergeGeometryParts(beamParts);

  return {
    hazeRibbons: mergeGeometryParts(ribbonParts),
    dustMotes: mergeGeometryParts(moteParts),
    sunsetSky,
    sunbeams,
  };
}

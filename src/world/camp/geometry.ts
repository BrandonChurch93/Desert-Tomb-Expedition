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
export function buildDesertSandGeometry(
  tier: CampTier,
  rng: SeededRandom,
  options?: { nightLowDetail?: boolean },
): { sand: THREE.BufferGeometry; groundShadow: THREE.BufferGeometry; pebbles: THREE.BufferGeometry } {
  const nightLowDetail = options?.nightLowDetail === true;
  const cfg = CAMP_TIER_CONFIG[tier];
  const stream = rng.stream('camp-sand');
  const phaseA = stream.range(0, Math.PI * 2);
  const phaseB = stream.range(0, Math.PI * 2);

  const [cx, cy, cz] = CAMP_SAND_GROUND.centre;
  const [sx, sy, sz] = CAMP_SAND_GROUND.size;
  const rotY = CAMP_SAND_GROUND.turnYDeg * DEG2RAD;
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);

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

  // Top surface plane with dune sculpting outside the flat camp & path corridor
  const plane = new THREE.PlaneGeometry(sx, sz, nightLowDetail ? 16 : cfg.sandSegmentsX, nightLowDetail ? 14 : cfg.sandSegmentsZ);
  plane.rotateX(-Math.PI / 2);

  const mouthCliffs = CAMP_CLIFFS.filter(
    (c) => c.id === 'cliff_bent_left' || c.id === 'cliff_bent_right',
  );
  const evalCliffFootShade = (wx: number, wz: number): [number, number, number] => {
    let dCliff = 999;
    for (let c = 0; c < mouthCliffs.length; c++) {
      const cf = mouthCliffs[c];
      const cRad = cf.turnYDeg * DEG2RAD;
      const cc = Math.cos(cRad);
      const cs = Math.sin(cRad);
      const dx = wx - cf.centre[0];
      const dz = wz - cf.centre[2];
      const clx = dx * cc - dz * cs;
      const clz = dx * cs + dz * cc;
      const d = Math.hypot(
        Math.max(0, Math.abs(clx) - cf.size[0] * 0.5),
        Math.max(0, Math.abs(clz) - cf.size[2] * 0.5),
      );
      if (d < dCliff) dCliff = d;
    }
    const wave = 0.85 * Math.sin(wx * 0.28 + wz * 0.22 + phaseA);
    const cliffFoot = smoothstep(0.0, 10.5, dCliff + wave);
    const dGap = Math.hypot(
      wx - CAMP_CANYON_OPENING.centre[0],
      wz - CAMP_CANYON_OPENING.centre[2],
    );
    const gapShade = 0.62 + 0.38 * smoothstep(1.0, 8.5, dGap);
    const footShade = (0.48 + 0.52 * cliffFoot) * gapShade;
    const shAmt = 1 - footShade;
    return [1 - shAmt * 0.94, 1 - shAmt * 1.05, 1 - shAmt * 1.15];
  };

  const pos = plane.attributes.position as THREE.BufferAttribute;
  const sandCols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const wx = cx + lx * cosY + lz * sinY;
    const wz = cz - lx * sinY + lz * cosY;
    pos.setY(i, evalSandHeightOffset(wx, wz));

    const [sr, sg, sb] = evalCliffFootShade(wx, wz);
    sandCols[i * 3] = sr;
    sandCols[i * 3 + 1] = sg;
    sandCols[i * 3 + 2] = sb;
  }
  plane.setAttribute('color', new THREE.BufferAttribute(sandCols, 3));
  plane.computeVertexNormals();
  if (nightLowDetail) {
    const sandOnly = mergeGeometryParts([{ geometry: plane, matrix: makeTransform(cx, CAMP_BOUNDS.floorLevel, cz, 0, rotY, 0) }]);
    const empty = new THREE.BufferGeometry();
    return { sand: sandOnly, groundShadow: empty, pebbles: empty.clone() };
  }

  // Subtle expedition wheel-rut & boot-scuff trail leading from the camp basin through the mid-left sand corridor
  // toward the canyon mouth (merged into sandParts; 0 extra draw calls, seamlessly feathered at all edges)
  const trailW = 2.6;
  const trailL = 19.6;
  const trailCx = 12.1;
  const trailCz = 38.6;
  const trailYaw = Math.atan2(6.2 - 17.8, 30.8 - 46.2); // points toward canyon mouth
  const trailCos = Math.cos(trailYaw);
  const trailSin = Math.sin(trailYaw);
  const trailSegX = tier === 'rough' ? 14 : 18;
  const trailSegZ = tier === 'rough' ? 32 : 44;
  const trailPlane = new THREE.PlaneGeometry(trailW, trailL, trailSegX, trailSegZ);
  trailPlane.rotateX(-Math.PI / 2);
  const trPos = trailPlane.attributes.position as THREE.BufferAttribute;
  const trUv = trailPlane.attributes.uv as THREE.BufferAttribute;
  const trCol = new Float32Array(trPos.count * 3);
  for (let i = 0; i < trPos.count; i++) {
    const lx = trPos.getX(i);
    const lz = trPos.getZ(i);
    const uNorm = (lx + trailW * 0.5) / trailW; // 0..1 across trail width
    const vNorm = (lz + trailL * 0.5) / trailL; // 0..1 along trail length
    // Gentle organic S-curve weave so the tracks read human/cart-driven, never ruler-straight
    const curveShift = Math.sin(vNorm * Math.PI * 1.35 + 0.4) * 0.34;
    const curvedLx = lx + curveShift;
    const wx = trailCx + curvedLx * trailCos + lz * trailSin;
    const wz = trailCz - curvedLx * trailSin + lz * trailCos;
    const baseSandY = evalSandHeightOffset(wx, wz);

    // Feather smoothly to zero at both ends and outer edges so trail merges invisibly into the sand basin
    const edgeFade = smoothstep(0.0, 0.22, uNorm) * smoothstep(1.0, 0.78, uNorm);
    const endFade = smoothstep(0.0, 0.14, vNorm) * smoothstep(1.0, 0.86, vNorm);
    const mask = edgeFade * endFade;
    // Wind-drift refill modulation so tracks naturally fade in and out under blowing sand
    const driftFade = 0.58 + 0.42 * Math.sin(vNorm * Math.PI * 5.2 + phaseA * 0.7);

    // Two parallel faint cart/wheel ruts (~0.92 m gauge) with soft raised sand rims
    const dRutL = Math.abs(uNorm - 0.32);
    const dRutR = Math.abs(uNorm - 0.68);
    const rutTrough =
      Math.exp(-Math.pow(dRutL / 0.055, 2)) + Math.exp(-Math.pow(dRutR / 0.055, 2));
    const rutRim =
      Math.exp(-Math.pow((dRutL - 0.075) / 0.045, 2)) +
      Math.exp(-Math.pow((dRutR - 0.075) / 0.045, 2));

    // Faint staggered boot-scuff depressions meandering between the two wheel ruts
    const bootSide = Math.sin(vNorm * Math.PI * 22.0 + phaseB) > 0 ? 0.46 : 0.54;
    const bootPulse = Math.max(0, Math.sin(vNorm * Math.PI * 22.0 + phaseB));
    const bootScuff =
      Math.exp(-Math.pow((uNorm - bootSide) / 0.048, 2)) * Math.pow(bootPulse, 2.2) * 0.65;

    // Faint wind-blown sand-ripple micro-relief swept across the canyon approach corridor
    const approachRipple =
      Math.sin(lz * 4.5 + lx * 1.4 + Math.sin(lx * 0.85 + phaseB) * 0.75) * 0.76 +
      Math.sin(lz * 8.4 - lx * 1.9 + phaseA) * 0.24;
    const rippleRelief = approachRipple * 0.0085 * mask * (0.55 + 0.45 * (1 - driftFade * 0.5));

    // Slight elevation envelope above base sand (feathered cleanly below at outer rim so edges are invisible)
    const yLift =
      -0.004 +
      mask * 0.012 +
      rippleRelief +
      mask * driftFade * (rutRim * 0.017 - rutTrough * 0.016 - bootScuff * 0.008);
    trPos.setXYZ(i, wx, baseSandY + yLift, wz);

    // Exact inverse of PlaneGeometry(-PI/2 X) + rotY UV mapping so wind ripples align 100% seamlessly
    const dlx = (wx - cx) * cosY - (wz - cz) * sinY;
    const dlz = (wx - cx) * sinY + (wz - cz) * cosY;
    trUv.setXY(i, dlx / sx + 0.5, 0.5 - dlz / sz);

    // Sun-raked ochre-umber trough shading inside the wheel ruts & boot scuffs + crisp sunlit rim & ripple lift
    const troughShade = (rutTrough * 0.26 + bootScuff * 0.16) * mask * driftFade;
    const rimLift = rutRim * 0.065 * mask * driftFade;
    const rippleCrest = Math.max(0, approachRipple) * 0.048 * mask;
    const rippleTrough = Math.max(0, -approachRipple) * 0.062 * mask;
    const [fr, fg, fb] = evalCliffFootShade(wx, wz);
    const rCol = Math.min(1, 1.0 - troughShade * 0.88 - rippleTrough * 0.85 + rimLift + rippleCrest) * fr;
    const gCol = Math.min(1, 1.0 - troughShade * 1.04 - rippleTrough * 1.02 + rimLift * 0.85 + rippleCrest * 0.86) * fg;
    const bCol = Math.min(1, 1.0 - troughShade * 1.18 - rippleTrough * 1.18 + rimLift * 0.65 + rippleCrest * 0.64) * fb;
    trCol[i * 3] = rCol;
    trCol[i * 3 + 1] = gCol;
    trCol[i * 3 + 2] = bCol;
  }
  trailPlane.setAttribute('color', new THREE.BufferAttribute(trCol, 3));
  trailPlane.computeVertexNormals();

  // Sunlit wind-rippled desert sand approach apron carrying crisp wind-blown sand-ripple micro-relief
  // across the wide canyon-mouth threshold (z ≈ 28..42) where distant texture mipmaps otherwise smooth out
  const apronW = 15.6;
  const apronL = 14.8;
  const apronCx = 10.2;
  const apronCz = 35.8;
  const apronPlane = new THREE.PlaneGeometry(apronW, apronL, 18, 36);
  apronPlane.rotateX(-Math.PI / 2);
  const apPos = apronPlane.attributes.position as THREE.BufferAttribute;
  const apUv = apronPlane.attributes.uv as THREE.BufferAttribute;
  const apCol = new Float32Array(apPos.count * 3);
  for (let i = 0; i < apPos.count; i++) {
    const lx = apPos.getX(i);
    const lz = apPos.getZ(i);
    const uNorm = (lx + apronW * 0.5) / apronW;
    const vNorm = (lz + apronL * 0.5) / apronL;
    const wx = apronCx + lx * cosY + lz * sinY;
    const wz = apronCz - lx * sinY + lz * cosY;
    const baseSandY = evalSandHeightOffset(wx, wz);

    // Feather invisibly to base sand around all 4 edges
    const edgeFade =
      smoothstep(0.0, 0.20, uNorm) *
      smoothstep(1.0, 0.80, uNorm) *
      smoothstep(0.0, 0.16, vNorm) *
      smoothstep(1.0, 0.84, vNorm);

    // Natural asymmetric wind-blown desert ripples (~0.76 m wavelength with gentle lateral drift & harmonic)
    const drift = Math.sin(lx * 0.55 + lz * 0.18 + phaseA) * 1.15 + Math.cos(lx * 1.15 - phaseB) * 0.45;
    const phase = lz * 8.2 + lx * 0.9 + drift;
    // Asymmetric windward slope / steeper lee trough (characteristic of real aeolian sand ripples)
    const ripple = Math.sin(phase) * 0.78 + Math.sin(phase * 2.0 - 0.55) * 0.22;
    const yLift = -0.003 + edgeFade * (0.009 + ripple * 0.017);
    apPos.setXYZ(i, wx, baseSandY + yLift, wz);

    // Exact world-space sand UV so procedural grain aligns 100% seamlessly
    const dlx = (wx - cx) * cosY - (wz - cz) * sinY;
    const dlz = (wx - cx) * sinY + (wz - cz) * cosY;
    apUv.setXY(i, dlx / sx + 0.5, 0.5 - dlz / sz);

    // Sun-raked golden crest highlight + warm ochre lee-trough shading
    const crestLift = Math.max(0, ripple) * 0.068 * edgeFade;
    const troughDrop = Math.max(0, -ripple) * 0.095 * edgeFade;
    const [fr, fg, fb] = evalCliffFootShade(wx, wz);
    apCol[i * 3] = Math.min(1.04, (1.0 - troughDrop * 0.86 + crestLift) * fr);
    apCol[i * 3 + 1] = Math.min(1.02, (1.0 - troughDrop * 1.04 + crestLift * 0.88) * fg);
    apCol[i * 3 + 2] = Math.min(1.0, (1.0 - troughDrop * 1.22 + crestLift * 0.65) * fb);
  }
  apronPlane.setAttribute('color', new THREE.BufferAttribute(apCol, 3));
  apronPlane.computeVertexNormals();

  const sandParts: GeometryPart[] = [
    {
      geometry: plane,
      matrix: makeTransform(cx, CAMP_BOUNDS.floorLevel, cz, 0, rotY, 0),
    },
    // Solid slab skirt underneath so the ground has thickness matching layout.json (0.3 m)
    {
      geometry: new THREE.BoxGeometry(sx, sy, sz),
      matrix: makeTransform(cx, cy - 0.01, cz, 0, rotY, 0),
    },
    {
      geometry: apronPlane,
      matrix: makeTransform(0, CAMP_BOUNDS.floorLevel, 0),
    },
    {
      geometry: trailPlane,
      matrix: makeTransform(0, CAMP_BOUNDS.floorLevel, 0),
    },
  ];
  // Small organic heaped desert sand skirts banked around each of the 6 angled tent pegs so the tent reads anchored
  {
    const [tx, , tz] = CAMP_TENT.centre;
    const [tw, , td] = CAMP_TENT.size;
    const tYaw = CAMP_TENT.turnYDeg * DEG2RAD;
    const cosY = Math.cos(tYaw);
    const sinY = Math.sin(tYaw);
    const guyZ = [-td * 0.5 + 0.12, 0, td * 0.5 - 0.12];
    for (const xSign of [-1, 1]) {
      for (const gz of guyZ) {
        const lx = xSign * (tw * 0.5 + 0.88);
        const px = tx + lx * cosY + gz * sinY;
        const pz = tz - lx * sinY + gz * cosY;
        const py = CAMP_BOUNDS.floorLevel + evalSandHeightOffset(px, pz) - 0.005;
        // Wind-scoured sand dimple cradling each peg base, rimmed by a low leeward drift lip
        // (feathers seamlessly to -0.006 m below the ground plane at the outer edge; 0 extra draw calls)
        const moundRadius = 0.195;
        const mound = new THREE.PlaneGeometry(moundRadius * 2, moundRadius * 2, 8, 8);
        mound.rotateX(-Math.PI / 2);
        const mp = mound.attributes.position as THREE.BufferAttribute;
        const mUv = mound.attributes.uv as THREE.BufferAttribute;
        const mCols = new Float32Array(mp.count * 3);
        for (let i = 0; i < mp.count; i++) {
          const mx = mp.getX(i);
          const mz = mp.getZ(i);
          const ang = Math.atan2(mz, mx);
          const drift = 1.0 + 0.20 * Math.sin(ang * 2.0 + px * 2.7);
          const r = Math.min(1.0, Math.hypot(mx, mz) / (moundRadius * drift));
          // Outer bell envelope + wind-scoured concave dimple pocket around peg shaft (r < 0.36)
          const bell = (1 - r * r) * (1 - r * r);
          const dimple = Math.exp(-Math.pow(r / 0.28, 2));
          const leeLip = Math.exp(-Math.pow((r - 0.46) / 0.22, 2)) * (0.82 + 0.28 * Math.cos(ang - 0.55));
          const my = leeLip * 0.030 - dimple * 0.022 - (1 - bell) * 0.006;
          mp.setXYZ(i, mx, my, mz);
          // Warm shadowed ochre-umber AO inside the scoured dimple pocket, sunlit lip highlight, seamless outer fade
          const ao = 1.0 - dimple * 0.42;
          const lipLift = leeLip * 0.05;
          mCols[i * 3] = Math.min(1.06, ao * 1.0 + lipLift);
          mCols[i * 3 + 1] = Math.min(1.04, ao * (0.94 + (1 - dimple) * 0.06) + lipLift * 0.85);
          mCols[i * 3 + 2] = Math.min(1.0, ao * (0.84 + (1 - dimple) * 0.16) + lipLift * 0.55);
          // Match world sand UV scale so ripple grain matches surrounding desert sand
          const wx = px + mx * cosY + mz * sinY;
          const wz = pz - mx * sinY + mz * cosY;
          mUv.setXY(i, (wx - (cx - sx * 0.5)) / sx, (wz - (cz - sz * 0.5)) / sz);
        }
        mound.setAttribute('color', new THREE.BufferAttribute(mCols, 3));
        mound.computeVertexNormals();
        sandParts.push({
          geometry: mound,
          matrix: makeTransform(px, py, pz, 0, tYaw, 0),
        });
      }
    }
  }

  // Helper: seamless elliptical wind-banked sand collar/drift with vertex-color contact AO merged into terrain (0 extra draw calls)
  const addSandBank = (
    px: number,
    pz: number,
    radiusX: number,
    radiusZ: number,
    peakHeight: number,
    yawRad: number,
    sunShade = 0.92,
    segs = 6,
  ): void => {
    const bCosY = Math.cos(yawRad);
    const bSinY = Math.sin(yawRad);
    const bank = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2, segs, segs);
    bank.rotateX(-Math.PI / 2);
    const bp = bank.attributes.position as THREE.BufferAttribute;
    const bUv = bank.attributes.uv as THREE.BufferAttribute;
    const bCol = new Float32Array(bp.count * 3);
    const baseY = CAMP_BOUNDS.floorLevel + evalSandHeightOffset(px, pz) - 0.004;
    for (let i = 0; i < bp.count; i++) {
      const mx = bp.getX(i);
      const mz = bp.getZ(i);
      const ang = Math.atan2(mz / radiusZ, mx / radiusX);
      const drift = 1.0 + 0.14 * Math.sin(ang * 2.0 + px * 2.3 + pz * 1.7);
      const r = Math.min(1.0, Math.hypot(mx / (radiusX * drift), mz / (radiusZ * drift)));
      const bell = (1 - r * r) * (1 - r * r);
      const wx = px + mx * bCosY + mz * bSinY;
      const wz = pz - mx * bSinY + mz * bCosY;
      // Follow local sand slope so outer skirts tuck cleanly -0.006 m beneath the sand plane
      const slopeDelta = evalSandHeightOffset(wx, wz) - evalSandHeightOffset(px, pz);
      const my = slopeDelta + bell * peakHeight - (1 - bell) * 0.006;
      bp.setXYZ(i, mx, my, mz);
      // Match rotated base sand plane UV mapping so wind ripples align 100% seamlessly
      const dlx = (wx - cx) * cosY - (wz - cz) * sinY;
      const dlz = (wx - cx) * sinY + (wz - cz) * cosY;
      bUv.setXY(i, dlx / sx + 0.5, 0.5 - dlz / sz);
      // Match underlying cliff-foot shadow gradient so outer skirts feather seamlessly into the surrounding sand plane
      const [cr, cg, cb] = evalCliffFootShade(wx, wz);
      const bankShade = 1.0 - bell * (1.0 - sunShade * 0.78);
      bCol[i * 3] = Math.min(1, cr * bankShade);
      bCol[i * 3 + 1] = Math.min(1, cg * bankShade * (1.0 - bell * 0.04));
      bCol[i * 3 + 2] = Math.min(1, cb * bankShade * (1.0 - bell * 0.08));
    }
    bank.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
    bank.computeVertexNormals();
    sandParts.push({
      geometry: bank,
      matrix: makeTransform(px, baseY, pz, 0, yawRad, 0),
    });
  };

  // Sand banking around sunlit tent corner poles (guy-rope stakes already banked above; interior/shadowed poles stay flush beneath groundShadowMesh)
  {
    const [tx, , tz] = CAMP_TENT.centre;
    const [tw, , td] = CAMP_TENT.size;
    const tYaw = CAMP_TENT.turnYDeg * DEG2RAD;
    const cosY = Math.cos(tYaw);
    const sinY = Math.sin(tYaw);
    const tentPoleLocals: readonly (readonly [number, number, number, number, number])[] = [
      // [lx, lz, radius, peakHeight, sunShade]
      [tw * 0.5 - 0.02, -td * 0.5 + 0.02, 0.18, 0.032, 0.94],
      [tw * 0.5 - 0.02, td * 0.5 - 0.02, 0.18, 0.034, 0.95],
      // Leaning expedition shovel blade sand heap
      [tw * 0.5 + 0.15, td * 0.5 - 0.82, 0.15, 0.028, 0.94],
    ];
    for (const [lx, lz, rad, peak, shade] of tentPoleLocals) {
      const px = tx + lx * cosY + lz * sinY;
      const pz = tz - lx * sinY + lz * cosY;
      addSandBank(px, pz, rad, rad, peak, tYaw, shade, 6);
    }
    // Wind-drifted sand banking along the rear tent gable hem & rear center pole so the lower canvas skirt beds naturally into the desert floor
    const rearHemDrifts: readonly (readonly [number, number, number, number, number, number])[] = [
      // [lx, lz, rx, rz, peakHeight, sunShade]
      [-tw * 0.34, -td * 0.5 - 0.05, 0.74, 0.28, 0.068, 0.90],
      [0.02, -td * 0.5 - 0.06, 0.64, 0.32, 0.080, 0.92],
      [tw * 0.32, -td * 0.5 - 0.05, 0.74, 0.29, 0.066, 0.94],
      [tw * 0.48, -td * 0.5 - 0.02, 0.36, 0.30, 0.052, 0.95],
    ];
    for (const [lx, lz, rx, rz, peak, shade] of rearHemDrifts) {
      const px = tx + lx * cosY + lz * sinY;
      const pz = tz - lx * sinY + lz * cosY;
      addSandBank(px, pz, rx, rz, peak, tYaw, shade, 7);
    }
    // Wind-drifted sand banking along the sunlit right side canvas hem (between front corner, shovel & stacked crates)
    const sideHemDrifts: readonly (readonly [number, number, number, number, number, number])[] = [
      // [lx, lz, rx, rz, peakHeight, sunShade]
      [tw * 0.5 + 0.05, td * 0.28, 0.26, 0.72, 0.058, 0.94],
      [tw * 0.5 + 0.06, -td * 0.04, 0.28, 0.78, 0.066, 0.93],
      [tw * 0.5 + 0.05, -td * 0.34, 0.26, 0.68, 0.056, 0.92],
    ];
    for (const [lx, lz, rx, rz, peak, shade] of sideHemDrifts) {
      const px = tx + lx * cosY + lz * sinY;
      const pz = tz - lx * sinY + lz * cosY;
      addSandBank(px, pz, rx, rz, peak, tYaw, shade, 7);
    }
  }

  // Sand collars banked around the map table's sunlit right-end X-trestle feet (shadow-side feet grounded cleanly by groundShadowMesh)
  {
    const [mx, , mz] = CAMP_MAP_TABLE.centre;
    const [mw, , md] = CAMP_MAP_TABLE.size;
    const mYaw = CAMP_MAP_TABLE.turnYDeg * DEG2RAD;
    const cosY = Math.cos(mYaw);
    const sinY = Math.sin(mYaw);
    for (const footSign of [-1, 1]) {
      const lx = mw * 0.20 + footSign * 0.12;
      const px = mx + lx * cosY;
      const pz = mz - lx * sinY;
      addSandBank(px, pz, 0.11, md * 0.30, 0.022, mYaw, 0.88, 6);
    }
  }

  // Wind-drifted sand banking hugging the sunlit windward outer lower planks of the open crate & closed crates
  {
    const crateSpecs: readonly BoxSolidSpec[] = [CAMP_OPEN_CRATE, ...CAMP_CLOSED_CRATES];
    const shDirX = -0.82;
    const shDirZ = 0.57;
    for (const crate of crateSpecs) {
      const [bx, , bz] = crate.centre;
      const [bw, , bd] = crate.size;
      const bYaw = crate.turnYDeg * DEG2RAD;
      const cosY = Math.cos(bYaw);
      const sinY = Math.sin(bYaw);
      const isOpen = crate.id === CAMP_OPEN_CRATE.id;
      const peak = isOpen ? 0.030 : 0.036;
      const sideDrifts: readonly (readonly [number, number, number, number])[] = [
        [0, bd * 0.5 + 0.04, bw * 0.50, 0.135],
        [0, -(bd * 0.5 + 0.04), bw * 0.50, 0.135],
        [bw * 0.5 + 0.04, 0, 0.135, bd * 0.52],
        [-(bw * 0.5 + 0.04), 0, 0.135, bd * 0.52],
      ];
      for (const [lx, lz, rx, rz] of sideDrifts) {
        const dx = lx * cosY + lz * sinY;
        const dz = -lx * sinY + lz * cosY;
        const len = Math.hypot(dx, dz) || 1;
        const shadowDot = (dx * shDirX + dz * shDirZ) / len;
        // Only raise 3D sand drifts on sunlit/grazing sides so shadow-side groundShadowMesh never clips a mound
        if (shadowDot > 0.10) continue;
        const px = bx + dx;
        const pz = bz + dz;
        const shade = shadowDot > -0.25 ? 0.84 : 0.96;
        addSandBank(px, pz, rx, rz, peak, bYaw, shade, 6);
      }
    }
  }
  // Wind-drifted sand collars seating the two expedition metal water cans into the camp basin (0 extra draw calls)
  {
    const [cxCan, , czCan] = CAMP_METAL_CANS.centre;
    const cYaw = CAMP_METAL_CANS.turnYDeg * DEG2RAD;
    const cosY = Math.cos(cYaw);
    const sinY = Math.sin(cYaw);
    const canDrifts: readonly (readonly [number, number, number, number, number, number])[] = [
      // [lx, lz, rx, rz, peakHeight, sunShade] — offset slightly toward sunlit windward face so shadow side stays flush
      [-0.145, 0.014, 0.195, 0.180, 0.032, 0.92],
      [0.168, -0.032, 0.205, 0.185, 0.034, 0.94],
    ];
    for (const [lx, lz, rx, rz, peak, shade] of canDrifts) {
      const px = cxCan + lx * cosY + lz * sinY;
      const pz = czCan - lx * sinY + lz * cosY;
      addSandBank(px, pz, rx, rz, peak, cYaw, shade, 6);
    }
  }
  // Wind-banked sand aprons hugging the camp-facing toes of the canyon-mouth cliff talus boulders (camp-back-rough & 02-camp-fwd-rough)
  const talusSandDrifts: readonly (readonly [number, number, number, number, number, number, number])[] = [
    // [px, pz, rx, rz, peakHeight, yawRad, sunShade]
    [-1.15, 34.45, 2.55, 1.48, 0.14, 0.52, 0.88],
    [-4.95, 36.85, 2.15, 1.28, 0.12, 0.44, 0.90],
    [-8.15, 39.25, 2.65, 1.48, 0.14, 0.36, 0.90],
    [7.85, 27.95, 1.85, 1.18, 0.11, -0.45, 0.88],
    [10.25, 26.05, 2.45, 1.38, 0.13, -0.38, 0.89],
  ];
  for (const [px, pz, rx, rz, peak, yaw, shade] of talusSandDrifts) {
    addSandBank(px, pz, rx, rz, peak, yaw, shade, 7);
  }
  const sand = mergeGeometryParts(sandParts);

  // Projected sunset ground shadow + contact AO mesh conforming to the sand surface across CAMP_SHADOW_BOUNDS
  const shW = CAMP_SHADOW_BOUNDS.maxX - CAMP_SHADOW_BOUNDS.minX;
  const shD = CAMP_SHADOW_BOUNDS.maxZ - CAMP_SHADOW_BOUNDS.minZ;
  const shCx = (CAMP_SHADOW_BOUNDS.minX + CAMP_SHADOW_BOUNDS.maxX) * 0.5;
  const shCz = (CAMP_SHADOW_BOUNDS.minZ + CAMP_SHADOW_BOUNDS.maxZ) * 0.5;
  const shadowPlane = new THREE.PlaneGeometry(shW, shD, 12, 12);
  shadowPlane.rotateX(-Math.PI / 2);
  // Align UVs directly to (u=(x-minX)/shW, v=(z-minZ)/shD) matching buildCampGroundShadowMap
  const shPos = shadowPlane.attributes.position as THREE.BufferAttribute;
  const shUv = shadowPlane.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < shPos.count; i++) {
    const wx = shPos.getX(i) + shCx;
    const wz = shPos.getZ(i) + shCz;
    shPos.setY(i, evalSandHeightOffset(wx, wz) + 0.014);
    shUv.setXY(i, (wx - CAMP_SHADOW_BOUNDS.minX) / shW, (wz - CAMP_SHADOW_BOUNDS.minZ) / shD);
  }
  shadowPlane.computeVertexNormals();
  const groundShadow = mergeGeometryParts([
    {
      geometry: shadowPlane,
      matrix: makeTransform(shCx, CAMP_BOUNDS.floorLevel, shCz),
    },
  ]);

  // Partially wind-buried flat sandstone chips & desert gravel clusters (S01 natural wind-scoured patches)
  const pebbleStream = rng.stream('camp-pebbles');
  const pebbleParts: GeometryPart[] = [];
  const chipCount = Math.floor(cfg.pebbleCount * 1.45);

  // Wind-scoured gravel cluster centres around map table shadow, foreground right-of-crate, and camp apron
  const gravelClusters: ReadonlyArray<readonly [number, number, number]> = [
    [23.75, 53.35, 1.05], // beneath & beside map table shadow
    [23.95, 54.95, 0.95], // foreground right-of-crate wind-scoured patch
    [22.85, 54.45, 0.72], // just right of open supply crate
    [21.45, 54.85, 0.78], // near-left foreground edge of crate
    [22.15, 51.85, 1.15], // midground apron between crates and map table
  ];

  // Desert sandstone / limestone / desert-varnish palette (linear RGB)
  const chipPalette: ReadonlyArray<readonly [number, number, number]> = [
    [0.24, 0.17, 0.13], // weathered desert taupe-sandstone
    [0.36, 0.27, 0.20], // sun-baked dusty buff sandstone
    [0.48, 0.39, 0.30], // bleached pale desert limestone
    [0.13, 0.10, 0.08], // dark manganese desert-varnish chert
  ];

  for (let i = 0; i < chipCount; i++) {
    let px: number;
    let pz: number;
    if (i < Math.floor(chipCount * 0.65)) {
      const [clX, clZ, clR] = gravelClusters[i % gravelClusters.length];
      const ang = pebbleStream.range(0, Math.PI * 2);
      // Bias toward cluster core for natural wind-sorted gravel streaks
      const dist = Math.pow(pebbleStream.range(0, 1), 0.72) * clR;
      px = clX + Math.cos(ang) * dist;
      pz = clZ + Math.sin(ang) * dist;
    } else {
      const angle = pebbleStream.range(0, Math.PI * 2);
      const radius = pebbleStream.range(2.2, 11.2);
      px = 21.0 + Math.cos(angle) * radius;
      pz = 52.5 + Math.sin(angle) * radius;
    }

    const isSlab = pebbleStream.range(0, 1) > 0.75;
    const rx = isSlab ? pebbleStream.range(0.036, 0.062) : pebbleStream.range(0.015, 0.036);
    const ry = isSlab ? pebbleStream.range(0.013, 0.020) : pebbleStream.range(0.009, 0.015);
    const rz = rx * pebbleStream.range(0.62, 1.38);
    const yaw = pebbleStream.range(0, Math.PI * 2);
    const pitch = pebbleStream.range(-0.14, 0.14);
    const roll = pebbleStream.range(-0.14, 0.14);
    const chipPhase = pebbleStream.range(0, Math.PI * 2);
    const toneIdx = Math.floor(pebbleStream.range(0, chipPalette.length)) % chipPalette.length;
    const [baseR, baseG, baseB] = chipPalette[toneIdx];
    const shadeJitter = pebbleStream.range(0.88, 1.12);

    const chipGeo = new THREE.IcosahedronGeometry(1, 0);
    const cPos = chipGeo.attributes.position as THREE.BufferAttribute;
    const cColors = new Float32Array(cPos.count * 3);
    for (let v = 0; v < cPos.count; v++) {
      let vx = cPos.getX(v);
      let vy = cPos.getY(v);
      let vz = cPos.getZ(v);

      // Irregular wind-chipped sandstone flake profile with a flattened weathered upper face
      const edgeWarp = 1.0 + Math.sin(vx * 3.1 + chipPhase) * 0.16 + Math.cos(vz * 2.8 - chipPhase) * 0.14;
      vx *= edgeWarp;
      vz *= edgeWarp;
      if (vy > 0.32) {
        vy = 0.32 + (vy - 0.32) * 0.42;
      } else if (vy < -0.25) {
        vy *= 0.85;
      }
      cPos.setXYZ(v, vx, vy, vz);

      // Blend buried lower edges toward warm golden camp sand (linear RGB) so chips sit naturally embedded
      const sandBlend = smoothstep(0.24, -0.45, vy) * 0.62;
      const topSun = smoothstep(0.1, 0.55, vy) * 0.05;
      const cr = Math.min(1, baseR * shadeJitter + topSun);
      const cg = Math.min(1, baseG * shadeJitter + topSun * 0.85);
      const cb = Math.min(1, baseB * shadeJitter + topSun * 0.65);
      cColors[v * 3] = cr * (1 - sandBlend) + 0.58 * sandBlend;
      cColors[v * 3 + 1] = cg * (1 - sandBlend) + 0.40 * sandBlend;
      cColors[v * 3 + 2] = cb * (1 - sandBlend) + 0.21 * sandBlend;
    }
    chipGeo.setAttribute('color', new THREE.BufferAttribute(cColors, 3));
    chipGeo.computeVertexNormals();

    // Sample exact sand height and wind-bury the lower half beneath the sand & groundShadow plane (+0.014)
    // so only the weathered flat sandstone crest (4-14 mm) emerges naturally from the sand
    const sandY = CAMP_BOUNDS.floorLevel + evalSandHeightOffset(px, pz);
    const embedY = sandY + 0.014 - ry * pebbleStream.range(0.18, 0.38);

    pebbleParts.push({
      geometry: chipGeo,
      matrix: makeTransform(px, embedY, pz, pitch, yaw, roll, rx, ry, rz),
    });
  }

  // Fine wind-sorted desert gravel & sandstone grit hugging the foreground open crate perimeter
  // (merged into existing camp_desert_pebbles batch; 0 added draw calls, ultra-light 8-tri octahedra)
  const fineCount = tier === 'film' ? 110 : tier === 'preview' ? 80 : 48;
  const crateCx = CAMP_OPEN_CRATE.centre[0];
  const crateCz = CAMP_OPEN_CRATE.centre[2];
  const crateRad = CAMP_OPEN_CRATE.turnYDeg * DEG2RAD;
  const crateCos = Math.cos(-crateRad);
  const crateSin = Math.sin(-crateRad);
  for (let i = 0; i < fineCount; i++) {
    // Biased elliptical scatter hugging the crate apron & sunlit sand ripples around the crate base
    const ang = pebbleStream.range(0, Math.PI * 2);
    const dist = 0.56 + Math.pow(pebbleStream.range(0, 1), 0.78) * 1.48;
    const gx = crateCx + Math.cos(ang) * dist;
    const gz = crateCz + Math.sin(ang) * dist;

    // Skip anything inside the open crate footprint (+7 cm clearance)
    const dx = gx - crateCx;
    const dz = gz - crateCz;
    const lx = dx * crateCos - dz * crateSin;
    const lz = dx * crateSin + dz * crateCos;
    if (Math.abs(lx) < 0.62 && Math.abs(lz) < 0.37) continue;

    const rx = pebbleStream.range(0.008, 0.023);
    const ry = pebbleStream.range(0.005, 0.011);
    const rz = rx * pebbleStream.range(0.65, 1.35);
    const yaw = pebbleStream.range(0, Math.PI * 2);
    const pitch = pebbleStream.range(-0.18, 0.18);
    const roll = pebbleStream.range(-0.18, 0.18);
    const toneIdx = Math.floor(pebbleStream.range(0, chipPalette.length)) % chipPalette.length;
    const [baseR, baseG, baseB] = chipPalette[toneIdx];
    const shadeJitter = pebbleStream.range(0.86, 1.14);

    const gritGeo = new THREE.OctahedronGeometry(1, 0);
    const gPos = gritGeo.attributes.position as THREE.BufferAttribute;
    const gColors = new Float32Array(gPos.count * 3);
    for (let v = 0; v < gPos.count; v++) {
      const vy = gPos.getY(v);
      const sandBlend = smoothstep(0.20, -0.45, vy) * 0.58;
      const topSun = smoothstep(0.15, 0.65, vy) * 0.06;
      const cr = Math.min(1, baseR * shadeJitter + topSun);
      const cg = Math.min(1, baseG * shadeJitter + topSun * 0.85);
      const cb = Math.min(1, baseB * shadeJitter + topSun * 0.65);
      gColors[v * 3] = cr * (1 - sandBlend) + 0.58 * sandBlend;
      gColors[v * 3 + 1] = cg * (1 - sandBlend) + 0.40 * sandBlend;
      gColors[v * 3 + 2] = cb * (1 - sandBlend) + 0.21 * sandBlend;
    }
    gritGeo.setAttribute('color', new THREE.BufferAttribute(gColors, 3));
    gritGeo.computeVertexNormals();

    const sandY = CAMP_BOUNDS.floorLevel + evalSandHeightOffset(gx, gz);
    const embedY = sandY + 0.014 - ry * pebbleStream.range(0.12, 0.34);

    pebbleParts.push({
      geometry: gritGeo,
      matrix: makeTransform(gx, embedY, gz, pitch, yaw, roll, rx, ry, rz),
    });
  }

  // Weathered desert gravel, sandstone flakes & cobble scree along both flanks of the canyon-mouth approach
  // between the foreground ripples and the canyon mouth (camp-back-rough; merged into camp_desert_pebbles, 0 extra draw calls)
  const corridorPatches: ReadonlyArray<readonly [number, number, number, number]> = [
    [16.8, 45.2, 1.45, 14], // near-foreground left-of-trail talus edge
    [14.5, 43.4, 1.65, 18], // near-mid left wind-scoured patch beside trail
    [15.8, 41.0, 1.60, 14], // near-mid right dune-toe scree
    [10.9, 40.4, 1.85, 20], // mid-left sand basin gravel scatter
    [12.8, 35.8, 1.70, 14], // mid-far right dune flank cobbles
    [8.2, 36.6, 1.65, 18],  // mid-far left approaching canyon mouth
    [6.6, 33.0, 1.45, 16],  // canyon-mouth washout scree & sandstone cobbles
    [-1.2, 34.8, 1.65, 16], // fallen sandstone scree hugging left canyon-mouth talus boulder
    [-4.8, 37.0, 1.55, 14], // weathered spall & cobbles around mid-left cliff-base boulder
    [8.2, 28.9, 1.45, 14],  // fallen sandstone scree around right canyon-mouth talus boulder
    [13.4, 38.4, 1.60, 14], // right dune-toe wind-scoured gravel pocket along approach
    [1.3, 34.4, 2.05, 18],  // wind-blown sandstone pebble scatter fanning out from front-left talus boulder toe
    [-2.8, 36.8, 2.25, 20], // fine gravel & cobble transition across the sand skirt below left cliff-foot boulders
    [-6.2, 39.4, 2.10, 16], // weathered sandstone spall hugging far-left cliff-foot boulder-to-sand transition
    [9.4, 28.6, 2.05, 16],  // wind-blown spall & pebbles along right canyon-mouth talus boulder toe
    [3.8, 33.0, 1.95, 14],  // fine wind-swept gravel wash across the canyon-mouth boulder threshold
  ];
  const corridorScale = tier === 'film' ? 1.35 : tier === 'preview' ? 1.15 : 1.0;
  for (const [patchX, patchZ, patchR, baseCount] of corridorPatches) {
    const count = Math.round(baseCount * corridorScale);
    for (let i = 0; i < count; i++) {
      const ang = pebbleStream.range(0, Math.PI * 2);
      const dist = Math.pow(pebbleStream.range(0, 1), 0.72) * patchR;
      const gx = patchX + Math.cos(ang) * dist * 1.25;
      const gz = patchZ + Math.sin(ang) * dist * 0.85;

      const isCobble = i % 3 === 0;
      const rx = isCobble ? pebbleStream.range(0.095, 0.195) : pebbleStream.range(0.036, 0.082);
      const ry = isCobble ? pebbleStream.range(0.032, 0.062) : pebbleStream.range(0.014, 0.028);
      const rz = rx * pebbleStream.range(0.60, 1.32);
      const yaw = pebbleStream.range(0, Math.PI * 2);
      const pitch = pebbleStream.range(-0.14, 0.14);
      const roll = pebbleStream.range(-0.14, 0.14);
      const chipPhase = pebbleStream.range(0, Math.PI * 2);
      const toneIdx = Math.floor(pebbleStream.range(0, chipPalette.length)) % chipPalette.length;
      const [baseR, baseG, baseB] = chipPalette[toneIdx];
      const shadeJitter = pebbleStream.range(0.82, 1.16);

      // Sculpted wind-eroded flat-topped sandstone cobbles (no pointy pyramid peaks)
      const chipGeo = isCobble
        ? new THREE.IcosahedronGeometry(1, 0)
        : new THREE.OctahedronGeometry(1, 0);
      const gPos = chipGeo.attributes.position as THREE.BufferAttribute;
      const gColors = new Float32Array(gPos.count * 3);
      for (let v = 0; v < gPos.count; v++) {
        let vx = gPos.getX(v);
        let vy = gPos.getY(v);
        let vz = gPos.getZ(v);
        const edgeWarp = 1.0 + Math.sin(vx * 3.0 + chipPhase) * 0.18 + Math.cos(vz * 2.7 - chipPhase) * 0.15;
        vx *= edgeWarp;
        vz *= edgeWarp;
        if (vy > 0.28) {
          vy = 0.28 + (vy - 0.28) * 0.34;
        } else if (vy < -0.25) {
          vy *= 0.85;
        }
        gPos.setXYZ(v, vx, vy, vz);

        const sandBlend = smoothstep(0.24, -0.45, vy) * 0.68;
        const topSun = smoothstep(0.08, 0.42, vy) * 0.16;
        const cr = Math.min(1, baseR * shadeJitter + topSun * 1.10);
        const cg = Math.min(1, baseG * shadeJitter + topSun * 0.96);
        const cb = Math.min(1, baseB * shadeJitter + topSun * 0.72);
        gColors[v * 3] = cr * (1 - sandBlend) + 0.62 * sandBlend;
        gColors[v * 3 + 1] = cg * (1 - sandBlend) + 0.45 * sandBlend;
        gColors[v * 3 + 2] = cb * (1 - sandBlend) + 0.25 * sandBlend;
      }
      chipGeo.setAttribute('color', new THREE.BufferAttribute(gColors, 3));
      chipGeo.computeVertexNormals();

      const sandY = CAMP_BOUNDS.floorLevel + evalSandHeightOffset(gx, gz);
      const embedY = sandY + 0.012 - ry * pebbleStream.range(0.15, 0.38);

      pebbleParts.push({
        geometry: chipGeo,
        matrix: makeTransform(gx, embedY, gz, pitch, yaw, roll, rx, ry, rz),
      });
    }
  }

  // Low half-buried weathered desert sandstone caprock slabs peeking from the dune flanks framing the canyon approach
  // (camp-back-rough foreground/midground depth; merged into camp_desert_pebbles, 0 extra draw calls)
  const caprockSlabs: ReadonlyArray<readonly [number, number, number, number, number, number, number]> = [
    // [x, z, rx, ry, rz, yaw, pitch]
    [13.2, 43.8, 0.56, 0.11, 0.34, 0.62, 0.08],   // near-left dune toe slab
    [10.4, 41.2, 0.68, 0.13, 0.40, 0.45, 0.06],   // mid-left dune flank outcrop
    [16.2, 41.6, 0.52, 0.10, 0.32, -0.48, -0.07], // near-right dune toe slab
    [13.6, 36.4, 0.64, 0.12, 0.38, -0.64, -0.06], // mid-right dune flank outcrop
    [7.8, 34.2, 0.58, 0.11, 0.36, 0.32, 0.05],    // far-left canyon approach bedrock lip
    [9.8, 31.8, 0.62, 0.12, 0.35, -0.36, -0.05],  // far-right canyon approach bedrock lip
  ];
  for (let sIdx = 0; sIdx < caprockSlabs.length; sIdx++) {
    const [sxPos, szPos, rx, ry, rz, yaw, pitch] = caprockSlabs[sIdx];
    const slabGeo = new THREE.IcosahedronGeometry(1, 1);
    const sPos = slabGeo.attributes.position as THREE.BufferAttribute;
    const sCols = new Float32Array(sPos.count * 3);
    const ph = sIdx * 1.9 + 0.4;
    for (let v = 0; v < sPos.count; v++) {
      let vx = sPos.getX(v);
      let vy = sPos.getY(v);
      let vz = sPos.getZ(v);
      const strata = 1.0 + Math.sin(vx * 2.8 + ph) * 0.16 + Math.cos(vz * 3.1 - ph) * 0.14;
      vx *= strata;
      vz *= strata;
      // Wind-planed desert sandstone caprock crown with weathered sedimentary micro-facets & stepped bedding ledge
      const facetWave =
        Math.sin(vx * 4.4 + vz * 2.9 + ph) * 0.048 +
        Math.cos(vx * 7.2 - vz * 5.6 + ph * 1.4) * 0.024;
      if (vy > 0.22) {
        vy = 0.22 + (vy - 0.22) * 0.26 + facetWave;
      }
      sPos.setXYZ(v, vx, vy, vz);
      // Layered sun-baked desert sandstone bedrock with bright buff wind-planed crown, terracotta strata & buried sand collar
      const sandBlend = smoothstep(0.08, -0.40, vy) * 0.76;
      const sunCrown = smoothstep(0.10, 0.36, vy) * (0.24 + Math.max(0, facetWave) * 2.2);
      const varnishHollow = Math.max(0, -facetWave) * 2.4;
      const strataVein = (Math.sin(vx * 5.2 + vz * 3.7 + ph) * 0.5 + 0.5) * 0.16;
      const ledgeDark = Math.exp(-Math.pow((vy - 0.06) / 0.085, 2)) * 0.24;
      const rockR = 0.40 + strataVein + sunCrown * 1.10 - ledgeDark - varnishHollow * 0.11;
      const rockG = 0.23 + strataVein * 0.72 + sunCrown * 0.92 - ledgeDark * 0.82 - varnishHollow * 0.09;
      const rockB = 0.125 + strataVein * 0.48 + sunCrown * 0.66 - ledgeDark * 0.56 - varnishHollow * 0.06;
      sCols[v * 3] = Math.max(0.05, Math.min(1, rockR * (1 - sandBlend) + 0.60 * sandBlend));
      sCols[v * 3 + 1] = Math.max(0.04, Math.min(1, rockG * (1 - sandBlend) + 0.43 * sandBlend));
      sCols[v * 3 + 2] = Math.max(0.02, Math.min(1, rockB * (1 - sandBlend) + 0.23 * sandBlend));
    }
    slabGeo.setAttribute('color', new THREE.BufferAttribute(sCols, 3));
    slabGeo.computeVertexNormals();
    const sandY = CAMP_BOUNDS.floorLevel + evalSandHeightOffset(sxPos, szPos);
    pebbleParts.push({
      geometry: slabGeo,
      matrix: makeTransform(sxPos, sandY - ry * 0.22, szPos, pitch, yaw, 0, rx, ry, rz),
    });
  }

  const pebbles = mergeGeometryParts(pebbleParts);

  return { sand, groundShadow, pebbles };
}

export interface CanyonCliffsOptions {
  readonly nightLowDetail?: boolean;
}

/**
 * Builds the 6 red layered sandstone cliff masses framing the canyon mouth and tomb approach.
 * Displaces faces with horizontal sedimentary strata while keeping the canyon gap at [4.589, 6.3, 28.553] clear.
 */
export function buildCanyonCliffsGeometry(
  tier: CampTier,
  rng: SeededRandom,
  options?: CanyonCliffsOptions,
): THREE.BufferGeometry {
  const cfg = CAMP_TIER_CONFIG[tier];
  const nightLowDetail = options?.nightLowDetail === true;
  const stream = rng.stream('camp-cliffs');
  const parts: GeometryPart[] = [];

  for (let c = 0; c < CAMP_CLIFFS.length; c++) {
    const spec: BoxSolidSpec = CAMP_CLIFFS[c];
    const [sx, sy, sz] = spec.size;
    const [cx, , cz] = spec.centre;
    const phase = stream.range(0, Math.PI * 2);

    const isVisibleMouthCliff = spec.id === 'cliff_bent_left' || spec.id === 'cliff_bent_right';
    const isInteriorGorgeCliff =
      spec.id === 'cliff_bend_fill_1' ||
      spec.id === 'cliff_bend_fill_2' ||
      spec.id === 'cliff_straight_left' ||
      spec.id === 'cliff_straight_right';
    const isBendFillCliff = spec.id === 'cliff_bend_fill_1' || spec.id === 'cliff_bend_fill_2';
    // Keep canyon mouth cliffs at S01 proportions (~14.5-15m tall, stepping down in craggy terraces on far upper-right)
    // while keeping cliff_bend_fill_1's central massif >20m behind the bend so layout bounds remain satisfied.
    const effSy = isVisibleMouthCliff
      ? 14.8
      : spec.id === 'cliff_straight_right'
        ? 13.8
        : spec.id === 'cliff_straight_left'
          ? 16.5
          : spec.id === 'cliff_bend_fill_1'
            ? 23.1
            : spec.id === 'cliff_bend_fill_2'
              ? 14.4
              : sy;
    const effCy = CAMP_BOUNDS.floorLevel + effSy * 0.5;

    // Keep cliff_bent_left at full detail in nightLowDetail because its upper face is directly
    // visible through the canyon slit when nightBlend crosses 0.99 (prevents any cliff-swap pop).
    const useLowDetail = nightLowDetail && spec.id !== 'cliff_bent_left';
    const segX = useLowDetail
      ? isVisibleMouthCliff
        ? 8
        : 2
      : isVisibleMouthCliff
        ? tier === 'film'
          ? 40
          : 32
        : isBendFillCliff
          ? tier === 'film'
            ? 20
            : 16
          : Math.max(6, Math.round((sx / 12) * cfg.cliffSubdiv * 0.5));
    const segY = useLowDetail
      ? isVisibleMouthCliff
        ? 5
        : 2
      : isVisibleMouthCliff
        ? tier === 'film'
          ? 24
          : 18
        : Math.max(10, cfg.cliffSubdiv + 6);
    const segZ = useLowDetail
      ? isVisibleMouthCliff
        ? 4
        : 2
      : isVisibleMouthCliff
        ? tier === 'film'
          ? 12
          : 10
        : isBendFillCliff
          ? 6
          : tier === 'film'
            ? Math.max(4, Math.round((sz / 10) * cfg.cliffSubdiv * 0.5))
            : 3;

    const box = new THREE.BoxGeometry(sx, effSy, sz, segX, segY, segZ);
    const pos = box.attributes.position as THREE.BufferAttribute;
    const origNorm = box.attributes.normal as THREE.BufferAttribute;
    const uvAttr = box.attributes.uv as THREE.BufferAttribute;
    const colArr = new Float32Array(pos.count * 3);
    // Keep uniform 1:1 metric box UVs (18.5 m per 1.0 UV) on the near mouth walls so horizontal
    // strata are unstretched with high texel density and no visible tile repeat.
    const nearWallUvSpan = 18.5;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const onx = origNorm.getX(i);
      const onz = origNorm.getZ(i);

      // Normalize height in [0, 1] from base (-effSy/2) to summit (+effSy/2)
      const hNorm = (y + effSy * 0.5) / effSy;
      const uAlong = (x + sx * 0.5) / sx; // 0 = local -X end, 1 = local +X end

      // Monumental vertical sandstone buttress pillars & fractured desert rock ribs (S01 Petra/Wadi Rum style)
      const pillarA = Math.sin(x * 0.42 + Math.sin(y * 0.14 + phase) * 0.55 + phase) * 0.5 + 0.5;
      const pillarB = Math.sin(x * 0.88 - y * 0.09 + z * 0.24 + phase * 1.7) * 0.5 + 0.5;
      const diagFacet = Math.sin(x * 1.45 + y * 0.48 - z * 0.36 + phase * 2.3) * 0.5 + 0.5;
      const buttress = pillarA * 0.52 + pillarB * 0.32 + diagFacet * 0.16;

      // Irregular non-periodic terraced sedimentary strata shelves warped along the cliff face
      const strataWarp =
        Math.sin(x * 0.17 + phase) * 0.045 +
        Math.cos(x * 0.41 - z * 0.23 + phase) * 0.025;
      const hWarped = hNorm + strataWarp;
      const shelfA = Math.sin(hWarped * 7.5 * Math.PI + Math.sin(hWarped * 3.2 * Math.PI) * 0.9) * 0.5 + 0.5;
      const shelfB = Math.sin(hWarped * 17.0 * Math.PI + Math.cos(x * 0.29) * 1.1) * 0.5 + 0.5;
      // Stepped overhang profile so horizontal sandstone beds catch crisp top sunlight & underside shadow
      const strataLedge = smoothstep(0.22, 0.78, shelfA) * 0.68 + shelfB * 0.32;

      // Deep carved vertical sandstone clefts separating major rock pillars
      const crackA = Math.abs(Math.sin(x * 0.44 + Math.sin(y * 0.24 + phase) * 0.45 + phase * 1.3));
      const crackB = Math.abs(Math.sin(x * 0.95 - Math.cos(y * 0.38 + phase) * 0.35 + phase * 2.1));
      const crevice = Math.min(1, Math.pow(1 - crackA, 3.6) * 0.85 + Math.pow(1 - crackB, 4.2) * 0.45);

      // Gentle inward taper toward summit; keep interior gorge cliffs vertical down into the sand (no flat sun-catching base wedge)
      const topTaper = 1 - smoothstep(0.42, 1.0, hNorm) * 0.16;
      const faceMask = isInteriorGorgeCliff ? 1.0 : smoothstep(0.02, 0.14, hNorm);
      // Soften high-frequency horizontal/vertical crack pinching near the upper rim so the skyline reads as
      // weathered layered sandstone bluffs rather than sharp low-poly triangular zig-zags against the far haze.
      const rimSmooth = 1 - smoothstep(0.76, 1.0, hNorm) * 0.72;
      // Sculpt the canyon-mouth cheek faces (cliff_bent_left +X end & cliff_bent_right -X end) with
      // strictly inward-only (>= 0) Z-varying sedimentary strata ledges and crevices that fade cleanly at the
      // front/back Z edges so the walkable opening never narrows and the mouth silhouette stays preserved.
      const cheekMask =
        spec.id === 'cliff_bent_left'
          ? smoothstep(0.92, 1.0, uAlong)
          : spec.id === 'cliff_bent_right'
            ? smoothstep(0.08, 0.0, uAlong)
            : 0;
      let cheekInset = 0;
      let cheekCrevice = 0;
      let cheekStrataVal = 0;
      if (cheekMask > 0) {
        const zEdge = Math.abs(z) / (sz * 0.5);
        const zInterior = 1 - smoothstep(0.75, 1.0, zEdge);
        const cheekPillar = Math.sin(z * 1.35 + Math.sin(y * 0.24 + phase) * 0.55 + phase) * 0.5 + 0.5;
        const cheekWarp = Math.sin(z * 0.42 + phase) * 0.025;
        const cheekShelf = Math.sin((hNorm + cheekWarp) * 8.5 * Math.PI) * 0.5 + 0.5;
        cheekStrataVal = smoothstep(0.22, 0.78, cheekShelf);
        cheekCrevice = Math.min(
          1,
          Math.pow(1 - Math.abs(Math.sin(z * 1.45 - Math.cos(y * 0.34 + phase) * 0.38 + phase * 1.7)), 3.2),
        );
        // Strictly inward-only (0..~19 cm recess) in the cheek interior (0 at front/back Z edges)
        cheekInset = (cheekPillar * 0.004 + cheekStrataVal * 0.004 + cheekCrevice * 0.005 * rimSmooth) * cheekMask * zInterior;
      }
      const insetX = 1 - (strataLedge * 0.030 + crevice * 0.042 * rimSmooth + cheekInset) * faceMask;
      const insetZ =
        1 -
        (buttress * 0.20 + strataLedge * 0.095 + crevice * 0.22 * rimSmooth) * faceMask;

      x *= topTaper * insetX;
      z *= topTaper * insetZ;

      // Round the 90-degree vertical mouth-facing corners of cliff_bent_left (+X/+Z) and
      // cliff_bent_right (-X/+Z) strictly inward into the cliff mass so no vertical knife-edge
      // reads at walking speed (f=28..32) without narrowing the walkable canyon mouth.
      if (isVisibleMouthCliff && cheekMask > 0 && z > 0) {
        const frontCornerZ = smoothstep(sz * 0.08, sz * 0.5, z);
        const cornerMask = cheekMask * frontCornerZ;
        const rockWave = 0.85 + 0.15 * Math.sin(y * 0.55 + phase);
        const signX = spec.id === 'cliff_bent_left' ? 1 : -1;
        x -= signX * cornerMask * 0.42 * rockWave;
        z -= cornerMask * 0.58 * rockWave;
      }
      if (nightLowDetail && spec.id === 'cliff_bent_right' && cheekMask > 0) {
        x += cheekMask * 0.45;
      }

      // Sculpt S01's weathered stepped sandstone mesa skyline (broad rounded sandstone shoulders & terraced ledges,
      // without high-frequency crevice spikes that create sawtooth triangular silhouettes against the sky/haze)
      const broadRidgeA = Math.sin(x * 0.22 + phase) * 0.5 + 0.5;
      const broadRidgeB = Math.sin(x * 0.44 + phase * 1.45) * 0.5 + 0.5;
      const mesaShoulder = smoothstep(0.18, 0.84, broadRidgeA * 0.65 + broadRidgeB * 0.35);
      const gentleCreviceNotch = Math.min(1, Math.pow(1 - crackA, 2.0)) * 0.65;
      const spireBreakup = (1 - mesaShoulder) * 2.15 + gentleCreviceNotch;
      let crestDrop = spireBreakup;
      if (spec.id === 'cliff_bent_right') {
        // Keep the right massif tall and craggy across the mid-right, stepping down in rocky terraces on the far upper-right so golden sunbeams burst past the summit (S01)
        const midTerrace = smoothstep(0.56, 0.82, uAlong) * 3.6;
        const farDrop = smoothstep(0.76, 0.98, uAlong) * 5.2;
        const stepCrag = smoothstep(0.2, 0.8, Math.sin(uAlong * 10.5 + phase) * 0.5 + 0.5) * 1.05 * smoothstep(0.45, 0.95, uAlong);
        crestDrop += midTerrace + farDrop - stepCrag;
      } else if (spec.id === 'cliff_bent_left') {
        // Weathered stepped rocky shoulder framing the central canyon cleft (+X end)
        const cleftShoulder = smoothstep(0.72, 0.98, uAlong);
        crestDrop += cleftShoulder * 2.1;
      } else if (spec.id === 'cliff_bend_fill_1') {
        // Sculpt upper summit above the mouth rim into a natural stepped red-sandstone mesa ridge
        // (keeping the center peak >20m for layout bounds while dropping the blocky -X/+X corners cleanly)
        const endTaperScale = nightLowDetail ? 0.55 : 1.0;
        const endTaper =
          (smoothstep(0.32, 0.0, uAlong) * 5.8 +
            smoothstep(0.68, 1.0, uAlong) * 5.4) *
          endTaperScale;
        const zEdgeNorm = Math.abs(z) / (sz * 0.5);
        const rimRound = smoothstep(0.45, 1.0, zEdgeNorm) * smoothstep(0.58, 1.0, hNorm) * 1.4;
        crestDrop += endTaper + rimRound;
        // Gently round the upper vertical corners above the mouth cliff height (hNorm > 0.62)
        const upperCorner =
          smoothstep(0.62, 1.0, hNorm) *
          smoothstep(0.65, 1.0, Math.abs(uAlong * 2 - 1)) *
          smoothstep(0.50, 1.0, zEdgeNorm);
        x *= 1 - upperCorner * 0.09;
        z *= 1 - upperCorner * 0.22;
      } else if (spec.id === 'cliff_bend_fill_2') {
        const edgeBevel = smoothstep(0.55, 1.0, Math.abs(uAlong * 2 - 1));
        crestDrop += edgeBevel * 2.2;
      }

      if (hNorm > 0.30) {
        const crestWeight = smoothstep(0.30, 1.0, hNorm);
        y -= crestDrop * crestWeight;
      }
      if (isVisibleMouthCliff && hNorm < 0.01) {
        // Sink the mouth-cliff bottom skirt below the sand trough so no sky sliver leaks beneath the rock foot
        y -= 0.55;
      }

      pos.setXYZ(i, x, y, z);

      if (isVisibleMouthCliff || isBendFillCliff) {
        if (Math.abs(onz) > 0.5) {
          uvAttr.setXY(i, (x + sx * 0.5) / nearWallUvSpan, (y + effSy * 0.5) / nearWallUvSpan);
        } else if (Math.abs(onx) > 0.5) {
          uvAttr.setXY(i, (z + sz * 0.5) / nearWallUvSpan, (y + effSy * 0.5) / nearWallUvSpan);
        } else {
          uvAttr.setXY(i, (x + sx * 0.5) / nearWallUvSpan, (z + sz * 0.5) / nearWallUvSpan);
        }
      }

      // S01 sculptural sandstone vertex shading:
      // - Outer mouth cliffs: pale sunlit terracotta/ochre crests, warm protruding buttresses, deep cool-umber clefts
      // - Interior gorge fill cliffs (behind the narrow central gap): deep shadowy canyon recess so the gap reads as a dark cleft, not a bright orange slab
      const sunlitCrest = smoothstep(0.44, 0.94, hNorm);
      const footDust = isInteriorGorgeCliff ? 0 : 1 - smoothstep(0.0, 0.22, hNorm);
      const footShadow = isInteriorGorgeCliff ? 0.56 + 0.44 * smoothstep(0.0, 0.24, hNorm) : 1.0;
      const recessDark = Math.min(0.88, crevice * 0.58 + (1 - buttress) * 0.30 + cheekCrevice * cheekMask * 0.46);
      const strataWarm = strataLedge * (isInteriorGorgeCliff ? 0.10 : 0.22) + cheekStrataVal * cheekMask * 0.16;
      const gorgeShade = (isInteriorGorgeCliff ? 0.44 + sunlitCrest * 0.20 : 1.0) * footShadow;
      // Blend inner canyon-mouth cheek brightness and tone smoothly from Camp's outer cliff wall
      // at the front corner (z = +sz/2) into Tomb Front's brighter slot-canyon wall tone right at
      // the visible inner throat seam (z ~ +0.02*sz) so no vertical edge reads at steps 28-32 day or night.
      const isCheekFace = isVisibleMouthCliff && Math.abs(onx) > 0.5 ? 1.0 : 0.0;
      const throatDepth = cheekMask > 0 ? smoothstep(sz * 0.46, sz * 0.02, z) : 0;
      const fineCheekStrata =
        cheekMask > 0
          ? (Math.sin(y * 3.1 + z * 0.65 + phase) * 0.5 + 0.5) * 0.14 * cheekMask
          : 0;
      const isRightJamb = spec.id === 'cliff_bent_right';
      // Outer corner matches Camp's shaded outer cliff (no bright 90-deg box corner);
      // inner cheek ramps smoothly toward Tomb Front's brighter, warmer slot-canyon wall.
      const outerCheekShade = isRightJamb
        ? 1.0 - cheekMask * (0.08 + isCheekFace * 0.06)
        : 1.0 - cheekMask * (0.20 + isCheekFace * 0.30);
      const innerWallBoost = isCheekFace * cheekMask * Math.pow(throatDepth, 1.35);
      const boostR = isRightJamb ? 2.45 : 1.65;
      const boostG = isRightJamb ? 2.95 : 2.35;
      const boostB = isRightJamb ? 2.60 : 2.50;
      const cheekShadeR = Math.max(0.28, outerCheekShade - fineCheekStrata * (1 - innerWallBoost * 0.5)) * (1 + innerWallBoost * boostR);
      const cheekShadeG = Math.max(0.24, outerCheekShade * (1 - cheekMask * 0.06 * (1 - throatDepth)) - fineCheekStrata * (1 - innerWallBoost * 0.5)) * (1 + innerWallBoost * boostG);
      const cheekShadeB = Math.max(0.22, outerCheekShade * (1 - cheekMask * 0.08 * (1 - throatDepth)) - fineCheekStrata * (1 - innerWallBoost * 0.5)) * (1 + innerWallBoost * boostB);
      const maxCol = isCheekFace > 0.5 && cheekMask > 0 ? 4.2 : 1.36;
      const vR = Math.max(
        0.14,
        Math.min(maxCol, (0.86 + sunlitCrest * 0.36 + buttress * 0.16 + strataWarm + footDust * 0.26) * (1 - recessDark * (1 - footDust * 0.35)) * gorgeShade * cheekShadeR),
      );
      const vG = Math.max(
        0.11,
        Math.min(maxCol, (0.76 + sunlitCrest * 0.33 + buttress * 0.13 + strataWarm * 0.84 + footDust * 0.24) * (1 - recessDark * 1.08 * (1 - footDust * 0.35)) * gorgeShade * cheekShadeG),
      );
      const vB = Math.max(
        0.09,
        Math.min(maxCol, (0.68 + sunlitCrest * 0.29 + buttress * 0.10 + strataWarm * 0.65 + footDust * 0.16) * (1 - recessDark * 1.12 * (1 - footDust * 0.35)) * gorgeShade * cheekShadeB),
      );
      colArr[i * 3] = vR;
      colArr[i * 3 + 1] = vG;
      colArr[i * 3 + 2] = vB;
    }

    box.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    box.computeVertexNormals();

    // Smoothly blend unwelded BoxGeometry vertex normals across the vertical front-to-cheek corner
    // of cliff_bent_left (+X/+Z) and cliff_bent_right (-X/+Z) so shading wraps around the rounded jamb.
    if (isVisibleMouthCliff) {
      const nAttr = box.attributes.normal as THREE.BufferAttribute;
      const signX = spec.id === 'cliff_bent_left' ? 1 : -1;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const uV = (vx + sx * 0.5) / sx;
        const cMask =
          spec.id === 'cliff_bent_left'
            ? smoothstep(0.92, 1.0, uV)
            : smoothstep(0.08, 0.0, uV);
        if (cMask <= 0 || vz <= 0) continue;
        const zCorner = smoothstep(sz * 0.10, sz * 0.48, vz);
        const w = cMask * zCorner * 0.78;
        if (w <= 0.001) continue;
        const nx = nAttr.getX(i);
        const ny = nAttr.getY(i);
        const nz = nAttr.getZ(i);
        // Target smooth outward-facing bevel normal (between front +Z and cheek +-X)
        const tx = signX * 0.52;
        const ty = ny * 0.35;
        const tz = 0.84;
        const bx = nx + (tx - nx) * w;
        const by = ny + (ty - ny) * w;
        const bz = nz + (tz - nz) * w;
        const invLen = 1 / Math.max(1e-5, Math.hypot(bx, by, bz));
        nAttr.setXYZ(i, bx * invLen, by * invLen, bz * invLen);
      }
      nAttr.needsUpdate = true;
    }

    parts.push({
      geometry: box,
      matrix: makeTransform(cx, effCy, cz, 0, spec.turnYDeg * DEG2RAD, 0),
    });
  }

  // Craggy stepped sandstone talus ledges & angular boulder outcrops breaking up the cliff-to-dune base seam (S01; all z >= 22.8, strictly outside straight canyon corridor)
  // Varied sizes, asymmetric clustering, burial depths, and tilts avoid any neat-row alignment in camp-back-rough.
  const talusSpecs: readonly {
    x: number;
    y: number;
    z: number;
    rx: number;
    ry: number;
    rzScale: number;
    pitch: number;
    roll: number;
    bury: number;
  }[] = [
    // Left side of canyon mouth (varied tall angular buttress, half-buried low slabs, clustered pair + wide gap)
    { x: 0.45, y: -1.36, z: 31.85, rx: 1.25, ry: 0.62, rzScale: 0.78, pitch: 0.14, roll: -0.18, bury: 0.08 },
    { x: -1.65, y: -1.14, z: 33.15, rx: 2.15, ry: 1.68, rzScale: 0.86, pitch: -0.16, roll: 0.22, bury: 0.24 },
    { x: -4.15, y: -1.34, z: 36.55, rx: 0.92, ry: 0.58, rzScale: 0.74, pitch: 0.22, roll: 0.15, bury: 0.06 },
    { x: -5.45, y: -1.08, z: 35.65, rx: 1.52, ry: 1.24, rzScale: 0.82, pitch: -0.12, roll: -0.24, bury: 0.20 },
    { x: -8.65, y: -0.94, z: 38.15, rx: 2.45, ry: 1.82, rzScale: 0.90, pitch: 0.10, roll: 0.18, bury: 0.26 },
    { x: -10.85, y: -1.26, z: 39.75, rx: 1.18, ry: 0.68, rzScale: 0.80, pitch: -0.18, roll: -0.12, bury: 0.10 },
    // Right side of canyon mouth (staggered heights, burial depths, and irregular gaps)
    { x: 7.95, y: -1.40, z: 26.45, rx: 1.32, ry: 0.66, rzScale: 0.82, pitch: 0.15, roll: 0.20, bury: 0.06 },
    { x: 10.45, y: -1.14, z: 24.30, rx: 2.25, ry: 1.58, rzScale: 0.88, pitch: -0.14, roll: -0.16, bury: 0.24 },
    { x: 12.35, y: -1.34, z: 24.95, rx: 1.08, ry: 0.66, rzScale: 0.76, pitch: 0.20, roll: -0.14, bury: 0.08 },
    { x: 16.85, y: -1.12, z: 23.85, rx: 2.35, ry: 1.54, rzScale: 0.86, pitch: -0.10, roll: 0.18, bury: 0.24 },
    { x: 19.65, y: -1.38, z: 25.45, rx: 1.45, ry: 0.74, rzScale: 0.78, pitch: 0.16, roll: -0.20, bury: 0.08 },
    { x: 22.35, y: -1.14, z: 26.15, rx: 2.40, ry: 1.62, rzScale: 0.90, pitch: -0.12, roll: 0.14, bury: 0.24 },
    { x: 25.05, y: -1.28, z: 27.85, rx: 1.62, ry: 0.96, rzScale: 0.84, pitch: 0.12, roll: -0.15, bury: 0.14 },
  ];
  if (!nightLowDetail) for (const t of talusSpecs) {
    const yaw = stream.range(0, Math.PI * 2);
    // Indexed weathered sandstone boulder (smooth normals across eroded shoulders, layered strata cleavage, zero flat origami creases)
    const slab = new THREE.SphereGeometry(
      t.rx * 0.92,
      nightLowDetail ? 5 : 9,
      nightLowDetail ? 4 : 6,
    );
    const rp = slab.attributes.position as THREE.BufferAttribute;
    const tCols = new Float32Array(rp.count * 3);
    const phase = stream.range(0, Math.PI * 2);
    for (let i = 0; i < rp.count; i++) {
      const vx = rp.getX(i);
      const vy = rp.getY(i);
      const vz = rp.getZ(i);
      const yScale = (t.ry / t.rx) * (vy > 0 ? 0.86 : 0.48);
      // Stepped sedimentary canyon-sandstone bedding ledges & angular fracture facets (watertight 3D xyz evaluation)
      const bedStep = Math.sin(vy * 7.8 + vx * 1.4 + phase) * 0.11;
      const fracture = Math.abs(Math.sin(vx * 2.4 - vz * 2.1 + phase)) * 0.14;
      const crag =
        0.76 +
        Math.sin(vx * 2.2 + vz * 1.7 + phase) * 0.18 +
        bedStep +
        fracture;
      const flatTop = vy > t.rx * 0.40 ? 0.82 : 1.0;
      rp.setXYZ(i, vx * crag, vy * yScale * flatTop, vz * crag * t.rzScale);
      // Stratified sun-baked terracotta-ochre cliff-foot sandstone with grounded sand-seam AO & sunlit upper ledge bevels
      const hFrac = Math.max(0, Math.min(1, (vy / Math.max(0.2, t.rx) + 0.55) / 1.15));
      const strataBand = Math.sin(vy * 8.4 + vx * 1.6 + phase);
      const fissureDark = smoothstep(-0.12, -0.76, strataBand) * 0.56;
      const ledgeLight = smoothstep(0.24, 0.86, strataBand) * 0.28;
      const seamAo = 0.52 + 0.48 * smoothstep(0.0, 0.24, hFrac);
      const lit = (0.36 + hFrac * 0.54 + ledgeLight) * (1 - fissureDark) * seamAo;
      const skirtDust = Math.exp(-Math.pow((hFrac - 0.14) / 0.17, 2)) * 0.48;
      tCols[i * 3] = Math.min(1.12, (0.76 * lit) * (1 - skirtDust) + 0.92 * skirtDust);
      tCols[i * 3 + 1] = Math.min(0.98, (0.61 * lit) * (1 - skirtDust) + 0.80 * skirtDust);
      tCols[i * 3 + 2] = Math.min(0.84, (0.50 * lit) * (1 - skirtDust) + 0.64 * skirtDust);
    }
    slab.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
    slab.computeVertexNormals();
    parts.push({
      geometry: slab,
      matrix: makeTransform(t.x, t.y + t.ry * t.bury, t.z, t.pitch, yaw, t.roll),
    });
  }

  // Smaller angular sandstone scree chips & fallen spalls clustered around canyon-mouth talus bases (0 extra draw calls)
  const screeSpecs: readonly [number, number, number, number, number][] = [
    // Left canyon mouth scree scatter
    [1.35, -1.28, 32.35, 0.36, 0.22],
    [-0.45, -1.24, 33.40, 0.48, 0.28],
    [-2.85, -1.20, 34.45, 0.54, 0.34],
    [-3.35, -1.24, 35.15, 0.32, 0.20],
    [-4.80, -1.22, 37.15, 0.42, 0.25],
    [-6.65, -1.16, 36.85, 0.58, 0.35],
    [-7.15, -1.20, 37.75, 0.34, 0.21],
    [-9.65, -1.16, 39.25, 0.46, 0.28],
    [-2.15, -1.26, 34.85, 0.28, 0.18],
    [-6.05, -1.18, 37.40, 0.30, 0.19],
    // Right canyon mouth scree scatter
    [6.95, -1.34, 27.10, 0.40, 0.24],
    [9.10, -1.32, 25.85, 0.52, 0.30],
    [11.45, -1.32, 25.50, 0.35, 0.22],
    [13.40, -1.34, 24.85, 0.46, 0.26],
    [15.40, -1.32, 24.45, 0.50, 0.30],
    [18.25, -1.32, 25.15, 0.44, 0.26],
    [20.95, -1.30, 26.35, 0.38, 0.22],
    [23.70, -1.28, 27.45, 0.48, 0.28],
  ];
  if (!nightLowDetail) for (const [sx, sy, sz, sr, sh] of screeSpecs) {
    const chip = nightLowDetail
      ? new THREE.OctahedronGeometry(sr, 0)
      : new THREE.DodecahedronGeometry(sr, 0);
    const cp = chip.attributes.position as THREE.BufferAttribute;
    const cCols = new Float32Array(cp.count * 3);
    const stretch = stream.range(0.68, 1.28);
    for (let i = 0; i < cp.count; i++) {
      const vx = cp.getX(i);
      const vy = cp.getY(i);
      const vz = cp.getZ(i);
      cp.setXYZ(i, vx * stretch, vy * (sh / sr) * (vy > 0 ? 0.9 : 0.5), vz / Math.sqrt(stretch));
      const lit = vy > 0 ? 0.74 : 0.42;
      cCols[i * 3] = 0.84 * lit;
      cCols[i * 3 + 1] = 0.67 * lit;
      cCols[i * 3 + 2] = 0.55 * lit;
    }
    chip.setAttribute('color', new THREE.BufferAttribute(cCols, 3));
    chip.computeVertexNormals();
    parts.push({
      geometry: chip,
      matrix: makeTransform(
        sx,
        sy + sh * 0.16,
        sz,
        stream.range(-0.35, 0.35),
        stream.range(0, Math.PI * 2),
        stream.range(-0.35, 0.35),
      ),
    });
  }

  // Low, stepped, hazed sandstone mesas & distant butte silhouettes beyond the open-desert rim
  // behind camp (visible across the flat right-center horizon in camp-back-rough; frustum-culled
  // in camp.test / camp-fwd-rough; merged into camp_red_rock_cliffs for 0 extra draw calls)
  const distantMesaSpecs: ReadonlyArray<{
    x: number;
    z: number;
    rx: number;
    rz: number;
    h: number;
    yaw: number;
    capScale: number;
  }> = [
    // Broad flat-topped tableland mesa anchoring the open right-center horizon gap in atmospheric haze
    { x: -13.5, z: 168.0, rx: 16.5, rz: 8.5, h: 15.2, yaw: 0.14, capScale: 0.64 },
    // Secondary stepped sandstone butte behind and right of the gap for layered canyon-country depth
    { x: -31.0, z: 180.0, rx: 14.0, rz: 7.5, h: 18.8, yaw: -0.22, capScale: 0.56 },
    // Lower eroded sandstone bench bridging the flat saddle toward center-right
    { x: 3.5, z: 176.0, rx: 15.0, rz: 7.8, h: 13.4, yaw: 0.08, capScale: 0.68 },
    // Far-left low hazed mesa silhouette visible between the eastern sandstone pillars
    { x: 34.0, z: 178.0, rx: 16.5, rz: 8.0, h: 15.6, yaw: -0.16, capScale: 0.60 },
  ];
  if (!nightLowDetail) for (const m of distantMesaSpecs) {
    const mesa = new THREE.CylinderGeometry(
      1,
      1,
      m.h,
      nightLowDetail ? 12 : 32,
      nightLowDetail ? 3 : 6,
      false,
    );
    const mp = mesa.attributes.position as THREE.BufferAttribute;
    const mCols = new Float32Array(mp.count * 3);
    const phase = stream.range(0, Math.PI * 2);
    for (let i = 0; i < mp.count; i++) {
      const vx = mp.getX(i);
      const vy = mp.getY(i);
      const vz = mp.getZ(i);
      const hFrac = Math.max(0, Math.min(1, (vy + m.h * 0.5) / m.h));
      const ang = Math.atan2(vz, vx);
      // Smooth wind-eroded talus apron -> stepped sandstone slope -> softly rounded mesa shoulder
      const apronT = smoothstep(0.0, 0.42, hFrac);
      const cliffT = smoothstep(0.32, 0.80, hFrac);
      const shoulderT = smoothstep(0.72, 1.0, hFrac);
      const profile =
        1.36 - apronT * 0.36 - cliffT * (0.96 - m.capScale * 1.14) - shoulderT * (m.capScale * 0.24);
      const crag =
        1.0 +
        Math.sin(ang * 3.0 + phase) * 0.06 +
        Math.cos(ang * 5.0 - phase * 0.7 + hFrac * 2.0) * 0.026;
      const flatMesaTop =
        hFrac > 0.90
          ? (Math.sin(ang * 2.0 + phase) * 0.26 + Math.cos(ang * 3.0 - phase) * 0.14) *
            smoothstep(0.90, 1.0, hFrac)
          : 0;
      const rScale = profile * crag;
      mp.setXYZ(i, vx * m.rx * rScale, vy + flatMesaTop, vz * m.rz * rScale);
      // Sun-washed golden-apricot wind-haze lift on upper mesa shoulders so they dissolve softly into the desert sky
      const shoulderHaze = smoothstep(0.42, 1.0, hFrac);
      const shade = 0.92 + hFrac * 0.08 + shoulderHaze * 0.10;
      mCols[i * 3] = Math.min(1, (1.0 + shoulderHaze * 0.05) * shade);
      mCols[i * 3 + 1] = Math.min(1, (0.92 + shoulderHaze * 0.06) * shade);
      mCols[i * 3 + 2] = Math.min(1, (0.78 + shoulderHaze * 0.10) * shade);
    }
    mesa.setAttribute('color', new THREE.BufferAttribute(mCols, 3));
    mesa.computeVertexNormals();
    parts.push({
      geometry: mesa,
      matrix: makeTransform(m.x, -2.6 + m.h * 0.5, m.z, 0, m.yaw, 0),
    });
  }

  const merged = mergeGeometryParts(parts);
  clearStraightCanyonCorridor(merged);
  return merged;
}

/**
 * Builds the weathered canvas ridge tent, interior liner, wooden poles, taut guy-lines + stakes,
 * leaning expedition shovel, and small wooden barrel inside the tent mouth.
 */
export function buildExpeditionTentGeometry(
  tier: CampTier,
): {
  canvas: THREE.BufferGeometry;
  interior: THREE.BufferGeometry;
  wood: THREE.BufferGeometry;
  ropes: THREE.BufferGeometry;
  iron: THREE.BufferGeometry;
} {
  const cfg = CAMP_TIER_CONFIG[tier];
  const [cx, cy, cz] = CAMP_TENT.centre;
  const [w, h, d] = CAMP_TENT.size; // 3.5, 2.4, 3.0
  const tentMat = makeTransform(cx, cy, cz, 0, CAMP_TENT.turnYDeg * DEG2RAD, 0);

  const halfW = w * 0.5; // 1.75
  const halfH = h * 0.5; // 1.2 (floor at -1.2, ridge at +1.2)
  const halfD = d * 0.5; // 1.5
  const wallH = 0.92;
  const eaveY = -halfH + wallH; // -0.28
  const ridgeY = halfH; // +1.2
  const roofRise = ridgeY - eaveY; // 1.48
  const roofLen = Math.hypot(halfW, roofRise);
  const roofAngle = Math.atan2(roofRise, halfW);

  const canvasParts: GeometryPart[] = [];
  const interiorParts: GeometryPart[] = [];
  const woodParts: GeometryPart[] = [];
  const ropeParts: GeometryPart[] = [];
  const ironParts: GeometryPart[] = [];

  // Helper to apply tent local-to-world matrix
  const toWorld = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(tentMat, local);

  // Left & Right pitched roof slopes (smooth taut woven canvas with natural ridge sag, catenary & eave scallop)
  const roofSegX = tier === 'film' ? 16 : 14;
  const roofSegZ = tier === 'film' ? 16 : 14;
  const ridgeSagMax = 0.075;
  for (const side of [-1, 1]) {
    const slope = new THREE.PlaneGeometry(roofLen, d + 0.16, roofSegX, roofSegZ);
    const sp = slope.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const u = sp.getX(i) / (roofLen * 0.5); // -1..1 (ridge <-> eave)
      const v = sp.getY(i) / ((d + 0.16) * 0.5); // -1..1 (rear <-> front)
      // eaveDist: 0 at top ridge, 1 at lower eave
      const eaveDist = side > 0 ? (u + 1) * 0.5 : (1 - u) * 0.5;
      const ridgeWeight = 1 - eaveDist;
      // Subtle gravity sag along the ridge between the front & rear upright poles (peaks stay at y = +1.20)
      const ridgeSag = (1 - v * v) * ridgeSagMax * (0.35 + 0.65 * ridgeWeight);
      // Smooth gravity catenary sag across the slope between ridge pole and eaves
      const catenary = (1 - u * u) * (1 - v * v * 0.22) * 0.095;
      // Gentle eave scallop between the 3 guy-line grommets (v = -0.9, 0, +0.9) + soft tension pulls
      const eaveScallop =
        Math.pow(Math.max(0, Math.sin(Math.min(1, Math.abs(v)) * Math.PI)), 1.4) * 0.032 * eaveDist;
      const tensionFold =
        Math.cos(v * Math.PI * 2.0) * 0.015 * (1 - u * u) * (0.4 + 0.6 * eaveDist);
      sp.setZ(i, -(catenary + ridgeSag + eaveScallop) + tensionFold);
    }
    slope.computeVertexNormals();
    slope.rotateX(-Math.PI / 2);

    const midX = side * halfW * 0.5;
    const midY = (ridgeY + eaveY) * 0.5;
    canvasParts.push({
      geometry: slope,
      matrix: toWorld(makeTransform(midX, midY, 0, 0, 0, -side * roofAngle)),
    });

    // Vertical lower side canvas wall with soft vertical draped cloth folds, eave scallop & flared sand skirt
    const sideWall = new THREE.PlaneGeometry(d, wallH, 12, 6);
    const swp = sideWall.attributes.position as THREE.BufferAttribute;
    const swCol = new Float32Array(swp.count * 3);
    for (let i = 0; i < swp.count; i++) {
      const u = swp.getX(i) / halfD; // -1..1 along length
      const v = swp.getY(i) / (wallH * 0.5); // -1..1 bottom..top
      const hang = 1 - Math.max(0, v) * 0.62;
      const fold =
        Math.sin(u * Math.PI * 3.5 + side * 0.7) * 0.042 * hang +
        Math.cos(u * Math.PI * 6.5) * 0.016 * hang;
      const billow = -(1 - u * u) * (1 - v * v) * 0.032;
      const skirtFlare = Math.pow(Math.max(0, -v), 2.0) * 0.045;
      swp.setZ(i, fold + billow + skirtFlare);

      // Subtle warm desert sand-dust gradient rising from the lower canvas hem + gentle sand-seam AO
      const hFrac = (v + 1) * 0.5; // 0 = ground hem, 1 = eave
      const dustRipple = 0.06 * Math.sin(u * Math.PI * 3.0 + side * 1.1);
      const hemDust = Math.pow(Math.max(0, 1 - (hFrac + dustRipple) / 0.44), 1.55);
      const hemAo = 0.80 + 0.20 * smoothstep(0.0, 0.14, hFrac);
      const foldLift = fold * 0.55;
      const r = (1.0 + foldLift) * hemAo * (1 - hemDust * 0.42) + 0.96 * (hemDust * 0.42);
      const g = (1.0 + foldLift * 0.94) * hemAo * (1 - hemDust * 0.46) + 0.78 * (hemDust * 0.46);
      const b = (1.0 + foldLift * 0.84) * hemAo * (1 - hemDust * 0.54) + 0.52 * (hemDust * 0.54);
      swCol[i * 3] = Math.min(1.12, r);
      swCol[i * 3 + 1] = Math.min(1.08, g);
      swCol[i * 3 + 2] = Math.min(1.02, b);
    }
    sideWall.setAttribute('color', new THREE.BufferAttribute(swCol, 3));
    sideWall.computeVertexNormals();
    // Align side-wall UVs with roof slope (u = vertical bottom..top so hem dust hits the sand skirt, v = along tent length so stitched panel seams continue straight down from the roof)
    const swUv = sideWall.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < swUv.count; i++) {
      const oldU = swUv.getX(i);
      const oldV = swUv.getY(i);
      swUv.setXY(i, oldV, oldU);
    }
    sideWall.rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
    canvasParts.push({
      geometry: sideWall,
      matrix: toWorld(makeTransform(side * halfW, -halfH + wallH * 0.5, 0)),
    });
  }

  // Unified wind-creased rear gable wall (single continuous canvas panel from ground hem to catenary-sagged roof line)
  const invCosRoof = 1 / Math.cos(roofAngle);
  const rearGable = new THREE.PlaneGeometry(1, 1, 12, 10);
  const rgPos = rearGable.attributes.position as THREE.BufferAttribute;
  const rgUv = rearGable.attributes.uv as THREE.BufferAttribute;
  const rgCol = new Float32Array(rgPos.count * 3);
  for (let i = 0; i < rgPos.count; i++) {
    const uH = rgPos.getX(i) + 0.5; // 0 = left eave, 0.5 = center rear pole, 1 = right eave
    const vV = rgPos.getY(i) + 0.5; // 0 = ground hem (-halfH), 1 = catenary-sagged roof gable seam
    const x = (uH - 0.5) * w;
    const tSlope = 1 - Math.abs(x) / halfW; // 0 at eaves, 1 at ridge
    const uSlope = 1 - 2 * tSlope; // +1 at eaves, -1 at ridge
    const sagY = (1 - uSlope * uSlope) * 0.085 * invCosRoof + 0.015;
    const topY = eaveY + tSlope * roofRise - sagY;
    const y = -halfH + vV * (topY + halfH);
    // Pin taut at left/right corner poles, center rear pole, staked hem, and roof seam; soft wind-creased inward billow between
    const halfSpan = Math.sin(Math.min(1, Math.abs(x) / halfW) * Math.PI);
    const vertPin = Math.sin(vV * Math.PI);
    const windBillow = -halfSpan * vertPin * 0.052;
    const windCrease =
      Math.sin(uH * Math.PI * 7.0 + vV * 2.3) * 0.013 * halfSpan * vertPin +
      Math.cos(uH * Math.PI * 4.0 - vV * 3.1) * 0.009 * halfSpan * vertPin;
    rgPos.setXYZ(i, x, y, windBillow + windCrease);
    // Continuous vertical stitched canvas UVs: u = vertical height (ground hem dust -> ridge), v = horizontal 4-panel seams
    rgUv.setXY(i, (y + halfH) / h, uH);
    // Targeted rear-gable contact AO (center/corner poles, roof-eave overhang), warm Sahara sand-bounce & taut bay fold contrast
    const centerPoleAO = Math.exp(-Math.pow((uH - 0.5) / 0.072, 2)) * 0.16;
    const cornerPoleAO =
      (Math.exp(-Math.pow(uH / 0.065, 2)) + Math.exp(-Math.pow((1 - uH) / 0.065, 2))) * 0.14;
    const eaveSeamAO = Math.pow(Math.max(0, (vV - 0.78) / 0.22), 1.6) * 0.15;
    const hemDust = Math.pow(Math.max(0, 1 - vV / 0.24), 1.6);
    const groundBounce = smoothstep(0.62, 0.10, vV) * (0.45 + 0.55 * halfSpan) * 0.14;
    const foldLift = halfSpan * vertPin * (0.075 + windCrease * 2.8);
    const ao = Math.max(0.70, 1.0 - centerPoleAO - cornerPoleAO - eaveSeamAO);
    const r = Math.min(1.16, ao * (1.04 + hemDust * 0.04) + foldLift + groundBounce * 1.15);
    const g = Math.min(1.12, ao * (1.02 - hemDust * 0.03) + foldLift * 0.94 + groundBounce * 0.96);
    const b = Math.min(1.04, ao * (0.96 - hemDust * 0.12) + foldLift * 0.80 + groundBounce * 0.72);
    rgCol[i * 3] = r;
    rgCol[i * 3 + 1] = g;
    rgCol[i * 3 + 2] = b;
  }
  rearGable.setAttribute('color', new THREE.BufferAttribute(rgCol, 3));
  rearGable.rotateY(Math.PI);
  rearGable.computeVertexNormals();
  canvasParts.push({
    geometry: rearGable,
    matrix: toWorld(makeTransform(0, 0, -halfD)),
  });

  // Front entrance gable: left semi-closed draped panel with vertical pleats & fluttering inner edge
  const frontLeftPanel = new THREE.PlaneGeometry(1, 1, 8, 10);
  const flp = frontLeftPanel.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < flp.count; i++) {
    const u = flp.getX(i) + 0.5; // 0 = outer left eave/wall, 1 = center doorway slit
    const v = flp.getY(i) + 0.5; // 0 = ground (-halfH), 1 = roof line
    const x = -halfW * (1 - u) + (-0.22 - (1 - v) * 0.14) * u;
    const roofYAtX = ridgeY - (Math.abs(x) / halfW) * roofRise;
    const y = -halfH + v * (roofYAtX + halfH);
    const pleat =
      Math.sin(u * Math.PI * 4.0) * 0.042 * (1 - v * 0.55) +
      u * (1 - v) * 0.10;
    flp.setXYZ(i, x, y, pleat);
  }
  frontLeftPanel.computeVertexNormals();
  canvasParts.push({
    geometry: frontLeftPanel,
    matrix: toWorld(makeTransform(0, 0, halfD)),
  });

  // Draped, tied-back right entrance curtain flap: swept visibly outward & pinched at mid-height like S01, flaring softly below
  const frontRightPanel = new THREE.PlaneGeometry(1, 1, 8, 12);
  const frp = frontRightPanel.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < frp.count; i++) {
    const u = frp.getX(i) + 0.5; // 0 = inner doorway edge, 1 = outer right wall
    const v = frp.getY(i) + 0.5; // 0 = ground (-halfH), 1 = roof slope
    // Pinch waist around v = 0.38 (height y ≈ -0.22) where the hemp tie-back strap gathers the canvas
    const pinch = Math.exp(-Math.pow((v - 0.38) * 3.8, 2));
    const lowerFlare = Math.max(0, 1 - v * 2.4);
    const innerX = (1 - v) * (0.68 + pinch * 0.44 - lowerFlare * 0.16) + v * 0.04;
    const outerX = halfW + (1 - v) * 0.04;
    const x = innerX + u * (outerX - innerX);
    const roofYAtX = ridgeY - (Math.abs(x) / halfW) * roofRise;
    const y = -halfH + v * (roofYAtX + halfH);
    // Outward draped billow (+Z) so the gathered curtain breaks the straight gable silhouette from camp.test
    const gatherFold =
      Math.sin(u * Math.PI * 3.5) * 0.052 * (1 - v * 0.48) +
      (1 - u) * (0.14 + pinch * 0.10 + lowerFlare * 0.06) * (1 - v * 0.65);
    frp.setXYZ(i, x, y, gatherFold);
  }
  frontRightPanel.computeVertexNormals();
  canvasParts.push({
    geometry: frontRightPanel,
    matrix: toWorld(makeTransform(0, 0, halfD + 0.02)),
  });

  // Visible hemp tie-back cord cinching the gathered right entrance curtain to the front-right corner pole
  {
    const tieA = new THREE.Vector3(0.82, -0.26, halfD + 0.14);
    const tieB = new THREE.Vector3(halfW - 0.02, -0.34, halfD + 0.02);
    const tieDir = new THREE.Vector3().subVectors(tieB, tieA);
    const tieMid = new THREE.Vector3().addVectors(tieA, tieB).multiplyScalar(0.5);
    const tieQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      tieDir.clone().normalize(),
    );
    ropeParts.push({
      geometry: new THREE.CylinderGeometry(0.0085, 0.0085, tieDir.length(), 6),
      matrix: toWorld(new THREE.Matrix4().compose(tieMid, tieQuat, new THREE.Vector3(1, 1, 1))),
    });
  }

  // Shadowed tent interior woven expedition floor mat & deep recessed shadow pocket (01 / 04)
  // Vertex-colored so the sunlit doorway threshold reveals a faint dusty woven mat that recedes smoothly into velvety cavern shadow.
  // All interior liners stay strictly below the eave height (wallH) so they never poke through the sloping A-frame roof.
  {
    const matW = w * 0.82;
    const matD = d * 0.94;
    const innerFloor = new THREE.PlaneGeometry(matW, matD, 8, 10);
    innerFloor.rotateX(-Math.PI / 2);
    const fp = innerFloor.attributes.position as THREE.BufferAttribute;
    const fCols = new Float32Array(fp.count * 3);
    for (let i = 0; i < fp.count; i++) {
      const lx = fp.getX(i);
      const lz = fp.getZ(i);
      const u = lx / (matW * 0.5); // -1..1 left..right
      const v = lz / (matD * 0.5); // -1 (rear) .. +1 (front doorway)
      // Gentle sand-contour ripple so the woven mat sits naturally on the desert floor
      fp.setY(i, Math.sin(lx * 3.1 + lz * 2.4) * 0.005);
      // Depth shadow gradient: warm bounced threshold light near front doorway (+1) -> deep velvety cavern shadow toward rear (-1)
      const depthLift = smoothstep(-0.45, 0.98, v);
      const edgeAO = 1 - Math.pow(Math.abs(u), 2.2) * 0.55;
      // Faint woven desert-rug border & cross-stripe motif on the expedition mat
      const borderStripe = Math.abs(u) > 0.68 && Math.abs(u) < 0.84 ? 0.72 : 1.0;
      const weaveStripe = 0.88 + 0.12 * Math.sin(v * Math.PI * 7.0);
      const shade = (0.032 + 0.34 * depthLift * edgeAO) * borderStripe * weaveStripe;
      fCols[i * 3] = shade * 1.24;
      fCols[i * 3 + 1] = shade * 0.86;
      fCols[i * 3 + 2] = shade * 0.58;
    }
    innerFloor.setAttribute('color', new THREE.BufferAttribute(fCols, 3));
    innerFloor.computeVertexNormals();
    interiorParts.push({
      geometry: innerFloor,
      matrix: toWorld(makeTransform(0, -halfH + 0.026, 0.12)),
    });

    // Recessed back shadow curtain strictly below eave height (wallH * 0.94) with warm bounced sand light near the floor
    const innerBackWall = new THREE.PlaneGeometry(w * 0.82, wallH * 0.94, 4, 3);
    const bp = innerBackWall.attributes.position as THREE.BufferAttribute;
    const bCols = new Float32Array(bp.count * 3);
    for (let i = 0; i < bp.count; i++) {
      const yNorm = bp.getY(i) / (wallH * 0.94) + 0.5; // 0 bottom .. 1 top
      const xAbs = Math.abs(bp.getX(i)) / (w * 0.41);
      const sandBounce = Math.pow(1 - yNorm, 2.4) * 0.048;
      const cavern = (0.009 + 0.015 * (1 - yNorm) + sandBounce) * (1 - xAbs * 0.28);
      bCols[i * 3] = cavern * 1.24;
      bCols[i * 3 + 1] = cavern * 0.88;
      bCols[i * 3 + 2] = cavern * 0.58;
    }
    innerBackWall.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
    interiorParts.push({
      geometry: innerBackWall,
      matrix: toWorld(makeTransform(0, -halfH + wallH * 0.47, -halfD + 0.14)),
    });

    // Soft recessed interior side-shadow baffle tucked strictly below the left eave with warm bounced sand light on the lower inside wall
    const innerLeftBaffle = new THREE.PlaneGeometry(d * 0.84, wallH * 0.92, 6, 3);
    innerLeftBaffle.rotateY(Math.PI / 2);
    const lp = innerLeftBaffle.attributes.position as THREE.BufferAttribute;
    const lCols = new Float32Array(lp.count * 3);
    for (let i = 0; i < lp.count; i++) {
      const zNorm = (lp.getZ(i) / (d * 0.42)) * 0.5 + 0.5; // 0 rear .. 1 front
      const yNorm = lp.getY(i) / (wallH * 0.92) + 0.5; // 0 bottom .. 1 top
      const sandBounce = Math.pow(1 - yNorm, 2.2) * (0.022 + 0.056 * smoothstep(0.25, 1.0, zNorm));
      const pocket =
        (0.008 + 0.020 * smoothstep(0.30, 1.0, zNorm)) * (0.65 + 0.35 * (1 - yNorm)) + sandBounce;
      lCols[i * 3] = pocket * 1.24;
      lCols[i * 3 + 1] = pocket * 0.88;
      lCols[i * 3 + 2] = pocket * 0.58;
    }
    innerLeftBaffle.setAttribute('color', new THREE.BufferAttribute(lCols, 3));
    interiorParts.push({
      geometry: innerLeftBaffle,
      matrix: toWorld(makeTransform(-halfW + 0.14, -halfH + wallH * 0.46, -0.06)),
    });
  }

  // Wooden ridge pole (gently bowed to match canvas ridge sag), front/rear upright poles, and 4 corner eave poles
  const poleSegs = Math.max(6, Math.floor(cfg.radialSegments * 0.7));
  const ridgePoleGeo = new THREE.CylinderGeometry(0.035, 0.035, d + 0.3, poleSegs, 6);
  const rpp = ridgePoleGeo.attributes.position as THREE.BufferAttribute;
  const rpCols = new Float32Array(rpp.count * 3);
  for (let i = 0; i < rpp.count; i++) {
    const zNorm = Math.max(-1, Math.min(1, rpp.getY(i) / (halfD + 0.15)));
    // Cylinder Y becomes local Z after rotateX(PI/2); Cylinder Z becomes -local Y
    const sag = (1 - zNorm * zNorm) * (ridgeSagMax * 0.85);
    const origZ = rpp.getZ(i);
    rpp.setZ(i, origZ + sag);
    // Sunlit bleached-cedar upper crown (-origZ = +worldY) vs shadowed underside gripping the canvas
    const topFrac = Math.max(0, Math.min(1, (-origZ / 0.035) * 0.5 + 0.5));
    const endWeather = 0.94 + 0.12 * Math.abs(zNorm);
    const shade = (0.52 + topFrac * 0.68) * endWeather;
    rpCols[i * 3] = Math.min(1.26, shade * 1.06);
    rpCols[i * 3 + 1] = Math.min(1.18, shade * 0.98);
    rpCols[i * 3 + 2] = Math.min(1.02, shade * 0.84);
  }
  ridgePoleGeo.setAttribute('color', new THREE.BufferAttribute(rpCols, 3));
  ridgePoleGeo.computeVertexNormals();
  woodParts.push({
    geometry: ridgePoleGeo,
    matrix: toWorld(makeTransform(0, ridgeY - 0.025, 0, Math.PI / 2, 0, 0)),
  });
  for (const zSign of [-1, 1]) {
    const upGeo = new THREE.CylinderGeometry(0.032, 0.038, h + 0.08, poleSegs, 5);
    const up = upGeo.attributes.position as THREE.BufferAttribute;
    const uCols = new Float32Array(up.count * 3);
    for (let i = 0; i < up.count; i++) {
      const yNorm = (up.getY(i) + (h + 0.08) * 0.5) / (h + 0.08);
      const groundAo = 0.28 + 0.72 * smoothstep(0.0, 0.20, yNorm);
      const topCapAo = 1.0 - smoothstep(0.84, 1.0, yNorm) * 0.40;
      const sunSide = 0.84 + 0.36 * Math.max(0, Math.min(1, (up.getX(i) / 0.038) * 0.5 + 0.5));
      const sandDust = Math.exp(-Math.pow((yNorm - 0.12) / 0.075, 2)) * 0.26;
      const shade = groundAo * topCapAo * sunSide;
      const r = shade * 1.12;
      const g = shade * 1.02;
      const b = shade * 0.86;
      uCols[i * 3] = Math.min(1.30, r * (1 - sandDust) + 1.18 * sandDust);
      uCols[i * 3 + 1] = Math.min(1.22, g * (1 - sandDust) + 1.00 * sandDust);
      uCols[i * 3 + 2] = Math.min(1.04, b * (1 - sandDust) + 0.72 * sandDust);
    }
    upGeo.setAttribute('color', new THREE.BufferAttribute(uCols, 3));
    woodParts.push({
      geometry: upGeo,
      matrix: toWorld(makeTransform(0, 0.02, zSign * (halfD - 0.02))),
    });
  }
  const cornerPoleH = wallH - 0.02;
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      const cpGeo = new THREE.CylinderGeometry(0.022, 0.026, cornerPoleH, poleSegs, 4);
      const cp = cpGeo.attributes.position as THREE.BufferAttribute;
      const cCols = new Float32Array(cp.count * 3);
      for (let i = 0; i < cp.count; i++) {
        const yNorm = (cp.getY(i) + cornerPoleH * 0.5) / cornerPoleH;
        const groundAo = 0.26 + 0.74 * smoothstep(0.0, 0.22, yNorm);
        const eaveAo = 1.0 - smoothstep(0.80, 1.0, yNorm) * 0.36;
        const sunSide = 0.86 + 0.32 * Math.max(0, Math.min(1, (cp.getX(i) / 0.026) * 0.5 + 0.5));
        const sandDust = Math.exp(-Math.pow((yNorm - 0.14) / 0.08, 2)) * 0.26;
        const shade = groundAo * eaveAo * sunSide;
        const r = shade * 1.10;
        const g = shade * 1.00;
        const b = shade * 0.85;
        cCols[i * 3] = Math.min(1.26, r * (1 - sandDust) + 1.18 * sandDust);
        cCols[i * 3 + 1] = Math.min(1.18, g * (1 - sandDust) + 1.00 * sandDust);
        cCols[i * 3 + 2] = Math.min(1.02, b * (1 - sandDust) + 0.72 * sandDust);
      }
      cpGeo.setAttribute('color', new THREE.BufferAttribute(cCols, 3));
      woodParts.push({
        geometry: cpGeo,
        matrix: toWorld(makeTransform(xSign * (halfW - 0.032), -halfH + cornerPoleH * 0.5 - 0.02, zSign * (halfD - 0.032))),
      });
    }
  }

  // 6 taut 3-strand twisted hemp guy-lines (3 per side) with catenary sag, peg hitch loops & angled wooden stakes
  const guyZ = [-halfD + 0.12, 0, halfD - 0.12];
  for (const xSign of [-1, 1]) {
    for (const gz of guyZ) {
      const p0 = new THREE.Vector3(xSign * halfW, eaveY, gz);
      const p3 = new THREE.Vector3(xSign * (halfW + 0.88), -halfH + 0.03, gz);
      const segCount = 3;
      for (let s = 0; s < segCount; s++) {
        const t0 = s / segCount;
        const t1 = (s + 1) / segCount;
        const a = new THREE.Vector3().lerpVectors(p0, p3, t0);
        const b = new THREE.Vector3().lerpVectors(p0, p3, t1);
        a.y -= Math.sin(t0 * Math.PI) * 0.028;
        b.y -= Math.sin(t1 * Math.PI) * 0.028;
        const dir = new THREE.Vector3().subVectors(b, a);
        const len = dir.length();
        const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir.clone().normalize(),
        );
        const ropeLocal = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
        // Twisted 3-ply hemp rope geometry with pronounced helical strand ridge relief & sunlit fiber-twist highlights
        const ropeGeo = new THREE.CylinderGeometry(0.0062, 0.0062, len, 6, 8);
        const rp = ropeGeo.attributes.position as THREE.BufferAttribute;
        const rCols = new Float32Array(rp.count * 3);
        for (let i = 0; i < rp.count; i++) {
          const rx = rp.getX(i);
          const ry = rp.getY(i);
          const rz = rp.getZ(i);
          const ang = Math.atan2(rz, rx);
          const twist = Math.sin(ang * 3.0 + (ry + s * len) * 68.0);
          const radScale = 1.0 + twist * 0.24;
          rp.setXYZ(i, rx * radScale, ry, rz * radScale);
          // High-contrast sunlit raw hemp strand crests vs darker recessed ply grooves + sand-dusted lower tail
          const lowerT = t0 + ((ry + len * 0.5) / len) * (t1 - t0);
          const dustDim = 1.0 - smoothstep(0.68, 1.0, lowerT) * 0.22;
          const crest = Math.max(0, twist);
          const fibre = (0.76 + twist * 0.34 + crest * crest * 0.16) * dustDim;
          rCols[i * 3] = Math.min(1.28, fibre * 1.08);
          rCols[i * 3 + 1] = Math.min(1.20, fibre * 0.98);
          rCols[i * 3 + 2] = Math.min(1.06, fibre * 0.80);
        }
        ropeGeo.setAttribute('color', new THREE.BufferAttribute(rCols, 3));
        ropeGeo.computeVertexNormals();
        ropeParts.push({
          geometry: ropeGeo,
          matrix: toWorld(ropeLocal),
        });
      }

      // Knotted hemp hitch wrap coiled tightly around the peg's upper notch with twisted-fiber highlights
      const knotGeo = new THREE.TorusGeometry(0.0185, 0.0062, 5, 10);
      {
        const kp = knotGeo.attributes.position as THREE.BufferAttribute;
        const kCols = new Float32Array(kp.count * 3);
        for (let i = 0; i < kp.count; i++) {
          const twist = 0.72 + 0.36 * Math.sin(Math.atan2(kp.getY(i), kp.getX(i)) * 6.0);
          kCols[i * 3] = Math.min(1.24, twist * 1.08);
          kCols[i * 3 + 1] = Math.min(1.14, twist * 0.96);
          kCols[i * 3 + 2] = Math.min(0.98, twist * 0.78);
        }
        knotGeo.setAttribute('color', new THREE.BufferAttribute(kCols, 3));
      }
      ropeParts.push({
        geometry: knotGeo,
        matrix: toWorld(makeTransform(p3.x - xSign * 0.012, -halfH + 0.090, p3.z, Math.PI / 2, 0, -xSign * 0.34)),
      });

      // Angled wooden tent peg driven into the sand with mallet-flared top head & recessed rope notch
      const pegGeo = new THREE.CylinderGeometry(0.0165, 0.0085, 0.21, 6, 3);
      {
        const pp = pegGeo.attributes.position as THREE.BufferAttribute;
        const pCols = new Float32Array(pp.count * 3);
        for (let i = 0; i < pp.count; i++) {
          const py = pp.getY(i);
          let pShade = 0.88;
          let sandDust = 0;
          if (py > 0.065) {
            pp.setXYZ(i, pp.getX(i) * 1.16, py, pp.getZ(i) * 1.16);
            pShade = 1.18; // mallet-worn sun-bleached cedar top head
          } else if (py > 0.015 && py < 0.055) {
            pp.setXYZ(i, pp.getX(i) * 0.84, py, pp.getZ(i) * 0.84);
            pShade = 0.56; // rope-rubbed recessed notch groove
          } else if (py < -0.005) {
            pShade = 0.54 + 0.34 * smoothstep(-0.105, -0.005, py); // grounded sand-contact base
            sandDust = (1 - smoothstep(-0.085, 0.005, py)) * 0.48; // warm sand-dust collar clinging to stake base
          }
          pCols[i * 3] = Math.min(1.24, pShade * 1.06 * (1 - sandDust) + 1.06 * sandDust);
          pCols[i * 3 + 1] = Math.min(1.16, pShade * 0.97 * (1 - sandDust) + 0.88 * sandDust);
          pCols[i * 3 + 2] = Math.min(0.98, pShade * 0.82 * (1 - sandDust) + 0.62 * sandDust);
        }
        pegGeo.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
        pegGeo.computeVertexNormals();
      }
      woodParts.push({
        geometry: pegGeo,
        matrix: toWorld(makeTransform(p3.x, -halfH + 0.062, p3.z, 0, 0, -xSign * 0.34)),
      });
    }
  }

  // Expedition shovel leaning against the sunlit front-right tent wall between front and mid guy-lines (camp.shovel, ~0.95 m long)
  const shovelLocal = makeTransform(halfW + 0.10, -halfH + 0.44, halfD - 0.82, 0.06, Math.PI * 0.46, 0.26);
  // Warm sun-bleached desert ash-wood shaft with hand-oiled mid-grip patina & iron-ferrule contact AO
  const paintShovelAsh = (
    geo: THREE.BufferGeometry,
    part: 'shaft' | 'crossbar' | 'yoke',
  ): THREE.BufferGeometry => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      let v = 1.14;
      let warmOil = 0.0;
      if (part === 'shaft') {
        const socketAo = 0.62 + 0.38 * smoothstep(-0.33, -0.16, py);
        const ferruleAo = 1.0 - smoothstep(0.22, 0.33, py) * 0.22;
        const palmBand = Math.exp(-Math.pow((py - 0.02) / 0.13, 2));
        const sunLift = smoothstep(-0.24, 0.26, py) * 0.30;
        v = (1.56 + sunLift - palmBand * 0.30) * socketAo * ferruleAo;
        warmOil = palmBand;
      } else if (part === 'crossbar') {
        // Crossbar local Y runs left-to-right across the D-grip; center is dark palm-worn
        const palmWear = Math.exp(-Math.pow(py / 0.034, 2));
        v = 1.66 - palmWear * 0.34;
        warmOil = palmWear;
      } else {
        // Curved D-grip yoke: darker at neck ferrule base, sunlit bleached ash at upper shoulders
        const shoulderSun = smoothstep(-0.04, 0.05, py) * 0.34;
        v = 1.42 + shoulderSun;
      }
      cols[i * 3] = Math.min(1.65, v * (0.90 + warmOil * 0.04));
      cols[i * 3 + 1] = Math.min(1.52, v * (0.84 - warmOil * 0.03));
      cols[i * 3 + 2] = Math.min(1.34, v * (0.74 - warmOil * 0.07));
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  };
  woodParts.push({
    geometry: paintShovelAsh(new THREE.CylinderGeometry(0.016, 0.020, 0.66, 6, 6), 'shaft'),
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, 0.08, 0))),
  });
  // Smooth curved D-grip handle at top of shovel shaft (wooden crossbar + curved yoke + neck ferrule)
  woodParts.push({
    geometry: paintShovelAsh(new THREE.CylinderGeometry(0.012, 0.012, 0.108, 6, 4), 'crossbar'),
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, 0.495, 0, 0, 0, Math.PI / 2))),
  });
  woodParts.push({
    geometry: paintShovelAsh(new THREE.TorusGeometry(0.052, 0.011, 5, 10, Math.PI), 'yoke'),
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, 0.488, 0, 0, 0, Math.PI))),
  });
  ironParts.push({
    geometry: new THREE.CylinderGeometry(0.019, 0.020, 0.032, 6),
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, 0.415, 0))),
  });
  // Forged steel socket ferrule + tapered strap + rolled foot-tread lip + pointed scooped spade blade
  ironParts.push({
    geometry: new THREE.CylinderGeometry(0.023, 0.029, 0.125, 7),
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, -0.245, 0.008))),
  });
  // Rolled top foot-tread shoulders on left & right of the socket
  for (const sgn of [-1, 1]) {
    ironParts.push({
      geometry: new THREE.CylinderGeometry(0.008, 0.009, 0.088, 5),
      matrix: toWorld(
        new THREE.Matrix4().multiplyMatrices(
          shovelLocal,
          makeTransform(sgn * 0.064, -0.238, 0.014, 0, 0, Math.PI / 2 - sgn * 0.08),
        ),
      ),
    });
  }
  const bladeGeo = new THREE.BoxGeometry(0.23, 0.31, 0.012, 10, 10, 1);
  const bp = bladeGeo.attributes.position as THREE.BufferAttribute;
  const bColors = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) {
    const bx = bp.getX(i);
    const by = bp.getY(i);
    const absX = Math.abs(bx) / 0.115; // 0 at center spine, 1 at outer edge
    // Heart/spade silhouette: slight shoulder rounding at top, smooth V-rounded digging point at bottom
    const topShoulder = by > 0.11 ? 1.0 - Math.pow((by - 0.11) / 0.045, 2) * 0.12 : 1.0;
    const tipTaper = by < -0.01 ? 1.0 - Math.pow((-by - 0.01) / 0.145, 1.55) * 0.78 : topShoulder;
    const sx = bx * tipTaper;
    // Slight downward point extension along centerline so the tip reads as a forged spade point
    const pointDrop = by < -0.04 ? -(1 - absX * absX) * smoothstep(-0.04, -0.155, by) * 0.024 : 0;
    const sy = by + pointDrop;
    // Concave scoop dish + central forged reinforcing spine tapering down from socket
    const scoopZ = (sx * sx) * 1.65;
    const spineMask = Math.exp(-absX * absX * 14.0) * smoothstep(-0.08, 0.13, by);
    const spineZ = spineMask * 0.015;
    bp.setXYZ(i, sx, sy, bp.getZ(i) + scoopZ + spineZ);

    // Sunlit brushed expedition steel spade matching approved reference: weathered forged steel body, deep socket/tread AO, warm Sahara dust in scoop & honed tip
    const lowerBand = smoothstep(0.05, -0.115, by);
    const streakWave = Math.sin(bx * 54.0 + by * 11.0) * 0.6 + Math.cos(bx * 27.0 - by * 16.0) * 0.4;
    const clayMask = Math.min(0.42, lowerBand * (0.20 + smoothstep(-0.35, 0.55, streakWave) * 0.20));
    const mudMask = Math.min(0.28, smoothstep(0.09, -0.02, by) * smoothstep(0.25, -0.55, streakWave) * 0.28);
    const edgeWear = smoothstep(-0.105, -0.155, by);
    // Socket collar AO & oxidized forged iron near top center + top tread shadow + bright forged spine catchlight
    const collarMask = Math.exp(-absX * absX * 4.6) * smoothstep(0.02, 0.15, by);
    const topTreadShadow = smoothstep(0.115, 0.155, by) * 0.24;
    const collarAo = Math.max(0.44, 1.0 - collarMask * 0.44 - topTreadShadow);
    const rimGlint = smoothstep(0.64, 1.0, absX) * 0.34;
    const sunFaceSheen = smoothstep(-0.08, 0.10, bx) * smoothstep(-0.10, 0.10, by) * 0.32;
    const spineLift = 1.0 + spineMask * 0.46 + rimGlint + sunFaceSheen;
    const baseR = 3.28;
    const baseG = 3.34;
    const baseB = 3.44;
    const clayR = 3.05;
    const clayG = 2.74;
    const clayB = 2.26;
    const mudR = 1.62;
    const mudG = 1.50;
    const mudB = 1.32;
    const wearR = 4.10;
    const wearG = 4.18;
    const wearB = 4.30;
    let cr = baseR * (1 - mudMask) + mudR * mudMask;
    let cg = baseG * (1 - mudMask) + mudG * mudMask;
    let cb = baseB * (1 - mudMask) + mudB * mudMask;
    cr = cr * (1 - clayMask) + clayR * clayMask;
    cg = cg * (1 - clayMask) + clayG * clayMask;
    cb = cb * (1 - clayMask) + clayB * clayMask;
    cr = (cr * (1 - edgeWear) + wearR * edgeWear) * collarAo * spineLift;
    cg = (cg * (1 - edgeWear) + wearG * edgeWear) * collarAo * spineLift;
    cb = (cb * (1 - edgeWear) + wearB * edgeWear) * collarAo * spineLift;
    bColors[i * 3] = cr;
    bColors[i * 3 + 1] = cg;
    bColors[i * 3 + 2] = cb;
  }
  bladeGeo.setAttribute('color', new THREE.BufferAttribute(bColors, 3));
  bladeGeo.computeVertexNormals();
  ironParts.push({
    geometry: bladeGeo,
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, -0.385, 0.022, 0.10, 0, 0))),
  });

  // Small banded wooden barrel in tent mouth (camp.small-barrel-or-box-in-the-tent-mouth, 0.4 m tall)
  const barrelLocal = makeTransform(0.32, -halfH + 0.2, halfD - 0.35);
  woodParts.push({
    geometry: new THREE.CylinderGeometry(0.15, 0.16, 0.4, poleSegs),
    matrix: toWorld(barrelLocal),
  });
  for (const hoopY of [-0.12, 0.12]) {
    ironParts.push({
      geometry: new THREE.TorusGeometry(0.158, 0.008, 5, poleSegs),
      matrix: toWorld(
        new THREE.Matrix4().multiplyMatrices(barrelLocal, makeTransform(0, hoopY, 0, Math.PI / 2, 0, 0)),
      ),
    });
  }

  return {
    canvas: mergeGeometryParts(canvasParts),
    interior: mergeGeometryParts(interiorParts),
    wood: mergeGeometryParts(woodParts),
    ropes: mergeGeometryParts(ropeParts),
    iron: mergeGeometryParts(ironParts),
  };
}

/** Appends a detailed wooden closed crate (w × h × d) with perimeter rails & diagonal batten. */
function appendClosedCrate(
  woodParts: GeometryPart[],
  ropeParts: GeometryPart[],
  worldMatrix: THREE.Matrix4,
  w: number,
  h: number,
  d: number,
  diagDir: -1 | 0 | 1 = 1,
): void {
  const toWorld = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(worldMatrix, local);

  // Per-vertex weathered desert-timber shading + plank-scale UV mapping:
  // proud outer rails & battens catch sun-bleached dust as single solid timber strips,
  // while the recessed panel body shows 4-5 wide rough-sawn planks with deeper pocket AO.
  const tintCrateBox = (
    geo: THREE.BoxGeometry,
    localYOffset: number,
    isRail: boolean,
    uScale: number,
    vScale: number,
    vOffset = 0.08,
  ): THREE.BoxGeometry => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const nrm = geo.attributes.normal as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const invH = 1 / Math.max(0.05, h);
    for (let i = 0; i < pos.count; i++) {
      const yFrac = Math.max(0, Math.min(1, (pos.getY(i) + localYOffset + h * 0.5) * invH));
      const upFace = Math.max(0, nrm.getY(i));
      // Grounded inter-crate / sand-contact AO at bottom seam + soft Sahara dust collar + weathered driftwood-oak rail tone
      const seamAo = 0.68 + 0.32 * smoothstep(0.0, 0.24, yFrac);
      const lidSun = upFace * (isRail ? 0.14 : 0.12);
      const sandDust = Math.exp(-Math.pow((yFrac - 0.14) / 0.14, 2)) * 0.22;
      const base = (isRail ? 0.96 + yFrac * 0.14 : 0.88 + yFrac * 0.14) * seamAo + lidSun;
      // Grounded weathered desert timber (driftwood-oak) with gentle sunlit top bevels and cohesive rail/panel balance
      const r = base * (1.03 + upFace * 0.03);
      const g = base * (0.96 + upFace * 0.02);
      const b = base * (0.85 + upFace * 0.01);
      cols[i * 3] = Math.min(1.24, r * (1 - sandDust) + 1.12 * sandDust);
      cols[i * 3 + 1] = Math.min(1.16, g * (1 - sandDust) + 0.96 * sandDust);
      cols[i * 3 + 2] = Math.min(1.04, b * (1 - sandDust) + 0.72 * sandDust);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * uScale, uv.getY(i) * vScale + vOffset);
    }
    uv.needsUpdate = true;
    return geo;
  };

  // Recessed inner crate body (3 wide rough-sawn sun-bleached pine boards per panel, crisp & alias-free)
  woodParts.push({
    geometry: tintCrateBox(new THREE.BoxGeometry(w - 0.056, h - 0.056, d - 0.056), 0, false, 0.72, 0.30, 0.04),
    matrix: worldMatrix.clone(),
  });

  // Horizontal & vertical corner battens framing all sides
  const rail = 0.048;
  for (const ySign of [-1, 1]) {
    const ry = ySign * (h * 0.5 - rail * 0.5);
    woodParts.push({
      geometry: tintCrateBox(new THREE.BoxGeometry(w, rail, rail), ry, true, 0.82, 0.14, 0.18),
      matrix: toWorld(makeTransform(0, ry, d * 0.5 - rail * 0.5)),
    });
    woodParts.push({
      geometry: tintCrateBox(new THREE.BoxGeometry(w, rail, rail), ry, true, 0.82, 0.14, 0.34),
      matrix: toWorld(makeTransform(0, ry, -d * 0.5 + rail * 0.5)),
    });
    woodParts.push({
      geometry: tintCrateBox(new THREE.BoxGeometry(rail, rail, d), ry, true, 0.65, 0.14, 0.52),
      matrix: toWorld(makeTransform(w * 0.5 - rail * 0.5, ry, 0)),
    });
    woodParts.push({
      geometry: tintCrateBox(new THREE.BoxGeometry(rail, rail, d), ry, true, 0.65, 0.14, 0.68),
      matrix: toWorld(makeTransform(-w * 0.5 + rail * 0.5, ry, 0)),
    });
  }

  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      woodParts.push({
        geometry: tintCrateBox(new THREE.BoxGeometry(rail, h, rail), 0, true, 0.16, 0.42, 0.12),
        matrix: toWorld(makeTransform(xSign * (w * 0.5 - rail * 0.5), 0, zSign * (d * 0.5 - rail * 0.5))),
      });
    }
    // Rope carry handles on left & right ends
    ropeParts.push({
      geometry: new THREE.TorusGeometry(0.055, 0.01, 5, 8, Math.PI),
      matrix: toWorld(makeTransform(xSign * (w * 0.5 + 0.005), 0.02, 0, Math.PI, Math.PI / 2, 0)),
    });
  }

  // Proud diagonal cross-brace batten (front & back recessed panels) or vertical center cleat
  const innerW = Math.max(0.12, w - rail * 2 - 0.012);
  const innerH = Math.max(0.12, h - rail * 2 - 0.012);
  if (diagDir !== 0) {
    const diagLen = Math.hypot(innerW, innerH) * 0.94;
    const diagAngle = Math.atan2(innerH, innerW) * diagDir;
    for (const zSign of [-1, 1]) {
      woodParts.push({
        geometry: tintCrateBox(new THREE.BoxGeometry(diagLen, 0.036, 0.022), 0, true, 0.78, 0.13, 0.28),
        matrix: toWorld(makeTransform(0, 0, zSign * (d * 0.5 - 0.016), 0, 0, diagAngle)),
      });
    }
  } else {
    for (const zSign of [-1, 1]) {
      woodParts.push({
        geometry: tintCrateBox(new THREE.BoxGeometry(0.034, innerH, 0.020), 0, true, 0.14, 0.36, 0.42),
        matrix: toWorld(makeTransform(0, 0, zSign * (d * 0.5 - 0.016))),
      });
    }
  }

  // Subtle top lid battens so the top surface reads as planked & framed in elevated/walking views
  for (const xFrac of [-0.24, 0.24]) {
    woodParts.push({
      geometry: tintCrateBox(new THREE.BoxGeometry(0.034, 0.018, d - rail * 1.8), h * 0.5 - 0.018, true, 0.15, 0.44, 0.22),
      matrix: toWorld(makeTransform(w * xFrac, h * 0.5 - 0.018, 0)),
    });
  }
}

/**
 * Builds the open straw-lined crate (with resting torch, pry bar, and rayed bronze sun disc),
 * all 5 closed expedition crates, and the 2 galvanized metal cans.
 */
export function buildCratesAndCansGeometry(
  tier: CampTier,
  rng: SeededRandom,
): {
  crateWood: THREE.BufferGeometry;
  straw: THREE.BufferGeometry;
  ropes: THREE.BufferGeometry;
  metalCans: THREE.BufferGeometry;
  ironTools: THREE.BufferGeometry;
  bronzeDisc: THREE.BufferGeometry;
  goldBoss: THREE.BufferGeometry;
} {
  const cfg = CAMP_TIER_CONFIG[tier];
  const segs = cfg.radialSegments;
  const stream = rng.stream('camp-crates');

  const woodParts: GeometryPart[] = [];
  const strawParts: GeometryPart[] = [];
  const ropeParts: GeometryPart[] = [];
  const canParts: GeometryPart[] = [];
  const ironParts: GeometryPart[] = [];
  const bronzeParts: GeometryPart[] = [];
  const goldParts: GeometryPart[] = [];

  // 1. Open straw-lined wooden crate (1.1 × 0.3 × 0.6)
  {
    const [cx, cy, cz] = CAMP_OPEN_CRATE.centre;
    const [w, h, d] = CAMP_OPEN_CRATE.size;
    const m = makeTransform(cx, cy, cz, 0, CAMP_OPEN_CRATE.turnYDeg * DEG2RAD, 0);
    const toWorld = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(m, local);

    // Maps each rough-sawn slat to a single weathered plank strip (preventing 10-plank mipmap blur)
    const mapSlatUv = (
      geo: THREE.BoxGeometry,
      uScale: number,
      vScale: number,
      uOffset: number,
      vOffset: number,
    ): THREE.BoxGeometry => {
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * uScale + uOffset, uv.getY(i) * vScale + vOffset);
      }
      uv.needsUpdate = true;
      return geo;
    };

    const wallT = 0.032;
    const shadeOpenCrateGeo = (
      geo: THREE.BufferGeometry,
      fn: (x: number, y: number, z: number) => [number, number, number],
    ): THREE.BufferGeometry => {
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const [r, g, b] = fn(pos.getX(i), pos.getY(i), pos.getZ(i));
        cols[i * 3] = r;
        cols[i * 3 + 1] = g;
        cols[i * 3 + 2] = b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      return geo;
    };

    // Bottom floor planks (deep recessed interior floor shadow)
    woodParts.push({
      geometry: shadeOpenCrateGeo(
        mapSlatUv(new THREE.BoxGeometry(w - 0.02, 0.03, d - 0.02), 0.75, 0.25, 0.1, 0.1),
        () => [0.24, 0.20, 0.16],
      ),
      matrix: toWorld(makeTransform(0, -h * 0.5 + 0.015, 0)),
    });

    // Dark recessed shadow-gap strips behind slat openings (vertical cavity AO so crate interior reads hollow)
    const linerHeight = h - 0.04;
    const linerAo = (_x: number, y: number): [number, number, number] => {
      const t = Math.max(0, Math.min(1, (y + linerHeight * 0.5) / linerHeight));
      const shade = 0.16 + Math.pow(t, 1.8) * 0.44;
      return [shade, shade * 0.90, shade * 0.78];
    };
    for (const zSign of [-1, 1]) {
      woodParts.push({
        geometry: shadeOpenCrateGeo(
          mapSlatUv(new THREE.BoxGeometry(w - 0.04, linerHeight, 0.008, 1, 3, 1), 0.4, 0.012, 0.2, 0.006),
          (x, y) => linerAo(x, y),
        ),
        matrix: toWorld(makeTransform(0, 0, zSign * (d * 0.5 - wallT + 0.005))),
      });
    }
    for (const xSign of [-1, 1]) {
      // On the sunward right end (+X), keep the inner liner below the straw line so real sunset
      // sunlight slices cleanly through the upper slat gaps onto the metallic props inside the crate.
      const endLinerH = xSign > 0 ? linerHeight * 0.48 : linerHeight;
      const endLinerY = xSign > 0 ? -linerHeight * 0.26 : 0;
      woodParts.push({
        geometry: shadeOpenCrateGeo(
          mapSlatUv(new THREE.BoxGeometry(0.008, endLinerH, d - wallT * 2, 1, 3, 1), 0.4, 0.012, 0.3, 0.006),
          (x, y) => linerAo(x, y + endLinerY),
        ),
        matrix: toWorld(makeTransform(xSign * (w * 0.5 - wallT + 0.005), endLinerY, 0)),
      });
    }

    // 3 thick rough-sawn horizontal slats along front, back, left & right walls with crisp shadow gaps & plank stagger
    const slatH = (h - 0.030) / 3;
    const slatOuterTone: Array<[number, number, number]> = [
      [0.76, 0.70, 0.62], // bottom plank: grounded weathered driftwood-umber hugging the sand
      [0.86, 0.81, 0.74], // middle plank: sun-aged desert driftwood with rich grain contrast
      [0.98, 0.93, 0.85], // top plank: sun-bleached upper cedar catching warm rim light
    ];
    for (let s = 0; s < 3; s++) {
      const sy = -h * 0.5 + 0.028 + slatH * (s + 0.5);
      const stagger = s === 1 ? -0.004 : s === 2 ? 0.004 : 0.001;
      const vOff = 0.015 + s * 0.105; // distinct plank row in weatheredWood (repeatY=2 -> 0.10 = 1 full plank)
      const uOff = s * 0.29;
      const innerShade = s === 0 ? 0.24 : s === 1 ? 0.40 : 0.66;
      const [or, og, ob] = slatOuterTone[s];
      for (const zSign of [-1, 1]) {
        const frontGeo = shadeOpenCrateGeo(
          mapSlatUv(
            new THREE.BoxGeometry(w + 0.006, slatH * 0.72, wallT * 0.76 + stagger),
            0.62,
            0.092,
            uOff + (zSign > 0 ? 0.07 : 0.41),
            vOff,
          ),
          (_x, y, z) => {
            if (s === 2 && y > 0) {
              // Sunlit top-rim bevel catches crisp warm sky/sunlight along the open crate mouth
              return [1.24, 1.18, 1.08];
            }
            if (z * zSign < 0) {
              return [innerShade, innerShade * 0.91, innerShade * 0.82];
            }
            const botFade = s === 0 && y < 0 ? 0.86 : 1.0;
            return [or * botFade, og * botFade, ob * botFade];
          },
        );
        woodParts.push({
          geometry: frontGeo,
          matrix: toWorld(
            makeTransform(0, sy, zSign * (d * 0.5 - wallT * 0.38 + stagger * 0.5)),
          ),
        });
      }
      for (const xSign of [-1, 1]) {
        const endGeo = shadeOpenCrateGeo(
          mapSlatUv(
            new THREE.BoxGeometry(wallT * 0.76 + stagger, slatH * 0.72, d - wallT * 2),
            0.38,
            0.092,
            uOff + (xSign > 0 ? 0.19 : 0.53),
            vOff + 0.04,
          ),
          (x, y) => {
            if (s === 2 && y > 0) {
              return [1.24, 1.18, 1.08];
            }
            if (x * xSign < 0) {
              return [innerShade, innerShade * 0.91, innerShade * 0.82];
            }
            const botFade = s === 0 && y < 0 ? 0.86 : 1.0;
            return [or * botFade, og * botFade, ob * botFade];
          },
        );
        woodParts.push({
          geometry: endGeo,
          matrix: toWorld(
            makeTransform(xSign * (w * 0.5 - wallT * 0.38 + stagger * 0.5), sy, 0),
          ),
        });
      }
    }

    // Bold outer vertical corner battens, end-wall rustic grip cleats, and rusted iron nail heads (strictly outside inner footprint)
    for (const xSign of [-1, 1]) {
      for (const zSign of [-1, 1]) {
        woodParts.push({
          geometry: shadeOpenCrateGeo(
            mapSlatUv(new THREE.BoxGeometry(0.048, h + 0.004, 0.018), 0.18, 0.16, 0.12, 0.08),
            (_x, y) => (y > 0 ? [1.06, 1.01, 0.93] : [0.72, 0.67, 0.60]),
          ),
          matrix: toWorld(
            makeTransform(xSign * (w * 0.5 - 0.022), 0.002, zSign * (d * 0.5 + 0.008)),
          ),
        });
        // 3 rusted iron nail heads pinning each horizontal slat to the outer corner batten
        for (let s = 0; s < 3; s++) {
          const sy = -h * 0.5 + 0.028 + slatH * (s + 0.5);
          ironParts.push({
            geometry: new THREE.BoxGeometry(0.009, 0.009, 0.006),
            matrix: toWorld(
              makeTransform(xSign * (w * 0.5 - 0.022), sy, zSign * (d * 0.5 + 0.018)),
            ),
          });
        }
        // Subtle burnished-brass corner reinforcing L-strap & upper rivet capping the outer upper corner batten
        // (strictly outside inner crate footprint so interactive tools stay 100% clear)
        goldParts.push({
          geometry: new THREE.BoxGeometry(0.054, 0.012, 0.022),
          matrix: toWorld(
            makeTransform(xSign * (w * 0.5 - 0.022), h * 0.5 - 0.006, zSign * (d * 0.5 + 0.009)),
          ),
        });
        goldParts.push({
          geometry: new THREE.BoxGeometry(0.014, 0.012, 0.056),
          matrix: toWorld(
            makeTransform(xSign * (w * 0.5 + 0.002), h * 0.5 - 0.006, zSign * (d * 0.5 - 0.020)),
          ),
        });
      }
      // End-wall top & bottom rustic frame cleats + dark recessed hand-hold slot pocket (S01 left end of crate)
      woodParts.push({
        geometry: shadeOpenCrateGeo(
          mapSlatUv(new THREE.BoxGeometry(0.018, 0.040, d * 0.62), 0.32, 0.08, 0.25, 0.11),
          (_x, y) => (y > 0 ? [1.26, 1.22, 1.14] : [1.14, 1.09, 1.00]),
        ),
        matrix: toWorld(makeTransform(xSign * (w * 0.5 + 0.008), h * 0.27, 0)),
      });
      woodParts.push({
        geometry: shadeOpenCrateGeo(
          mapSlatUv(new THREE.BoxGeometry(0.018, 0.036, d * 0.62), 0.32, 0.08, 0.45, 0.21),
          (_x, y) => (y > 0 ? [1.06, 1.01, 0.92] : [0.94, 0.89, 0.80]),
        ),
        matrix: toWorld(makeTransform(xSign * (w * 0.5 + 0.008), -h * 0.28, 0)),
      });
      woodParts.push({
        geometry: shadeOpenCrateGeo(
          mapSlatUv(new THREE.BoxGeometry(0.008, 0.036, 0.14), 0.15, 0.04, 0.10, 0.02),
          () => [0.14, 0.11, 0.09],
        ),
        matrix: toWorld(makeTransform(xSign * (w * 0.5 + 0.002), h * 0.02, 0)),
      });
    }

    // 4 inner corner cleats (strong vertical interior corner shadow gradient)
    for (const xSign of [-1, 1]) {
      for (const zSign of [-1, 1]) {
        woodParts.push({
          geometry: shadeOpenCrateGeo(
            mapSlatUv(new THREE.BoxGeometry(0.045, h, 0.045, 1, 3, 1), 0.16, 0.16, 0.05, 0.02),
            (_x, y) => {
              const t = Math.max(0, Math.min(1, (y + h * 0.5) / h));
              const shade = 0.22 + Math.pow(t, 1.5) * 0.62;
              return [shade, shade * 0.92, shade * 0.84];
            },
          ),
          matrix: toWorld(
            makeTransform(xSign * (w * 0.5 - 0.045), 0, zSign * (d * 0.5 - 0.045)),
          ),
        });
      }
    }

    // Recessed golden-brown straw base bed with deep perimeter & under-tool cavity AO + crisp crisscrossed 3D golden straw tufts
    const bedW = w - 0.09;
    const bedH = h * 0.42;
    const bedD = d - 0.09;
    const bedGeo = new THREE.BoxGeometry(bedW, bedH, bedD, 8, 2, 6);
    {
      const pos = bedGeo.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const pz = pos.getZ(i);
        const edgeX = Math.abs(px) / (bedW * 0.5);
        const edgeZ = Math.abs(pz) / (bedD * 0.5);
        const edgeProx = Math.max(edgeX, edgeZ);
        // Deep shadow trough around all 4 interior walls + darker floor underside
        const wallAo = 1.0 - smoothstep(0.45, 1.0, edgeProx) * 0.68;
        const heightAo = 0.42 + smoothstep(-bedH * 0.5, bedH * 0.5, py) * 0.58;
        // Soft contact shadows beneath the resting torch, pry bar, and bronze sun disc
        const dDisc = Math.hypot((px - 0.26) / 0.20, (pz + 0.06) / 0.18);
        const dTorch = Math.hypot((px + 0.02) / 0.34, (pz - 0.08) / 0.12);
        const dPry = Math.hypot((px + 0.16) / 0.32, (pz + 0.12) / 0.10);
        const toolAo =
          1.0 -
          Math.max(
            smoothstep(1.18, 0.18, dDisc) * 0.54,
            smoothstep(1.18, 0.18, dTorch) * 0.52,
            smoothstep(1.18, 0.18, dPry) * 0.50,
          );
        const shade = Math.max(0.14, 0.72 * wallAo * heightAo * toolAo);
        cols[i * 3] = shade * 1.08;
        cols[i * 3 + 1] = shade * 0.86;
        cols[i * 3 + 2] = shade * 0.50;
      }
      bedGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    }
    strawParts.push({
      geometry: bedGeo,
      matrix: toWorld(makeTransform(0, -0.045, 0)),
    });
    const stalkCount = tier === 'film' ? 320 : 225;
    for (let i = 0; i < stalkCount; i++) {
      const isTuft = i % 3 === 0;
      const len = isTuft ? stream.range(0.17, 0.32) : stream.range(0.14, 0.28);
      const width = stream.range(0.0034, 0.0066);
      const thick = stream.range(0.0020, 0.0040);
      const maxX = Math.max(0.08, w * 0.46 - len * 0.42);
      const maxZ = Math.max(0.06, d * 0.44 - len * 0.42);
      const sx = stream.range(-maxX, maxX);
      const sz = stream.range(-maxZ, maxZ);
      const rimFrac = Math.max(Math.abs(sx) / (w * 0.46), Math.abs(sz) / (d * 0.44));
      const edgeLift = rimFrac > 0.65 ? stream.range(0.018, 0.056) : 0;
      const sy = 0.022 + stream.range(0, isTuft ? 0.072 : 0.052) + edgeLift;
      const ry = stream.range(0, Math.PI);
      const rx = isTuft ? stream.range(-0.52, 0.52) : stream.range(-0.24, 0.24);
      const rz = isTuft ? stream.range(-0.42, 0.42) : stream.range(-0.20, 0.20);
      // Darker shaded stalks deeper in the cavity, nestled under the three tools & in the shadowed -X/+Z corner; bright sunlit pale-wheat tips on top
      const stalkGeo = new THREE.BoxGeometry(len, thick, width);
      const depthFrac = Math.max(0, Math.min(1, (sy - 0.022) / 0.095));
      const rimDim = 1.0 - smoothstep(0.60, 1.0, rimFrac) * 0.46;
      const dDiscS = Math.hypot((sx - 0.26) / 0.21, (sz + 0.06) / 0.19);
      const dTorchS = Math.hypot((sx + 0.02) / 0.35, (sz - 0.08) / 0.13);
      const dPryS = Math.hypot((sx + 0.16) / 0.33, (sz + 0.12) / 0.11);
      const stalkToolAo =
        1.0 -
        Math.max(
          smoothstep(1.15, 0.20, dDiscS) * 0.44,
          smoothstep(1.15, 0.20, dTorchS) * 0.40,
          smoothstep(1.15, 0.20, dPryS) * 0.38,
        ) *
          (1.0 - depthFrac * 0.38);
      // Warm sunset light enters from +X/-Z; inner -X/+Z crate corner holds deeper amber cavity shadow
      const sunBias = 0.86 + 0.22 * smoothstep(-w * 0.45, w * 0.45, sx - sz * 0.5);
      const tipTone = i % 4 === 0 ? 1.42 : i % 4 === 1 ? 1.18 : i % 4 === 2 ? 0.86 : 0.64;
      const sShade = Math.min(1.52, (0.30 + depthFrac * 1.02) * rimDim * stalkToolAo * sunBias * tipTone);
      const sPos = stalkGeo.attributes.position as THREE.BufferAttribute;
      const sCols = new Float32Array(sPos.count * 3);
      for (let v = 0; v < sPos.count; v++) {
        // Crisp sunlit golden-wheat tip brightening toward ends of each stalk
        const endLift = 0.86 + 0.28 * (Math.abs(sPos.getX(v)) / (len * 0.5));
        sCols[v * 3] = Math.min(1.56, sShade * endLift * 1.14);
        sCols[v * 3 + 1] = Math.min(1.44, sShade * endLift * 1.05);
        sCols[v * 3 + 2] = Math.min(1.12, sShade * endLift * 0.78);
      }
      stalkGeo.setAttribute('color', new THREE.BufferAttribute(sCols, 3));
      strawParts.push({
        geometry: stalkGeo,
        matrix: toWorld(makeTransform(sx, sy, sz, rx, ry, rz)),
      });
    }
    // The three tools (torch, pry bar, sun disc) are placed as single interactive pickup meshes
    // inside this crate's straw bed by BlockoutScene (using INITIAL_TOOL_POSITIONS and
    // CRATE_TOOL_ROTATIONS in src/hands/tools.ts) so each tool is seen once and disappears when taken.
  }

  // 2. Closed camp crates (5 total across 3 layout groups)
  for (const groupSpec of CAMP_CLOSED_CRATES) {
    const [cx, cy, cz] = groupSpec.centre;
    const rotY = groupSpec.turnYDeg * DEG2RAD;
    const baseMat = makeTransform(cx, cy, cz, 0, rotY, 0);

    if (groupSpec.stackCount === 3) {
      // 2 base crates (0.8 × 0.45 × 0.5) side by side + 1 crate centered on top
      const leftBottom = new THREE.Matrix4().multiplyMatrices(
        baseMat,
        makeTransform(-0.4, -0.225, 0),
      );
      const rightBottom = new THREE.Matrix4().multiplyMatrices(
        baseMat,
        makeTransform(0.4, -0.225, 0.02, 0, 0.04, 0),
      );
      const topCrate = new THREE.Matrix4().multiplyMatrices(
        baseMat,
        makeTransform(-0.08, 0.225, -0.01, 0, -0.06, 0),
      );
      appendClosedCrate(woodParts, ropeParts, leftBottom, 0.78, 0.45, 0.5, 1);
      appendClosedCrate(woodParts, ropeParts, rightBottom, 0.78, 0.45, 0.5, -1);
      appendClosedCrate(woodParts, ropeParts, topCrate, 0.78, 0.45, 0.5, 0);
    } else {
      appendClosedCrate(
        woodParts,
        ropeParts,
        baseMat,
        groupSpec.size[0],
        groupSpec.size[1],
        groupSpec.size[2],
        groupSpec.id.includes('table') ? 1 : 0,
      );
    }
  }

  // 3. Two ribbed weathered galvanized expedition petrol/water cans with individual proportions & dusty tin patina (camp.metal-cans)
  {
    const [cx, cy, cz] = CAMP_METAL_CANS.centre;
    const baseMat = makeTransform(cx, cy, cz, 0, CAMP_METAL_CANS.turnYDeg * DEG2RAD, 0);
    const canConfigs: Array<{
      ox: number;
      oy: number;
      oz: number;
      yaw: number;
      rScale: number;
      hScale: number;
      spoutAngle: number;
      tint: [number, number, number];
      dents: Array<{ angle: number; y: number; depth: number; rAng: number; rY: number }>;
    }> = [
      // Left can: slightly taller, cool galvanized pewter-zinc with small body dents & brushed sheen
      {
        ox: -0.158,
        oy: 0.004,
        oz: 0.022,
        yaw: 0.24,
        rScale: 0.96,
        hScale: 1.04,
        spoutAngle: -0.38,
        tint: [0.94, 0.96, 0.98],
        dents: [
          { angle: 0.35, y: 0.035, depth: 0.013, rAng: 0.55, rY: 0.048 },
          { angle: 1.45, y: -0.045, depth: 0.011, rAng: 0.48, rY: 0.042 },
          { angle: -0.85, y: -0.015, depth: 0.010, rAng: 0.52, rY: 0.045 },
        ],
      },
      // Right can: slightly stockier, weathered brushed tin-steel with subtle scuffing & dings
      {
        ox: 0.156,
        oy: -0.008,
        oz: -0.024,
        yaw: -0.58,
        rScale: 1.04,
        hScale: 0.94,
        spoutAngle: -0.48,
        tint: [0.98, 0.95, 0.89],
        dents: [
          { angle: 0.82, y: -0.025, depth: 0.014, rAng: 0.58, rY: 0.050 },
          { angle: 1.95, y: 0.042, depth: 0.011, rAng: 0.46, rY: 0.040 },
          { angle: -0.40, y: 0.012, depth: 0.010, rAng: 0.50, rY: 0.044 },
        ],
      },
    ];
    const paintCanPart = (
      geo: THREE.BufferGeometry,
      localY: number,
      tint: [number, number, number],
      isAccent = false,
      dents?: Array<{ angle: number; y: number; depth: number; rAng: number; rY: number }>,
    ) => {
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        let px = pos.getX(i);
        const pyLocal = pos.getY(i);
        let pz = pos.getZ(i);
        let dentStrength = 0;
        if (dents && dents.length > 0) {
          const rad = Math.hypot(px, pz);
          if (rad > 0.02) {
            const ang = Math.atan2(px, pz);
            for (const d of dents) {
              let da = ang - d.angle;
              while (da > Math.PI) da -= Math.PI * 2;
              while (da < -Math.PI) da += Math.PI * 2;
              const dy = pyLocal - d.y;
              const dist2 = (da / d.rAng) * (da / d.rAng) + (dy / d.rY) * (dy / d.rY);
              if (dist2 < 1.0) {
                const falloff = (1 - dist2) * (1 - dist2);
                const push = d.depth * falloff;
                const scale = Math.max(0.75, (rad - push) / rad);
                px *= scale;
                pz *= scale;
                dentStrength = Math.max(dentStrength, falloff);
              }
            }
            pos.setXYZ(i, px, pyLocal, pz);
          }
        }
        const py = pyLocal + localY;
        // Warm sun-baked Sahara dust gradient along lower body, dark grime in dent hollows, crisp sunlit top shoulder bevel rim
        const tH = Math.max(0, Math.min(1, (py + 0.175) / 0.36));
        const dust = Math.pow(Math.max(0, 1 - tH * 1.55), 1.35);
        const footContact = 1.0 - smoothstep(0.0, 0.135, tH);
        const scuffWave = Math.sin(px * 44 + py * 31 + pz * 37) * 0.55 + Math.cos(px * 23 - py * 47 + pz * 19) * 0.45;
        const paintChip = smoothstep(0.10, 0.58, scuffWave);
        const darkGrime = smoothstep(-0.22, -0.72, scuffWave) * 0.16;
        const upperWarmth = smoothstep(0.28, 0.90, tH);
        // Subtle rolled shoulder weld crease & soft shadow grooves tucked under the two swaged belly strengthening ribs
        const shoulderSeam = Math.exp(-Math.pow((tH - 0.65) / 0.036, 2)) * 0.24;
        const shoulderBevelRim = Math.exp(-Math.pow((tH - 0.78) / 0.088, 2)) * 0.28;
        const bellyRibSeam =
          (Math.exp(-Math.pow((tH - 0.27) / 0.028, 2)) + Math.exp(-Math.pow((tH - 0.49) / 0.028, 2))) * 0.18;
        // Proud rolled ribs & upper neck rims catch bright sunlit brushed-tin sheen; bottom chime holds grounded shadow
        const accentShade = isAccent ? (tH < 0.14 ? 0.72 : 1.28) : 1.0;
        // Base weathered galvanized tin -> light oxidized patina -> brushed silver-zinc sheen
        let r = tint[0] * (1 - darkGrime) + 0.54 * darkGrime;
        let g = tint[1] * (1 - darkGrime) + 0.52 * darkGrime;
        let b = tint[2] * (1 - darkGrime) + 0.50 * darkGrime;
        // Scuffed highlights & sunlit top shoulder bevel rim expose bright warm-silver brushed metal sheen
        r = r * (1 - paintChip * 0.36) + (1.26 + upperWarmth * 0.12) * (paintChip * 0.36) + shoulderBevelRim * 1.15;
        g = g * (1 - paintChip * 0.36) + (1.24 + upperWarmth * 0.10) * (paintChip * 0.36) + shoulderBevelRim * 1.08;
        b = b * (1 - paintChip * 0.36) + (1.20 + upperWarmth * 0.08) * (paintChip * 0.36) + shoulderBevelRim * 0.96;
        // Dent hollows hold subtle warm oxidized grime
        if (dentStrength > 0) {
          const dm = dentStrength * 0.36;
          r = r * (1 - dm) + 0.46 * dm;
          g = g * (1 - dm) + 0.43 * dm;
          b = b * (1 - dm) + 0.40 * dm;
        }
        // Sun-baked warm Sahara ochre dust gradient along lower third & soft sand-contact chime AO along the base rim
        const sandCoat = dust * 0.68;
        const baseShade = (1 - footContact * 0.34) * (1 - shoulderSeam) * (1 - bellyRibSeam) * accentShade;
        r = Math.min(1.44, (r * (1 - sandCoat) + 1.02 * sandCoat) * baseShade);
        g = Math.min(1.38, (g * (1 - sandCoat) + 0.80 * sandCoat) * baseShade);
        b = Math.min(1.30, (b * (1 - sandCoat) + 0.54 * sandCoat) * baseShade);
        cols[i * 3] = r;
        cols[i * 3 + 1] = g;
        cols[i * 3 + 2] = b;
      }
      if (dents && dents.length > 0) {
        geo.computeVertexNormals();
      }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      return geo;
    };
    for (const cfgCan of canConfigs) {
      const cm = new THREE.Matrix4().multiplyMatrices(
        baseMat,
        makeTransform(cfgCan.ox, cfgCan.oy, cfgCan.oz, 0, cfgCan.yaw, 0),
      );
      const rs = cfgCan.rScale;
      const hs = cfgCan.hScale;
      // Main cylindrical body (subdivided vertically to hold real concave tin dents & scuffed zinc patina)
      canParts.push({
        geometry: paintCanPart(
          new THREE.CylinderGeometry(0.104 * rs, 0.108 * rs, 0.245 * hs, Math.max(segs, 16), 6),
          -0.052 * hs,
          cfgCan.tint,
          false,
          cfgCan.dents,
        ),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, -0.052 * hs, 0)),
      });
      // Raised bottom foot chime + 3 horizontal stiffening ribs around the body (S01 silhouette)
      for (const ribY of [-0.168, -0.095, -0.005, 0.066]) {
        canParts.push({
          geometry: paintCanPart(new THREE.TorusGeometry(0.106 * rs, 0.0068, 5, segs), ribY * hs, cfgCan.tint, true),
          matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, ribY * hs, 0, Math.PI / 2, 0, 0)),
        });
      }
      // Tapered conical shoulder collar + rolled top rim bead
      canParts.push({
        geometry: paintCanPart(new THREE.CylinderGeometry(0.068 * rs, 0.104 * rs, 0.058 * hs, segs), 0.098 * hs, cfgCan.tint),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, 0.098 * hs, 0)),
      });
      canParts.push({
        geometry: paintCanPart(new THREE.TorusGeometry(0.068 * rs, 0.0060, 5, segs), 0.126 * hs, cfgCan.tint, true),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, 0.126 * hs, 0, Math.PI / 2, 0, 0)),
      });
      // Offset filler neck collar with rolled lip rim + seated tapered natural cork stopper
      canParts.push({
        geometry: paintCanPart(new THREE.CylinderGeometry(0.023, 0.026, 0.024, 10), 0.136 * hs, cfgCan.tint, false),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(-0.026 * rs, 0.136 * hs, 0.015)),
      });
      // Rolled metallic collar rim ring seated right beneath the cork stopper
      canParts.push({
        geometry: paintCanPart(new THREE.TorusGeometry(0.024, 0.0046, 5, 10), 0.148 * hs, [1.06, 0.94, 0.72], true),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(-0.026 * rs, 0.148 * hs, 0.015, Math.PI / 2, 0, 0)),
      });
      // Tapered porous warm cork stopper protruding from the filler collar (matte woodParts material, 0 extra draw calls)
      const corkGeo = new THREE.CylinderGeometry(0.021, 0.017, 0.028, 10);
      const corkPos = corkGeo.attributes.position as THREE.BufferAttribute;
      const corkCols = new Float32Array(corkPos.count * 3);
      for (let i = 0; i < corkPos.count; i++) {
        const cyLocal = corkPos.getY(i);
        const topWear = smoothstep(-0.008, 0.014, cyLocal);
        corkCols[i * 3] = 1.24 - topWear * 0.18;
        corkCols[i * 3 + 1] = 0.92 - topWear * 0.18;
        corkCols[i * 3 + 2] = 0.56 - topWear * 0.14;
      }
      corkGeo.setAttribute('color', new THREE.BufferAttribute(corkCols, 3));
      woodParts.push({
        geometry: corkGeo,
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(-0.026 * rs, 0.160 * hs, 0.015)),
      });
      // Angled pouring spout with rolled lip rim
      canParts.push({
        geometry: paintCanPart(new THREE.CylinderGeometry(0.012, 0.019, 0.076, 8), 0.138 * hs, cfgCan.tint, true),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0.048 * rs, 0.138 * hs, -0.01, 0, 0, cfgCan.spoutAngle)),
      });
      // Smooth curved bent-steel bail carry handle spanning the shoulder collar
      canParts.push({
        geometry: paintCanPart(new THREE.TorusGeometry(0.049 * rs, 0.0072, 6, 12, Math.PI), 0.128 * hs, cfgCan.tint, true),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, 0.128 * hs, 0)),
      });
      for (const hSign of [-1, 1]) {
        canParts.push({
          geometry: paintCanPart(new THREE.CylinderGeometry(0.009, 0.011, 0.018, 6), 0.124 * hs, cfgCan.tint, false),
          matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(hSign * 0.049 * rs, 0.124 * hs, 0)),
        });
      }
    }
  }

  return {
    crateWood: mergeGeometryParts(woodParts),
    straw: mergeGeometryParts(strawParts),
    ropes: mergeGeometryParts(ropeParts),
    metalCans: mergeGeometryParts(canParts),
    ironTools: mergeGeometryParts(ironParts),
    bronzeDisc: mergeGeometryParts(bronzeParts),
    goldBoss: mergeGeometryParts(goldParts),
  };
}

/**
 * Builds the folding wooden trestle map table, flat parchment map, 2 rolled maps,
 * 2 smooth map-holding stones, open leather field journal, and lit brass-and-glass oil lamp.
 */
export function buildMapTableAndPropsGeometry(
  tier: CampTier,
): {
  tableWood: THREE.BufferGeometry;
  parchment: THREE.BufferGeometry;
  journalLeather: THREE.BufferGeometry;
  journalPages: THREE.BufferGeometry;
  stones: THREE.BufferGeometry;
  brassLamp: THREE.BufferGeometry;
  lampGlass: THREE.BufferGeometry;
  flameCore: THREE.BufferGeometry;
  flameOuter: THREE.BufferGeometry;
} {
  const cfg = CAMP_TIER_CONFIG[tier];
  const segs = cfg.radialSegments;

  const [tx, ty, tz] = CAMP_MAP_TABLE.centre;
  const [tw, th, td] = CAMP_MAP_TABLE.size; // 1.5, 0.75, 0.7
  const tableMat = makeTransform(tx, ty, tz, 0, CAMP_MAP_TABLE.turnYDeg * DEG2RAD, 0);
  const toTableWorld = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(tableMat, local);

  const woodParts: GeometryPart[] = [];
  const parchmentParts: GeometryPart[] = [];
  const leatherParts: GeometryPart[] = [];
  const pageParts: GeometryPart[] = [];
  const stoneParts: GeometryPart[] = [];
  const brassParts: GeometryPart[] = [];
  const glassParts: GeometryPart[] = [];

  // Exact oil-lamp centre in table-local coordinates for tabletop contact shadow & warm amber lamp spill
  const tblRad = CAMP_MAP_TABLE.turnYDeg * DEG2RAD;
  const lampDxW = CAMP_OIL_LAMP.centre[0] - tx;
  const lampDzW = CAMP_OIL_LAMP.centre[2] - tz;
  const lampLocalX = lampDxW * Math.cos(tblRad) - lampDzW * Math.sin(tblRad);
  const lampLocalZ = lampDxW * Math.sin(tblRad) + lampDzW * Math.cos(tblRad);

  // Tabletop: 5 weathered planks across depth (top surface at local y = +th/2 = +0.375)
  // Subdivided along X/Z so contact shadows under scrolls/lamp/journal and warm lamp spill read smoothly
  const plankCount = 5;
  const plankD = (td - 0.04) / plankCount;
  const topY = th * 0.5 - 0.018;
  for (let p = 0; p < plankCount; p++) {
    const pz = -td * 0.5 + 0.02 + plankD * (p + 0.5);
    const plankGeo = new THREE.BoxGeometry(tw, 0.036, plankD * 0.988, 24, 1, 3);
    // Remap each tabletop plank UV to a single distinct plank band in weatheredWood (repeat 2x2)
    // and keep texture u strictly inside [0.12, 0.86] so painted end-nail dots & fake sub-plank seams don't alias on the tabletop
    const pUv = plankGeo.attributes.uv as THREE.BufferAttribute;
    const uOffset = 0.06 + (p % 2) * 0.03;
    const vOffset = p * 0.1 + 0.01;
    for (let i = 0; i < pUv.count; i++) {
      pUv.setXY(i, pUv.getX(i) * 0.34 + uOffset, pUv.getY(i) * 0.08 + vOffset);
    }
    pUv.needsUpdate = true;
    const pp = plankGeo.attributes.position as THREE.BufferAttribute;
    const pCols = new Float32Array(pp.count * 3);
    for (let i = 0; i < pp.count; i++) {
      const vx = pp.getX(i);
      const vy = pp.getY(i);
      const vz = pz + pp.getZ(i);
      let r = 1.0;
      let g = 1.0;
      let b = 1.0;
      if (vy > 0.0) {
        let ao = 1.0;
        // Left scroll contact shadow (centre (-0.60, -0.14), len 0.54, yaw 0.10)
        {
          const dx = vx - -0.60;
          const dz = vz - -0.14;
          const ca = Math.cos(0.10);
          const sa = Math.sin(0.10);
          const sx = dx * ca + dz * sa;
          const sz = -dx * sa + dz * ca;
          const dAlong = Math.max(0, Math.abs(sz) - 0.27);
          const dAcross = Math.max(0, Math.abs(sx) - 0.048);
          const d = Math.hypot(dAcross, dAlong);
          ao = Math.min(ao, 0.34 + 0.66 * smoothstep(0.0, 0.095, d));
        }
        // Right scroll contact shadow (centre (+0.55, +0.05), len 0.68, yaw -0.14)
        {
          const dx = vx - 0.55;
          const dz = vz - 0.05;
          const ca = Math.cos(-0.14);
          const sa = Math.sin(-0.14);
          const sx = dx * ca + dz * sa;
          const sz = -dx * sa + dz * ca;
          const dAlong = Math.max(0, Math.abs(sz) - 0.34);
          const dAcross = Math.max(0, Math.abs(sx) - 0.052);
          const d = Math.hypot(dAcross, dAlong);
          ao = Math.min(ao, 0.32 + 0.68 * smoothstep(0.0, 0.10, d));
        }
        // Open leather journal contact shadow (centre (-0.46, +0.21), 0.28 x 0.20, yaw 0.28)
        {
          const dx = vx - -0.46;
          const dz = vz - 0.21;
          const ca = Math.cos(0.28);
          const sa = Math.sin(0.28);
          const sx = dx * ca + dz * sa;
          const sz = -dx * sa + dz * ca;
          const d = Math.hypot(Math.max(0, Math.abs(sx) - 0.145), Math.max(0, Math.abs(sz) - 0.105));
          ao = Math.min(ao, 0.38 + 0.62 * smoothstep(0.0, 0.075, d));
        }
        // Oil lamp brass base tight contact shadow ring
        const dLamp = Math.hypot(vx - lampLocalX, vz - lampLocalZ);
        ao = Math.min(ao, 0.26 + 0.74 * smoothstep(0.052, 0.115, dLamp));
        // Subtle shadow crease beneath the unrolled parchment map edge
        {
          const dx = vx - -0.04;
          const dz = vz - 0.02;
          const d = Math.hypot(Math.max(0, Math.abs(dx) - 0.455), Math.max(0, Math.abs(dz) - 0.255));
          ao = Math.min(ao, 0.76 + 0.24 * smoothstep(0.0, 0.055, d));
        }
        // Subtle plank-to-plank seam bevel darkening & natural per-plank weathered timber tone variation
        const plankEdge = smoothstep(plankD * 0.36, plankD * 0.495, Math.abs(pp.getZ(i)));
        ao *= 1.0 - plankEdge * 0.22;
        const plankTone = 0.76 + ((p * 37) % 5) * 0.03;
        // Warm golden-amber lamp spill across the right half of the tabletop (outside the brass foot shadow)
        const spill = Math.pow(Math.max(0, 1.0 - dLamp / 0.62), 1.65) * smoothstep(0.048, 0.10, dLamp);
        r = ao * plankTone * (1.02 + spill * 0.46);
        g = ao * plankTone * (0.96 + spill * 0.22);
        b = ao * plankTone * (0.86 - spill * 0.14);
      } else {
        // Underside & side edges softly shaded with warm desert sand-bounce under the overhanging tabletop lip
        r = 0.64;
        g = 0.58;
        b = 0.50;
      }
      pCols[i * 3] = Math.min(1.45, r);
      pCols[i * 3 + 1] = Math.min(1.25, g);
      pCols[i * 3 + 2] = Math.min(1.05, b);
    }
    plankGeo.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
    woodParts.push({
      geometry: plankGeo,
      matrix: toTableWorld(makeTransform(0, topY, pz)),
    });
  }

  // Helper to shade trestle under-structure with soft under-tabletop shadow AO, pivot AO, & warm Sahara sand-bounce
  const shadeTrestleWood = (
    geo: THREE.BufferGeometry,
    localYCenter: number,
    isVerticalLeg = false,
  ): THREE.BufferGeometry => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const wy = localYCenter + pos.getY(i); // approximate table-local Y (-0.375 at sand .. +0.355 under top)
      // Soft overhang shadow directly beneath tabletop, opening into warm sun-bleached dry-oak timber mid-leg
      const underTopShade = 1.0 - smoothstep(0.06, 0.35, wy) * 0.44;
      // Subtle scissor-pivot crossing AO at mid-leg crossing (wy ~ -0.02)
      const pivotAo = isVerticalLeg ? 1.0 - Math.exp(-Math.pow((wy + 0.02) / 0.085, 2)) * 0.20 : 1.0;
      // Grounded sand-contact AO right where the wooden feet enter the desert sand (wy < -0.29)
      const footContactAo = 0.56 + 0.44 * smoothstep(-0.375, -0.275, wy);
      // Warm wind-blown Sahara sand dusting & desert floor bounce along the lower legs (-0.32 .. -0.16)
      const dustMask = Math.exp(-Math.pow((wy + 0.24) / 0.075, 2)) * 0.22;
      const base = 0.92 * underTopShade * pivotAo * footContactAo;
      cols[i * 3] = Math.min(1.22, base * 1.02 * (1 - dustMask) + 1.06 * dustMask);
      cols[i * 3 + 1] = Math.min(1.14, base * 0.95 * (1 - dustMask) + 0.91 * dustMask);
      cols[i * 3 + 2] = Math.min(1.02, base * 0.85 * (1 - dustMask) + 0.68 * dustMask);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  };

  // Underside cross cleats (deeply shaded directly beneath the overhanging planks)
  for (const xSign of [-1, 1]) {
    woodParts.push({
      geometry: shadeTrestleWood(new THREE.BoxGeometry(0.05, 0.04, td * 0.88), topY - 0.038),
      matrix: toTableWorld(makeTransform(xSign * (tw * 0.34), topY - 0.038, 0)),
    });
  }

  // Crossed folding X-frame trestle legs in X-Y plane (clearly visible X silhouettes at left & right ends like S01, tucked clear of the right-edge closed crate)
  const legH = th - 0.04; // 0.71 m vertical rise from sand floor (-th/2) to underside of tabletop
  const xSpan = 0.24;
  const legLen = Math.hypot(legH, xSpan);
  const legTiltZ = Math.atan2(xSpan, legH);
  for (const xSign of [-1, 1]) {
    const lx = xSign * (tw * 0.20);
    for (const zSign of [-1, 1]) {
      const lz = zSign * (td * 0.30);
      // Outer & inner scissor legs offset slightly in Z so they cross cleanly at the pivot bolt
      woodParts.push({
        geometry: shadeTrestleWood(new THREE.BoxGeometry(0.042, legLen, 0.032, 1, 6, 1), -0.02, true),
        matrix: toTableWorld(makeTransform(lx, -0.02, lz + zSign * 0.016, 0, 0, legTiltZ)),
      });
      woodParts.push({
        geometry: shadeTrestleWood(new THREE.BoxGeometry(0.042, legLen, 0.032, 1, 6, 1), -0.02, true),
        matrix: toTableWorld(makeTransform(lx, -0.02, lz - zSign * 0.016, 0, 0, -legTiltZ)),
      });
      // Forged brass scissor pivot bolt & washer head at each X-trestle crossing
      brassParts.push({
        geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.072, 7),
        matrix: toTableWorld(makeTransform(lx, -0.02, lz, Math.PI / 2, 0, 0)),
      });
    }
    // Front-to-back cross-tie bars at lower leg base & central pivot axis
    woodParts.push({
      geometry: shadeTrestleWood(new THREE.BoxGeometry(0.034, 0.034, td * 0.64), -0.02),
      matrix: toTableWorld(makeTransform(lx, -0.02, 0)),
    });
    for (const footSign of [-1, 1]) {
      woodParts.push({
        geometry: shadeTrestleWood(new THREE.BoxGeometry(0.032, 0.032, td * 0.64), -th * 0.36),
        matrix: toTableWorld(makeTransform(lx + footSign * (xSpan * 0.36), -th * 0.36, 0)),
      });
    }
  }
  // Slender recessed longitudinal bottom stretcher rail connecting left and right X-trestles cleanly
  woodParts.push({
    geometry: shadeTrestleWood(new THREE.BoxGeometry(tw * 0.40, 0.030, 0.032), -th * 0.36),
    matrix: toTableWorld(makeTransform(0, -th * 0.36, 0)),
  });

  // Flat parchment map (0.9 × 0.5 m) resting on tabletop (local y = +0.378) with worn curled edges,
  // stone/journal contact shadows, and warm golden oil-lamp spill on the right half
  const mapPlane = new THREE.PlaneGeometry(0.9, 0.5, 14, 8);
  mapPlane.rotateX(-Math.PI / 2);
  const mp = mapPlane.attributes.position as THREE.BufferAttribute;
  const mCols = new Float32Array(mp.count * 3);
  for (let i = 0; i < mp.count; i++) {
    const mx = mp.getX(i);
    const mz = mp.getZ(i);
    const nx = Math.abs(mx) / 0.45;
    const nz = Math.abs(mz) / 0.25;
    // Gentle paper curl at corners + subtle edge deckle/fray undulation
    const edgeWear = Math.max(0, Math.max(nx, nz) - 0.80) / 0.20;
    const dogEar = Math.pow(nx * nz, 2.2) * 0.014;
    const curl = Math.pow(nx, 3) * 0.011 + dogEar + Math.sin(mx * 11 + mz * 7) * 0.0032;
    mp.setY(i, curl);

    // Table-local position of this map vertex (map sits at (-0.04, +0.02), yaw 0.04)
    const txL = -0.04 + mx * Math.cos(0.04) + mz * Math.sin(0.04);
    const tzL = 0.02 - mx * Math.sin(0.04) + mz * Math.cos(0.04);

    let ao = 1.0 - edgeWear * 0.22;
    // Contact shadow under the 2 smooth map-holding stones
    const dStone1 = Math.hypot(txL - -0.38, tzL - -0.16);
    ao = Math.min(ao, 0.22 + 0.78 * smoothstep(0.032, 0.105, dStone1));
    const dStone2 = Math.hypot(txL - -0.14, tzL - -0.20);
    ao = Math.min(ao, 0.24 + 0.76 * smoothstep(0.030, 0.102, dStone2));
    // Contact shadow where the open leather journal overlaps the front-left corner
    {
      const dx = txL - -0.46;
      const dz = tzL - 0.21;
      const ca = Math.cos(0.28);
      const sa = Math.sin(0.28);
      const sx = dx * ca + dz * sa;
      const sz = -dx * sa + dz * ca;
      const d = Math.hypot(Math.max(0, Math.abs(sx) - 0.142), Math.max(0, Math.abs(sz) - 0.102));
      ao = Math.min(ao, 0.42 + 0.58 * smoothstep(0.0, 0.075, d));
    }
    // Contact shadow cast by the nearby right coiled scroll onto the map's right margin
    const dRightScroll = Math.abs(txL - 0.55) - 0.055;
    if (tzL > -0.32 && tzL < 0.40) {
      ao = Math.min(ao, 0.62 + 0.38 * smoothstep(0.0, 0.14, dRightScroll));
    }

    // Crisp sunlit sun-bleached ivory-cream parchment center popping off the pine tabletop, with warm golden lamp spill on the right
    const dLamp = Math.hypot(txL - lampLocalX, tzL - lampLocalZ);
    const spill = Math.pow(Math.max(0, 1.0 - dLamp / 0.68), 1.65);
    mCols[i * 3] = Math.min(1.62, ao * (1.44 + spill * 0.18));
    mCols[i * 3 + 1] = Math.min(1.54, ao * (1.41 + spill * 0.11));
    mCols[i * 3 + 2] = Math.min(1.42, ao * (1.32 - spill * 0.06));
  }
  mapPlane.setAttribute('color', new THREE.BufferAttribute(mCols, 3));
  mapPlane.computeVertexNormals();
  parchmentParts.push({
    geometry: mapPlane,
    matrix: toTableWorld(makeTransform(-0.04, th * 0.5 + 0.004, 0.02, 0, 0.04, 0)),
  });

  // 2 Substantial coiled parchment scrolls flanking the unrolled map (SR1 01: thick outer roll + nested inner spiral wraps)
  const scrollConfigs = [
    { x: -0.60, y: th * 0.5 + 0.045, z: -0.14, r: 0.044, len: 0.54, yaw: 0.10 },
    { x: 0.55, y: th * 0.5 + 0.047, z: 0.05, r: 0.046, len: 0.68, yaw: -0.14 },
  ];
  for (const sc of scrollConfigs) {
    const scrollMat = toTableWorld(makeTransform(sc.x, sc.y, sc.z, Math.PI / 2, sc.yaw, 0));
    const isRight = sc.x > 0;
    // Outer parchment wrap with underside tabletop contact AO & warm sunlit parchment crown
    const outerGeo = new THREE.CylinderGeometry(sc.r, sc.r * 1.04, sc.len, segs, 4, true);
    {
      const op = outerGeo.attributes.position as THREE.BufferAttribute;
      const ouv = outerGeo.attributes.uv as THREE.BufferAttribute;
      const oCols = new Float32Array(op.count * 3);
      for (let i = 0; i < op.count; i++) {
        // Sample clean un-inked parchment back region (avoids heavy map border/compass ink on the roll exterior)
        ouv.setXY(i, 0.14 + ouv.getX(i) * 0.16, 0.14 + ouv.getY(i) * 0.24);
        // After rotateX(PI/2), cylinder local +Z points downward toward the tabletop; local Y runs along roll length
        const cz = op.getZ(i) / (sc.r * 1.04);
        const cx = op.getX(i) / (sc.r * 1.04);
        const endNorm = Math.abs(op.getY(i)) / (sc.len * 0.5);
        const endWear = smoothstep(0.66, 1.0, endNorm) * 0.10;
        // Cinched leather-strap contact shadow groove around the middle of the left expedition scroll
        const strapShadow = !isRight ? Math.exp(-Math.pow((op.getY(i) + 0.015) / 0.030, 2)) * 0.24 : 0;
        const underAO = (1.0 - smoothstep(0.18, 1.0, cz) * 0.50) * (1.0 - endWear) * (1.0 - strapShadow) * 0.98;
        const crownWarm = smoothstep(0.35, -0.85, cz) * (isRight ? 0.24 : 0.34);
        const lampSide = isRight ? Math.max(0, -cx) * smoothstep(0.35, -0.35, cz) * 0.32 : 0;
        const warmLift = crownWarm + lampSide;
        oCols[i * 3] = Math.min(1.54, underAO * (1.28 + warmLift * 0.92));
        oCols[i * 3 + 1] = Math.min(1.48, underAO * (1.25 + warmLift * 0.72));
        oCols[i * 3 + 2] = Math.min(1.36, underAO * (1.17 + warmLift * 0.28));
      }
      outerGeo.setAttribute('color', new THREE.BufferAttribute(oCols, 3));
    }
    parchmentParts.push({
      geometry: outerGeo,
      matrix: scrollMat,
    });
    // Nested intermediate & inner paper coils (recessed concentric wraps so ends read as thick rolled parchment)
    for (const [radScale, lenScale, shade] of [
      [0.84, 0.985, 0.90],
      [0.64, 0.955, 0.72],
    ] as const) {
      const innerGeo = new THREE.CylinderGeometry(
        sc.r * radScale,
        sc.r * (radScale + 0.02),
        sc.len * lenScale,
        Math.max(8, segs - 2),
        1,
        true,
      );
      const ip = innerGeo.attributes.position as THREE.BufferAttribute;
      const iCols = new Float32Array(ip.count * 3);
      for (let i = 0; i < ip.count; i++) {
        iCols[i * 3] = shade * 1.02;
        iCols[i * 3 + 1] = shade * 0.96;
        iCols[i * 3 + 2] = shade * 0.86;
      }
      innerGeo.setAttribute('color', new THREE.BufferAttribute(iCols, 3));
      parchmentParts.push({
        geometry: innerGeo,
        matrix: scrollMat,
      });
    }
    // Darkened recessed core cap inside the scroll ends so it never looks see-through
    const coreGeo = new THREE.CylinderGeometry(sc.r * 0.40, sc.r * 0.40, sc.len * 0.88, 8, 1, false);
    {
      const cp = coreGeo.attributes.position as THREE.BufferAttribute;
      const cCols = new Float32Array(cp.count * 3);
      for (let i = 0; i < cp.count; i++) {
        cCols[i * 3] = 0.14;
        cCols[i * 3 + 1] = 0.11;
        cCols[i * 3 + 2] = 0.08;
      }
      coreGeo.setAttribute('color', new THREE.BufferAttribute(cCols, 3));
    }
    parchmentParts.push({
      geometry: coreGeo,
      matrix: scrollMat,
    });
    // Coiled parchment end-face annuli at both ends so scroll thickness & concentric paper spiral layers read crisply
    for (const endSign of [-1, 1] as const) {
      const endY = endSign * (sc.len * 0.5 - 0.002);
      const endRotX = endSign > 0 ? -Math.PI / 2 : Math.PI / 2;
      const ringSpecs: readonly (readonly [number, number, number, number])[] = [
        // [innerR, outerR, yInset, shade] — crisp sun-bleached ivory concentric paper spiral ends
        [sc.r * 0.80, sc.r * 1.02, 0.0, 1.44],
        [sc.r * 0.56, sc.r * 0.75, -0.004 * endSign, 1.02],
        [sc.r * 0.36, sc.r * 0.52, -0.009 * endSign, 0.52],
      ];
      for (const [rIn, rOut, yOff, sh] of ringSpecs) {
        const ringGeo = new THREE.RingGeometry(rIn, rOut, Math.max(10, segs));
        const rp = ringGeo.attributes.position as THREE.BufferAttribute;
        const ruv = ringGeo.attributes.uv as THREE.BufferAttribute;
        const rCols = new Float32Array(rp.count * 3);
        for (let i = 0; i < rp.count; i++) {
          ruv.setXY(i, 0.18, 0.18);
          rCols[i * 3] = Math.min(1.52, sh * 1.06);
          rCols[i * 3 + 1] = Math.min(1.46, sh * 1.02);
          rCols[i * 3 + 2] = Math.min(1.34, sh * 0.94);
        }
        ringGeo.setAttribute('color', new THREE.BufferAttribute(rCols, 3));
        parchmentParts.push({
          geometry: ringGeo,
          matrix: new THREE.Matrix4().multiplyMatrices(
            scrollMat,
            makeTransform(0, endY + yOff, 0, endRotX, 0, 0),
          ),
        });
      }
    }
    // Weathered dark-leather tie strap + tiny brass buckle clasp cinching the left expedition scroll (0 extra draw calls)
    if (!isRight) {
      const strapGeo = new THREE.CylinderGeometry(sc.r * 1.075, sc.r * 1.075, 0.026, Math.max(10, segs));
      leatherParts.push({
        geometry: strapGeo,
        matrix: new THREE.Matrix4().multiplyMatrices(scrollMat, makeTransform(0, -0.015, 0)),
      });
      brassParts.push({
        geometry: new THREE.BoxGeometry(0.020, 0.030, 0.008),
        matrix: new THREE.Matrix4().multiplyMatrices(scrollMat, makeTransform(0.010, -0.015, -sc.r * 1.09)),
      });
    }
  }

  // 2 Weathered desert sandstone/limestone cobbles holding the map down (camp.stones-holding-the-map-down)
  const mapStoneSpecs = [
    // Left stone: broader, flatter wind-faceted buff desert limestone cobble
    { r: 0.059, x: -0.38, y: th * 0.5 + 0.020, z: -0.16, yaw: 0.42, sx: 1.18, sy: 0.52, sz: 0.88, seed: 1.3, tone: [1.58, 1.44, 1.24] as const },
    // Right stone: slightly taller blocky-rounded sun-baked desert sandstone paperweight
    { r: 0.054, x: -0.14, y: th * 0.5 + 0.023, z: -0.20, yaw: 1.28, sx: 1.00, sy: 0.68, sz: 1.12, seed: 3.7, tone: [1.50, 1.35, 1.16] as const },
  ];
  for (const st of mapStoneSpecs) {
    const stoneGeo = new THREE.IcosahedronGeometry(st.r, 1);
    const sp = stoneGeo.attributes.position as THREE.BufferAttribute;
    const sCols = new Float32Array(sp.count * 3);
    for (let i = 0; i < sp.count; i++) {
      const vx = sp.getX(i);
      const vy = sp.getY(i);
      const vz = sp.getZ(i);
      const len = Math.max(1e-5, Math.hypot(vx, vy, vz));
      const nx = vx / len;
      const ny = vy / len;
      const nz = vz / len;
      // Asymmetric wind-worn desert cobble cleavage planes + flat resting bottom & broad weathered top table
      const facet =
        1.0 +
        Math.sin(nx * 2.7 + st.seed) * Math.cos(nz * 2.5 - st.seed * 0.7) * 0.16 +
        Math.sin(ny * 3.8 + nx * 2.9 + st.seed * 1.4) * 0.09 +
        (nx > 0.25 ? -0.06 * (nx - 0.25) : 0);
      let modY = vy;
      if (ny < -0.12) {
        modY = vy * (0.56 + 0.44 * smoothstep(-0.78, -0.12, ny));
      } else if (ny > 0.48) {
        modY = vy * (0.86 + 0.14 * (1 - smoothstep(0.48, 0.95, ny)));
      }
      sp.setXYZ(i, vx * facet, modY * facet, vz * facet);
      // Grounded base contact darkening + layered sedimentary limestone/sandstone banding + warm sunlit desert crown
      const baseAO = 0.42 + 0.62 * smoothstep(-0.68, 0.42, ny);
      const strataBand = 0.88 + 0.22 * (Math.sin(ny * 10.5 + nx * 3.8 + st.seed) * 0.5 + 0.5);
      const grain = 0.92 + 0.16 * Math.sin(nx * 6.4 - nz * 4.8 + ny * 3.4 + st.seed);
      const sunFace = smoothstep(-0.15, 0.72, nx * 0.55 + ny * 0.85) * 0.28;
      const dustRim = smoothstep(0.24, 0.88, ny) * 0.22;
      const shade = baseAO * strataBand * grain;
      sCols[i * 3] = Math.min(1.72, shade * st.tone[0] + dustRim * 1.10 + sunFace * 1.05);
      sCols[i * 3 + 1] = Math.min(1.62, shade * st.tone[1] + dustRim * 1.00 + sunFace * 0.88);
      sCols[i * 3 + 2] = Math.min(1.48, shade * st.tone[2] + dustRim * 0.84 + sunFace * 0.66);
    }
    stoneGeo.setAttribute('color', new THREE.BufferAttribute(sCols, 3));
    stoneGeo.computeVertexNormals();
    stoneParts.push({
      geometry: stoneGeo,
      matrix: toTableWorld(makeTransform(st.x, st.y, st.z, 0, st.yaw, 0, st.sx, st.sy, st.sz)),
    });
  }

  // Open leather-bound field journal resting near front-left of tabletop with arched pages, spine rib & brass corner tips
  const journalMat = toTableWorld(makeTransform(-0.46, th * 0.5 + 0.014, 0.21, 0, 0.28, 0));
  const paintLeather = (geo: THREE.BufferGeometry, halfX: number, halfY: number, halfZ: number, isSpine = false) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const topT = smoothstep(-halfY, halfY, py);
      const edgeWear = Math.max(
        smoothstep(0.65, 1.0, Math.abs(px) / halfX),
        smoothstep(0.65, 1.0, Math.abs(pz) / halfZ),
      );
      // Dark mahogany underside tabletop contact vs warm rubbed chestnut-saddle edges & raised spine rib
      const lift = (0.58 + topT * 0.42) * (1.0 + edgeWear * (isSpine ? 0.14 : 0.24)) * (isSpine ? 1.12 : 1.0);
      cols[i * 3] = Math.min(1.32, lift * 1.04);
      cols[i * 3 + 1] = Math.min(1.24, lift * 0.94);
      cols[i * 3 + 2] = Math.min(1.12, lift * 0.82);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  };
  leatherParts.push({
    geometry: paintLeather(new THREE.BoxGeometry(0.28, 0.012, 0.2), 0.14, 0.006, 0.10),
    matrix: journalMat,
  });
  // Stitched leather center spine rib beneath the open gutter
  leatherParts.push({
    geometry: paintLeather(new THREE.BoxGeometry(0.022, 0.015, 0.204), 0.011, 0.0075, 0.102, true),
    matrix: new THREE.Matrix4().multiplyMatrices(journalMat, makeTransform(0, 0.002, 0)),
  });
  // Four small aged-brass corner protectors on the leather binding (0 extra draw calls)
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      brassParts.push({
        geometry: new THREE.BoxGeometry(0.020, 0.014, 0.020),
        matrix: new THREE.Matrix4().multiplyMatrices(
          journalMat,
          makeTransform(sx * 0.132, 0.001, sz * 0.092),
        ),
      });
    }
  }
  for (const side of [-1, 1] as const) {
    const pGeo = new THREE.BoxGeometry(0.125, 0.014, 0.18, 4, 1, 2);
    const pos = pGeo.attributes.position as THREE.BufferAttribute;
    const uv = pGeo.attributes.uv as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      // t = 0 at center bound spine, 1 at outer fore-edge
      const t = side < 0 ? (0.0625 - px) / 0.125 : (px + 0.0625) / 0.125;
      // Graceful natural page arch dipping into the center stitched gutter
      if (py > 0) {
        const arch = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.011 - (1 - t) * 0.004;
        pos.setY(i, py + arch);
      }
      // Sample inked field-notes & tomb-plan region of parchmentMap
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, (side < 0 ? 0.16 : 0.42) + u * 0.34, 0.22 + v * 0.48);
      // Crisp stitched spine gutter crease, sun-bleached ivory page crown & bright layered paper-stack edges
      const gutterAo = 0.34 + 0.72 * smoothstep(0.0, 0.34, t);
      const crownLift = py > 0 ? Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.34 : 0.08;
      const edgeTan = Math.max(smoothstep(0.76, 1.0, t), smoothstep(0.058, 0.09, Math.abs(pz)));
      const edgeDim = py < 0 ? 0.84 : 1.0;
      const base = (gutterAo + crownLift) * edgeDim;
      colors[i * 3] = Math.min(1.62, base * (1.30 - edgeTan * 0.05));
      colors[i * 3 + 1] = Math.min(1.56, base * (1.27 - edgeTan * 0.08));
      colors[i * 3 + 2] = Math.min(1.44, base * (1.20 - edgeTan * 0.13));
    }
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pGeo.computeVertexNormals();
    pageParts.push({
      geometry: pGeo,
      matrix: new THREE.Matrix4().multiplyMatrices(
        journalMat,
        makeTransform(side * 0.066, 0.011, 0, 0, 0, -side * 0.04),
      ),
    });
  }

  // Lit brass-and-glass oil lamp at exact world coordinates CAMP_OIL_LAMP
  const [lx, ly, lz] = CAMP_OIL_LAMP.centre;
  const lampBaseY = ly - CAMP_OIL_LAMP.size[1] * 0.5; // -0.45 (tabletop surface)
  // Burnished sunlit antique-brass shading: warm tabletop contact AO at foot, gleaming golden fount & flame-lit collar
  const shadeLampBrass = (geo: THREE.BufferGeometry, yOffset: number, yScale = 1): THREE.BufferGeometry => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const h = yOffset + pos.getY(i) * yScale; // 0.0 at tabletop .. 0.122 at gallery rim
      const footAo = 0.48 + 0.52 * smoothstep(0.0, 0.024, h);
      const waistTarnish = 1.0 - Math.exp(-Math.pow((h - 0.026) / 0.015, 2)) * 0.24;
      const shoulderSheen = Math.exp(-Math.pow((h - 0.068) / 0.026, 2)) * 0.42;
      const flameGlow = smoothstep(0.056, 0.120, h) * 0.56;
      const v = footAo * waistTarnish;
      cols[i * 3] = Math.min(1.52, v * 1.04 + shoulderSheen * 1.14 + flameGlow * 1.24);
      cols[i * 3 + 1] = Math.min(1.38, v * 0.90 + shoulderSheen * 0.96 + flameGlow * 1.00);
      cols[i * 3 + 2] = Math.min(1.08, v * 0.62 + shoulderSheen * 0.58 + flameGlow * 0.54);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  };
  // Stepped brass base & bulbous fuel reservoir
  brassParts.push({
    geometry: shadeLampBrass(new THREE.CylinderGeometry(0.048, 0.06, 0.022, segs), 0.011),
    matrix: makeTransform(lx, lampBaseY + 0.011, lz),
  });
  brassParts.push({
    geometry: shadeLampBrass(new THREE.SphereGeometry(0.056, segs, 8), 0.056, 0.68),
    matrix: makeTransform(lx, lampBaseY + 0.056, lz, 0, 0, 0, 1, 0.68, 1),
  });
  // Burner collar, serrated gallery ring, wick-adjuster thumbwheel & curved brass carry ring
  brassParts.push({
    geometry: shadeLampBrass(new THREE.CylinderGeometry(0.032, 0.038, 0.032, segs), 0.105),
    matrix: makeTransform(lx, lampBaseY + 0.105, lz),
  });
  brassParts.push({
    geometry: shadeLampBrass(new THREE.CylinderGeometry(0.041, 0.036, 0.012, segs), 0.116),
    matrix: makeTransform(lx, lampBaseY + 0.116, lz),
  });
  brassParts.push({
    geometry: shadeLampBrass(new THREE.CylinderGeometry(0.008, 0.008, 0.026, 6), 0.105),
    matrix: makeTransform(lx - 0.042, lampBaseY + 0.105, lz, 0, 0, Math.PI / 2),
  });
  brassParts.push({
    geometry: shadeLampBrass(new THREE.TorusGeometry(0.022, 0.004, 5, 10), 0.062),
    matrix: makeTransform(lx + 0.062, lampBaseY + 0.062, lz),
  });

  // Flared hourglass glass chimney around the flame with subtle warm belly & soot-tinted upper rim
  const chimneyPoints = [
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.047, 0.040),
    new THREE.Vector2(0.050, 0.078),
    new THREE.Vector2(0.039, 0.122),
    new THREE.Vector2(0.024, 0.170),
    new THREE.Vector2(0.023, 0.214),
    new THREE.Vector2(0.028, 0.238),
  ];
  const chimneyGeo = new THREE.LatheGeometry(chimneyPoints, segs);
  {
    const pos = chimneyGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const t = Math.max(0, Math.min(1, pos.getY(i) / 0.238));
      // Warm amber-clear belly near the flame, subtle smoked-soot tint toward the upper flue rim
      const soot = Math.pow(Math.max(0, (t - 0.62) / 0.38), 1.6);
      const belly = Math.exp(-Math.pow((t - 0.30) / 0.22, 2));
      colors[i * 3] = (0.86 + belly * 0.14) * (1 - soot * 0.52);
      colors[i * 3 + 1] = (0.76 + belly * 0.16) * (1 - soot * 0.58);
      colors[i * 3 + 2] = (0.60 + belly * 0.12) * (1 - soot * 0.62);
    }
    chimneyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  glassParts.push({
    geometry: chimneyGeo,
    matrix: makeTransform(lx, lampBaseY + 0.116, lz),
  });

  // Sculpted glowing teardrop inner & outer flame meshes nestled inside the chimney belly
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
  const flameCore = new THREE.LatheGeometry(corePts, 10);
  const flameOuter = new THREE.LatheGeometry(outerPts, 10);

  // 6 burnished brass rope-eyelet grommets reinforcing the tent's eave guy-line tie points (0 extra draw calls)
  {
    const [tcx, tcy, tcz] = CAMP_TENT.centre;
    const [tw, th, td] = CAMP_TENT.size;
    const tentMat = makeTransform(tcx, tcy, tcz, 0, CAMP_TENT.turnYDeg * DEG2RAD, 0);
    const tHalfW = tw * 0.5;
    const tHalfH = th * 0.5;
    const tHalfD = td * 0.5;
    const tEaveY = -tHalfH + 0.92;
    const guyZ = [-tHalfD + 0.12, 0, tHalfD - 0.12];
    for (const xSign of [-1, 1]) {
      for (const gz of guyZ) {
        const grommetLocal = makeTransform(
          xSign * (tHalfW + 0.008),
          tEaveY,
          gz,
          0,
          Math.PI / 2,
          0,
        );
        brassParts.push({
          geometry: new THREE.TorusGeometry(0.024, 0.0075, 6, 12),
          matrix: new THREE.Matrix4().multiplyMatrices(tentMat, grommetLocal),
        });
      }
    }
  }

  return {
    tableWood: mergeGeometryParts(woodParts),
    parchment: mergeGeometryParts(parchmentParts),
    journalLeather: mergeGeometryParts(leatherParts),
    journalPages: mergeGeometryParts(pageParts),
    stones: mergeGeometryParts(stoneParts),
    brassLamp: mergeGeometryParts(brassParts),
    lampGlass: mergeGeometryParts(glassParts),
    flameCore,
    flameOuter,
  };
}

/**
 * Builds low blowing desert sand haze ribbons and suspended warm sunlit dust motes.
 * Animated smoothly right-to-left in update(t).
 */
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

  // Wide, low wind-streaked golden desert sand-drift veils across the dune valley, cliff base,
  // lower tent skirt, and foreground open crate base (S01: smooth horizontal mist, no circular puffs)
  const ribbonParts: GeometryPart[] = [];
  const fgLowVeils: Array<{ x: number; y: number; z: number; len: number; h: number; yaw: number }> = [
    // Low sunlit wind-blown sand-haze veil hugging the foreground open crate base (both sides, camera-facing angle)
    { x: 22.38, y: CAMP_BOUNDS.floorLevel + 0.21, z: 54.52, len: 3.3, h: 0.54, yaw: 0.58 },
    { x: 21.82, y: CAMP_BOUNDS.floorLevel + 0.18, z: 53.95, len: 3.6, h: 0.48, yaw: 0.42 },
    // Low sunlit wind-blown sand-haze veil drifting along the lower canvas tent skirt & shovel/crate foot
    { x: 18.85, y: CAMP_BOUNDS.floorLevel + 0.25, z: 52.85, len: 4.5, h: 0.68, yaw: 0.44 },
    { x: 17.65, y: CAMP_BOUNDS.floorLevel + 0.23, z: 53.85, len: 3.8, h: 0.62, yaw: 0.52 },
  ];
  const wispSpecs: Array<{ x: number; y: number; z: number; len: number; h: number; yaw: number }> =
    tier === 'film'
      ? [
          ...fgLowVeils,
          // Low warm dust drifting along the tent's left base and guy-line skirts
          { x: 16.8, y: CAMP_BOUNDS.floorLevel + 0.34, z: 53.0, len: 6.4, h: 1.05, yaw: 0.22 },
          // Dust veil drifting past tent mouth & behind stacked crates / petrol cans
          { x: 19.6, y: CAMP_BOUNDS.floorLevel + 0.44, z: 50.4, len: 7.4, h: 1.25, yaw: 0.24 },
          // Low warm backlit dust hugging right edge of foreground open crate & sunlit sand
          { x: 22.8, y: CAMP_BOUNDS.floorLevel + 0.30, z: 54.5, len: 6.2, h: 0.95, yaw: 0.26 },
          // Wide sunlit golden wind-drift sheet sweeping across mid-ground dune valley & right cliff foot
          { x: 19.6, y: CAMP_BOUNDS.floorLevel + 1.05, z: 42.6, len: 13.5, h: 2.85, yaw: 0.24 },
          { x: 24.4, y: CAMP_BOUNDS.floorLevel + 0.78, z: 45.2, len: 11.2, h: 2.10, yaw: 0.19 },
          // Soft translucent sunset haze veil inside the canyon gap mouth & staggered low cliff-base drift (z >= 27.5, clear of straight corridor)
          { x: 5.8, y: CAMP_BOUNDS.floorLevel + 2.5, z: 27.5, len: 9.2, h: 5.2, yaw: 0.46 },
          { x: 13.8, y: CAMP_BOUNDS.floorLevel + 1.25, z: 35.4, len: 14.2, h: 3.10, yaw: 0.16 },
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
          { x: 16.8, y: CAMP_BOUNDS.floorLevel + 0.34, z: 53.0, len: 6.4, h: 1.05, yaw: 0.22 },
          { x: 22.8, y: CAMP_BOUNDS.floorLevel + 0.30, z: 54.5, len: 6.2, h: 0.95, yaw: 0.26 },
          { x: 19.6, y: CAMP_BOUNDS.floorLevel + 1.05, z: 42.6, len: 13.5, h: 2.85, yaw: 0.24 },
          // Soft translucent sunset haze veil inside the canyon gap mouth & staggered low cliff-base drift on rough tier too
          { x: 5.8, y: CAMP_BOUNDS.floorLevel + 2.5, z: 27.5, len: 9.2, h: 5.2, yaw: 0.46 },
          { x: 13.8, y: CAMP_BOUNDS.floorLevel + 1.25, z: 35.4, len: 14.2, h: 3.10, yaw: 0.16 },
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

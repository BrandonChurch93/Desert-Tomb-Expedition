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
): { groundShadow: THREE.BufferGeometry; pebbles: THREE.BufferGeometry } {
  const cfg = CAMP_TIER_CONFIG[tier];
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

  return { groundShadow, pebbles };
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
    const sideWallH = wallH + 0.05;
    const sideWall = new THREE.PlaneGeometry(d + 0.04, sideWallH, 12, 6);
    const swp = sideWall.attributes.position as THREE.BufferAttribute;
    const swCol = new Float32Array(swp.count * 3);
    for (let i = 0; i < swp.count; i++) {
      const u = Math.max(-1, Math.min(1, swp.getX(i) / (halfD + 0.02))); // -1..1 along length
      const v = swp.getY(i) / (sideWallH * 0.5); // -1..1 bottom..top
      const hang = 1 - Math.max(0, v) * 0.62;
      const endPin = smoothstep(1.0, 0.84, Math.abs(u));
      const fold =
        Math.sin(u * Math.PI * 3.5 + side * 0.7) * 0.042 * hang +
        Math.cos(u * Math.PI * 6.5) * 0.016 * hang;
      const billow = -(1 - u * u) * (1 - v * v) * 0.032;
      const skirtFlare = Math.pow(Math.max(0, -v), 2.0) * 0.045;
      swp.setZ(i, (fold + skirtFlare) * endPin + billow);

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
      matrix: toWorld(makeTransform(side * halfW, -halfH + sideWallH * 0.5, 0)),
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
    const x = (uH - 0.5) * (w + 0.04);
    const tSlope = 1 - Math.min(1, Math.abs(x) / halfW); // 0 at eaves, 1 at ridge
    const uSlope = 1 - 2 * tSlope; // +1 at eaves, -1 at ridge
    const sagY = (1 - uSlope * uSlope) * 0.085 * invCosRoof;
    const topY = eaveY + tSlope * roofRise - sagY + 0.025;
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

  // Shadowed tent interior woven expedition floor mat (01 / 04)
  // Outer tent canvas is DoubleSide and renders the natural woven interior walls directly without
  // extra flat baffle planes that can poke through folds or create pure-black interior bands.
  {
    const matW = w * 0.99;
    const matD = d * 0.99;
    const innerFloor = new THREE.PlaneGeometry(matW, matD, 10, 12);
    innerFloor.rotateX(-Math.PI / 2);
    const fp = innerFloor.attributes.position as THREE.BufferAttribute;
    const fCols = new Float32Array(fp.count * 3);
    for (let i = 0; i < fp.count; i++) {
      const lx = fp.getX(i);
      const lz = fp.getZ(i);
      const u = lx / (matW * 0.5); // -1..1 left..right
      const v = lz / (matD * 0.5); // -1 (rear) .. +1 (front doorway)
      // Sit cleanly above both day and nightLowDetail sand-ripple peaks so sand never bleeds through
      fp.setY(i, 0.068 + Math.sin(lx * 3.1 + lz * 2.4) * 0.004);
      // Warm dusty woven canvas groundsheet with subtle border & depth shadow gradient
      const depthLift = smoothstep(-0.55, 0.98, v);
      const edgeAO = 1 - Math.pow(Math.abs(u), 2.4) * 0.32;
      const borderStripe = Math.abs(u) > 0.72 && Math.abs(u) < 0.86 ? 0.78 : 1.0;
      const weaveStripe = 0.90 + 0.10 * Math.sin(v * Math.PI * 7.0);
      const shade = (0.18 + 0.28 * depthLift * edgeAO) * borderStripe * weaveStripe;
      fCols[i * 3] = shade * 1.18;
      fCols[i * 3 + 1] = shade * 0.96;
      fCols[i * 3 + 2] = shade * 0.74;
    }
    innerFloor.setAttribute('color', new THREE.BufferAttribute(fCols, 3));
    innerFloor.computeVertexNormals();
    interiorParts.push({
      geometry: innerFloor,
      matrix: toWorld(makeTransform(0, -halfH, 0.0)),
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
      const stakeOut = xSign > 0 ? (gz < -0.5 ? 0.56 : gz < 0.5 ? 0.68 : 0.88) : 0.88;
      const stakeZ = xSign > 0 ? (gz < -0.5 ? gz - 0.24 : gz < 0.5 ? gz + 0.52 : gz) : gz;
      const p0 = new THREE.Vector3(xSign * halfW, eaveY, gz);
      const p3 = new THREE.Vector3(xSign * (halfW + stakeOut), -halfH + 0.03, stakeZ);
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
  ironTools: THREE.BufferGeometry;
} {
  const cfg = CAMP_TIER_CONFIG[tier];
  const segs = cfg.radialSegments;
  const stream = rng.stream('camp-crates');

  const woodParts: GeometryPart[] = [];
  const strawParts: GeometryPart[] = [];
  const ropeParts: GeometryPart[] = [];
  const ironParts: GeometryPart[] = [];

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


  return {
    crateWood: mergeGeometryParts(woodParts),
    straw: mergeGeometryParts(strawParts),
    ropes: mergeGeometryParts(ropeParts),
    ironTools: mergeGeometryParts(ironParts),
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

// Subtle ground-contact polish for Area 1 (The dig camp):
// 1. Wind-blown sand drift micro-mounds around tent guy-rope pegs, tent east canvas hem,
//    and map table trestle legs — sharing camp_sand_dunes's baked PBR material, exact
//    world-space UV projection, and runtime-sampled apron linear vertex color.
// 2. Slight angular desert gravel scatter settled around the same pegs, legs, and drift toes —
//    sharing camp_desert_pebbles's baked PBR material (including night moonlight grading).

import * as THREE from 'three';

const FLOOR_Y = -1.2;

// Exact camp_sand_dunes.glb slab frame (35 deg rotation around (20.362, 51.08)).
const SAND_CX = 20.362;
const SAND_CZ = 51.08;
const SAND_RAD = (35 * Math.PI) / 180;
const SAND_SIN = Math.sin(SAND_RAD);
const SAND_COS = Math.cos(SAND_RAD);

// Prevailing sunset-side desert wind blowing across the camp apron (unit XZ vector).
// Right-handed basis: W x P = (0, Wz*Px - Wx*Pz, 0) = (0, +1, 0).
const WIND_X = -0.72;
const WIND_Z = 0.694;
const PERP_X = WIND_Z;
const PERP_Z = -WIND_X;

interface SandDriftSpec {
  readonly x: number;
  readonly z: number;
  readonly windwardR: number;
  readonly leewardR: number;
  readonly crossR: number;
  readonly height: number;
  readonly yawOffsetRad: number;
  readonly shadowTint: number;
  readonly seed: number;
}

/**
 * Exact GLB-measured world XZ positions of the 4 map table trestle feet,
 * 6 tent guy-rope pegs, and 2 tent east-skirt banking strips.
 */
const SAND_DRIFT_SPECS: readonly SandDriftSpec[] = [
  // Map table trestle legs (camp_map_table.glb feet at y = -1.20)
  { x: 23.519, z: 52.862, windwardR: 0.22, leewardR: 0.48, crossR: 0.25, height: 0.046, yawOffsetRad: 0.06, shadowTint: 0.94, seed: 11 },
  { x: 23.487, z: 52.329, windwardR: 0.20, leewardR: 0.42, crossR: 0.23, height: 0.040, yawOffsetRad: -0.05, shadowTint: 0.94, seed: 17 },
  { x: 24.529, z: 52.717, windwardR: 0.23, leewardR: 0.50, crossR: 0.26, height: 0.048, yawOffsetRad: 0.04, shadowTint: 0.95, seed: 23 },
  { x: 24.497, z: 52.184, windwardR: 0.20, leewardR: 0.42, crossR: 0.23, height: 0.040, yawOffsetRad: -0.08, shadowTint: 0.94, seed: 29 },

  // Tent east guy-rope pegs (directly visible in camp.test)
  { x: 20.178, z: 53.507, windwardR: 0.22, leewardR: 0.48, crossR: 0.25, height: 0.046, yawOffsetRad: -0.04, shadowTint: 0.96, seed: 37 },
  { x: 19.907, z: 51.972, windwardR: 0.21, leewardR: 0.44, crossR: 0.24, height: 0.042, yawOffsetRad: 0.07, shadowTint: 0.95, seed: 41 },
  { x: 19.637, z: 50.438, windwardR: 0.18, leewardR: 0.38, crossR: 0.21, height: 0.036, yawOffsetRad: -0.03, shadowTint: 0.95, seed: 43 },

  // Tent west guy-rope pegs (visible when walking around tent)
  { x: 15.359, z: 54.356, windwardR: 0.18, leewardR: 0.38, crossR: 0.21, height: 0.036, yawOffsetRad: 0.05, shadowTint: 0.95, seed: 47 },
  { x: 15.088, z: 52.822, windwardR: 0.18, leewardR: 0.38, crossR: 0.21, height: 0.036, yawOffsetRad: -0.06, shadowTint: 0.95, seed: 53 },
  { x: 14.818, z: 51.287, windwardR: 0.18, leewardR: 0.38, crossR: 0.21, height: 0.034, yawOffsetRad: 0.03, shadowTint: 0.95, seed: 59 },

  // Soft wind-blown sand banking along the tent's east canvas bottom hem & corner pole
  { x: 19.435, z: 53.460, windwardR: 0.24, leewardR: 0.38, crossR: 0.50, height: 0.042, yawOffsetRad: 0.32, shadowTint: 0.94, seed: 61 },
  { x: 19.290, z: 52.680, windwardR: 0.22, leewardR: 0.34, crossR: 0.56, height: 0.038, yawOffsetRad: 0.36, shadowTint: 0.94, seed: 67 },
];

/** Exact world-space UV matching camp_sand_dunes.glb. */
function sandWorldUv(x: number, z: number): [number, number] {
  const dx = x - SAND_CX;
  const dz = z - SAND_CZ;
  const across = dx * SAND_COS - dz * SAND_SIN;
  const along = dx * SAND_SIN + dz * SAND_COS;
  return [((across + 32.0) / 64.0) * 8.0, ((along + 27.5) / 55.0) * 7.0];
}

/** Samples the exact runtime linear vertex color of camp_sand_dunes_hero on the camp apron. */
function sampleApronVertexColor(heroDune?: THREE.Mesh): [number, number, number] {
  if (heroDune) {
    const pos = heroDune.geometry.getAttribute('position');
    const col = heroDune.geometry.getAttribute('color');
    if (pos && col) {
      heroDune.updateMatrixWorld(true);
      const wp = new THREE.Vector3();
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let i = 0; i < pos.count; i++) {
        wp.fromBufferAttribute(pos, i).applyMatrix4(heroDune.matrixWorld);
        if (wp.x >= 18.0 && wp.x <= 25.5 && wp.z >= 50.5 && wp.z <= 54.5) {
          r += col.getX(i);
          g += col.getY(i);
          b += col.getZ(i);
          n++;
        }
      }
      if (n > 0) return [r / n, g / n, b / n];
    }
  }
  // Linear equivalent of sRGB (0.930, 0.910, 0.878).
  return [0.847, 0.807, 0.745];
}

/** Deterministic local drift elevation above FLOOR_Y at world (x, z). */
export function sampleSandDriftOffsetY(x: number, z: number, radiusScale = 1.0): number {
  let maxH = 0;
  for (const d of SAND_DRIFT_SPECS) {
    const dx = x - d.x;
    const dz = z - d.z;
    const c = Math.cos(d.yawOffsetRad);
    const s = Math.sin(d.yawOffsetRad);
    const wx = WIND_X * c - WIND_Z * s;
    const wz = WIND_X * s + WIND_Z * c;
    const px = wz;
    const pz = -wx;
    const uWind = dx * wx + dz * wz;
    const vCross = dx * px + dz * pz;
    const rLong = (uWind >= 0 ? d.leewardR : d.windwardR) * radiusScale;
    const q = Math.hypot(uWind / rLong, vCross / (d.crossR * radiusScale));
    if (q >= 1.0) continue;
    const bell = Math.cos(q * Math.PI * 0.5);
    const h = d.height * bell * bell;
    if (h > maxH) maxH = h;
  }
  return maxH;
}

/**
 * Conforming Y lift for camp_ground_shadows so the multiply contact-shadow plane
 * drapes smoothly above every wind-blown sand drift with zero poke-throughs, while
 * remaining at 0 everywhere else on the camp apron.
 */
export function sampleCampSandDriftShadowLiftY(x: number, z: number): number {
  // Slightly wider envelope (1.38x radius, 1.25x height) so bilinear triangles on the
  // shadow grid stay cleanly above the drift crests without cutting through them.
  const h = sampleSandDriftOffsetY(x, z, 1.38);
  return h > 0 ? h * 1.25 : 0;
}

/**
 * Builds one merged BufferGeometry containing smooth, feathered wind-blown sand drifts
 * around the tent pegs, tent east hem, and map table legs.
 */
export function buildCampWindSandDriftsGeometry(heroDune?: THREE.Mesh): THREE.BufferGeometry {
  const RINGS = 5;
  const SECTORS = 16;
  const vertsPerMound = 1 + RINGS * SECTORS;
  const trisPerMound = SECTORS + (RINGS - 1) * SECTORS * 2;
  const totalVerts = SAND_DRIFT_SPECS.length * vertsPerMound;
  const totalIndices = SAND_DRIFT_SPECS.length * trisPerMound * 3;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIndices);

  const [rimR, rimG, rimB] = sampleApronVertexColor(heroDune);

  let vOffset = 0;
  let iOffset = 0;

  for (const d of SAND_DRIFT_SPECS) {
    const c = Math.cos(d.yawOffsetRad);
    const s = Math.sin(d.yawOffsetRad);
    const wx = WIND_X * c - WIND_Z * s;
    const wz = WIND_X * s + WIND_Z * c;
    // Right-handed perpendicular: W x P = (0, +1, 0).
    const px = wz;
    const pz = -wx;

    const baseV = vOffset;

    // Center vertex sits slightly downwind of the peg/leg root with subtle contact AO.
    const cx = d.x + wx * (d.leewardR * 0.05);
    const cz = d.z + wz * (d.leewardR * 0.05);
    const cy = FLOOR_Y + d.height;
    const [cu, cv] = sandWorldUv(cx, cz);

    positions[vOffset * 3] = cx;
    positions[vOffset * 3 + 1] = cy;
    positions[vOffset * 3 + 2] = cz;
    uvs[vOffset * 2] = cu;
    uvs[vOffset * 2 + 1] = cv;
    const rootTint = d.shadowTint * 0.74;
    colors[vOffset * 3] = rimR * rootTint;
    colors[vOffset * 3 + 1] = rimG * rootTint;
    colors[vOffset * 3 + 2] = rimB * rootTint;
    vOffset++;

    for (let r = 1; r <= RINGS; r++) {
      const t = r / RINGS; // 0.2 .. 1.0
      const bell = Math.cos(t * Math.PI * 0.5);
      const profile = bell * bell; // C1 flat at crest and rim
      const sink = t === 1 ? -0.004 : 0; // tuck outer rim 4 mm below floor to avoid z-fight

      for (let k = 0; k < SECTORS; k++) {
        const ang = (k / SECTORS) * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        const wobble = 1.0 + 0.09 * Math.sin(ang * 2 + d.seed) + 0.05 * Math.cos(ang * 3 - d.seed * 0.7);
        const rLong = cosA >= 0 ? d.leewardR : d.windwardR;
        const uWind = cosA * rLong * t * wobble;
        const vCross = sinA * d.crossR * t * wobble;

        const vx = d.x + wx * uWind + px * vCross;
        const vz = d.z + wz * uWind + pz * vCross;
        const ridgeBoost = cosA > 0 ? 1.0 + 0.14 * cosA * (1 - t) : 1.0;
        const vy = FLOOR_Y + d.height * profile * ridgeBoost + sink;

        const [vu, vv] = sandWorldUv(vx, vz);
        positions[vOffset * 3] = vx;
        positions[vOffset * 3 + 1] = vy;
        positions[vOffset * 3 + 2] = vz;
        uvs[vOffset * 2] = vu;
        uvs[vOffset * 2 + 1] = vv;

        // Smoothly blend from subtle contact-shadow tint near root back to exact apron color at rim.
        const innerWeight = (1 - t) * (1 - t);
        const tint = 1.0 - innerWeight * (1.0 - d.shadowTint);
        colors[vOffset * 3] = rimR * tint;
        colors[vOffset * 3 + 1] = rimG * tint;
        colors[vOffset * 3 + 2] = rimB * tint;
        vOffset++;
      }
    }

    // Center fan triangles — counter-clockwise looking from +Y (W x P = +Y).
    for (let k = 0; k < SECTORS; k++) {
      const kNext = (k + 1) % SECTORS;
      indices[iOffset++] = baseV;
      indices[iOffset++] = baseV + 1 + k;
      indices[iOffset++] = baseV + 1 + kNext;
    }

    // Concentric ring quads — counter-clockwise looking from +Y.
    for (let r = 1; r < RINGS; r++) {
      const ringA = baseV + 1 + (r - 1) * SECTORS;
      const ringB = baseV + 1 + r * SECTORS;
      for (let k = 0; k < SECTORS; k++) {
        const kNext = (k + 1) % SECTORS;
        const a0 = ringA + k;
        const a1 = ringA + kNext;
        const b0 = ringB + k;
        const b1 = ringB + kNext;
        indices[iOffset++] = a0;
        indices[iOffset++] = b0;
        indices[iOffset++] = b1;
        indices[iOffset++] = a0;
        indices[iOffset++] = b1;
        indices[iOffset++] = a1;
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setIndex(new THREE.BufferAttribute(indices, 1));
  geom.computeVertexNormals();

  // Feather outer-ring vertex normals smoothly to (0, 1, 0) so rim lighting matches flat sand.
  const norm = geom.getAttribute('normal');
  if (norm) {
    for (let m = 0; m < SAND_DRIFT_SPECS.length; m++) {
      const baseV = m * vertsPerMound;
      for (let r = RINGS - 1; r <= RINGS; r++) {
        const blendUp = r === RINGS ? 1.0 : 0.45;
        const ringStart = baseV + 1 + (r - 1) * SECTORS;
        for (let k = 0; k < SECTORS; k++) {
          const vi = ringStart + k;
          const nx = norm.getX(vi) * (1 - blendUp);
          const ny = norm.getY(vi) * (1 - blendUp) + blendUp;
          const nz = norm.getZ(vi) * (1 - blendUp);
          const len = Math.hypot(nx, ny, nz) || 1;
          norm.setXYZ(vi, nx / len, ny / len, nz / len);
        }
      }
    }
    norm.needsUpdate = true;
  }

  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

/** Deterministic mulberry32 PRNG for reproducible gravel scatter. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds a single low-poly angular desert gravel chip geometry (20 tris) with clean UVs. */
function buildGravelChipGeometry(): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1.0, 0);
  const pos = base.getAttribute('position');
  const rng = mulberry32(192207);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = Math.round(x * 100) * 73856093 ^ Math.round(y * 100) * 19349663 ^ Math.round(z * 100) * 83492791;
    const h = (Math.abs(key) % 1000) / 1000;
    const radial = 0.78 + 0.36 * h;
    const yScale = y < 0 ? 0.55 : 0.72;
    pos.setXYZ(i, x * radial, y * radial * yScale, z * radial * (0.88 + 0.22 * rng()));
  }
  pos.needsUpdate = true;
  const uv = base.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 0.18 + uv.getX(i) * 0.64, 0.18 + uv.getY(i) * 0.64);
    }
    uv.needsUpdate = true;
    base.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv.array as Float32Array), 2));
  }
  base.computeVertexNormals();
  return base;
}

interface GravelClusterSpec {
  readonly x: number;
  readonly z: number;
  readonly count: number;
  readonly minR: number;
  readonly maxR: number;
  readonly windBias: number;
}

const GRAVEL_CLUSTERS: readonly GravelClusterSpec[] = [
  // Map table legs (4 feet — primary hero focal area on right)
  { x: 23.519, z: 52.862, count: 14, minR: 0.06, maxR: 0.44, windBias: 0.12 },
  { x: 23.487, z: 52.329, count: 11, minR: 0.06, maxR: 0.40, windBias: 0.10 },
  { x: 24.529, z: 52.717, count: 15, minR: 0.06, maxR: 0.46, windBias: 0.12 },
  { x: 24.497, z: 52.184, count: 11, minR: 0.06, maxR: 0.40, windBias: 0.10 },

  // Tent east guy-rope pegs (primary hero focal area on left)
  { x: 20.178, z: 53.507, count: 13, minR: 0.05, maxR: 0.44, windBias: 0.11 },
  { x: 19.907, z: 51.972, count: 11, minR: 0.05, maxR: 0.42, windBias: 0.10 },
  { x: 19.637, z: 50.438, count: 6, minR: 0.06, maxR: 0.36, windBias: 0.08 },

  // Tent west guy-rope pegs
  { x: 15.359, z: 54.356, count: 5, minR: 0.06, maxR: 0.36, windBias: 0.08 },
  { x: 15.088, z: 52.822, count: 5, minR: 0.06, maxR: 0.36, windBias: 0.08 },
  { x: 14.818, z: 51.287, count: 5, minR: 0.06, maxR: 0.36, windBias: 0.08 },

  // Tent east canvas skirt & shovel base edge
  { x: 19.435, z: 53.460, count: 9, minR: 0.08, maxR: 0.48, windBias: 0.06 },
  { x: 19.290, z: 52.680, count: 8, minR: 0.08, maxR: 0.46, windBias: 0.06 },
];

/**
 * Builds one InstancedMesh of subtle angular desert gravel settled around the tent pegs,
 * tent east skirt, and map table legs, sharing camp_desert_pebbles's baked PBR material.
 */
export function buildCampGravelScatterMesh(material: THREE.Material): THREE.InstancedMesh {
  const totalCount = GRAVEL_CLUSTERS.reduce((sum, c) => sum + c.count, 0);
  const geom = buildGravelChipGeometry();
  const mesh = new THREE.InstancedMesh(geom, material, totalCount);
  mesh.name = 'camp_gravel_scatter';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData = {
    isStandIn: false,
    standin: false,
    blenderAsset: true,
    unit: 'camp',
    areaId: '1',
    partId: 'camp.dunes-and-sand-ground',
  };

  const rng = mulberry32(495172);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  // Neutral sun-bleached stone multipliers (the shared pebble albedo already carries
  // warm desert sandstone color, so near-white tints avoid double-darkening into orange chips).
  const palette = [
    0xf5efe6, // sun-bleached buff limestone
    0xede4d6, // warm pale sandstone
    0xe4d9c9, // dusty desert tan
    0xdad0c2, // weathered light grey-tan stone
    0xf0e8dc, // pale wind-dusted quartz
  ];

  let idx = 0;
  for (const cl of GRAVEL_CLUSTERS) {
    for (let i = 0; i < cl.count; i++) {
      const ang = rng() * Math.PI * 2;
      const rFrac = Math.pow(rng(), 0.72);
      const rad = cl.minR + rFrac * (cl.maxR - cl.minR);
      const driftShift = cl.windBias * (0.2 + 0.8 * rng());
      const x = cl.x + Math.cos(ang) * rad + WIND_X * driftShift + PERP_X * (rng() - 0.5) * 0.08;
      const z = cl.z + Math.sin(ang) * rad + WIND_Z * driftShift + PERP_Z * (rng() - 0.5) * 0.08;

      const sizeRoll = rng();
      const baseR = sizeRoll > 0.82 ? 0.028 + rng() * 0.014 : 0.013 + rng() * 0.015;
      const sx = baseR * (0.85 + rng() * 0.45);
      const sz = baseR * (0.80 + rng() * 0.45);
      const sy = baseR * (0.36 + rng() * 0.24);

      const surfaceY = FLOOR_Y + sampleSandDriftOffsetY(x, z);
      const y = surfaceY + sy * 0.32;

      dummy.position.set(x, y, z);
      dummy.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI * 2, (rng() - 0.5) * 0.35);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      color.setHex(palette[Math.floor(rng() * palette.length)]!);
      const shade = 0.86 + rng() * 0.22;
      color.multiplyScalar(shade);
      mesh.setColorAt(idx, color);
      idx++;
    }
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  return mesh;
}

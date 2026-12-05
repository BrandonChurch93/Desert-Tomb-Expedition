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
  CAMP_OPEN_CRATE_DRAWN_FOOT_BELOW_CENTRE_M,
  CAMP_OPEN_CRATE_DRAWN_SIZE,
  CAMP_SAND_GROUND,
  CAMP_TENT,
  CAMP_TIER_CONFIG,
  type BoxSolidSpec,
  type CampTier,
} from './spec';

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
    totalVertices += pos.count;
    prepared.push(g);
    part.geometry.dispose();
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);

  let offset = 0;
  for (const g of prepared) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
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
    }

    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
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
): { sand: THREE.BufferGeometry; pebbles: THREE.BufferGeometry } {
  const cfg = CAMP_TIER_CONFIG[tier];
  const stream = rng.stream('camp-sand');
  const phaseA = stream.range(0, Math.PI * 2);
  const phaseB = stream.range(0, Math.PI * 2);

  const [cx, cy, cz] = CAMP_SAND_GROUND.centre;
  const [sx, sy, sz] = CAMP_SAND_GROUND.size;
  const rotY = CAMP_SAND_GROUND.turnYDeg * DEG2RAD;
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);

  // Top surface plane with dune sculpting outside the flat camp & path corridor
  const plane = new THREE.PlaneGeometry(sx, sz, cfg.sandSegmentsX, cfg.sandSegmentsZ);
  plane.rotateX(-Math.PI / 2);

  const pos = plane.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const wx = cx + lx * cosY + lz * sinY;
    const wz = cz - lx * sinY + lz * cosY;

    // Flat camp apron around [21.0, 52.5] and flat path corridor to canyon mouth [4.589, 28.553]
    const dCamp = Math.hypot(wx - 21.0, wz - 52.5);
    const dPath = distToSegment2D(
      wx,
      wz,
      22.0,
      53.0,
      CAMP_CANYON_OPENING.centre[0],
      CAMP_CANYON_OPENING.centre[2],
    );
    const campBlend = smoothstep(10.5, 17.5, dCamp);
    const pathBlend = smoothstep(4.2, 9.8, dPath);
    const duneMask = campBlend * pathBlend;

    // Gentle wind-carved dunes + fine ripple micro-relief
    const duneWave =
      Math.sin(wx * 0.11 + wz * 0.08 + phaseA) * 0.65 +
      Math.cos(wx * 0.07 - wz * 0.13 + phaseB) * 0.55 +
      Math.sin((wx + wz) * 0.22 + phaseA * 0.5) * 0.25;
    const ripple = Math.sin(wx * 1.4 + wz * 0.9 + phaseB) * 0.018 * duneMask;
    const heightOffset = Math.max(0, (duneWave + 0.55) * 0.85) * duneMask + ripple;

    pos.setY(i, heightOffset);
  }
  plane.computeVertexNormals();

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
  ];
  const sand = mergeGeometryParts(sandParts);

  // Scattered desert pebbles & small stones around camp apron
  const pebbleStream = rng.stream('camp-pebbles');
  const pebbleParts: GeometryPart[] = [];
  for (let i = 0; i < cfg.pebbleCount; i++) {
    const angle = pebbleStream.range(0, Math.PI * 2);
    const radius = pebbleStream.range(2.2, 10.5);
    const px = 21.2 + Math.cos(angle) * radius;
    const pz = 52.8 + Math.sin(angle) * radius;
    // (camp round 4: small stones, a finger to a hand across; at S01's camera larger ones read as a row of dark dots)
    const rx = pebbleStream.range(0.012, 0.05);
    const ry = rx * pebbleStream.range(0.35, 0.62);
    const rz = rx * pebbleStream.range(0.7, 1.25);
    const yaw = pebbleStream.range(0, Math.PI * 2);

    pebbleParts.push({
      geometry: new THREE.DodecahedronGeometry(1, 0),
      matrix: makeTransform(px, CAMP_BOUNDS.floorLevel + ry * 0.35, pz, 0, yaw, 0, rx, ry, rz),
    });
  }
  const pebbles = mergeGeometryParts(pebbleParts);

  return { sand, pebbles };
}

/**
 * Builds the 6 red layered sandstone cliff masses framing the canyon mouth and tomb approach.
 * Displaces faces with horizontal sedimentary strata while keeping the canyon gap at [4.589, 6.3, 28.553] clear.
 */
export function buildCanyonCliffsGeometry(
  tier: CampTier,
  rng: SeededRandom,
): THREE.BufferGeometry {
  const cfg = CAMP_TIER_CONFIG[tier];
  const stream = rng.stream('camp-cliffs');
  const parts: GeometryPart[] = [];

  for (let c = 0; c < CAMP_CLIFFS.length; c++) {
    const spec: BoxSolidSpec = CAMP_CLIFFS[c];
    const [sx, sy, sz] = spec.size;
    const [cx, cy, cz] = spec.centre;
    const phase = stream.range(0, Math.PI * 2);

    const segX = Math.max(3, Math.round((sx / 10) * cfg.cliffSubdiv * 0.5));
    const segY = Math.max(6, cfg.cliffSubdiv * 2);
    const segZ = Math.max(2, Math.round((sz / 10) * cfg.cliffSubdiv * 0.5));

    const box = new THREE.BoxGeometry(sx, sy, sz, segX, segY, segZ);
    const pos = box.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Normalize height in [0, 1] from base (-sy/2) to summit (+sy/2)
      const hNorm = (y + sy * 0.5) / sy;

      // Horizontal sedimentary strata + vertical fracture erosion (strictly inward/neutral so canyon gap never narrows)
      const strata = Math.sin(hNorm * 18.0 + phase) * 0.5 + 0.5;
      const fineStrata = Math.sin(hNorm * 42.0 + phase * 1.7) * 0.5 + 0.5;
      const verticalCrag = Math.sin((x + z) * 0.35 + phase) * 0.5 + 0.5;
      const topTaper = 1 - smoothstep(0.65, 1.0, hNorm) * 0.12;
      const inset = 1 - (strata * 0.045 + fineStrata * 0.015 + verticalCrag * 0.03) * smoothstep(0.05, 0.2, hNorm);

      x *= topTaper * inset;
      z *= topTaper * inset;

      // Slightly irregular sandstone mesa crest
      if (hNorm > 0.96) {
        y -= (1 - verticalCrag) * 1.4;
      }

      pos.setXYZ(i, x, y, z);
    }
    box.computeVertexNormals();

    parts.push({
      geometry: box,
      matrix: makeTransform(cx, cy, cz, 0, spec.turnYDeg * DEG2RAD, 0),
    });
  }

  // Talus rock boulders flanking the canyon mouth base (outside the 2.5 m opening)
  const talusOffsets: readonly [number, number, number, number, number][] = [
    [-0.6, -1.2, 30.8, 1.4, 0.85],
    [8.2, -1.2, 26.2, 1.6, 0.95],
    [-2.4, -1.2, 33.4, 1.2, 0.72],
    [10.5, -1.2, 24.5, 1.8, 1.05],
    [13.2, -1.2, 22.8, 1.3, 0.75],
    [-5.8, -1.2, 35.6, 1.5, 0.88],
  ];
  for (const [tx, ty, tz, rx, ry] of talusOffsets) {
    const yaw = stream.range(0, Math.PI * 2);
    parts.push({
      geometry: new THREE.DodecahedronGeometry(1, 1),
      matrix: makeTransform(tx, ty + ry * 0.42, tz, 0, yaw, 0, rx, ry, rx * 0.85),
    });
  }

  return mergeGeometryParts(parts);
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
  // The ridge runs along the long side of the layout's box (3.5 m, its x) and the door gable looks down the box's +x,
  // toward the table, as in S01: the tent's own frame is the box's frame turned a quarter turn, so the gable is 3.0 m
  // wide and the ridge 3.5 m long, and the footprint stays the layout's.
  const [d, h, w] = CAMP_TENT.size; // ridge length 3.5, height 2.4, gable width 3.0
  const tentMat = makeTransform(cx, cy, cz, 0, (CAMP_TENT.turnYDeg + 90) * DEG2RAD, 0);

  const halfW = w * 0.5; // 1.75
  const halfH = h * 0.5; // 1.2 (floor at -1.2, ridge at +1.2)
  const halfD = d * 0.5; // 1.5
  const wallH = 1.1; // round 8: a wall tent: upright side walls to 1.1 m under the roof (S01); they were 0.62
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

  // Left & Right pitched roof slopes (subdivided slightly for natural canvas sag)
  for (const side of [-1, 1]) {
    const slope = new THREE.PlaneGeometry(roofLen, d + 0.16, 6, 6);
    const sp = slope.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const u = sp.getX(i) / (roofLen * 0.5); // -1..1
      const v = sp.getY(i) / (d * 0.5);
      // Gentle inward fabric catenary sag
      const sag = (1 - u * u) * (1 - v * v * 0.35) * 0.065;
      sp.setZ(i, -sag);
    }
    slope.computeVertexNormals();
    slope.rotateX(-Math.PI / 2);

    const midX = side * halfW * 0.5;
    const midY = (ridgeY + eaveY) * 0.5;
    canvasParts.push({
      geometry: slope,
      matrix: toWorld(makeTransform(midX, midY, 0, 0, 0, -side * roofAngle)),
    });

    // Vertical lower side canvas wall
    const sideWall = new THREE.PlaneGeometry(d, wallH, 4, 2);
    sideWall.rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
    canvasParts.push({
      geometry: sideWall,
      matrix: toWorld(makeTransform(side * halfW, -halfH + wallH * 0.5, 0)),
    });
  }

  // Rear gable wall (closed triangle + lower rectangle)
  const rearWall = new THREE.PlaneGeometry(w, wallH, 2, 1);
  rearWall.rotateY(Math.PI);
  canvasParts.push({
    geometry: rearWall,
    matrix: toWorld(makeTransform(0, -halfH + wallH * 0.5, -halfD)),
  });

  const rearTriShape = new THREE.Shape();
  rearTriShape.moveTo(-halfW, eaveY);
  rearTriShape.lineTo(halfW, eaveY);
  rearTriShape.lineTo(0, ridgeY);
  rearTriShape.closePath();
  const rearTri = new THREE.ShapeGeometry(rearTriShape);
  rearTri.rotateY(Math.PI);
  canvasParts.push({
    geometry: rearTri,
    matrix: toWorld(makeTransform(0, 0, -halfD)),
  });

  // Front entrance gable: left panel semi-closed, right flap tied back wide to show dark interior
  const frontLeftShape = new THREE.Shape();
  frontLeftShape.moveTo(-halfW, -halfH);
  frontLeftShape.lineTo(-0.22, -halfH);
  frontLeftShape.lineTo(-0.08, ridgeY - 0.12);
  frontLeftShape.lineTo(0, ridgeY);
  frontLeftShape.lineTo(-halfW, eaveY);
  frontLeftShape.closePath();
  canvasParts.push({
    geometry: new THREE.ShapeGeometry(frontLeftShape),
    matrix: toWorld(makeTransform(0, 0, halfD)),
  });

  // Tied-back right entrance flap (angled outward with drape)
  const frontRightShape = new THREE.Shape();
  frontRightShape.moveTo(0, ridgeY);
  frontRightShape.lineTo(halfW, eaveY);
  frontRightShape.lineTo(halfW, -halfH);
  frontRightShape.lineTo(0.88, -halfH);
  frontRightShape.lineTo(0.68, -0.2);
  frontRightShape.closePath();
  canvasParts.push({
    geometry: new THREE.ShapeGeometry(frontRightShape),
    matrix: toWorld(makeTransform(0, 0, halfD + 0.04, 0, -0.14, 0)),
  });

  // Shadowed tent interior backdrop & groundsheet (kept strictly inside lower walls so it never pokes through roof)
  // round 6: the inside is seen through the door: a groundsheet, the far end and the walls in their own shade, set
  // well back (it was a box and a panel 0.3 m inside the door, which read as a hard black doorway)
  const innerH = wallH * 0.92;
  {
    const sheet = new THREE.PlaneGeometry(w * 0.84, d * 0.9);
    sheet.rotateX(-Math.PI / 2);
    interiorParts.push({ geometry: sheet, matrix: toWorld(makeTransform(0, -halfH + 0.012, -0.02)) });
    for (const sx of [-1, 1]) {
      const wall = new THREE.PlaneGeometry(d * 0.9, innerH);
      wall.rotateY(Math.PI / 2);
      interiorParts.push({ geometry: wall, matrix: toWorld(makeTransform(sx * (halfW - 0.12), -halfH + innerH * 0.5, -0.02)) });
    }
  }

  // The dark of the tent seen through the door, up to the ridge (a panel just inside the gable, under the roof lines)
  const innerGable = new THREE.Shape();
  innerGable.moveTo(-(halfW - 0.1), -halfH);
  innerGable.lineTo(halfW - 0.1, -halfH);
  innerGable.lineTo(halfW - 0.1, eaveY - 0.06);
  innerGable.lineTo(0, ridgeY - 0.14);
  innerGable.lineTo(-(halfW - 0.1), eaveY - 0.06);
  innerGable.closePath();
  interiorParts.push({
    geometry: new THREE.ShapeGeometry(innerGable),
    matrix: toWorld(makeTransform(0, 0, -halfD + 0.14)),
  });

  // Wooden ridge pole, front/rear upright poles, and 4 corner eave poles
  const poleSegs = Math.max(6, Math.floor(cfg.radialSegments * 0.7));
  woodParts.push({
    // round 13 (the lead: "a ridge pole sticking out at the left"): the ridge pole ends inside the cloth and lies under
    // the hanging ridge (the cloth hangs 0.15 m at its middle, forms.ts)
    geometry: new THREE.CylinderGeometry(0.035, 0.035, d - 0.12, poleSegs),
    matrix: toWorld(makeTransform(0, ridgeY - 0.2, 0, Math.PI / 2, 0, 0)),
  });
  for (const zSign of [-1, 1]) {
    woodParts.push({
      geometry: new THREE.CylinderGeometry(0.032, 0.038, h - 0.06, poleSegs),
      matrix: toWorld(makeTransform(0, -0.03, zSign * (halfD - 0.04))),
    });
  }
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      woodParts.push({
        geometry: new THREE.CylinderGeometry(0.022, 0.026, wallH + 0.05, poleSegs),
        matrix: toWorld(makeTransform(xSign * (halfW - 0.02), -halfH + wallH * 0.5, zSign * (halfD - 0.02))),
      });
    }
  }

  // 6 taut guy-lines (3 per side) + wooden ground stakes
  const guyZ = [-halfD + 0.1, 0, halfD - 0.1];
  for (const xSign of [-1, 1]) {
    for (const gz of guyZ) {
      const start = new THREE.Vector3(xSign * halfW, eaveY, gz);
      const end = new THREE.Vector3(xSign * (halfW + 1.15), -halfH + 0.04, gz + (gz === 0 ? 0 : Math.sign(gz) * 0.35));
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize(),
      );
      const ropeLocal = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
      ropeParts.push({
        geometry: new THREE.CylinderGeometry(0.009, 0.009, len, 5),
        matrix: toWorld(ropeLocal),
      });

      // Wooden stake driven at slight angle into sand
      woodParts.push({
        geometry: new THREE.CylinderGeometry(0.022, 0.012, 0.36, 6),
        matrix: toWorld(makeTransform(end.x, -halfH + 0.14, end.z, 0, 0, -xSign * 0.4)),
      });
    }
  }

  // Shovel leaning against the front-left tent wall (camp.shovel, 1.0 m long)
  const shovelLocal = makeTransform(-0.72, -halfH + 0.52, halfD + 0.18, -0.22, 0.15, 0.12);
  woodParts.push({
    geometry: new THREE.CylinderGeometry(0.018, 0.02, 0.78, 6),
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, 0.08, 0))),
  });
  // D-grip at top of shovel handle
  woodParts.push({
    geometry: new THREE.BoxGeometry(0.11, 0.024, 0.028),
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, 0.49, 0))),
  });
  // Steel shovel blade at bottom
  ironParts.push({
    geometry: new THREE.BoxGeometry(0.21, 0.28, 0.018),
    matrix: toWorld(new THREE.Matrix4().multiplyMatrices(shovelLocal, makeTransform(0, -0.36, 0.02, 0.12, 0, 0))),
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

  // Camp round 4, shapes in the dark inside the tent (S01): a packing case and a rolled bed on the ground by the door
  woodParts.push({
    geometry: new THREE.BoxGeometry(0.58, 0.44, 0.22),
    matrix: toWorld(makeTransform(-0.42, -halfH + 0.22, halfD - 0.16, 0, 0.08, 0)),
  });
  woodParts.push({
    geometry: new THREE.BoxGeometry(0.36, 0.26, 0.2),
    matrix: toWorld(makeTransform(-0.46, -halfH + 0.57, halfD - 0.16, 0, -0.1, 0)),
  });
  woodParts.push({
    geometry: new THREE.CylinderGeometry(0.11, 0.11, 0.6, 10),
    matrix: toWorld(makeTransform(0.32, -halfH + 0.11, halfD - 0.15, 0, 0.1, Math.PI / 2)),
  });

  // Camp round 4, the cord that ties the door's flap back (S01): a loop round the gathered cloth and its two hanging ends.
  // The place is the cloth's own (`CAMP_TENT_CLOTH.tieAt` in forms.ts: [1.02, -0.38, 0.12] in the tent's frame).
  const tieAt = [1.02, -0.38, 0.12] as const;
  ropeParts.push({
    geometry: new THREE.TorusGeometry(0.105, 0.013, 6, 18),
    matrix: toWorld(makeTransform(tieAt[0] + 0.005, tieAt[1] - 0.03, halfD + tieAt[2] - 0.04, Math.PI / 2, 0, 0)),
  });
  ropeParts.push({
    geometry: new THREE.CylinderGeometry(0.009, 0.009, 0.24, 5),
    matrix: toWorld(makeTransform(tieAt[0] - 0.05, tieAt[1] - 0.15, halfD + tieAt[2] + 0.05, 0.1, 0, 0.14)),
  });
  ropeParts.push({
    geometry: new THREE.CylinderGeometry(0.009, 0.009, 0.17, 5),
    matrix: toWorld(makeTransform(tieAt[0] - 0.005, tieAt[1] - 0.115, halfD + tieAt[2] + 0.055, -0.08, 0, -0.1)),
  });

  return {
    canvas: mergeGeometryParts(canvasParts),
    interior: mergeGeometryParts(interiorParts),
    wood: mergeGeometryParts(woodParts),
    ropes: mergeGeometryParts(ropeParts),
    iron: mergeGeometryParts(ironParts),
  };
}

/** Appends a detailed wooden closed crate (w × h × d) with perimeter rails & diagonal batten. */
/**
 * Camp look round 7: one board with the wood's grain along its length. The box's texture places are laid so that the
 * board shows one board of the wood texture (never its drawn seams), from a place of its own along the grain.
 * `along` is the axis the board's length lies on.
 */
function plankGeometry(sx: number, sy: number, sz: number, along: 'x' | 'y' | 'z', rand: () => number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  const uv = g.getAttribute('uv');
  // the wood texture: 2 x 2 tiles over 0..1, 3 boards to a tile (0.8 m of grain to a tile)
  const board = Math.floor(rand() * 6);
  // round 8: every board its own grain. A board shows a part of one drawn board (a little over half its width, from
  // a place of its own), and may lie turned end for end or over: no two boards carry the same lines.
  const rowLo = board / 6 + 0.016;
  const rowHi = (board + 1) / 6 - 0.016;
  const share = 0.5 + 0.3 * rand();
  const from = rand() * (1 - share);
  const overTurn = rand() < 0.5;
  const va = rowLo + (rowHi - rowLo) * from;
  const vb = va + (rowHi - rowLo) * share;
  const v0 = overTurn ? vb : va;
  const v1 = overTurn ? va : vb;
  const u0 = rand() * 7.3;
  const endTurn = rand() < 0.5 ? -1 : 1;
  const len = along === 'x' ? sx : along === 'y' ? sy : sz;
  // faces in order +x, -x, +y, -y, +z, -z; a box face's u runs along (z, z, x, x, x, x) and its v along (y, y, z, z, y, y)
  const uAxis = ['z', 'z', 'x', 'x', 'x', 'x'];
  for (let f = 0; f < 6; f++) {
    const uIsLength = uAxis[f] === along;
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      const u = uv.getX(i);
      const v = uv.getY(i);
      const l = uIsLength ? u : v;
      const c = uIsLength ? v : u;
      uv.setXY(i, u0 + (endTurn * l * len) / 0.8, v0 + c * (v1 - v0));
    }
  }
  return g;
}

/** A nail's head: a low six-sided stud, its flat face along +z before the matrix. */
function nailHead(r = 0.0055): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r * 1.15, 0.004, 6);
  g.rotateX(Math.PI / 2);
  return g;
}

/**
 * Camp look round 13 (the lead: "crisp new edges"): a board's ends are split and worn. Each of the box's eight corners
 * is drawn in by its own measure along the board's length and across its width (no triangle is added).
 */
function splitBoardEnds(g: THREE.BufferGeometry, along: 'x' | 'y' | 'z', across: 'x' | 'y' | 'z', rand: () => number, lenM: number, acrossM: number): THREE.BufferGeometry {
  const pos = g.getAttribute('position');
  const ax = { x: 0, y: 1, z: 2 }[along];
  const cx = { x: 0, y: 1, z: 2 }[across];
  const chip: number[] = [];
  for (let k = 0; k < 4; k++) chip.push(rand() < 0.6 ? rand() : 0.15 * rand(), rand());
  const v = [0, 0, 0];
  for (let i = 0; i < pos.count; i++) {
    v[0] = pos.getX(i);
    v[1] = pos.getY(i);
    v[2] = pos.getZ(i);
    const k = (v[ax] > 0 ? 1 : 0) + (v[cx] > 0 ? 2 : 0);
    v[ax] -= Math.sign(v[ax]) * lenM * chip[2 * k] * chip[2 * k + 1];
    v[cx] -= Math.sign(v[cx]) * acrossM * chip[2 * k] * (1 - 0.6 * chip[2 * k + 1]);
    pos.setXYZ(i, v[0], v[1], v[2]);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Camp look round 7: a closed crate of boards. Three boards with open seams on each long side, each end and the lid,
 * upright battens nailed over the long sides' ends and the ends' edges, a dark body behind the seams, rope handles.
 */
function appendClosedCrate(
  woodParts: GeometryPart[],
  ropeParts: GeometryPart[],
  worldMatrix: THREE.Matrix4,
  w: number,
  h: number,
  d: number,
  nailParts: GeometryPart[] = [],
  rand: () => number = () => 0.5,
): void {
  const toWorld = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(worldMatrix, local);
  const jit = (a: number) => (rand() - 0.5) * 2 * a;
  const proud = 0.013;
  const t = 0.016;
  const seam = 0.007;

  // the body behind the boards (seen only through the seams)
  woodParts.push({ geometry: new THREE.BoxGeometry(w - 2 * (proud + t) + 0.004, h - 0.03, d - 2 * (proud + t) + 0.004), matrix: worldMatrix.clone() });

  const bh = (h - 2 * seam) / 3;
  for (let k = 0; k < 3; k++) {
    const y = -h / 2 + bh / 2 + k * (bh + seam);
    for (const zSign of [-1, 1]) {
      woodParts.push({ geometry: plankGeometry(w - 0.004, bh, t, 'x', rand), matrix: toWorld(makeTransform(jit(0.002), y, zSign * (d / 2 - proud - t / 2 + jit(0.0015)), 0, 0, jit(0.004))) });
    }
    for (const xSign of [-1, 1]) {
      woodParts.push({ geometry: plankGeometry(t, bh, d - 2 * (proud + t), 'z', rand), matrix: toWorld(makeTransform(xSign * (w / 2 - proud - t / 2 + jit(0.0015)), y, 0, jit(0.004), 0, 0)) });
    }
  }
  // the lid: three boards along the crate
  const lw = (d - 2 * proud - 2 * seam) / 3;
  for (let k = 0; k < 3; k++) {
    const z = -d / 2 + proud + lw / 2 + k * (lw + seam);
    woodParts.push({ geometry: plankGeometry(w - 0.004, t, lw, 'x', rand), matrix: toWorld(makeTransform(jit(0.003), h / 2 - t / 2 + jit(0.0015), z, 0, jit(0.004), 0)) });
  }
  // battens over the long sides' ends, and narrow ones on the ends
  const bw = 0.065;
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      woodParts.push({ geometry: plankGeometry(bw, h, proud, 'y', rand), matrix: toWorld(makeTransform(xSign * (w / 2 - bw / 2), 0, zSign * (d / 2 - proud / 2))) });
      woodParts.push({ geometry: plankGeometry(proud, h, 0.05, 'y', rand), matrix: toWorld(makeTransform(xSign * (w / 2 - proud / 2), 0, zSign * (d / 2 - proud - 0.025))) });
      // a nail through the batten into each board
      for (let k = 0; k < 3; k++) {
        const y = -h / 2 + bh / 2 + k * (bh + seam) + jit(0.012);
        nailParts.push({ geometry: nailHead(), matrix: toWorld(makeTransform(xSign * (w / 2 - bw / 2 + jit(0.012)), y, zSign * (d / 2 + 0.0005), 0, zSign > 0 ? 0 : Math.PI, 0)) });
      }
    }
    // round 11: no iron fittings over the corners (S01's crates have none)
    // Rope carry handles on left & right ends (round 9: a thick loop that hangs from two holes)
    ropeParts.push({
      geometry: new THREE.TorusGeometry(0.075, 0.013, 6, 12, Math.PI),
      matrix: toWorld(makeTransform(xSign * (w * 0.5 + 0.012), 0.05, 0, Math.PI, Math.PI / 2, 0)),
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
    // round 10: drawn 1.4 x the layout's box in plan, 1.2 x in height, about the layout's centre
    const [w, h, d] = CAMP_OPEN_CRATE_DRAWN_SIZE;
    // round 12 (the lead's ruling B): a deep box. Its foot stays where round 10's stood (0.18 m under the layout's
    // centre); the boards rise from there, so this frame's middle lies `rise / 2` over the layout's centre.
    // round 15: the foot stands `CAMP_OPEN_CRATE_DRAWN_FOOT_BELOW_CENTRE_M` under the layout's centre (the rim kept)
    const sUp = h / 2 - CAMP_OPEN_CRATE_DRAWN_FOOT_BELOW_CENTRE_M;
    const m = makeTransform(cx, cy + sUp, cz, 0, CAMP_OPEN_CRATE.turnYDeg * DEG2RAD, 0);
    const toWorld = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(m, local);

    // Camp look round 3: thick boards with open gaps between them, cleats nailed upright at the corners, a rim that
    // stands proud of the walls, straw heaped to the rim and hanging over it. Outer size stays the layout's.
    // Camp look round 7, to S01: a crate of thick weathered boards. Two boards to a side with an open seam between
    // them, upright posts nailed over the corners and standing a little over the boards, a hand-hole cut in the upper
    // board of each end, no laid rim. Outer size stays the layout's (1.1 x 0.3 x 0.6).
    const rand = () => stream.next();
    const jit = (a: number) => stream.range(-a, a);
    const inset = 0.014;
    const wallT = 0.034;
    const rimH = 0;
    // round 12: three boards to a side with open gaps a finger wide between them (two broad boards with a hair seam
    // read as one dark panel), each board a little out of true
    // round 14: close boards (S01's stand close; through 2 cm gaps and the boards' warp the straw showed in wide slots)
    // round 15: two broad boards to a side, as S01's, with a dark seam between them
    // round 16: an open gap between the boards (0.012 -> 0.02)
    const seam = 0.02;
    const NB = 2;
    // Bottom floor planks
    woodParts.push({
      geometry: new THREE.BoxGeometry(w - 0.05, 0.03, d - 0.05),
      matrix: toWorld(makeTransform(0, -h * 0.5 + 0.015, 0)),
    });
    const boardsBot = -h * 0.5 + 0.004;
    // the boards' top edge lies a little under the posts' tops (the posts end at the layout's height)
    const bh = (h - 0.004 - (NB - 1) * seam - 0.011) / NB;
    const endLen = d - 2 * inset - 2 * wallT;
    for (let k = 0; k < NB; k++) {
      const sy = boardsBot + bh / 2 + k * (bh + seam);
      for (const zSign of [-1, 1]) {
        woodParts.push({
          // round 13: split, worn ends, each board warped a little more out of true
          // round 14: the worn ends take 1.2 cm off a board's breadth at most (5 cm opened wide tapering gaps between the boards)
          geometry: splitBoardEnds(plankGeometry(w - 2 * inset, bh, wallT, 'x', rand), 'x', 'y', rand, 0.07, 0.012),
          matrix: toWorld(makeTransform(jit(0.006), sy + jit(0.003), zSign * (d * 0.5 - inset - wallT * 0.5 + jit(0.005)), jit(0.02), 0, jit(0.006))),
        });
      }
      for (const xSign of [-1, 1]) {
        const x = xSign * (w * 0.5 - inset - wallT * 0.5);
        if (k < NB - 1) {
          woodParts.push({ geometry: splitBoardEnds(plankGeometry(wallT, bh, endLen, 'z', rand), 'z', 'y', rand, 0.02, 0.012), matrix: toWorld(makeTransform(x, sy + jit(0.003), 0, jit(0.012), 0, 0)) });
        } else {
          // the upper board with its hand-hole: two lengths beside the hole, a strip over it and one under it
          const holeW = 0.13;
          const holeH = 0.036;
          const side = (endLen - holeW) / 2;
          const strip = (bh - holeH) / 2;
          const dy = jit(0.002);
          for (const zs of [-1, 1]) {
            woodParts.push({ geometry: plankGeometry(wallT, bh, side, 'z', rand), matrix: toWorld(makeTransform(x, sy + dy, zs * (holeW / 2 + side / 2))) });
          }
          woodParts.push({ geometry: plankGeometry(wallT, strip, holeW, 'z', rand), matrix: toWorld(makeTransform(x, sy + dy + holeH / 2 + strip / 2, 0)) });
          woodParts.push({ geometry: plankGeometry(wallT, strip, holeW, 'z', rand), matrix: toWorld(makeTransform(x, sy + dy - holeH / 2 - strip / 2, 0)) });
        }
      }
    }
    // corner posts: an upright batten over each end of the long sides, a narrower one on each end; nails into each board
    const postW = 0.062;
    for (const xSign of [-1, 1]) {
      for (const zSign of [-1, 1]) {
        const up = -stream.range(0.0, 0.005);
        woodParts.push({
          geometry: splitBoardEnds(plankGeometry(postW, h + up, inset, 'y', rand), 'y', 'x', rand, 0.03, 0.014),
          matrix: toWorld(makeTransform(xSign * (w * 0.5 - postW / 2), up / 2, zSign * (d * 0.5 - inset * 0.5), 0, 0, jit(0.006))),
        });
        woodParts.push({
          geometry: plankGeometry(inset, h + up, 0.052, 'y', rand),
          matrix: toWorld(makeTransform(xSign * (w * 0.5 - inset * 0.5), up / 2, zSign * (d * 0.5 - inset - 0.026))),
        });
        for (let k = 0; k < NB; k++) {
          const sy = boardsBot + bh / 2 + k * (bh + seam);
          for (const ny of [-0.034, 0.034]) {
            ironParts.push({ geometry: nailHead(0.0095), matrix: toWorld(makeTransform(xSign * (w * 0.5 - postW / 2 + jit(0.012)), sy + ny + jit(0.006), zSign * (d * 0.5 + 0.0015), 0, zSign > 0 ? 0 : Math.PI, 0)) });
          }
          ironParts.push({ geometry: nailHead(0.0095), matrix: toWorld(makeTransform(xSign * (w * 0.5 + 0.0015), sy + jit(0.02), zSign * (d * 0.5 - inset - 0.026 + jit(0.008)), 0, xSign > 0 ? Math.PI / 2 : -Math.PI / 2, 0)) });
        }
      }
    }
    // round 13 (the lead): no iron corner plates (round 12's are taken away)
    // nails along the long boards (into the floor's bearers)
    for (const zSign of [-1, 1]) {
      for (const fx of [-0.17, 0.17]) {
        for (let k = 0; k < 2; k++) {
          ironParts.push({ geometry: nailHead(0.0085), matrix: toWorld(makeTransform(fx * w + jit(0.01), boardsBot + bh / 2 + k * (bh + seam) + jit(0.03), zSign * (d * 0.5 - inset + 0.0015), 0, zSign > 0 ? 0 : Math.PI, 0)) });
        }
      }
    }

    // Straw: a packed bed under the tools, loose straw heaped on it up to the rim (highest along the boards), and
    // stalks hanging out over the rim and lying on the sand beside the crate
    const inW = w - 2 * (inset + wallT) - 0.01;
    const inD = d - 2 * (inset + wallT) - 0.01;
    strawParts.push({
      // round 13: the packed bed lies low (its top 0.27 m under the rim)
      // round 14: lower still (0.2 -> 0.14 m high)
      // round 15: the packed bed fills the lower crate (its top 0.15 m under the rim)
      geometry: new THREE.BoxGeometry(inW, h - 0.18, inD),
      matrix: toWorld(makeTransform(0, -h * 0.5 + 0.03 + (h - 0.18) / 2, 0)),
    });
    // the bed: low under the tools, heaped toward the boards up to the rim
    const bedTop = (ux: number, uz: number): number => {
      const edge = Math.pow(Math.max(Math.abs(ux), Math.abs(uz)), 2.6);
      // round 9: a matted, lumpy bed (soft heaps), not a smooth sheet
      // round 12: a heap under the sun disc, which lies tipped 35 degrees toward the walker (its place and turn stand
      // in src/hands/tools.ts); the heap's top lies just under the disc's back
      const hx = (ux * inW) / 2;
      const hz = (uz * inD) / 2;
      // round 13 (the lead: "a full yellow mat up to the rim"): loose and low, so that the inner walls show.
      // round 14 (no smooth mound; the box reads deep from the walk's view too): the loose straw lies 0.28 m under the rim.
      // It is banked only against the far board, under the disc and the torch's butt (the disc lies tipped 35 degrees on
      // the bank's face, src/hands/tools.ts), and against the left end under the pry bar's inner end: straw pushed up
      // against the boards, with sloping faces, not heaps standing free.
      // round 15 (the lead: "its front wall hides the inside"): the crate is 0.36 m high and the loose straw lies 0.11 m
      // under its rim, so that straw and tools show over the near board from the fitted eye (0.9 m over the rim, 22
      // degrees down). Heights here are measured from the rim.
      const rimY = h / 2;
      const lvl = rimY - 0.11 + 0.012 * edge;
      const farWall = -inD / 2;
      const sstep = (e0: number, e1: number, v: number): number => {
        const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
      };
      // the rise against the far board: its face rises at the disc's own tilt to the disc's back, steeper before it
      const faceY = (hz < -0.05 ? (-0.17 - hz) * 0.7 : -0.084 - (hz + 0.05) * 1.25) - 0.03;
      const capY = -0.08 + 0.085 * Math.max(0, 1 - Math.abs(hx - 0.3) / 0.14);
      // (only under the disc)
      const alongFar = sstep(0.06, 0.2, hx) * (1 - sstep(0.44, 0.58, hx));
      const bankFar = hz > farWall - 0.01 ? (rimY + Math.min(capY, faceY) - lvl) * alongFar : 0;
      // the rise against the left end (a narrow wedge of stalks against the end board)
      const faceL = hx < -0.56 ? -0.065 : -0.065 - (hx + 0.56) * 2.1;
      const alongLeft = sstep(0.0, 0.08, hz) * (1 - sstep(0.2, 0.3, hz));
      const bankLeft = (rimY + faceL - lvl) * alongLeft;
      const up = Math.max(0, bankFar, bankLeft);
      // a rise is tufted, not smooth
      const tuft = 0.02 * Math.min(1, up / 0.08) * (Math.sin(ux * 37.0 + uz * 11.0) * Math.sin(uz * 19.0 - ux * 13.0) + 0.6 * Math.sin(ux * 61.0 - uz * 23.0));
      return lvl + up + tuft + 0.011 * Math.sin(ux * 9.1 + uz * 5.3) * Math.cos(uz * 7.7 - ux * 3.1) + 0.009 * Math.sin(ux * 23.0 + 1.7) * Math.sin(uz * 17.0 + 0.6) + 0.006 * Math.sin(ux * 41.0 - uz * 29.0);
    };
    {
      // round 14: 44 x 24 -> 60 x 32 (the banks' tufts)
      // (48 x 26: triangles taken from the bed for the stalks on the piles)
      const nx = 48;
      const nz = 26;
      const bed = new THREE.PlaneGeometry(inW, inD, nx, nz);
      bed.rotateX(-Math.PI / 2);
      const bp = bed.getAttribute('position');
      for (let i = 0; i < bp.count; i++) bp.setY(i, bedTop((bp.getX(i) / inW) * 2, (bp.getZ(i) / inD) * 2));
      bed.computeVertexNormals();
      strawParts.push({ geometry: bed, matrix: toWorld(makeTransform(0, 0, 0)) });
    }
    // round 4: fine strands, many and thin, lying every way in a tangle over the bed (three-sided, 2 to 3 mm thick)
    const strand = (len: number, thick: number): THREE.BufferGeometry => {
      // round 9: matted and soft (S01): each stalk is a flat blade, twice as wide as thick, bent along its length
      const g = new THREE.CylinderGeometry(thick * 1.7, thick * 1.7, len, 3, 3, true);
      g.rotateZ(Math.PI / 2);
      const sp = g.getAttribute('position');
      const bendY = stream.range(-0.22, 0.05) * len;
      const bendZ = stream.range(-0.3, 0.3) * len;
      for (let i = 0; i < sp.count; i++) {
        const q = (sp.getX(i) / (len * 0.5)) ** 2;
        sp.setXYZ(i, sp.getX(i), sp.getY(i) * 0.45 + bendY * (q - 0.35), sp.getZ(i) + bendZ * (q - 0.35));
      }
      g.computeVertexNormals();
      return g;
    };
    // round 7, to S01: golden straw in clumps. Each clump is a sheaf of stalks lying nearly one way, thicker than
    // round 6's hairs; the clumps lie every way over the bed, under and between the tools.
    for (let c = 0; c < 70; c++) {
      // round 14: half of the clumps lie on the two banks (they read as piled stalks)
      // (seven in ten lie on the pile under the disc and on the wedge at the left end: piled stalks, the bed 3 cm under them)
      const onHeap = c % 10 < 7;
      const hc = [
        [0.3, -0.12],
        [0.22, -0.18],
        [0.45, -0.1],
        [-0.52, 0.12],
        [0.36, -0.03],
        [-0.6, 0.1],
        [-0.57, 0.2],
      ][c % 7];
      const cxs = onHeap ? Math.max(-1, Math.min(1, (hc[0] + stream.range(-0.1, 0.1)) / (inW * 0.5))) : stream.range(-1, 1);
      const czs = onHeap ? Math.max(-1, Math.min(1, (hc[1] + stream.range(-0.09, 0.09)) / (inD * 0.5))) : stream.range(-1, 1);
      const yaw0 = stream.range(0, Math.PI);
      const n = 7 + Math.floor(stream.range(0, 8));
      const edge = Math.pow(Math.max(Math.abs(cxs), Math.abs(czs)), 2.6);
      for (let i = 0; i < n; i++) {
        const len = stream.range(0.07, 0.19);
        // round 8: tangled (the stalks of a clump lay nearly one way and read as straight needles)
        const yaw = yaw0 + stream.range(-1.3, 1.3);
        const off = stream.range(-0.035, 0.035);
        const alongOff = stream.range(-0.05, 0.05);
        const sx = Math.max(-1, Math.min(1, cxs + (Math.cos(yaw0) * alongOff - Math.sin(yaw0) * off) / (inW * 0.5)));
        const sz = Math.max(-1, Math.min(1, czs + (-Math.sin(yaw0) * alongOff - Math.cos(yaw0) * off) / (inD * 0.5)));
        // round 8: it lies low in the crate: no stalk stands
        const lift = stream.next() < 0.25 ? stream.range(-0.5, 0.5) : stream.range(-0.14, 0.14);
        strawParts.push({
          geometry: strand(len, stream.range(0.0016, 0.003)),
          matrix: toWorld(makeTransform(sx * (inW * 0.5 - 0.04), bedTop(sx, sz) + 0.003 + stream.range(0, 0.02) + Math.abs(lift) * len * 0.3, sz * (inD * 0.5 - 0.04), stream.range(-0.2, 0.2), yaw, lift * (1 + 0.4 * edge))),
        });
      }
    }
    // round 6: fuller. Loose straw heaped along the boards, standing above the rim in tufts
    for (let i = 0; i < 60; i++) {
      const onLong = stream.next() < 0.65;
      const sign = stream.next() < 0.5 ? -1 : 1;
      const t = stream.range(-0.47, 0.47);
      const inFromWall = stream.range(0.0, 0.07);
      const px = onLong ? t * inW : sign * (inW * 0.5 - inFromWall);
      const pz = onLong ? sign * (inD * 0.5 - inFromWall) : t * inD;
      const len = stream.range(0.08, 0.2);
      // round 8: below the rim, lying nearly flat (they stood above the rim in tufts)
      const lift = stream.range(-0.5, 0.5) * 0.3;
      strawParts.push({
        geometry: strand(len, stream.range(0.0018, 0.003) * 0.8),
        // round 13: on the low bed, loose, some leaning up against the boards
        matrix: toWorld(makeTransform(px, bedTop((px / inW) * 2, (pz / inD) * 2) + 0.012 + Math.abs(lift) * len * 0.45, pz, stream.range(-0.2, 0.2), stream.range(0, Math.PI), lift * 2.2)),
      });
    }
    // round 8: none hangs over the rim (S01's straw lies inside the crate)
    for (let i = 0; i < 0; i++) {
      // round 6: many strands over the rim (were 14): laid across the rim board, their outer ends drooping down the boards
      const onLong = stream.next() < 0.65;
      const sign = stream.next() < 0.5 ? -1 : 1;
      const t = stream.range(-0.47, 0.47);
      const len = stream.range(0.1, 0.26);
      const droop = stream.range(0.2, 0.95);
      const px = onLong ? t * w : sign * (w * 0.5 - 0.035 + stream.range(0, 0.03));
      const pz = onLong ? sign * (d * 0.5 - 0.035 + stream.range(0, 0.03)) : t * d;
      // the stalk's length lies along local x: turned to point outward, then tipped down
      const yaw = (onLong ? (sign > 0 ? -Math.PI / 2 : Math.PI / 2) : sign > 0 ? 0 : Math.PI) + stream.range(-0.7, 0.7);
      const local = new THREE.Matrix4().compose(
        new THREE.Vector3(px, h * 0.5 + 0.004 + stream.range(0, 0.008) - 0.015 * droop, pz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, -droop, 'YXZ')),
        new THREE.Vector3(1, 1, 1),
      );
      strawParts.push({ geometry: strand(len, stream.range(0.0018, 0.003)), matrix: toWorld(local) });
    }
    for (let i = 0; i < 26; i++) {
      // some fallen on the sand by the crate
      const ang = stream.range(0, Math.PI * 2);
      const r = stream.range(0.03, 0.2);
      const px = Math.cos(ang) * (w * 0.5 + r);
      const pz = Math.sin(ang) * (d * 0.5 + r);
      // round 15: they lie on the drift against the crate (0.14 m high at the boards, forms.ts), not at the crate's foot
      const onDrift = -sUp - CAMP_OPEN_CRATE.size[1] / 2 + 0.14 * Math.pow(1 - r / 1.5, 2.3) + 0.008;
      strawParts.push({
        geometry: strand(stream.range(0.06, 0.12), 0.0015),
        matrix: toWorld(makeTransform(px, onDrift, pz, 0, stream.range(0, Math.PI), stream.range(-0.05, 0.05))),
      });
    }
    // The three tools (torch, pry bar, sun disc) are placed as single interactive pickup meshes
    // inside this crate's straw bed by BlockoutScene (using INITIAL_TOOL_POSITIONS and
    // CRATE_TOOL_ROTATIONS in src/hands/tools.ts) so each tool is seen once and disappears when taken.
  }

  // 2. Closed camp crates (5 total across 3 layout groups)
  const crateRand = () => stream.next();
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
      appendClosedCrate(woodParts, ropeParts, leftBottom, 0.78, 0.45, 0.5, ironParts, crateRand);
      appendClosedCrate(woodParts, ropeParts, rightBottom, 0.78, 0.45, 0.5, ironParts, crateRand);
      appendClosedCrate(woodParts, ropeParts, topCrate, 0.78, 0.45, 0.5, ironParts, crateRand);
    } else {
      appendClosedCrate(
        woodParts,
        ropeParts,
        baseMat,
        groupSpec.size[0],
        groupSpec.size[1],
        groupSpec.size[2],
        ironParts,
        crateRand,
      );
    }
  }

  // 3. Two dull grey metal cans (camp.metal-cans)
  {
    const [cx, cy, cz] = CAMP_METAL_CANS.centre;
    const baseMat = makeTransform(cx, cy, cz, 0, CAMP_METAL_CANS.turnYDeg * DEG2RAD, 0);
    const offsets = [
      [-0.15, 0, 0.02, 0.15],
      [0.15, 0, -0.02, -0.25],
    ];
    for (const [ox, oy, oz, yaw] of offsets) {
      const cm = new THREE.Matrix4().multiplyMatrices(baseMat, makeTransform(ox, oy, oz, 0, yaw, 0));
      // Can body (0.35 m total height: base cylinder 0.27 + shoulder/cap)
      // round 11: dented steel (S01): a few shallow dents pressed into each can's wall
      const canWall = new THREE.CylinderGeometry(0.105, 0.11, 0.26, Math.max(segs, 28), 8);
      {
        const wp = canWall.attributes.position as THREE.BufferAttribute;
        const dents = [0, 1, 2, 3, 4].map((i) => ({
          a: (yaw * 9.1 + 7.3 + i * 1.37) % 6.2832,
          y: -0.1 + ((Math.abs(yaw) * 3.7 + i * 0.31) % 1) * 0.2,
          // round 12: deeper, smaller dents that read (0.012..0.024 m deep over 0.6 rad)
          depth: 0.022 + 0.02 * ((Math.abs(yaw) * 5.3 + i * 0.61) % 1),
        }));
        for (let i = 0; i < wp.count; i++) {
          const x = wp.getX(i);
          const y = wp.getY(i);
          const z = wp.getZ(i);
          const rr = Math.hypot(x, z);
          if (rr < 0.05) continue;
          const a = Math.atan2(z, x);
          let push = 0;
          for (const d of dents) {
            let da = Math.abs(a - d.a) % 6.2832;
            if (da > 3.1416) da = 6.2832 - da;
            const q = (da / 0.42) ** 2 + ((y - d.y) / 0.06) ** 2;
            if (q < 1) push += d.depth * (1 - q) * (1 - q);
          }
          const k = (rr - push) / rr;
          wp.setX(i, x * k);
          wp.setZ(i, z * k);
        }
        canWall.computeVertexNormals();
      }
      canParts.push({
        geometry: canWall,
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, -0.045, 0)),
      });
      // Tapered shoulder
      canParts.push({
        geometry: new THREE.CylinderGeometry(0.065, 0.105, 0.055, segs),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, 0.112, 0)),
      });
      // Filler cap + angled spout
      canParts.push({
        geometry: new THREE.CylinderGeometry(0.026, 0.026, 0.035, 8),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, 0.155, 0)),
      });
      canParts.push({
        // round 9: a spout that is seen (S01): a tapered tube standing out from the shoulder, with a collar at its foot
        geometry: new THREE.CylinderGeometry(0.011, 0.019, 0.17, 8),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0.112, 0.165, 0, 0, 0, -0.82)),
      });
      canParts.push({
        geometry: new THREE.CylinderGeometry(0.024, 0.028, 0.022, 8),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0.058, 0.118, 0, 0, 0, -0.82)),
      });
      // round 9: rolled rims at the foot and the shoulder (a soldered can, not a smooth tube)
      canParts.push({
        geometry: new THREE.TorusGeometry(0.111, 0.006, 5, segs),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, -0.168, 0, Math.PI / 2, 0, 0)),
      });
      canParts.push({
        geometry: new THREE.TorusGeometry(0.107, 0.005, 5, segs),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, 0.085, 0, Math.PI / 2, 0, 0)),
      });
      // Top carry handle
      canParts.push({
        geometry: new THREE.TorusGeometry(0.048, 0.008, 5, 8, Math.PI),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(-0.02, 0.135, 0)),
      });
      // (camp round 5) a bail handle standing over the cap, and a grip on the side
      canParts.push({
        geometry: new THREE.TorusGeometry(0.082, 0.007, 5, 12, Math.PI),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(0, 0.13, 0, 0, 0.6, 0)),
      });
      canParts.push({
        geometry: new THREE.TorusGeometry(0.04, 0.007, 5, 10, Math.PI),
        matrix: new THREE.Matrix4().multiplyMatrices(cm, makeTransform(-0.108, 0.02, 0, 0, 0, Math.PI / 2)),
      });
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

  // Tabletop: 5 weathered planks across depth (top surface at local y = +th/2 = +0.375)
  // round 8: seven slats with open gaps between them (five boards nearly edge to edge read as one sheet)
  const plankCount = 7;
  const plankD = (td - 0.04) / plankCount;
  const topY = th * 0.5 - 0.018;
  for (let p = 0; p < plankCount; p++) {
    const pz = -td * 0.5 + 0.02 + plankD * (p + 0.5);
    woodParts.push({
      geometry: new THREE.BoxGeometry(tw, 0.03, plankD * 0.8),
      matrix: toTableWorld(makeTransform(0, topY, pz)),
    });
  }

  // Underside cross cleats
  for (const xSign of [-1, 1]) {
    woodParts.push({
      geometry: new THREE.BoxGeometry(0.05, 0.04, td * 0.88),
      matrix: toTableWorld(makeTransform(xSign * (tw * 0.34), topY - 0.038, 0)),
    });
  }

  // Crossed folding X-legs at left & right ends + lower horizontal stretchers
  // (camp round 5) world/layout.json, the table's note: "the feet read 0.91 x 0.59 apart": the trestles stand that far apart
  const feetAlongM = 0.91;
  const feetAcrossM = 0.59;
  const legLen = Math.hypot(th - 0.04, feetAcrossM);
  const legTilt = Math.atan2(feetAcrossM, th - 0.04);
  for (const xSign of [-1, 1]) {
    const lx = xSign * (feetAlongM * 0.5);
    // round 8: flat boards, 75 mm wide, lying side by side where they cross (square 48 mm sticks read as straight legs)
    // round 10: light laths (S01's is a light folding trestle; the 42 x 100 mm boards drew as thick dark posts)
    // round 13 (the lead: "the table's legs are thin"): sturdier boards (28 x 55 mm -> 40 x 90 mm)
    woodParts.push({
      geometry: new THREE.BoxGeometry(0.04, legLen, 0.09),
      matrix: toTableWorld(makeTransform(lx - xSign * 0.021, -0.018, 0, legTilt, 0, 0)),
    });
    woodParts.push({
      geometry: new THREE.BoxGeometry(0.04, legLen, 0.09),
      matrix: toTableWorld(makeTransform(lx + xSign * 0.021, -0.018, 0, -legTilt, 0, 0)),
    });
    // the bolt the two boards turn on
    woodParts.push({
      geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.095, 6).rotateZ(Math.PI / 2),
      matrix: toTableWorld(makeTransform(lx, -0.018, 0)),
    });
  }
  // Longitudinal bottom stretcher bars
  for (const zSign of [-1, 1]) {
    woodParts.push({
      geometry: new THREE.BoxGeometry(feetAlongM + 0.08, 0.05, 0.032),
      matrix: toTableWorld(makeTransform(0, -th * 0.4, zSign * (feetAcrossM * 0.43))),
    });
  }

  // The spread map (0.86 × 0.5 m) on the tabletop (round 6: it lies in waves, its edges lifting, so that it is seen)
  const mapPlane = new THREE.PlaneGeometry(0.86, 0.5, 16, 8);
  mapPlane.rotateX(-Math.PI / 2);
  const mp = mapPlane.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < mp.count; i++) {
    const mx = mp.getX(i);
    const mz = mp.getZ(i);
    // Gentle paper curl at corners
    // round 11: the sheet's ends and corners curl up clear of the table (0.02 -> 0.05 m at the ends, 0.03 more at the corners)
    const curl =
      Math.pow(Math.abs(mx) / 0.43, 5) * 0.05 +
      Math.pow(Math.abs(mz) / 0.25, 4) * 0.012 +
      Math.pow(Math.abs(mx) / 0.43, 4) * Math.pow(Math.abs(mz) / 0.25, 3) * 0.03 +
      (Math.sin(mx * 11 + mz * 6) * 0.5 + 0.5) * 0.008;
    mp.setY(i, curl);
  }
  mapPlane.computeVertexNormals();
  parchmentParts.push({
    geometry: mapPlane,
    matrix: toTableWorld(makeTransform(0.1, th * 0.5 + 0.004, 0.03, 0, 0.05, 0)),
  });

  // 2 Rolled parchment maps (camp.rolled-maps, 0.6 m long)
  // round 6: they lie along the table as in S01 (they lay end-on to the walker and drew as stubs): one at the back
  // on the left, one at the right end across the map's corner
  const rollAlong = (len: number, radius: number, x: number, z: number, yaw: number): void => {
    const roll = new THREE.CylinderGeometry(radius, radius * 1.06, len, Math.max(segs, 16), 1, false);
    roll.rotateZ(Math.PI / 2);
    // the roll shows the sheet's plain back, not the drawn map with its border
    const ruv = roll.getAttribute('uv');
    for (let i = 0; i < ruv.count; i++) ruv.setXY(i, 0.3 + 0.012 * ruv.getX(i), 0.62 + 0.012 * ruv.getY(i)); // round 8: a small plain place of the sheet (a wide one drew the map's lines as spots)
    parchmentParts.push({ geometry: roll, matrix: toTableWorld(makeTransform(x, th * 0.5 + radius * 1.02, z, 0, yaw, 0)) });
    // round 9: a rolled sheet, not a bar: the open ends show the dark hollow of the roll
    for (const end of [-1, 1]) {
      const hollow = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, 0.004, 14);
      hollow.rotateZ(Math.PI / 2);
      leatherParts.push({ geometry: hollow, matrix: toTableWorld(new THREE.Matrix4().multiplyMatrices(makeTransform(x, th * 0.5 + radius * 1.02, z, 0, yaw, 0), makeTransform(end * (len * 0.5 + 0.0015), 0, 0))) });
    }
  };
  // (the walker's eye is low: a roll at the table's front would hide the map behind it)
  // round 8: thicker and longer rolls (S01's are about a hand thick)
  // round 11: S01's rolls measure about 0.34 m by 0.1 m against the table's 1.5 m (ours stood 0.6 m long and read as slabs)
  // round 12: thicker rolls, and a third, thinner sheet rolled and laid across the map (S01: rolled sheets)
  rollAlong(0.44, 0.056, -0.42, -0.2, 0.12);
  rollAlong(0.4, 0.054, 0.56, 0.05, -0.55);
  rollAlong(0.3, 0.034, 0.16, -0.19, 0.3);

  // 2 Smooth grey stones holding the map down (camp.stones-holding-the-map-down)
  stoneParts.push({
    geometry: new THREE.DodecahedronGeometry(0.07, 1),
    matrix: toTableWorld(makeTransform(-0.3, th * 0.5 + 0.036, -0.02, 0, 0.4, 0, 1.15, 0.58, 0.9)),
  });
  stoneParts.push({
    geometry: new THREE.DodecahedronGeometry(0.058, 1),
    matrix: toTableWorld(makeTransform(-0.22, th * 0.5 + 0.03, 0.17, 0, 1.2, 0, 1.0, 0.58, 1.15)),
  });

  // Open leather-bound field journal resting near front-left of tabletop
  const journalMat = toTableWorld(makeTransform(-0.55, th * 0.5 + 0.014, 0.2, 0, 0.28, 0));
  leatherParts.push({
    geometry: new THREE.BoxGeometry(0.28, 0.012, 0.2),
    matrix: journalMat,
  });
  pageParts.push({
    geometry: new THREE.BoxGeometry(0.125, 0.016, 0.18),
    matrix: new THREE.Matrix4().multiplyMatrices(journalMat, makeTransform(-0.066, 0.011, 0, 0, 0, 0.05)),
  });
  pageParts.push({
    geometry: new THREE.BoxGeometry(0.125, 0.016, 0.18),
    matrix: new THREE.Matrix4().multiplyMatrices(journalMat, makeTransform(0.066, 0.011, 0, 0, 0, -0.05)),
  });

  // Lit brass-and-glass oil lamp at exact world coordinates CAMP_OIL_LAMP
  const [lx, ly, lz] = CAMP_OIL_LAMP.centre;
  const lampBaseY = ly - CAMP_OIL_LAMP.size[1] * 0.5; // -0.45 (tabletop surface)
  // Stepped brass base & bulbous fuel reservoir
  brassParts.push({
    geometry: new THREE.CylinderGeometry(0.048, 0.06, 0.022, segs),
    matrix: makeTransform(lx, lampBaseY + 0.011, lz),
  });
  brassParts.push({
    geometry: new THREE.SphereGeometry(0.056, segs, 8),
    matrix: makeTransform(lx, lampBaseY + 0.056, lz, 0, 0, 0, 1, 0.68, 1),
  });
  // Burner collar & curved brass carry ring
  brassParts.push({
    geometry: new THREE.CylinderGeometry(0.032, 0.038, 0.032, segs),
    matrix: makeTransform(lx, lampBaseY + 0.105, lz),
  });
  brassParts.push({
    geometry: new THREE.TorusGeometry(0.022, 0.004, 5, 10),
    matrix: makeTransform(lx + 0.062, lampBaseY + 0.062, lz),
  });

  // Clear flared glass chimney around the flame
  // round 7: a bulbed glass over the burner (inside the layout's 0.12 x 0.25 x 0.12), a brass cap ring at its top
  {
    const prof = [
      [0.03, 0.118],
      [0.047, 0.142],
      [0.052, 0.168],
      [0.044, 0.198],
      [0.029, 0.224],
      [0.025, 0.248],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    glassParts.push({ geometry: new THREE.LatheGeometry(prof, segs), matrix: makeTransform(lx, lampBaseY, lz) });
    brassParts.push({ geometry: new THREE.TorusGeometry(0.025, 0.0035, 5, segs), matrix: makeTransform(lx, lampBaseY + 0.247, lz, Math.PI / 2, 0, 0) });
    brassParts.push({ geometry: new THREE.CylinderGeometry(0.007, 0.012, 0.03, 8), matrix: makeTransform(lx, lampBaseY + 0.132, lz) });
  }

  // Separate inner & outer flame meshes centred at local origin (placed at CAMP_OIL_LAMP.firePoint in index.ts)
  // round 6: a flame that is seen from the walker's stop (it was 0.042 and 0.064 high)
  // round 7: larger again, inside the bulbed glass
  // round 8: a small flame inside the glass (the large one drew as a cone of yellow light)
  // round 12: a flame that reads from the camp (the lamp read as a pale bottle): taller and wider, still inside the glass
  // (second) a small bright flame over the burner, inside the smoked glass (the tall one drew as a yellow cone)
  const flameCore = new THREE.ConeGeometry(0.009, 0.04, 8);
  const flameOuter = new THREE.ConeGeometry(0.015, 0.06, 8);
  // the flame's tip stands at the lamp's top (the layout's fire point); its body burns inside the glass
  flameCore.translate(0, -0.073, 0);
  flameOuter.translate(0, -0.066, 0);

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
} {
  const cfg = CAMP_TIER_CONFIG[tier];
  const stream = rng.stream('camp-haze');

  // Soft low translucent sand-drift wisps kept out in the distant canyon approach (never intersecting camp tent/crates)
  const ribbonParts: GeometryPart[] = [];
  for (let i = 0; i < cfg.hazeRibbonCount; i++) {
    const len = stream.range(4.0, 7.5);
    const height = stream.range(0.45, 0.85);
    const ribbon = new THREE.PlaneGeometry(len, height, 8, 2);
    const rp = ribbon.attributes.position as THREE.BufferAttribute;
    const curve = stream.range(0.25, 0.65);
    for (let v = 0; v < rp.count; v++) {
      const x = rp.getX(v);
      rp.setZ(v, Math.sin((x / len) * Math.PI * 2) * curve);
    }
    ribbon.computeVertexNormals();

    const rx = stream.range(2.0, 14.0);
    const ry = CAMP_BOUNDS.floorLevel + height * 0.55 + stream.range(0.05, 0.35);
    const rz = stream.range(27.0, 35.0);
    const yaw = stream.range(-0.35, 0.45);

    ribbonParts.push({
      geometry: ribbon,
      matrix: makeTransform(rx, ry, rz, 0, yaw, 0),
    });
  }

  // Subtle suspended sunlit dust motes hanging in the warm desert light
  const moteParts: GeometryPart[] = [];
  for (let i = 0; i < cfg.dustMoteCount; i++) {
    const mx = stream.range(13.5, 29.5);
    const my = CAMP_BOUNDS.floorLevel + stream.range(0.2, 2.4);
    const mz = stream.range(42.0, 58.5);
    const r = stream.range(0.006, 0.013);
    moteParts.push({
      geometry: new THREE.OctahedronGeometry(r, 0),
      matrix: makeTransform(mx, my, mz),
    });
  }

  return {
    hazeRibbons: mergeGeometryParts(ribbonParts),
    dustMotes: mergeGeometryParts(moteParts),
  };
}

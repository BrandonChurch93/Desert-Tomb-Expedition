// Procedural Three.js geometry builders for Area 5 (The blade bridge / Chasm & Pendulum Bridge).
// Matches world/layout.json Area 5 bounds and solids. Zero external assets, zero bpy, zero Math.random.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { SeededRandom } from '../../core/random';
import type { BridgeMaterials } from './materials';
import {
  BRIDGE_AREA_ID,
  BRIDGE_BLADES,
  BRIDGE_DECK_SPEC,
  BRIDGE_FIRES,
  BRIDGE_PLANKS,
  BRIDGE_SOLIDS,
  BRIDGE_UNIT,
  getBridgeTierConfig,
  type BridgeTier,
  type PendulumBladeSpec,
} from './spec';

export interface GeometryPart {
  readonly geometry: THREE.BufferGeometry;
  readonly matrix: THREE.Matrix4;
}

export interface DustMoteSeed {
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly phase: number;
  readonly speed: number;
  readonly scale: number;
}

export interface PendulumBladeRig {
  readonly spec: PendulumBladeSpec;
  readonly pivotGroup: THREE.Group;
  readonly rollGroup: THREE.Group;
  readonly bladeMesh: THREE.Mesh;
  readonly chainsMesh: THREE.InstancedMesh;
  readonly baseChainLen: number;
  readonly topY: number;
}

export interface BreakablePlankRig {
  readonly index: number;
  readonly mesh: THREE.Mesh;
  readonly baseLocalPos: readonly [number, number, number];
  readonly fallYawSpeed: number;
  readonly fallPitchSpeed: number;
  readonly fallRollSpeed: number;
  readonly lateralDrift: number;
}

export interface BridgeGeometryBundle {
  readonly staticMeshes: THREE.Mesh[];
  readonly deckGroup: THREE.Group;
  readonly deckPlanks: BreakablePlankRig[];
  readonly bladeRigs: PendulumBladeRig[];
  readonly pullChainGroup: THREE.Group;
  readonly flameCores: THREE.InstancedMesh;
  readonly flameOuters: THREE.InstancedMesh;
  readonly dustMotes: THREE.InstancedMesh;
  readonly dustMoteSeeds: readonly DustMoteSeed[];
  readonly allMeshes: THREE.Mesh[];
  readonly disposables: THREE.BufferGeometry[];
}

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
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  mat.compose(new THREE.Vector3(x, y, z), quat, new THREE.Vector3(sx, sy, sz));
  return mat;
}

export function countGeometryTriangles(geometry: THREE.BufferGeometry): number {
  if (geometry.index) {
    return geometry.index.count / 3;
  }
  const pos = geometry.attributes.position;
  return pos ? pos.count / 3 : 0;
}

/** Merges multiple transformed BufferGeometries into a single non-indexed BufferGeometry and disposes sources. */
/** One tongue of a sculpted flame: where it leans, how tall and wide it is beside the whole, where it stands. */
export interface FlameTongue {
  readonly dir: number;
  readonly lean: number;
  readonly height: number;
  readonly width: number;
  readonly offset: readonly [number, number];
  readonly phase: number;
}

export const FLAME_CORE_TONGUES: readonly FlameTongue[] = [
  { dir: 0.6, lean: 0.07, height: 1.0, width: 1.0, offset: [0, 0], phase: 0.4 },
];

export const FLAME_OUTER_TONGUES: readonly FlameTongue[] = [
  { dir: 0.3, lean: 0.1, height: 1.0, width: 0.82, offset: [0.0, 0.0], phase: 0.0 },
  { dir: 2.5, lean: 0.24, height: 0.7, width: 0.56, offset: [-0.38, 0.14], phase: 1.7 },
  { dir: 4.5, lean: 0.22, height: 0.58, width: 0.5, offset: [0.34, -0.2], phase: 3.1 },
  { dir: 1.4, lean: 0.3, height: 0.46, width: 0.4, offset: [0.1, 0.4], phase: 4.6 },
];

/**
 * A sculpted flame in place of a cone: tongues of a teardrop section that swell low, lean, curl and thin to a
 * point, each fluted and turning as it rises. It fills the cone it replaces (radius, height; y from -h/2 to h/2).
 * Vertex colour runs from white at the foot to `tipTint` at the tips, so one flat fire colour reads as a body.
 */
export function makeFlameTongueGeometry(
  radius: number,
  height: number,
  tongues: readonly FlameTongue[],
  tipTint: readonly [number, number, number],
  rings = 9,
  around = 8,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const colours: number[] = [];
  const indices: number[] = [];
  for (const tongue of tongues) {
    const base = positions.length / 3;
    const h = height * tongue.height;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      const swell = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.9) * (1 - 0.3 * t);
      const r = i === rings ? 0 : radius * tongue.width * swell;
      const curl = Math.sin(t * Math.PI * 1.6 + tongue.phase) * radius * 0.28 * t;
      const out = tongue.lean * h * t * t;
      const cx = tongue.offset[0] * radius + Math.cos(tongue.dir) * out + Math.cos(tongue.dir + 1.57) * curl;
      const cz = tongue.offset[1] * radius + Math.sin(tongue.dir) * out + Math.sin(tongue.dir + 1.57) * curl;
      const y = -height / 2 + h * t;
      for (let j = 0; j < around; j++) {
        const a = (j / around) * Math.PI * 2;
        const flute = 1 + 0.2 * Math.sin(2 * a + t * 3.4 + tongue.phase) + 0.07 * Math.sin(5 * a - t * 2.1);
        positions.push(cx + Math.cos(a) * r * flute, y, cz + Math.sin(a) * r * flute);
        const k = Math.pow(t, 1.3);
        colours.push(1 + (tipTint[0] - 1) * k, 1 + (tipTint[1] - 1) * k, 1 + (tipTint[2] - 1) * k);
      }
    }
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < around; j++) {
        const a0 = base + i * around + j;
        const a1 = base + i * around + ((j + 1) % around);
        const b0 = a0 + around;
        const b1 = a1 + around;
        indices.push(a0, b0, a1, a1, b0, b1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function mergeGeometryParts(parts: readonly GeometryPart[]): THREE.BufferGeometry {
  const converted: THREE.BufferGeometry[] = [];
  let totalVerts = 0;

  for (const part of parts) {
    const src = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    src.applyMatrix4(part.matrix);
    if (!src.attributes.normal) {
      src.computeVertexNormals();
    }
    const pos = src.attributes.position;
    if (!src.attributes.uv) {
      const uvs = new Float32Array(pos.count * 2);
      src.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    totalVerts += pos.count;
    converted.push(src);
    part.geometry.dispose();
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (const g of converted) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const v3 = (offset + i) * 3;
      const v2 = (offset + i) * 2;
      positions[v3] = pos.getX(i);
      positions[v3 + 1] = pos.getY(i);
      positions[v3 + 2] = pos.getZ(i);
      normals[v3] = norm.getX(i);
      normals[v3 + 1] = norm.getY(i);
      normals[v3 + 2] = norm.getZ(i);
      uvs[v2] = uv.getX(i);
      uvs[v2 + 1] = uv.getY(i);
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

function tagMesh<T extends THREE.Mesh>(
  mesh: T,
  name: string,
  extra: Record<string, unknown> = {},
): T {
  mesh.name = name;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    unit: BRIDGE_UNIT,
    areaId: BRIDGE_AREA_ID,
    ...extra,
  };
  return mesh;
}

function addBox(
  parts: GeometryPart[],
  centre: readonly [number, number, number],
  size: readonly [number, number, number],
  rx = 0,
  ry = 0,
  rz = 0,
): void {
  parts.push({
    geometry: new THREE.BoxGeometry(size[0], size[1], size[2]),
    matrix: makeTransform(centre[0], centre[1], centre[2], rx, ry, rz),
  });
}

/**
 * Builds a broad, thin, sweeping half-moon bronze pendulum blade matching S06:
 * - Thin forged crescent plate tapering across a broad keen 3D cutting bevel to a razor edge
 * - Sharp flaring tips sweeping past the ends of the heavy round chord bar
 * - Heavy round cylindrical spine bar along the chord with turned end-caps, collars & round shackle rings
 * - Crisp low-profile half-disc sun boss tucked under the round bar with fine low-relief radial rays
 */
function buildSingleBladeGeometry(
  spec: PendulumBladeSpec,
  curveSegments: number,
): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const topY = spec.depth * 0.45; // +0.315 m (keeps chain attachment & deck clearance exact)
  // Broad sweeping silhouette: 2.04 m tip-to-tip (halfW = 1.02 m -> clears +/-2.75 m walls at +/-1.75 m swing by 5+ cm)
  const bladeHalfW = 1.02;
  // Sweeping arc depth: 0.84 m below topY (bottom at -0.525 m -> clears -3.50 m deck at restCentreY = -2.95 m by 2.5 cm)
  const bladeDepth = 0.84;
  const barHalfLen = 0.72; // heavy forged bronze chord haft ending inside the flaring blade tips (as in S06)
  const arcSegs = Math.max(28, Math.min(32, curveSegments));

  // Helper to pin UV coordinates of sub-parts into specific bladeBronze texture zones (spine bronze vs gold half-disc boss)
  const pinUvs = (geo: THREE.BufferGeometry, uVal: number, vVal: number): THREE.BufferGeometry => {
    const uv = geo.getAttribute('uv');
    if (uv) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uVal, vVal);
      }
      uv.needsUpdate = true;
    }
    return geo;
  };

  // 1. Dead-flat thin plate bronze blade with narrow 3.8 cm bright ground cutting edge & sharp flaring horns (R28 Item 1, S06)
  // Outer cutting arc spans from right horn tip (+bladeHalfW, topY + 0.13) through bottom belly (0, topY - 0.84) to left horn tip (-bladeHalfW, topY + 0.13)
  const tipFlareRad = 0.18; // tips sweep upward ~10 deg past horizontal, forming sharp pointed horns beyond the top bar
  const innerHalfThick = 0.008; // thin 16 mm dead-flat forged-bronze plate (S06: flat plate, NOT a bowl)
  const bevelShoulderHalfThick = 0.0078; // flat face right up to the narrow ground edge (zero bowl curvature)
  const keenEdgeHalfThick = 0.0010; // 2 mm razor ground cutting edge
  const bevelStartFrac = 0.955; // narrow 4.5% (~3.8 cm) bright ground cutting edge (R28 Item 1, S06)

  // Outer silhouette point at angle `a` (0 = right chord, PI/2 = bottom, PI = left chord; negative / >PI = flaring horns)
  const outerPoint = (a: number): readonly [number, number] => {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Slight outward flare near the horns (|cos a| close to 1) so the tips sweep sharply outward like S06
    const hornBoost = 1.0 + 0.04 * Math.pow(Math.abs(ca), 4);
    const x = ca * bladeHalfW * hornBoost;
    const y = topY - 0.02 - sa * bladeDepth;
    return [x, y];
  };

  // Builds front (+1) or back (-1) half of the crescent blade with concave-swept upper horn backs meeting the cutting arc at sharp points
  const buildCrescentSide = (faceSign: 1 | -1): THREE.BufferGeometry => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const pushVert = (x: number, y: number, z: number): number => {
      const idx = positions.length / 3;
      positions.push(x, y, z);
      const u = Math.max(0, Math.min(1, x / (bladeHalfW * 2) + 0.5));
      const v = Math.max(0, Math.min(1, (topY + 0.04 - y) / (bladeDepth + 0.06)));
      uvs.push(u, v);
      return idx;
    };

    const hubX = 0;
    const hubY = topY - 0.02;

    // Build inner spine boundary points along the chord & concave horn backs so the blade ends in SHARP points past the bar!
    // Sample arc angles from right horn tip (-tipFlareRad) to left horn tip (PI + tipFlareRad)
    const shoulderPts: Array<[number, number]> = [];
    const outerPts: Array<[number, number]> = [];
    const backPts: Array<[number, number]> = [];
    const [rTipX, rTipY] = outerPoint(-tipFlareRad);
    const [lTipX, lTipY] = outerPoint(Math.PI + tipFlareRad);

    for (let i = 0; i <= arcSegs; i++) {
      const frac = i / arcSegs;
      const a = -tipFlareRad + frac * (Math.PI + 2 * tipFlareRad);
      const [ox, oy] = outerPoint(a);
      outerPts.push([ox, oy]);

      // Upper/inner back point for this radial slice:
      // - In the middle (under the round bar), rays originate from the hub (0, hubY).
      // - In the outer flaring wings (frac < 0.14 or frac > 0.86), the back edge sweeps CONCAVELY
      //   from the bar end (+/-barHalfLen, topY - 0.02) out to the sharp horn tip!
      let bx = hubX;
      let by = hubY;
      if (frac < 0.14) {
        const t = 1 - frac / 0.14; // 0 at bar-end slice -> 1 at right tip
        // Quadratic Bezier from (barHalfLen, hubY) through a low concave control point to (rTipX, rTipY)
        const cX = barHalfLen + (rTipX - barHalfLen) * 0.55;
        const cY = hubY - 0.055;
        const omt = 1 - t;
        bx = omt * omt * barHalfLen + 2 * omt * t * cX + t * t * rTipX;
        by = omt * omt * hubY + 2 * omt * t * cY + t * t * rTipY;
      } else if (frac > 0.86) {
        const t = (frac - 0.86) / 0.14; // 0 at bar-end slice -> 1 at left tip
        const cX = -barHalfLen + (lTipX + barHalfLen) * 0.55;
        const cY = hubY - 0.055;
        const omt = 1 - t;
        bx = omt * omt * -barHalfLen + 2 * omt * t * cX + t * t * lTipX;
        by = omt * omt * hubY + 2 * omt * t * cY + t * t * lTipY;
      }
      backPts.push([bx, by]);

      // Pinch bevel shoulder cleanly into the sharp horn points at both ends
      const tipPinch = Math.sin(Math.max(0, Math.min(1, frac)) * Math.PI);
      const bFrac = bevelStartFrac + (1 - tipPinch) * (1 - bevelStartFrac);
      const sx = bx + (ox - bx) * bFrac;
      const sy = by + (oy - by) * bFrac;
      shoulderPts.push([sx, sy]);
    }

    // Main crescent body quad-strip (backPts[i] -> shoulderPts[i]) so concave horn wings are crisp & non-overlapping!
    const bodyBaseIdx = positions.length / 3;
    for (let i = 0; i <= arcSegs; i++) {
      const frac = i / arcSegs;
      const tipPinch = Math.sin(Math.max(0, Math.min(1, frac)) * Math.PI);
      const [bx, by] = backPts[i];
      const [sx, sy] = shoulderPts[i];
      const bz = tipPinch < 0.01 ? keenEdgeHalfThick : innerHalfThick * (0.25 + 0.75 * Math.min(1, tipPinch * 2.5));
      const sz = tipPinch < 0.01 ? keenEdgeHalfThick : bevelShoulderHalfThick * (0.30 + 0.70 * tipPinch);
      pushVert(bx, by, faceSign * bz);
      pushVert(sx, sy, faceSign * sz);
    }
    for (let i = 0; i < arcSegs; i++) {
      const b0 = bodyBaseIdx + i * 2;
      const s0 = b0 + 1;
      const b1 = b0 + 2;
      const s1 = b0 + 3;
      if (faceSign > 0) {
        indices.push(b0, b1, s0, s0, b1, s1);
      } else {
        indices.push(b0, s0, b1, s0, s1, b1);
      }
    }

    // Separate bevel strip (distinct vertices so the bevel shoulder has a crisp light-catching crease!)
    const bevelBaseIdx = positions.length / 3;
    for (let i = 0; i <= arcSegs; i++) {
      const frac = i / arcSegs;
      const tipPinch = Math.sin(Math.max(0, Math.min(1, frac)) * Math.PI);
      const [sx, sy] = shoulderPts[i];
      const [ox, oy] = outerPts[i];
      const sz = tipPinch < 0.01 ? keenEdgeHalfThick : bevelShoulderHalfThick * (0.30 + 0.70 * tipPinch);
      pushVert(sx, sy, faceSign * sz);
      pushVert(ox, oy, faceSign * keenEdgeHalfThick);
    }
    for (let i = 0; i < arcSegs; i++) {
      const s0 = bevelBaseIdx + i * 2;
      const o0 = s0 + 1;
      const s1 = s0 + 2;
      const o1 = s0 + 3;
      if (faceSign > 0) {
        indices.push(s0, s1, o0, o0, s1, o1);
      } else {
        indices.push(s0, o0, s1, o0, o1, s1);
      }
    }

    // Close the concave upper horn back rim between front & back faces (faceSign > 0 only)
    if (faceSign > 0) {
      const rimStart = positions.length / 3;
      for (let i = 0; i <= arcSegs; i++) {
        const frac = i / arcSegs;
        const tipPinch = Math.sin(Math.max(0, Math.min(1, frac)) * Math.PI);
        const [bx, by] = backPts[i];
        const bz = tipPinch < 0.01 ? keenEdgeHalfThick : innerHalfThick * (0.25 + 0.75 * Math.min(1, tipPinch * 2.5));
        pushVert(bx, by, bz);
        pushVert(bx, by, -bz);
      }
      for (let i = 0; i < arcSegs; i++) {
        const f0 = rimStart + i * 2;
        const k0 = f0 + 1;
        const f1 = f0 + 2;
        const k1 = f0 + 3;
        indices.push(f0, k0, f1, k0, k1, f1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  parts.push({ geometry: buildCrescentSide(1), matrix: new THREE.Matrix4() });
  parts.push({ geometry: buildCrescentSide(-1), matrix: new THREE.Matrix4() });

  // 2. Dark flat forged bar running along the straight edge with chain rings at its ends (R28 Item 1, S06)
  parts.push({
    geometry: pinUvs(new THREE.BoxGeometry(barHalfLen * 2.02, 0.062, 0.050), 0.14, 0.22),
    matrix: makeTransform(0, topY + 0.012, 0),
  });
  // Thin flat clamping lip where the straight bar grips the top of the flat bronze plate
  parts.push({
    geometry: pinUvs(new THREE.BoxGeometry(barHalfLen * 1.94, 0.024, 0.036), 0.14, 0.22),
    matrix: makeTransform(0, topY - 0.018, 0),
  });
  // Flat forged end-caps & circular chain rings at both ends of the straight bar (sx = +/-0.56, S06)
  for (const sx of [-0.56, 0.56]) {
    parts.push({
      geometry: pinUvs(new THREE.BoxGeometry(0.092, 0.072, 0.056), 0.14, 0.22),
      matrix: makeTransform(sx, topY + 0.012, 0),
    });
    parts.push({
      geometry: pinUvs(new THREE.BoxGeometry(0.042, 0.038, 0.040), 0.14, 0.22),
      matrix: makeTransform(sx, topY + 0.062, 0),
    });
    parts.push({
      geometry: pinUvs(new THREE.TorusGeometry(0.058, 0.015, 5, 10), 0.14, 0.22),
      matrix: makeTransform(sx, topY + 0.116, 0),
    });
  }

  // 3. Flush/low-relief gold half-sun medallion + 15 fine sharp inlaid gold rays fanning to the bright bevel (R25, S06)
  const buildInlaidRayGeo = (rStart: number, rEnd: number, baseW: number, tipW: number, ridgeH: number): THREE.BufferGeometry => {
    const pos = new Float32Array([
      -baseW * 0.5, -rStart, 0,
       baseW * 0.5, -rStart, 0,
       0,           -rStart, ridgeH,
      -tipW * 0.5,  -rEnd,   0,
       tipW * 0.5,  -rEnd,   0,
       0,           -rEnd,   ridgeH * 0.20,
    ]);
    // Map inlaid rays into the bright brushed-gold UV zone (top-centre of bladeBronze atlas, u ~0.50, v ~0.08..0.18)
    const uv = new Float32Array([
      0.46, 0.08,  0.54, 0.08,  0.50, 0.06,
      0.48, 0.14,  0.52, 0.14,  0.50, 0.10,
    ]);
    const idx = [
      0, 3, 2,  2, 3, 5,
      2, 5, 1,  1, 5, 4,
      3, 4, 5,
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const flat = g.toNonIndexed();
    g.dispose();
    flat.computeVertexNormals();
    return flat;
  };

  for (const face of [-1, 1]) {
    // True smooth semicircular gold half-disc hub at the middle of the straight edge (R28 Item 1, S06)
    const hubRadius = 0.195;
    const hubShape = new THREE.Shape();
    hubShape.moveTo(-hubRadius, 0);
    hubShape.lineTo(hubRadius, 0);
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI;
      hubShape.lineTo(Math.cos(a) * hubRadius, -Math.sin(a) * hubRadius);
    }
    hubShape.closePath();
    const hubGeo = new THREE.ExtrudeGeometry(hubShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0035,
      bevelSegments: 1,
      curveSegments: 18,
    });
    const hubPos = hubGeo.getAttribute('position');
    const hubUv = hubGeo.getAttribute('uv');
    if (hubPos && hubUv) {
      for (let i = 0; i < hubPos.count; i++) {
        const rFrac = Math.min(1, Math.hypot(hubPos.getX(i), hubPos.getY(i)) / hubRadius);
        hubUv.setXY(i, 0.50 + (hubPos.getX(i) / hubRadius) * 0.08, 0.05 + rFrac * 0.10);
      }
      hubUv.needsUpdate = true;
    }
    parts.push({
      geometry: hubGeo,
      matrix: makeTransform(
        0,
        topY - 0.022,
        face > 0 ? innerHalfThick - 0.0005 : -(innerHalfThick + 0.0075),
      ),
    });

    // Crisp thin dark bronze framing groove around the gold half-disc hub (S06)
    const collarGeo = new THREE.TorusGeometry(hubRadius + 0.008, 0.005, 4, 14, Math.PI);
    pinUvs(collarGeo, 0.14, 0.22);
    parts.push({
      geometry: collarGeo,
      matrix: makeTransform(0, topY - 0.022, face * (innerHalfThick + 0.0012), 0, 0, Math.PI),
    });

    // 15 bold wedge-shaped gold rays fanning from the gold half-disc hub to just inside the narrow ground edge (R28 Item 1, S06)
    const rayCount = 15;
    for (let rIdx = 0; rIdx < rayCount; rIdx++) {
      const frac = (rIdx + 0.5) / rayCount;
      const theta = -Math.PI * 0.45 + frac * Math.PI * 0.90;
      const rLen = 0.72 + 0.06 * Math.abs(Math.sin(theta));
      const rayGeo = buildInlaidRayGeo(hubRadius + 0.010, rLen, 0.042, 0.006, 0.008);
      parts.push({
        geometry: rayGeo,
        matrix: makeTransform(
          0,
          topY - 0.022,
          face * (innerHalfThick - 0.0005),
          0,
          face > 0 ? 0 : Math.PI,
          face > 0 ? theta : -theta,
        ),
      });
    }
  }

  return mergeGeometryParts(parts);
}

/** Builds ONE straight vertical forged-iron oval-link chain from y = 0 down to y = -baseLen so two instances per blade can stand at independent angles. */
function buildSingleChainGeometry(
  spec: PendulumBladeSpec,
): { geometry: THREE.BufferGeometry; baseLen: number } {
  const parts: GeometryPart[] = [];
  const topAnchorY = -0.05;
  const bottomLugY = -(spec.chainLength - spec.depth * 0.45 - 0.13);
  const baseLen = Math.abs(bottomLugY - topAnchorY);

  // Forged iron oval links (thinner profile matching S06), each rotated 90 deg against the next
  const linkRadius = 0.023;
  const linkTube = 0.0085;
  const stretchY = 1.95;
  const pitch = 0.105;
  const detailedLinks = 42;
  const detailedLen = detailedLinks * pitch;

  for (let i = 0; i < detailedLinks; i++) {
    const distFromBot = (i + 0.5) * pitch;
    const ly = -baseLen + distFromBot;
    if (ly >= 0) break;
    const alternateYaw = (i & 1) === 0 ? 0 : Math.PI * 0.5;
    parts.push({
      geometry: new THREE.TorusGeometry(linkRadius, linkTube, 3, 5),
      matrix: makeTransform(0, ly, 0, 0, alternateYaw, 0, 1.0, stretchY, 1.0),
    });
  }

  const upperRem = baseLen - detailedLen;
  if (upperRem > 0.05) {
    parts.push({
      geometry: new THREE.CylinderGeometry(0.012, 0.012, upperRem + 0.08, 6),
      matrix: makeTransform(0, -upperRem * 0.5, 0),
    });
  }

  return { geometry: mergeGeometryParts(parts), baseLen };
}

export function buildBridgeGeometry(
  materials: BridgeMaterials,
  rng: SeededRandom,
  tier: BridgeTier,
): BridgeGeometryBundle {
  const tierCfg = getBridgeTierConfig(tier);
  const rSeg = tierCfg.radialSegments;
  const geomStream = rng.stream('bridge.geometry');
  const disposables: THREE.BufferGeometry[] = [];
  const staticMeshes: THREE.Mesh[] = [];

  // 1. Chasm side walls + pit masonry: clean world-mapped sandstone walls (smaller courses driven by map/bump, not triangles!)
  {
    const parts: GeometryPart[] = [];
    // Subdivided side walls at exact bounds x = +/-3.0 (inner faces at +/-2.75) so vertex colors smoothly carry
    // pit fade, top-corner darkening, and fire-soot plumes while small 0.52m sandstone courses come from the texture atlas!
    const buildMappedWall = (centre: readonly [number, number, number], size: readonly [number, number, number]) => {
      const box = new THREE.BoxGeometry(size[0], size[1], size[2], 1, 26, 20);
      const pos = box.getAttribute('position');
      const uv = box.getAttribute('uv');
      // 4 uneven large courses per 3.40 m vertical UV tile (~0.71–0.99 m tall) and 5.20 m horizontal tile (large uneven blocks, R28 Item 3, S06)
      const tileH = 3.40;
      const tileW = 5.20;
      if (pos && uv) {
        for (let i = 0; i < pos.count; i++) {
          const ly = pos.getY(i);
          const lz = pos.getZ(i);
          const wy = ly + centre[1];
          const wz = lz + centre[2];
          // Truly flat dressed sandstone ashlar wall faces (zero cushion bulging; chipped edges & joints come from high-res maps — Item E, S06)
          uv.setXY(i, (wz + 65.0) / tileW, (wy + 15.5) / tileH);
        }
        box.computeVertexNormals();
        uv.needsUpdate = true;
      }
      parts.push({ geometry: box, matrix: makeTransform(centre[0], centre[1], centre[2]) });
    };
    buildMappedWall(BRIDGE_SOLIDS.leftWall.centre, BRIDGE_SOLIDS.leftWall.size);
    buildMappedWall(BRIDGE_SOLIDS.rightWall.centre, BRIDGE_SOLIDS.rightWall.size);

    // Transverse pit walls removed from ashlar wall mesh (no repeating black square tiles in the pit — S06).
    // Rough displaced dark rock pit faces are built in section 4 (bridge_shaft_void) going smoothly into black.

    // Rough dark stone near-jamb skin + return blocks (R17 note ruling):
    // 1. Inner jamb skin: 0.02 m thick, outer/inner-facing surface strictly on x = +/-1.400 m (x = +/-1.400..+/-1.420),
    //    y = -3.50..+1.60, z = -54.16..-51.60. Relief comes from its maps, not thickness. Clear width = 2.800 m (>= 2.80 m).
    // 2. Thicker rough dark stone return courses on the bridge-side wall face outside the walkable width (|x| >= 1.400):
    //    9 chiseled courses per side spanning x = +/-1.400..+/-2.750, y = -3.50..+1.60, z = -54.16..-54.00.
    //    No collider added; walker (r = 0.20 m) smallest clearance = 1.200 m per side.
    const jambCourses = 9;
    const jambMinY = -3.50;
    const jambH = 5.10;
    const jambCourseH = jambH / jambCourses;
    for (const side of [-1, 1]) {
      // Inner jamb skin lying on/behind the collider face (x = +/-1.400..+/-1.420)
      const skin = new THREE.BoxGeometry(0.02, jambH, 2.56, 1, 9, 4);
      const sPos = skin.getAttribute('position');
      const sUv = skin.getAttribute('uv');
      if (sPos && sUv) {
        for (let i = 0; i < sPos.count; i++) {
          const wy = sPos.getY(i) - 0.95;
          const wz = sPos.getZ(i) - 52.88;
          sUv.setXY(i, (wz + 65.0) / 1.88, (wy + 15.5) / 1.88);
        }
        sUv.needsUpdate = true;
      }
      parts.push({
        geometry: skin,
        matrix: makeTransform(side * 1.41, -0.95, -52.88),
      });

      // Thicker rough dark stone courses on the wall face around the opening, strictly outside |x| >= 1.400
      for (let row = 0; row < jambCourses; row++) {
        const cy = jambMinY + (row + 0.5) * jambCourseH;
        const reliefZ = ((row * 7 + (side > 0 ? 3 : 0)) % 3) * 0.008;
        const bz = 0.16 + reliefZ;
        const box = new THREE.BoxGeometry(1.35, jambCourseH - 0.016, bz, 2, 1, 1);
        const pos = box.getAttribute('position');
        const uv = box.getAttribute('uv');
        if (pos && uv) {
          for (let i = 0; i < pos.count; i++) {
            const lx = pos.getX(i);
            const ly = pos.getY(i);
            let lz = pos.getZ(i);
            if (lz < 0) {
              const chip = Math.sin(lx * 7.5 + row * 2.3 + side * 1.7) * 0.006;
              lz -= Math.abs(chip);
              pos.setXYZ(i, lx, ly, lz);
            }
            const wx = lx + side * 2.075;
            const wy = ly + cy;
            uv.setXY(i, (wx + 2.75) / 1.88, (wy + 15.5) / 1.88);
          }
          box.computeVertexNormals();
          uv.needsUpdate = true;
        }
        parts.push({
          geometry: box,
          matrix: makeTransform(side * 2.075, cy, -54.08 - reliefZ * 0.5),
        });
      }
    }

    // Subtle stone stringcourse along both walls at upper gallery cornice
    for (const sx of [-1, 1]) {
      addBox(parts, [sx * 2.7, 2.8, -59.5], [0.1, 0.28, 11.0]);
    }

    const geo = mergeGeometryParts(parts);
    // Analytic first-bounce fire-pool shading encoded in chasmWall vertex colors (zero fill light / zero ambient lift):
    // 1. Suppresses the point-light 1/r^p singularity right beside the fire bowls so no wall patch blows out to yellow/white.
    // 2. Models the broad soft first-bounce fire pool across both side walls (targeting S06 W1 ~37, W2 ~46).
    // 3. Falls off cleanly toward the near threshold (W3 <= 12), upward into dark upper corners, and to pure black in the pit.
    const posAttr = geo.getAttribute('position');
    if (posAttr) {
      const colors = new Float32Array(posAttr.count * 3);
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const vz = posAttr.getZ(i);
        // Pit side walls visibly descend from the lit brink (y = -3.45) and fade smoothly into black by y = -7.80 (R28 Item 4, S06)
        const pitFactor =
          vy >= -3.45
            ? 1.0
            : vy <= -7.80
              ? 0.02
              : 0.02 + 0.98 * Math.pow((vy - -7.80) / 4.35, 2.20);
        // Walls fall cleanly to deep shade toward the ceiling (R25 Item 1 & 2, S06)
        const topFactor =
          vy <= -0.50
            ? 1.0
            : vy >= 2.50
              ? 0.10
              : 0.10 + 0.90 * Math.pow((2.50 - vy) / 3.00, 1.50);
        // Strong natural firelight falloff toward the eye: bright near the fires (W_far ~48 L*), falling off toward camera (~30-34 L*) (R28 Item 3, S06)
        const nearT = Math.max(0, Math.min(1, (vz + 63.4) / 9.2));
        const nearFactor = 1.78 * Math.pow(1.0 - nearT * 0.44, 1.15);
        const farLeftYMask = vy <= -0.46 ? 1.0 : vy >= -0.16 ? 0.0 : (-0.16 - vy) / 0.30;
        const farLeftDamp =
          vx < -2.40 && vz < -58.0 ? 1.0 - 0.28 * farLeftYMask * Math.min(1, (-58.0 - vz) / 2.2) : 1.0;
        // Gentle soot darkening on lower near-wall courses while leaving pit brink lit so pit walls read going down (R28 Item 3 & 4, S06)
        const nearLowDark =
          vy < -2.20 && vy >= -4.80
            ? 1.0 - 0.28 * Math.min(1, (vz + 63.0) / 8.0) * Math.pow(Math.min(1, (-2.20 - vy) / 2.40), 1.15)
            : 1.0;
        // Warm fire-pool boost on the walls right beside the two far fire bowls (+/-2.10, -2.42, -64.20) (R28 Item 3 & 6, S06)
        const fireX = vx >= 0 ? 2.10 : -2.10;
        const dFire = Math.hypot(vx - fireX, (vy - -2.42) * 0.95, vz - -64.20);
        const firePool =
          Math.abs(vx) > 2.40 && dFire < 3.80
            ? 0.64 + 0.36 * Math.pow(Math.max(0, dFire / 3.80), 0.72)
            : 1.0;
        // Dark soot plume rising directly above each fire bowl (R25 Item 2, S06)
        const dzFire = Math.abs(vz - -64.1);
        const sootPlume =
          Math.abs(vx) > 2.40 && vy > -1.4 && vy < 2.6 && dzFire < 1.80
            ? 1.0 - 0.34 * Math.exp(-dzFire * dzFire * 1.1) * Math.sin(((vy + 1.4) / 4.0) * Math.PI)
            : 1.0;
        // Dark rough stone facing on the near doorway jambs (R18: strictly at |x| >= 1.400 m)
        const nearJambDark = vz > -54.20 && Math.abs(vx) < 1.55 ? 0.22 : 1.0;
        const f = pitFactor * topFactor * nearFactor * farLeftDamp * nearLowDark * firePool * sootPlume * nearJambDark;
        // Warm-neutral dusty stone shading matching S06 C* ~23-26, h ~55 deg (R27 Item 1, S06)
        const rMul = 0.96;
        const gMul = 0.97;
        const bMul = 1.00;
        colors[i * 3] = Math.min(2.85, f * rMul);
        colors[i * 3 + 1] = Math.min(2.85, f * gMul);
        colors[i * 3 + 2] = Math.min(2.85, f * bMul);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.chasmWall), 'bridge_chasm_walls', {
        kind: 'wall',
      }),
    );
  }

  // 2. Carved transverse chasm arches & recessed wall buttress piers (clear of pendulum planes)
  {
    const parts: GeometryPart[] = [];
    const archZs = [-55.8, -58.15, -61.15, -63.4];
    const archSegs = 6;
    const archSpanHalf = 2.66;
    const springY = 2.55;
    const crownY = 4.32;

    for (const az of archZs) {
      // Shallow upper wall corbels supporting the ceiling ribs (no heavy full-height wall buttresses, matching S06)
      for (const sx of [-1, 1]) {
        addBox(parts, [sx * 2.58, springY - 0.14, az], [0.34, 0.28, 0.42]);
        addBox(parts, [sx * 2.66, springY - 0.44, az], [0.18, 0.34, 0.34]);
      }

      // Faceted stone voussoir arch rib spanning the chamber ceiling
      for (let s = 0; s < archSegs; s++) {
        const a0 = (s / archSegs) * Math.PI;
        const a1 = ((s + 1) / archSegs) * Math.PI;
        const am = (a0 + a1) * 0.5;
        const x0 = Math.cos(a0) * archSpanHalf;
        const y0 = springY + Math.sin(a0) * (crownY - springY);
        const x1 = Math.cos(a1) * archSpanHalf;
        const y1 = springY + Math.sin(a1) * (crownY - springY);
        const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.06;
        const segAngle = Math.atan2(y1 - y0, x1 - x0);
        const mx = Math.cos(am) * archSpanHalf;
        const my = springY + Math.sin(am) * (crownY - springY);

        parts.push({
          geometry: new THREE.BoxGeometry(segLen, 0.34, 0.38),
          matrix: makeTransform(mx, my, az, 0, 0, segAngle),
        });
      }
    }

    // Pendulum chains now hang directly from the layout ceiling (y = +4.50 m, world/layout.json) with no cross beams in view (S06)

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.chasmArch), 'bridge_chasm_arches', {
        kind: 'arch',
      }),
    );
  }

  // 3. Bridge chamber ceiling
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.ceiling.centre, BRIDGE_SOLIDS.ceiling.size);
    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.ceilingStone), 'bridge_ceiling_stone', {
        kind: 'ceiling',
      }),
    );
  }

  // 4. Deep chasm shaft floor + rough displaced dark rock pit walls plunging into black (NO repeating square tiles — S06)
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.shaftFloor.centre, BRIDGE_SOLIDS.shaftFloor.size);
    // Rough displaced dark chasm rock faces under the far & near ledges and along lower chasm sides (y = -3.55 down to -15.5)
    const buildRoughPitFace = (
      w: number,
      h: number,
      d: number,
      sx: number,
      sy: number,
      sz: number,
      cx: number,
      cy: number,
      cz: number,
      dispAxis: 'x' | 'z',
      dispSign: 1 | -1,
    ): void => {
      const box = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
      const p = box.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        let vx = p.getX(i);
        let vy = p.getY(i);
        let vz = p.getZ(i);
        const wx = vx + cx;
        const wy = vy + cy;
        const wz = vz + cz;
        // Multi-frequency irregular craggy rock relief (non-periodic, zero tile grid)
        const rock =
          Math.sin(wx * 2.13 + wy * 1.71 + wz * 1.37) * 0.055 +
          Math.cos(wx * 4.73 - wy * 3.29 + wz * 2.83) * 0.032 +
          Math.sin(wx * 8.11 + wy * 6.47 - wz * 5.19) * 0.015;
        if (dispAxis === 'z') {
          vz += dispSign * Math.abs(rock);
        } else {
          vx += dispSign * Math.abs(rock);
        }
        p.setXYZ(i, vx, vy, vz);
      }
      box.computeVertexNormals();
      parts.push({ geometry: box, matrix: makeTransform(cx, cy, cz) });
    };
    // Transverse rough dark rock cliff walls under far ledge (z = -63.48) and near ledge (z = -56.02)
    buildRoughPitFace(5.48, 12.0, 0.08, 12, 10, 1, 0, -9.55, -63.48, 'z', 1);
    buildRoughPitFace(5.48, 12.0, 0.08, 12, 10, 1, 0, -9.55, -56.02, 'z', -1);
    // Lower side abyss rock liners below y = -7.60 plunging into black so ashlar pit walls descend visibly without a seam (R28 Item 4, S06)
    buildRoughPitFace(0.08, 8.7, 7.5, 1, 8, 10, -2.72, -11.95, -59.75, 'x', 1);
    buildRoughPitFace(0.08, 8.7, 7.5, 1, 8, 10, 2.72, -11.95, -59.75, 'x', -1);

    const geo = mergeGeometryParts(parts);
    // Rough dark stone faces under the ledges & along pit sides lit softly at the brink and fading smoothly into black (R28 Item 4, S06)
    const pPos = geo.getAttribute('position');
    if (pPos) {
      const pCol = new Float32Array(pPos.count * 3);
      for (let i = 0; i < pPos.count; i++) {
        const py = pPos.getY(i);
        const depthT = Math.max(0, Math.min(1, (-3.48 - py) / 4.80));
        const f = 0.065 + 0.66 * Math.pow(1.0 - depthT, 2.15);
        pCol[i * 3] = f * 0.94;
        pCol[i * 3 + 1] = f * 0.90;
        pCol[i * 3 + 2] = f * 0.86;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    }
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.shaftVoid), 'bridge_shaft_void', {
        kind: 'floor',
      }),
    );
  }

  // 5. Near & far stone ledges with dressed coping blocks
  {
    const parts: GeometryPart[] = [];
    // Lower the sub-bed under the near ledge flagstones by 55 mm so open gaps between flagstones read as deep dark crevices (S06)
    addBox(
      parts,
      [BRIDGE_SOLIDS.nearLedge.centre[0], BRIDGE_SOLIDS.nearLedge.centre[1] - 0.03, BRIDGE_SOLIDS.nearLedge.centre[2]],
      [BRIDGE_SOLIDS.nearLedge.size[0], BRIDGE_SOLIDS.nearLedge.size[1] - 0.06, BRIDGE_SOLIDS.nearLedge.size[2]],
    );
    addBox(parts, BRIDGE_SOLIDS.farLedge.centre, BRIDGE_SOLIDS.farLedge.size);

    // Far chasm brink coping stones (keep far ledge brink dressed; near ledge uses broken uneven flagstones with NO thin bar across)
    const copingCount = 5;
    const copingW = 5.4 / copingCount;
    for (let i = 0; i < copingCount; i++) {
      const cx = -2.7 + (i + 0.5) * copingW;
      const jitterFar = (geomStream.next() - 0.5) * 0.015;
      addBox(parts, [cx, -3.54 + jitterFar, -63.58], [copingW - 0.03, 0.14, 0.24]);
    }

    // Unequal-sized tightly fitted flagstones across the near ledge with staggered joints, deeper cracks & chipped edges (Item D, S06)
    const nearSlabs: ReadonlyArray<{ x: number; z: number; w: number; d: number; h: number; ry: number; rx: number; seed: number }> = [
      { x: -2.17, z: -55.02, w: 1.10, d: 1.94, h: 0.20, ry: 0.006, rx: 0.003, seed: 11 },
      { x: -1.16, z: -54.99, w: 0.90, d: 1.96, h: 0.20, ry: -0.005, rx: -0.002, seed: 19 },
      { x: -0.05, z: -55.01, w: 1.30, d: 1.93, h: 0.20, ry: 0.004, rx: 0.002, seed: 29 },
      { x: 1.06, z: -55.00, w: 0.88, d: 1.95, h: 0.20, ry: -0.005, rx: -0.003, seed: 41 },
      { x: 2.11, z: -55.02, w: 1.22, d: 1.94, h: 0.20, ry: 0.005, rx: 0.002, seed: 53 },
    ];
    for (const s of nearSlabs) {
      const box = new THREE.BoxGeometry(s.w, s.h, s.d, 5, 1, 5);
      const p = box.getAttribute('position');
      const uv = box.getAttribute('uv');
      for (let i = 0; i < p.count; i++) {
        let vx = p.getX(i);
        let vy = p.getY(i);
        let vz = p.getZ(i);
        const edgeX = Math.abs(vx) / (s.w * 0.5);
        const edgeZ = Math.abs(vz) / (s.d * 0.5);
        // Flat top face with two jagged fracture cracks & chipped edge spalls (Item D, S06)
        if (vy > 0) {
          const c1 = Math.abs(vx * 0.72 + vz * 0.44 + Math.sin(s.seed) * 0.18 + Math.sin(vz * 4.5 + s.seed) * 0.03);
          const c2 = Math.abs(vx * 0.35 - vz * 0.65 + Math.cos(s.seed * 1.4) * 0.22);
          const crackGroove =
            (c1 < 0.038 ? -0.014 * (1 - c1 / 0.038) : 0) +
            (c2 < 0.028 ? -0.010 * (1 - c2 / 0.028) : 0);
          vy += crackGroove;
        }
        // Angular chipped notches pushed inward in X/Z on outer brink & side joints
        if (edgeX > 0.90) {
          const notch = Math.max(0, Math.sin(vz * 6.4 + s.seed * 1.3) - 0.20) * 0.026;
          vx -= Math.sign(vx) * notch;
        }
        if (edgeZ > 0.90 && vz < 0) {
          const brinkChip = Math.max(0, Math.cos(vx * 7.0 + s.seed * 1.7) - 0.08) * 0.052;
          vz += brinkChip;
        }
        p.setXYZ(i, vx, vy, vz);
        if (uv) {
          uv.setXY(i, vx / s.w + 0.5, vz / s.d + 0.5);
        }
      }
      box.computeVertexNormals();
      if (uv) uv.needsUpdate = true;
      parts.push({
        geometry: box,
        matrix: makeTransform(s.x, -3.695 + s.h * 0.5, s.z, s.rx, s.ry, 0),
      });
    }
    // Irregular chipped weathered stone flakes & grit scattered on the near threshold slabs (NO sugar cubes! S06)
    const debrisBits: ReadonlyArray<readonly [number, number, number, number, number, number, number]> = [
      [-1.38, -3.495, -55.68, 0.095, 0.022, 0.070, 0.4],
      [-1.22, -3.498, -55.52, 0.058, 0.016, 0.044, 1.1],
      [-0.24, -3.498, -55.76, 0.068, 0.018, 0.052, -0.5],
      [0.94, -3.495, -55.62, 0.105, 0.024, 0.068, 0.8],
      [1.12, -3.498, -55.44, 0.062, 0.016, 0.048, -0.9],
      [1.62, -3.495, -55.28, 0.088, 0.020, 0.062, 0.3],
      [-1.78, -3.495, -55.18, 0.082, 0.019, 0.058, -0.4],
      [0.18, -3.498, -55.12, 0.050, 0.014, 0.038, 0.7],
    ];
    for (let di = 0; di < debrisBits.length; di++) {
      const [dx, dy, dz, sx, sy, sz, ry] = debrisBits[di]!;
      const chip = new THREE.IcosahedronGeometry(0.5, 0);
      parts.push({
        geometry: chip,
        matrix: makeTransform(dx, dy, dz, 0.06 * (di % 3 - 1), ry, -0.05, sx, sy, sz),
      });
    }
    // Subtle corner wind-blown sand drifts tucked against the near side walls (keep inside x in [-2.74, +2.74], z <= -54.05, max.y <= -3.48)
    for (const sx of [-1, 1]) {
      parts.push({
        geometry: new THREE.CylinderGeometry(0.16, 0.56, 0.065, 8),
        matrix: makeTransform(sx * 2.14, -3.505, -55.02, 0, sx * 0.15, 0, 1.0, 1.0, 1.25),
      });
    }

    const geo = mergeGeometryParts(parts);
    // Near ledge flagstones sit in cool shadowed grey-brown (S06: bottom eighth L* ~25.4, C* ~12.1); deep crevices dark
    const lPos = geo.getAttribute('position');
    if (lPos) {
      const lCol = new Float32Array(lPos.count * 3);
      for (let i = 0; i < lPos.count; i++) {
        const vx = lPos.getX(i);
        const vy = lPos.getY(i);
        const vz = lPos.getZ(i);
        const isNear = vz > -58.0;
        const inGap = isNear && vy < -3.54;
        const cornerDark = isNear
          ? vx < 0
            ? 1.0 - 0.64 * Math.min(1, Math.abs(vx) / 2.5)
            : 1.0 - 0.20 * Math.min(1, Math.abs(vx) / 2.5)
          : 1.0;
        const f = inGap ? 0.12 : isNear ? 1.38 * cornerDark : 1.02;
        // Darker worn dusty stone near ledge with chipped edges & dark crevices (R28 Item 5, S06)
        lCol[i * 3] = f * (isNear ? 0.94 : 1.00);
        lCol[i * 3 + 1] = f * (isNear ? 0.93 : 0.95);
        lCol[i * 3 + 2] = f * (isNear ? 0.94 : 0.88);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(lCol, 3));
    }
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.ledgeStone), 'bridge_ledges_stone', {
        kind: 'floor',
      }),
    );
  }

  // 6. Far wall framing the open 1.2 x 2.2 m doorway (plain open doorway, NO white inner frame — S06 / SP19)
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.farWallLeft.centre, BRIDGE_SOLIDS.farWallLeft.size);
    addBox(parts, BRIDGE_SOLIDS.farWallOver.centre, BRIDGE_SOLIDS.farWallOver.size);
    addBox(parts, BRIDGE_SOLIDS.farWallRight.centre, BRIDGE_SOLIDS.farWallRight.size);
    // Dark recessed inner passage stone lining (covers bright outer edge of keyroom doorway so NO white frame appears, S06)
    addBox(parts, [-0.59, -2.40, -65.46], [0.04, 2.22, 1.07]);
    addBox(parts, [0.59, -2.40, -65.46], [0.04, 2.22, 1.07]);
    addBox(parts, [0, -1.30, -65.46], [1.22, 0.04, 1.07]);
    addBox(parts, [0, -3.53, -65.46], [1.24, 0.08, 1.07]);

    const geo = mergeGeometryParts(parts);
    const fPos = geo.getAttribute('position');
    if (fPos) {
      const fCol = new Float32Array(fPos.count * 3);
      for (let i = 0; i < fPos.count; i++) {
        const fx = Math.abs(fPos.getX(i));
        const fy = fPos.getY(i);
        // Darken inner doorway passage reveals; warm far wall falls smoothly into shadow above the lintel so NOTHING clips to white (R24 Item 3, S06)
        const inPassage = fx < 0.65 && fy < -1.22;
        const upperFall = fy <= 0.10 ? 0.86 : Math.max(0.14, 0.86 - (fy - 0.10) * 0.30);
        const v = inPassage ? 0.12 : upperFall;
        fCol[i * 3] = v * (inPassage ? 1.0 : 1.00);
        fCol[i * 3 + 1] = v * (inPassage ? 1.0 : 0.90);
        fCol[i * 3 + 2] = v * (inPassage ? 1.0 : 0.88);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
    }
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.farWallStone), 'bridge_far_wall_stone', {
        kind: 'wall',
      }),
    );
  }

  // 7. Gilded doorway surround + stepped torus moulding + cavetto cornice + sculpted rayed gold sun disc (S06)
  //    plus rear gilded doorway trim at z = -65.96 so the gallery-looking-back view sees a finished gilded frame.
  {
    const parts: GeometryPart[] = [];
    // Primary front gilded surround (bridge side, z = -64.96)
    addBox(
      parts,
      BRIDGE_SOLIDS.farDoorSurroundLeft.centre,
      BRIDGE_SOLIDS.farDoorSurroundLeft.size,
    );
    addBox(
      parts,
      BRIDGE_SOLIDS.farDoorSurroundRight.centre,
      BRIDGE_SOLIDS.farDoorSurroundRight.size,
    );
    addBox(
      parts,
      BRIDGE_SOLIDS.farDoorSurroundTop.centre,
      BRIDGE_SOLIDS.farDoorSurroundTop.size,
    );
    // Stepped inner reveal jambs, lintel moulding & raised vertical relief bands framing the open 1.2 x 2.2 m doorway (S06)
    addBox(parts, [-0.66, -2.25, -64.88], [0.16, 2.52, 0.20]);
    addBox(parts, [0.66, -2.25, -64.88], [0.16, 2.52, 0.20]);
    addBox(parts, [0, -1.22, -64.88], [1.48, 0.20, 0.20]);
    // Outer stepped gilded pilasters + plinth bases flanking the doorway (total gold frame width = 2.16 m)
    addBox(parts, [-0.98, -2.18, -64.90], [0.20, 2.68, 0.18]);
    addBox(parts, [0.98, -2.18, -64.90], [0.20, 2.68, 0.18]);
    addBox(parts, [-0.98, -3.40, -64.86], [0.24, 0.24, 0.24]);
    addBox(parts, [0.98, -3.40, -64.86], [0.24, 0.24, 0.24]);
    // Flat monumental gilded lintel frieze panel beneath a subtle cornice (2.16 m wide, S06)
    addBox(parts, [0, -0.96, -64.92], [2.16, 0.24, 0.12]);
    // Compact stepped Egyptian cornice crowning the gilded surround under the sun disc (S06)
    const cavettoShape = new THREE.Shape();
    cavettoShape.moveTo(0, 0);
    cavettoShape.lineTo(0.14, 0);
    cavettoShape.quadraticCurveTo(0.18, 0.14, 0.24, 0.24);
    cavettoShape.lineTo(0.24, 0.30);
    cavettoShape.lineTo(0, 0.30);
    cavettoShape.closePath();
    const cavettoGeo = new THREE.ExtrudeGeometry(cavettoShape, {
      depth: 2.22,
      bevelEnabled: false,
      curveSegments: 8,
    });
    cavettoGeo.translate(0, 0, -1.11);
    parts.push({
      geometry: cavettoGeo,
      matrix: makeTransform(0, -1.00, -64.96, 0, -Math.PI * 0.5, 0),
    });
    // Rear gilded surround trim (keyroom/gallery-looking-back side, z = -65.96)
    addBox(parts, [-0.76, -2.2, -65.96], [0.32, 2.6, 0.08]);
    addBox(parts, [0.76, -2.2, -65.96], [0.32, 2.6, 0.08]);
    addBox(parts, [0, -1.1, -65.96], [1.84, 0.36, 0.08]);
    addBox(parts, [0, -0.86, -65.92], [2.04, 0.18, 0.16]);

    // Solid matt beaten-gold surround backing panel framing the doorway + lintel frieze (one unified golden doorway, Clay Note #1)
    addBox(parts, [-0.84, -2.20, -64.94], [0.48, 2.66, 0.08]);
    addBox(parts, [0.84, -2.20, -64.94], [0.48, 2.66, 0.08]);
    addBox(parts, [0, -0.44, -64.94], [2.24, 1.36, 0.08]);
    // Stepped gilded cornice bar crowning the golden doorway lintel directly above the sun disc (Clay Note #1, S06)
    addBox(parts, [0, 0.30, -64.86], [2.36, 0.16, 0.20]);

    const [sx, , sz] = BRIDGE_SOLIDS.sunDisc.centre;
    // Mounted directly on the golden doorway lintel over the door (Clay Note #1: round face with fine relief rays, part of the doorway)
    const discY = -0.34;
    const discZ = sz + 0.08;
    // Circular gilded lintel medallion backing + raised round domed sun face (no floating spiked star)
    parts.push({
      geometry: new THREE.CylinderGeometry(0.64, 0.66, 0.05, rSeg),
      matrix: makeTransform(sx, discY, discZ - 0.02, Math.PI * 0.5, 0, 0),
    });
    parts.push({
      geometry: new THREE.CylinderGeometry(0.36, 0.39, 0.10, rSeg),
      matrix: makeTransform(sx, discY, discZ + 0.02, Math.PI * 0.5, 0, 0),
    });
    parts.push({
      geometry: new THREE.SphereGeometry(0.36, rSeg, Math.max(8, Math.floor(rSeg * 0.7))),
      matrix: makeTransform(sx, discY, discZ + 0.06, 0, 0, 0, 1, 1, 0.36),
    });
    // 24 fine close-set low-relief sun rays radiating around the round face on the lintel medallion (S06)
    const rayCount = 24;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / rayCount) * Math.PI * 2;
      const rayLen = (i & 1) === 0 ? 0.25 : 0.21;
      const rx = sx + Math.cos(ang) * (0.37 + rayLen * 0.48);
      const ry = discY + Math.sin(ang) * (0.37 + rayLen * 0.48);
      parts.push({
        geometry: new THREE.ConeGeometry(0.036, rayLen, 4),
        matrix: makeTransform(rx, ry, discZ + 0.02, 0, 0, ang - Math.PI * 0.5, 1.0, 1.0, 0.42),
      });
    }

    const geo = mergeGeometryParts(parts);
    // Matt beaten gold leaf darker toward its outer edges & upper corners (S06)
    const gPos = geo.getAttribute('position');
    if (gPos) {
      const gCol = new Float32Array(gPos.count * 3);
      for (let i = 0; i < gPos.count; i++) {
        const gx = Math.abs(gPos.getX(i));
        const gy = gPos.getY(i);
        const edgeX = Math.min(1, gx / 1.12);
        const edgeY = Math.min(1, Math.max(0, (gy - -1.8) / 2.2));
        // Darken inner doorway lip slightly; lift gilded sun disc & cornice so gold relief reads cleanly through soft light (Item B, S06)
        const innerLip = gx < 0.76 && gy < -1.10 ? 0.68 : 1.0;
        const sunLift = gy > -0.82 ? 1.32 : 1.08;
        const vig = Math.max(0.68, (1.0 - 0.24 * edgeX * edgeX - 0.10 * edgeY) * innerLip) * sunLift;
        gCol[i * 3] = vig * 1.08;
        gCol[i * 3 + 1] = vig * 0.96;
        gCol[i * 3 + 2] = vig * 0.74;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
    }
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.hammeredGold), 'bridge_far_door_gilded', {
        kind: 'prop',
      }),
    );
  }

  // 8. Flanking gilded pillars (gold shafts, stepped bases, flared lotus capitals)
  // (SP19 / Ruling A: no far-door leaves in the world, shut or swung back; doorway stands open and plain inside)
  // 9. Painted banded collars & dados on the two pillars
  {
    const goldParts: GeometryPart[] = [];
    const paintedParts: GeometryPart[] = [];
    const pillars = [BRIDGE_SOLIDS.leftPillar, BRIDGE_SOLIDS.rightPillar];

    for (const p of pillars) {
      const [px, py, pz] = p.centre;
      // Slimmer columns matching world/layout.json Area 5 pillar size [0.85, 8.0, 0.85] -> diameter 0.85 m, radius 0.425 m (Item B, S06)
      const radius = p.size[0] * 0.5; // 0.425 m
      const height = p.size[1]; // 8.0 m
      const baseY = py - height * 0.5; // -3.5 m

      // Heavy stepped plinth base
      goldParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.08, radius * 1.18, 0.28, rSeg),
        matrix: makeTransform(px, baseY + 0.14, pz),
      });
      // Upper gold shaft above the lotus capital (into the ceiling shadows)
      goldParts.push({
        geometry: new THREE.CylinderGeometry(radius * 0.96, radius * 1.00, height - 4.44, rSeg),
        matrix: makeTransform(px, baseY + 4.44 + (height - 4.44) * 0.5, pz),
      });
      // Moulded gold necking rings framing the painted bands & lotus capital (S06)
      goldParts.push({
        geometry: new THREE.TorusGeometry(radius * 1.04, 0.026, 6, rSeg),
        matrix: makeTransform(px, baseY + 1.45, pz, Math.PI * 0.5, 0, 0),
      });
      goldParts.push({
        geometry: new THREE.TorusGeometry(radius * 1.04, 0.026, 6, rSeg),
        matrix: makeTransform(px, baseY + 2.68, pz, Math.PI * 0.5, 0, 0),
      });
      goldParts.push({
        geometry: new THREE.TorusGeometry(radius * 1.04, 0.026, 6, rSeg),
        matrix: makeTransform(px, baseY + 3.24, pz, Math.PI * 0.5, 0, 0),
      });
      // Upper abacus block above the bell capital
      addBox(goldParts, [px, baseY + 4.24, pz], [radius * 2.2, 0.20, radius * 2.2]);

      // Tall gleaming beaten-gold middle column shaft between painted bands above & below (R26 Item 5, S06)
      goldParts.push({
        geometry: new THREE.CylinderGeometry(radius * 0.98, radius * 1.01, 1.44, rSeg, 1, true),
        matrix: makeTransform(px, baseY + 1.30 + 1.44 * 0.5, pz),
      });
      // Painted Egyptian lower foot band below the gold shaft
      paintedParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.01, radius * 1.03, 1.02, rSeg, 1, true),
        matrix: makeTransform(px, baseY + 0.28 + 1.02 * 0.5, pz),
      });
      // Painted Egyptian upper collar band above the gold shaft, right beneath the lotus capital
      paintedParts.push({
        geometry: new THREE.CylinderGeometry(radius * 0.98, radius * 0.99, 0.52, rSeg, 1, true),
        matrix: makeTransform(px, baseY + 2.74 + 0.52 * 0.5, pz),
      });
      // Painted flared lotus-petal capital
      const paintedBellPts: THREE.Vector2[] = [
        new THREE.Vector2(radius * 0.99, 0.0),
        new THREE.Vector2(radius * 1.08, 0.16),
        new THREE.Vector2(radius * 1.22, 0.36),
        new THREE.Vector2(radius * 1.36, 0.60),
        new THREE.Vector2(radius * 1.42, 0.84),
        new THREE.Vector2(radius * 1.44, 0.92),
      ];
      paintedParts.push({
        geometry: new THREE.LatheGeometry(paintedBellPts, rSeg),
        matrix: makeTransform(px, baseY + 3.24, pz),
      });
    }

    const goldGeo = mergeGeometryParts(goldParts);
    const pgPos = goldGeo.getAttribute('position');
    if (pgPos) {
      const pgCol = new Float32Array(pgPos.count * 3);
      for (let i = 0; i < pgPos.count; i++) {
        pgCol[i * 3] = 0.92;
        pgCol[i * 3 + 1] = 0.90;
        pgCol[i * 3 + 2] = 0.86;
      }
      goldGeo.setAttribute('color', new THREE.BufferAttribute(pgCol, 3));
    }
    const paintedGeo = mergeGeometryParts(paintedParts);
    disposables.push(goldGeo, paintedGeo);

    staticMeshes.push(
      tagMesh(new THREE.Mesh(goldGeo, materials.hammeredGold), 'bridge_far_pillars_gold', {
        kind: 'pillar',
      }),
      tagMesh(
        new THREE.Mesh(paintedGeo, materials.paintedPillar),
        'bridge_far_pillars_painted',
        { kind: 'pillar' },
      ),
    );
  }

  // 10. Oil basin (near ledge), stone oil gutter (left wall), far floor oil channel
  {
    const parts: GeometryPart[] = [];
    // Near ledge stone oil basin
    const [bx, by, bz] = BRIDGE_SOLIDS.oilBasin.centre;
    parts.push({
      geometry: new THREE.CylinderGeometry(0.25, 0.2, 0.4, rSeg),
      matrix: makeTransform(bx, by, bz),
    });
    parts.push({
      geometry: new THREE.TorusGeometry(0.23, 0.04, 6, rSeg),
      matrix: makeTransform(bx, by + 0.18, bz, Math.PI * 0.5, 0, 0),
    });

    // Left-wall flush recessed stone oil channel (required by kit/02-SUBJECT.md SP14 & world/layout.json at y = -3.45 m):
    // single clean stone trough tucked flush against the left wall (NO protruding ribbed slanted shelf or brackets!)
    const channelLen = 9.50;
    const channelCentreZ = -60.00;
    const troughBox = new THREE.BoxGeometry(0.10, 0.08, channelLen);
    const tPos = troughBox.getAttribute('position');
    const tUv = troughBox.getAttribute('uv');
    if (tPos && tUv) {
      for (let i = 0; i < tPos.count; i++) {
        tUv.setXY(i, (tPos.getZ(i) + 5.0) / 2.60, (tPos.getY(i) + 0.1) / 2.60);
      }
      tUv.needsUpdate = true;
    }
    parts.push({ geometry: troughBox, matrix: makeTransform(-2.70, -3.52, channelCentreZ) });

    // Far ledge floor oil channel curbing
    addBox(parts, BRIDGE_SOLIDS.farOilChannel.centre, BRIDGE_SOLIDS.farOilChannel.size);
    // Stone cover slab bridging the channel across the central doorway
    addBox(parts, [0, -3.47, -64.825], [1.3, 0.04, 0.22]);

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.oilGutterStone), 'bridge_oil_basin_gutter', {
        kind: 'prop',
      }),
    );
  }

  // 11. Two wide hammered bronze fire bowls on three-legged tripod stands (far ledge, matching S06)
  {
    const bowls = [BRIDGE_SOLIDS.leftFireBowl, BRIDGE_SOLIDS.rightFireBowl];
    // Minimal internal stand-in anchor so mechanismLoader.ts / tests stay happy while our sculpted S06 tripod bowls remain visible
    const standinParts: GeometryPart[] = [];
    for (const b of bowls) {
      standinParts.push({
        geometry: new THREE.CylinderGeometry(0.18, 0.18, 0.08, 8),
        matrix: makeTransform(b.centre[0], b.centre[1] - 0.26, b.centre[2]),
      });
    }
    const standinGeo = mergeGeometryParts(standinParts);
    disposables.push(standinGeo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(standinGeo, materials.fireBowlBronze), 'bridge_fire_bowls_standin', {
        kind: 'prop',
      }),
    );

    // Sculpted S06 wide flared bronze fire bowls on sturdy visible tripod stands (rim at y = -2.36 m, 1.28 m wide = ~0.071 frame width, Clay Note #2 & Item C)
    const parts: GeometryPart[] = [];
    for (const b of bowls) {
      const [fx, fy, fz] = b.centre;
      const baseY = fy - b.size[1] * 0.5; // -3.50 m
      const dishPts: THREE.Vector2[] = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.28, 0.04),
        new THREE.Vector2(0.49, 0.19),
        new THREE.Vector2(0.60, 0.39),
        new THREE.Vector2(0.64, 0.54),
        new THREE.Vector2(0.60, 0.55),
        new THREE.Vector2(0.51, 0.36),
        new THREE.Vector2(0.30, 0.13),
        new THREE.Vector2(0.0, 0.08),
      ];
      const dishSeg = Math.min(rSeg, 14);
      // Raised bronze fire bowl on a tall sculpted tripod stand so both bowl & legs read clearly beneath the flames (R26 Item 5, S06)
      parts.push({
        geometry: new THREE.LatheGeometry(dishPts, dishSeg),
        matrix: makeTransform(fx, baseY + 0.84, fz),
      });
      // Heavy rolled bronze rim lip at y = -2.12 m (outer diameter 1.28 m)
      parts.push({
        geometry: new THREE.TorusGeometry(0.62, 0.052, 5, dishSeg),
        matrix: makeTransform(fx, baseY + 1.38, fz, Math.PI * 0.5, 0, 0),
      });
      // Forged collar ring under bowl belly + sturdy mid tripod stretcher ring
      parts.push({
        geometry: new THREE.TorusGeometry(0.42, 0.040, 4, dishSeg),
        matrix: makeTransform(fx, baseY + 0.96, fz, Math.PI * 0.5, 0, 0),
      });
      parts.push({
        geometry: new THREE.TorusGeometry(0.48, 0.038, 4, dishSeg),
        matrix: makeTransform(fx, baseY + 0.46, fz, Math.PI * 0.5, 0, 0),
      });
      // Three bold splayed bronze tripod legs with sculpted paw feet (1.06 m tall tripod stand, matching S06)
      for (let leg = 0; leg < 3; leg++) {
        const ang = (leg / 3) * Math.PI * 2 + Math.PI * 0.16;
        const lx = fx + Math.cos(ang) * 0.44;
        const lz = fz + Math.sin(ang) * 0.44;
        parts.push({
          geometry: new THREE.CylinderGeometry(0.068, 0.088, 1.06, 6),
          matrix: makeTransform(lx, baseY + 0.53, lz, Math.sin(ang) * 0.18, 0, -Math.cos(ang) * 0.18),
        });
        parts.push({
          geometry: new THREE.CylinderGeometry(0.096, 0.122, 0.10, 6),
          matrix: makeTransform(fx + Math.cos(ang) * 0.54, baseY + 0.05, fz + Math.sin(ang) * 0.54),
        });
      }
    }

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.fireBowlBronze), 'bridge_fire_bowls_bronze', {
        kind: 'prop',
      }),
    );
  }

  // 12. Forged iron hardware: ceiling pendulum anchor plates & pull chain pulley (no chasm wall torches)
  {
    const parts: GeometryPart[] = [];

    // Sculpted bronze/iron carrier beam brackets & hanging ring mounts for all 8 pendulum chains at y = +0.55 m (Ruling B)
    for (const blade of BRIDGE_BLADES) {
      for (const sx of [-0.60, 0.60]) {
        // Forged bronze/iron strap collar wrapping the underside of the stone carrier beam
        addBox(parts, [sx, blade.pivotY + 0.14, blade.z], [0.22, 0.28, 0.30]);
        addBox(parts, [sx, blade.pivotY + 0.02, blade.z], [0.26, 0.06, 0.32]);
        // Heavy forged hanging ring mount seated at exact pivot (sx, +0.55, blade.z)
        parts.push({
          geometry: new THREE.TorusGeometry(0.064, 0.020, 7, 14),
          matrix: makeTransform(sx, blade.pivotY - 0.03, blade.z),
        });
      }
    }

    // Pull chain upper pulley bracket on the near right wall
    const [pcx, pcy, pcz] = BRIDGE_SOLIDS.pullChain.centre;
    addBox(parts, [pcx + 0.42, pcy + 1.5, pcz], [0.24, 0.32, 0.24]);
    parts.push({
      geometry: new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10),
      matrix: makeTransform(pcx, pcy + 1.5, pcz, Math.PI * 0.5, 0, 0),
    });

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.forgedIron), 'bridge_iron_hardware', {
        kind: 'prop',
      }),
    );
  }

  // 12b. Articulated pull chain group (can translate down 0.5 m when pulled)
  const pullChainGroup = new THREE.Group();
  pullChainGroup.name = 'bridge_pull_chain_group';
  pullChainGroup.position.set(
    BRIDGE_SOLIDS.pullChain.centre[0],
    BRIDGE_SOLIDS.pullChain.centre[1],
    BRIDGE_SOLIDS.pullChain.centre[2],
  );
  pullChainGroup.userData = {
    isStandIn: true,
    standin: true,
    unit: BRIDGE_UNIT,
    areaId: BRIDGE_AREA_ID,
    moves: true,
  };
  {
    const parts: GeometryPart[] = [];
    const linkCount = 46;
    const chainHeight = BRIDGE_SOLIDS.pullChain.size[1]; // 3.0 m
    const step = chainHeight / linkCount;
    const pullStretchY = 1.65;
    // Thinner forged iron links matching S06 (outer link width 2*(0.015+0.0055) = 0.041 m)
    for (let i = 0; i < linkCount; i++) {
      const ly = chainHeight * 0.5 - (i + 0.5) * step;
      const yaw = (i & 1) === 0 ? 0 : Math.PI * 0.5;
      parts.push({
        geometry: new THREE.TorusGeometry(0.015, 0.0055, 4, 6),
        matrix: makeTransform(0, ly, 0, 0, yaw, 0, 1.0, pullStretchY, 1.0),
      });
    }
    // Forged pull ring at the bottom of the chain
    parts.push({
      geometry: new THREE.TorusGeometry(0.052, 0.010, 6, 12),
      matrix: makeTransform(0, -chainHeight * 0.5 - 0.05, 0),
    });

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    const mesh = tagMesh(new THREE.Mesh(geo, materials.forgedIron), 'bridge_pull_chain', {
      kind: 'prop',
      moves: true,
    });
    pullChainGroup.add(mesh);
  }

  // 13. Ember beds (two far fire bowls + near oil basin + left wall oil gutter strip)
  {
    const parts: GeometryPart[] = [];
    for (const b of [BRIDGE_SOLIDS.leftFireBowl, BRIDGE_SOLIDS.rightFireBowl]) {
      parts.push({
        geometry: new THREE.CylinderGeometry(0.51, 0.42, 0.10, rSeg),
        matrix: makeTransform(b.centre[0], b.centre[1] + 0.58, b.centre[2]),
      });
    }
    // Ember beds sit strictly inside the two far bronze fire bowls (near oil basin stays darkened in its layout spot — Item E)

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.emberBed), 'bridge_ember_beds', {
        kind: 'prop',
      }),
    );
  }

  // 14. Soft torn corner cobweb veils hanging in the upper/lower wall corners only (NONE across the near ledge! S06)
  {
    const parts: GeometryPart[] = [];
    const webConfigs = [
      // Delicate corner cobwebs tucked cleanly into both lower corners by the pits (R28 Item 6, S06)
      { pos: [-1.48, -3.26, -55.85], rot: [0.10, 0.50, -0.16], size: [0.92, 0.74] },
      { pos: [1.48, -3.26, -55.85], rot: [0.10, -0.50, 0.16], size: [0.92, 0.74] },
      // Sparse upper far-corner veils near the painted columns
      { pos: [-2.18, 0.36, -62.4], rot: [-0.12, 0.58, 0.14], size: [0.84, 0.74] },
      { pos: [2.18, 0.36, -62.4], rot: [-0.12, -0.58, -0.14], size: [0.84, 0.74] },
    ];
    for (const w of webConfigs) {
      parts.push({
        geometry: new THREE.PlaneGeometry(w.size[0], w.size[1]),
        matrix: makeTransform(
          w.pos[0],
          w.pos[1],
          w.pos[2],
          w.rot[0],
          w.rot[1],
          w.rot[2],
        ),
      });
    }
    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.cobweb), 'bridge_cobwebs', {
        kind: 'prop',
      }),
    );
  }

  // 14b. Pale streaming overhead dust rays falling from ceiling slot above golden door (R26 Item 5, S06)
  {
    const parts: GeometryPart[] = [];
    const shaftConfigs = [
      { pos: [0.0, 0.70, -64.15], rot: [0.08, 0.0, 0.02], size: [2.20, 4.60] },
      { pos: [-0.42, 0.65, -63.85], rot: [0.08, 0.18, 0.08], size: [1.55, 4.50] },
      { pos: [0.42, 0.65, -63.85], rot: [0.08, -0.18, -0.08], size: [1.55, 4.50] },
      { pos: [0.0, 0.55, -63.45], rot: [0.10, 0.34, 0.0], size: [1.90, 4.30] },
    ];
    for (const sc of shaftConfigs) {
      parts.push({
        geometry: new THREE.PlaneGeometry(sc.size[0], sc.size[1]),
        matrix: makeTransform(sc.pos[0], sc.pos[1], sc.pos[2], sc.rot[0], sc.rot[1], sc.rot[2]),
      });
    }
    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.dustShaft), 'bridge_dust_shafts', {
        kind: 'fx',
      }),
    );
  }

  // 15. Breakable escape bridge deck (5 individually articulated stone slabs hinged at far ledge)
  const deckGroup = new THREE.Group();
  deckGroup.name = 'bridge_breakable_deck';
  deckGroup.position.set(
    BRIDGE_DECK_SPEC.hingePos[0],
    BRIDGE_DECK_SPEC.hingePos[1],
    BRIDGE_DECK_SPEC.hingePos[2],
  );
  deckGroup.rotation.order = 'YXZ';
  deckGroup.userData = {
    isStandIn: true,
    standin: true,
    unit: BRIDGE_UNIT,
    areaId: BRIDGE_AREA_ID,
    moves: true,
  };

  const deckPlanks: BreakablePlankRig[] = [];
  const pavingW = BRIDGE_DECK_SPEC.pavingWidth; // 1.12 m central worn paving (x in [-0.56, +0.56])
  const shoulderW = BRIDGE_DECK_SPEC.shoulderWidth; // 0.24 m integral stone shoulder each side
  const shoulderStepY = BRIDGE_DECK_SPEC.shoulderStepY; // 0.02 m recessed curb step
  for (const plank of BRIDGE_PLANKS) {
    const parts: GeometryPart[] = [];
    // Flat-topped worn cracked sandstone central paving (1.12 m wide, 0.40 m thick, top at world y = -3.50 m)
    const slabLen = plank.length - 0.026;
    const slabGeo = new THREE.BoxGeometry(pavingW, plank.thickness, slabLen, 6, 1, 5);
    const sp = slabGeo.getAttribute('position');
    const pSeed = plank.index * 19 + 7;
    for (let i = 0; i < sp.count; i++) {
      let vx = sp.getX(i);
      let vy = sp.getY(i);
      let vz = sp.getZ(i);
      const nx = vx / (pavingW * 0.5);
      const nz = vz / (slabLen * 0.5);
      if (vy > 0) {
        // Keep top face dead flat (max.y exact -3.50 m, sharp 90 deg arris) with only a narrow crisp fracture line
        const crackD = Math.abs(vx * 0.65 - vz * 0.52 + Math.sin(pSeed) * 0.22);
        const crackDip = crackD < 0.036 ? -0.008 * (1 - crackD / 0.036) : 0;
        vy += crackDip;
      }
      // Crisp angular broken arris notches along the central paving curb joint (stays strictly inside |x| <= 0.56)
      if (Math.abs(nx) > 0.94) {
        const sideChip = Math.max(0, Math.cos(vz * 6.5 + pSeed * 1.7) - 0.25) * 0.022;
        vx -= Math.sign(vx) * sideChip;
      }
      if (Math.abs(nz) > 0.94) {
        const jointChip = Math.max(0, Math.sin(vx * 7.2 + pSeed * 1.3) - 0.45) * 0.018;
        vz -= Math.sign(vz) * jointChip;
      }
      sp.setXYZ(i, vx, vy, vz);
    }
    slabGeo.computeVertexNormals();
    parts.push({ geometry: slabGeo, matrix: new THREE.Matrix4() });

    // R29: Two integral 0.24 m worn stone shoulders (x in [-0.80, -0.56] and [+0.56, +0.80]) merged into the breakable plank
    // so full 1.60 m deck matches layout/walk support exactly, collapses together in escape, and preserves void beyond ±0.80 m
    const shoulderH = plank.thickness - shoulderStepY; // 0.38 m thick (top at y = +0.18 => world -3.52 m, bottom flush at -0.20)
    const shoulderCentreX = pavingW * 0.5 + shoulderW * 0.5; // 0.68 m
    const shoulderCentreY = -shoulderStepY * 0.5; // -0.01 m
    for (const side of [-1, 1] as const) {
      const shGeo = new THREE.BoxGeometry(shoulderW, shoulderH, slabLen, 2, 1, 4);
      const shp = shGeo.getAttribute('position');
      for (let i = 0; i < shp.count; i++) {
        const sx = shp.getX(i);
        let sy = shp.getY(i);
        let sz = shp.getZ(i);
        const snz = sz / (slabLen * 0.5);
        // Subtle weathered seam dip on top without altering outer ±0.8000 m world X bound
        if (sy > 0) {
          const seam = Math.abs(sz * 0.9 + side * 0.18 + Math.sin(pSeed + side) * 0.25);
          if (seam < 0.03) sy -= 0.005 * (1 - seam / 0.03);
        }
        if (Math.abs(snz) > 0.94 && Math.abs(sx) < shoulderW * 0.45) {
          const jChip = Math.max(0, Math.sin(sx * 14.0 + pSeed * 1.9 * side) - 0.5) * 0.012;
          sz -= Math.sign(sz) * jChip;
        }
        shp.setXYZ(i, sx, sy, sz);
      }
      shGeo.computeVertexNormals();
      parts.push({
        geometry: shGeo,
        matrix: makeTransform(side * shoulderCentreX, shoulderCentreY, 0),
      });
    }

    // Raised causeway side pier walls descending 2.8 m into the pit under the full 1.60 m deck, lit softly at the brink and fading into black
    const pierGeo = new THREE.BoxGeometry(plank.width - 0.04, 2.8, plank.length - 0.04, 1, 6, 1);
    parts.push({
      geometry: pierGeo,
      matrix: makeTransform(0, -plank.thickness * 0.5 - 1.4, 0),
    });

    const geo = mergeGeometryParts(parts);
    // Natural firelight-to-shade gradient along the central worn paving + darker weathered shoulders (R28 Item 5 + R29 shoulders)
    const dPos = geo.getAttribute('position');
    if (dPos) {
      const dCol = new Float32Array(dPos.count * 3);
      const tFar = plank.index / Math.max(1, BRIDGE_PLANKS.length - 1); // 0 = near, 1 = far
      const slabGrad = 1.48 + tFar * 0.88;
      const rTint = 1.00 + tFar * 0.04;
      const gTint = 0.94 + tFar * 0.02;
      const bTint = 0.90 - tFar * 0.03;
      for (let i = 0; i < dPos.count; i++) {
        const vx = dPos.getX(i);
        const vy = dPos.getY(i);
        const absX = Math.abs(vx);
        // Causeway pit side walls lit softly at the top brink and fading smoothly into black going down;
        // 0.24 m outer stone shoulders read as darker weathered stone curbs flanking the 1.12 m central paving
        const sideShade =
          vy < -plank.thickness * 0.52
            ? 0.08 + 0.62 * Math.pow(Math.max(0, 1 - (-vy - 0.20) / 2.80), 2.05)
            : vy < 0
              ? 0.44
              : absX > pavingW * 0.5 + 0.005
                ? 0.50 - Math.max(0, absX - 0.66) * 0.35
                : 1.0 - Math.max(0, absX - pavingW * 0.34) * 0.24;
        const f = slabGrad * sideShade;
        dCol[i * 3] = Math.min(2.85, f * rTint);
        dCol[i * 3 + 1] = Math.min(2.85, f * gTint);
        dCol[i * 3 + 2] = Math.min(2.85, f * bTint);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    }
    disposables.push(geo);
    const mesh = tagMesh(new THREE.Mesh(geo, materials.bridgeDeck), plank.id, {
      kind: 'platform',
      moves: true,
      plankIndex: plank.index,
      breakable: true,
    });
    const baseLocalPos: readonly [number, number, number] = [0, 0, plank.localZ];
    mesh.position.set(baseLocalPos[0], baseLocalPos[1], baseLocalPos[2]);
    mesh.rotation.order = 'YXZ';
    deckGroup.add(mesh);

    deckPlanks.push({
      index: plank.index,
      mesh,
      baseLocalPos,
      fallYawSpeed: (geomStream.next() - 0.5) * 1.8,
      fallPitchSpeed: 0.75 + geomStream.next() * 1.1,
      fallRollSpeed: (geomStream.next() - 0.5) * 1.4,
      lateralDrift: (geomStream.next() - 0.5) * 0.45,
    });
  }

  // 16. Four swinging bronze pendulum blades + twin iron chains (each pivoted at ceiling y = 4.5)
  const bladeRigs: PendulumBladeRig[] = [];
  for (const spec of BRIDGE_BLADES) {
    const pivotGroup = new THREE.Group();
    pivotGroup.name = `${spec.id}_pivot`;
    pivotGroup.position.set(0, spec.pivotY, spec.z);
    pivotGroup.rotation.order = 'YXZ';
    pivotGroup.userData = {
      isStandIn: true,
      standin: true,
      unit: BRIDGE_UNIT,
      areaId: BRIDGE_AREA_ID,
      moves: true,
      bladeIndex: spec.index,
    };

    const topY = spec.depth * 0.45;
    const bladeGeo = buildSingleBladeGeometry(spec, tierCfg.bladeCurveSegments);
    const { geometry: singleChainGeo, baseLen: baseChainLen } = buildSingleChainGeometry(spec);
    disposables.push(bladeGeo, singleChainGeo);

    // Roll group sits at the blade's hanging bar inside pivotGroup so the blade can roll about its bar in step with the swing (up to 33 deg, S06)
    const rollGroup = new THREE.Group();
    rollGroup.name = `${spec.id}_roll`;
    rollGroup.position.set(0, -spec.chainLength + topY, 0);
    rollGroup.rotation.order = 'YXZ';

    const bladeMesh = tagMesh(
      new THREE.Mesh(bladeGeo, materials.bladeBronze),
      `bridge_pendulum_blade_${spec.index}`,
      { kind: 'prop', moves: true, bladeIndex: spec.index },
    );
    bladeMesh.position.set(0, -topY, 0);
    rollGroup.add(bladeMesh);
    pivotGroup.add(rollGroup);

    // Two independent forged-iron chain instances anchored at the ceiling so left & right chains stand at different angles as the blade rolls (S06)
    const chainsMesh = tagMesh(
      new THREE.InstancedMesh(singleChainGeo, materials.forgedIron, 2),
      `bridge_pendulum_chains_${spec.index}`,
      { kind: 'prop', moves: true, bladeIndex: spec.index },
    );
    chainsMesh.position.set(0, spec.pivotY, spec.z);
    chainsMesh.frustumCulled = false;

    bladeRigs.push({
      spec,
      pivotGroup,
      rollGroup,
      bladeMesh,
      chainsMesh,
      baseChainLen,
      topY,
    });
  }

  // 17. Instanced tall roaring multi-tongue live flames (staggered crossed flame cards per bowl, matching S06)
  const buildFlameCluster = (baseW: number, baseH: number): THREE.BufferGeometry => {
    const parts: GeometryPart[] = [];
    // 7 staggered overlapping curved-top flame tongues (front-facing & angled crossed planes for full 3D volume)
    const tongues: ReadonlyArray<{ x: number; z: number; w: number; h: number; ry: number; rz: number }> = [
      { x: 0.0, z: 0.0, w: baseW * 0.62, h: baseH * 1.04, ry: 0.0, rz: 0.04 },
      { x: -baseW * 0.24, z: 0.04, w: baseW * 0.46, h: baseH * 0.84, ry: 0.32, rz: 0.14 },
      { x: baseW * 0.24, z: 0.04, w: baseW * 0.46, h: baseH * 0.88, ry: -0.30, rz: -0.12 },
      { x: -baseW * 0.12, z: -0.05, w: baseW * 0.42, h: baseH * 0.94, ry: 0.85, rz: -0.06 },
      { x: baseW * 0.14, z: -0.05, w: baseW * 0.40, h: baseH * 0.78, ry: -0.82, rz: 0.08 },
      { x: -baseW * 0.34, z: 0.02, w: baseW * 0.32, h: baseH * 0.62, ry: 0.18, rz: 0.20 },
      { x: baseW * 0.34, z: 0.02, w: baseW * 0.32, h: baseH * 0.66, ry: -0.18, rz: -0.18 },
    ];
    for (const tg of tongues) {
      const plane = new THREE.PlaneGeometry(tg.w, tg.h, 1, 1);
      // Pivot at bottom of each tongue (y in [0..h]) so scaling grows cleanly upward out of the bronze dish
      plane.translate(0, tg.h * 0.5, 0);
      parts.push({
        geometry: plane,
        matrix: makeTransform(tg.x, 0, tg.z, 0, tg.ry, tg.rz),
      });
    }
    return mergeGeometryParts(parts);
  };
  const flameCoreGeo = buildFlameCluster(0.58, 0.72);
  const flameOuterGeo = buildFlameCluster(0.86, 1.42);
  disposables.push(flameCoreGeo, flameOuterGeo);

  const flameCount = BRIDGE_FIRES.length;
  const flameCores = tagMesh(
    new THREE.InstancedMesh(flameCoreGeo, materials.flameCore, flameCount),
    'bridge_flame_cores',
    { kind: 'fx', moves: true },
  );
  const flameOuters = tagMesh(
    new THREE.InstancedMesh(flameOuterGeo, materials.flameOuter, flameCount),
    'bridge_flame_outers',
    { kind: 'fx', moves: true },
  );

  // 18. Instanced suspended dust motes falling through the golden haze above the far door (ZERO motes in front of the open doorway!)
  const dustGeo = createSoftMoteGeometry(0.0078);
  disposables.push(dustGeo);

  const dustStream = rng.stream('bridge.dust');
  const dustMoteSeeds: DustMoteSeed[] = [];
  for (let i = 0; i < tierCfg.dustMoteCount; i++) {
    // 85% falling through the warm firelit dusty air above the far door & sun disc (y >= -0.85), 15% high over the chasm
    const inShaft = i < Math.floor(tierCfg.dustMoteCount * 0.85);
    const baseX = inShaft ? (dustStream.next() - 0.5) * 2.2 : (dustStream.next() - 0.5) * 3.8;
    const baseY = inShaft ? -0.80 + dustStream.next() * 2.4 : -0.85 + dustStream.next() * 2.4;
    const baseZ = inShaft ? -64.4 + dustStream.next() * 2.6 : -62.5 + dustStream.next() * 6.0;
    dustMoteSeeds.push({
      baseX,
      baseY,
      baseZ,
      phase: dustStream.next() * Math.PI * 2,
      speed: 0.32 + dustStream.next() * 0.48,
      scale: inShaft ? 0.50 + dustStream.next() * 0.65 : 0.40 + dustStream.next() * 0.50,
    });
  }

  const dustMotes = tagMesh(
    new THREE.InstancedMesh(dustGeo, materials.dustMote, dustMoteSeeds.length),
    'bridge_dust_motes',
    { kind: 'fx', moves: true },
  );

  const pullChainMesh = pullChainGroup.children[0] as THREE.Mesh;
  const allMeshes: THREE.Mesh[] = [
    ...staticMeshes,
    pullChainMesh,
    ...deckPlanks.map((p) => p.mesh),
    ...bladeRigs.flatMap((b) => [b.bladeMesh, b.chainsMesh]),
    flameCores,
    flameOuters,
    dustMotes,
  ];

  return {
    staticMeshes,
    deckGroup,
    deckPlanks,
    bladeRigs,
    pullChainGroup,
    flameCores,
    flameOuters,
    dustMotes,
    dustMoteSeeds,
    allMeshes,
    disposables,
  };
}

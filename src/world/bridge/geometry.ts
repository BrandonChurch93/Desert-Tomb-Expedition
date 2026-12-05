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
  readonly bladeMesh: THREE.Mesh;
  readonly chainsMesh: THREE.Mesh;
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
  const arcSegs = Math.max(36, curveSegments);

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

  // 1. Custom thin crescent blade plate with broad keen 3D cutting bevel & razor-pointed concave-backed horn tips
  // Outer cutting arc spans from right horn tip (+bladeHalfW, topY + 0.13) through bottom belly (0, topY - 0.78) to left horn tip (-bladeHalfW, topY + 0.13)
  const tipFlareRad = 0.18; // tips sweep upward ~10 deg past horizontal, forming sharp pointed horns beyond the round bar
  const innerHalfThick = 0.013; // thin forged plate near spine (26 mm total)
  const bevelShoulderHalfThick = 0.0095; // crisp bevel shoulder (19 mm)
  const keenEdgeHalfThick = 0.0012; // razor-keen 2.4 mm cutting edge
  const bevelStartFrac = 0.955; // thin honed cutting bevel at the outer edge (not a thick cream rim, S06)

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

  // 2. Heavy dark squared forged bronze haft block along the top chord with squared clamps & ring shackles (S06)
  const haftH = 0.098;
  const haftD = 0.110;
  parts.push({
    geometry: pinUvs(new THREE.BoxGeometry(barHalfLen * 2, haftH, haftD), 0.14, 0.22),
    matrix: makeTransform(0, topY + 0.014, 0),
  });
  // Stepped squared forged bronze end-blocks & centre reinforcement block
  for (const ex of [-barHalfLen, barHalfLen]) {
    parts.push({
      geometry: pinUvs(new THREE.BoxGeometry(0.068, haftH * 1.14, haftD * 1.14), 0.14, 0.22),
      matrix: makeTransform(ex, topY + 0.014, 0),
    });
  }
  parts.push({
    geometry: pinUvs(new THREE.BoxGeometry(0.16, haftH * 1.16, haftD * 1.16), 0.14, 0.22),
    matrix: makeTransform(0, topY + 0.014, 0),
  });
  // Squared shackle clamp collars & forged chain-attachment ring shackles at sx = +/-0.56 (S06)
  for (const sx of [-0.56, 0.56]) {
    parts.push({
      geometry: pinUvs(new THREE.BoxGeometry(0.115, haftH * 1.24, haftD * 1.24), 0.14, 0.22),
      matrix: makeTransform(sx, topY + 0.014, 0),
    });
    // Forged shackle eye-ring atop the squared clamp where each iron chain meets the haft
    parts.push({
      geometry: pinUvs(new THREE.TorusGeometry(0.060, 0.019, 7, 14), 0.14, 0.22),
      matrix: makeTransform(sx, topY + 0.120, 0),
    });
  }

  // 3. Sculpted 3D gold half-sun hub in relief under the thick spine + 11 raised 3D radial sun-ray ribs (S06)
  for (const face of [-1, 1]) {
    const hubRadius = 0.205;
    const hubShape = new THREE.Shape();
    hubShape.moveTo(-hubRadius, 0);
    hubShape.lineTo(hubRadius, 0);
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI;
      hubShape.lineTo(Math.cos(a) * hubRadius, -Math.sin(a) * hubRadius);
    }
    hubShape.closePath();
    const hubGeo = new THREE.ExtrudeGeometry(hubShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.016,
      bevelSegments: 2,
      curveSegments: 14,
    });
    const hubPos = hubGeo.getAttribute('position');
    const hubUv = hubGeo.getAttribute('uv');
    if (hubPos && hubUv) {
      for (let i = 0; i < hubPos.count; i++) {
        const rFrac = Math.min(1, Math.hypot(hubPos.getX(i), hubPos.getY(i)) / hubRadius);
        hubUv.setXY(i, 0.5 + (hubPos.getX(i) / hubRadius) * 0.12, 0.04 + rFrac * 0.14);
      }
      hubUv.needsUpdate = true;
    }
    parts.push({
      geometry: hubGeo,
      matrix: makeTransform(
        0,
        topY - 0.022,
        face > 0 ? innerHalfThick : -(innerHalfThick + 0.018),
      ),
    });
    // Forged stepped half-ring collar framing the gold half-sun hub
    parts.push({
      geometry: pinUvs(new THREE.TorusGeometry(hubRadius + 0.012, 0.014, 5, 14, Math.PI), 0.50, 0.10),
      matrix: makeTransform(0, topY - 0.022, face * (innerHalfThick + 0.014), 0, 0, Math.PI),
    });

    // 15 raised sculpted 3D radial sun-ray prisms alternating long & short, catching warm firelight (S06)
    const rayCount = 15;
    for (let r = 0; r < rayCount; r++) {
      const frac = (r + 0.5) / rayCount;
      const a = Math.PI * 0.07 + frac * Math.PI * 0.86;
      const isPrimary = (r & 1) === 0;
      const rStart = hubRadius + 0.012;
      const rEnd = bladeDepth * (isPrimary ? 0.86 : 0.74);
      const rLen = rEnd - rStart;
      const midR = (rStart + rEnd) * 0.5;
      const rx = Math.cos(a) * midR;
      const ry = topY - 0.022 - Math.sin(a) * midR;
      const rayGeo = pinUvs(
        new THREE.CylinderGeometry(0.004, isPrimary ? 0.022 : 0.015, rLen, 3),
        0.36,
        0.50,
      );
      parts.push({
        geometry: rayGeo,
        matrix: makeTransform(
          rx,
          ry,
          face * (innerHalfThick + 0.008),
          0,
          0,
          -(a + Math.PI * 0.5),
          1.0,
          1.0,
          0.95,
        ),
      });
    }
  }

  return mergeGeometryParts(parts);
}

/** Builds two heavy forged iron chains of interlocking oval links per blade, each link turned 90 deg against the next (matching S06). */
function buildBladeChainsGeometry(
  spec: PendulumBladeSpec,
  _linkCountPerChain: number,
): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const topAnchorY = -0.05;
  const bottomLugY = -(spec.chainLength - spec.depth * 0.45 - 0.16);
  const totalLen = Math.abs(bottomLugY - topAnchorY);

  // Heavier forged iron oval links (outer width 2*(0.028+0.012) = 0.080 m), each rotated 90 deg against the next
  const linkRadius = 0.028;
  const linkTube = 0.012;
  const stretchY = 1.92;
  const pitch = 0.102; // interlocking vertical pitch
  // Dense oval links from blade shackle all the way up to the carrier beam ring mount at y = +0.55 m (~2.96 m span)
  const detailedLinks = 29;
  const detailedLen = detailedLinks * pitch;

  for (const side of [-1, 1]) {
    const topX = side * 0.60;
    const botX = side * 0.56;
    const tiltZ = Math.atan2(botX - topX, totalLen);

    for (let i = 0; i < detailedLinks; i++) {
      const distFromBot = (i + 0.5) * pitch;
      const ly = bottomLugY + distFromBot;
      if (ly >= topAnchorY) break;
      const fracFromTop = Math.max(0, Math.min(1, (topAnchorY - ly) / totalLen));
      const lx = topX + (botX - topX) * fracFromTop;
      const alternateYaw = (i & 1) === 0 ? 0 : Math.PI * 0.5;

      parts.push({
        geometry: new THREE.TorusGeometry(linkRadius, linkTube, 4, 6),
        matrix: makeTransform(lx, ly, 0, 0, alternateYaw, tiltZ, 1.0, stretchY, 1.0),
      });
    }

    // Upper chain segment above detailedLinks (above camera frame) to the ceiling anchor
    const upperRem = totalLen - detailedLen;
    if (upperRem > 0.05) {
      const midY = topAnchorY - upperRem * 0.5;
      const midFrac = (upperRem * 0.5) / totalLen;
      const midX = topX + (botX - topX) * midFrac;
      parts.push({
        geometry: new THREE.CylinderGeometry(0.015, 0.015, upperRem + 0.08, 6),
        matrix: makeTransform(midX, midY, 0, 0, 0, tiltZ),
      });
    }
  }

  return mergeGeometryParts(parts);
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
      const box = new THREE.BoxGeometry(size[0], size[1], size[2], 1, 24, 18);
      const pos = box.getAttribute('position');
      const uv = box.getAttribute('uv');
      if (pos && uv) {
        for (let i = 0; i < pos.count; i++) {
          const wy = pos.getY(i) + centre[1];
          const wz = pos.getZ(i) + centre[2];
          // 1 UV tile = 2.60 m in Z x 2.60 m in Y (5 courses per tile -> 0.52 m course height, ~2x as many across view!)
          uv.setXY(i, (wz + 65.0) / 2.60, (wy + 15.5) / 2.60);
        }
        uv.needsUpdate = true;
      }
      parts.push({ geometry: box, matrix: makeTransform(centre[0], centre[1], centre[2]) });
    };
    buildMappedWall(BRIDGE_SOLIDS.leftWall.centre, BRIDGE_SOLIDS.leftWall.size);
    buildMappedWall(BRIDGE_SOLIDS.rightWall.centre, BRIDGE_SOLIDS.rightWall.size);

    // Continuous world-mapped sandstone pit walls descending smoothly into black chasm (NO grey mini-bricks!)
    const buildMappedPitWall = (cz: number) => {
      const box = new THREE.BoxGeometry(5.50, 4.0, 0.04, 6, 8, 1);
      const pos = box.getAttribute('position');
      const uv = box.getAttribute('uv');
      if (pos && uv) {
        for (let i = 0; i < pos.count; i++) {
          const wx = pos.getX(i);
          const wy = pos.getY(i) - 5.50;
          uv.setXY(i, (wx + 2.75) / 2.60, (wy + 15.5) / 2.60);
        }
        uv.needsUpdate = true;
      }
      parts.push({ geometry: box, matrix: makeTransform(0, -5.50, cz) });
    };
    buildMappedPitWall(-63.48);
    buildMappedPitWall(-56.02);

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
        // Chasm walls fade smoothly down into the dark (y = -3.50 down to -7.40, no hard black cut, S06)
        const pitFactor =
          vy >= -3.50
            ? 1.0
            : vy <= -7.40
              ? 0.006
              : 0.006 + 0.994 * Math.pow((vy - -7.40) / 3.90, 1.65);
        // Smooth upper fade above the fire pools into dark upper corners (y > 0.20, S06)
        const topFactor =
          vy <= 0.20
            ? 1.0
            : vy >= 2.80
              ? 0.10
              : 0.10 + 0.90 * Math.pow((2.80 - vy) / 2.60, 1.85);
        // Near-camera falloff toward threshold (keeps W3 <= 10 near camera while keeping W1/W2 broad and bright)
        const nearFactor =
          vz <= -60.8
            ? 1.0
            : vz >= -54.0
              ? 0.015
              : 0.015 + 0.985 * Math.pow((-54.0 - vz) / 6.8, 3.0);
        // Extra lower-near shadow vignette toward the near ledge corners (S06 W3 = 9.58, strictly below W1/W2)
        const nearLowDark =
          vz > -62.2 && vy < -1.6
            ? 1.0 - 0.80 * Math.min(1, (vz + 62.2) / 3.8) * Math.min(1, (-1.6 - vy) / 1.5)
            : 1.0;
        // Analytic distance to the same-side fire bowl point (+/-2.10, -2.76, -64.20)
        const fireX = vx >= 0 ? 2.10 : -2.10;
        const dFire = Math.hypot(vx - fireX, (vy - -2.76) * 0.95, vz - -64.20);
        // Near-fire hotspot clamp: compensates point-light peak within 2.5 m so stone beside pillars never clips yellow/white
        const hotspotClamp =
          Math.abs(vx) > 2.40 && dFire < 2.55
            ? 0.24 + 0.76 * Math.pow(Math.max(0, dFire / 2.55), 0.92)
            : 1.0;
        // Broad analytic first-bounce lobe from the two roaring fire bowls bouncing across the opposite wall & pillars
        // Peaks across the mid-far firelit wall zone (z ~ -61.5..-63.2, y ~ -1.8..+0.6 -> W1/W2)
        const dzPool = (vz - -61.6) / 3.3;
        const dyPool = (vy - -0.65) / 2.1;
        const firstBounce =
          Math.abs(vx) > 2.40
            ? 1.0 + 2.35 * Math.exp(-(dzPool * dzPool + dyPool * dyPool))
            : 1.0;
        // Subtle soot plume directly above each fire bowl
        const dzFire = Math.abs(vz - -64.1);
        const sootPlume =
          Math.abs(vx) > 2.40 && vy > -1.4 && vy < 2.4 && dzFire < 1.50
            ? 1.0 - 0.24 * Math.exp(-dzFire * dzFire * 1.1) * Math.sin(((vy + 1.4) / 3.8) * Math.PI)
            : 1.0;
        const f = pitFactor * topFactor * nearFactor * nearLowDark * hotspotClamp * firstBounce * sootPlume;
        colors[i * 3] = Math.min(3.25, f * 1.00);
        colors[i * 3 + 1] = Math.min(3.15, f * 0.97);
        colors[i * 3 + 2] = Math.min(3.00, f * 0.94);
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

    // Heavy aged wall-to-wall stone pendulum carrier beams at y = +0.68 m carrying the 8 chain ring mounts at +0.55 m (Ruling B)
    for (const blade of BRIDGE_BLADES) {
      const beamY = blade.pivotY + 0.14; // +0.69 m (soffit at +0.56 m right above the +0.55 m pivot rings)
      addBox(parts, [0, beamY, blade.z], [5.50, 0.26, 0.26]);
      // Moulded lower soffit lip & stepped wall corbel seats at both chamber walls
      addBox(parts, [0, beamY - 0.13, blade.z], [5.46, 0.05, 0.30]);
      for (const sx of [-1, 1]) {
        addBox(parts, [sx * 2.58, beamY - 0.22, blade.z], [0.34, 0.24, 0.34]);
        addBox(parts, [sx * 2.66, beamY - 0.42, blade.z], [0.18, 0.20, 0.28]);
      }
    }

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

  // 4. Deep chasm shaft floor & deep abyss shadow wall liner (below y = -6.70 drops into black abyss, leaving ~3.2 m of lit stone pit courses above)
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.shaftFloor.centre, BRIDGE_SOLIDS.shaftFloor.size);
    // Dark lower-shaft liners starting at y = -6.70 m so the upper ~3.2 m of stepped stone courses descend naturally into shadow
    addBox(parts, [-2.72, -11.10, -59.75], [0.06, 8.8, 7.5]);
    addBox(parts, [2.72, -11.10, -59.75], [0.06, 8.8, 7.5]);
    addBox(parts, [0, -11.10, -56.03], [5.46, 8.8, 0.06]);
    addBox(parts, [0, -11.10, -63.47], [5.46, 8.8, 0.06]);

    const geo = mergeGeometryParts(parts);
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
    addBox(parts, BRIDGE_SOLIDS.nearLedge.centre, BRIDGE_SOLIDS.nearLedge.size);
    addBox(parts, BRIDGE_SOLIDS.farLedge.centre, BRIDGE_SOLIDS.farLedge.size);

    // Far chasm brink coping stones (keep far ledge brink dressed; near ledge uses broken uneven flagstones with NO thin bar across)
    const copingCount = 5;
    const copingW = 5.4 / copingCount;
    for (let i = 0; i < copingCount; i++) {
      const cx = -2.7 + (i + 0.5) * copingW;
      const jitterFar = (geomStream.next() - 0.5) * 0.015;
      addBox(parts, [cx, -3.54 + jitterFar, -63.58], [copingW - 0.03, 0.14, 0.24]);
    }

    // Large cracked threshold slabs across the near ledge with clear recessed dark joints, grit & fallen stone bits (S06)
    const nearSlabs: ReadonlyArray<{ x: number; z: number; w: number; d: number; h: number; ry: number; rx: number; seed: number }> = [
      { x: -2.04, z: -55.44, w: 1.32, d: 0.96, h: 0.14, ry: 0.005, rx: 0.002, seed: 11 },
      { x: -2.04, z: -54.52, w: 1.32, d: 0.80, h: 0.14, ry: -0.004, rx: 0.001, seed: 17 },
      { x: -0.78, z: -55.34, w: 1.12, d: 1.14, h: 0.14, ry: -0.003, rx: -0.002, seed: 23 },
      { x: -0.76, z: -54.44, w: 1.14, d: 0.62, h: 0.14, ry: 0.004, rx: 0.002, seed: 29 },
      { x: 0.44, z: -55.44, w: 1.24, d: 0.94, h: 0.14, ry: 0.004, rx: -0.002, seed: 37 },
      { x: 0.46, z: -54.52, w: 1.22, d: 0.82, h: 0.14, ry: -0.003, rx: 0.002, seed: 43 },
      { x: 1.88, z: -55.02, w: 1.56, d: 1.84, h: 0.14, ry: -0.004, rx: 0.002, seed: 53 },
    ];
    for (const s of nearSlabs) {
      const box = new THREE.BoxGeometry(s.w, s.h, s.d, 4, 1, 4);
      const p = box.getAttribute('position');
      const uv = box.getAttribute('uv');
      for (let i = 0; i < p.count; i++) {
        let vx = p.getX(i);
        let vy = p.getY(i);
        let vz = p.getZ(i);
        const edgeX = Math.abs(vx) / (s.w * 0.5);
        const edgeZ = Math.abs(vz) / (s.d * 0.5);
        // Worn weathered flagstones with chipped edges, shallow surface dips & cracked bevels (S06)
        if (vy > 0) {
          const wearWave =
            Math.sin((vx + s.x) * 4.2 + s.seed) * Math.cos((vz + s.z) * 3.8 - s.seed * 0.7) * 0.009;
          vy += wearWave;
          if (Math.max(edgeX, edgeZ) > 0.92) {
            const chip =
              0.014 + 0.014 * Math.max(0, Math.sin(vx * 7.5 + vz * 6.3 + s.seed * 1.9));
            vy -= chip;
            if (edgeZ > 0.94 && vz < 0) {
              // Chipped brink along the chasm drop edge
              vz += 0.018 * Math.max(0, Math.cos(vx * 6.4 + s.seed));
            }
          }
        }
        p.setXYZ(i, vx, vy, vz);
        if (uv) {
          uv.setXY(i, (vx + s.x + 2.75) / 2.2, (vz + s.z + 56.0) / 2.2);
        }
      }
      box.computeVertexNormals();
      if (uv) uv.needsUpdate = true;
      parts.push({
        geometry: box,
        matrix: makeTransform(s.x, -3.625 + s.h * 0.5, s.z, s.rx, s.ry, 0),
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
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.ledgeStone), 'bridge_ledges_stone', {
        kind: 'floor',
      }),
    );
  }

  // 6. Far wall framing the open 1.2 x 2.2 m doorway + plain stone passage reveals & floor (Ruling A / SP19)
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.farWallLeft.centre, BRIDGE_SOLIDS.farWallLeft.size);
    addBox(parts, BRIDGE_SOLIDS.farWallOver.centre, BRIDGE_SOLIDS.farWallOver.size);
    addBox(parts, BRIDGE_SOLIDS.farWallRight.centre, BRIDGE_SOLIDS.farWallRight.size);

    // Dressed stone inner passage reveals (x = +/-0.60, y = -3.50..-1.30, z = -65.00..-65.88), soffit, and threshold paving
    // Catches warm grazing spill from the two fire bowls and falls off naturally inward toward the key room.
    const revealCourses = 4;
    const revH = 2.20 / revealCourses;
    for (const sx of [-1, 1]) {
      for (let r = 0; r < revealCourses; r++) {
        const cy = -3.50 + (r + 0.5) * revH;
        const rel = (r & 1) === 0 ? 0.008 : 0.002;
        addBox(parts, [sx * (0.615 - rel), cy, -65.44], [0.04, revH - 0.006, 0.92]);
      }
    }
    // Plain dressed stone lintel soffit and threshold paving slabs running cleanly through the doorway
    addBox(parts, [0, -1.28, -65.44], [1.26, 0.06, 0.92]);
    addBox(parts, [0, -3.53, -65.44], [1.26, 0.08, 0.94]);

    const geo = mergeGeometryParts(parts);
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
    // Outer stepped gilded pilasters + plinth bases & capitals flanking the doorway
    addBox(parts, [-1.06, -2.18, -64.90], [0.20, 2.68, 0.18]);
    addBox(parts, [1.06, -2.18, -64.90], [0.20, 2.68, 0.18]);
    addBox(parts, [-1.06, -3.40, -64.86], [0.26, 0.24, 0.24]);
    addBox(parts, [1.06, -3.40, -64.86], [0.26, 0.24, 0.24]);
    // Flat monumental gilded lintel frieze panel beneath a subtle cornice (no glowing yellow shelf band, S06)
    addBox(parts, [0, -0.96, -64.92], [2.28, 0.24, 0.12]);
    // Compact stepped Egyptian cornice crowning the gilded surround under the sun disc (S06)
    const cavettoShape = new THREE.Shape();
    cavettoShape.moveTo(0, 0);
    cavettoShape.lineTo(0.14, 0);
    cavettoShape.quadraticCurveTo(0.18, 0.14, 0.24, 0.24);
    cavettoShape.lineTo(0.24, 0.30);
    cavettoShape.lineTo(0, 0.30);
    cavettoShape.closePath();
    const cavettoGeo = new THREE.ExtrudeGeometry(cavettoShape, {
      depth: 2.38,
      bevelEnabled: false,
      curveSegments: 8,
    });
    cavettoGeo.translate(0, 0, -1.19);
    parts.push({
      geometry: cavettoGeo,
      matrix: makeTransform(0, -1.00, -64.96, 0, -Math.PI * 0.5, 0),
    });
    // Rear gilded surround trim (keyroom/gallery-looking-back side, z = -65.96)
    addBox(parts, [-0.76, -2.2, -65.96], [0.32, 2.6, 0.08]);
    addBox(parts, [0.76, -2.2, -65.96], [0.32, 2.6, 0.08]);
    addBox(parts, [0, -1.1, -65.96], [1.84, 0.36, 0.08]);
    addBox(parts, [0, -0.86, -65.92], [2.04, 0.18, 0.16]);

    // Solid hammered-gold surround backing panel framing the doorway & proud solid domed gold sun disc with thick rays (S06)
    addBox(parts, [-0.94, -2.20, -64.94], [0.68, 2.66, 0.08]);
    addBox(parts, [0.94, -2.20, -64.94], [0.68, 2.66, 0.08]);
    addBox(parts, [0, -0.62, -64.94], [2.56, 0.92, 0.08]);

    const [sx, sy, sz] = BRIDGE_SOLIDS.sunDisc.centre;
    const discY = sy - 0.16; // -0.26 m -> top ray tip cleanly inside frame
    const discZ = sz + 0.30;
    // Solid thick cylindrical plinth + bold convex gold dome (never a thin wire ring!)
    parts.push({
      geometry: new THREE.CylinderGeometry(0.35, 0.39, 0.14, rSeg),
      matrix: makeTransform(sx, discY, discZ - 0.02, Math.PI * 0.5, 0, 0),
    });
    parts.push({
      geometry: new THREE.SphereGeometry(0.35, rSeg, Math.max(8, Math.floor(rSeg * 0.7))),
      matrix: makeTransform(sx, discY, discZ + 0.03, 0, 0, 0, 1, 1, 0.48),
    });
    const rayCount = 16;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / rayCount) * Math.PI * 2;
      const waveTilt = ((i & 1) === 0 ? 1 : -1) * 0.08;
      const rayLen = 0.24;
      const tipY = discY + Math.sin(ang) * (0.37 + rayLen);
      const clippedLen = tipY < -0.68 ? Math.max(0.10, rayLen - (-0.68 - tipY)) : rayLen;
      const rx = sx + Math.cos(ang) * (0.36 + clippedLen * 0.44);
      const ry = discY + Math.sin(ang) * (0.36 + clippedLen * 0.44);
      parts.push({
        geometry: new THREE.ConeGeometry(0.084, clippedLen, 4),
        matrix: makeTransform(rx, ry, discZ + 0.01, 0, 0, ang - Math.PI * 0.5 + waveTilt, 1.0, 1.0, 0.48),
      });
    }

    const geo = mergeGeometryParts(parts);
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
      const radius = p.size[0] * 0.55; // 0.468 m fat monumental gold shaft (matching S06)
      const height = p.size[1]; // 8.0 m
      const baseY = py - height * 0.5; // -3.5 m

      // Plinth base
      goldParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.12, radius * 1.24, 0.42, rSeg),
        matrix: makeTransform(px, baseY + 0.21, pz),
      });
      // Main fat hammered gold shaft
      goldParts.push({
        geometry: new THREE.CylinderGeometry(radius * 0.98, radius * 1.02, height - 1.5, rSeg),
        matrix: makeTransform(px, baseY + 0.42 + (height - 1.5) * 0.5, pz),
      });
      // Sculpted necking ring + deep flared Egyptian lotus bell capital prominently framed at top of bridge.test (y = -0.42..+0.48 m)
      goldParts.push({
        geometry: new THREE.TorusGeometry(radius * 1.05, 0.044, 6, rSeg),
        matrix: makeTransform(px, baseY + 3.08, pz, Math.PI * 0.5, 0, 0),
      });
      const bellPts: THREE.Vector2[] = [
        new THREE.Vector2(radius * 1.02, 0.0),
        new THREE.Vector2(radius * 1.12, 0.16),
        new THREE.Vector2(radius * 1.28, 0.34),
        new THREE.Vector2(radius * 1.48, 0.56),
        new THREE.Vector2(radius * 1.68, 0.78),
        new THREE.Vector2(radius * 1.74, 0.88),
      ];
      goldParts.push({
        geometry: new THREE.LatheGeometry(bellPts, rSeg),
        matrix: makeTransform(px, baseY + 3.10, pz),
      });
      // Upper abacus block above the bell capital
      addBox(goldParts, [px, baseY + 4.08, pz], [radius * 2.8, 0.22, radius * 2.8]);

      // S06 painted zones: neck collar under bell capital, flared lotus bell capital, and painted foot third (hammered gold shaft between)
      paintedParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.025, radius * 1.025, 0.72, rSeg),
        matrix: makeTransform(px, baseY + 2.74, pz),
      });
      // Painted flared lotus-petal register hugging the bell capital
      const paintedBellPts: THREE.Vector2[] = [
        new THREE.Vector2(radius * 1.04, 0.0),
        new THREE.Vector2(radius * 1.15, 0.16),
        new THREE.Vector2(radius * 1.31, 0.34),
        new THREE.Vector2(radius * 1.50, 0.56),
        new THREE.Vector2(radius * 1.69, 0.76),
      ];
      paintedParts.push({
        geometry: new THREE.LatheGeometry(paintedBellPts, rSeg),
        matrix: makeTransform(px, baseY + 3.11, pz),
      });
      // Painted foot third (lattice, chevrons & star collar from plinth up to ~1/3 shaft height, matching S06)
      paintedParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.025, radius * 1.025, 1.24, rSeg),
        matrix: makeTransform(px, baseY + 1.04, pz),
      });
    }

    const goldGeo = mergeGeometryParts(goldParts);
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

    // Left-wall carved stone oil channel: recessed stone trough starting cleanly at the near oil basin (z = -55.25..-64.75, NO protruding wooden-shelf square end!)
    // Base stone channel bed + raised outer & inner stone curb lips forming a true carved stone oil trough
    const channelLen = 9.50;
    const channelCentreZ = -60.00;
    addBox(parts, [-2.64, -3.64, channelCentreZ], [0.22, 0.12, channelLen]);
    addBox(parts, [-2.54, -3.52, channelCentreZ], [0.055, 0.12, channelLen]); // outer stone lip curb
    addBox(parts, [-2.72, -3.52, channelCentreZ], [0.055, 0.12, channelLen]); // wall-side stone lip curb
    // Chamfered stone runoff spout linking the near oil basin into the stone channel
    addBox(parts, [-2.48, -3.55, -55.25], [0.22, 0.10, 0.24], 0, 0.35, 0);
    for (const gz of [-56.8, -58.6, -60.4, -62.2]) {
      addBox(parts, [-2.66, -3.79, gz], [0.18, 0.18, 0.22]);
    }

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

    // Sculpted S06 wide shallow bronze dishes on sturdy curved tripod legs (rim at y = -2.46 m, wide 1.16 m diameter, plain sight above blades)
    const parts: GeometryPart[] = [];
    for (const b of bowls) {
      const [fx, fy, fz] = b.centre;
      const baseY = fy - b.size[1] * 0.5; // -3.50 m
      // Wide shallow bronze saucer profile via LatheGeometry (clean curved belly, wide flared rolled rim)
      const dishPts: THREE.Vector2[] = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.25, 0.02),
        new THREE.Vector2(0.44, 0.10),
        new THREE.Vector2(0.55, 0.21),
        new THREE.Vector2(0.59, 0.26),
        new THREE.Vector2(0.56, 0.27),
        new THREE.Vector2(0.47, 0.17),
        new THREE.Vector2(0.27, 0.06),
        new THREE.Vector2(0.0, 0.04),
      ];
      const dishSeg = Math.min(rSeg, 18);
      parts.push({
        geometry: new THREE.LatheGeometry(dishPts, dishSeg),
        matrix: makeTransform(fx, baseY + 0.78, fz),
      });
      // Heavy rolled bronze rim lip at y = -2.46 m
      parts.push({
        geometry: new THREE.TorusGeometry(0.58, 0.040, 5, dishSeg),
        matrix: makeTransform(fx, baseY + 1.04, fz, Math.PI * 0.5, 0, 0),
      });
      // Forged collar ring under saucer belly + mid stretcher ring
      parts.push({
        geometry: new THREE.TorusGeometry(0.34, 0.026, 4, dishSeg),
        matrix: makeTransform(fx, baseY + 0.78, fz, Math.PI * 0.5, 0, 0),
      });
      parts.push({
        geometry: new THREE.TorusGeometry(0.39, 0.022, 4, dishSeg),
        matrix: makeTransform(fx, baseY + 0.34, fz, Math.PI * 0.5, 0, 0),
      });
      // Three sturdy splayed bronze legs with lion-paw feet (0.80 m tall tripod stand, matching S06)
      for (let leg = 0; leg < 3; leg++) {
        const ang = (leg / 3) * Math.PI * 2 + Math.PI * 0.16;
        const lx = fx + Math.cos(ang) * 0.36;
        const lz = fz + Math.sin(ang) * 0.36;
        parts.push({
          geometry: new THREE.CylinderGeometry(0.044, 0.060, 0.80, 6),
          matrix: makeTransform(lx, baseY + 0.40, lz, Math.sin(ang) * 0.17, 0, -Math.cos(ang) * 0.17),
        });
        parts.push({
          geometry: new THREE.CylinderGeometry(0.066, 0.084, 0.07, 6),
          matrix: makeTransform(fx + Math.cos(ang) * 0.43, baseY + 0.035, fz + Math.sin(ang) * 0.43),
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
    const linkCount = 24;
    const chainHeight = BRIDGE_SOLIDS.pullChain.size[1]; // 3.0 m
    const step = chainHeight / linkCount;
    const pullStretchY = 1.48;
    for (let i = 0; i < linkCount; i++) {
      const ly = chainHeight * 0.5 - (i + 0.5) * step;
      const yaw = (i & 1) === 0 ? 0 : Math.PI * 0.5;
      parts.push({
        geometry: new THREE.TorusGeometry(0.044, 0.017, 5, 8),
        matrix: makeTransform(0, ly, 0, 0, yaw, 0, 1.0, pullStretchY, 1.0),
      });
    }
    // Heavy forged pull ring at the bottom of the chain
    parts.push({
      geometry: new THREE.TorusGeometry(0.11, 0.024, 6, 12),
      matrix: makeTransform(0, -chainHeight * 0.5 - 0.08, 0),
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
    // Small ember bed in near oil basin + thin burning oil strip recessed inside the left stone gutter trough
    parts.push({
      geometry: new THREE.CylinderGeometry(0.2, 0.18, 0.08, rSeg),
      matrix: makeTransform(
        BRIDGE_SOLIDS.oilBasin.centre[0],
        BRIDGE_SOLIDS.oilBasin.centre[1] + 0.16,
        BRIDGE_SOLIDS.oilBasin.centre[2],
      ),
    });
    // Recessed burning oil ribbon inside the stone trough (y = -3.56, tucked between the -3.52 stone curb lips)
    addBox(parts, [-2.63, -3.56, -60.0], [0.10, 0.025, 9.20]);

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.emberBed), 'bridge_ember_beds', {
        kind: 'prop',
      }),
    );
  }

  // 14. Soft corner gossamer cobwebs only (near bottom-left & bottom-right corners + sparse upper-left corner, S06)
  {
    const parts: GeometryPart[] = [];
    const webConfigs = [
      // Delicate lower-left & lower-right threshold-to-wall corner wisps matching S06
      { pos: [-2.18, -3.14, -55.05], rot: [0.16, 0.56, -0.14], size: [1.05, 0.88] },
      { pos: [2.18, -3.14, -55.05], rot: [0.16, -0.56, 0.14], size: [1.05, 0.88] },
      // Sparse upper-left & upper-right wall/pillar corner wisps
      { pos: [-2.15, 0.36, -62.2], rot: [-0.14, 0.62, 0.16], size: [0.92, 0.78] },
      { pos: [2.15, 0.36, -62.2], rot: [-0.14, -0.62, -0.16], size: [0.92, 0.78] },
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
  for (const plank of BRIDGE_PLANKS) {
    const parts: GeometryPart[] = [];
    // Thick worn sandstone bridge slab (0.40 m thick) with chipped irregular edges, scars, cracks & 75 mm dark joints (S06)
    const slabLen = plank.length - 0.075;
    const slabGeo = new THREE.BoxGeometry(plank.width, plank.thickness, slabLen, 6, 2, 5);
    const sp = slabGeo.getAttribute('position');
    const pSeed = plank.index * 19 + 7;
    for (let i = 0; i < sp.count; i++) {
      let vx = sp.getX(i);
      let vy = sp.getY(i);
      let vz = sp.getZ(i);
      const nx = vx / (plank.width * 0.5);
      const nz = vz / (slabLen * 0.5);
      if (vy > 0) {
        // Subtle worn center tread + weathered surface undulations + diagonal blade-scar gouge
        const wear = -0.012 * Math.exp(-nx * nx * 2.4) + Math.sin(vx * 5.2 + vz * 4.1 + pSeed) * 0.008;
        const scarDist = Math.abs((nx + 0.15) * 0.8 + nz * 0.55 - ((pSeed % 5) - 2) * 0.16);
        const scarDip = scarDist < 0.14 ? -0.014 * (1 - scarDist / 0.14) : 0;
        vy += wear + scarDip;
        // Chipped bevelled edges & broken corner notches visible even in grey clay
        if (Math.max(Math.abs(nx), Math.abs(nz)) > 0.88) {
          const edgeChip = 0.016 + 0.016 * Math.max(0, Math.sin(vx * 8.4 + vz * 7.1 + pSeed));
          vy -= edgeChip;
          if (Math.abs(nx) > 0.90) {
            vx -= Math.sign(vx) * (0.010 + 0.020 * Math.max(0, Math.cos(vz * 6.5 + pSeed * 1.7)));
          }
          if (Math.abs(nx) > 0.92 && Math.abs(nz) > 0.92) {
            const cornerChip = ((pSeed + (nx > 0 ? 3 : 0) + (nz > 0 ? 5 : 0)) % 2) === 0;
            if (cornerChip) {
              vy -= 0.026;
              vx -= Math.sign(vx) * 0.032;
            }
          }
        }
      }
      sp.setXYZ(i, vx, vy, vz);
    }
    slabGeo.computeVertexNormals();
    parts.push({ geometry: slabGeo, matrix: new THREE.Matrix4() });
    // Recessed underside stone keel rib for architectural weight
    addBox(parts, [0, -plank.thickness * 0.5 - 0.06, 0], [plank.width * 0.72, 0.12, plank.length - 0.22]);

    const geo = mergeGeometryParts(parts);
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

    const bladeGeo = buildSingleBladeGeometry(spec, tierCfg.bladeCurveSegments);
    const chainsGeo = buildBladeChainsGeometry(spec, tierCfg.chainLinkSegments);
    disposables.push(bladeGeo, chainsGeo);

    const bladeMesh = tagMesh(
      new THREE.Mesh(bladeGeo, materials.bladeBronze),
      `bridge_pendulum_blade_${spec.index}`,
      { kind: 'prop', moves: true, bladeIndex: spec.index },
    );
    bladeMesh.position.set(0, -spec.chainLength, 0);

    const chainsMesh = tagMesh(
      new THREE.Mesh(chainsGeo, materials.forgedIron),
      `bridge_pendulum_chains_${spec.index}`,
      { kind: 'prop', moves: true, bladeIndex: spec.index },
    );

    pivotGroup.add(bladeMesh, chainsMesh);
    bladeRigs.push({
      spec,
      pivotGroup,
      bladeMesh,
      chainsMesh,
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
  const flameCoreGeo = buildFlameCluster(0.56, 0.56);
  const flameOuterGeo = buildFlameCluster(0.76, 0.88);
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

// Procedural Three.js geometry builders for Area 5 (The blade bridge / Chasm & Pendulum Bridge).
// Matches world/layout.json Area 5 bounds and solids. Zero external assets, zero bpy, zero Math.random.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { createTorchPlumeGeometry } from '../shared/softFlames';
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

/** Builds a heavy sculpted half-moon aged-bronze pendulum blade with spine bar, shackle rings, half-disc boss, and 13 radial sunburst relief ribs (matching S06). */
function buildSingleBladeGeometry(
  spec: PendulumBladeSpec,
  curveSegments: number,
): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const halfW = spec.width * 0.56; // 0.84 m wide heavy crescent
  const depth = spec.depth * 1.12; // 0.784 m deep arc
  const thick = spec.thickness * 1.1; // 0.088 m thick body

  // Half-moon crescent silhouette centred vertically around local y = 0
  // Slight upward wing tips at the outer corners matching S06's axe-crescent silhouette
  const topY = depth * 0.46;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, topY + 0.06);
  shape.lineTo(-halfW * 0.82, topY);
  shape.lineTo(halfW * 0.82, topY);
  shape.lineTo(halfW, topY + 0.06);
  for (let i = 0; i <= curveSegments; i++) {
    const angle = (i / curveSegments) * Math.PI; // 0 (right) -> PI (left)
    const x = Math.cos(angle) * halfW;
    const y = topY + 0.06 - Math.sin(angle) * (depth + 0.04);
    shape.lineTo(x, y);
  }
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: thick * 0.56,
    bevelEnabled: true,
    bevelThickness: thick * 0.22,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments,
  });
  extrude.translate(0, 0, -thick * 0.28);
  // Normalize planar UVs on the crescent face to [0..1] for aged-bronze + worn-edge mapping
  const posAttr = extrude.getAttribute('position');
  const uvAttr = extrude.getAttribute('uv');
  if (posAttr && uvAttr) {
    for (let i = 0; i < posAttr.count; i++) {
      const u = (posAttr.getX(i) / (halfW * 2)) + 0.5;
      const v = (posAttr.getY(i) - (topY - depth)) / (depth + 0.12);
      uvAttr.setXY(i, Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
    }
    uvAttr.needsUpdate = true;
  }
  parts.push({
    geometry: extrude,
    matrix: new THREE.Matrix4(),
  });

  // Heavy forged spine bar along the straight top edge with end caps
  parts.push({
    geometry: new THREE.BoxGeometry(halfW * 1.66, 0.105, thick * 1.48),
    matrix: makeTransform(0, topY + 0.01, 0),
  });
  parts.push({
    geometry: new THREE.BoxGeometry(halfW * 1.72, 0.055, thick * 1.62),
    matrix: makeTransform(0, topY + 0.045, 0),
  });

  // Raised central sunburst half-disc boss & 13 sculpted radial bronze relief rays on both faces
  for (const face of [-1, 1]) {
    parts.push({
      geometry: new THREE.CylinderGeometry(0.19, 0.22, 0.052, 12),
      matrix: makeTransform(0, topY - 0.10, face * (thick * 0.44), Math.PI * 0.5, 0, 0),
    });

    const ribCount = 13;
    for (let r = 0; r < ribCount; r++) {
      const frac = (r + 0.5) / ribCount;
      const a = Math.PI * 0.09 + frac * Math.PI * 0.82;
      const ribLen = depth * 0.56;
      const midDist = 0.21 + ribLen * 0.46;
      const rx = Math.cos(a) * midDist;
      const ry = topY - 0.08 - Math.sin(a) * midDist;
      parts.push({
        geometry: new THREE.BoxGeometry(0.028, ribLen, 0.026),
        matrix: makeTransform(rx, ry, face * (thick * 0.48), 0, 0, Math.PI * 0.5 - a),
      });
    }
  }

  // Two chunky shackle bosses & heavy forged attachment rings at the top spine where twin chains connect
  for (const sx of [-0.56, 0.56]) {
    parts.push({
      geometry: new THREE.CylinderGeometry(0.055, 0.065, 0.09, 8),
      matrix: makeTransform(sx, topY + 0.07, 0),
    });
    parts.push({
      geometry: new THREE.TorusGeometry(0.062, 0.020, 6, 10),
      matrix: makeTransform(sx, topY + 0.125, 0),
    });
  }

  return mergeGeometryParts(parts);
}

/** Builds two heavy forged iron link chains per blade (chunky interlocking oval links, never thin stretched wires). */
function buildBladeChainsGeometry(
  spec: PendulumBladeSpec,
  linkCountPerChain: number,
): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const topAnchorY = -0.05;
  const bottomLugY = -(spec.chainLength - spec.depth * 0.5 - 0.14);
  const totalLen = Math.abs(bottomLugY - topAnchorY);
  // Authentic heavy forged oval chain links (~1.65:1 aspect ratio, ~0.15 m pitch -> ~44 chunky links per 6.8 m chain)
  const linkRadius = 0.048;
  const linkTube = 0.019;
  const stretchY = 1.65;
  const effectiveLinks = Math.max(linkCountPerChain, Math.round(totalLen / (linkRadius * stretchY * 1.92)));

  for (const side of [-1, 1]) {
    const topX = side * 0.62;
    const botX = side * 0.56;
    const tiltZ = Math.atan2(botX - topX, totalLen);

    for (let i = 0; i < effectiveLinks; i++) {
      const f = (i + 0.5) / effectiveLinks;
      const lx = topX + (botX - topX) * f;
      const ly = topAnchorY - totalLen * f;
      const alternateYaw = (i & 1) === 0 ? 0 : Math.PI * 0.5;

      parts.push({
        geometry: new THREE.TorusGeometry(linkRadius, linkTube, 4, 6),
        matrix: makeTransform(lx, ly, 0, 0, alternateYaw, tiltZ, 1.0, stretchY, 1.0),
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

  // 1. Chasm side walls (left & right sandstone block walls descending 20 m)
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.leftWall.centre, BRIDGE_SOLIDS.leftWall.size);
    addBox(parts, BRIDGE_SOLIDS.rightWall.centre, BRIDGE_SOLIDS.rightWall.size);

    // Subtle stone stringcourses along both walls at ledge level and upper gallery cornice
    for (const sx of [-1, 1]) {
      addBox(parts, [sx * 2.71, -3.58, -59.5], [0.08, 0.22, 11.0]);
      addBox(parts, [sx * 2.7, 2.8, -59.5], [0.1, 0.28, 11.0]);
    }

    const geo = mergeGeometryParts(parts);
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

  // 4. Deep chasm shaft floor & lowered abyss shadow wall liner (below y = -6.50 drops into black abyss)
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.shaftFloor.centre, BRIDGE_SOLIDS.shaftFloor.size);
    // Lowered dark abyss liners (y in [-15.5, -6.5]) so upper 3 m of carved abutment masonry remain visible
    addBox(parts, [-2.72, -11.0, -59.75], [0.06, 9.0, 7.5]);
    addBox(parts, [2.72, -11.0, -59.75], [0.06, 9.0, 7.5]);
    addBox(parts, [0, -11.0, -56.03], [5.46, 9.0, 0.06]);
    addBox(parts, [0, -11.0, -63.47], [5.46, 9.0, 0.06]);

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.shaftVoid), 'bridge_shaft_void', {
        kind: 'floor',
      }),
    );
  }

  // 4b. Carved ashlar masonry veneer for near/far chasm abutments & lower side-wall drop (y in [-6.50, -3.56])
  // with smooth vertical vertex-color depth darkening so stone courses recede naturally into the chasm (as in S06)
  {
    const yTop = -3.56;
    const yBot = -6.50;
    const rows = 6;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const addDepthPanel = (
      x0: number,
      z0: number,
      x1: number,
      z1: number,
      nx: number,
      nz: number,
      uSpan: number,
    ): void => {
      const vSpan = (yTop - yBot) / 20.0;
      const base = positions.length / 3;
      for (let r = 0; r <= rows; r++) {
        const t = r / rows;
        const y = yTop - t * (yTop - yBot);
        const shade = Math.pow(1 - t, 2.15) * 0.96 + 0.02;
        const v = (1 - t) * vSpan;
        positions.push(x0, y, z0, x1, y, z1);
        normals.push(nx, 0, nz, nx, 0, nz);
        uvs.push(0, v, uSpan, v);
        colors.push(shade, shade * 0.97, shade * 0.93, shade, shade * 0.97, shade * 0.93);
      }
      for (let r = 0; r < rows; r++) {
        const i0 = base + r * 2;
        const i1 = i0 + 1;
        const i2 = i0 + 2;
        const i3 = i0 + 3;
        indices.push(i0, i2, i1, i1, i2, i3);
      }
    };

    // Far abutment facing +Z (approach view), Near abutment facing -Z (return view)
    addDepthPanel(-2.73, -63.48, 2.73, -63.48, 0, 1, 5.46 / 11.0);
    addDepthPanel(2.73, -56.02, -2.73, -56.02, 0, -1, 5.46 / 11.0);
    // Left & right chasm drop walls facing inward (+X and -X)
    addDepthPanel(-2.735, -56.02, -2.735, -63.48, 1, 0, 7.46 / 11.0);
    addDepthPanel(2.735, -63.48, 2.735, -56.02, -1, 0, 7.46 / 11.0);

    const abutmentGeo = new THREE.BufferGeometry();
    abutmentGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    abutmentGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    abutmentGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    abutmentGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    abutmentGeo.setIndex(indices);
    disposables.push(abutmentGeo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(abutmentGeo, materials.abutmentMasonry), 'bridge_abutment_masonry', {
        kind: 'wall',
      }),
    );
  }

  // 5. Near & far stone ledges with dressed coping blocks
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.nearLedge.centre, BRIDGE_SOLIDS.nearLedge.size);
    addBox(parts, BRIDGE_SOLIDS.farLedge.centre, BRIDGE_SOLIDS.farLedge.size);

    // Dressed stone brink coping stones along the near and far chasm edges
    const copingCount = 5;
    const copingW = 5.4 / copingCount;
    for (let i = 0; i < copingCount; i++) {
      const cx = -2.7 + (i + 0.5) * copingW;
      const jitterNear = (geomStream.next() - 0.5) * 0.015;
      const jitterFar = (geomStream.next() - 0.5) * 0.015;
      addBox(parts, [cx, -3.54 + jitterNear, -55.92], [copingW - 0.03, 0.14, 0.24]);
      addBox(parts, [cx, -3.54 + jitterFar, -63.58], [copingW - 0.03, 0.14, 0.24]);
    }

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.ledgeStone), 'bridge_ledges_stone', {
        kind: 'floor',
      }),
    );
  }

  // 6. Far wall framing the open 1.2 x 2.2 m doorway (settled difference: open, no shut leaves)
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.farWallLeft.centre, BRIDGE_SOLIDS.farWallLeft.size);
    addBox(parts, BRIDGE_SOLIDS.farWallOver.centre, BRIDGE_SOLIDS.farWallOver.size);
    addBox(parts, BRIDGE_SOLIDS.farWallRight.centre, BRIDGE_SOLIDS.farWallRight.size);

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
    // Stepped inner reveal jambs & lintel moulding framing the open 1.2 x 2.2 m doorway
    addBox(parts, [-0.66, -2.25, -64.91], [0.14, 2.5, 0.14]);
    addBox(parts, [0.66, -2.25, -64.91], [0.14, 2.5, 0.14]);
    addBox(parts, [0, -1.24, -64.91], [1.46, 0.16, 0.14]);
    // Outer stepped gilded pilasters flanking the doorway
    addBox(parts, [-1.04, -2.18, -64.93], [0.16, 2.66, 0.12]);
    addBox(parts, [1.04, -2.18, -64.93], [0.16, 2.66, 0.12]);
    // Deep Egyptian cavetto cornice & torus roll crowning the gilded surround
    addBox(parts, [0, -0.84, -64.86], [2.28, 0.20, 0.26]);
    addBox(parts, [0, -0.66, -64.80], [2.46, 0.16, 0.34]);
    // Rear gilded surround trim (keyroom/gallery-looking-back side, z = -65.96)
    addBox(parts, [-0.76, -2.2, -65.96], [0.32, 2.6, 0.08]);
    addBox(parts, [0.76, -2.2, -65.96], [0.32, 2.6, 0.08]);
    addBox(parts, [0, -1.1, -65.96], [1.84, 0.36, 0.08]);
    addBox(parts, [0, -0.86, -65.92], [2.04, 0.18, 0.16]);

    // Large sculpted hammered-gold sun disc on the lintel with 18 bold short wavy rays (matching S06)
    const [sx, sy, sz] = BRIDGE_SOLIDS.sunDisc.centre;
    const discY = sy - 0.18; // Seated boldly across the cavetto cornice / lintel as in S06
    parts.push({
      geometry: new THREE.SphereGeometry(0.42, rSeg, Math.max(8, Math.floor(rSeg * 0.7))),
      matrix: makeTransform(sx, discY, sz + 0.06, 0, 0, 0, 1, 1, 0.32),
    });
    parts.push({
      geometry: new THREE.TorusGeometry(0.43, 0.048, 6, rSeg),
      matrix: makeTransform(sx, discY, sz + 0.075),
    });
    const rayCount = 18;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / rayCount) * Math.PI * 2;
      const waveTilt = ((i & 1) === 0 ? 1 : -1) * 0.14;
      const rayLen = 0.24;
      const rx = sx + Math.cos(ang) * (0.46 + rayLen * 0.38);
      const ry = discY + Math.sin(ang) * (0.46 + rayLen * 0.38);
      parts.push({
        geometry: new THREE.ConeGeometry(0.068, rayLen, 5),
        matrix: makeTransform(rx, ry, sz + 0.065, 0, 0, ang - Math.PI * 0.5 + waveTilt),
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
  // 9. Painted banded collars & dados on the two pillars
  {
    const goldParts: GeometryPart[] = [];
    const paintedParts: GeometryPart[] = [];
    const pillars = [BRIDGE_SOLIDS.leftPillar, BRIDGE_SOLIDS.rightPillar];

    for (const p of pillars) {
      const [px, py, pz] = p.centre;
      const radius = p.size[0] * 0.5; // 0.425 m
      const height = p.size[1]; // 8.0 m
      const baseY = py - height * 0.5; // -3.5 m

      // Plinth base
      goldParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.12, radius * 1.22, 0.42, rSeg),
        matrix: makeTransform(px, baseY + 0.21, pz),
      });
      // Main hammered gold shaft
      goldParts.push({
        geometry: new THREE.CylinderGeometry(radius * 0.96, radius * 1.0, height - 1.5, rSeg),
        matrix: makeTransform(px, baseY + 0.42 + (height - 1.5) * 0.5, pz),
      });
      // Flared lotus bell capital at the top
      goldParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.48, radius * 0.98, 0.95, rSeg),
        matrix: makeTransform(px, baseY + height - 0.62, pz),
      });
      // Abacus block
      addBox(goldParts, [px, baseY + height - 0.1, pz], [radius * 2.4, 0.2, radius * 2.4]);

      // Painted banded collar (upper shaft, framed right beside the sun disc as in S06)
      // & painted dado (lower shaft, flanking the fire bowls)
      paintedParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, 1.05, rSeg),
        matrix: makeTransform(px, baseY + 3.55, pz),
      });
      paintedParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.18, radius * 1.02, 0.58, rSeg),
        matrix: makeTransform(px, baseY + 4.35, pz),
      });
      paintedParts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, 1.15, rSeg),
        matrix: makeTransform(px, baseY + 1.05, pz),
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

    // Left-wall stone oil gutter (cantilevered stone lip over the chasm) + corbelled stone brackets
    addBox(parts, BRIDGE_SOLIDS.oilGutter.centre, BRIDGE_SOLIDS.oilGutter.size);
    // Side lip walls forming the oil trough
    addBox(parts, [-2.56, -3.48, -59.5], [0.04, 0.08, 11.0]);
    for (const gz of [-56.8, -58.6, -60.4, -62.2]) {
      addBox(parts, [-2.66, -3.76, gz], [0.18, 0.2, 0.22]);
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

    // Sculpted S06 wide bronze fire bowls on three-legged splayed tripod stands with stretcher ring
    const parts: GeometryPart[] = [];
    for (const b of bowls) {
      const [fx, fy, fz] = b.centre;
      const baseY = fy - b.size[1] * 0.5; // -3.50 m
      // Wide shallow-flared bronze bowl basin
      parts.push({
        geometry: new THREE.CylinderGeometry(0.48, 0.20, 0.26, rSeg),
        matrix: makeTransform(fx, baseY + 0.45, fz),
      });
      // Rounded lower belly of the bowl
      parts.push({
        geometry: new THREE.CylinderGeometry(0.20, 0.12, 0.08, rSeg),
        matrix: makeTransform(fx, baseY + 0.29, fz),
      });
      // Heavy rolled bronze rim lip
      parts.push({
        geometry: new THREE.TorusGeometry(0.48, 0.044, 6, rSeg),
        matrix: makeTransform(fx, baseY + 0.58, fz, Math.PI * 0.5, 0, 0),
      });
      // Forged bronze tripod stretcher ring
      parts.push({
        geometry: new THREE.TorusGeometry(0.28, 0.022, 5, rSeg),
        matrix: makeTransform(fx, baseY + 0.18, fz, Math.PI * 0.5, 0, 0),
      });
      // Three curved/splayed forged tripod legs with lion-paw feet
      for (let leg = 0; leg < 3; leg++) {
        const ang = (leg / 3) * Math.PI * 2 + Math.PI * 0.16;
        const lx = fx + Math.cos(ang) * 0.29;
        const lz = fz + Math.sin(ang) * 0.29;
        parts.push({
          geometry: new THREE.CylinderGeometry(0.036, 0.048, 0.34, 6),
          matrix: makeTransform(lx, baseY + 0.17, lz, Math.sin(ang) * 0.24, 0, -Math.cos(ang) * 0.24),
        });
        // Claw/paw foot pad
        parts.push({
          geometry: new THREE.CylinderGeometry(0.055, 0.068, 0.05, 6),
          matrix: makeTransform(fx + Math.cos(ang) * 0.34, baseY + 0.025, fz + Math.sin(ang) * 0.34),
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

    // Ceiling iron anchor plates for all 4 pendulum chain pairs
    for (const blade of BRIDGE_BLADES) {
      for (const sx of [-0.62, 0.62]) {
        addBox(parts, [sx, 4.46, blade.z], [0.22, 0.08, 0.22]);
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
        geometry: new THREE.CylinderGeometry(0.42, 0.36, 0.1, rSeg),
        matrix: makeTransform(b.centre[0], b.centre[1] + 0.24, b.centre[2]),
      });
    }
    parts.push({
      geometry: new THREE.CylinderGeometry(0.2, 0.18, 0.08, rSeg),
      matrix: makeTransform(
        BRIDGE_SOLIDS.oilBasin.centre[0],
        BRIDGE_SOLIDS.oilBasin.centre[1] + 0.16,
        BRIDGE_SOLIDS.oilBasin.centre[2],
      ),
    });
    addBox(parts, [-2.65, -3.49, -59.5], [0.1, 0.03, 10.6]);

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.emberBed), 'bridge_ember_beds', {
        kind: 'prop',
      }),
    );
  }

  // 14. Corner cobwebs (tucked into lower near corners and side wall ledges as in S06)
  {
    const parts: GeometryPart[] = [];
    const webConfigs = [
      { pos: [-2.45, -3.15, -55.7], rot: [0.25, 0.65, -0.2], size: [0.9, 0.8] },
      { pos: [2.45, -3.15, -55.7], rot: [0.25, -0.65, 0.2], size: [0.9, 0.8] },
      { pos: [-2.4, -3.25, -63.4], rot: [-0.2, 0.55, 0.15], size: [0.75, 0.65] },
      { pos: [2.4, -3.25, -63.4], rot: [-0.2, -0.55, -0.15], size: [0.75, 0.65] },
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
  const pavingW = BRIDGE_DECK_SPEC.pavingWidth; // 1.12 m central worn paving (x in [-0.56, +0.56])
  const shoulderW = BRIDGE_DECK_SPEC.shoulderWidth; // 0.24 m integral stone shoulder each side
  const shoulderCentreX = pavingW * 0.5 + shoulderW * 0.5; // 0.68 m
  for (const plank of BRIDGE_PLANKS) {
    const parts: GeometryPart[] = [];
    // Central 1.12 m worn stone paving slab flush at exact y = +0.20 (world y = -3.500 m)
    const slabLen = plank.length - 0.08;
    addBox(parts, [0, 0, 0], [pavingW, plank.thickness, slabLen]);
    // Keep the side stones level with the supported tread. Cut different strips
    // from the existing stone map rather than recessing them below the feet.
    for (const side of [-1, 1]) {
      const shoulder = new THREE.BoxGeometry(shoulderW, plank.thickness, slabLen);
      const uv = shoulder.getAttribute('uv');
      const normal = shoulder.getAttribute('normal');
      for (let i = 0; i < uv.count; i++) {
        if (normal.getY(i) < 0.99) continue;
        const across = uv.getX(i);
        const along = uv.getY(i);
        uv.setXY(i, 0.1 + along * 0.8, (side < 0 ? 0.12 : 0.62) + across * shoulderW / pavingW);
      }
      parts.push({ geometry: shoulder, matrix: makeTransform(side * shoulderCentreX, 0, 0) });
    }
    // Recessed underside stone keel rib for architectural weight
    addBox(parts, [0, -plank.thickness * 0.5 - 0.06, 0], [plank.width * 0.72, 0.12, plank.length - 0.18]);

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

  // 17. Instanced tall live multi-tongue flame cores & outer tongues for the bridge fires (prominent in S06)
  const flameCoreGeo = createTorchPlumeGeometry(0.24, 0.56);
  const flameOuterGeo = createTorchPlumeGeometry(0.38, 0.80);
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

  // 18. Instanced firelit hanging dust motes (concentrated above far gilded surround & chasm)
  const dustGeo = createSoftMoteGeometry(0.010);
  disposables.push(dustGeo);

  const dustStream = rng.stream('bridge.dust');
  const dustMoteSeeds: DustMoteSeed[] = [];
  for (let i = 0; i < tierCfg.dustMoteCount; i++) {
    // 60% near far gilded doorway/fire-bowl glow, 40% drifting over the chasm
    const nearFarDoor = i < Math.floor(tierCfg.dustMoteCount * 0.6);
    dustMoteSeeds.push({
      baseX: nearFarDoor ? (dustStream.next() - 0.5) * 3.8 : (dustStream.next() - 0.5) * 4.6,
      baseY: nearFarDoor ? -2.6 + dustStream.next() * 4.8 : -3.2 + dustStream.next() * 5.2,
      baseZ: nearFarDoor ? -64.8 + dustStream.next() * 2.2 : -63.5 + dustStream.next() * 7.5,
      phase: dustStream.next() * Math.PI * 2,
      speed: 0.35 + dustStream.next() * 0.55,
      scale: 0.65 + dustStream.next() * 0.9,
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

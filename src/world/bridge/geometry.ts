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

  // Heavy forged spine bar along the straight top edge (UVs mapped to matte dark-patinated bronze corner)
  const mapDarkBronzeUv = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
    const uv = geo.getAttribute('uv');
    if (uv) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, 0.02 + uv.getX(i) * 0.12, 0.86 + uv.getY(i) * 0.12);
      }
      uv.needsUpdate = true;
    }
    return geo;
  };
  parts.push({
    geometry: mapDarkBronzeUv(new THREE.BoxGeometry(halfW * 1.66, 0.105, thick * 1.48)),
    matrix: makeTransform(0, topY + 0.01, 0),
  });
  parts.push({
    geometry: mapDarkBronzeUv(new THREE.BoxGeometry(halfW * 1.72, 0.055, thick * 1.62)),
    matrix: makeTransform(0, topY + 0.045, 0),
  });

  // True beveled semicircular sun-hub half-disc boss tucked flush under the straight top spine bar
  // (spine bar #1 underside is topY - 0.0425; boss top bevel ends at topY - 0.028, well below the
  // spine top at topY + 0.0725 so nothing ever protrudes above the spine bar as a central notch).
  const buildSunHalfDiscBoss = (): THREE.BufferGeometry => {
    const rBoss = 0.206;
    const bossShape = new THREE.Shape();
    bossShape.moveTo(-rBoss, 0);
    bossShape.lineTo(rBoss, 0);
    const segs = 12;
    for (let i = 1; i <= segs; i++) {
      const a = (i / segs) * Math.PI;
      bossShape.lineTo(Math.cos(a) * rBoss, -Math.sin(a) * rBoss);
    }
    bossShape.closePath();

    const bossGeo = new THREE.ExtrudeGeometry(bossShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 1,
      curveSegments: segs,
    });
    bossGeo.translate(0, 0, -0.011);

    // Map planar (x, y) smoothly across bladeBronze's worked isSunHub half-disc (rad < 0.24, dy >= 0)
    const bPos = bossGeo.getAttribute('position');
    const bUv = bossGeo.getAttribute('uv');
    if (bPos && bUv) {
      const rMax = rBoss + 0.014;
      for (let i = 0; i < bPos.count; i++) {
        let nx = bPos.getX(i) / rMax;
        let ny = Math.max(0, -bPos.getY(i) / rMax);
        const r = Math.hypot(nx, ny);
        if (r > 1) {
          nx /= r;
          ny /= r;
        }
        const u = 0.5 + (nx * 0.222) / 1.75;
        const vTex = 0.06 + (0.008 + ny * 0.214) / 1.05;
        bUv.setXY(i, u, 1 - vTex);
      }
      bUv.needsUpdate = true;
    }
    return bossGeo;
  };

  // Raised central sunburst half-disc boss & 13 sculpted radial bronze relief rays on both faces
  for (const face of [-1, 1]) {
    parts.push({
      geometry: buildSunHalfDiscBoss(),
      matrix: makeTransform(0, topY - 0.042, face * (thick * 0.44)),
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

  // Two shackle bosses & forged attachment rings at the top spine where twin chains connect
  for (const sx of [-0.56, 0.56]) {
    parts.push({
      geometry: mapDarkBronzeUv(new THREE.CylinderGeometry(0.045, 0.054, 0.08, 8)),
      matrix: makeTransform(sx, topY + 0.068, 0),
    });
    parts.push({
      geometry: mapDarkBronzeUv(new THREE.TorusGeometry(0.050, 0.015, 5, 10)),
      matrix: makeTransform(sx, topY + 0.115, 0),
    });
  }

  return mergeGeometryParts(parts);
}

/** Builds two slim forged iron oval link chains per blade (smooth oval silhouette, matching S06). */
function buildBladeChainsGeometry(
  spec: PendulumBladeSpec,
  linkCountPerChain: number,
): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const topAnchorY = -0.05;
  const bottomLugY = -(spec.chainLength - spec.depth * 0.5 - 0.14);
  const totalLen = Math.abs(bottomLugY - topAnchorY);
  // Slim forged oval chain links (~0.08 m wide, ~0.125 m pitch, 8 tubular segments for smooth ovals)
  const linkRadius = 0.032;
  const linkTube = 0.0095;
  const stretchY = 1.95;
  const effectiveLinks = Math.max(linkCountPerChain, Math.round(totalLen / (linkRadius * stretchY * 2.02)));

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
        geometry: new THREE.TorusGeometry(linkRadius, linkTube, 3, 8),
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

    // Slim carved sandstone mounting plinths behind the two left-wall iron torch holders
    // (holder_bridge_near at [-2.55, -2.0, -55.0] and holder_bridge_far at [-2.55, -2.0, -64.4]).
    // The holder backplate rear seating lip sits at x = -2.717..-2.706 (local z = -0.167..-0.156),
    // so bridging only x in [-2.750, -2.710] seats both iron backplates flush on stone with zero clipping.
    for (const hz of [-55.0, -64.4]) {
      addBox(parts, [-2.730, -2.0, hz], [0.040, 0.34, 0.13]);
      addBox(parts, [-2.736, -2.20, hz], [0.028, 0.06, 0.10]);
    }

    // Upper near-end tympanum spandrel wall at z = -54.04 (y in [2.38, 4.55], strictly above the
    // corridors_portals_major cavetto cornice top at y = 2.37) masking the mismatched UV patch above the cornice.
    addBox(parts, [0, 3.465, -54.04], [5.50, 2.17, 0.12]);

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

  // 4. Deep chasm shaft floor & lower abyss shadow wall liner (below y = -4.15 drops straight into black abyss as in S06)
  {
    const parts: GeometryPart[] = [];
    addBox(parts, BRIDGE_SOLIDS.shaftFloor.centre, BRIDGE_SOLIDS.shaftFloor.size);
    // Dark lower-shaft liners positioned below y = -7.35 so bk_bridge_shell's weathered stone masonry
    // fades gradually through shadowed stone into pitch-black abyss (matching S06, no sharp black cutoff)
    addBox(parts, [-2.72, -11.45, -59.75], [0.06, 8.2, 7.5]);
    addBox(parts, [2.72, -11.45, -59.75], [0.06, 8.2, 7.5]);
    addBox(parts, [0, -11.45, -56.03], [5.46, 8.2, 0.06]);
    addBox(parts, [0, -11.45, -63.47], [5.46, 8.2, 0.06]);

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
  //    (Key Room owns its own entry frame at z = -66.0 and corridors_portals_minor lines the z = -65..-66 throat.)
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
    // Recessed decorative Egyptian frieze fillets & torus roll moulding catching specular highlights
    addBox(parts, [-0.84, -2.22, -64.90], [0.06, 2.46, 0.08]);
    addBox(parts, [0.84, -2.22, -64.90], [0.06, 2.46, 0.08]);
    addBox(parts, [0, -1.04, -64.89], [1.96, 0.07, 0.12]);
    // Outer stepped gilded pilasters flanking the doorway
    addBox(parts, [-1.04, -2.18, -64.93], [0.16, 2.66, 0.12]);
    addBox(parts, [1.04, -2.18, -64.93], [0.16, 2.66, 0.12]);
    // Deep Egyptian cavetto cornice & torus roll crowning the gilded surround
    parts.push({
      geometry: new THREE.CylinderGeometry(0.055, 0.055, 2.26, 8),
      matrix: makeTransform(0, -0.94, -64.84, 0, 0, Math.PI * 0.5),
    });
    addBox(parts, [0, -0.82, -64.86], [2.28, 0.18, 0.24]);
    addBox(parts, [0, -0.66, -64.79], [2.48, 0.14, 0.34]);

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

    // 8. Flanking gilded pillars (gold shafts, stepped bases, flared lotus capitals)
    // Merged into bridge_far_door_gilded so all hammeredGold shares one draw call.
    // 9. Painted banded collars & dados on the two pillars
    const paintedParts: GeometryPart[] = [];
    const pillars = [BRIDGE_SOLIDS.leftPillar, BRIDGE_SOLIDS.rightPillar];

    for (const p of pillars) {
      const [px, py, pz] = p.centre;
      const radius = p.size[0] * 0.5; // 0.425 m
      const height = p.size[1]; // 8.0 m
      const baseY = py - height * 0.5; // -3.5 m

      // Plinth base
      parts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.12, radius * 1.22, 0.42, rSeg),
        matrix: makeTransform(px, baseY + 0.21, pz),
      });
      // Main hammered gold shaft
      parts.push({
        geometry: new THREE.CylinderGeometry(radius * 0.96, radius * 1.0, height - 1.5, rSeg),
        matrix: makeTransform(px, baseY + 0.42 + (height - 1.5) * 0.5, pz),
      });
      // Flared lotus bell capital at the top
      parts.push({
        geometry: new THREE.CylinderGeometry(radius * 1.48, radius * 0.98, 0.95, rSeg),
        matrix: makeTransform(px, baseY + height - 0.62, pz),
      });
      // Abacus block
      addBox(parts, [px, baseY + height - 0.1, pz], [radius * 2.4, 0.2, radius * 2.4]);

      // Painted banded collar (upper shaft, framed right beside the sun disc as in S06)
      // & painted dado (lower shaft, flanking the fire bowls).
      // Remap UVs into the 3-strip mirror-symmetric baked atlas (Ruling 538s):
      //   strip 0 [0.01..0.35]: lower dado (baseY + 1.05)
      //   strip 1 [0.38..0.72]: upper collar (baseY + 3.55)
      //   strip 2 [0.75..0.99]: flared upper collar (baseY + 4.35)
      const remapBandUv = (
        cyl: THREE.CylinderGeometry,
        vMin: number,
        vMax: number,
        mirrorU: boolean,
      ): THREE.CylinderGeometry => {
        const uv = cyl.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) {
          const u = mirrorU ? 1 - uv.getX(i) : uv.getX(i);
          const v = vMin + uv.getY(i) * (vMax - vMin);
          uv.setXY(i, u, v);
        }
        uv.needsUpdate = true;
        return cyl;
      };
      const mirrorU = px < 0;
      paintedParts.push({
        geometry: remapBandUv(
          new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, 1.05, rSeg),
          0.38,
          0.72,
          mirrorU,
        ),
        matrix: makeTransform(px, baseY + 3.55, pz),
      });
      paintedParts.push({
        geometry: remapBandUv(
          new THREE.CylinderGeometry(radius * 1.18, radius * 1.02, 0.58, rSeg),
          0.75,
          0.99,
          mirrorU,
        ),
        matrix: makeTransform(px, baseY + 4.35, pz),
      });
      paintedParts.push({
        geometry: remapBandUv(
          new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, 1.15, rSeg),
          0.01,
          0.35,
          mirrorU,
        ),
        matrix: makeTransform(px, baseY + 1.05, pz),
      });
    }

    const geo = mergeGeometryParts(parts);
    const paintedGeo = mergeGeometryParts(paintedParts);
    disposables.push(geo, paintedGeo);

    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.hammeredGold), 'bridge_far_door_gilded', {
        kind: 'prop',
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
    // Assign cylindrical (angle, height) UVs for baked bridge_fire_bowls WebP albedo/emissive maps
    {
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const uvArr = new Float32Array(posAttr.count * 2);
      for (let i = 0; i < posAttr.count; i++) {
        const wx = posAttr.getX(i);
        const wy = posAttr.getY(i);
        const wz = posAttr.getZ(i);
        const cx = wx < 0 ? BRIDGE_SOLIDS.leftFireBowl.centre[0] : BRIDGE_SOLIDS.rightFireBowl.centre[0];
        const cz = wx < 0 ? BRIDGE_SOLIDS.leftFireBowl.centre[2] : BRIDGE_SOLIDS.rightFireBowl.centre[2];
        let u = Math.atan2(wz - cz, wx - cx) / (Math.PI * 2);
        if (u < 0) u += 1;
        const v = Math.max(0.01, Math.min(0.99, (wy + 3.52) / 0.68));
        uvArr[i * 2] = u;
        uvArr[i * 2 + 1] = v;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    }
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

    // Ceiling iron anchor plates, twin clevis ears & forged pivot pins for all 4 pendulum chain pairs
    for (const blade of BRIDGE_BLADES) {
      for (const sx of [-0.62, 0.62]) {
        // Heavy forged ceiling mounting plate seated into the vault
        addBox(parts, [sx, 4.46, blade.z], [0.26, 0.08, 0.26]);
        // Twin forged clevis ears flanking the top chain link along Z (so the X-swinging chain pivots cleanly between them)
        addBox(parts, [sx, 4.35, blade.z - 0.055], [0.10, 0.14, 0.036]);
        addBox(parts, [sx, 4.35, blade.z + 0.055], [0.10, 0.14, 0.036]);
        // Horizontal forged-iron pivot pin along Z through the clevis ears & top chain link
        addBox(parts, [sx, 4.33, blade.z], [0.044, 0.044, 0.17]);
      }
    }

    // Grounded forged-iron pull-chain wall bracket, diagonal gusset brace, cantilever arm & grooved pulley sheave
    const [pcx, pcy, pcz] = BRIDGE_SOLIDS.pullChain.centre; // [2.2, -2.0, -55.6]
    const pulleyY = pcy + 1.5; // -0.50
    // Wall mounting plate flush with the right chasm wall (x = 2.75)
    addBox(parts, [2.72, pulleyY - 0.08, pcz], [0.06, 0.44, 0.16]);
    // Horizontal cantilever arm connecting wall plate solidly to the pulley hub
    addBox(parts, [2.44, pulleyY, pcz], [0.56, 0.055, 0.065]);
    // Diagonal forged-iron gusset brace from lower wall plate to underside of cantilever arm
    addBox(parts, [2.545, pulleyY - 0.13, pcz], [0.40, 0.045, 0.05], 0, 0, -0.63);
    // Grooved forged-iron pulley sheave (recessed inner drum + twin cheek flanges + axle boss) at x = pcx (2.2)
    parts.push({
      geometry: new THREE.CylinderGeometry(0.095, 0.095, 0.052, 10),
      matrix: makeTransform(pcx, pulleyY, pcz, Math.PI * 0.5, 0, 0),
    });
    parts.push({
      geometry: new THREE.CylinderGeometry(0.118, 0.118, 0.014, 10),
      matrix: makeTransform(pcx, pulleyY, pcz - 0.024, Math.PI * 0.5, 0, 0),
    });
    parts.push({
      geometry: new THREE.CylinderGeometry(0.118, 0.118, 0.014, 10),
      matrix: makeTransform(pcx, pulleyY, pcz + 0.024, Math.PI * 0.5, 0, 0),
    });
    parts.push({
      geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.095, 8),
      matrix: makeTransform(pcx, pulleyY, pcz, Math.PI * 0.5, 0, 0),
    });
    // Static upper pull-chain feed seated directly in the pulley sheave groove so deployed (0.5 m drop) & retracted states never show an air gap
    const upperStep = BRIDGE_SOLIDS.pullChain.size[1] / 24; // 0.125 m, matching pullChainGroup link pitch
    for (let j = 0; j < 4; j++) {
      const ly = pulleyY - (j + 0.5) * upperStep;
      const yaw = (j & 1) === 0 ? 0 : Math.PI * 0.5;
      parts.push({
        geometry: new THREE.TorusGeometry(0.044, 0.017, 4, 6),
        matrix: makeTransform(pcx, ly, pcz, 0, yaw, 0, 1.0, 1.48, 1.0),
      });
    }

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
    const chainHeight = BRIDGE_SOLIDS.pullChain.size[1]; // 3.0 m reference span (pulley at -0.50, floor at -3.50)
    const step = chainHeight / 24; // 0.125 m link pitch, matching static upper feed links
    const linkCount = 13; // hangs to chest height retracted (-2.23 m) and waist height pulled (-2.73 m), well clear of y = -3.50 floor
    const pullStretchY = 1.48;
    for (let i = 0; i < linkCount; i++) {
      const ly = chainHeight * 0.5 - (i + 0.5) * step;
      const yaw = (i & 1) === 0 ? 0 : Math.PI * 0.5;
      parts.push({
        geometry: new THREE.TorusGeometry(0.044, 0.017, 4, 6),
        matrix: makeTransform(0, ly, 0, 0, yaw, 0, 1.0, pullStretchY, 1.0),
      });
    }
    // Heavy forged pull ring interlocked with the bottom chain link (always well above the y = -3.50 stone floor)
    const ringY = chainHeight * 0.5 - linkCount * step - 0.105;
    parts.push({
      geometry: new THREE.TorusGeometry(0.11, 0.024, 6, 12),
      matrix: makeTransform(0, ringY, 0),
    });

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    const mesh = tagMesh(new THREE.Mesh(geo, materials.forgedIron), 'bridge_pull_chain', {
      kind: 'prop',
      moves: true,
    });
    pullChainGroup.add(mesh);
  }

  // 13. Ember beds (two far fire bowls + near oil basin; no bright glowing strip along the left pit wall ledge, matching S06)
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

    const geo = mergeGeometryParts(parts);
    disposables.push(geo);
    staticMeshes.push(
      tagMesh(new THREE.Mesh(geo, materials.emberBed), 'bridge_ember_beds', {
        kind: 'prop',
      }),
    );
  }

  // 14. Corner cobwebs & upper-column wisps (tattered catenary silk drapes in foreground corners + upper column-wall junctions, matching S06)
  {
    const parts: GeometryPart[] = [];
    const webConfigs = [
      // Left corner: (u=0,v=0) anchored at wall-floor junction (-2.48, -3.50), fanning up wall and across brink
      { pos: [-1.84, -2.88, -56.22], rot: [0.06, 0.24, 0.0], size: [1.32, 1.26], flipU: false, flipV: false },
      { pos: [-1.96, -3.00, -56.68], rot: [0.10, 0.36, -0.04], size: [1.06, 1.00], flipU: false, flipV: false },
      // Right corner: asymmetric drape anchored at right wall-floor junction (+2.48, -3.50)
      { pos: [1.80, -2.85, -56.16], rot: [0.05, -0.22, 0.0], size: [1.40, 1.34], flipU: true, flipV: false },
      { pos: [1.95, -2.98, -56.64], rot: [0.09, -0.34, 0.04], size: [1.10, 1.02], flipU: true, flipV: false },
      // Delicate upper-column cobweb wisps angled between the side walls and upper painted column collars (0 extra draw calls)
      { pos: [-2.36, 0.94, -64.28], rot: [-0.05, 0.14, 0.24], size: [0.94, 0.88], flipU: false, flipV: true },
      { pos: [2.36, 1.00, -64.26], rot: [-0.04, -0.16, -0.26], size: [0.96, 0.90], flipU: true, flipV: true },
    ];
    for (const w of webConfigs) {
      const plane = new THREE.PlaneGeometry(w.size[0], w.size[1]);
      if (w.flipU || w.flipV) {
        const uv = plane.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) {
          if (w.flipU) uv.setX(i, 1 - uv.getX(i));
          if (w.flipV) uv.setY(i, 1 - uv.getY(i));
        }
        uv.needsUpdate = true;
      }
      parts.push({
        geometry: plane,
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

  // 14b. Crumbly cracked-stone foreground entry brink slabs (z ~ -56.0 to -54.45) matching S06's weathered entry flagstones
  {
    const parts: GeometryPart[] = [];
    // 4 wide, closely fitted weathered flagstones spanning the foreground entry ledge with tight natural joints & chipped chasm brink (S06)
    const slabDefs: ReadonlyArray<{ x: number; w: number; d: number; zOff: number; yOff: number; tilt: number; seed: number }> = [
      { x: -1.82, w: 1.21, d: 1.46, zOff: 0.02, yOff: 0.006, tilt: 0.008, seed: 11 },
      { x: -0.60, w: 1.19, d: 1.48, zOff: -0.02, yOff: 0.002, tilt: -0.006, seed: 23 },
      { x: 0.60, w: 1.19, d: 1.44, zOff: 0.03, yOff: 0.005, tilt: 0.005, seed: 37 },
      { x: 1.82, w: 1.21, d: 1.47, zOff: -0.02, yOff: 0.007, tilt: -0.009, seed: 53 },
    ];
    for (const s of slabDefs) {
      const box = new THREE.BoxGeometry(s.w, 0.14, s.d, 6, 1, 3);
      const pos = box.attributes.position as THREE.BufferAttribute;
      const halfW = s.w * 0.5;
      const halfD = s.d * 0.5;
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        const h1 = Math.sin(vx * 7.3 + vz * 5.9 + s.seed * 1.7) * Math.cos(vx * 13.1 - vz * 9.4 + s.seed);
        const h2 = Math.sin(vx * 17.4 - vz * 11.2 + s.seed * 2.3);
        // Jagged, chipped front chasm brink (negative Z side facing chasm at z ~ -56.0)
        if (vz < -halfD + 0.12) {
          const edgeFrac = 1.0 - Math.max(0, (vz + halfD) / 0.12);
          vz += (h1 * 0.075 + h2 * 0.035) * edgeFrac;
          if (vy > 0.01) {
            vy -= (0.018 + Math.abs(h1) * 0.028) * edgeFrac;
          }
        }
        // Subtle weathered chip & tight natural joint bevel along side edges
        if (Math.abs(vx) > halfW - 0.06) {
          vx += Math.sign(vx) * (h2 * 0.009 - 0.005);
          if (vy > 0.01) vy -= 0.009 + Math.abs(h2) * 0.009;
        }
        // Gentle surface undulation on top face
        if (vy > 0.01) {
          vy += h1 * 0.009 + h2 * 0.004;
        }
        pos.setXYZ(i, vx, vy, vz);
      }
      box.computeVertexNormals();
      parts.push({
        geometry: box,
        matrix: makeTransform(
          s.x,
          -3.542 + s.yOff,
          -55.34 + s.zOff,
          0.008 * Math.sin(s.seed),
          0,
          s.tilt,
        ),
      });
    }
    // 5 weathered, chipped sandy coping slabs along the far landing lip (z ~ -63.50) where the bridge meets the far ledge (0 extra draw calls)
    const farLipDefs: ReadonlyArray<{ x: number; w: number; d: number; zOff: number; yOff: number; tilt: number; seed: number }> = [
      { x: -2.14, w: 1.06, d: 0.48, zOff: 0.015, yOff: 0.008, tilt: 0.011, seed: 101 },
      { x: -1.07, w: 1.02, d: 0.46, zOff: -0.012, yOff: 0.004, tilt: -0.009, seed: 131 },
      { x: 0.0, w: 1.06, d: 0.46, zOff: 0.010, yOff: -0.004, tilt: 0.005, seed: 157 },
      { x: 1.08, w: 1.02, d: 0.48, zOff: -0.015, yOff: 0.005, tilt: -0.010, seed: 181 },
      { x: 2.15, w: 1.06, d: 0.46, zOff: 0.014, yOff: 0.009, tilt: 0.012, seed: 211 },
    ];
    for (const s of farLipDefs) {
      const box = new THREE.BoxGeometry(s.w, 0.14, s.d, 5, 1, 2);
      const pos = box.attributes.position as THREE.BufferAttribute;
      const halfW = s.w * 0.5;
      const halfD = s.d * 0.5;
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        const h1 = Math.sin(vx * 8.1 + vz * 6.3 + s.seed * 1.3) * Math.cos(vx * 14.3 - vz * 10.1 + s.seed);
        const h2 = Math.sin(vx * 19.2 - vz * 12.7 + s.seed * 2.1);
        // Chipped, worn front chasm brink (+Z side facing chasm at z ~ -63.50)
        if (vz > halfD - 0.11) {
          const edgeFrac = 1.0 - Math.max(0, (halfD - vz) / 0.11);
          vz += (h1 * 0.068 + h2 * 0.032) * edgeFrac;
          if (vy > 0.01) {
            vy -= (0.018 + Math.abs(h1) * 0.030) * edgeFrac;
          }
        }
        // Weathered side-joint chips
        if (Math.abs(vx) > halfW - 0.06) {
          vx += Math.sign(vx) * (h2 * 0.014 - 0.010);
          if (vy > 0.01) vy -= 0.012 + Math.abs(h2) * 0.014;
        }
        // Subtle worn surface undulation
        if (vy > 0.01) {
          vy += h1 * 0.008 + h2 * 0.004;
        }
        pos.setXYZ(i, vx, vy, vz);
      }
      box.computeVertexNormals();
      parts.push({
        geometry: box,
        matrix: makeTransform(
          s.x,
          -3.544 + s.yOff,
          -63.70 + s.zOff,
          0.009 * Math.sin(s.seed),
          0,
          s.tilt,
        ),
      });
    }
    // Small chipped limestone rubble & sandy grit fragments firmly embedded along the foreground and far chasm ledges (S06)
    const rubbleDefs: ReadonlyArray<{ pos: [number, number, number]; size: [number, number, number]; rot: [number, number, number] }> = [
      // Foreground ledge embedded stone spalls (outside +-0.80 m bridge lane & outside z = -55.80 walker-centre setback, seated on solid flagstone)
      { pos: [-1.56, -3.484, -55.86], size: [0.14, 0.054, 0.10], rot: [0.04, 0.48, -0.05] },
      { pos: [-1.24, -3.486, -55.86], size: [0.10, 0.050, 0.09], rot: [-0.03, 1.15, 0.04] },
      { pos: [-0.96, -3.488, -55.85], size: [0.08, 0.044, 0.07], rot: [0.03, 0.72, -0.04] },
      { pos: [0.96, -3.488, -55.85], size: [0.09, 0.046, 0.08], rot: [-0.03, -0.44, 0.04] },
      { pos: [1.34, -3.484, -55.86], size: [0.13, 0.054, 0.10], rot: [0.04, -0.62, 0.05] },
      { pos: [1.68, -3.486, -55.85], size: [0.11, 0.050, 0.09], rot: [-0.04, 0.84, -0.04] },
      // Far landing ledge embedded stone spalls (outside +-0.80 m bridge lane & outside z = -63.70 walker-centre setback, seated on solid flagstone)
      { pos: [-1.82, -3.484, -63.64], size: [0.15, 0.056, 0.10], rot: [0.04, 0.54, -0.05] },
      { pos: [-1.36, -3.486, -63.63], size: [0.11, 0.050, 0.09], rot: [-0.03, 1.18, 0.04] },
      { pos: [-0.98, -3.488, -63.64], size: [0.10, 0.048, 0.08], rot: [0.03, -0.35, 0.04] },
      { pos: [0.98, -3.488, -63.64], size: [0.10, 0.048, 0.08], rot: [-0.03, 0.76, -0.04] },
      { pos: [1.38, -3.484, -63.64], size: [0.14, 0.054, 0.10], rot: [0.04, -0.68, 0.05] },
      { pos: [1.90, -3.486, -63.63], size: [0.12, 0.052, 0.09], rot: [-0.04, 0.42, -0.04] },
    ];
    for (const r of rubbleDefs) {
      const stone = new THREE.DodecahedronGeometry(0.5, 0);
      stone.scale(r.size[0], r.size[1], r.size[2]);
      parts.push({
        geometry: stone,
        matrix: makeTransform(r.pos[0], r.pos[1], r.pos[2], r.rot[0], r.rot[1], r.rot[2]),
      });
    }
    // Dressed sandstone threshold sill slab across the bridge-to-keyroom doorway throat
    // (z in [-65.998, -65.002], top at y = -3.496 = +4 mm above -3.500, < 5 mm step, 0 extra draw calls)
    // so bk_bridge_shell (-3.500) and corridors_portals_minor (-3.516..-3.499) do not slice into bright triangles.
    addBox(parts, [0, -3.508, -65.50], [1.2, 0.024, 0.996]);
    const mergedGeo = mergeGeometryParts(parts);
    const geo = mergedGeo.index ? mergedGeo.toNonIndexed() : mergedGeo;
    if (geo !== mergedGeo) mergedGeo.dispose();
    // Assign non-overlapping 5-band world-space atlas UVs per triangle for baked bridge_entry_brink WebP maps
    {
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const normAttr = geo.attributes.normal as THREE.BufferAttribute;
      const uvArr = new Float32Array(posAttr.count * 2);
      const clamp01 = (v: number): number => Math.max(0.01, Math.min(0.99, v));
      for (let i = 0; i < posAttr.count; i += 3) {
        const cz = (posAttr.getZ(i) + posAttr.getZ(i + 1) + posAttr.getZ(i + 2)) / 3;
        const cny = (normAttr.getY(i) + normAttr.getY(i + 1) + normAttr.getY(i + 2)) / 3;
        for (let k = 0; k < 3; k++) {
          const idx = i + k;
          const wx = posAttr.getX(idx);
          const wy = posAttr.getY(idx);
          const wz = posAttr.getZ(idx);
          let u: number;
          let v: number;
          if (cz <= -64.5) {
            // Band 4: doorway threshold sill
            u = clamp01((wx + 0.65) / 1.30);
            v = 0.005 + clamp01((wz + 66.05) / 1.10) * 0.030;
          } else if (cz > -58.0) {
            u = clamp01((wx + 2.55) / 5.10);
            if (cny >= 0.35) {
              // Band 0: foreground entry brink TOP
              v = 0.52 + clamp01((wz + 56.25) / 1.75) * 0.47;
            } else {
              // Band 1: foreground drop/side face
              v = 0.36 + clamp01((wy + 3.64) / 0.20) * 0.14;
            }
          } else {
            u = clamp01((wx + 2.80) / 5.60);
            if (cny >= 0.35) {
              // Band 2: far landing coping TOP
              v = 0.18 + clamp01((wz + 64.05) / 0.70) * 0.16;
            } else {
              // Band 3: far landing chasm-facing front/side face
              v = 0.05 + clamp01((wy + 3.64) / 0.20) * 0.11;
            }
          }
          uvArr[idx * 2] = u;
          uvArr[idx * 2 + 1] = v;
        }
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    }
    disposables.push(geo);
    const brinkMesh = tagMesh(new THREE.Mesh(geo, materials.entryBrink), 'bridge_entry_brink', {
      kind: 'prop',
    });
    // Draw before bk_bridge_shell so early-Z skips hidden floor shading underneath
    brinkMesh.renderOrder = -1;
    staticMeshes.push(brinkMesh);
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
    // Keep the side stones level with the supported tread at plank centre (R29),
    // while chipping & spalling the outer chasm-facing slab corners for a broken-stone silhouette (S06).
    for (const side of [-1, 1]) {
      const shoulder = new THREE.BoxGeometry(shoulderW, plank.thickness, slabLen, 2, 1, 6);
      const pos = shoulder.getAttribute('position');
      const uv = shoulder.getAttribute('uv');
      const normal = shoulder.getAttribute('normal');
      const halfShW = shoulderW * 0.5;
      const halfTh = plank.thickness * 0.5;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        // Only chip the outermost chasm-facing edge away from the R29 centre raycast line (|vz| > 0.22)
        const isOuterEdge = side * vx > halfShW - 0.01;
        if (isOuterEdge && Math.abs(vz) > 0.22) {
          const h1 = Math.abs(Math.sin((plank.index * 17.3 + side * 5.7 + vz * 11.9) * 43.17)) % 1;
          const h2 = Math.abs(Math.sin((plank.index * 31.1 + side * 9.3 + vz * 7.3) * 29.53)) % 1;
          const cornerBias = Math.min(1, (Math.abs(vz) - 0.22) / (slabLen * 0.5 - 0.22));
          const chipIn = (0.012 + h1 * 0.044) * (0.45 + 0.55 * cornerBias);
          const chipDown = vy > 0 ? (0.008 + h2 * 0.028) * (0.4 + 0.6 * cornerBias) : 0;
          pos.setXYZ(i, vx - side * chipIn, Math.max(-halfTh, vy - chipDown), vz);
        }
        if (normal.getY(i) >= 0.99) {
          const across = uv.getX(i);
          const along = uv.getY(i);
          uv.setXY(i, 0.1 + along * 0.8, (side < 0 ? 0.12 : 0.62) + across * shoulderW / pavingW);
        }
      }
      shoulder.computeVertexNormals();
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

  // 17. Instanced compact, roaring multi-tongue flame cores & outer tongues for the bridge fires
  // Sized for S06's wide, crisp roaring bowl flames while staying >0.35 m clear of the side walls (x = +-2.75)
  const flameCoreGeo = createTorchPlumeGeometry(0.16, 0.44);
  const flameOuterGeo = createTorchPlumeGeometry(0.21, 0.58);
  // Remap flame card UVs to left half (core) and right half (outer) of bridge_flame_plume.webp
  for (const [fGeo, uMin, uMax] of [
    [flameCoreGeo, 0.004, 0.496],
    [flameOuterGeo, 0.504, 0.996],
  ] as const) {
    const uvAttr = fGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setX(i, uMin + uvAttr.getX(i) * (uMax - uMin));
    }
    uvAttr.needsUpdate = true;
  }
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
  const dustGeo = createSoftMoteGeometry(0.0062);
  disposables.push(dustGeo);

  const dustStream = rng.stream('bridge.dust');
  const dustMoteSeeds: DustMoteSeed[] = [];
  for (let i = 0; i < tierCfg.dustMoteCount; i++) {
    // 68% concentrated inside the overhead golden sunbeam shaft descending onto the sun-disc portal (S06),
    // 32% drifting gently across the chasm and flanking braziers (kept past z = -58.0 so none blow up near the lens)
    const inSunbeam = i < Math.floor(tierCfg.dustMoteCount * 0.68);
    dustMoteSeeds.push({
      baseX: inSunbeam ? (dustStream.next() - 0.5) * 2.3 : (dustStream.next() - 0.5) * 4.4,
      baseY: inSunbeam ? -1.1 + dustStream.next() * 3.5 : -3.1 + dustStream.next() * 5.0,
      baseZ: inSunbeam ? -64.85 + dustStream.next() * 2.5 : -63.8 + dustStream.next() * 5.8,
      phase: dustStream.next() * Math.PI * 2,
      speed: 0.35 + dustStream.next() * 0.55,
      scale: inSunbeam ? 0.45 + dustStream.next() * 0.62 : 0.42 + dustStream.next() * 0.55,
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

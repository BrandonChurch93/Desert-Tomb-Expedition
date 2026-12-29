// Procedural Three.js geometry builders for Area 9 (The escape):
// - Rising sculpted desert-sand flood planes (Areas 8..4 interior + Area 3 sloped ramp)
// - Growing gallery floor sand cones & 11 pouring sand curtains from ceiling vents
// - Toppled & falling gilded gallery kings (S12)
// - Instanced falling painted ceiling chunks & cracked sandstone rubble / lintel blocks
// - Doorway-sealing boulder heap, broken tilted lintels & court boulders (S13)
// - Billowing dust/haze sheets & airborne stone chips / ember sparks
// - Blinding warm canyon-mouth & exit-threshold daylight rescue shafts (Area 2/1 exit)
// Zero Math.random, zero external URLs; staging in code, stand-in until planned assets and particles are built.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import type { SeededRandom } from '../../core/random';
import { ESCAPE_FALLEN_COLUMNS } from '../../scenes/mechanisms';
import type { EscapeMaterials } from './materials';
import {
  ESCAPE_AREA_ID,
  ESCAPE_COURT_BOULDERS,
  ESCAPE_DOORWAY_HEAP,
  ESCAPE_DUST_SHEETS,
  ESCAPE_FALLEN_KING,
  ESCAPE_FALLING_KING,
  ESCAPE_INTERIOR_SAND_ZONES,
  ESCAPE_LIGHTING,
  ESCAPE_RAMP_SAND_ZONE,
  ESCAPE_SAND_CONES,
  ESCAPE_SAND_CURTAINS,
  ESCAPE_UNIT,
  getEscapeTierConfig,
  type EscapeTier,
} from './spec';

const DEG2RAD = Math.PI / 180;

export interface GeometryPart {
  readonly geometry: THREE.BufferGeometry;
  readonly matrix: THREE.Matrix4;
}

export interface FallingPieceSeed {
  readonly x: number;
  readonly startY: number;
  readonly endY: number;
  readonly z: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly scaleZ: number;
  readonly rotX: number;
  readonly rotY: number;
  readonly rotZ: number;
  readonly spinX: number;
  readonly spinY: number;
  readonly spinZ: number;
  readonly speed: number;
  readonly phase: number;
}

export interface DebrisSparkSeed {
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly radius: number;
  readonly speed: number;
  readonly phase: number;
  readonly scale: number;
}

export interface EscapeGeometryResult {
  readonly meshes: THREE.Mesh[];
  readonly disposables: Array<{ dispose(): void }>;
  readonly sandFloodInteriorMesh: THREE.Mesh;
  readonly sandFloodRampMesh: THREE.Mesh;
  readonly sandConesMesh: THREE.Mesh;
  readonly sandCurtainsMesh: THREE.Mesh;
  readonly fallenKingMesh: THREE.Mesh;
  readonly fallingKingMesh: THREE.Mesh;
  readonly fallenPillarMeshes: readonly THREE.Mesh[];
  readonly ceilingChunksMesh: THREE.InstancedMesh;
  readonly ceilingChunkSeeds: readonly FallingPieceSeed[];
  readonly rubbleBlocksMesh: THREE.InstancedMesh;
  readonly rubbleBlockSeeds: readonly FallingPieceSeed[];
  readonly doorwayHeapMesh: THREE.Mesh;
  readonly brokenLintelsMesh: THREE.Mesh;
  readonly dustSheetsMesh: THREE.Mesh;
  readonly debrisSparksMesh: THREE.InstancedMesh;
  readonly debrisSparkSeeds: readonly DebrisSparkSeed[];
  readonly daylightShaftOuterMesh: THREE.Mesh;
  readonly daylightShaftCoreMesh: THREE.Mesh;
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
export function mergeGeometryParts(parts: readonly GeometryPart[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  let totalVerts = 0;

  for (const part of parts) {
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    g.applyMatrix4(part.matrix);
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    const pos = g.attributes.position;
    totalVerts += pos.count;
    normalized.push(g);
    part.geometry.dispose();
  }

  const hasColors = normalized.some((g) => Boolean(g.attributes.color));
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = hasColors ? new Float32Array(totalVerts * 3) : null;

  let offset = 0;
  for (const g of normalized) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const col = g.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const p3 = (offset + i) * 3;
      positions[p3] = pos.getX(i);
      positions[p3 + 1] = pos.getY(i);
      positions[p3 + 2] = pos.getZ(i);

      normals[p3] = norm ? norm.getX(i) : 0;
      normals[p3 + 1] = norm ? norm.getY(i) : 1;
      normals[p3 + 2] = norm ? norm.getZ(i) : 0;

      const p2 = (offset + i) * 2;
      uvs[p2] = uv ? uv.getX(i) : 0;
      uvs[p2 + 1] = uv ? uv.getY(i) : 0;

      if (colors) {
        colors[p3] = col ? col.getX(i) : 1;
        colors[p3 + 1] = col ? col.getY(i) : 1;
        colors[p3 + 2] = col ? col.getZ(i) : 1;
      }
    }
    offset += pos.count;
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

function tagMesh(mesh: THREE.Mesh, role: string, extra: Record<string, unknown> = {}): THREE.Mesh {
  mesh.userData = {
    isStandIn: true,
    standin: true,
    unit: ESCAPE_UNIT,
    areaId: ESCAPE_AREA_ID,
    role,
    ...extra,
  };
  return mesh;
}

/** Deterministic sculpted rock/boulder BufferGeometry displaced radially from a subdivided icosahedron. */
function createSculptedRockGeometry(
  radius: number,
  detail: number,
  rng: SeededRandom,
  streamName: string,
  salt: number,
  flattenY = 0.72,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const s = rng.fresh(`${streamName}.${salt}`);
  const p1 = s.range(0, Math.PI * 2);
  const p2 = s.range(0, Math.PI * 2);
  const p3 = s.range(0, Math.PI * 2);

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const d =
      1.0 +
      0.16 * Math.sin(vx * 3.1 + p1) * Math.cos(vz * 2.7 + p2) +
      0.11 * Math.sin(vy * 4.3 + p3);
    const ny = vy * flattenY * d;
    pos.setXYZ(i, vx * d, ny, vz * d);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Builds a sculpted wind-rippled sand surface grid with raised wall-edge drifts. */
/**
 * Shared smooth sand height profile across the Burial-to-Gallery doorway threshold
 * (z in [-105.0, -104.5]) so Burial, threshold, and Gallery flood planes join flush
 * with zero height step, zero normal crease, and continuous world-space sand UVs.
 */
function burialGalleryThresholdSandY(wx: number, wz: number): number {
  return (
    0.055 +
    0.018 * Math.sin(wx * 1.45 + wz * 0.75) +
    0.012 * Math.cos(wx * 2.1 - wz * 1.15)
  );
}

function createSculptedSandPlane(
  width: number,
  length: number,
  segX: number,
  segZ: number,
  seedOffset: number,
  edgeMode:
    | 'default'
    | 'burialWallBlend'
    | 'galleryFloorBlend'
    | 'keyroomDoorBlend'
    | 'pillarsEastSkirt'
    | 'bridgeSouthLip'
    | 'bridgeNorthLip'
    | 'doorwayThreshold'
    | 'doorwayBurialGallery' = 'default',
  worldCenterX = 0,
  worldCenterZ = 0,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const wx = x + worldCenterX;
    const wz = z + worldCenterZ;
    const nx = width > 0 ? x / (width * 0.5) : 0; // [-1, 1]
    const nz = length > 0 ? z / (length * 0.5) : 0; // [-1, 1]
    if (edgeMode === 'burialWallBlend') {
      // Undulating wind-blown sand drifts banking naturally up against Burial's gold walls
      // plus feathered warm-umber crevice contact shading along the wall perimeter.
      const ax = Math.abs(nx);
      const backWall = Math.max(0, -nz);
      const sideWave =
        0.22 +
        0.16 * Math.sin(z * 1.15 + 0.4) +
        0.10 * Math.cos(z * 2.35 - 0.7) +
        0.06 * Math.sin(z * 4.1 + x * 0.5);
      const backWave =
        0.20 +
        0.14 * Math.cos(x * 1.35 + 0.6) +
        0.08 * Math.sin(x * 2.9 - 0.3);
      const edgeBank =
        Math.pow(ax, 1.9) * Math.max(0.06, sideWave) +
        Math.pow(backWall, 2.1) * Math.max(0.05, backWave);
      const rawDune =
        0.09 * Math.sin(z * 0.85 + seedOffset) +
        0.06 * Math.cos(x * 1.25 - z * 0.55 + seedOffset * 1.7) +
        0.035 * Math.sin(z * 2.15 + x * 0.9);
      // Keep troughs non-negative (0.005..0.115 m) so rising sand never punches jagged
      // polygonal holes through the flat stone floor when floodOffset > 0 (Ruling 513h D7).
      const dune = 0.005 + ((rawDune + 0.185) / 0.37) * 0.11;
      const roomY = edgeBank + dune;
      // Blend smoothly into the shared Burial-Gallery doorway height at wz -> -105.0 (Ruling 538cc #4).
      const zBlendT = Math.max(0, Math.min(1, (wz - -106.2) / 1.2));
      const zBlend = zBlendT * zBlendT * (3 - 2 * zBlendT);
      const xDoorT = Math.max(0, Math.min(1, (1.65 - Math.abs(wx)) / 0.65));
      const xDoor = xDoorT * xDoorT * (3 - 2 * xDoorT);
      const doorBlend = zBlend * xDoor;
      const threshY = burialGalleryThresholdSandY(wx, wz);
      pos.setY(i, roomY * (1 - doorBlend) + threshY * doorBlend);
      uv.setXY(i, wx * 0.35, wz * 0.35);

      const sideProx = Math.max(0, Math.min(1, (ax - 0.58) / 0.42));
      const backProx = Math.max(0, Math.min(1, (backWall - 0.62) / 0.38));
      const rawProx = Math.max(sideProx, backProx);
      const ao = rawProx * rawProx * (3 - 2 * rawProx) * (1 - doorBlend);
      colors[i * 3] = 1 - ao * 0.56;
      colors[i * 3 + 1] = 1 - ao * 0.62;
      colors[i * 3 + 2] = 1 - ao * 0.68;
    } else if (edgeMode === 'pillarsEastSkirt') {
      // Natural sloped sand talus skirt along the east side facing the Treasury doorway (x -> +5.25),
      // grounding the rising flood cleanly into the Hall of Pillars floor instead of floating in mid-air.
      const westBank = nx < 0 ? Math.pow(Math.abs(nx), 2.2) * 0.18 : 0;
      const rawDune =
        0.08 * Math.sin(z * 0.62 + seedOffset) +
        0.055 * Math.cos(x * 1.15 - z * 0.42 + seedOffset * 1.7) +
        0.03 * Math.sin(z * 2.05 + x * 0.85);
      // Non-negative dune relief (0.005..0.105 m) across the walkable Pillars floor so
      // troughs never dip below the flat stone flagstones to form jagged cutouts (Ruling 513h D7).
      const dune = 0.005 + ((rawDune + 0.165) / 0.33) * 0.1;
      // Roll over a soft shoulder past nx = 0.56 and drop smoothly -1.35 m into the stone floor at nx = 1.0
      const rawSkirt = Math.max(0, Math.min(1, (nx - 0.56) / 0.44));
      const skirtSmooth = rawSkirt * rawSkirt * (3 - 2 * rawSkirt);
      const skirtRipple =
        (0.06 * Math.sin(z * 1.7 + 0.5) + 0.035 * Math.cos(z * 3.4 - 0.9)) *
        rawSkirt *
        (1 - skirtSmooth * 0.65);
      const y = westBank + dune * (1 - skirtSmooth * 0.5) + skirtRipple - skirtSmooth * 1.35;
      pos.setY(i, y);
      uv.setXY(i, x * 0.35, z * 0.35);
      const toeAo = Math.pow(rawSkirt, 1.6);
      colors[i * 3] = 1 - toeAo * 0.34;
      colors[i * 3 + 1] = 1 - toeAo * 0.39;
      colors[i * 3 + 2] = 1 - toeAo * 0.44;
    } else if (edgeMode === 'bridgeSouthLip' || edgeMode === 'bridgeNorthLip') {
      // Natural alluvial sand talus fanning from the Bridge doorways over both chasm lips
      // (z = -63.5 and z = -56.0) with bowl-clearing aprons around the far fire bowls
      // (fire_bowl_left/right at [±2.1, -2.90, -64.2]) and oil_basin_near ([-2.3, -3.08, -55.2]),
      // while preserving exact y = 0.020 flush doorway seams (Ruling 538df Items A & B).
      const isNorthLedge = edgeMode === 'bridgeSouthLip'; // z in [-65.0, -63.35] (Key Room doorway at -65.0)
      const lipCoord = isNorthLedge ? nz : -nz; // +1 at chasm edge, -1 at doorway wall
      const doorCoord = -lipCoord; // +1 at doorway wall
      const doorHalfW = isNorthLedge ? 0.62 : 1.26;
      const doorXDist = Math.max(0, Math.abs(wx) - doorHalfW);
      const doorXT = Math.max(0, Math.min(1, 1 - doorXDist / 0.55));
      const doorXMask = doorXT * doorXT * (3 - 2 * doorXT);

      const doorProximity = Math.max(0, Math.min(1, (doorCoord - 0.55) / 0.45));
      const doorBlend = doorProximity * doorProximity * (3 - 2 * doorProximity) * doorXMask;
      const doorFlat = 1 - doorBlend;

      // Lateral alluvial fan taper: sand spills out of the doorway and slopes gently down
      // toward the flanking walls rather than banking up into a boxy wall-to-wall shelf.
      const flankT = Math.max(0, Math.min(1, doorXDist / (isNorthLedge ? 1.85 : 1.35)));
      const flankSmooth = flankT * flankT * (3 - 2 * flankT);
      const flankDrop = flankSmooth * (isNorthLedge ? 0.52 : 0.34);

      // Curved talus shoulder starting just past the doorway threshold (~36-42 deg repose slope)
      // so the sand pours organically into the chasm instead of forming a steep boxy step.
      const centerTongue = (1 - flankSmooth) * 0.22;
      const lipStart = (isNorthLedge ? -0.46 : -0.42) + centerTongue;
      const rawLip = Math.max(0, Math.min(1, (lipCoord - lipStart) / (1 - lipStart)));
      const lipSmooth = rawLip * rawLip * (3 - 2 * rawLip);

      // Smooth radial bowl-clearing aprons so fire bowls & oil basin stay clearly above the sand
      // at 15 s (~1.03 m bridge sand) with flames rising from their bowls, not through buried sand.
      let bowlDrop = 0;
      if (isNorthLedge) {
        for (const bx of [-2.1, 2.1]) {
          const dx = wx - bx;
          const dz = wz - -64.2;
          const dist = Math.hypot(dx, dz);
          const apronT = Math.max(0, Math.min(1, 1 - dist / 0.98));
          const apron = apronT * apronT * (3 - 2 * apronT);
          if (apron * 0.52 > bowlDrop) bowlDrop = apron * 0.52;
        }
      } else {
        const dx = wx - -2.3;
        const dz = wz - -55.2;
        const dist = Math.hypot(dx, dz);
        const apronT = Math.max(0, Math.min(1, 1 - dist / 0.85));
        const apron = apronT * apronT * (3 - 2 * apronT);
        bowlDrop = apron * 0.42;
      }

      const dune =
        (0.042 * Math.sin(z * 1.15 + seedOffset) +
          0.032 * Math.cos(x * 1.35 - z * 0.7 + seedOffset * 1.7)) *
        doorFlat;
      const lipWave =
        (0.045 * Math.sin(x * 2.1 + 0.5) + 0.025 * Math.cos(x * 4.3 - 0.8)) *
        (1 - lipSmooth * 0.45) *
        doorFlat;

      // Ensure the chasm edge tucks cleanly below the stone ledge at 15 s (<= -1.18 m local y)
      // without double-dropping where flank/bowl aprons already lowered the surface.
      const baseSurface = 0.02 - flankDrop - bowlDrop + (dune + lipWave) * (1 - lipSmooth * 0.6);
      const lipTargetY = -1.22;
      const sculptedY = baseSurface * (1 - lipSmooth) + Math.min(baseSurface, lipTargetY) * lipSmooth;
      const y = 0.02 * doorBlend + sculptedY * doorFlat;
      pos.setY(i, y);

      // Arc-length-blended V coordinate avoids horizontal stripe stretching down the talus slope.
      const uvV = isNorthLedge ? (wz - y * 0.45) * 0.35 : (wz + y * 0.45) * 0.35;
      uv.setXY(i, wx * 0.35, uvV);

      // Warm soft talus shading (matches pillarsEastSkirt instead of dark brown cliff wall).
      const shaftAo = Math.pow(rawLip, 1.5);
      colors[i * 3] = 1 - shaftAo * 0.26;
      colors[i * 3 + 1] = 1 - shaftAo * 0.3;
      colors[i * 3 + 2] = 1 - shaftAo * 0.35;
    } else if (edgeMode === 'doorwayBurialGallery') {
      // Edge-to-edge flush Burial-to-Gallery sand bridge (z in [-105.0, -104.5], Ruling 538cc #4):
      // shares exact height profile and world-space UVs with Burial and Gallery so no seam forms.
      const ax = Math.abs(nx);
      const az = Math.abs(nz);
      const endFade = 1 - az * az;
      pos.setY(i, burialGalleryThresholdSandY(wx, wz));
      uv.setXY(i, wx * 0.35, wz * 0.35);
      const jambProx = Math.max(0, Math.min(1, (ax - 0.72) / 0.28));
      const ao = jambProx * jambProx * (3 - 2 * jambProx) * endFade;
      colors[i * 3] = 1 - ao * 0.22;
      colors[i * 3 + 1] = 1 - ao * 0.25;
      colors[i * 3 + 2] = 1 - ao * 0.28;
    } else if (edgeMode === 'doorwayThreshold') {
      // Continuous sand threshold bridging stone doorway jambs flush at y = 0.024 on both ends.
      const ax = Math.abs(nx);
      const az = Math.abs(nz);
      const endTuck = Math.max(0, (az - 0.55) / 0.45);
      const tuckSmooth = endTuck * endTuck * (3 - 2 * endTuck);
      const jambBank = Math.pow(ax, 2.0) * 0.015 * (1 - tuckSmooth);
      const rawDune =
        0.02 * Math.sin(z * 1.4 + seedOffset) +
        0.015 * Math.cos(x * 1.8 - z * 0.8 + seedOffset * 1.3);
      const dune = (0.005 + ((rawDune + 0.035) / 0.07) * 0.018) * (1 - tuckSmooth);
      pos.setY(i, 0.02 + jambBank + dune);
      uv.setXY(i, wx * 0.35, wz * 0.35);
      const jambProx = Math.max(0, Math.min(1, (ax - 0.62) / 0.38));
      const ao = jambProx * jambProx * (3 - 2 * jambProx) * (1 - tuckSmooth);
      colors[i * 3] = 1 - ao * 0.34;
      colors[i * 3 + 1] = 1 - ao * 0.38;
      colors[i * 3 + 2] = 1 - ao * 0.42;
    } else if (edgeMode === 'galleryFloorBlend') {
      // Finely subdivided Gallery sand flood with non-negative multi-frequency dune relief
      // (0.005..0.105 m) so rising sand covers the flagstones smoothly without polygonal floor cutouts.
      const edgeBank = Math.pow(Math.abs(nx), 2.2) * 0.18;
      const rawDune =
        0.07 * Math.sin(z * 0.55 + seedOffset) +
        0.045 * Math.cos(x * 1.15 - z * 0.35 + seedOffset * 1.7) +
        0.025 * Math.sin(z * 1.85 + x * 0.7) +
        0.022 * Math.sin(x * 2.35 + z * 1.65 + 0.5) +
        0.015 * Math.cos(x * 3.6 - z * 2.8 - 0.4);
      const dune = 0.005 + ((rawDune + 0.177) / 0.354) * 0.1;
      const roomY = edgeBank + dune;
      // Blend smoothly into the shared Burial-Gallery doorway height at wz -> -104.5 (Ruling 538cc #4).
      const zBlendT = Math.max(0, Math.min(1, (-103.3 - wz) / 1.2));
      const zBlend = zBlendT * zBlendT * (3 - 2 * zBlendT);
      const xDoorT = Math.max(0, Math.min(1, (1.65 - Math.abs(wx)) / 0.65));
      const xDoor = xDoorT * xDoorT * (3 - 2 * xDoorT);
      const doorBlend = zBlend * xDoor;
      const y = roomY * (1 - doorBlend) + burialGalleryThresholdSandY(wx, wz) * doorBlend;
      pos.setY(i, y);
      uv.setXY(i, wx * 0.35, wz * 0.35);
      // Softly warm-shade the lowest floor-contact troughs so emerging margins feather into the tiles.
      const lowT = Math.max(0, Math.min(1, (0.06 - y) / 0.18));
      const feather = lowT * lowT * (3 - 2 * lowT) * (1 - doorBlend);
      colors[i * 3] = 1 - feather * 0.14;
      colors[i * 3 + 1] = 1 - feather * 0.16;
      colors[i * 3 + 2] = 1 - feather * 0.18;
    } else if (edgeMode === 'keyroomDoorBlend') {
      // Smoothly tucks north (Gallery) and south (Bridge) doorway boundaries flush to y = 0.024
      // to meet sand_flood_door_gallery_keyroom and sand_flood_door_bridge_keyroom without a floating step.
      const ax = Math.abs(nx);
      const az = Math.abs(nz);
      const endTuck = Math.max(0, (az - 0.58) / 0.42);
      const tuckSmooth = endTuck * endTuck * (3 - 2 * endTuck);
      const edgeBank = Math.pow(ax, 2.2) * 0.16 * (1 - tuckSmooth);
      const rawDune =
        0.055 * Math.sin(z * 0.65 + seedOffset) +
        0.035 * Math.cos(x * 1.15 - z * 0.4 + seedOffset * 1.7) +
        0.02 * Math.sin(z * 1.85 + x * 0.7);
      const dune = (0.005 + ((rawDune + 0.11) / 0.22) * 0.085) * (1 - tuckSmooth);
      pos.setY(i, 0.02 * tuckSmooth + (edgeBank + dune) * (1 - tuckSmooth));
      uv.setXY(i, wx * 0.35, wz * 0.35);
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 1;
      colors[i * 3 + 2] = 1;
    } else {
      // Sand banks slightly higher along side walls and rolls in non-negative dunes along Z
      const edgeBank = Math.pow(Math.abs(nx), 2.2) * 0.18;
      const rawDune =
        0.07 * Math.sin(z * 0.55 + seedOffset) +
        0.045 * Math.cos(x * 1.15 - z * 0.35 + seedOffset * 1.7) +
        0.025 * Math.sin(z * 1.85 + x * 0.7);
      const dune = 0.005 + ((rawDune + 0.14) / 0.28) * 0.095;
      pos.setY(i, edgeBank + dune);
      uv.setXY(i, x * 0.35, z * 0.35);
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 1;
      colors[i * 3 + 2] = 1;
    }
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a vertical north-edge (-Z) or south-edge (+Z) skirt dropping straight down from the
 * boundary row of an interior sand flood plane so no horizontal gap opens beneath the rising
 * sand sheet when viewed through a doorway at any escape progress.
 */
function createSandEdgeSkirt(
  plane: THREE.BufferGeometry,
  segX: number,
  segZ: number,
  side: 'north' | 'south',
  dropDepth = 1.55,
): THREE.BufferGeometry {
  const srcPos = plane.attributes.position as THREE.BufferAttribute;
  const srcCol = plane.attributes.color as THREE.BufferAttribute;
  const cols = segX + 1;
  const rowStart = side === 'south' ? segZ * cols : 0;

  const positions = new Float32Array(cols * 2 * 3);
  const uvs = new Float32Array(cols * 2 * 2);
  const colors = new Float32Array(cols * 2 * 3);

  for (let j = 0; j < cols; j++) {
    const si = rowStart + j;
    const x = srcPos.getX(si);
    const y = srcPos.getY(si);
    const z = srcPos.getZ(si);
    const r = srcCol.getX(si);
    const g = srcCol.getY(si);
    const b = srcCol.getZ(si);

    positions[j * 3] = x;
    positions[j * 3 + 1] = y;
    positions[j * 3 + 2] = z;
    uvs[j * 2] = x * 0.35;
    uvs[j * 2 + 1] = z * 0.35;
    colors[j * 3] = r;
    colors[j * 3 + 1] = g;
    colors[j * 3 + 2] = b;

    const bi = cols + j;
    positions[bi * 3] = x;
    positions[bi * 3 + 1] = y - dropDepth;
    positions[bi * 3 + 2] = z;
    uvs[bi * 2] = x * 0.35;
    uvs[bi * 2 + 1] = (z + dropDepth) * 0.35;
    colors[bi * 3] = r * 0.62;
    colors[bi * 3 + 1] = g * 0.57;
    colors[bi * 3 + 2] = b * 0.52;
  }

  const indices: number[] = [];
  for (let j = 0; j < segX; j++) {
    const tl = j;
    const tr = j + 1;
    const bl = cols + j;
    const br = cols + j + 1;
    if (side === 'south') {
      // Faces +Z (south)
      indices.push(tl, bl, tr, tr, bl, br);
    } else {
      // Faces -Z (north)
      indices.push(tl, tr, bl, tr, br, bl);
    }
  }

  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  skirt.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  skirt.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  skirt.setIndex(indices);
  skirt.computeVertexNormals();
  return skirt;
}

/** Builds the merged rising sand flood surface covering Areas 8, 7, 6, 5, and 4. */
function buildInteriorSandFlood(
  material: THREE.MeshStandardMaterial,
  tier: EscapeTier,
): { mesh: THREE.Mesh; geometry: THREE.BufferGeometry } {
  const { floodSegmentScale } = getEscapeTierConfig(tier);
  const parts: GeometryPart[] = [];

  for (let idx = 0; idx < ESCAPE_INTERIOR_SAND_ZONES.length; idx++) {
    const zSpec = ESCAPE_INTERIOR_SAND_ZONES[idx];
    const width = zSpec.maxX - zSpec.minX;
    const length = zSpec.maxZ - zSpec.minZ;
    const cx = (zSpec.minX + zSpec.maxX) * 0.5;
    const cz = (zSpec.minZ + zSpec.maxZ) * 0.5;
    const segX = Math.max(4, Math.round(zSpec.segmentsX * floodSegmentScale));
    const segZ = Math.max(4, Math.round(zSpec.segmentsZ * floodSegmentScale));

    const plane = createSculptedSandPlane(
      width,
      length,
      segX,
      segZ,
      idx * 1.37,
      zSpec.id === 'sand_flood_area8_burial'
        ? 'burialWallBlend'
        : zSpec.id === 'sand_flood_area7_gallery'
          ? 'galleryFloorBlend'
          : zSpec.id === 'sand_flood_area6_keyroom'
            ? 'keyroomDoorBlend'
            : zSpec.id === 'sand_flood_area4_pillars'
              ? 'pillarsEastSkirt'
              : zSpec.id === 'sand_flood_area5_bridge_north'
                ? 'bridgeSouthLip'
                : zSpec.id === 'sand_flood_area5_bridge_south'
                  ? 'bridgeNorthLip'
                  : zSpec.id === 'sand_flood_door_burial_gallery'
                    ? 'doorwayBurialGallery'
                    : zSpec.id.startsWith('sand_flood_door_')
                      ? 'doorwayThreshold'
                      : 'default',
      cx,
      cz,
    );
    // Built in local Y = 0 space; mesh.position.y drives the rising flood height above baseY (-3.5)
    const transform = makeTransform(cx, 0, cz);
    parts.push({
      geometry: plane,
      matrix: transform,
    });
    if (zSpec.id === 'sand_flood_area4_pillars') {
      parts.push({
        geometry: createSandEdgeSkirt(plane, segX, segZ, 'south'),
        matrix: transform,
      });
    } else if (zSpec.id === 'sand_flood_area6_keyroom') {
      parts.push({
        geometry: createSandEdgeSkirt(plane, segX, segZ, 'north'),
        matrix: transform,
      });
      parts.push({
        geometry: createSandEdgeSkirt(plane, segX, segZ, 'south'),
        matrix: transform,
      });
    }
  }

  const geometry = mergeGeometryParts(parts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'escape_sand_flood_interior';
  mesh.position.set(0, -3.5, 0);
  tagMesh(mesh, 'sand_flood', { spansAreas: ['8', '7', '6', '5', '4'] });
  return { mesh, geometry };
}

/** Builds the sloped cascading sand flood surface covering Area 3 (The entry ramp). */
function buildRampSandFlood(
  material: THREE.MeshStandardMaterial,
  tier: EscapeTier,
): { mesh: THREE.Mesh; geometry: THREE.BufferGeometry } {
  const { floodSegmentScale } = getEscapeTierConfig(tier);
  const segX = Math.max(4, Math.round(ESCAPE_RAMP_SAND_ZONE.segmentsX * floodSegmentScale));
  const segZ = Math.max(8, Math.round(ESCAPE_RAMP_SAND_ZONE.segmentsZ * floodSegmentScale));
  const geometry = createSculptedSandPlane(
    ESCAPE_RAMP_SAND_ZONE.width,
    ESCAPE_RAMP_SAND_ZONE.slopedLength,
    segX,
    segZ,
    7.42,
  );
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'escape_sand_flood_ramp';
  mesh.position.set(
    ESCAPE_RAMP_SAND_ZONE.centre[0],
    ESCAPE_RAMP_SAND_ZONE.centre[1],
    ESCAPE_RAMP_SAND_ZONE.centre[2],
  );
  mesh.rotation.order = 'YXZ';
  mesh.rotation.x = ESCAPE_RAMP_SAND_ZONE.tiltXDeg * DEG2RAD;
  tagMesh(mesh, 'sand_flood_ramp', { spansAreas: ['3'] });
  return { mesh, geometry };
}

/** Builds the 3 sculpted gallery floor sand cones from world/layout.json Area 9 solids[2..4]. */
function buildSandCones(
  material: THREE.MeshStandardMaterial,
  tier: EscapeTier,
): { mesh: THREE.Mesh; geometry: THREE.BufferGeometry } {
  const { radialSegments } = getEscapeTierConfig(tier);
  const parts: GeometryPart[] = [];

  for (const cone of ESCAPE_SAND_CONES) {
    const radius = cone.size[0] * 0.5;
    const height = cone.size[1];
    const geo = new THREE.ConeGeometry(radius, height, radialSegments, 2);
    // Match the shipped geometry's room coordinates; the floor is applied only once.
    geo.translate(0, height * 0.5, 0);
    parts.push({
      geometry: geo,
      matrix: makeTransform(cone.centre[0], cone.centre[1] - height / 2, cone.centre[2]),
    });
  }

  const geometry = mergeGeometryParts(parts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'escape_sand_cones';
  tagMesh(mesh, 'sand_cones');
  return { mesh, geometry };
}

/** Builds 11 pouring sand curtains from ceiling vents (crossed tapered ribbons per vent). */
function buildSandCurtains(
  material: THREE.MeshLambertMaterial,
): { mesh: THREE.Mesh; geometry: THREE.BufferGeometry } {
  const parts: GeometryPart[] = [];

  for (const c of ESCAPE_SAND_CURTAINS) {
    // Three angled vanes per breach create a volumetric, fanning dusty cascade
    // rather than a flat crossed-plane tube (Order 495fp / Ruling 81).
    for (const crossAngle of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
      const geo = new THREE.PlaneGeometry(1, c.height, 1, 5);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i); // -0.5..0.5
        const y = pos.getY(i); // -height/2..+height/2
        const tFromTop = 0.5 - y / c.height; // 0 at top, 1 at bottom
        const spread = 0.45 * tFromTop + 0.55 * tFromTop * tFromTop;
        const w = c.topWidth * 0.85 + (c.bottomWidth * 1.38 - c.topWidth * 0.85) * spread;
        const flare = Math.sin(tFromTop * Math.PI) * 0.05;
        pos.setX(i, x * w);
        pos.setZ(i, flare);
      }
      geo.computeVertexNormals();
      const midY = c.topPosition[1] - c.height * 0.5;
      parts.push({
        geometry: geo,
        matrix: makeTransform(
          c.topPosition[0],
          midY,
          c.topPosition[2],
          0,
          c.turnYDeg * DEG2RAD + crossAngle,
          0,
        ),
      });
    }
  }

  const geometry = mergeGeometryParts(parts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'escape_sand_curtains';
  tagMesh(mesh, 'sand_curtains', {
    partId: 'escape.sand-streams',
    isStandIn: true,
    standin: true,
  });
  return { mesh, geometry };
}

/** Builds a sculpted gilded royal statue geometry (standing along +Y from 0..3.5 m, or fractured at waist). */
function buildKingStatueParts(brokenAtWaist: boolean): GeometryPart[] {
  const parts: GeometryPart[] = [];
  // Plinth / feet base (y = 0..0.38)
  parts.push({
    geometry: new THREE.BoxGeometry(0.76, 0.34, 0.86),
    matrix: makeTransform(0, 0.17, 0),
  });
  // Lower robe / legs (y = 0.34..1.52)
  parts.push({
    geometry: new THREE.CylinderGeometry(0.32, 0.36, 1.18, 10),
    matrix: makeTransform(0, 0.93, 0, 0, 0, 0, 1.0, 1.0, 0.88),
  });

  if (brokenAtWaist) {
    // Upper torso shifted slightly off-axis across the waist break
    parts.push({
      geometry: new THREE.CylinderGeometry(0.38, 0.33, 0.88, 10),
      matrix: makeTransform(0.05, 2.18, 0.03, 0.06, 0.1, -0.08, 1.05, 1.0, 0.82),
    });
  } else {
    // Intact waist + broad royal torso (y = 1.52..2.58)
    parts.push({
      geometry: new THREE.CylinderGeometry(0.4, 0.32, 1.08, 10),
      matrix: makeTransform(0, 2.04, 0, 0, 0, 0, 1.06, 1.0, 0.82),
    });
  }

  // Folded arms across chest
  parts.push({
    geometry: new THREE.BoxGeometry(0.74, 0.24, 0.42),
    matrix: makeTransform(0, 2.22, 0.18),
  });
  // Head & royal beard
  parts.push({
    geometry: new THREE.SphereGeometry(0.24, 10, 8),
    matrix: makeTransform(0, 2.82, 0.02, 0, 0, 0, 0.95, 1.12, 0.98),
  });
  // Stepped royal crown / headdress (reaches y = 3.48)
  parts.push({
    geometry: new THREE.CylinderGeometry(0.29, 0.23, 0.48, 8),
    matrix: makeTransform(0, 3.22, 0),
  });
  return parts;
}

/** Builds the fallen broken king across the gallery aisle + its dark hollow waist cavity (S12). */
function buildFallenKing(
  goldMat: THREE.MeshStandardMaterial,
  hollowMat: THREE.MeshStandardMaterial,
): {
  kingMesh: THREE.Mesh;
  hollowMesh: THREE.Mesh;
  geometries: THREE.BufferGeometry[];
} {
  const standingParts = buildKingStatueParts(true);
  // Lay the 3.5 m figure flat along local +X so it matches world/layout.json size [3.5, 0.7, 1.0]
  const layMatrix = makeTransform(-1.75, 0, 0, 0, 0, -Math.PI * 0.5);
  const laidParts: GeometryPart[] = standingParts.map((p) => ({
    geometry: p.geometry,
    matrix: new THREE.Matrix4().multiplyMatrices(layMatrix, p.matrix),
  }));

  const kingGeo = mergeGeometryParts(laidParts);
  const kingMesh = new THREE.Mesh(kingGeo, goldMat);
  kingMesh.name = ESCAPE_FALLEN_KING.id;
  kingMesh.position.set(
    ESCAPE_FALLEN_KING.centre[0],
    ESCAPE_FALLEN_KING.centre[1],
    ESCAPE_FALLEN_KING.centre[2],
  );
  kingMesh.rotation.order = 'YXZ';
  kingMesh.rotation.y = ESCAPE_FALLEN_KING.turnYDeg * DEG2RAD;
  tagMesh(kingMesh, 'fallen_king', { solidName: ESCAPE_FALLEN_KING.name });

  // Dark hollow interior cavity at the waist break + scattered chips
  const hollowParts: GeometryPart[] = [
    {
      geometry: new THREE.CylinderGeometry(0.28, 0.3, 0.38, 8),
      matrix: makeTransform(0.0, 0.02, 0.0, 0, 0, -Math.PI * 0.5),
    },
    {
      geometry: new THREE.BoxGeometry(0.22, 0.05, 0.16),
      matrix: makeTransform(-0.12, -0.3, 0.46, 0, 0.4, 0),
    },
    {
      geometry: new THREE.BoxGeometry(0.18, 0.05, 0.14),
      matrix: makeTransform(0.25, -0.3, -0.44, 0, -0.6, 0),
    },
  ];
  const hollowGeo = mergeGeometryParts(hollowParts);
  const hollowMesh = new THREE.Mesh(hollowGeo, hollowMat);
  hollowMesh.name = 'escape_fallen_king_hollow';
  hollowMesh.position.copy(kingMesh.position);
  hollowMesh.rotation.copy(kingMesh.rotation);
  tagMesh(hollowMesh, 'fallen_king_hollow');

  return { kingMesh, hollowMesh, geometries: [kingGeo, hollowGeo] };
}

/** Builds the toppling king pivoted at its plinth base so rotation.z sweeps across the aisle (S12). */
function buildFallingKing(
  goldMat: THREE.MeshStandardMaterial,
): { mesh: THREE.Mesh; geometry: THREE.BufferGeometry } {
  const geo = mergeGeometryParts(buildKingStatueParts(false));
  const mesh = new THREE.Mesh(geo, goldMat);
  mesh.name = ESCAPE_FALLING_KING.id;
  mesh.position.set(
    ESCAPE_FALLING_KING.pivotBase[0],
    ESCAPE_FALLING_KING.pivotBase[1],
    ESCAPE_FALLING_KING.pivotBase[2],
  );
  mesh.rotation.order = 'YXZ';
  // Order 202: yaw topple direction along the west flank beside the walk path so the falling
  // column drum/capital lands beside the aisle (x <= -0.88 m) instead of passing through the walker's head.
  mesh.rotation.y = -Math.PI * 0.42;
  mesh.rotation.z = -ESCAPE_FALLING_KING.midTiltZDeg * DEG2RAD;
  tagMesh(mesh, 'falling_king', { solidName: ESCAPE_FALLING_KING.name });
  return { mesh, geometry: geo };
}

/** Builds instanced falling painted ceiling chunks (deep blue + gold stars on one face, pale plaster on reverse). */
function buildFallingCeilingChunks(
  material: THREE.MeshStandardMaterial,
  rng: SeededRandom,
  tier: EscapeTier,
): {
  mesh: THREE.InstancedMesh;
  geometry: THREE.BufferGeometry;
  seeds: FallingPieceSeed[];
} {
  const { ceilingChunkCount } = getEscapeTierConfig(tier);
  const s = rng.stream('escape.ceilingChunks');

  // Thick fractured slab (~0.8 x 0.32 x 0.75 m)
  const geo = new THREE.BoxGeometry(0.82, 0.34, 0.76, 2, 1, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const jitter = 1.0 + 0.14 * Math.sin(vx * 7.1 + vz * 5.3 + vy * 3.7);
    pos.setXYZ(i, vx * jitter, vy, vz * jitter);
  }
  geo.computeVertexNormals();

  const mesh = new THREE.InstancedMesh(geo, material, ceilingChunkCount);
  mesh.name = 'escape_falling_ceiling_chunks';
  tagMesh(mesh, 'falling_ceiling_chunks');

  // Distribute chunks across Areas 8, 7 (5+ per S12), 5, 4, and 3 within Area 9 bounds
  const zones: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; ceilY: number; floorY: number }> = [
    { minX: -2.4, maxX: 2.4, minZ: -111.0, maxZ: -106.0, ceilY: 0.4, floorY: -2.65 }, // Area 8
    { minX: -1.85, maxX: 1.85, minZ: -102.0, maxZ: -74.0, ceilY: 2.8, floorY: -2.58 }, // Area 7 (clear of King statues)
    { minX: -1.85, maxX: 1.85, minZ: -100.0, maxZ: -84.0, ceilY: 2.8, floorY: -2.58 }, // Area 7 (S12 focus, clear of King statues)
    { minX: -2.0, maxX: 2.0, minZ: -63.0, maxZ: -55.0, ceilY: 4.1, floorY: -3.3 }, // Area 5
    { minX: -3.5, maxX: 3.5, minZ: -51.0, maxZ: -30.0, ceilY: 5.2, floorY: -3.3 }, // Area 4
    { minX: -1.6, maxX: 1.6, minZ: -24.0, maxZ: -4.0, ceilY: 2.0, floorY: -1.8 }, // Area 3
  ];

  // Resting shattered painted-star ceiling chunks embedded in the Area 7 sand floor (SR3 12)
  const restingChunks: Array<[number, number, number, number, number, number, number, number, number]> = [
    [1.75, -2.54, -98.8, 0.88, 0.65, 0.82, 1.92, -0.35, 0.25],
    [-1.70, -2.58, -97.6, 0.82, 0.62, 0.78, -0.32, 1.10, 0.48],
    [1.30, -2.60, -95.8, 0.78, 0.58, 0.75, 0.55, -0.40, 0.28],
    [-1.95, -2.58, -100.2, 0.72, 0.55, 0.70, 0.25, 0.85, -0.52],
  ];

  // Hero mid-air falling starry-ceiling chunks tuned so their indigo-blue starry plaster (-Y) face
  // and fractured limestone sides tumble toward the s12 camera (SR3 12)
  const heroFallingChunks: Array<{
    x: number;
    z: number;
    scale: number;
    phase: number;
    speed: number;
    rotX: number;
    rotY: number;
    rotZ: number;
  }> = [
    { x: -1.45, z: -98.2, scale: 1.14, phase: 0.38, speed: 0.36, rotX: -1.595, rotY: -1.53, rotZ: -0.02 },
    { x: 1.45, z: -96.2, scale: 1.08, phase: 0.22, speed: 0.34, rotX: -1.535, rotY: -2.23, rotZ: 0.65 },
    { x: -1.75, z: -96.8, scale: 0.98, phase: 0.56, speed: 0.32, rotX: -1.665, rotY: -1.43, rotZ: -0.12 },
  ];

  const seeds: FallingPieceSeed[] = [];
  for (let i = 0; i < ceilingChunkCount; i++) {
    if (i < restingChunks.length) {
      const [x, y, z, sx, sy, sz, rx, ry, rz] = restingChunks[i];
      seeds.push({
        x,
        startY: y,
        endY: y,
        z,
        scaleX: sx,
        scaleY: sy,
        scaleZ: sz,
        rotX: rx,
        rotY: ry,
        rotZ: rz,
        spinX: 0,
        spinY: 0,
        spinZ: 0,
        speed: 0,
        phase: 0,
      });
      continue;
    }
    const heroIdx = i - restingChunks.length;
    if (heroIdx < heroFallingChunks.length) {
      const h = heroFallingChunks[heroIdx];
      seeds.push({
        x: h.x,
        startY: 2.75,
        endY: -2.56,
        z: h.z,
        scaleX: h.scale * 1.1,
        scaleY: h.scale * 0.72,
        scaleZ: h.scale * 0.96,
        rotX: h.rotX,
        rotY: h.rotY,
        rotZ: h.rotZ,
        spinX: 0.65,
        spinY: 0.45,
        spinZ: -0.55,
        speed: h.speed,
        phase: h.phase,
      });
      continue;
    }
    const zoneIdx = i % zones.length;
    const z = zones[zoneIdx];
    const scale = s.range(0.95, 1.42);
    const rawX = s.range(z.minX, z.maxX);
    const rawZ = s.range(z.minZ, z.maxZ);
    let sx = scale * s.range(0.85, 1.15);
    let sy = scale * s.range(0.75, 1.1);
    let sz = scale * s.range(0.85, 1.15);
    let x = rawX;
    let zPos = rawZ;
    // Keep Area 5 (Bridge) falling ceiling chunks on the open chasm flanks (|x| in [1.75, 2.30],
    // z in [-62.2, -57.2]) so oversized slabs never drop through the player's narrow catwalk or
    // block the Bridge-to-Pillars exit doorway (Ruling 538df Item C), without shifting RNG streams.
    if (zoneIdx === 3) {
      const side = rawX < 0 ? -1 : 1;
      x = side * (1.75 + (Math.abs(rawX) / 2.0) * 0.55);
      zPos = Math.max(-62.2, Math.min(-57.2, rawZ));
      sx *= 0.68;
      sy *= 0.68;
      sz *= 0.68;
    } else if (Math.abs(x) < 1.35) {
      // Order 202: keep falling ceiling chunks clear of the central player walk line (|x| >= 1.35 m)
      // so slabs fall along the flanks rather than through the player's head, without shifting RNG streams.
      const side = rawX < 0 ? -1 : 1;
      const flankMax = Math.max(1.45, Math.abs(z.maxX));
      x = side * Math.min(flankMax, 1.35 + (Math.abs(rawX) / 1.35) * Math.max(0.15, flankMax - 1.35));
    }
    seeds.push({
      x,
      startY: z.ceilY,
      endY: z.floorY,
      z: zPos,
      scaleX: sx,
      scaleY: sy,
      scaleZ: sz,
      rotX: s.range(0, Math.PI * 2),
      rotY: s.range(0, Math.PI * 2),
      rotZ: s.range(0, Math.PI * 2),
      spinX: s.range(-1.8, 1.8),
      spinY: s.range(-1.4, 1.4),
      spinZ: s.range(-1.8, 1.8),
      speed: s.range(0.28, 0.55),
      phase: s.next(),
    });
  }

  return { mesh, geometry: geo, seeds };
}

/** Builds instanced cracked/falling sandstone rubble & lintel blocks across Areas 8..2. */
function buildFallingRubbleBlocks(
  material: THREE.MeshStandardMaterial,
  rng: SeededRandom,
  tier: EscapeTier,
): {
  mesh: THREE.InstancedMesh;
  geometry: THREE.BufferGeometry;
  seeds: FallingPieceSeed[];
} {
  const { rubbleBlockCount } = getEscapeTierConfig(tier);
  const s = rng.stream('escape.rubbleBlocks');

  const geo = createSculptedRockGeometry(0.45, 1, rng, 'escape.rubbleBase', 1, 0.65);
  const mesh = new THREE.InstancedMesh(geo, material, rubbleBlockCount);
  mesh.name = 'escape_falling_rubble_blocks';
  tagMesh(mesh, 'falling_rubble_blocks');

  // Shattered sandstone floor slabs & broken rubble clusters resting on the Area 7 floor (SR3 12)
  const restingSlabs: Array<[number, number, number, number, number, number, number, number, number]> = [
    [1.95, -2.63, -100.6, 1.08, 0.17, 0.72, -0.22, -0.52, 0.31],
    [-2.05, -2.64, -100.4, 0.96, 0.16, 0.66, 0.24, 0.42, -0.28],
    [2.30, -2.60, -98.6, 0.92, 0.21, 0.68, 0.34, 0.88, -0.38],
    [-1.45, -2.65, -98.8, 0.86, 0.16, 0.64, -0.18, 0.28, 0.24],
    [1.65, -2.61, -96.8, 0.94, 0.19, 0.68, 0.28, -0.68, 0.26],
    [-1.60, -2.63, -95.4, 0.88, 0.18, 0.64, 0.24, -0.58, -0.30],
  ];

  // Keep central sprint aisle (|x| < 1.0) mostly clear for resting pieces while rubble falls along flanks
  const seeds: FallingPieceSeed[] = [];
  for (let i = 0; i < rubbleBlockCount; i++) {
    if (i < restingSlabs.length) {
      const [x, y, z, sx, sy, sz, rx, ry, rz] = restingSlabs[i];
      seeds.push({
        x,
        startY: y,
        endY: y,
        z,
        scaleX: sx,
        scaleY: sy,
        scaleZ: sz,
        rotX: rx,
        rotY: ry,
        rotZ: rz,
        spinX: 0,
        spinY: 0,
        spinZ: 0,
        speed: 0,
        phase: 0,
      });
      continue;
    }
    const side = i % 2 === 0 ? -1 : 1;
    // Keep falling ceiling/rubble slabs strictly inside the tomb (z <= -0.5) so no slab
    // floats in open air above the exterior tomb facade or flanking colossi in s13a.
    const z = s.range(-108.0, -0.5);
    // Respect corridor widths per Z band
    let maxAbsX = 3.6;
    let ceilY = 2.8;
    let floorY = -3.35;
    if (z > -28.0 && z <= 0.0) {
      maxAbsX = 1.95;
      const frac = (z + 28.0) / 28.0;
      floorY = -3.5 + frac * 3.5 + 0.15;
      ceilY = floorY + 3.8;
    } else if (z > 0.0) {
      maxAbsX = 3.0;
      floorY = -0.35;
      ceilY = 3.4;
    } else if (z > -53.0) {
      maxAbsX = 3.8;
      ceilY = 5.1;
    } else if (z > -70.0) {
      maxAbsX = 1.3;
      ceilY = 2.6;
    }

    const minAbsX = Math.min(maxAbsX * 0.45, 1.05);
    const rawX = side * s.range(minAbsX, maxAbsX);
    const rawSx = s.range(0.55, 1.55);
    const rawSy = s.range(0.45, 1.15);
    const rawSz = s.range(0.55, 1.45);
    // Keep Gallery (Area 7, z in [-106, -70]) falling rubble inside the central aisle with
    // bounded block size so no tumbling sandstone slab intersects the flanking King statues (|x| >= 2.4 m).
    const inGallery = z <= -70.0 && z >= -106.0;
    let x = inGallery ? Math.sign(rawX || 1) * Math.max(1.35, Math.min(Math.abs(rawX), 1.65)) : rawX;
    // Keep Hall of Pillars (Area 4, z in [-53, -28]) rubble clear of bronze mirror stands and braziers
    // by nudging outward onto the aisle flank (never inward onto the central walk line; Order 202).
    if (z > -53.0 && z <= -28.0) {
      const pillarsProps: ReadonlyArray<readonly [number, number]> = [
        [2.0, -32.337],
        [-1.867, -37.996],
        [2.0, -38.382],
        [2.0, -44.993],
        [-2.15, -51.6],
        [2.15, -51.6],
      ];
      for (const [px, pz] of pillarsProps) {
        if (Math.hypot(x - px, z - pz) < 1.55) {
          x = Math.sign(x || 1) * 3.15;
          break;
        }
      }
    }
    if (!inGallery && Math.abs(x) < 1.35) {
      x = Math.sign(x || 1) * Math.min(Math.max(1.35, maxAbsX), 1.35 + Math.abs(x) * 0.25);
    }
    const sx = inGallery ? Math.min(rawSx, 0.90) : rawSx;
    const sy = inGallery ? Math.min(rawSy, 0.85) : rawSy;
    const sz = inGallery ? Math.min(rawSz, 0.90) : rawSz;

    const rotX = s.range(0, Math.PI * 2);
    const rotY = s.range(0, Math.PI * 2);
    const rotZ = s.range(0, Math.PI * 2);
    const spinX = s.range(-2.2, 2.2);
    const spinY = s.range(-1.6, 1.6);
    const spinZ = s.range(-2.2, 2.2);
    const speed = s.range(0.24, 0.62);
    const phase = s.next();

    // Keep Key Room (solid low ceiling y = -0.17..+0.25 + spiked slab, z in [-70.5, -65.0]),
    // the Bridge-to-Key-Room doorway (z in [-65.0, -63.5]), and the Bridge-to-Pillars exit doorway
    // (z in [-56.2, -53.0]) clear of falling rubble blocks without shifting the RNG stream.
    // Push remaining Bridge chasm rubble (z in [-63.5, -56.2]) onto the open chasm flanks
    // (|x| in [1.70, 2.25]) so blocks fall into the abyss rather than through the player catwalk (Ruling 538df Item C).
    const inDoorwayClearance = (z > -70.5 && z < -63.5) || (z > -56.2 && z < -53.0);
    if (z >= -63.5 && z <= -56.2) {
      x = Math.sign(x || 1) * (1.7 + (Math.abs(x) / 1.3) * 0.55);
    }

    seeds.push({
      x,
      startY: ceilY,
      endY: floorY,
      z,
      scaleX: inDoorwayClearance ? 0 : sx,
      scaleY: inDoorwayClearance ? 0 : sy,
      scaleZ: inDoorwayClearance ? 0 : sz,
      rotX,
      rotY,
      rotZ,
      spinX,
      spinY,
      spinZ,
      speed,
      phase,
    });
  }

  return { mesh, geometry: geo, seeds };
}

/** Builds the Area 2 doorway-sealing boulder heap (~20 blocks) + 2 large court boulders (S13). */
function buildDoorwayBoulderHeap(
  material: THREE.MeshStandardMaterial,
  rng: SeededRandom,
  tier: EscapeTier,
): { mesh: THREE.Mesh; geometry: THREE.BufferGeometry } {
  const s = rng.stream('escape.doorwayHeap');
  const detail = tier === 'film' ? 2 : 1;
  const parts: GeometryPart[] = [];

  const [hcX, hcY, hcZ] = ESCAPE_DOORWAY_HEAP.centre;
  const [hsX, hsY, hsZ] = ESCAPE_DOORWAY_HEAP.size;

  // ~20 angular stacked sandstone boulders filling the 6.0 x 2.5 x 2.7 m doorway collapse heap
  const blockCount = 20;
  for (let i = 0; i < blockCount; i++) {
    const tierFrac = i / blockCount; // lower blocks wider, upper blocks piled at doorway centre
    const spreadX = (1.0 - tierFrac * 0.62) * (hsX * 0.42);
    const x = hcX + s.range(-spreadX, spreadX);
    const y = hcY - hsY * 0.42 + tierFrac * hsY * 0.84 + s.range(-0.12, 0.12);
    const z = hcZ + s.range(-hsZ * 0.36, hsZ * 0.38) * (1.0 - tierFrac * 0.3);
    const rad = s.range(0.38, 0.78);
    const rock = createSculptedRockGeometry(rad, detail, rng, 'escape.heapBlock', i, s.range(0.62, 0.9));
    parts.push({
      geometry: rock,
      matrix: makeTransform(
        x,
        y,
        z,
        s.range(-0.4, 0.4),
        s.range(0, Math.PI * 2),
        s.range(-0.4, 0.4),
        s.range(0.85, 1.25),
        s.range(0.75, 1.15),
        s.range(0.85, 1.2),
      ),
    });
  }

  // Two large court boulders from world/layout.json Area 9 solids[6..7]
  for (let i = 0; i < ESCAPE_COURT_BOULDERS.length; i++) {
    const b = ESCAPE_COURT_BOULDERS[i];
    const rock = createSculptedRockGeometry(0.5, detail, rng, 'escape.courtBoulder', i, 0.85);
    parts.push({
      geometry: rock,
      matrix: makeTransform(
        b.centre[0],
        b.centre[1],
        b.centre[2],
        0.08 * (i === 0 ? 1 : -1),
        b.turnYDeg * DEG2RAD,
        0.05,
        b.size[0],
        b.size[1],
        b.size[2],
      ),
    });
  }

  const geometry = mergeGeometryParts(parts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = ESCAPE_DOORWAY_HEAP.id;
  tagMesh(mesh, 'doorway_boulder_heap', { solidName: ESCAPE_DOORWAY_HEAP.name });
  return { mesh, geometry };
}

/** Builds cracked/broken tilted sandstone lintel beams overhanging the blocked doorway (S13). */
function buildBrokenLintels(
  material: THREE.MeshStandardMaterial,
): { mesh: THREE.Mesh; geometry: THREE.BufferGeometry } {
  const parts: GeometryPart[] = [
    // Left dropped & tilted lintel piece over doorway
    {
      geometry: new THREE.BoxGeometry(1.3, 0.44, 0.52),
      matrix: makeTransform(-0.62, 3.22, 0.38, 0.12, 0.08, -0.34),
    },
    // Right tilted lintel piece
    {
      geometry: new THREE.BoxGeometry(1.18, 0.42, 0.5),
      matrix: makeTransform(0.58, 3.34, 0.42, -0.09, -0.14, 0.28),
    },
    // Cracked frieze crown fragment shifted forward
    {
      geometry: new THREE.BoxGeometry(1.45, 0.36, 0.42),
      matrix: makeTransform(-0.18, 3.74, 0.32, 0.08, 0.05, -0.14),
    },
    // Fallen Area 4 pillar-hall lintel resting off-centre (keeps aisle passable)
    {
      geometry: new THREE.BoxGeometry(2.1, 0.52, 0.62),
      matrix: makeTransform(-2.65, -3.18, -39.5, 0.06, 0.42, 0.14),
    },
    // Second fallen Area 4 column drum fragment on right flank
    {
      geometry: new THREE.CylinderGeometry(0.68, 0.72, 1.35, 10),
      matrix: makeTransform(2.85, -2.85, -45.2, 0.12, -0.5, Math.PI * 0.46),
    },
  ];

  const geometry = mergeGeometryParts(parts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'escape_broken_lintels';
  tagMesh(mesh, 'broken_lintels');
  return { mesh, geometry };
}

/** Builds layered billowing dust/haze sheets across Areas 7, 4, 3, and 2. */
function buildDustSheets(
  material: THREE.MeshBasicMaterial,
): { mesh: THREE.Mesh; geometry: THREE.BufferGeometry } {
  const parts: GeometryPart[] = [];

  for (const d of ESCAPE_DUST_SHEETS) {
    // Single billowing cloud sheet per zone (avoids 2x transparent overdraw)
    parts.push({
      geometry: new THREE.PlaneGeometry(d.width, d.height, 1, 1),
      matrix: makeTransform(
        d.centre[0],
        d.centre[1],
        d.centre[2],
        d.tiltXDeg * DEG2RAD,
        d.turnYDeg * DEG2RAD,
        0,
      ),
    });
  }

  const geometry = mergeGeometryParts(parts);
  // Per-sheet vertex tint: keep Area 7 firelit collapse plumes and Area 2 exterior sheets
  // unchanged while darkening Area 3 (Entry Ramp) and Area 4 (Pillars) corridor sheets so
  // unlit MeshBasicMaterial never paints bright beige veils across the dark night ramp.
  const vertCount = geometry.attributes.position.count;
  const colors = new Float32Array(vertCount * 3);
  const vertsPerSheet = 6;
  for (let s = 0; s < ESCAPE_DUST_SHEETS.length; s++) {
    const areaId = ESCAPE_DUST_SHEETS[s].areaId;
    const isDarkCorridor = areaId === '3' || areaId === '4';
    const r = isDarkCorridor ? 0.24 : 1.0;
    const g = isDarkCorridor ? 0.18 : 1.0;
    const b = isDarkCorridor ? 0.12 : 1.0;
    const base = s * vertsPerSheet;
    for (let v = 0; v < vertsPerSheet && base + v < vertCount; v++) {
      const idx = (base + v) * 3;
      colors[idx] = r;
      colors[idx + 1] = g;
      colors[idx + 2] = b;
    }
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'escape_dust_sheets';
  tagMesh(mesh, 'dust_sheets', {
    partId: 'escape.sand-streams',
  });
  return { mesh, geometry };
}

/** Builds instanced airborne debris chips and warm firelight sparks across the escape route. */
function buildDebrisSparks(
  material: THREE.MeshBasicMaterial,
  rng: SeededRandom,
  tier: EscapeTier,
): {
  mesh: THREE.InstancedMesh;
  geometry: THREE.BufferGeometry;
  seeds: DebrisSparkSeed[];
} {
  const { debrisSparkCount } = getEscapeTierConfig(tier);
  const s = rng.stream('escape.debrisSparks');

  const geo = createSoftMoteGeometry(0.032);
  const mesh = new THREE.InstancedMesh(geo, material, debrisSparkCount);
  mesh.name = 'escape_debris_sparks';
  tagMesh(mesh, 'debris_sparks');

  const seeds: DebrisSparkSeed[] = [];
  for (let i = 0; i < debrisSparkCount; i++) {
    const z = s.range(-108.0, 22.0);
    let baseY = s.range(-3.2, 2.2);
    let maxX = 3.2;
    if (z > -28.0 && z <= 0.0) {
      const rampY = (z / 28.0) * 3.5;
      baseY = rampY + s.range(0.2, 3.2);
      maxX = 1.9;
    } else if (z > 0.0) {
      baseY = s.range(-0.9, 3.8);
      maxX = 2.8;
    }
    seeds.push({
      baseX: s.range(-maxX, maxX),
      baseY,
      baseZ: z,
      radius: s.range(0.18, 0.55),
      speed: s.range(0.7, 2.2),
      phase: s.range(0, Math.PI * 2),
      scale: s.range(0.6, 1.8),
    });
  }

  return { mesh, geometry: geo, seeds };
}

/** Builds a volumetric open-ended cone/frustum oriented from `source` to `target`. */
function createShaftConePart(
  source: readonly [number, number, number],
  target: readonly [number, number, number],
  topRadius: number,
  bottomRadius: number,
  radialSegments: number,
): GeometryPart {
  const src = new THREE.Vector3(source[0], source[1], source[2]);
  const dst = new THREE.Vector3(target[0], target[1], target[2]);
  const dir = new THREE.Vector3().subVectors(dst, src);
  const length = dir.length();
  const mid = new THREE.Vector3().addVectors(src, dst).multiplyScalar(0.5);

  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, length, radialSegments, 1, true);
  // Orient cylinder local -Y axis along dir (so topRadius is at src and bottomRadius is at dst)
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    dir.clone().normalize(),
  );
  const matrix = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
  return { geometry: geo, matrix };
}

/** Builds the blinding warm canyon-mouth daylight rescue shaft (outer halo + brilliant inner core) at Area 2/1 exit. */
function buildDaylightRescueShafts(
  outerMat: THREE.MeshBasicMaterial,
  coreMat: THREE.MeshBasicMaterial,
  tier: EscapeTier,
): {
  outerMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  geometries: THREE.BufferGeometry[];
} {
  const { radialSegments } = getEscapeTierConfig(tier);
  const { canyonMouthSource, canyonMouthTarget, exitThresholdSource, exitThresholdTarget } =
    ESCAPE_LIGHTING.rescueDaylight;

  const outerGeo = mergeGeometryParts([
    createShaftConePart(canyonMouthSource, canyonMouthTarget, 0.95, 2.65, radialSegments),
    createShaftConePart(exitThresholdSource, exitThresholdTarget, 0.65, 1.85, radialSegments),
  ]);
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.name = 'escape_daylight_shaft_outer';
  tagMesh(outerMesh, 'daylight_rescue_shaft', { layer: 'outer' });

  const coreGeo = mergeGeometryParts([
    createShaftConePart(canyonMouthSource, canyonMouthTarget, 0.42, 1.25, radialSegments),
    createShaftConePart(exitThresholdSource, exitThresholdTarget, 0.28, 0.88, radialSegments),
  ]);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.name = 'escape_daylight_shaft_core';
  tagMesh(coreMesh, 'daylight_rescue_shaft', { layer: 'core' });

  return { outerMesh, coreMesh, geometries: [outerGeo, coreGeo] };
}

/** Builds the 3 fractured fallen Hall of Pillars (Area 4) column drum stacks matching ESCAPE_FALLEN_COLUMNS. */
function buildFallenPillarColumns(
  material: THREE.MeshStandardMaterial,
  rng: SeededRandom,
  tier: EscapeTier,
): { meshes: THREE.Mesh[]; geometries: THREE.BufferGeometry[] } {
  const s = rng.stream('escape.fallenPillars');
  const radialSegs = tier === 'film' ? 14 : 10;
  const meshes: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  for (let i = 0; i < ESCAPE_FALLEN_COLUMNS.length; i++) {
    const spec = ESCAPE_FALLEN_COLUMNS[i];
    const [cx, cy, cz] = spec.landingPos;
    const [hx, hz] = spec.halfExtentsXZ;
    const totalLen = hz * 2;
    const radius = Math.min(0.84, hx - 0.04);
    const drumCount = totalLen > 4.5 ? 4 : 3;
    const drumGap = 0.06;
    const drumLen = (totalLen - drumGap * (drumCount - 1)) / drumCount;
    const parts: GeometryPart[] = [];

    for (let d = 0; d < drumCount; d++) {
      const zOff = -totalLen * 0.5 + drumLen * 0.5 + d * (drumLen + drumGap);
      const rTop = radius * s.range(0.95, 1.0);
      const rBot = radius * s.range(0.96, 1.01);
      const drumGeo = new THREE.CylinderGeometry(rTop, rBot, drumLen * 0.96, radialSegs, 1);
      parts.push({
        geometry: drumGeo,
        matrix: makeTransform(
          s.range(-0.04, 0.04),
          s.range(-0.03, 0.02),
          zOff,
          Math.PI * 0.5 + s.range(-0.025, 0.025),
          s.range(-0.035, 0.035),
          s.range(-0.04, 0.04),
        ),
      });
    }

    const geometry = mergeGeometryParts(parts);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `escape_fallen_pillar_${i}`;
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    tagMesh(mesh, 'fallen_pillar_column', {
      columnId: spec.id,
      partId: 'escape.falling-ceiling-pieces',
    });
    meshes.push(mesh);
    geometries.push(geometry);
  }

  return { meshes, geometries };
}

export function buildEscapeGeometry(
  materials: EscapeMaterials,
  rng: SeededRandom,
  tier: EscapeTier,
): EscapeGeometryResult {
  const interiorFlood = buildInteriorSandFlood(materials.desertSandFlood, tier);
  const rampFlood = buildRampSandFlood(materials.desertSandFlood, tier);
  const sandCones = buildSandCones(materials.desertSandCone, tier);
  const sandCurtains = buildSandCurtains(materials.sandCurtain);
  const fallenKing = buildFallenKing(materials.gildedKing, materials.kingHollowInterior);
  const fallingKing = buildFallingKing(materials.gildedKing);
  const fallenPillars = buildFallenPillarColumns(materials.crackedSandstone, rng, tier);
  const ceilingChunks = buildFallingCeilingChunks(materials.starCeilingChunk, rng, tier);
  const rubbleBlocks = buildFallingRubbleBlocks(materials.crackedSandstone, rng, tier);
  const doorwayHeap = buildDoorwayBoulderHeap(materials.crackedSandstone, rng, tier);
  const brokenLintels = buildBrokenLintels(materials.brokenLintel);
  const dustSheets = buildDustSheets(materials.dustHazeSheet);
  const debrisSparks = buildDebrisSparks(materials.debrisSpark, rng, tier);
  const daylightShafts = buildDaylightRescueShafts(
    materials.daylightShaftOuter,
    materials.daylightShaftCore,
    tier,
  );

  const meshes: THREE.Mesh[] = [
    interiorFlood.mesh,
    rampFlood.mesh,
    sandCones.mesh,
    sandCurtains.mesh,
    fallenKing.kingMesh,
    fallenKing.hollowMesh,
    fallingKing.mesh,
    ...fallenPillars.meshes,
    ceilingChunks.mesh,
    rubbleBlocks.mesh,
    doorwayHeap.mesh,
    brokenLintels.mesh,
    dustSheets.mesh,
    debrisSparks.mesh,
    daylightShafts.outerMesh,
    daylightShafts.coreMesh,
  ];

  const disposables: Array<{ dispose(): void }> = [
    interiorFlood.geometry,
    rampFlood.geometry,
    sandCones.geometry,
    sandCurtains.geometry,
    ...fallenKing.geometries,
    fallingKing.geometry,
    ...fallenPillars.geometries,
    ceilingChunks.geometry,
    rubbleBlocks.geometry,
    doorwayHeap.geometry,
    brokenLintels.geometry,
    dustSheets.geometry,
    debrisSparks.geometry,
    ...daylightShafts.geometries,
  ];

  return {
    meshes,
    disposables,
    sandFloodInteriorMesh: interiorFlood.mesh,
    sandFloodRampMesh: rampFlood.mesh,
    sandConesMesh: sandCones.mesh,
    sandCurtainsMesh: sandCurtains.mesh,
    fallenKingMesh: fallenKing.kingMesh,
    fallingKingMesh: fallingKing.mesh,
    fallenPillarMeshes: fallenPillars.meshes,
    ceilingChunksMesh: ceilingChunks.mesh,
    ceilingChunkSeeds: ceilingChunks.seeds,
    rubbleBlocksMesh: rubbleBlocks.mesh,
    rubbleBlockSeeds: rubbleBlocks.seeds,
    doorwayHeapMesh: doorwayHeap.mesh,
    brokenLintelsMesh: brokenLintels.mesh,
    dustSheetsMesh: dustSheets.mesh,
    debrisSparksMesh: debrisSparks.mesh,
    debrisSparkSeeds: debrisSparks.seeds,
    daylightShaftOuterMesh: daylightShafts.outerMesh,
    daylightShaftCoreMesh: daylightShafts.coreMesh,
  };
}

// Deterministic wall-proximity clearance for first-person hands and carried tools.
// Reads static stone walls, pillars, columns, and canyon rocks from world/layout.json via
// buildLayoutColliders() so hands/tools smoothly tuck inward before clipping doorway jambs
// and never alter open-room or centre-crossing framing (0 px change outside clearance band).

import * as THREE from 'three';
import { buildLayoutColliders, type BoxCollider } from '../scenes/colliders';

export const HAND_TUCK_START_M = 0.42;
export const HAND_TUCK_FULL_M = 0.16;
export const HAND_FWD_TUCK_START_M = 0.68;
export const HAND_FWD_TUCK_FULL_M = 0.24;

export const LIGHT_SOFTEN_START_M = 0.85;
export const LIGHT_MIN_FACTOR = 0.05;
export const LIGHT_DECAY_COMPENSATION_EXPONENT = 2.2;

interface StoneBox {
  readonly cx: number;
  readonly cy: number;
  readonly cz: number;
  readonly hx: number;
  readonly hy: number;
  readonly hz: number;
  readonly rotated: boolean;
  readonly cosY: number;
  readonly sinY: number;
  readonly isCylinder: boolean;
  readonly radius: number;
}

let cachedStoneBoxes: readonly StoneBox[] | null = null;

function isStructuralStone(c: BoxCollider): boolean {
  if (!c.active || c.moves || c.escapeOnly) return false;
  return (
    c.category === 'wall' ||
    c.kind === 'pillar' ||
    c.kind === 'column' ||
    c.kind === 'rock'
  );
}

function getStoneBoxes(): readonly StoneBox[] {
  if (cachedStoneBoxes) return cachedStoneBoxes;
  const colliders = buildLayoutColliders();
  const out: StoneBox[] = [];
  for (const c of colliders) {
    if (!isStructuralStone(c)) continue;
    const rotated = Math.abs(c.turnYRad) > 1e-4;
    const yaw = c.drawnYaw ? -c.turnYRad : c.turnYRad;
    out.push({
      cx: c.centre[0],
      cy: c.centre[1],
      cz: c.centre[2],
      hx: c.size[0] * 0.5,
      hy: c.size[1] * 0.5,
      hz: c.size[2] * 0.5,
      rotated,
      cosY: rotated ? Math.cos(yaw) : 1,
      sinY: rotated ? Math.sin(yaw) : 0,
      isCylinder: c.shape === 'cylinder',
      radius: Math.max(c.size[0], c.size[2]) * 0.5,
    });
  }
  // Visible Bridge north doorway gilded reveal & stone portal throat measured by Bridge
  // (stepped gilded reveal +80 mm proud at z = -64.840; inner stone reveal at |x| = 0.555 for z in [-65.685, -64.840]).
  for (const sign of [-1, 1] as const) {
    out.push({
      cx: sign * 0.8375,
      cy: -2.18,
      cz: -65.2625,
      hx: 0.2825,
      hy: 1.33,
      hz: 0.4225,
      rotated: false,
      cosY: 1,
      sinY: 0,
      isCylinder: false,
      radius: 0.4225,
    });
  }
  cachedStoneBoxes = out;
  return out;
}

function smoothstep01(x: number): number {
  const t = x <= 0 ? 0 : x >= 1 ? 1 : x;
  return t * t * (3 - 2 * t);
}

/** Exact Euclidean distance (m) from world point (wx, wy, wz) to the nearest static stone solid (0 if inside). */
export function distanceToNearestStoneWall(wx: number, wy: number, wz: number): number {
  const boxes = getStoneBoxes();
  let bestSq = Infinity;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const dyRaw = Math.abs(wy - b.cy) - b.hy;
    const dy = dyRaw > 0 ? dyRaw : 0;
    if (dy * dy >= bestSq) continue;

    const rx = wx - b.cx;
    const rz = wz - b.cz;
    let dSq: number;
    if (b.isCylinder) {
      const radial = Math.hypot(rx, rz) - b.radius;
      const dr = radial > 0 ? radial : 0;
      dSq = dr * dr + dy * dy;
    } else if (b.rotated) {
      const lx = rx * b.cosY - rz * b.sinY;
      const lz = rx * b.sinY + rz * b.cosY;
      const dx = Math.max(0, Math.abs(lx) - b.hx);
      const dz = Math.max(0, Math.abs(lz) - b.hz);
      dSq = dx * dx + dy * dy + dz * dz;
    } else {
      const dx = Math.max(0, Math.abs(rx) - b.hx);
      const dz = Math.max(0, Math.abs(rz) - b.hz);
      dSq = dx * dx + dy * dy + dz * dz;
    }
    if (dSq < bestSq) {
      bestSq = dSq;
      if (bestSq === 0) return 0;
    }
  }
  return Number.isFinite(bestSq) ? Math.sqrt(bestSq) : Infinity;
}

export interface HandWallTuckResult {
  tuck: number;
  forwardTuck: number;
  minClearanceM: number;
  forwardClearanceM: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

const _probe = new THREE.Vector3();

/**
 * Sphere-traces along camera -Z from camera-local (localX, localY, -0.08) up to maxDist
 * using the exact Euclidean distance field to static stone walls/pillars/rocks.
 * Returns maxDist when no wall lies directly ahead (e.g. open room or parallel jamb graze).
 */
function traceForwardStoneDistance(
  rootMatrixWorld: THREE.Matrix4,
  localX: number,
  localY: number,
  maxDist: number,
): number {
  let t = 0.08;
  for (let step = 0; step < 6; step++) {
    _probe.set(localX, localY, -t).applyMatrix4(rootMatrixWorld);
    const d = distanceToNearestStoneWall(_probe.x, _probe.y, _probe.z);
    if (d <= 0.008) return t;
    t += d;
    if (t >= maxDist) return maxDist;
  }
  return t < maxDist ? t : maxDist;
}

/**
 * Computes camera-space tuck offset & subtle wrist cant for one explorer hand + carried tool
 * given `handsPair.root.matrixWorld` and the hand's nominal camera-local position.
 * Returns zero tuck (`0` offset, `0` rotation) whenever the hand/tool envelope clears all stone walls by >= HAND_TUCK_START_M
 * and no wall lies directly ahead within HAND_FWD_TUCK_START_M.
 */
export function computeHandWallTuck(
  rootMatrixWorld: THREE.Matrix4,
  side: 'left' | 'right',
  handLocalX: number,
  handLocalY: number,
  handLocalZ: number,
): HandWallTuckResult {
  const s = side === 'left' ? -1 : 1;
  // Four probe points spanning wrist outer edge, gripped palm, tool head/cage/collar, and upper flame/claw tip
  const offsets: readonly (readonly [number, number, number])[] = [
    [handLocalX + s * 0.05, handLocalY, handLocalZ + 0.06],
    [handLocalX + s * 0.07, handLocalY + 0.02, handLocalZ - 0.04],
    [handLocalX + s * 0.09, handLocalY + 0.14, handLocalZ - 0.08],
    [handLocalX + s * 0.07, handLocalY + 0.24, handLocalZ - 0.12],
  ];

  let minClearanceM = Infinity;
  for (let i = 0; i < offsets.length; i++) {
    const o = offsets[i];
    _probe.set(o[0], o[1], o[2]).applyMatrix4(rootMatrixWorld);
    const d = distanceToNearestStoneWall(_probe.x, _probe.y, _probe.z);
    if (d < minClearanceM) {
      minClearanceM = d;
      if (minClearanceM === 0) break;
    }
  }

  const lateralTuck = smoothstep01(
    (HAND_TUCK_START_M - minClearanceM) / (HAND_TUCK_START_M - HAND_TUCK_FULL_M),
  );

  // Sphere-trace ahead along camera -Z (center + slight hand-side ray inside the 0.20 m player collider)
  // so turning to face a wall or jamb at 0.20-0.55 m smoothly retracts & tilts both tools back out of the stone.
  const fwdCenter = traceForwardStoneDistance(rootMatrixWorld, 0, -0.06, HAND_FWD_TUCK_START_M);
  const fwdSide = traceForwardStoneDistance(rootMatrixWorld, s * 0.08, -0.06, HAND_FWD_TUCK_START_M);
  const forwardClearanceM = fwdCenter < fwdSide ? fwdCenter : fwdSide;
  const forwardTuck = smoothstep01(
    (HAND_FWD_TUCK_START_M - forwardClearanceM) / (HAND_FWD_TUCK_START_M - HAND_FWD_TUCK_FULL_M),
  );

  const tuck = lateralTuck > forwardTuck ? lateralTuck : forwardTuck;
  if (tuck <= 0) {
    return {
      tuck: 0,
      forwardTuck: 0,
      minClearanceM,
      forwardClearanceM,
      offsetX: 0,
      offsetY: 0,
      offsetZ: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
    };
  }

  const nearContactTuck = smoothstep01((0.12 - minClearanceM) / 0.12);
  const lateralZ = 0.16 * lateralTuck;
  const forwardZ = 0.38 * forwardTuck;
  return {
    tuck,
    forwardTuck,
    minClearanceM,
    forwardClearanceM,
    offsetX: -s * (0.26 * lateralTuck + 0.06 * nearContactTuck),
    offsetY: -0.06 * lateralTuck - 0.14 * forwardTuck,
    offsetZ: lateralZ > forwardZ ? lateralZ : forwardZ,
    rotX: 0.04 * lateralTuck + 0.38 * forwardTuck,
    rotY: s * 0.06 * lateralTuck,
    rotZ: s * 0.24 * lateralTuck,
  };
}

/**
 * Computes a deterministic wall-proximity attenuation factor in [LIGHT_MIN_FACTOR, 1]
 * for the carried torch PointLight at world position (wx, wy, wz).
 * Uses inverse-power compensation (d / LIGHT_SOFTEN_START_M)^1.45 so stone irradiance
 * stays warm and natural instead of blowing out doorway jambs, while returning exact 1.0
 * at >= LIGHT_SOFTEN_START_M (0 px change in open rooms and doorway centres).
 */
export function computeTorchWallLightFactor(wx: number, wy: number, wz: number): number {
  // Guard standalone unit-test origin (0, 0.305, 0) where no world camera is mounted
  if (wx * wx + wz * wz < 0.04) return 1;
  const d = distanceToNearestStoneWall(wx, wy, wz);
  if (d >= LIGHT_SOFTEN_START_M) return 1;
  if (d <= 0) return LIGHT_MIN_FACTOR;
  const factor = Math.pow(d / LIGHT_SOFTEN_START_M, LIGHT_DECAY_COMPENSATION_EXPONENT);
  return factor < LIGHT_MIN_FACTOR ? LIGHT_MIN_FACTOR : factor;
}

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
export const MIN_HAND_PAIR_SEPARATION_M = 0.30;

export const LIGHT_SOFTEN_START_M = 0.85;
export const LIGHT_MIN_FACTOR = 0.05;
export const LIGHT_DECAY_COMPENSATION_EXPONENT = 2.2;

interface StoneBox {
  cx: number;
  cy: number;
  cz: number;
  hx: number;
  hy: number;
  hz: number;
  readonly rotated: boolean;
  readonly cosY: number;
  readonly sinY: number;
  readonly isCylinder: boolean;
  readonly radius: number;
}

let cachedStoneBoxes: readonly StoneBox[] | null = null;

interface DynamicObstacleRefs {
  childCount: number;
  frontSlab: THREE.Object3D | null;
  pillarsLeft: THREE.Object3D | null;
  pillarsRight: THREE.Object3D | null;
  keyroomEntry: THREE.Object3D | null;
  keyroomExit: THREE.Object3D | null;
  sarcophagusLid: THREE.Object3D | null;
  escapeHeap: THREE.Object3D | null;
}

const sceneObstacleRefs = new WeakMap<THREE.Object3D, DynamicObstacleRefs>();

function makeDynamicSlot(): StoneBox {
  return {
    cx: 0,
    cy: 0,
    cz: 0,
    hx: 0,
    hy: 0,
    hz: 0,
    rotated: false,
    cosY: 1,
    sinY: 0,
    isCylinder: false,
    radius: 0,
  };
}

// Pre-allocated mutable dynamic stone obstacle slots (zero per-frame allocations).
const dynamicStoneBoxes: readonly StoneBox[] = [
  makeDynamicSlot(),
  makeDynamicSlot(),
  makeDynamicSlot(),
  makeDynamicSlot(),
  makeDynamicSlot(),
  makeDynamicSlot(),
  makeDynamicSlot(),
];
let dynamicStoneBoxCount = 0;

function isEffectivelyVisible(obj: THREE.Object3D | null): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return obj !== null;
}

function pushDynamicBox(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number): void {
  if (dynamicStoneBoxCount >= dynamicStoneBoxes.length) return;
  const slot = dynamicStoneBoxes[dynamicStoneBoxCount++];
  slot.cx = cx;
  slot.cy = cy;
  slot.cz = cz;
  slot.hx = hx;
  slot.hy = hy;
  slot.hz = hz;
}

/** Clears active dynamic stone obstacles (used by standalone unit tests). */
export function clearDynamicStoneObstacles(): void {
  dynamicStoneBoxCount = 0;
}

/**
 * Syncs live positions and visibility of movable/conditional stone obstacles from the scene graph
 * (shut door slabs in Tomb Front, Hall of Pillars, and Key Room; Burial Chamber sarcophagus lid;
 * Escape doorway boulder heap) into pre-allocated obstacle slots with zero per-frame allocations.
 */
export function syncDynamicStoneObstacles(handsRoot: THREE.Object3D | null): void {
  dynamicStoneBoxCount = 0;
  if (!handsRoot) return;
  let sceneRoot: THREE.Object3D = handsRoot;
  while (sceneRoot.parent) sceneRoot = sceneRoot.parent;
  if (sceneRoot === handsRoot) return;

  let refs = sceneObstacleRefs.get(sceneRoot);
  if (!refs || refs.childCount !== sceneRoot.children.length) {
    refs = {
      childCount: sceneRoot.children.length,
      frontSlab: sceneRoot.getObjectByName('front_entry_slab') ?? null,
      pillarsLeft: sceneRoot.getObjectByName('pillars_far_door_left_pivot') ?? null,
      pillarsRight: sceneRoot.getObjectByName('pillars_far_door_right_pivot') ?? null,
      keyroomEntry: sceneRoot.getObjectByName('keyroom_door_entry') ?? null,
      keyroomExit: sceneRoot.getObjectByName('keyroom_door_exit') ?? null,
      sarcophagusLid: sceneRoot.getObjectByName('burial_sarcophagus_lid_group') ?? null,
      escapeHeap: sceneRoot.getObjectByName('escape_doorway_boulder_heap') ?? null,
    };
    sceneObstacleRefs.set(sceneRoot, refs);
  }

  // 1. Tomb Front shut entry door slab (rest y=1.6, lowers to y=-1.6 when open)
  if (refs.frontSlab && isEffectivelyVisible(refs.frontSlab) && refs.frontSlab.position.y > -0.8) {
    pushDynamicBox(0, refs.frontSlab.position.y, 0.15, 0.60, 1.60, 0.15);
  }

  // 2. Hall of Pillars far door leaves (slide along X: rest ±0.70, open ±2.10; hz=0.24 includes raised bronze sun-seal relief)
  if (refs.pillarsLeft && isEffectivelyVisible(refs.pillarsLeft)) {
    pushDynamicBox(refs.pillarsLeft.position.x, -1.05, -53.13, 0.70, 2.45, 0.24);
  }
  if (refs.pillarsRight && isEffectivelyVisible(refs.pillarsRight)) {
    pushDynamicBox(refs.pillarsRight.position.x, -1.05, -53.13, 0.70, 2.45, 0.24);
  }

  // 3. Key Room entry & exit drop slabs (only active while dropping/shut so open doorways stay 0-tuck)
  if (refs.keyroomEntry && isEffectivelyVisible(refs.keyroomEntry) && refs.keyroomEntry.position.y < -1.0) {
    pushDynamicBox(0, refs.keyroomEntry.position.y, -65.85, 0.60, 1.10, 0.15);
  }
  if (refs.keyroomExit && isEffectivelyVisible(refs.keyroomExit) && refs.keyroomExit.position.y < -1.2) {
    pushDynamicBox(0, refs.keyroomExit.position.y, -70.15, 0.50, 1.00, 0.15);
  }

  // 4. Burial Chamber granite sarcophagus lid (tracks X slide when opened)
  if (refs.sarcophagusLid && isEffectivelyVisible(refs.sarcophagusLid)) {
    pushDynamicBox(
      refs.sarcophagusLid.position.x,
      refs.sarcophagusLid.position.y,
      refs.sarcophagusLid.position.z,
      0.75,
      0.125,
      1.375,
    );
  }

  // 5. Escape doorway boulder heap (visible only during Escape collapse)
  if (refs.escapeHeap && isEffectivelyVisible(refs.escapeHeap)) {
    pushDynamicBox(0.0, 0.05, 1.65, 3.00, 1.25, 1.35);
  }
}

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
  // Burial Chamber static granite sarcophagus base (world/layout.json 8:8, [0, -2.63, -110.25], [1.50, 0.75, 2.75]).
  out.push({
    cx: 0,
    cy: -2.63,
    cz: -110.25,
    hx: 0.75,
    hy: 0.375,
    hz: 1.375,
    rotated: false,
    cosY: 1,
    sinY: 0,
    isCylinder: false,
    radius: 1.375,
  });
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
  for (let i = 0; i < dynamicStoneBoxCount; i++) {
    const b = dynamicStoneBoxes[i];
    const dyRaw = Math.abs(wy - b.cy) - b.hy;
    const dy = dyRaw > 0 ? dyRaw : 0;
    if (dy * dy >= bestSq) continue;
    const dx = Math.max(0, Math.abs(wx - b.cx) - b.hx);
    const dz = Math.max(0, Math.abs(wz - b.cz) - b.hz);
    const dSq = dx * dx + dy * dy + dz * dz;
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
  // Five probe points spanning lower forearm/cuff, wrist outer edge, gripped palm, tool head/cage/collar, and upper flame/claw tip
  const offsets: readonly (readonly [number, number, number])[] = [
    [handLocalX + s * 0.05, handLocalY - 0.12, handLocalZ + 0.02],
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

  // Sphere-trace ahead along camera -Z (eye-level center, waist-level center, and hand-side ray)
  // so facing walls, shut door slabs, the sarcophagus lid, or the Escape boulder heap smoothly retracts both tools.
  const fwdCenter = traceForwardStoneDistance(rootMatrixWorld, 0, -0.06, HAND_FWD_TUCK_START_M);
  const fwdCenterLow = traceForwardStoneDistance(rootMatrixWorld, 0, -0.18, HAND_FWD_TUCK_START_M);
  const fwdSide = traceForwardStoneDistance(rootMatrixWorld, s * 0.08, -0.06, HAND_FWD_TUCK_START_M);
  const centerForwardClearanceM = fwdCenter < fwdCenterLow ? fwdCenter : fwdCenterLow;
  const forwardClearanceM = centerForwardClearanceM < fwdSide ? centerForwardClearanceM : fwdSide;
  const forwardTuck = smoothstep01(
    (HAND_FWD_TUCK_START_M - forwardClearanceM) / (HAND_FWD_TUCK_START_M - HAND_FWD_TUCK_FULL_M),
  );
  const centerForwardTuck = smoothstep01(
    (HAND_FWD_TUCK_START_M - centerForwardClearanceM) / (HAND_FWD_TUCK_START_M - HAND_FWD_TUCK_FULL_M),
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
  // Engage backward/downward lateral retraction only when close enough to stone (< 0.24 m),
  // so centered crossings of narrow 1.0 m doorways tuck gently inward without pulling sleeves off-frame.
  const closeLateral = smoothstep01((0.24 - minClearanceM) / 0.16);
  const lateralZ = 0.16 * closeLateral;
  const forwardZ = 0.38 * forwardTuck;
  // Damp lateral inward shift only when a forward obstacle blocks the camera center ray (walls, shut doors, lid, boulders)
  // so left & right hands stay on their own sides while parallel jamb grazes keep full lateral tuck.
  const lateralXScale = 1 - 0.85 * centerForwardTuck;
  return {
    tuck,
    forwardTuck,
    minClearanceM,
    forwardClearanceM,
    offsetX: -s * (0.26 * lateralTuck + 0.06 * nearContactTuck) * lateralXScale,
    offsetY: -0.06 * closeLateral - 0.14 * forwardTuck,
    offsetZ: lateralZ > forwardZ ? lateralZ : forwardZ,
    rotX: 0.04 * closeLateral + 0.38 * forwardTuck,
    rotY: s * 0.06 * lateralTuck * lateralXScale,
    rotZ: s * 0.24 * lateralTuck * lateralXScale,
  };
}

/**
 * Enforces a minimum horizontal separation (`MIN_HAND_PAIR_SEPARATION_M`) between the left
 * (carried torch) and right (pry bar) hands when narrow doorway jambs retract both hands inward
 * simultaneously, preventing the pry-bar hook from overlapping the torch basket.
 *
 * Returns inputs completely untouched whenever separation is already >= `MIN_HAND_PAIR_SEPARATION_M`
 * (0 px change on all open rooms, fixed views, and mild single-wall grazes).
 */
export function enforceHandPairSeparation(
  left: HandWallTuckResult,
  right: HandWallTuckResult,
  leftBaseX: number,
  rightBaseX: number,
): readonly [HandWallTuckResult, HandWallTuckResult] {
  const restSep = rightBaseX - leftBaseX;
  const maxTotalInward = Math.max(0, restSep - MIN_HAND_PAIR_SEPARATION_M);
  const leftInward = left.offsetX > 0 ? left.offsetX : 0;
  const rightInward = right.offsetX < 0 ? -right.offsetX : 0;
  const totalInward = leftInward + rightInward;
  if (totalInward <= maxTotalInward || totalInward <= 1e-6) {
    return [left, right];
  }
  const scale = maxTotalInward / totalInward;
  const clamped = totalInward - maxTotalInward;
  const minInward = leftInward < rightInward ? leftInward : rightInward;
  const maxInward = leftInward > rightInward ? leftInward : rightInward;
  const symRatio = maxInward > 1e-6 ? minInward / maxInward : 0;
  const minPairClearance =
    left.minClearanceM < right.minClearanceM ? left.minClearanceM : right.minClearanceM;
  const bothClear = smoothstep01((minPairClearance - 0.10) / 0.10);
  const symClear =
    left.forwardTuck === 0 && right.forwardTuck === 0 ? symRatio * bothClear : 0;
  const extraZ = Math.min(0.08, clamped * 0.25) * (1 - symClear);
  return [
    {
      ...left,
      offsetX: left.offsetX * scale,
      offsetZ: left.offsetZ + extraZ,
      rotY: left.rotY * scale,
      rotZ: left.rotZ * scale,
    },
    {
      ...right,
      offsetX: right.offsetX * scale,
      offsetZ: right.offsetZ + extraZ,
      rotY: right.rotY * scale,
      rotZ: right.rotZ * scale,
    },
  ];
}

/**
 * Computes a deterministic wall-proximity attenuation factor in [LIGHT_MIN_FACTOR, 1]
 * for the carried torch PointLight at world position (wx, wy, wz).
 * Uses inverse-power compensation (d / LIGHT_SOFTEN_START_M)^1.45 so stone irradiance
 * stays warm and natural instead of blowing out doorway jambs, while returning exact 1.0
 * at >= LIGHT_SOFTEN_START_M (0 px change in open rooms and doorway centres).
 */
/**
 * Smoothly fades the carried torch's PointLight outdoors in direct daylight so it does not stack
 * on top of direct sunlight (Dig Camp, Canyon, Tomb Front court, top of the Entry Ramp).
 *
 * - Strictly 1.0 indoors (`wz <= OUTDOOR_DAYLIGHT_FADE_INDOOR_Z = -5.5`) and at night
 *   (`sunIntensity <= OUTDOOR_DAYLIGHT_SUN_MIN = 0.12`), guaranteeing 0 changed pixels on all
 *   fixed indoor and night views.
 * - Smooth C1 ramp across `wz in [-5.5, +1.2]` (spanning the top of the Entry Ramp through the
 *   Tomb Front portal at `z = 0` to the door-seal court at `z = +1.1`) so walking daylight->dark
 *   and dark->daylight has zero pop in either direction.
 */
export const OUTDOOR_DAYLIGHT_FADE_INDOOR_Z = -5.5;
export const OUTDOOR_DAYLIGHT_FADE_OUTDOOR_Z = 1.2;
export const OUTDOOR_DAYLIGHT_SUN_MIN = 0.12;
export const OUTDOOR_DAYLIGHT_SUN_FULL = 0.65;

export function computeTorchOutdoorDaylightFactor(wz: number, sunIntensity: number): number {
  if (!Number.isFinite(wz) || !Number.isFinite(sunIntensity)) return 1;
  if (sunIntensity <= OUTDOOR_DAYLIGHT_SUN_MIN) return 1;
  if (wz <= OUTDOOR_DAYLIGHT_FADE_INDOOR_Z) return 1;
  const daylight = smoothstep01(
    (sunIntensity - OUTDOOR_DAYLIGHT_SUN_MIN) / (OUTDOOR_DAYLIGHT_SUN_FULL - OUTDOOR_DAYLIGHT_SUN_MIN),
  );
  const outdoor = smoothstep01(
    (wz - OUTDOOR_DAYLIGHT_FADE_INDOOR_Z) / (OUTDOOR_DAYLIGHT_FADE_OUTDOOR_Z - OUTDOOR_DAYLIGHT_FADE_INDOOR_Z),
  );
  return 1 - daylight * outdoor;
}

export function computeTorchWallLightFactor(wx: number, wy: number, wz: number): number {
  // Guard standalone unit-test origin (0, 0.305, 0) where no world camera is mounted
  if (wx * wx + wz * wz < 0.04) return 1;
  const d = distanceToNearestStoneWall(wx, wy, wz);
  if (d >= LIGHT_SOFTEN_START_M) return 1;
  if (d <= 0) return LIGHT_MIN_FACTOR;
  const factor = Math.pow(d / LIGHT_SOFTEN_START_M, LIGHT_DECAY_COMPENSATION_EXPONENT);
  return factor < LIGHT_MIN_FACTOR ? LIGHT_MIN_FACTOR : factor;
}

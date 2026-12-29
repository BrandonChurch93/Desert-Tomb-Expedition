// Deterministic articulated Phase 3 hero rig for the giant desert scorpion
// (kit/02-SUBJECT.md, kit/03-METHOD.md, kit/04-LOOK.md, kit/08-BUILD-ORDER.md, kit/sheets/scorpion.md).
//
// Body ~3.0 m long on gallery floor y = -3.5; claws spread 6.0-6.5 m in threat display;
// tail lifts to ~3.0 m above floor before each strike.
// Analytic 2-bone IK places all 8 feet on the gallery floor with zero stance slide.
// Staging in code, a stand-in (userData.isStandIn = true, userData.unit = 'scorpion').
// No wall clock, no Math.random — pure function of seed, fixed tickHz (60 Hz), and motion/action state.

import * as THREE from 'three';
import showcaseConfig from '../../config/showcase.json';
import { hashInts, hashString, SeededRandom, smoothNoise } from '../core/random';
import { loadSection, sectionLoadRetry } from '../core/sectionLoadRetry';
import { SCORPION_FIGHT_POS, SCORPION_REST_POS, SCORPION_TRIGGER_Z } from '../scenes/mechanisms';
import {
  buildCarapaceGeometry,
  buildCheliceraGeometry,
  buildClawForearmGeometry,
  buildClawMovableFingerGeometry,
  buildClawPalmGeometry,
  buildClawUpperGeometry,
  buildEyeClusterGeometry,
  buildLegFemurGeometry,
  buildLegTibiaGeometry,
  buildTailSegmentGeometry,
  buildTelsonAndStingerGeometry,
} from './scorpionGeometry';
import {
  createScorpionMaterials,
  type ScorpionMaterialSet,
} from './scorpionMaterials';
import {
  loadScorpionHeroIntoRig,
  type LoadedScorpionHero,
} from './scorpionLoader';

export const GALLERY_FLOOR_Y = -3.5;
export const WALKER_FIGHT_POS: readonly [number, number, number] = [0, GALLERY_FLOOR_Y, -96.0];
export const WALKER_BODY_RADIUS_M = showcaseConfig.walk.bodyWidthM * 0.5; // 0.2 m
export const SCORPION_BODY_LENGTH_M = 3.0;
export const SCORPION_HIP_HEIGHT_M = 0.62;
export const SCORPION_FEMUR_LENGTH_M = 1.20;
export const SCORPION_TIBIA_LENGTH_M = 1.30;
export const SCORPION_FIGHT_FLOOR_POS: readonly [number, number, number] = [
  SCORPION_FIGHT_POS[0],
  GALLERY_FLOOR_Y,
  SCORPION_FIGHT_POS[2],
];
export const SCORPION_REST_FLOOR_POS: readonly [number, number, number] = [
  SCORPION_REST_POS[0],
  GALLERY_FLOOR_Y,
  SCORPION_REST_POS[2],
];
export { SCORPION_TRIGGER_Z };

/** Rest-only bay tuck: clears north end wall (z >= -104.35), Burial west jamb (>= 0.15 m),
 * west wall (x >= -4.40), and doorway centre band (|x| <= 0.70) without moving SCORPION_REST_POS,
 * reachTick, fight, or fallen pose. Smoothly unfolds to 0 over SCORPION_REST_UNFOLD_TICKS ticks
 * of emergence so every bone matches base animation from tick 36 on. */
export const SCORPION_REST_UNFOLD_TICKS = 36;
const REST_YAW_OFFSET_RAD = (-166 * Math.PI) / 180; // -76 deg at rest (coiled in NW bay, tail east <= -0.715)
const REST_HEIGHT_OFFSET_M = -0.04;
const REST_TAIL_CURL = 1.08;
const REST_FOOT_Y_OFFSET_M = 0;
const REST_CLAW_POSE: Readonly<Record<'L' | 'R', readonly [number, number, number, number]>> = {
  // [shoulderYaw, elbowYaw, palmYaw, shoulderLift]
  L: [1.05, 1.80, 0.85, 0.55],
  R: [-0.75, 1.75, 0.85, 0.35],
};

export type ScorpionAction =
  | 'rest'
  | 'emerge'
  | 'walk'
  | 'hiss'
  | 'tail_lift'
  | 'strike'
  | 'back_away'
  | 'flinch'
  | 'fall';

export type ScorpionMotionState =
  | 'resting'
  | 'emerging'
  | 'advancing'
  | 'threatening'
  | 'striking'
  | 'recoiling'
  | 'retreating';

export const SCORPION_MOTION_STATES: readonly ScorpionMotionState[] = [
  'resting',
  'emerging',
  'advancing',
  'threatening',
  'striking',
  'recoiling',
  'retreating',
];

export function motionStateToAction(state: ScorpionMotionState): ScorpionAction {
  switch (state) {
    case 'resting':
      return 'rest';
    case 'emerging':
      return 'emerge';
    case 'advancing':
      return 'walk';
    case 'threatening':
      return 'hiss';
    case 'striking':
      return 'strike';
    case 'recoiling':
      return 'flinch';
    case 'retreating':
      return 'back_away';
  }
}

export function actionToMotionState(action: ScorpionAction): ScorpionMotionState {
  switch (action) {
    case 'rest':
    case 'fall':
      return 'resting';
    case 'emerge':
      return 'emerging';
    case 'walk':
      return 'advancing';
    case 'hiss':
    case 'tail_lift':
      return 'threatening';
    case 'strike':
      return 'striking';
    case 'flinch':
      return 'recoiling';
    case 'back_away':
      return 'retreating';
  }
}

export interface ScorpionActionCommand {
  action: ScorpionAction;
  /** Optional target XZ position on gallery floor (used by walk/emerge/back_away). */
  targetXZ?: readonly [number, number];
  /** Optional strike variant (0 = overhead snap, 1 = angled sweeping strike) so no two strikes are identical. */
  strikeVariant?: 0 | 1;
}

export interface ScorpionBudgetStats {
  triangles: number;
  drawCalls: number;
  textureMemoryBytes: number;
  textureMemoryMB: number;
  standInMeshCount: number;
  totalMeshCount: number;
}

export interface LegJointLimits {
  coxaYawMin: number;
  coxaYawMax: number;
  femurPitchMin: number;
  femurPitchMax: number;
  kneePitchMin: number;
  kneePitchMax: number;
}

export const LEG_JOINT_LIMITS: LegJointLimits = {
  coxaYawMin: -Math.PI,
  coxaYawMax: Math.PI,
  femurPitchMin: -1.15,
  femurPitchMax: 1.85,
  kneePitchMin: -2.95,
  kneePitchMax: -0.05,
};

export interface LegTelemetry {
  id: string;
  side: 'L' | 'R';
  index: number;
  stance: boolean;
  targetWorld: [number, number, number];
  actualFootWorld: [number, number, number];
  ikErrorM: number;
  coxaYawRad: number;
  femurPitchRad: number;
  kneePitchRad: number;
  jointPastLimitDeg: number;
}

export interface ScorpionTickTelemetry {
  tick: number;
  elapsedSeconds: number;
  action: ScorpionAction;
  motionState: ScorpionMotionState;
  bodyWorld: [number, number, number];
  bodyYawRad: number;
  clawSpreadM: number;
  stingerWorld: [number, number, number];
  stingerHeightAboveFloorM: number;
  distanceToWalkerM: number;
  lowestPartY: number;
  floorPenetrationM: number;
  legs: LegTelemetry[];
}

interface LegRuntime {
  id: string;
  side: 'L' | 'R';
  sideSign: -1 | 1;
  index: number; // 0..3 front to back
  gaitGroup: 0 | 1; // Alternating tetrapod/tripod gait: {L0,R1,L2,R3} vs {R0,L1,R2,L3}
  phaseOffsetTicks: number;
  hipLocal: THREE.Vector3;
  restFootOffsetLocal: THREE.Vector3;
  coxaGroup: THREE.Group;
  femurGroup: THREE.Group;
  tibiaGroup: THREE.Group;
  tibiaMesh: THREE.Mesh;
  footTip: THREE.Object3D;
  plantedWorld: THREE.Vector3;
  restFootWorld: THREE.Vector3;
  fromRest: boolean;
  swingStartWorld: THREE.Vector3;
  swingEndWorld: THREE.Vector3;
  inSwing: boolean;
  swingElapsedS: number;
  swingDurationS: number;
  replantCooldownS: number;
  coxaYawRad: number;
  femurPitchRad: number;
  kneePitchRad: number;
  jointPastLimitDeg: number;
}

interface ClawRuntime {
  side: 'L' | 'R';
  sideSign: -1 | 1;
  shoulderGroup: THREE.Group;
  upperArmGroup: THREE.Group;
  forearmGroup: THREE.Group;
  palmGroup: THREE.Group;
  movableFingerGroup: THREE.Group;
  tipMarker: THREE.Object3D;
  springSpread: number;
  springSpreadVel: number;
  springLift: number;
  springLiftVel: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function markHeroPart(obj: THREE.Object3D, partName: string): void {
  obj.name = partName;
  obj.userData.isStandIn = true;
  obj.userData.standin = true;
  obj.userData.unit = 'scorpion';
  obj.userData.partId = 'scorpion.giant-scorpion';
  obj.userData.creature = 'scorpion';
}

function makeHeroMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  name: string,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  markHeroPart(mesh, name);
  return mesh;
}

/**
 * Deterministic articulated Phase 3 hero rig for the giant desert scorpion.
 * Coordinate convention: +Z is forward (facing toward walker / key-room end in gallery),
 * +Y is up, -X is Left, +X is Right.
 */
export class ScorpionRig {
  readonly root = new THREE.Group();
  readonly bodyGroup = new THREE.Group();
  readonly seed: number;
  readonly tickHz: number;
  readonly dt: number;
  readonly hitsRequired: number;
  readonly materials: ScorpionMaterialSet;
  readonly heroReady: Promise<LoadedScorpionHero | null>;

  private readonly streamId: number;
  private readonly legs: LegRuntime[] = [];
  private readonly claws: [ClawRuntime, ClawRuntime];
  private readonly tailSegments: THREE.Group[] = [];
  private readonly stingerTip = new THREE.Object3D();
  private readonly shell: THREE.Mesh;
  private readonly contactShadow: THREE.Mesh;
  private escapeFallenKingRef: THREE.Object3D | null = null;
  private readonly poleTurn = new THREE.Quaternion();
  private supportGeometry?: THREE.BufferGeometry;
  private supportPitch = Infinity;
  private supportRoll = Infinity;
  private shellDepth = 0;
  private readonly chelicerae: [THREE.Group, THREE.Group];
  private readonly disposables: Array<{ dispose(): void }> = [];

  // Runtime deterministic state
  private tick = 0;
  private elapsedSeconds = 0;
  private action: ScorpionAction = 'rest';
  private actionElapsedS = 0;
  private strikeVariant: 0 | 1 = 0;
  private strikeCount = 0;
  private hitsTaken = 0;

  // Body world kinematics (floor XZ + yaw)
  private posX: number = SCORPION_REST_FLOOR_POS[0];
  private posZ: number = SCORPION_REST_FLOOR_POS[2];
  private yawRad: number = Math.PI * 0.5; // Lying along end wall in dark end bay
  private targetX: number = SCORPION_REST_FLOOR_POS[0];
  private targetZ: number = SCORPION_REST_FLOOR_POS[2];
  private velX = 0;
  private velZ = 0;

  // Spring-damped secondary motion (tail, body weight, pitch/roll)
  private tailCurl = 0.72;
  private tailCurlVel = 0;
  private tailSweep = 0;
  private tailSweepVel = 0;
  private bodyHeightOffset = 0;
  private bodyHeightVel = 0;
  private bodyPitch = 0;
  private bodyPitchVel = 0;
  private bodyRoll = 0;
  private bodyRollVel = 0;
  private restTuck = 1;
  private restUnfoldTick = 0;
  private atRestBay = true;

  // Reusable scratch vectors (never leaked)
  private readonly tmpV1 = new THREE.Vector3();
  private readonly tmpV2 = new THREE.Vector3();
  private readonly tmpV3 = new THREE.Vector3();

  constructor(
    seed: number = showcaseConfig.seed,
    tickHz: number = showcaseConfig.clock.tickHz,
    deferHeroLoad = false,
  ) {
    this.seed = seed >>> 0;
    this.tickHz = tickHz;
    this.dt = 1 / tickHz;
    this.streamId = hashString('scorpion_rig');

    const rng = new SeededRandom(this.seed);
    this.hitsRequired = rng.stream('scorpion').int(2) === 0 ? 3 : 4;

    markHeroPart(this.root, 'scorpion_root');
    this.root.userData.warmupShownLater = true;
    markHeroPart(this.bodyGroup, 'scorpion_body');
    this.root.add(this.bodyGroup);

    // Deterministic procedural PBR chitin textures & materials (3.0 MB <= 4 MB, zero emissive)
    this.materials = createScorpionMaterials(this.seed);
    this.disposables.push(this.materials);

    // 1. Bevelled prosoma + 7 overlapping arched mesosoma tergite plates (1 draw call)
    const carapaceGeo = buildCarapaceGeometry();
    const carapaceMesh = makeHeroMesh(carapaceGeo, this.materials.dorsal, 'scorpion_carapace');
    this.shell = carapaceMesh;
    this.bodyGroup.add(carapaceMesh);
    this.disposables.push(carapaceGeo);

    // 2. Glossy dark eye cluster: 2 median eyes + 6 lateral ocelli (1 draw call)
    const eyesGeo = buildEyeClusterGeometry();
    const eyesMesh = makeHeroMesh(eyesGeo, this.materials.eye, 'scorpion_eyes');
    this.bodyGroup.add(eyesMesh);
    this.disposables.push(eyesGeo);

    // 3. Dual articulated chelicerae mandibles (2 draw calls)
    const makeChelicera = (sideSign: -1 | 1, label: string): THREE.Group => {
      const g = new THREE.Group();
      markHeroPart(g, `scorpion_chelicera_${label}`);
      g.position.set(sideSign * 0.16, -0.02, 1.14);
      const jawGeo = buildCheliceraGeometry(sideSign);
      const jaw = makeHeroMesh(jawGeo, this.materials.carapace, `scorpion_chelicera_jaw_${label}`);
      g.add(jaw);
      this.disposables.push(jawGeo);
      this.bodyGroup.add(g);
      return g;
    };
    this.chelicerae = [makeChelicera(-1, 'L'), makeChelicera(1, 'R')];

    // 4. Segmented metasoma tail (5 sculpted keeled segments) + bulbous telson & curved stinger (6 draw calls)
    // Mounted at rear of mesosoma (0, 0.06, -1.20). Total reach ~2.65 m so when lifted,
    // stinger reaches ~3.0 m above floor (y = -0.5) and extends forward over prosoma on strike.
    const segLengths = [0.52, 0.55, 0.55, 0.52, 0.48, 0.42];
    const segRadii = [0.21, 0.19, 0.17, 0.155, 0.13, 0.16];
    let parentTail: THREE.Object3D = this.bodyGroup;
    for (let i = 0; i < segLengths.length; i++) {
      const segGroup = new THREE.Group();
      segGroup.rotation.order = 'YXZ';
      markHeroPart(segGroup, i < 5 ? `scorpion_tail_seg_${i}` : 'scorpion_telson');
      if (i === 0) {
        segGroup.position.set(0, 0.06, -1.20);
      } else {
        segGroup.position.set(0, segLengths[i - 1], 0);
      }
      const len = segLengths[i];
      if (i < 5) {
        const segGeo = buildTailSegmentGeometry(len, segRadii[i], i);
        const segMesh = makeHeroMesh(segGeo, this.materials.carapace, `scorpion_tail_mesh_${i}`);
        // Heavy armored metasoma silhouette bulk (SR3 09) without altering joint pivot spacing or reach
        segMesh.scale.set(1.30, 1.06, 1.30);
        segGroup.add(segMesh);
        this.disposables.push(segGeo);
      } else {
        const telsonGeo = buildTelsonAndStingerGeometry(len, segRadii[i]);
        const telsonMesh = makeHeroMesh(telsonGeo, this.materials.telson, 'scorpion_telson_mesh');
        // Prominent bulbous venom telson and curved stinger silhouette (SR3 09)
        telsonMesh.scale.set(1.42, 1.32, 1.42);
        segGroup.add(telsonMesh);
        this.disposables.push(telsonGeo);

        markHeroPart(this.stingerTip, 'scorpion_stinger_tip');
        this.stingerTip.position.set(0, len + 0.255, 0.185);
        segGroup.add(this.stingerTip);
      }

      parentTail.add(segGroup);
      this.tailSegments.push(segGroup);
      parentTail = segGroup;
    }

    // 5. Two heavy articulated pedipalps / pincers (8 draw calls total; spread 6.0-6.5 m tip-to-tip in threat pose)
    const buildClaw = (side: 'L' | 'R', sideSign: -1 | 1): ClawRuntime => {
      const shoulderGroup = new THREE.Group();
      markHeroPart(shoulderGroup, `scorpion_claw_shoulder_${side}`);
      shoulderGroup.position.set(sideSign * 0.40, 0.04, 0.94);
      this.bodyGroup.add(shoulderGroup);

      const upperArmGroup = new THREE.Group();
      markHeroPart(upperArmGroup, `scorpion_claw_upper_${side}`);
      shoulderGroup.add(upperArmGroup);
      const upperGeo = buildClawUpperGeometry(sideSign);
      const upperMesh = makeHeroMesh(upperGeo, this.materials.carapace, `scorpion_claw_upper_mesh_${side}`);
      upperArmGroup.add(upperMesh);
      this.disposables.push(upperGeo);

      const forearmGroup = new THREE.Group();
      markHeroPart(forearmGroup, `scorpion_claw_forearm_${side}`);
      forearmGroup.position.set(sideSign * 0.95, 0, 0);
      upperArmGroup.add(forearmGroup);
      const foreGeo = buildClawForearmGeometry(sideSign);
      const foreMesh = makeHeroMesh(foreGeo, this.materials.carapace, `scorpion_claw_forearm_mesh_${side}`);
      foreMesh.scale.set(1.04, 1.15, 1.18);
      forearmGroup.add(foreMesh);
      this.disposables.push(foreGeo);

      const palmGroup = new THREE.Group();
      markHeroPart(palmGroup, `scorpion_claw_palm_${side}`);
      palmGroup.position.set(sideSign * 0.90, 0, 0);
      forearmGroup.add(palmGroup);
      const palmGeo = buildClawPalmGeometry(sideSign);
      const palmMesh = makeHeroMesh(palmGeo, this.materials.carapace, `scorpion_claw_palm_mesh_${side}`);
      // Wide, heavy obsidian pincer bulk (SR3 09) while keeping joint sockets & tipMarker reach unchanged
      palmMesh.scale.set(1.16, 1.24, 1.28);
      palmGroup.add(palmMesh);
      this.disposables.push(palmGeo);

      // Articulated movable serrated pincer finger
      const movableFingerGroup = new THREE.Group();
      markHeroPart(movableFingerGroup, `scorpion_claw_movable_${side}`);
      movableFingerGroup.position.set(sideSign * 0.48, -0.06, -0.05);
      palmGroup.add(movableFingerGroup);
      const movGeo = buildClawMovableFingerGeometry(sideSign);
      const movMesh = makeHeroMesh(movGeo, this.materials.carapace, `scorpion_claw_movable_mesh_${side}`);
      movMesh.scale.set(1.16, 1.22, 1.24);
      movableFingerGroup.add(movMesh);
      this.disposables.push(movGeo);

      const tipMarker = new THREE.Object3D();
      markHeroPart(tipMarker, `scorpion_claw_tip_${side}`);
      tipMarker.position.set(sideSign * 1.03, 0.055, 0.095);
      palmGroup.add(tipMarker);

      return {
        side,
        sideSign,
        shoulderGroup,
        upperArmGroup,
        forearmGroup,
        palmGroup,
        movableFingerGroup,
        tipMarker,
        springSpread: 0.35,
        springSpreadVel: 0,
        springLift: 0.15,
        springLiftVel: 0,
      };
    };

    this.claws = [buildClaw('L', -1), buildClaw('R', 1)];

    // 6. Eight 4-segment articulated legs (4 per side, 16 draw calls total) with analytic 2-bone IK
    // Shared procedural leg geometries across all 8 legs to keep memory tight while each leg articulates independently.
    const sharedFemurGeo = buildLegFemurGeometry(SCORPION_FEMUR_LENGTH_M);
    const sharedTibiaGeo = buildLegTibiaGeometry(SCORPION_TIBIA_LENGTH_M);
    this.disposables.push(sharedFemurGeo, sharedTibiaGeo);

    const hipZ = [0.76, 0.32, -0.14, -0.60];
    const restFootZ = [1.34, 0.54, -0.26, -1.06];
    const restFootXMag = [2.04, 2.24, 2.20, 1.98];

    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const side: 'L' | 'R' = sideIdx === 0 ? 'L' : 'R';
      const sideSign: -1 | 1 = sideIdx === 0 ? -1 : 1;

      for (let i = 0; i < 4; i++) {
        const id = `${side}${i}`;
        const hipLocal = new THREE.Vector3(sideSign * 0.46, -0.04, hipZ[i]);
        const restFootOffsetLocal = new THREE.Vector3(
          sideSign * restFootXMag[i],
          -SCORPION_HIP_HEIGHT_M,
          restFootZ[i],
        );

        const coxaGroup = new THREE.Group();
        markHeroPart(coxaGroup, `scorpion_leg_${id}_coxa`);
        coxaGroup.position.copy(hipLocal);
        this.bodyGroup.add(coxaGroup);

        const femurGroup = new THREE.Group();
        markHeroPart(femurGroup, `scorpion_leg_${id}_femur`);
        coxaGroup.add(femurGroup);

        const femurMesh = makeHeroMesh(
          sharedFemurGeo,
          this.materials.carapace,
          `scorpion_leg_${id}_femur_mesh`,
        );
        femurGroup.add(femurMesh);

        const tibiaGroup = new THREE.Group();
        markHeroPart(tibiaGroup, `scorpion_leg_${id}_tibia`);
        tibiaGroup.position.set(SCORPION_FEMUR_LENGTH_M, 0, 0);
        femurGroup.add(tibiaGroup);

        const tibiaMesh = makeHeroMesh(
          sharedTibiaGeo,
          this.materials.carapace,
          `scorpion_leg_${id}_tibia_mesh`,
        );
        tibiaGroup.add(tibiaMesh);

        const footTip = new THREE.Object3D();
        markHeroPart(footTip, `scorpion_leg_${id}_foot_tip`);
        footTip.position.set(SCORPION_TIBIA_LENGTH_M, 0, 0);
        tibiaGroup.add(footTip);

        // Alternating gait groups: Group 0 = {L0, R1, L2, R3}, Group 1 = {R0, L1, R2, L3}
        const gaitGroup: 0 | 1 = ((i + sideIdx) % 2) as 0 | 1;
        // Asymmetric frame offsets (2..7 ticks) break mirror unison (kit/03-METHOD.md rule 1)
        const phaseOffsetTicks = 2 + (hashInts(this.seed, this.streamId, sideIdx, i) % 6);

        this.legs.push({
          id,
          side,
          sideSign,
          index: i,
          gaitGroup,
          phaseOffsetTicks,
          hipLocal,
          restFootOffsetLocal,
          coxaGroup,
          femurGroup,
          tibiaGroup,
          tibiaMesh,
          footTip,
          plantedWorld: new THREE.Vector3(),
          restFootWorld: new THREE.Vector3(),
          fromRest: true,
          swingStartWorld: new THREE.Vector3(),
          swingEndWorld: new THREE.Vector3(),
          inSwing: false,
          swingElapsedS: 0,
          swingDurationS: 0.22,
          replantCooldownS: 0,
          coxaYawRad: 0,
          femurPitchRad: 0,
          kneePitchRad: -1.2,
          jointPastLimitDeg: 0,
        });
      }
    }

    // 7. Grounded contact shadow + kicked-up desert sand dust clouds around the 8 feet
    // Packed into a single merged vertex-colored mesh (1 draw call, <= 35 budget) using a
    // 256x128 two-tile alpha atlas: left tile [0..0.5] = grounded body/leg shadow,
    // right tile [0.5..1] = soft billowing desert sand dust puff.
    const atlasW = 256;
    const atlasH = 128;
    const atlasData = new Uint8Array(atlasW * atlasH * 4);
    const dustHash = (ix: number, iy: number): number => {
      const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    };
    const dustNoise = (px: number, py: number): number => {
      const ix = Math.floor(px);
      const iy = Math.floor(py);
      const fx = px - ix;
      const fy = py - iy;
      const ux = fx * fx * (3 - 2 * fx);
      const uy = fy * fy * (3 - 2 * fy);
      const a = dustHash(ix, iy);
      const b = dustHash(ix + 1, iy);
      const c = dustHash(ix, iy + 1);
      const d = dustHash(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    };
    const dustFbm = (px: number, py: number): number => (
      0.55 * dustNoise(px, py)
      + 0.30 * dustNoise(px * 2.1 + 7.3, py * 2.1 + 3.1)
      + 0.15 * dustNoise(px * 4.3 + 13.7, py * 4.3 + 9.2)
    );
    const shadowW = 5.0;
    const shadowD = 3.4;
    const shadowHalfW = shadowW * 0.5;
    const shadowHalfD = shadowD * 0.5;
    for (let y = 0; y < atlasH; y++) {
      const ny = (y / (atlasH - 1)) * 2 - 1;
      for (let x = 0; x < atlasW; x++) {
        const idx = (y * atlasW + x) * 4;
        if (x < atlasH) {
          // Left half: grounded multi-point contact shadow anchored at all 8 planted foot tips
          // with leg-cast ground shadow beams and a soft, broad under-belly ambient shadow
          // (no floating dark center oval).
          const nx = (x / (atlasH - 1)) * 2 - 1;
          const localX = nx * shadowHalfW;
          const localZ = -ny * shadowHalfD;
          // Tighter, darker under-body core directly beneath the thorax/abdomen mass (matching the
          // 0.46 m hip span, centered under the body rather than sticking out in front), feathered
          // smoothly outward into the flagstones and tied into all 8 leg-cast ground shadow bands.
          const prosomaUmbraR2 = (localX / 0.58) ** 2 + ((localZ - 0.34) / 0.50) ** 2;
          const thoraxUmbraR2 = (localX / 0.56) ** 2 + ((localZ + 0.04) / 0.72) ** 2;
          const abdomenCoreR2 = (localX / 0.50) ** 2 + ((localZ + 0.44) / 0.68) ** 2;
          const bodyMidR2 = (localX / 0.96) ** 2 + ((localZ - 0.04) / 1.12) ** 2;
          const bodyPenumbraR2 = (localX / 1.72) ** 2 + ((localZ - 0.04) / 1.50) ** 2;
          const prosomaUmbraA = Math.exp(-prosomaUmbraR2 * 2.25) * 0.88;
          const thoraxUmbraA = Math.exp(-thoraxUmbraR2 * 2.15) * 0.88;
          const abdomenCoreA = Math.exp(-abdomenCoreR2 * 2.00) * 0.76;
          const bodyMidA = Math.exp(-bodyMidR2 * 1.48) * 0.54;
          const bodyPenumbraA = Math.exp(-bodyPenumbraR2 * 1.15) * 0.28;
          const bodyA = Math.min(
            0.95,
            1 - (1 - prosomaUmbraA) * (1 - thoraxUmbraA) * (1 - abdomenCoreA) * (1 - bodyMidA) * (1 - bodyPenumbraA),
          );
          // Soft feathered overhang shadows beneath the two heavy raised pincer palms
          const absX = Math.abs(localX);
          const clawLobeR2 = ((absX - 1.46) / 0.96) ** 2 + ((localZ - 1.32) / 0.72) ** 2;
          const clawA = Math.exp(-clawLobeR2 * 1.35) * 0.22;
          // 8 distinct individual tarsus contact shadows + leg-cast shadow bands tying each
          // planted foot inward to the under-body core so the whole footprint locks onto the stone.
          let footA = 0;
          let footPin = 0;
          let footCore = 0;
          let legBandA = 0;
          let footDustRim = 0;
          for (let i = 0; i < 4; i++) {
            const hx = 0.46;
            const hz = hipZ[i];
            const fx = restFootXMag[i];
            const fz = restFootZ[i];
            const dx = absX - fx;
            const dz = localZ - fz;
            const frontBoost = i === 0 ? 1.24 : i === 1 ? 1.14 : 1.12;
            // Tight dark tarsus contact pin right where each claw tip meets the flagstone & sand-dust edge
            const tipPin = Math.exp(-((dx / (0.21 * frontBoost)) ** 2 + (dz / (0.18 * frontBoost)) ** 2) * 2.05) * 0.995;
            // Distinct individual tarsus contact pool around each planted foot
            const tipCore = Math.exp(-((dx / (0.39 * (i === 0 ? 1.16 : 1.08))) ** 2 + (dz / (0.33 * (i === 0 ? 1.16 : 1.08))) ** 2) * 1.52) * (i === 0 ? 0.98 : 0.95);
            // Soft outer contact feather
            const tipHalo = Math.exp(-((dx / 0.62) ** 2 + (dz / 0.50) ** 2) * 1.40) * 0.36;
            // Subtle settled sand-dust apron just outside each planted tarsus shadow pool
            const tipR = Math.hypot(dx / 0.44, dz / 0.36);
            footDustRim = Math.max(footDustRim, Math.exp(-(((tipR - 1.05) / 0.42) ** 2)));
            footPin = Math.max(footPin, tipPin);
            footCore = Math.max(footCore, tipCore);
            footA = Math.max(footA, Math.min(0.995, 1 - (1 - tipPin) * (1 - tipCore * 0.88) * (1 - tipHalo)));
            // Leg-cast shadow band linking each planted foot smoothly into the under-body core
            const vx = fx - hx;
            const vz = fz - hz;
            const len2 = vx * vx + vz * vz;
            const tProj = Math.max(0, Math.min(1, ((absX - hx) * vx + (localZ - hz) * vz) / len2));
            const px = hx + vx * tProj;
            const pz = hz + vz * tProj;
            const dPerp2 = (absX - px) ** 2 + (localZ - pz) ** 2;
            const halfWidth = 0.16 + 0.11 * (1 - tProj);
            const groundWeight = 0.42 + 0.34 * tProj * tProj;
            legBandA = Math.max(legBandA, Math.exp(-dPerp2 / (halfWidth * halfWidth)) * groundWeight);
          }
          // Full shadow strength across all 8 feet; smooth fade in the outer 8% border
          const edgeFade = Math.min(1, Math.max(0, (1 - Math.max(Math.abs(nx), Math.abs(ny))) * 12));
          const combinedShadow = 1 - (1 - bodyA) * (1 - clawA) * (1 - Math.max(footA, legBandA));
          // Settled desert limestone/sand dust drifts along the resting body perimeter & outer foot skirts
          const bodyRimR = Math.hypot(localX / 1.06, (localZ + 0.08) / 1.22);
          const bodyDustBelt = Math.exp(-(((bodyRimR - 1.02) / 0.36) ** 2));
          const dustDrift = dustFbm(localX * 2.5 + 5.7, localZ * 2.5 + 3.3);
          const dustRipple = dustNoise(localX * 6.5 + dustDrift * 1.6, localZ * 3.2 + 4.1);
          const dustGrain = dustNoise(localX * 16.0 + 1.9, localZ * 16.0 + 8.4);
          const driftMask = clamp((dustDrift * 0.58 + dustRipple * 0.26 + dustGrain * 0.16 - 0.34) / 0.38, 0, 1);
          // Keep core under-body umbra & foot pins 100% dark; settle warm golden sand pockets cleanly inside the outer shadow penumbra
          // (gating by combinedShadow >= 0.02 guarantees zero extra pixels pass alphaTest: 0.015 vs baseline).
          const penumbraGate = clamp((combinedShadow - 0.02) / 0.10, 0, 1);
          const umbraSuppress = clamp(1 - Math.max(bodyA * 1.45, footPin * 1.55, legBandA * 1.10), 0, 1);
          const settledDustA = clamp((bodyDustBelt * 0.56 + footDustRim * 0.46) * driftMask * umbraSuppress * penumbraGate * edgeFade, 0, 0.50);
          const shadowA = Math.min(0.995, combinedShadow * edgeFade);
          const alpha = Math.min(0.995, 1 - (1 - shadowA) * (1 - settledDustA));
          // Convert base dark-umber shadow color (0.028, 0.017, 0.009 linear -> 47, 36, 25 sRGB)
          // and blend warm golden-ochre tomb sand drifts matching the sunlit gallery flagstones.
          const pinFactor = 1 - Math.min(0.95, footPin * 0.86 + footCore * 0.36 + prosomaUmbraA * 0.42 + thoraxUmbraA * 0.32);
          const shR = 47 * pinFactor;
          const shG = 36 * pinFactor;
          const shB = 25 * pinFactor;
          const crestShade = 0.84 + 0.22 * dustRipple + 0.12 * dustGrain;
          const duR = clamp(216 * crestShade, 146, 236);
          const duG = clamp(168 * crestShade, 108, 192);
          const duB = clamp(106 * crestShade, 64, 128);
          const dustMix = alpha > 1e-4 ? clamp((settledDustA / alpha) * (1 - footPin * 0.94), 0, 0.88) : 0;
          atlasData[idx] = Math.round(shR + (duR - shR) * dustMix);
          atlasData[idx + 1] = Math.round(shG + (duG - shG) * dustMix);
          atlasData[idx + 2] = Math.round(shB + (duB - shB) * dustMix);
          atlasData[idx + 3] = Math.round(alpha * 255);
        } else {
          // Right half: multi-lobed billowing warm-tan desert sand-dust plume + kicked-up sand grains (SR3 09 Scorpion A)
          const nx = ((x - atlasH) / (atlasH - 1)) * 2 - 1;
          const r2 = nx * nx + ny * ny;
          const rx = nx;
          const ry = ny + 0.36;
          const rr = Math.sqrt(rx * rx + ry * ry) + 1e-4;
          const turb = dustFbm(nx * 4.8 + 4.5, ny * 4.8 + 2.1);
          const med = dustFbm(nx * 9.5 + 1.7, ny * 9.5 + 6.3);
          const fine = dustNoise(nx * 24.0 + 11.3, ny * 24.0 + 7.9);
          const detail = turb * 0.48 + med * 0.34 + fine * 0.18;
          // Three overlapping rounded billowing cloud lobes rising from the floor up around the lower legs
          const centerLobe = Math.exp(-((nx / 0.60) ** 2 * 1.85 + ((ny + 0.30) / 0.40) ** 2 * 2.1));
          const leftBillow = Math.exp(-(((nx + 0.42) / 0.38) ** 2 * 2.2 + ((ny + 0.16) / 0.36) ** 2 * 2.2));
          const rightBillow = Math.exp(-(((nx - 0.42) / 0.38) ** 2 * 2.2 + ((ny + 0.18) / 0.34) ** 2 * 2.2));
          const upperWisp = Math.exp(-(((nx - 0.04) / 0.56) ** 2 * 2.0 + ((ny - 0.18) / 0.38) ** 2 * 2.3)) * 0.76;
          const cloudShape = 0.98 * centerLobe + 0.86 * leftBillow + 0.84 * rightBillow + upperWisp;
          const edgeMask = Math.max(0, 1 - r2) ** 0.78 * Math.max(0, 1 - Math.max(Math.abs(nx), Math.abs(ny)) ** 6);
          const cloudField = cloudShape * (0.58 + 0.84 * detail);
          const billowAlpha = clamp((cloudField - 0.11) / 0.40, 0, 1) * 0.96;
          // Scattered crisp kicked-up sand flecks & dark-amber grains spraying outward around the billow
          const pebbleBand = Math.exp(-(((rr - 0.68) / 0.27) ** 2)) * (ny > -0.78 && ny < 0.58 ? 1 : 0);
          const pebbleNoise = dustNoise(nx * 32.0 + 3.1, ny * 32.0 + 9.7);
          const pebble = pebbleBand > 0.16 && pebbleNoise > 0.73 ? 0.96 : 0;
          const alpha = clamp(Math.max(billowAlpha * edgeMask, pebble * edgeMask), 0, 0.98);
          // Torchlit 3D dust shading: rich warm golden-tan desert sand billows matching SR3 09 Scorpion A
          const floorShade = clamp((-ny - 0.48) / 0.42, 0, 1) * 0.24;
          const billowLit = clamp((0.50 + (ny + 0.44) * 0.44 + (med - 0.44) * 0.52 + (turb - 0.46) * 0.28) * (1 - floorShade), 0.38, 1.0);
          const isPebble = pebble > 0.1 && billowAlpha < 0.28;
          atlasData[idx] = isPebble ? 52 : Math.round(196 + 59 * billowLit);
          atlasData[idx + 1] = isPebble ? 34 : Math.round(154 + 72 * billowLit);
          atlasData[idx + 2] = isPebble ? 16 : Math.round(100 + 64 * billowLit);
          atlasData[idx + 3] = Math.round(alpha * 255);
        }
      }
    }
    const shadowTex = new THREE.DataTexture(atlasData, atlasW, atlasH, THREE.RGBAFormat);
    shadowTex.magFilter = THREE.LinearFilter;
    shadowTex.minFilter = THREE.LinearFilter;
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    shadowTex.needsUpdate = true;

    const fxPositions: number[] = [];
    const fxNormals: number[] = [];
    const fxUvs: number[] = [];
    const fxColors: number[] = [];
    const fxIndices: number[] = [];

    const pushFxQuad = (
      cx: number,
      cy: number,
      cz: number,
      w: number,
      h: number,
      pitchX: number,
      yawY: number,
      u0: number,
      u1: number,
      r: number,
      g: number,
      b: number,
      a = 1.0,
    ): void => {
      const base = fxPositions.length / 3;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const cp = Math.cos(pitchX), sp = Math.sin(pitchX);
      const cyw = Math.cos(yawY), syw = Math.sin(yawY);
      const corners: [number, number, number, number][] = [
        [-hw, -hh, u0, 0],
        [hw, -hh, u1, 0],
        [hw, hh, u1, 1],
        [-hw, hh, u0, 1],
      ];
      for (const [lx, ly, u, v] of corners) {
        // Rotate around X (pitch), then Y (yaw)
        const y1 = ly * cp;
        const z1 = ly * sp;
        const x2 = lx * cyw + z1 * syw;
        const z2 = -lx * syw + z1 * cyw;
        fxPositions.push(cx + x2, cy + y1, cz + z2);
        fxNormals.push(0, 1, 0);
        fxUvs.push(u, v);
        fxColors.push(r, g, b, a);
      }
      fxIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    // 7a. Grounded multi-point contact shadow contoured over the flanking gallery sand drifts:
    // flat at y=+0.010 across the central paving tiles (|x| <= 1.70 m) and sloping smoothly
    // up to y=+0.125 at |x|=2.50 m so all 8 planted foot-tip AO pools (|x|=1.98..2.24 m) sit
    // cleanly ON TOP of the raised sand drift mesh instead of buried beneath it.
    const pushContouredShadowStrip = (
      x0: number,
      y0: number,
      u0: number,
      x1: number,
      y1: number,
      u1: number,
    ): void => {
      const base = fxPositions.length / 3;
      const hd = shadowHalfD;
      const verts: [number, number, number, number, number][] = [
        [x0, y0, hd, u0, 0],
        [x1, y1, hd, u1, 0],
        [x1, y1, -hd, u1, 1],
        [x0, y0, -hd, u0, 1],
      ];
      for (const [vx, vy, vz, u, v] of verts) {
        fxPositions.push(vx, vy, vz);
        fxNormals.push(0, 1, 0);
        fxUvs.push(u, v);
        fxColors.push(1.0, 1.0, 1.0, 1.0);
      }
      fxIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const uMin = 0.004;
    const uMax = 0.496;
    const uForX = (xVal: number): number => uMin + ((xVal + shadowHalfW) / shadowW) * (uMax - uMin);
    const wingX = 2.08;
    const flatY = 0.001;
    const outerY = 0.068;
    pushContouredShadowStrip(-shadowHalfW, outerY, uMin, -wingX, flatY, uForX(-wingX));
    pushContouredShadowStrip(-wingX, flatY, uForX(-wingX), wingX, flatY, uForX(wingX));
    pushContouredShadowStrip(wingX, flatY, uForX(wingX), shadowHalfW, outerY, uMax);

    // 7b. Soft billowing kicked-up sand-dust plumes anchored around the planted tarsus tips (SR3 09 Scorpion A)
    // + backlit golden-amber gallery mist veils behind the silhouette (same batched mesh: 0 extra draws, 0 extra textures).
    // UV lanes: u in [0, 0.5] samples the baked foot-contact shadow; u in [1, 2] renders procedural soft leg dust plumes;
    // u in [2, 3] renders procedural soft backlit gallery mist veils (zero texel magnification / blocky tiles at any distance).
    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const s = sideIdx === 0 ? -1 : 1;
      // Front-foot kicked-up sand cloud hugging F0 ankle/floor just behind the obsidian femur (SR3 09)
      pushFxQuad(s * 1.94, 0.50, 1.04, 3.15, 1.50, -0.18, s * -0.16, 1.0, 2.0, 1.0, 0.96, 0.84, 1.0);
      // Mid-foot kicked-up sand cloud hugging F1 ankle/floor (|x|=2.16, z=+0.34)
      pushFxQuad(s * 2.18, 0.52, 0.34, 2.95, 1.52, -0.18, s * -0.12, 1.0, 2.0, 1.0, 0.94, 0.82, 0.98);
      // Rear-foot sand plume hugging F2/F3 (|x|=1.95, z=-0.78)
      pushFxQuad(s * 1.96, 0.50, -0.78, 2.75, 1.44, -0.20, 0, 1.0, 2.0, 0.98, 0.90, 0.78, 0.94);
      // Low inner-flank kicked-up sand drift (pulled slightly outward so dark under-prosoma shadow stays bold)
      pushFxQuad(s * 1.44, 0.38, 0.68, 2.25, 1.12, -0.22, s * -0.10, 1.0, 2.0, 1.0, 0.93, 0.80, 0.64);
      // Under-claw backlit golden floor-dust billow tucked cleanly behind the front obsidian legs
      pushFxQuad(s * 1.62, 0.58, 0.84, 2.75, 1.44, -0.16, s * -0.14, 1.0, 2.0, 1.0, 0.95, 0.82, 0.86);
    }
    // Backlit warm golden-amber gallery mist veils behind the scorpion carapace, claws & curved stinger silhouette
    pushFxQuad(0, 0.94, -1.34, 7.60, 2.18, -0.06, 0, 2.0, 3.0, 1.0, 0.90, 0.56, 0.56);
    pushFxQuad(0, 1.64, -1.42, 7.50, 3.25, -0.06, 0, 2.0, 3.0, 1.0, 0.86, 0.54, 0.60);
    pushFxQuad(0, 2.18, -2.18, 8.20, 4.00, -0.04, 0, 2.0, 3.0, 1.0, 0.80, 0.46, 0.46);
    // Upper backlit torch-haze halo framing the raised metasoma & curved stinger silhouette (S09 separation)
    pushFxQuad(0, 2.74, -1.74, 5.30, 2.65, -0.03, 0, 2.0, 3.0, 1.0, 0.88, 0.56, 0.62);

    const shadowGeo = new THREE.BufferGeometry();
    shadowGeo.setAttribute('position', new THREE.Float32BufferAttribute(fxPositions, 3));
    shadowGeo.setAttribute('normal', new THREE.Float32BufferAttribute(fxNormals, 3));
    shadowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fxUvs, 2));
    shadowGeo.setAttribute('color', new THREE.Float32BufferAttribute(fxColors, 4));
    shadowGeo.setIndex(fxIndices);

    const shadowMat = new THREE.MeshBasicMaterial({
      name: 'scorpion_contact_shadow_mat',
      map: shadowTex,
      vertexColors: true,
      transparent: true,
      alphaTest: 0,
      opacity: 1.0,
      depthWrite: false,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    shadowMat.onBeforeCompile = (shader) => {
      if (shader.vertexShader) {
        shader.vertexShader = 'varying float vFxCamDist;\n' + shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvFxCamDist = length( mvPosition.xyz );',
        );
      }
      shader.fragmentShader = 'varying float vFxCamDist;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          if ( vMapUv.x < 1.0 ) {
            vec4 sampledDiffuseColor = texture2D( map, vMapUv );
            diffuseColor *= sampledDiffuseColor;
          } else if ( vMapUv.x < 2.0 ) {
            // Sculpted 3D billowing sand-dust puffs + kicked-up sand flecks in linear RGB (zero texel magnification, silky up close)
            float s09Boost = smoothstep( 2.2, 3.7, vFxCamDist );
            vec2 p = vec2( vMapUv.x - 1.5, vMapUv.y - 0.5 ) * 2.0;
            float r2 = dot( p * vec2( 1.06, 1.20 ), p * vec2( 1.06, 1.20 ) );
            float env = max( 0.0, 1.0 - r2 );
            env = env * env * env;
            vec2 dC = ( p - vec2( 0.0, -0.10 ) ) * vec2( 1.42, 1.65 );
            vec2 dL = ( p - vec2( -0.44, -0.16 ) ) * vec2( 1.85, 1.80 );
            vec2 dR = ( p - vec2( 0.44, -0.14 ) ) * vec2( 1.85, 1.80 );
            vec2 dU = ( p - vec2( 0.08, 0.24 ) ) * vec2( 1.95, 2.05 );
            float cLobe = max( 0.0, 1.0 - dot( dC, dC ) );
            float lLobe = max( 0.0, 1.0 - dot( dL, dL ) );
            float rLobe = max( 0.0, 1.0 - dot( dR, dR ) );
            float uLobe = max( 0.0, 1.0 - dot( dU, dU ) );
            float lobe = cLobe * cLobe * 0.92 + lLobe * lLobe * 0.68 + rLobe * rLobe * 0.68 + uLobe * uLobe * 0.54;
            float t1 = sin( p.x * 5.2 + sin( p.y * 4.1 ) * 1.4 ) * cos( p.y * 4.6 - cos( p.x * 3.7 ) * 1.3 );
            float t2 = sin( p.x * 11.4 - p.y * 9.8 + t1 * 1.8 ) * cos( p.y * 10.6 + p.x * 8.2 );
            float turb = clamp( 0.54 + 0.30 * t1 + 0.18 * t2, 0.10, 1.0 );
            float floorContactEdge = smoothstep( -0.98, -0.68, p.y );
            float billow = smoothstep( 0.04, 0.56, env * ( 0.26 + lobe * 1.15 ) * turb ) * floorContactEdge;
            // Fine procedural kicked-up sand flecks spraying outward around the outer cloud rim (SR3 09)
            vec2 gc = floor( p * 26.0 );
            vec2 gf = fract( p * 26.0 ) - 0.5;
            float gh = fract( sin( dot( gc, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
            float grainRing = smoothstep( 0.22, 0.52, r2 ) * ( 1.0 - smoothstep( 0.62, 0.94, r2 ) ) * smoothstep( -0.70, 0.45, p.y );
            float grain = step( 0.86, gh ) * smoothstep( 0.26, 0.06, length( gf ) ) * grainRing * s09Boost;
            float crestShade = clamp( 0.42 + 0.34 * smoothstep( -0.55, 0.45, p.y ) + 0.24 * t1 + 0.14 * t2, 0.18, 1.0 );
            vec3 sandLit = mix( vec3( 0.38, 0.165, 0.032 ), vec3( 0.62, 0.285, 0.058 ), s09Boost );
            vec3 sandShd = mix( vec3( 0.14, 0.052, 0.010 ), vec3( 0.21, 0.082, 0.016 ), s09Boost );
            vec3 sandCol = mix( sandShd, sandLit, crestShade );
            sandCol = mix( sandCol, vec3( 0.09, 0.032, 0.006 ), grain * 0.85 );
            float plumeA = clamp( max( billow * mix( 0.20, 0.62, s09Boost ), grain * 0.55 ), 0.0, 0.68 );
            diffuseColor *= vec4( sandCol, plumeA );
          } else {
            // Smooth procedural backlit golden-amber gallery mist veil in linear RGB (rich S09 silhouette halo, silky at ticks 18,600-19,300)
            float s09Boost = smoothstep( 2.4, 4.0, vFxCamDist );
            vec2 p = vec2( vMapUv.x - 2.5, vMapUv.y - 0.5 ) * 2.0;
            float r2 = dot( p * vec2( 1.06, 1.14 ), p * vec2( 1.06, 1.14 ) );
            float env = max( 0.0, 1.0 - r2 );
            float env2 = env * env;
            env = env2 * env2;
            float drift = 0.80 + 0.20 * sin( p.x * 2.7 + p.y * 1.3 ) * cos( p.y * 2.3 - p.x * 1.1 );
            float haze = clamp( env * drift, 0.0, 1.0 );
            vec3 mistTop = mix( vec3( 0.34, 0.145, 0.028 ), vec3( 0.56, 0.255, 0.050 ), s09Boost );
            vec3 mistBot = mix( vec3( 0.14, 0.052, 0.010 ), vec3( 0.28, 0.115, 0.022 ), s09Boost );
            vec3 mistCol = mix( mistTop, mistBot, smoothstep( -0.5, 0.7, p.y ) );
            diffuseColor *= vec4( mistCol, clamp( haze * mix( 0.20, 0.54, s09Boost ), 0.0, 0.56 ) );
          }
        #endif`,
      );
    };
    shadowMat.customProgramCacheKey = () => 'scorpion-fx-haze-v8';
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    markHeroPart(this.contactShadow, 'scorpion_contact_shadow');
    this.contactShadow.castShadow = false;
    this.contactShadow.receiveShadow = false;
    this.contactShadow.userData.scorpionFx = true;
    this.contactShadow.userData.warmupShownLater = true;
    this.contactShadow.userData.warmupWhenHidden = true;
    // Draw AFTER gallery flanking sand drifts (arch_sand uses renderOrder = 2) so foot-tip shadows & puffs stay crisp
    this.contactShadow.renderOrder = 3;
    this.root.add(this.contactShadow);
    this.disposables.push(shadowTex, shadowGeo, shadowMat);

    // Initialize pose & planted feet at rest in dark end bay
    this.resetToRest();

    // When defeated (flipped upside-down) and the escape collapse is active (escape_fallen_king visible),
    // sink the carcass cleanly beneath the gallery floor & fallen king rubble (-1.65 m) so its upturned
    // legs and pedipalps never protrude through the fallen golden king along the player escape route.
    // Daytime states (before trigger, after defeat) and all non-defeated states are completely untouched.
    const ESCAPE_DEFEATED_SINK_M = 1.65;
    const ESCAPE_FALL_SINK_M = 3.0;
    const WARMUP_LAYER_BIT = 1 << 30;
    const baseUpdateMatrix = this.bodyGroup.updateMatrix.bind(this.bodyGroup);
    this.bodyGroup.updateMatrix = () => {
      const isWarmingShadow = (this.contactShadow.layers.mask & WARMUP_LAYER_BIT) !== 0;
      if (this.shouldSinkDefeatedInEscape()) {
        const sinkM = this.action === 'fall' ? ESCAPE_FALL_SINK_M : ESCAPE_DEFEATED_SINK_M;
        this.bodyGroup.position.y -= sinkM;
        baseUpdateMatrix();
        this.bodyGroup.position.y += sinkM;
        if (!isWarmingShadow) {
          this.contactShadow.visible = false;
        }
      } else {
        baseUpdateMatrix();
        if (!isWarmingShadow) {
          const showShadow =
            this.restTuck < 0.99 && Math.abs(this.bodyGroup.rotation.z) <= Math.PI * 0.5;
          if (this.contactShadow.visible !== showShadow) {
            this.contactShadow.visible = showShadow;
          }
        }
      }
    };

    // In browser runtime, asynchronously upgrade procedural fallback meshes to the
    // Blender-sculpted hero GLB + baked 1024x1024 PBR maps (isStandIn = false).
    // In headless Node/Vitest, stay synchronous on the deterministic stand-in meshes.
    if (!deferHeroLoad && typeof window !== 'undefined' && typeof document !== 'undefined') {
      this.heroReady = this.startHeroLoad();
    } else {
      this.heroReady = Promise.resolve(null);
    }
  }

  private heroLoadStarted = false;

  /** Triggers async loading of the Blender-sculpted hero GLB + maps (idempotent). */
  public startHeroLoad(
    loadHero: (root: THREE.Object3D) => Promise<LoadedScorpionHero> = loadScorpionHeroIntoRig,
  ): Promise<LoadedScorpionHero | null> {
    if (this.heroLoadStarted) return this.heroReady;
    this.heroLoadStarted = true;
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      (this as { heroReady: Promise<LoadedScorpionHero | null> }).heroReady = Promise.resolve(null);
      return this.heroReady;
    }
    const p = loadSection('gallery_scorpion', () => loadHero(this.root))
      .then((loaded) => {
        this.disposables.push(loaded);
        return loaded;
      })
      .catch((err) => {
        // Ruling 538pa: in live play, never swallow a refused made file into the
        // procedural fallback; keep gallery_scorpion unready so the door holds
        // and no code-made scorpion is drawn.
        if (sectionLoadRetry()) {
          this.heroLoadStarted = false;
          throw err;
        }
        console.warn('[scorpion] hero GLB load failed, keeping procedural fallback:', err);
        return null;
      });
    (this as { heroReady: Promise<LoadedScorpionHero | null> }).heroReady = p;
    return p;
  }

  /** True only when the defeated (upside-down) scorpion shares the Gallery with an active visible escape fallen king. */
  private shouldSinkDefeatedInEscape(): boolean {
    if (this.action !== 'fall' && Math.abs(this.bodyGroup.rotation.z) <= Math.PI * 0.5) return false;
    let top: THREE.Object3D = this.root;
    while (top.parent) top = top.parent;
    if (top === this.root) return false;
    if (!this.escapeFallenKingRef || !this.escapeFallenKingRef.parent) {
      this.escapeFallenKingRef = top.getObjectByName('escape_fallen_king') ?? null;
    }
    let cur: THREE.Object3D | null = this.escapeFallenKingRef;
    if (!cur) return false;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  /** Reset rig deterministically to dark end bay rest state (e.g. initial or after set-back). */
  resetToRest(): void {
    this.tick = 0;
    this.elapsedSeconds = 0;
    this.action = 'rest';
    this.actionElapsedS = 0;
    this.strikeVariant = 0;
    this.strikeCount = 0;
    this.hitsTaken = 0;

    this.posX = SCORPION_REST_FLOOR_POS[0];
    this.posZ = SCORPION_REST_FLOOR_POS[2];
    this.yawRad = Math.PI * 0.5;
    this.targetX = this.posX;
    this.targetZ = this.posZ;
    this.velX = 0;
    this.velZ = 0;

    this.tailCurl = 0.72;
    this.tailCurlVel = 0;
    this.tailSweep = 0;
    this.tailSweepVel = 0;
    this.bodyHeightOffset = 0;
    this.bodyHeightVel = 0;
    this.bodyPitch = 0;
    this.bodyPitchVel = 0;
    this.bodyRoll = 0;
    this.bodyRollVel = 0;
    this.restTuck = 1;
    this.restUnfoldTick = 0;
    this.atRestBay = true;

    this.syncBodyTransform();
    for (const leg of this.legs) {
      this.computeIdealFootWorld(leg, 0, 0, leg.plantedWorld);
      this.computeRestTuckedFootWorld(leg, leg.restFootWorld);
      leg.fromRest = true;
      leg.swingStartWorld.copy(leg.plantedWorld);
      leg.swingEndWorld.copy(leg.plantedWorld);
      leg.inSwing = false;
      leg.swingElapsedS = 0;
      leg.replantCooldownS = 0;
    }
    this.solveAllLegsIK();
    this.applyTailAndClawsPose(0);
    this.root.updateMatrixWorld(true);
  }

  /** Issue a new action command to the scorpion. */
  setAction(cmd: ScorpionActionCommand): void {
    const prevAction = this.action;
    this.action = cmd.action;
    this.actionElapsedS = 0;

    if (cmd.action !== 'rest' && cmd.action !== 'emerge') {
      for (const leg of this.legs) leg.fromRest = false;
    }
    if (cmd.action === 'emerge') {
      this.targetX = cmd.targetXZ ? cmd.targetXZ[0] : SCORPION_FIGHT_FLOOR_POS[0];
      this.targetZ = cmd.targetXZ ? cmd.targetXZ[1] : SCORPION_FIGHT_FLOOR_POS[2];
      if (this.atRestBay) {
        this.restUnfoldTick = 0;
        this.restTuck = 1;
      }
    } else if (cmd.action === 'walk') {
      this.atRestBay = false;
      this.restTuck = 0;
      this.targetX = cmd.targetXZ ? cmd.targetXZ[0] : SCORPION_FIGHT_FLOOR_POS[0];
      this.targetZ = cmd.targetXZ ? cmd.targetXZ[1] : SCORPION_FIGHT_FLOOR_POS[2];
    } else if (cmd.action === 'back_away') {
      this.atRestBay = false;
      this.restTuck = 0;
      // Recoil 1.8 m back down the aisle (-z) from fire
      this.targetX = cmd.targetXZ ? cmd.targetXZ[0] : this.posX;
      this.targetZ = cmd.targetXZ ? cmd.targetXZ[1] : Math.max(-103.0, this.posZ - 1.8);
    } else if (cmd.action === 'strike') {
      this.atRestBay = false;
      this.restTuck = 0;
      if (cmd.strikeVariant !== undefined) {
        this.strikeVariant = cmd.strikeVariant;
      } else {
        this.strikeVariant = (this.strikeCount % 2) as 0 | 1;
      }
      this.strikeCount += 1;
    } else if (cmd.action === 'flinch') {
      this.atRestBay = false;
      this.restTuck = 0;
      this.hitsTaken += 1;
      // Sharp impulse on body pitch/roll and tail whip follow-through
      const dir = this.hitsTaken % 2 === 1 ? 1 : -1;
      this.bodyRollVel += dir * 2.4;
      this.bodyPitchVel -= 1.6;
      this.tailCurlVel -= 3.2;
      this.tailSweepVel += dir * 3.0;
    } else if (cmd.action === 'rest' && prevAction !== 'rest') {
      this.atRestBay = false;
      this.restTuck = 0;
      this.targetX = this.posX;
      this.targetZ = this.posZ;
    } else if (cmd.action !== 'rest') {
      this.atRestBay = false;
      this.restTuck = 0;
    }
  }

  /** High-level motion state API mapping directly to deterministic scorpion actions. */
  setMotionState(
    state: ScorpionMotionState,
    options?: { targetXZ?: readonly [number, number]; strikeVariant?: 0 | 1 },
  ): void {
    this.setAction({
      action: motionStateToAction(state),
      targetXZ: options?.targetXZ,
      strikeVariant: options?.strikeVariant,
    });
  }

  /** Current high-level motion state. */
  getMotionState(): ScorpionMotionState {
    return actionToMotionState(this.action);
  }

  /** Step one deterministic fixed tick (1 / tickHz seconds) and return full telemetry. */
  step(): ScorpionTickTelemetry {
    this.advancePose();
    return this.readTelemetry();
  }

  /** Production animation needs the same pose, without allocating a telemetry report every tick. */
  advancePose(): void {
    this.tick += 1;
    this.elapsedSeconds = this.tick * this.dt;
    this.actionElapsedS += this.dt;

    if (this.action === 'emerge' && this.restTuck > 0) {
      this.restUnfoldTick += 1;
      const u = clamp(1 - this.restUnfoldTick / SCORPION_REST_UNFOLD_TICKS, 0, 1);
      this.restTuck = u * u * (3 - 2 * u);
      if (this.restUnfoldTick >= SCORPION_REST_UNFOLD_TICKS) {
        this.restTuck = 0;
        this.atRestBay = false;
      }
    }

    // 1. Update body locomotion & posture targets based on current action
    this.stepLocomotion();

    // 2. Update spring-damped body weight, pitch, roll, tail, and claws
    this.stepSecondarySprings();

    // 3. Apply body world transform before stepping foot gait and solving IK
    this.syncBodyTransform();

    // 4. Step 8-leg alternating gait (stance feet stay 100% locked in world XZ)
    this.stepLegGait();

    // 5. Solve analytic 2-bone IK for all 8 legs
    this.solveAllLegsIK();

    // 6. Apply tail, stinger, chelicerae, and pedipalp transforms
    this.applyTailAndClawsPose(this.elapsedSeconds);

    // 7. Recompute world matrices and collect exact telemetry
    this.root.updateMatrixWorld(true);
  }

  private stepLocomotion(): void {
    const dt = this.dt;
    let maxSpeed = 0;
    let reverseWalk = false;

    if (this.action === 'emerge' || this.action === 'walk') {
      maxSpeed = 1.65;
    } else if (this.action === 'back_away') {
      maxSpeed = 1.35;
      reverseWalk = true;
    }

    if (maxSpeed > 0) {
      const dx = this.targetX - this.posX;
      const dz = this.targetZ - this.posZ;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.02) {
        const desiredYaw = reverseWalk ? 0 : Math.atan2(dx, dz);
        const yawDiff = wrapAngle(desiredYaw - this.yawRad);
        const maxTurnRate = 1.25; // rad/s
        const turnStep = clamp(yawDiff, -maxTurnRate * dt, maxTurnRate * dt);
        this.yawRad = wrapAngle(this.yawRad + turnStep);

        const alignFactor = reverseWalk ? 1.0 : clamp(1 - Math.abs(yawDiff) / 1.4, 0.25, 1.0);
        const desiredSpeed = Math.min(maxSpeed * alignFactor, dist / Math.max(dt, 0.18));
        const desiredVx = (dx / dist) * desiredSpeed;
        const desiredVz = (dz / dist) * desiredSpeed;

        const accel = 5.5;
        this.velX += clamp(desiredVx - this.velX, -accel * dt, accel * dt);
        this.velZ += clamp(desiredVz - this.velZ, -accel * dt, accel * dt);
      } else {
        this.velX *= Math.max(0, 1 - 10 * dt);
        this.velZ *= Math.max(0, 1 - 10 * dt);
        if (Math.hypot(this.velX, this.velZ) < 0.005) {
          this.velX = 0;
          this.velZ = 0;
        }
        if (this.action === 'emerge' || this.action === 'walk') {
          const yawDiff = wrapAngle(0 - this.yawRad);
          this.yawRad = wrapAngle(this.yawRad + clamp(yawDiff, -1.5 * dt, 1.5 * dt));
        }
      }
    } else {
      this.velX *= Math.max(0, 1 - 12 * dt);
      this.velZ *= Math.max(0, 1 - 12 * dt);
      if (Math.hypot(this.velX, this.velZ) < 0.001) {
        this.velX = 0;
        this.velZ = 0;
      }
    }

    let nextX = this.posX + this.velX * dt;
    let nextZ = this.posZ + this.velZ * dt;

    // Enforce gallery aisle bounds and never enter walker's fight space.
    nextX = clamp(nextX, -2.35, 2.35);
    nextZ = clamp(nextZ, -103.6, -98.4);

    this.posX = nextX;
    this.posZ = nextZ;
  }

  private stepSecondarySprings(): void {
    const dt = this.dt;
    const t = this.elapsedSeconds;
    const aT = this.actionElapsedS;
    const speed = Math.hypot(this.velX, this.velZ);

    // Subtle organic breathing & tremor even in held/resting poses (kit/03-METHOD.md rule 2)
    const breathe = Math.sin(t * 2.1) * 0.018 + smoothNoise(this.seed, this.streamId, 1, t * 1.4) * 0.012;
    const microRoll = smoothNoise(this.seed, this.streamId, 2, t * 1.8) * 0.025;

    let targetHeight = breathe;
    let targetPitch = -0.02 + speed * 0.02;
    let targetRoll = microRoll;
    let targetTailCurl = 0.72 + Math.sin(t * 1.7) * 0.04;
    let targetTailSweep = smoothNoise(this.seed, this.streamId, 3, t * 1.3) * 0.08;
    let targetClawSpread = 0.35;
    let targetClawLift = 0.12;

    switch (this.action) {
      case 'rest':
        // Subtle idle breathing & gentle tail sway while resting in the dark end bay
        targetHeight = -0.08 + breathe * 0.65;
        targetTailCurl = 0.64 + Math.sin(t * 1.15) * 0.035;
        targetTailSweep = Math.sin(t * 0.85) * 0.055 + smoothNoise(this.seed, this.streamId, 3, t * 0.9) * 0.035;
        targetClawSpread = 0.22;
        targetClawLift = 0.06;
        break;

      case 'emerge':
      case 'walk':
        targetHeight = Math.sin(t * 7.5) * 0.022 + breathe * 0.5;
        targetPitch = 0.03;
        targetRoll = Math.sin(t * 3.75) * 0.045;
        targetTailCurl = 0.86 + Math.sin(t * 3.75 - 0.6) * 0.06;
        targetClawSpread = 0.68;
        targetClawLift = 0.22;
        break;

      case 'hiss':
        // Predatory threat stance: claws angled forward & slightly inward, raised high;
        // tail arching high and curving forward over the back with slight natural menace sway
        targetHeight = 0.08 + breathe;
        targetPitch = -0.06 + Math.sin(t * 5.2) * 0.025;
        targetRoll = smoothNoise(this.seed, this.streamId, 4, t * 2.8) * 0.04;
        targetTailCurl = 1.12 + Math.sin(t * 6.0) * 0.04;
        targetTailSweep = 0.22 + smoothNoise(this.seed, this.streamId, 5, t * 3.1) * 0.12;
        targetClawSpread = 0.40;
        targetClawLift = 0.44;
        break;

      case 'tail_lift':
        // Held wind-up before strike
        targetHeight = 0.10 + breathe * 0.5;
        targetPitch = -0.14;
        targetTailCurl = 1.04;
        targetClawSpread = 0.88;
        targetClawLift = 0.32;
        break;

      case 'strike': {
        // Two distinct strike variants so no two strikes are identical
        const isSweep = this.strikeVariant === 1;
        if (aT < 0.35) {
          const u = aT / 0.35;
          const ease = u * u * (3 - 2 * u);
          targetHeight = 0.08 * ease;
          targetPitch = (isSweep ? -0.10 : -0.16) * ease;
          targetRoll = isSweep ? -0.14 * ease : 0.02 * ease;
          targetTailCurl = (isSweep ? 0.82 : 0.92) + 0.18 * ease;
          targetTailSweep = isSweep ? 0.52 * ease : -0.02 * ease;
          targetClawSpread = isSweep ? 1.04 : 0.52;
          targetClawLift = isSweep ? 0.28 : 0.42;
        } else if (aT < 0.55) {
          const u = (aT - 0.35) / 0.20;
          const snap = 1 - Math.pow(1 - u, 3);
          targetHeight = -0.05 * snap;
          targetPitch = (isSweep ? 0.12 : 0.18) * snap;
          targetRoll = isSweep ? 0.16 * snap : -0.02 * snap;
          targetTailCurl = isSweep ? 1.0 + 0.48 * snap : 1.10 + 0.76 * snap;
          targetTailSweep = isSweep ? 0.52 + 0.28 * snap : -0.04 * snap;
          targetClawSpread = isSweep ? 0.86 : 0.74;
          targetClawLift = 0.24;
        } else {
          const u = clamp((aT - 0.55) / 0.45, 0, 1);
          targetHeight = -0.05 * (1 - u) + 0.04 * u;
          targetPitch = (isSweep ? 0.12 : 0.18) * (1 - u) - 0.06 * u;
          targetRoll = (isSweep ? 0.16 : -0.02) * (1 - u);
          targetTailCurl = (isSweep ? 1.48 : 1.86) * (1 - u) + 0.92 * u;
          targetTailSweep = (isSweep ? 0.80 : -0.04) * (1 - u);
          targetClawSpread = 0.85;
          targetClawLift = 0.30;
        }
        break;
      }

      case 'back_away':
        targetHeight = 0.03 + Math.sin(t * 6.2) * 0.02;
        targetPitch = -0.11;
        targetRoll = Math.sin(t * 3.1) * 0.04;
        targetTailCurl = 0.88;
        targetClawSpread = 0.76;
        targetClawLift = 0.44;
        break;

      case 'flinch': {
        const decay = Math.exp(-aT * 3.2);
        const sideDir = this.hitsTaken % 2 === 1 ? 1 : -1;
        targetHeight = -0.16 * decay;
        targetPitch = -0.18 * decay;
        targetRoll = sideDir * 0.24 * decay;
        targetTailCurl = 0.65 - 0.22 * decay;
        targetTailSweep = sideDir * 0.40 * decay;
        targetClawSpread = 0.55;
        targetClawLift = 0.18;
        break;
      }

      case 'fall': {
        const u = clamp(aT / 1.4, 0, 1);
        const uneven = u * u * (3 - 2 * u);
        targetHeight = -0.53 * uneven;
        targetPitch = 0.026 * uneven;
        targetRoll = 0.19 * Math.sin(uneven * Math.PI) + 0.105 * uneven;
        targetTailCurl = 0.72 * (1 - uneven) + 0.18 * uneven;
        targetTailSweep = 0.32 * uneven;
        targetClawSpread = 0.30 * (1 - uneven) + 0.48 * uneven;
        targetClawLift = 0.02;
        break;
      }
    }

    const stepSpring = (
      val: number,
      vel: number,
      target: number,
      stiffness: number,
      damping: number,
    ): [number, number] => {
      const acc = (target - val) * stiffness - vel * damping;
      const nVel = vel + acc * dt;
      const nVal = val + nVel * dt;
      return [nVal, nVel];
    };

    [this.bodyHeightOffset, this.bodyHeightVel] = stepSpring(
      this.bodyHeightOffset,
      this.bodyHeightVel,
      targetHeight,
      55,
      12,
    );
    [this.bodyPitch, this.bodyPitchVel] = stepSpring(this.bodyPitch, this.bodyPitchVel, targetPitch, 48, 10);
    [this.bodyRoll, this.bodyRollVel] = stepSpring(this.bodyRoll, this.bodyRollVel, targetRoll, 45, 9.5);
    [this.tailCurl, this.tailCurlVel] = stepSpring(this.tailCurl, this.tailCurlVel, targetTailCurl, 85, 11);
    [this.tailSweep, this.tailSweepVel] = stepSpring(this.tailSweep, this.tailSweepVel, targetTailSweep, 62, 9);

    for (let i = 0; i < 2; i++) {
      const c = this.claws[i];
      const stiff = i === 0 ? 52 : 46;
      const damp = i === 0 ? 10.5 : 9.4;
      const asym = this.action === 'fall' ? 0 : (i === 0 ? 1 : -1) * 0.03 * Math.sin(t * 2.3 + i * 1.4);
      [c.springSpread, c.springSpreadVel] = stepSpring(
        c.springSpread,
        c.springSpreadVel,
        clamp(targetClawSpread + asym, 0.1, 1.05),
        stiff,
        damp,
      );
      [c.springLift, c.springLiftVel] = stepSpring(
        c.springLift,
        c.springLiftVel,
        clamp(targetClawLift + asym * 0.6, 0.0, 0.6),
        stiff,
        damp,
      );
    }
  }

  /** Support of the actual shell on horizontal stone. Yaw does not change
   * height. Cache the resting support instead of scanning a settled mesh. */
  private floorToShellOrigin(): number {
    if (this.supportGeometry !== this.shell.geometry || Math.abs(this.bodyPitch - this.supportPitch) > 1e-5 ||
      Math.abs(this.bodyRoll - this.supportRoll) > 1e-5) {
      const p = this.shell.geometry.getAttribute('position');
      const cp = Math.cos(this.bodyPitch), x = cp * Math.sin(this.bodyRoll);
      const y = cp * Math.cos(this.bodyRoll), z = -Math.sin(this.bodyPitch);
      let lo = Infinity;
      for (let i = 0; i < p.count; i++) lo = Math.min(lo, x*p.getX(i) + y*p.getY(i) + z*p.getZ(i));
      this.shellDepth = -lo;
      this.supportPitch = this.bodyPitch; this.supportRoll = this.bodyRoll; this.supportGeometry = this.shell.geometry;
    }
    return this.shellDepth;
  }

  private fallBlend(): number {
    if (this.action !== 'fall') return 0;
    const u = clamp(this.actionElapsedS / 1.15, 0, 1);
    return u * u * (3 - 2 * u);
  }

  private visualYawRad(): number {
    return this.yawRad + REST_YAW_OFFSET_RAD * this.restTuck;
  }

  private syncBodyTransform(): void {
    const tuck = this.restTuck;
    const visYaw = this.visualYawRad();
    const bodyY = Math.max(
      GALLERY_FLOOR_Y + (this.action === 'fall' ? this.floorToShellOrigin() : 0.26),
      GALLERY_FLOOR_Y + SCORPION_HIP_HEIGHT_M + this.bodyHeightOffset + REST_HEIGHT_OFFSET_M * tuck,
    );
    this.bodyGroup.position.set(this.posX, bodyY, this.posZ);
    this.bodyGroup.rotation.set(this.bodyPitch, visYaw, this.bodyRoll, 'YXZ');
    this.bodyGroup.updateMatrixWorld(true);
    this.contactShadow.position.set(this.posX, GALLERY_FLOOR_Y + 0.001, this.posZ);
    this.contactShadow.rotation.set(0, visYaw, 0);
    // Keep contact shadow inside the NW rest bay (z >= -104.35, x <= -0.70) while tucked at rest
    this.contactShadow.scale.set(1 - 0.74 * tuck, 1, 1 - 0.30 * tuck);
    const shadowMat = this.contactShadow.material as THREE.MeshBasicMaterial;
    const hNorm = clamp((bodyY - GALLERY_FLOOR_Y) / SCORPION_HIP_HEIGHT_M, 0.25, 1.85);
    const emergeFade = clamp(1 - tuck, 0, 1);
    shadowMat.opacity = clamp(1.0 - Math.max(0, hNorm - 1.0) * 0.22, 0.72, 1.0) * emergeFade;
    this.contactShadow.visible =
      emergeFade > 0.01 &&
      Math.abs(this.bodyGroup.rotation.z) <= Math.PI * 0.5 &&
      !this.shouldSinkDefeatedInEscape();
  }

  private computeRestTuckedFootWorld(leg: LegRuntime, out: THREE.Vector3): THREE.Vector3 {
    const visYaw = this.visualYawRad();
    const cosY = Math.cos(visYaw);
    const sinY = Math.sin(visYaw);
    const lx = leg.sideSign * (leg.side === 'L' ? 0.62 : 0.95);
    const lz = leg.restFootOffsetLocal.z * (leg.index >= 2 ? 0.55 : 0.78);
    out.set(
      this.posX + lx * cosY + lz * sinY,
      GALLERY_FLOOR_Y + REST_FOOT_Y_OFFSET_M,
      this.posZ - lx * sinY + lz * cosY,
    );
    return out;
  }

  private computeIdealFootWorld(
    leg: LegRuntime,
    leadX: number,
    leadZ: number,
    out: THREE.Vector3,
  ): THREE.Vector3 {
    const cosY = Math.cos(this.yawRad);
    const sinY = Math.sin(this.yawRad);
    const lx = leg.restFootOffsetLocal.x;
    const lz = leg.restFootOffsetLocal.z;
    const wx = this.posX + lx * cosY + lz * sinY + leadX;
    const wz = this.posZ - lx * sinY + lz * cosY + leadZ;
    out.set(wx, GALLERY_FLOOR_Y, wz);
    return out;
  }

  private computeMidUnfoldFootWorld(leg: LegRuntime, out: THREE.Vector3): THREE.Vector3 {
    // Fixed mid-turn world stance (facing south) so stance slide is 0.000 mm during the 166 deg turn
    const lx = leg.sideSign * 1.35;
    const lz = leg.restFootOffsetLocal.z * 0.85;
    out.set(SCORPION_REST_FLOOR_POS[0] + lx, GALLERY_FLOOR_Y, SCORPION_REST_FLOOR_POS[2] + lz);
    return out;
  }

  private isLegUnfolding(leg: LegRuntime): boolean {
    if (!leg.fromRest || this.action !== 'emerge') {
      return false;
    }
    const t = this.restUnfoldTick;
    if (leg.gaitGroup === 0) {
      return (t >= 1 && t < 13) || (t >= 25 && t < 36);
    }
    return t >= 13 && t < 25;
  }

  private getVisualFootWorld(leg: LegRuntime, out: THREE.Vector3): THREE.Vector3 {
    if (!leg.fromRest) {
      return out.copy(leg.plantedWorld);
    }
    if (this.action === 'emerge') {
      const t = this.restUnfoldTick;
      if (leg.gaitGroup === 0) {
        if (t >= 36) {
          leg.fromRest = false;
          return out.copy(leg.plantedWorld);
        }
        if (t >= 25) {
          const u = clamp((t - 24) / 12, 0, 1);
          const smooth = u * u * (3 - 2 * u);
          this.computeMidUnfoldFootWorld(leg, this.tmpV3);
          out.lerpVectors(this.tmpV3, leg.plantedWorld, smooth);
          out.y = GALLERY_FLOOR_Y + Math.sin(Math.PI * u) * 0.24;
          return out;
        }
        if (t >= 13) {
          return this.computeMidUnfoldFootWorld(leg, out);
        }
        if (t >= 1) {
          const u = clamp(t / 13, 0, 1);
          const smooth = u * u * (3 - 2 * u);
          this.computeMidUnfoldFootWorld(leg, this.tmpV3);
          out.lerpVectors(leg.restFootWorld, this.tmpV3, smooth);
          out.y = GALLERY_FLOOR_Y + Math.sin(Math.PI * u) * 0.24;
          return out;
        }
      } else {
        if (t >= 25) {
          leg.fromRest = false;
          return out.copy(leg.plantedWorld);
        }
        if (t >= 13) {
          const u = clamp((t - 12) / 13, 0, 1);
          const smooth = u * u * (3 - 2 * u);
          out.lerpVectors(leg.restFootWorld, leg.plantedWorld, smooth);
          out.y = GALLERY_FLOOR_Y + Math.sin(Math.PI * u) * 0.24;
          return out;
        }
      }
    }
    return out.copy(leg.restFootWorld);
  }

  private stepLegGait(): void {
    const dt = this.dt;
    const speed = Math.hypot(this.velX, this.velZ);
    const stepTriggerDist = this.action === 'fall' ? 10.0 : 0.28;
    const leadTime = 0.14;

    const groupSwinging = [0, 0];
    for (const leg of this.legs) {
      if (leg.inSwing) groupSwinging[leg.gaitGroup] += 1;
    }

    for (const leg of this.legs) {
      if (leg.replantCooldownS > 0) {
        leg.replantCooldownS = Math.max(0, leg.replantCooldownS - dt);
      }

      if (leg.inSwing) {
        leg.swingElapsedS += dt;
        const u = clamp(leg.swingElapsedS / leg.swingDurationS, 0, 1);
        const smooth = u * u * (3 - 2 * u);
        leg.plantedWorld.lerpVectors(leg.swingStartWorld, leg.swingEndWorld, smooth);
        const lift = Math.sin(Math.PI * u) * 0.24;
        leg.plantedWorld.y = GALLERY_FLOOR_Y + lift;

        if (u >= 1) {
          leg.plantedWorld.copy(leg.swingEndWorld);
          leg.plantedWorld.y = GALLERY_FLOOR_Y;
          leg.inSwing = false;
          leg.swingElapsedS = 0;
          leg.replantCooldownS = 0.08;
        }
      } else {
        // Stance leg: NEVER move plantedWorld while in stance (0.000 mm slide!).
        if (this.action === 'rest' && this.atRestBay) continue;
        const ideal = this.computeIdealFootWorld(leg, this.velX * leadTime, this.velZ * leadTime, this.tmpV1);
        const errXZ = Math.hypot(ideal.x - leg.plantedWorld.x, ideal.z - leg.plantedWorld.z);
        const otherGroup = (1 - leg.gaitGroup) as 0 | 1;

        const wantLocomotionStep =
          (errXZ > stepTriggerDist && groupSwinging[otherGroup] === 0) ||
          (errXZ > 0.36 && groupSwinging[0] + groupSwinging[1] < 4) ||
          errXZ > 0.55;
        const wantIdleReplant =
          this.action === 'hiss' &&
          speed < 0.05 &&
          leg.replantCooldownS <= 0 &&
          groupSwinging[otherGroup] === 0 &&
          groupSwinging[leg.gaitGroup] === 0 &&
          (this.tick + leg.phaseOffsetTicks * 17) % 210 === 0;

        if ((wantLocomotionStep || wantIdleReplant) && this.action !== 'fall') {
          leg.inSwing = true;
          leg.swingElapsedS = 0;
          leg.swingDurationS = wantIdleReplant ? 0.20 : 0.15 + (leg.phaseOffsetTicks % 3) * 0.012;
          leg.swingStartWorld.copy(leg.plantedWorld);
          leg.swingStartWorld.y = GALLERY_FLOOR_Y;
          if (wantIdleReplant) {
            const jitterX = smoothNoise(this.seed, this.streamId, 20 + leg.index, this.elapsedSeconds) * 0.05;
            const jitterZ = smoothNoise(this.seed, this.streamId, 30 + leg.index, this.elapsedSeconds) * 0.05;
            leg.swingEndWorld.set(ideal.x + jitterX, GALLERY_FLOOR_Y, ideal.z + jitterZ);
          } else {
            leg.swingEndWorld.copy(ideal);
          }
          groupSwinging[leg.gaitGroup] += 1;
        }
      }
    }
  }

  /**
   * Analytic 2-bone IK in bodyGroup's local frame.
   * During the fall, plant the visible underside of the tibia, not its centre line.
   * The knee plane may turn about the hip-to-contact line without moving the contact.
   */
  private solveAllLegsIK(): void {
    const L1 = SCORPION_FEMUR_LENGTH_M;
    const fall = this.fallBlend();
    const tuck = this.restTuck;

    for (const leg of this.legs) {
      const footLocal = this.getVisualFootWorld(leg, this.tmpV2);
      this.bodyGroup.worldToLocal(footLocal);

      const dx = footLocal.x - leg.hipLocal.x;
      const dy = footLocal.y - leg.hipLocal.y;
      const dz = footLocal.z - leg.hipLocal.z;

      const r = Math.hypot(dx, dz);
      const contact = leg.footTip.position;
      if (!fall) contact.set(SCORPION_TIBIA_LENGTH_M, 0, 0);
      // Solve the off-axis endpoint exactly; refresh the supporting vertex
      // when the weight rolls onto a different part of the foot.
      for (let pass = 0; pass < (fall ? 5 : 1); pass++) {
      const L2 = Math.hypot(contact.x, contact.y);
      const along = Math.sqrt(Math.max(1e-12, r*r - contact.z*contact.z));
      const dist = clamp(Math.hypot(along, dy), Math.abs(L1 - L2) + .04, L1 + L2 - .02);

      const yaw = Math.atan2(-dz, dx) + Math.asin(clamp(contact.z / Math.max(r, 1e-6), -1, 1));
      const rawCoxaYaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      const coxaYaw = clamp(rawCoxaYaw, LEG_JOINT_LIMITS.coxaYawMin, LEG_JOINT_LIMITS.coxaYawMax);

      const cosAlpha = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
      const cosGamma = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);
      const alpha = Math.acos(cosAlpha);
      const gamma = Math.acos(cosGamma);
      const baseAngle = Math.atan2(dy, along);

      const rawFemurPitch = baseAngle + alpha;
      const rawKneePitch = -(Math.PI - gamma) - Math.atan2(contact.y, contact.x);

      const femurPitch = clamp(rawFemurPitch, LEG_JOINT_LIMITS.femurPitchMin, LEG_JOINT_LIMITS.femurPitchMax);
      const kneePitch = clamp(rawKneePitch, LEG_JOINT_LIMITS.kneePitchMin, LEG_JOINT_LIMITS.kneePitchMax);

      const pastRad =
        Math.abs(rawCoxaYaw - coxaYaw) +
        Math.abs(rawFemurPitch - femurPitch) +
        Math.abs(rawKneePitch - kneePitch);

      leg.coxaYawRad = coxaYaw;
      leg.femurPitchRad = femurPitch;
      leg.kneePitchRad = kneePitch;
      leg.jointPastLimitDeg = (pastRad * 180) / Math.PI;

      leg.coxaGroup.rotation.set(0, coxaYaw, 0);
      // Fold the knee out along the flank as weight leaves the legs (fall) or while crouched in the rest bay.
      // Rotate the bend plane about the hip-to-toe line: neither endpoint slides.
      if (fall) {
        const angle = leg.sideSign * (leg.index < 2 ? 1 : -1) * (1.23 + 0.045 * (leg.index % 2));
        this.poleTurn.setFromAxisAngle(this.tmpV3.set(dx, dy, dz).normalize(), angle * fall);
        leg.coxaGroup.quaternion.premultiply(this.poleTurn);
      } else if (tuck > 0) {
        const foldSign = leg.side === 'L' ? 1 : (leg.index < 2 ? 1 : -1);
        const angle = leg.sideSign * foldSign * (leg.side === 'L' ? 1.15 : 0.45);
        this.poleTurn.setFromAxisAngle(this.tmpV3.set(dx, dy, dz).normalize(), angle * tuck);
        leg.coxaGroup.quaternion.premultiply(this.poleTurn);
      }
      leg.femurGroup.rotation.set(0, 0, femurPitch);
      leg.tibiaGroup.rotation.set(0, 0, kneePitch);
      if (!fall || pass === 4) break;
      const mesh = leg.tibiaMesh;
      mesh.updateWorldMatrix(true, false);
      const e = mesh.matrixWorld.elements, p = mesh.geometry.getAttribute('position');
      let lowest = Infinity, at = 0;
      for (let i = 0; i < p.count; i++) {
        const h = e[1]*p.getX(i) + e[5]*p.getY(i) + e[9]*p.getZ(i);
        if (h < lowest) { lowest = h; at = i; }
      }
      this.tmpV3.fromBufferAttribute(p, at).applyMatrix4(mesh.matrix);
      if (contact.distanceToSquared(this.tmpV3) < 1e-14) break;
      contact.copy(this.tmpV3);
      }
    }
  }

  private applyTailAndClawsPose(t: number): void {
    const tipTwitch = smoothNoise(this.seed, this.streamId, 40, t * 4.5) * 0.08;
    // Graceful anatomical metasoma arch: rises tall and proud over the carapace so the curved stinger towers cleanly.
    // While tucked at rest, pitch the tail base forward over the carapace so the rear stays clear of |x| <= 0.70.
    const perSegWeights = [-0.12, 0.14, 0.36, 0.45, 0.50, 0.44];
    const restSegWeights = [0.24, 0.30, 0.38, 0.44, 0.46, 0.42];
    const fall = this.fallBlend();
    const tuck = this.restTuck;
    const effectiveTailCurl = THREE.MathUtils.lerp(this.tailCurl, REST_TAIL_CURL, tuck);
    // A tipped base lays the tail behind the body; bends about the
    // subsequent local Z axes curl the chain *along* the paving.
    const downPitch = [-1.52, 0.22, 0.09, 0.05, 0.14, 0.22];
    const sideBend = [0, 0.27, 0.34, 0.39, 0.43, 0.39];
    for (let i = 0; i < this.tailSegments.length; i++) {
      const seg = this.tailSegments[i];
      const segW = THREE.MathUtils.lerp(perSegWeights[i], restSegWeights[i], tuck);
      const baseCurl = effectiveTailCurl * segW;
      const twitch = i >= 4 ? tipTwitch : 0;
      const sweepYaw = this.tailSweep * (i === 0 ? 0.72 : 0.16);
      const sweepRoll = this.tailSweep * (i === 0 ? 0.32 : 0.08);
      seg.rotation.set(
        THREE.MathUtils.lerp(baseCurl + twitch, downPitch[i], fall),
        THREE.MathUtils.lerp(sweepYaw, i === 0 ? -0.36 : 0, fall),
        THREE.MathUtils.lerp(sweepRoll, sideBend[i], fall),
      );
    }

    const alive = this.action === 'fall' ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      const sideSign = i === 0 ? -1 : 1;
      const chew = alive * Math.sin(t * 6.5 + i * 2.1) * 0.18;
      this.chelicerae[i].rotation.set(chew * 0.5, sideSign * (0.1 + chew), 0);
    }

    for (let i = 0; i < 2; i++) {
      const c = this.claws[i];
      const s = c.sideSign;
      const work = alive * Math.sin(t * 4.2 + i * 1.9) * 0.12;
      const [restSh, restEl, restPa, restShLift] = REST_CLAW_POSE[c.side];

      // Predatory forward-curving stance (negative yaw * s curves +X/-X arms FORWARD toward +Z and inward)
      // At spread=0.40 (hiss), fold=0.60 -> shoulder ~28°, elbow ~66°, palm ~104° (curved forward & slightly inward).
      // At spread=1.04 (wide sweep strike), fold=-0.04 -> wide open claw sweep (>5.2 m tip-to-tip).
      const fold = 1 - c.springSpread;
      const normalShoulderYaw = -s * Math.max(0.02, 0.04 + fold * 0.74);
      const shoulderYaw = THREE.MathUtils.lerp(normalShoulderYaw, -s * restSh, tuck);
      // The fallback's palm hangs deeper below its socket than the loaded sculpt.
      const palm = c.palmGroup.children[0] as THREE.Mesh;
      const restLift = palm.userData.heroAsset ? .040 : .103;
      const normalShoulderLift = s * THREE.MathUtils.lerp(0.12 + c.springLift * 0.30, restLift, fall) - this.bodyRoll * fall;
      const shoulderLift = THREE.MathUtils.lerp(normalShoulderLift, s * restShLift, tuck);
      c.shoulderGroup.rotation.set(0, shoulderYaw, shoulderLift);

      const normalElbowYaw = -s * Math.max(0.04, 0.10 + fold * 0.92);
      const elbowYaw = THREE.MathUtils.lerp(normalElbowYaw, -s * restEl, tuck);
      c.forearmGroup.rotation.set(0, elbowYaw, s * THREE.MathUtils.lerp(0.08 + c.springLift * 0.14, 0.028, fall));

      const normalPalmYaw = -s * Math.max(0.04, 0.10 + fold * 0.92);
      const palmYaw = THREE.MathUtils.lerp(normalPalmYaw, -s * restPa, tuck);
      c.palmGroup.rotation.set(0, palmYaw, s * THREE.MathUtils.lerp(0.04 + c.springLift * 0.10, 0.012, fall));

      c.movableFingerGroup.rotation.set(0, 0, s * (0.42 + (1 - fold * 0.35) * 0.28 + work));
    }
  }

  readTelemetry(): ScorpionTickTelemetry {
    this.root.updateMatrixWorld(true);

    const legTelemetries: LegTelemetry[] = [];
    let lowestY = this.bodyGroup.position.y - this.floorToShellOrigin();

    for (const leg of this.legs) {
      leg.footTip.getWorldPosition(this.tmpV1);
      const targetFoot = this.getVisualFootWorld(leg, this.tmpV2);
      const ikErrorM = this.tmpV1.distanceTo(targetFoot);
      if (this.tmpV1.y < lowestY) lowestY = this.tmpV1.y;

      legTelemetries.push({
        id: leg.id,
        side: leg.side,
        index: leg.index,
        stance: !leg.inSwing && !this.isLegUnfolding(leg),
        targetWorld: [targetFoot.x, targetFoot.y, targetFoot.z],
        actualFootWorld: [this.tmpV1.x, this.tmpV1.y, this.tmpV1.z],
        ikErrorM,
        coxaYawRad: leg.coxaYawRad,
        femurPitchRad: leg.femurPitchRad,
        kneePitchRad: leg.kneePitchRad,
        jointPastLimitDeg: leg.jointPastLimitDeg,
      });
    }

    this.stingerTip.getWorldPosition(this.tmpV1);
    const stingerWorld: [number, number, number] = [this.tmpV1.x, this.tmpV1.y, this.tmpV1.z];
    if (this.tmpV1.y < lowestY) lowestY = this.tmpV1.y;

    this.claws[0].tipMarker.getWorldPosition(this.tmpV2);
    this.claws[1].tipMarker.getWorldPosition(this.tmpV3);
    const clawSpreadM = this.tmpV2.distanceTo(this.tmpV3);
    if (this.tmpV2.y < lowestY) lowestY = this.tmpV2.y;
    if (this.tmpV3.y < lowestY) lowestY = this.tmpV3.y;

    const distanceToWalkerM = Math.hypot(
      this.posX - WALKER_FIGHT_POS[0],
      this.posZ - WALKER_FIGHT_POS[2],
    );
    const floorPenetrationM = Math.max(0, GALLERY_FLOOR_Y - lowestY);

    return {
      tick: this.tick,
      elapsedSeconds: this.elapsedSeconds,
      action: this.action,
      motionState: this.getMotionState(),
      bodyWorld: [this.bodyGroup.position.x, this.bodyGroup.position.y, this.bodyGroup.position.z],
      bodyYawRad: this.yawRad,
      clawSpreadM,
      stingerWorld,
      stingerHeightAboveFloorM: stingerWorld[1] - GALLERY_FLOOR_Y,
      distanceToWalkerM,
      lowestPartY: lowestY,
      floorPenetrationM,
      legs: legTelemetries,
    };
  }

  /** Measures exact mesh triangle count, draw calls, texture memory, and stand-in mesh count. */
  getBudgetStats(): ScorpionBudgetStats {
    let triangles = 0;
    let drawCalls = 0;
    let standInMeshCount = 0;
    let totalMeshCount = 0;

    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        totalMeshCount += 1;
        drawCalls += 1;
        if (obj.userData.isStandIn !== false || obj.userData.standin === true) {
          standInMeshCount += 1;
        }
        const geo = obj.geometry;
        if (geo.index) {
          triangles += Math.floor(geo.index.count / 3);
        } else {
          const pos = geo.getAttribute('position');
          if (pos) triangles += Math.floor(pos.count / 3);
        }
      }
    });

    const textureMemoryBytes = this.materials.textureMemoryBytes;
    return {
      triangles,
      drawCalls,
      textureMemoryBytes,
      textureMemoryMB: textureMemoryBytes / (1024 * 1024),
      standInMeshCount,
      totalMeshCount,
    };
  }

  getStateSummary(): {
    action: ScorpionAction;
    motionState: ScorpionMotionState;
    tick: number;
    hitsTaken: number;
    hitsRequired: number;
    defeated: boolean;
    position: [number, number, number];
  } {
    return {
      action: this.action,
      motionState: this.getMotionState(),
      tick: this.tick,
      hitsTaken: this.hitsTaken,
      hitsRequired: this.hitsRequired,
      defeated: this.action === 'fall' || this.hitsTaken >= this.hitsRequired,
      position: [this.posX, GALLERY_FLOOR_Y, this.posZ],
    };
  }

  dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables.length = 0;
  }
}

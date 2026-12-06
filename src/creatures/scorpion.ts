// Deterministic articulated Phase 3 hero rig for the giant desert scorpion
// (kit/02-SUBJECT.md, kit/03-METHOD.md, kit/04-LOOK.md, kit/08-BUILD-ORDER.md, kit/sheets/scorpion.md).
//
// Body ~3.0 m long on gallery floor y = -3.5; claws spread 6.0-6.5 m in threat display;
// tail lifts to ~3.0 m above floor before each strike.
// Analytic 2-bone IK places all 8 feet on the gallery floor with zero stance slide.
// Staging in code, a stand-in (userData.isStandIn = true, userData.unit = 'scorpion').
// No wall clock, no Math.random — pure function of seed, fixed tickHz (60 Hz), and motion/action state.

import * as THREE from 'three';
import { ScorpionGroundIndex, type ScorpionGroundIndexStats } from './scorpionGroundIndex';
import showcaseConfig from '../../config/showcase.json';
import { hashInts, hashString, SeededRandom, smoothNoise } from '../core/random';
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
export const SCORPION_BODY_LENGTH_M = 3.26;
export const SCORPION_HIP_HEIGHT_M = 0.72;
export const SCORPION_FEMUR_LENGTH_M = 1.32;
export const SCORPION_TIBIA_LENGTH_M = 1.88;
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
  femurPitchMax: 2.45,
  kneePitchMin: -3.12,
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
  footTip: THREE.Object3D;
  plantedWorld: THREE.Vector3;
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
  private yawVel = 0;

  // Optional / cached exact-surface ground-height index (stone floor + uneven sand drifts in gallery)
  private groundSampler: ((x: number, z: number) => number) | null = null;
  private groundIndex: ScorpionGroundIndex | null = null;
  private groundGridParent: THREE.Object3D | null = null;
  private groundGridParentChildCount = -1;
  private groundGridKey = '';
  private groundGridMeshNames: string[] = [];
  private groundGridBuildCount = 0;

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

  // Reusable scratch vectors (never leaked)
  private readonly tmpV1 = new THREE.Vector3();
  private readonly tmpV2 = new THREE.Vector3();
  private readonly tmpV3 = new THREE.Vector3();

  // Cached unique distal curved-sole vertices (x >= 1.65) of the active tibia mesh geometry
  // so stance & touchdown settle the actual curved sole (not just the single end vertex) onto stone & steep sand.
  private tibiaSoleGeoRef: THREE.BufferGeometry | null = null;
  private tibiaSolePoints: Array<readonly [number, number, number]> = [];

  constructor(seed: number = showcaseConfig.seed, tickHz: number = showcaseConfig.clock.tickHz) {
    this.seed = seed >>> 0;
    this.tickHz = tickHz;
    this.dt = 1 / tickHz;
    this.streamId = hashString('scorpion_rig');

    const rng = new SeededRandom(this.seed);
    this.hitsRequired = rng.stream('scorpion').int(2) === 0 ? 3 : 4;

    markHeroPart(this.root, 'scorpion_root');
    markHeroPart(this.bodyGroup, 'scorpion_body');
    this.root.add(this.bodyGroup);

    // Deterministic procedural PBR chitin textures & materials (3.0 MB <= 4 MB, zero emissive)
    this.materials = createScorpionMaterials(this.seed);
    this.disposables.push(this.materials);

    // 1. Bevelled prosoma + 7 overlapping arched mesosoma tergite plates (1 draw call)
    const carapaceGeo = buildCarapaceGeometry();
    const carapaceMesh = makeHeroMesh(carapaceGeo, this.materials.dorsal, 'scorpion_carapace');
    this.bodyGroup.add(carapaceMesh);
    this.disposables.push(carapaceGeo);

    // 2. Glossy dark eye cluster: 2 median eyes + 6 lateral ocelli (1 draw call)
    const eyesGeo = buildEyeClusterGeometry();
    const eyesMesh = makeHeroMesh(eyesGeo, this.materials.eye, 'scorpion_eyes');
    this.bodyGroup.add(eyesMesh);
    this.disposables.push(eyesGeo);

    // 3. Compact tucked scorpion chelicerae under overhanging frontal visor (2 draw calls, Round 20 S09)
    const makeChelicera = (sideSign: -1 | 1, label: string): THREE.Group => {
      const g = new THREE.Group();
      markHeroPart(g, `scorpion_chelicera_${label}`);
      g.position.set(sideSign * 0.14, 0.08, 1.30);
      const jawGeo = buildCheliceraGeometry(sideSign);
      const jaw = makeHeroMesh(jawGeo, this.materials.carapace, `scorpion_chelicera_jaw_${label}`);
      g.add(jaw);
      this.disposables.push(jawGeo);
      this.bodyGroup.add(g);
      return g;
    };
    this.chelicerae = [makeChelicera(-1, 'L'), makeChelicera(1, 'R')];

    // 4. Slender 8-keeled metasoma chain rising steeply as an open hook + teardrop bulb & short downward sting (Round 20 Clay 2 S09)
    const segLengths = [0.80, 0.84, 0.86, 0.82, 0.76, 0.56];
    const segRadii = [0.185, 0.172, 0.160, 0.148, 0.136, 0.25];
    let parentTail: THREE.Object3D = this.bodyGroup;
    for (let i = 0; i < segLengths.length; i++) {
      const segGroup = new THREE.Group();
      segGroup.rotation.order = 'YXZ';
      markHeroPart(segGroup, i < 5 ? `scorpion_tail_seg_${i}` : 'scorpion_telson');
      if (i === 0) {
        segGroup.position.set(0.22, 0.78, -1.48);
      } else {
        segGroup.position.set(0, segLengths[i - 1], 0);
      }
      const len = segLengths[i];
      if (i < 5) {
        const segGeo = buildTailSegmentGeometry(len, segRadii[i], i);
        const segMesh = makeHeroMesh(segGeo, this.materials.carapace, `scorpion_tail_mesh_${i}`);
        segGroup.add(segMesh);
        this.disposables.push(segGeo);
      } else {
        const telsonGeo = buildTelsonAndStingerGeometry(len, segRadii[i]);
        const telsonMesh = makeHeroMesh(telsonGeo, this.materials.telson, 'scorpion_telson_mesh');
        segGroup.add(telsonMesh);
        this.disposables.push(telsonGeo);

        markHeroPart(this.stingerTip, 'scorpion_stinger_tip');
        this.stingerTip.position.set(0.0, len * 1.92, 0.60);
        segGroup.add(this.stingerTip);
      }

      parentTail.add(segGroup);
      this.tailSegments.push(segGroup);
      parentTail = segGroup;
    }

    // 5. Visible forward pedipalp arms with angled elbows + broad faceted outer pincer wedges (8 draw calls; Round 21 Clay 2 S09)
    const buildClaw = (side: 'L' | 'R', sideSign: -1 | 1): ClawRuntime => {
      const shoulderGroup = new THREE.Group();
      markHeroPart(shoulderGroup, `scorpion_claw_shoulder_${side}`);
      shoulderGroup.position.set(sideSign * 0.78, 0.30, 0.92);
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
      forearmGroup.position.set(sideSign * 0.88, 0, 0);
      upperArmGroup.add(forearmGroup);
      const foreGeo = buildClawForearmGeometry(sideSign);
      const foreMesh = makeHeroMesh(foreGeo, this.materials.carapace, `scorpion_claw_forearm_mesh_${side}`);
      forearmGroup.add(foreMesh);
      this.disposables.push(foreGeo);

      const palmGroup = new THREE.Group();
      markHeroPart(palmGroup, `scorpion_claw_palm_${side}`);
      palmGroup.position.set(sideSign * 0.96, 0, 0);
      forearmGroup.add(palmGroup);
      const palmGeo = buildClawPalmGeometry(sideSign);
      const palmMesh = makeHeroMesh(palmGeo, this.materials.carapace, `scorpion_claw_palm_mesh_${side}`);
      palmGroup.add(palmMesh);
      this.disposables.push(palmGeo);

      // Shorter tapered opposing lower pincer finger leaving a clear bite gap between the tips (Round 21 Clay 2 S09)
      const movableFingerGroup = new THREE.Group();
      markHeroPart(movableFingerGroup, `scorpion_claw_movable_${side}`);
      movableFingerGroup.position.set(sideSign * 1.12, -0.26, 0.14);
      palmGroup.add(movableFingerGroup);
      const movGeo = buildClawMovableFingerGeometry(sideSign);
      const movMesh = makeHeroMesh(movGeo, this.materials.carapace, `scorpion_claw_movable_mesh_${side}`);
      movableFingerGroup.add(movMesh);
      this.disposables.push(movGeo);

      const tipMarker = new THREE.Object3D();
      markHeroPart(tipMarker, `scorpion_claw_tip_${side}`);
      tipMarker.position.set(sideSign * 2.08, 0.02, 0.14);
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

    // 6. Eight tapered ridged armoured legs, knees near dome's top, planted wide and low (16 draw calls; Round 17 S09)
    const sharedFemurGeo = buildLegFemurGeometry(SCORPION_FEMUR_LENGTH_M);
    const sharedTibiaGeo = buildLegTibiaGeometry(SCORPION_TIBIA_LENGTH_M);
    sharedTibiaGeo.userData.proceduralStandIn = true;
    this.disposables.push(sharedFemurGeo, sharedTibiaGeo);

    const hipZ = [0.36, -0.06, -0.48, -0.90];
    const hipYOff = [0.00, 0.04, 0.08, 0.10];
    const restFootZ = [1.20, 0.50, -0.05, -0.35];
    const restFootXMag = [1.78, 2.16, 2.38, 2.44];

    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const side: 'L' | 'R' = sideIdx === 0 ? 'L' : 'R';
      const sideSign: -1 | 1 = sideIdx === 0 ? -1 : 1;

      for (let i = 0; i < 4; i++) {
        const id = `${side}${i}`;
        const hipLocal = new THREE.Vector3(sideSign * 0.90, hipYOff[i], hipZ[i]);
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
          footTip,
          plantedWorld: new THREE.Vector3(),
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

    // Initialize pose & planted feet at rest in dark end bay
    this.resetToRest();

    // In browser runtime, asynchronously upgrade procedural fallback meshes to the
    // Blender-sculpted hero GLB + baked 1024x1024 PBR maps (isStandIn = false).
    // In headless Node/Vitest, stay synchronous on the deterministic stand-in meshes.
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      this.heroReady = loadScorpionHeroIntoRig(this.root)
        .then((loaded) => {
          this.disposables.push(loaded);
          return loaded;
        })
        .catch((err) => {
          console.warn('[scorpion] hero GLB load failed, keeping procedural fallback:', err);
          return null;
        });
    } else {
      this.heroReady = Promise.resolve(null);
    }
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
    this.yawVel = 0;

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

    this.syncBodyTransform();
    for (const leg of this.legs) {
      this.computeIdealFootWorld(leg, 0, 0, leg.plantedWorld);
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

    if (cmd.action === 'emerge') {
      this.targetX = cmd.targetXZ ? cmd.targetXZ[0] : SCORPION_FIGHT_FLOOR_POS[0];
      this.targetZ = cmd.targetXZ ? cmd.targetXZ[1] : SCORPION_FIGHT_FLOOR_POS[2];
    } else if (cmd.action === 'walk') {
      this.targetX = cmd.targetXZ ? cmd.targetXZ[0] : SCORPION_FIGHT_FLOOR_POS[0];
      this.targetZ = cmd.targetXZ ? cmd.targetXZ[1] : SCORPION_FIGHT_FLOOR_POS[2];
    } else if (cmd.action === 'back_away') {
      // Recoil 1.8 m back down the aisle (-z) from fire
      this.targetX = cmd.targetXZ ? cmd.targetXZ[0] : this.posX;
      this.targetZ = cmd.targetXZ ? cmd.targetXZ[1] : Math.max(-103.0, this.posZ - 1.8);
    } else if (cmd.action === 'strike') {
      if (cmd.strikeVariant !== undefined) {
        this.strikeVariant = cmd.strikeVariant;
      } else {
        this.strikeVariant = (this.strikeCount % 2) as 0 | 1;
      }
      this.strikeCount += 1;
    } else if (cmd.action === 'flinch') {
      this.hitsTaken += 1;
      // Sharp impulse on body pitch/roll and tail whip follow-through
      const dir = this.hitsTaken % 2 === 1 ? 1 : -1;
      this.bodyRollVel += dir * 2.4;
      this.bodyPitchVel -= 1.6;
      this.tailCurlVel -= 3.2;
      this.tailSweepVel += dir * 3.0;
    } else if (cmd.action === 'rest' && prevAction !== 'rest') {
      this.targetX = this.posX;
      this.targetZ = this.posZ;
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
    this.tick += 1;
    this.elapsedSeconds = this.tick * this.dt;
    this.actionElapsedS += this.dt;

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
    return this.readTelemetry();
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
      // Corridor-aware waypoint: emerge/walk centers in the open end bay (Z <= -103.1) before advancing down X=0;
      // back_away retreats straight down the open aisle (X=0) past Bay 8 before sliding laterally into the dark corner.
      let steerX = this.targetX;
      let steerZ = this.targetZ;
      if (!reverseWalk && this.posZ < -101.2 && this.targetZ > -100.8 && Math.abs(this.posX - this.targetX) > 0.10) {
        steerX = this.targetX;
        steerZ = Math.min(this.posZ, -103.35);
      } else if (reverseWalk && this.posZ > -103.15 && this.targetZ < -101.0 && Math.abs(this.targetX) > 0.25) {
        steerX = 0;
        steerZ = -103.35;
      }

      const dx = steerX - this.posX;
      const dz = steerZ - this.posZ;
      const dist = Math.hypot(dx, dz);
      const finalDist = Math.hypot(this.targetX - this.posX, this.targetZ - this.posZ);

      if (finalDist > 0.10 && dist > 0.02) {
        const desiredYaw = reverseWalk ? 0 : Math.atan2(dx, dz);
        const yawDiff = wrapAngle(desiredYaw - this.yawRad);
        const maxTurnRate = 2.05; // rad/s
        const desiredYawVel = clamp(yawDiff * 4.5, -maxTurnRate, maxTurnRate);
        const maxYawAccel = 5.5; // rad/s^2 — smooth angular acceleration, no sudden yaw snap
        this.yawVel += clamp(desiredYawVel - this.yawVel, -maxYawAccel * dt, maxYawAccel * dt);
        this.yawRad = wrapAngle(this.yawRad + this.yawVel * dt);

        const alignFactor = reverseWalk ? 1.0 : clamp(1 - Math.abs(yawDiff) / 1.4, 0.35, 1.0);
        const desiredSpeed = Math.min(maxSpeed * alignFactor, finalDist / Math.max(dt, 0.20));
        const desiredVx = (dx / dist) * desiredSpeed;
        const desiredVz = (dz / dist) * desiredSpeed;

        const accel = 7.0;
        this.velX += clamp(desiredVx - this.velX, -accel * dt, accel * dt);
        this.velZ += clamp(desiredVz - this.velZ, -accel * dt, accel * dt);
      } else {
        // Smoothly settle onto targetXZ and face straight down the gallery aisle (+Z, yaw = 0)
        this.velX = (this.targetX - this.posX) * 6.0;
        this.velZ = (this.targetZ - this.posZ) * 6.0;
        if (finalDist < 0.005) {
          this.velX = 0;
          this.velZ = 0;
        }
        if (this.action === 'emerge' || this.action === 'walk') {
          const yawDiff = wrapAngle(0 - this.yawRad);
          const desiredYawVel = clamp(yawDiff * 5.0, -2.2, 2.2);
          this.yawVel += clamp(desiredYawVel - this.yawVel, -7.0 * dt, 7.0 * dt);
          this.yawRad = wrapAngle(this.yawRad + this.yawVel * dt);
        } else {
          this.yawVel *= Math.max(0, 1 - 10 * dt);
        }
      }
    } else {
      this.yawVel *= Math.max(0, 1 - 10 * dt);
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
        targetClawSpread = 0.30;
        targetClawLift = 0.22;
        break;

      case 'hiss':
        // Higher-slung nose-down stance opening sightline to head shield & 7 overlapping back plates (Round 21 Clay 2 S09)
        targetHeight = breathe;
        targetPitch = 0.20 + Math.sin(t * 5.2) * 0.008;
        targetRoll = smoothNoise(this.seed, this.streamId, 4, t * 2.8) * 0.015;
        targetTailCurl = 1.00 + Math.sin(t * 6.0) * 0.020;
        targetTailSweep = smoothNoise(this.seed, this.streamId, 5, t * 3.1) * 0.025;
        targetClawSpread = 0.96;
        targetClawLift = 0.24;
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
        targetClawSpread = 0.30;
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
        targetHeight = -0.34 * uneven;
        targetPitch = 0.08 * uneven;
        targetRoll = 0.22 * Math.sin(uneven * Math.PI * 0.85) + 0.14 * uneven;
        targetTailCurl = 0.72 * (1 - uneven) + 0.18 * uneven;
        targetTailSweep = 0.32 * uneven;
        targetClawSpread = 0.18 * (1 - uneven) - 0.75 * uneven;
        targetClawLift = 0.08;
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
      const asym = (i === 0 ? 1 : -1) * 0.03 * Math.sin(t * 2.3 + i * 1.4);
      [c.springSpread, c.springSpreadVel] = stepSpring(
        c.springSpread,
        c.springSpreadVel,
        clamp(targetClawSpread + asym, -0.75, 1.05),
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

  private syncBodyTransform(): void {
    const bodyY = Math.max(
      GALLERY_FLOOR_Y + 0.20,
      GALLERY_FLOOR_Y + SCORPION_HIP_HEIGHT_M + this.bodyHeightOffset,
    );
    this.bodyGroup.position.set(this.posX, bodyY, this.posZ);
    this.bodyGroup.rotation.set(this.bodyPitch, this.yawRad, this.bodyRoll, 'YXZ');
    const floorFx = this.root.getObjectByName('scorpion_foot_dust_fx');
    if (floorFx) {
      floorFx.position.set(this.posX, GALLERY_FLOOR_Y, this.posZ);
      floorFx.rotation.set(0, this.yawRad, 0);
    }
    this.bodyGroup.updateMatrixWorld(true);
  }

  /** Optional external ground height sampler (e.g. for deterministic floor/sand triangle audits). */
  setGroundHeightSampler(fn: ((x: number, z: number) => number) | null): void {
    this.groundSampler = fn;
    this.groundIndex = null;
    this.groundGridParent = null;
    this.groundGridParentChildCount = -1;
    this.groundGridKey = '';
    this.groundGridMeshNames = [];
  }

  /** Read-only diagnostic state for runtime ground-height index audits. */
  getGroundGridStatus(): {
    active: boolean;
    meshNames: string[];
    buildCount: number;
    key: string;
    stats: ScorpionGroundIndexStats | null;
  } {
    this.ensureGroundGrid();
    return {
      active: this.groundIndex !== null,
      meshNames: [...this.groundGridMeshNames],
      buildCount: this.groundGridBuildCount,
      key: this.groundGridKey,
      stats: this.groundIndex ? this.groundIndex.stats : null,
    };
  }

  /** Public read-only query of the ACTUAL runtime foot-height sampler at world (x, z). */
  sampleRuntimeGroundY(x: number, z: number): number {
    return this.sampleGroundY(x, z);
  }

  /** Public read-only per-leg stance/swing & ground state for independent foot audits. */
  getLegFootStates(): Array<{
    id: string;
    inSwing: boolean;
    swingU: number;
    plantedWorld: [number, number, number];
    groundY: number;
    liftM: number;
    jointPastLimitDeg: number;
  }> {
    return this.legs.map((leg) => {
      const groundY = this.sampleGroundY(leg.plantedWorld.x, leg.plantedWorld.z);
      return {
        id: leg.id,
        inSwing: leg.inSwing,
        swingU: leg.inSwing ? clamp(leg.swingElapsedS / Math.max(1e-4, leg.swingDurationS), 0, 1) : 0,
        plantedWorld: [leg.plantedWorld.x, leg.plantedWorld.y, leg.plantedWorld.z],
        groundY,
        liftM: Math.max(0, leg.plantedWorld.y - groundY),
        jointPastLimitDeg: leg.jointPastLimitDeg,
      };
    });
  }

  /**
   * Lazily build and automatically refresh a lightweight 0.50 m spatial triangle index
   * over the actual gallery arch_floor + arch_sand meshes whenever the room mounts after
   * rig creation, async sand/floor meshes finish loading, or the rig leaves and re-enters.
   */
  private ensureGroundGrid(): void {
    if (this.groundSampler) return;
    const directParent = this.root.parent;
    if (!directParent) {
      if (this.groundIndex !== null || this.groundGridKey !== '') {
        this.groundIndex = null;
        this.groundGridParent = null;
        this.groundGridParentChildCount = -1;
        this.groundGridKey = '';
        this.groundGridMeshNames = [];
      }
      return;
    }
    // Walk up to the scene root so sibling room/architecture groups (arch_floor, arch_sand) are always found
    let parent: THREE.Object3D = directParent;
    while (parent.parent) {
      parent = parent.parent;
    }
    const childCount = parent.children.length;
    if (
      this.groundGridParent === parent &&
      this.groundGridParentChildCount === childCount &&
      this.groundIndex !== null &&
      this.groundGridMeshNames.length >= 2
    ) {
      return;
    }
    this.groundGridParent = parent;
    this.groundGridParentChildCount = childCount;

    const groundMeshes: THREE.Mesh[] = [];
    parent.traverse((obj) => {
      if (obj instanceof THREE.Mesh && (obj.name === 'arch_sand' || obj.name === 'arch_floor')) {
        groundMeshes.push(obj);
      }
    });
    if (groundMeshes.length === 0) {
      this.groundIndex = null;
      this.groundGridKey = '';
      this.groundGridMeshNames = [];
      return;
    }
    const key = `${parent.uuid}|${groundMeshes.map((m) => `${m.name}:${m.uuid}`).sort().join(',')}`;
    if (key === this.groundGridKey && this.groundIndex !== null) {
      return;
    }
    parent.updateMatrixWorld(true);
    this.groundIndex = ScorpionGroundIndex.buildFromMeshes(groundMeshes, 0.5);
    this.groundGridKey = key;
    this.groundGridMeshNames = groundMeshes.map((m) => m.name).sort();
    this.groundGridBuildCount += 1;
  }

  /** Sample exact floor/sand triangle height at world (x, z), falling back to GALLERY_FLOOR_Y. */
  private sampleGroundY(x: number, z: number): number {
    if (this.groundSampler) {
      return clamp(this.groundSampler(x, z), GALLERY_FLOOR_Y, GALLERY_FLOOR_Y + 0.80);
    }
    this.ensureGroundGrid();
    const idx = this.groundIndex;
    if (!idx) return GALLERY_FLOOR_Y;
    return clamp(idx.sampleY(x, z, GALLERY_FLOOR_Y), GALLERY_FLOOR_Y, GALLERY_FLOOR_Y + 0.80);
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
    out.set(wx, this.sampleGroundY(wx, wz), wz);
    return out;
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
        // Vertical-first liftoff / vertical-last touchdown (C2 quintic smootherstep on XZ)
        // so the tarsus lifts cleanly out of sand and plants straight down with zero horizontal skid.
        const uXZ = clamp((u - 0.14) / 0.72, 0, 1);
        const smoothXZ = uXZ * uXZ * uXZ * (uXZ * (uXZ * 6 - 15) + 10);
        const smoothY = u * u * (3 - 2 * u);
        leg.plantedWorld.lerpVectors(leg.swingStartWorld, leg.swingEndWorld, smoothXZ);
        const groundY = this.sampleGroundY(leg.plantedWorld.x, leg.plantedWorld.z);
        const baseY = leg.swingStartWorld.y + (leg.swingEndWorld.y - leg.swingStartWorld.y) * smoothY;
        const lift = Math.sin(Math.PI * u) * 0.24;
        leg.plantedWorld.y = Math.max(baseY, groundY) + lift;

        if (u >= 1) {
          leg.plantedWorld.copy(leg.swingEndWorld);
          leg.plantedWorld.y = this.sampleGroundY(leg.swingEndWorld.x, leg.swingEndWorld.z);
          leg.inSwing = false;
          leg.swingElapsedS = 0;
          leg.replantCooldownS = 0.08;
        }
      } else {
        // Stance leg: NEVER slide XZ while in stance (0.000 mm slide!); conform Y to exact floor/sand height.
        leg.plantedWorld.y = this.sampleGroundY(leg.plantedWorld.x, leg.plantedWorld.z);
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
          leg.swingStartWorld.y = this.sampleGroundY(leg.plantedWorld.x, leg.plantedWorld.z);
          if (wantIdleReplant) {
            const jitterX = smoothNoise(this.seed, this.streamId, 20 + leg.index, this.elapsedSeconds) * 0.05;
            const jitterZ = smoothNoise(this.seed, this.streamId, 30 + leg.index, this.elapsedSeconds) * 0.05;
            const tx = ideal.x + jitterX;
            const tz = ideal.z + jitterZ;
            leg.swingEndWorld.set(tx, this.sampleGroundY(tx, tz), tz);
          } else {
            leg.swingEndWorld.copy(ideal);
          }
          groupSwinging[leg.gaitGroup] += 1;
        }
      }
    }
  }

  /**
   * Cache unique distal curved-sole vertices (x >= 1.65 m) from the currently bound
   * tibia geometry (hero GLB once loaded, or procedural fallback) so IK settles the
   * actual curved foot-pad sole onto stone and steep sand instead of only the tip vertex.
   */
  private refreshTibiaSolePoints(): void {
    const firstLeg = this.legs[0];
    if (!firstLeg) return;
    let tibiaMesh: THREE.Mesh | null = null;
    for (const child of firstLeg.tibiaGroup.children) {
      if (child instanceof THREE.Mesh) {
        tibiaMesh = child;
        break;
      }
    }
    if (!tibiaMesh) return;
    const geo = tibiaMesh.geometry;
    if (geo === this.tibiaSoleGeoRef) return;
    this.tibiaSoleGeoRef = geo;
    if (geo.userData?.proceduralStandIn) {
      this.tibiaSolePoints = [];
      return;
    }

    const pos = geo.getAttribute('position');
    if (!pos) {
      this.tibiaSolePoints = [];
      return;
    }
    let maxX = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      if (lx > maxX) maxX = lx;
    }
    const soleMinX = maxX - 0.017;
    const seen = new Set<string>();
    const pts: Array<readonly [number, number, number]> = [];
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      // Actual distal curved foot-pad sole cap (last ~1.7 cm of tibia, dynamic maxX - 0.017)
      if (lx < soleMinX) continue;
      const ly = pos.getY(i);
      const lz = pos.getZ(i);
      const key = `${Math.round(lx * 10000)},${Math.round(ly * 10000)},${Math.round(lz * 10000)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      pts.push([lx, ly, lz]);
    }
    this.tibiaSolePoints = pts;
  }

  /**
   * Analytic 2-bone IK in bodyGroup's local frame.
   * Places the actual curved sole of `scorpion_leg_tibia_mesh` tangent to stone & steep sand
   * during stance and smoothly across touchdown/liftoff (0.000 mm XZ slide, 0.000 mm step jump).
   */
  private solveAllLegsIK(): void {
    const L1 = SCORPION_FEMUR_LENGTH_M;
    const L2 = SCORPION_TIBIA_LENGTH_M;
    const minDist = Math.abs(L1 - L2) + 0.01;
    const maxDist = L1 + L2 - 0.02;

    this.refreshTibiaSolePoints();
    this.bodyGroup.updateMatrixWorld(true);
    const bm = this.bodyGroup.matrixWorld.elements;

    const solveTwoBone = (dx: number, dy: number, dz: number) => {
      const r = Math.hypot(dx, dz);
      const rawDist = Math.hypot(r, dy);
      const dist = clamp(rawDist, minDist, maxDist);

      const rawCoxaYaw = Math.atan2(-dz, dx);
      const coxaYaw = clamp(rawCoxaYaw, LEG_JOINT_LIMITS.coxaYawMin, LEG_JOINT_LIMITS.coxaYawMax);

      const cosAlpha = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
      const cosGamma = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);
      const alpha = Math.acos(cosAlpha);
      const gamma = Math.acos(cosGamma);
      const baseAngle = Math.atan2(dy, Math.max(r, 1e-6));

      const rawFemurPitch = baseAngle + alpha;
      const rawKneePitch = -(Math.PI - gamma);

      const femurPitch = clamp(rawFemurPitch, LEG_JOINT_LIMITS.femurPitchMin, LEG_JOINT_LIMITS.femurPitchMax);
      const kneePitch = clamp(rawKneePitch, LEG_JOINT_LIMITS.kneePitchMin, LEG_JOINT_LIMITS.kneePitchMax);

      const pastRad =
        Math.abs(rawCoxaYaw - coxaYaw) +
        Math.abs(rawFemurPitch - femurPitch) +
        Math.abs(rawKneePitch - kneePitch);

      return { coxaYaw, femurPitch, kneePitch, pastRad };
    };

    const solePts = this.tibiaSolePoints;

    for (const leg of this.legs) {
      const footLocal = this.tmpV2.copy(leg.plantedWorld);
      this.bodyGroup.worldToLocal(footLocal);

      const dx = footLocal.x - leg.hipLocal.x;
      let dy = footLocal.y - leg.hipLocal.y;
      const dz = footLocal.z - leg.hipLocal.z;

      let solved = solveTwoBone(dx, dy, dz);

      // Settle the actual curved sole (not just the single tip vertex) onto stone and steep sand.
      // Smoothly weighted to 1.0 across stance and liftoff/touchdown, tapering to 0 above 5 cm lift
      // so step transitions remain C1-continuous with zero XZ slide.
      const centerGroundY = this.sampleGroundY(leg.plantedWorld.x, leg.plantedWorld.z);
      if (!leg.inSwing) {
        leg.plantedWorld.y = centerGroundY;
        footLocal.copy(leg.plantedWorld);
        this.bodyGroup.worldToLocal(footLocal);
        dy = footLocal.y - leg.hipLocal.y;
        solved = solveTwoBone(dx, dy, dz);
      }
      const liftM = leg.inSwing ? Math.max(0, leg.plantedWorld.y - centerGroundY) : 0;
      const soleWeight = leg.inSwing ? clamp(1 - liftM / 0.05, 0, 1) : 1.0;

      if (soleWeight > 0 && solePts.length > 0) {
        const hx = leg.hipLocal.x;
        const hy = leg.hipLocal.y;
        const hz = leg.hipLocal.z;
        let accumShiftWorldY = 0;

        for (let pass = 0; pass < 2; pass++) {
          const cosYaw = Math.cos(solved.coxaYaw);
          const sinYaw = Math.sin(solved.coxaYaw);
          const cosF = Math.cos(solved.femurPitch);
          const sinF = Math.sin(solved.femurPitch);
          const totalPitch = solved.femurPitch + solved.kneePitch;
          const cosT = Math.cos(totalPitch);
          const sinT = Math.sin(totalPitch);

          let minClearance = Infinity;
          for (let i = 0; i < solePts.length; i++) {
            const [lx, ly, lz] = solePts[i];
            // Local tibia -> femur -> coxa -> bodyGroup
            const rx = L1 * cosF + lx * cosT - ly * sinT;
            const ry = L1 * sinF + lx * sinT + ly * cosT;
            const bx = hx + rx * cosYaw + lz * sinYaw;
            const by = hy + ry;
            const bz = hz - rx * sinYaw + lz * cosYaw;

            // bodyGroup -> world
            const wx = bm[0] * bx + bm[4] * by + bm[8] * bz + bm[12];
            const wy = bm[1] * bx + bm[5] * by + bm[9] * bz + bm[13];
            const wz = bm[2] * bx + bm[6] * by + bm[10] * bz + bm[14];

            const clearance = wy - this.sampleGroundY(wx, wz);
            if (clearance < minClearance) minClearance = clearance;
          }

          if (!Number.isFinite(minClearance) || Math.abs(minClearance) <= 0.00005) break;
          // Shift strictly along WORLD Y so world XZ stays 100% locked even under body pitch/roll (0.000 mm slide)
          accumShiftWorldY = clamp(accumShiftWorldY - minClearance * soleWeight, -0.09, 0.09);
          footLocal.set(leg.plantedWorld.x, leg.plantedWorld.y + accumShiftWorldY, leg.plantedWorld.z);
          this.bodyGroup.worldToLocal(footLocal);
          solved = solveTwoBone(
            footLocal.x - leg.hipLocal.x,
            footLocal.y - leg.hipLocal.y,
            footLocal.z - leg.hipLocal.z,
          );
        }
      }

      leg.coxaYawRad = solved.coxaYaw;
      leg.femurPitchRad = solved.femurPitch;
      leg.kneePitchRad = solved.kneePitch;
      leg.jointPastLimitDeg = (solved.pastRad * 180) / Math.PI;

      leg.coxaGroup.rotation.set(0, solved.coxaYaw, 0);
      leg.femurGroup.rotation.set(0, 0, solved.femurPitch);
      leg.tibiaGroup.rotation.set(0, 0, solved.kneePitch);
    }

    // Snap the 8 per-foot contact shadows & animate moving ground dust directly underneath each planted foot
    const floorFx = this.root.getObjectByName('scorpion_foot_dust_fx');
    const updater = floorFx?.userData?.updateFootShadows as
      | ((
          feet: ReadonlyArray<readonly [number, number]>,
          timeSec?: number,
          footKickBoosts?: ReadonlyArray<number>,
          footLifts?: ReadonlyArray<number>,
          footGroundOffsets?: ReadonlyArray<number>,
          sampleGroundOffsetAtLocalXZ?: (lx: number, lz: number) => number,
        ) => void)
      | undefined;
    if (updater) {
      const cosY = Math.cos(this.yawRad);
      const sinY = Math.sin(this.yawRad);
      const feetLocal: Array<[number, number]> = [];
      const kickBoosts: number[] = [];
      const footLifts: number[] = [];
      const footGroundOffsets: number[] = [];
      const movingAction =
        this.action === 'walk' ||
        this.action === 'emerge' ||
        this.action === 'back_away' ||
        this.action === 'strike' ||
        this.action === 'flinch';
      for (const leg of this.legs) {
        const dx = leg.plantedWorld.x - this.posX;
        const dz = leg.plantedWorld.z - this.posZ;
        const lx = dx * cosY - dz * sinY;
        const lz = dx * sinY + dz * cosY;
        feetLocal.push([lx, lz]);
        const groundY = this.sampleGroundY(leg.plantedWorld.x, leg.plantedWorld.z);
        footLifts.push(Math.max(0, leg.plantedWorld.y - groundY));
        footGroundOffsets.push(Math.max(0, groundY - GALLERY_FLOOR_Y));
        // Zero hovering dust when idle/resting; smooth plant/lift dust puff only during active foot swing or fresh replant
        let dustBoost = 0;
        if (leg.inSwing) {
          // Smooth bell curve peaking right after lift-off and just before touch-down
          const p = Math.max(0, Math.min(1, leg.swingElapsedS / Math.max(0.01, leg.swingDurationS)));
          dustBoost = 0.35 + 0.65 * Math.sin(p * Math.PI);
        } else if (leg.replantCooldownS > 0) {
          // Smooth decay over the 0.25 s post-plant settle window
          dustBoost = Math.max(0, Math.min(1, leg.replantCooldownS / 0.25)) * 0.85;
        } else if (movingAction && this.action === 'strike') {
          // Brief floor brace dust during active lunge only
          const brace = Math.sin(Math.min(1, this.actionElapsedS / 0.45) * Math.PI);
          dustBoost = Math.max(0, brace) * 0.35;
        }
        kickBoosts.push(dustBoost);
      }
      const sampleLocalGroundOffset = (lx: number, lz: number): number => {
        const wx = this.posX + lx * cosY + lz * sinY;
        const wz = this.posZ - lx * sinY + lz * cosY;
        return Math.max(0, this.sampleGroundY(wx, wz) - GALLERY_FLOOR_Y);
      };
      updater(
        feetLocal,
        this.elapsedSeconds,
        kickBoosts,
        footLifts,
        footGroundOffsets,
        sampleLocalGroundOffset,
      );
    }
  }

  private applyTailAndClawsPose(t: number): void {
    const tipTwitch = smoothNoise(this.seed, this.streamId, 40, t * 4.5) * 0.06;
    // Slender 8-keeled metasoma chain rising steeply as an open hook + teardrop bulb & short downward sting (Round 20 Clay 2 S09):
    const perSegWeights = [-0.26, 0.06, 0.38, 0.72, 0.92, 0.82];
    const organicYaws = [0.00, -0.05, -0.10, -0.14, -0.10, 0.04];
    const organicRolls = [-0.12, -0.16, -0.14, 0.06, 0.14, 0.08];
    const alive = this.action === 'fall' ? 0 : 1;
    for (let i = 0; i < this.tailSegments.length; i++) {
      const seg = this.tailSegments[i];
      const baseCurl = this.tailCurl * perSegWeights[i];
      const twitch = i >= 4 ? tipTwitch : 0;
      const sweepYaw = alive * organicYaws[i] + this.tailSweep * (i === 0 ? 0.72 : 0.14);
      const sweepRoll = alive * organicRolls[i] + this.tailSweep * (i === 0 ? 0.34 : 0.06);
      const pitchX = this.action === 'fall' ? Math.max(0.05, Math.abs(baseCurl)) : baseCurl + twitch;
      seg.rotation.set(pitchX, sweepYaw, sweepRoll);
    }

    for (let i = 0; i < 2; i++) {
      const sideSign = i === 0 ? -1 : 1;
      const chew = alive * Math.sin(t * 6.5 + i * 2.1) * 0.06;
      this.chelicerae[i].rotation.set(0.14 + chew * 0.20, sideSign * (0.04 + chew), 0);
    }

    for (let i = 0; i < 2; i++) {
      const c = this.claws[i];
      const s = c.sideSign;
      const work = alive * Math.sin(t * 4.2 + i * 1.9) * 0.04;

      // Visible forward pedipalp arms with angled elbows + broad outer pincer wedges;
      // threat spread yaw clears Gold King 7/8 collider bounds positively through stance and strike without altering scale (Round 22)
      const fold = 1 - c.springSpread;
      const shoulderYaw = s * (0.31 - fold * 0.28);
      const shoulderLift = s * (0.20 - fold * 0.06 + (c.springLift - 0.24) * 0.12) - this.bodyRoll;
      c.shoulderGroup.rotation.set(-this.bodyPitch * 0.60, shoulderYaw, shoulderLift);

      const elbowYaw = -s * (0.98 + fold * 0.26);
      c.forearmGroup.rotation.set(0, elbowYaw, s * (0.10 + (c.springLift - 0.24) * 0.06));

      const palmYaw = -s * (0.22 + fold * 0.18);
      c.palmGroup.rotation.set(0.04, palmYaw, s * (0.08 - fold * 0.04));

      // Tapered opposing lower finger with clear bite gap between the tips (Round 21 Clay 2 S09)
      c.movableFingerGroup.rotation.set(0, 0, -s * (0.46 - fold * 0.06 + work));
    }
  }

  readTelemetry(): ScorpionTickTelemetry {
    this.root.updateMatrixWorld(true);

    const legTelemetries: LegTelemetry[] = [];
    let lowestY = this.bodyGroup.position.y - 0.20;

    for (const leg of this.legs) {
      leg.footTip.getWorldPosition(this.tmpV1);
      const ikErrorM = this.tmpV1.distanceTo(leg.plantedWorld);
      if (this.tmpV1.y < lowestY) lowestY = this.tmpV1.y;

      legTelemetries.push({
        id: leg.id,
        side: leg.side,
        index: leg.index,
        stance: !leg.inSwing,
        targetWorld: [leg.plantedWorld.x, leg.plantedWorld.y, leg.plantedWorld.z],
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

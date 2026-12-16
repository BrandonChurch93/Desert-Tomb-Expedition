import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import showcaseConfig from '../../config/showcase.json';
import {
  GALLERY_FLOOR_Y,
  SCORPION_FIGHT_FLOOR_POS,
  SCORPION_MOTION_STATES,
  SCORPION_REST_FLOOR_POS,
  ScorpionRig,
  WALKER_BODY_RADIUS_M,
  WALKER_FIGHT_POS,
  type ScorpionAction,
  type ScorpionTickTelemetry,
} from './scorpion';

function runFullActionSequence(seed: number): {
  frames: ScorpionTickTelemetry[];
  strike0Tip: [number, number, number];
  strike1Tip: [number, number, number];
  maxClawSpreadM: number;
  maxStingerHeightM: number;
  postEmergePos: [number, number, number];
  postBackAwayZ: number;
} {
  const rig = new ScorpionRig(seed);
  const frames: ScorpionTickTelemetry[] = [];

  const stepTicks = (n: number) => {
    for (let i = 0; i < n; i++) {
      frames.push(rig.step());
    }
  };

  // 1. Rest in dark end bay (1.0 s = 60 ticks)
  rig.setAction({ action: 'rest' });
  stepTicks(60);

  // 2. Emerge & walk down gallery aisle to fight position (5.0 s = 300 ticks)
  rig.setAction({ action: 'emerge', targetXZ: [SCORPION_FIGHT_FLOOR_POS[0], SCORPION_FIGHT_FLOOR_POS[2]] });
  stepTicks(300);
  const postEmergePos = rig.getStateSummary().position;

  // 3. Hiss / threat display (1.5 s = 90 ticks)
  rig.setAction({ action: 'hiss' });
  stepTicks(90);

  // 4. Tail lift telegraph (0.75 s = 45 ticks)
  rig.setAction({ action: 'tail_lift' });
  stepTicks(45);

  // 5a. First strike (variant 0: overhead snap, 1.0 s = 60 ticks)
  rig.setAction({ action: 'strike', strikeVariant: 0 });
  let strike0Tip: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 60; i++) {
    const f = rig.step();
    frames.push(f);
    if (i === 29) strike0Tip = [...f.stingerWorld];
  }

  // 5b. Second strike (variant 1: angled sweeping strike, 1.0 s = 60 ticks)
  rig.setAction({ action: 'strike', strikeVariant: 1 });
  let strike1Tip: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 60; i++) {
    const f = rig.step();
    frames.push(f);
    if (i === 29) strike1Tip = [...f.stingerWorld];
  }

  // 6. Back away / recoil from torch fire (1.8 s = 108 ticks)
  rig.setAction({ action: 'back_away' });
  stepTicks(108);
  const postBackAwayZ = rig.getStateSummary().position[2];

  // 7. Walk back to fight range (1.5 s = 90 ticks)
  rig.setAction({ action: 'walk', targetXZ: [SCORPION_FIGHT_FLOOR_POS[0], SCORPION_FIGHT_FLOOR_POS[2]] });
  stepTicks(90);

  // 8. Flinch on pry-bar hit (0.8 s = 48 ticks)
  rig.setAction({ action: 'flinch' });
  stepTicks(48);

  // 9. Fall after final hit (1.8 s = 108 ticks)
  rig.setAction({ action: 'fall' });
  stepTicks(108);

  let maxClawSpreadM = 0;
  let maxStingerHeightM = 0;
  for (const f of frames) {
    if (f.clawSpreadM > maxClawSpreadM) maxClawSpreadM = f.clawSpreadM;
    if (f.stingerHeightAboveFloorM > maxStingerHeightM) maxStingerHeightM = f.stingerHeightAboveFloorM;
  }

  rig.dispose();
  return {
    frames,
    strike0Tip,
    strike1Tip,
    maxClawSpreadM,
    maxStingerHeightM,
    postEmergePos,
    postBackAwayZ,
  };
}

describe('Phase 3 hero giant scorpion rig & procedural chitin PBR surface', () => {
  it('flags code-staged scorpion meshes as stand-ins (userData.isStandIn === true, unit === scorpion) and builds all anatomical hero parts', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);
    expect(rig.root.userData.isStandIn).toBe(true);
    expect(rig.root.userData.standin).toBe(true);
    expect(rig.root.userData.unit).toBe('scorpion');

    const meshNames: string[] = [];
    const groupNames: string[] = [];
    rig.root.traverse((obj) => {
      expect(obj.userData.isStandIn).toBe(true);
      expect(obj.userData.standin).toBe(true);
      expect(obj.userData.unit).toBe('scorpion');
      if (obj instanceof THREE.Mesh) {
        meshNames.push(obj.name);
        // Zero emissive / glow on any material
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            expect(m.emissive.getHex()).toBe(0x000000);
            expect(m.emissiveIntensity).toBe(0);
          }
        }
      } else {
        groupNames.push(obj.name);
      }
    });

    // Core hero body & sensory parts
    expect(meshNames).toContain('scorpion_carapace');
    expect(meshNames).toContain('scorpion_eyes');
    expect(meshNames).toContain('scorpion_chelicera_jaw_L');
    expect(meshNames).toContain('scorpion_chelicera_jaw_R');

    // 5 articulated metasoma tail segments + bulbous telson & curved stinger
    for (let i = 0; i < 5; i++) {
      expect(groupNames).toContain(`scorpion_tail_seg_${i}`);
      expect(meshNames).toContain(`scorpion_tail_mesh_${i}`);
    }
    expect(groupNames).toContain('scorpion_telson');
    expect(meshNames).toContain('scorpion_telson_mesh');
    expect(groupNames).toContain('scorpion_stinger_tip');

    // 2 heavy articulated pedipalps (upper arm, forearm, palm + fixed finger, movable finger)
    for (const side of ['L', 'R']) {
      expect(meshNames).toContain(`scorpion_claw_upper_mesh_${side}`);
      expect(meshNames).toContain(`scorpion_claw_forearm_mesh_${side}`);
      expect(meshNames).toContain(`scorpion_claw_palm_mesh_${side}`);
      expect(meshNames).toContain(`scorpion_claw_movable_mesh_${side}`);
    }

    // All 8 articulated legs (L0..L3, R0..R3)
    for (const side of ['L', 'R']) {
      for (let i = 0; i < 4; i++) {
        expect(groupNames).toContain(`scorpion_leg_${side}${i}_coxa`);
        expect(groupNames).toContain(`scorpion_leg_${side}${i}_femur`);
        expect(groupNames).toContain(`scorpion_leg_${side}${i}_tibia`);
        expect(meshNames).toContain(`scorpion_leg_${side}${i}_femur_mesh`);
        expect(meshNames).toContain(`scorpion_leg_${side}${i}_tibia_mesh`);
      }
    }

    // Procedural PBR chitin texture maps present on carapace & dorsal materials
    expect(rig.materials.albedoMap).toBeDefined();
    expect(rig.materials.normalMap).toBeDefined();
    expect(rig.materials.roughnessMap).toBeDefined();
    expect(rig.materials.carapace.map).toBe(rig.materials.albedoMap);
    expect(rig.materials.carapace.normalMap).toBe(rig.materials.normalMap);
    expect(rig.materials.carapace.roughnessMap).toBe(rig.materials.roughnessMap);

    // Rests in dark end bay on gallery floor y = -3.5
    const startState = rig.getStateSummary();
    expect(startState.position[0]).toBeCloseTo(SCORPION_REST_FLOOR_POS[0], 4);
    expect(startState.position[1]).toBeCloseTo(GALLERY_FLOOR_Y, 4);
    expect(startState.position[2]).toBeCloseTo(SCORPION_REST_FLOOR_POS[2], 4);

    rig.dispose();
  });

  it('meets Phase 3 performance budgets (tris <= 25,000, draw calls <= 35, textures <= 4 MB) and ~2.5-3.5 m body dimensions', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);
    const stats = rig.getBudgetStats();

    expect(stats.standInMeshCount).toBe(stats.totalMeshCount);
    expect(stats.totalMeshCount).toBeGreaterThan(0);
    expect(stats.triangles).toBeGreaterThan(2000);
    expect(stats.triangles).toBeLessThanOrEqual(25000);
    expect(stats.drawCalls).toBeLessThanOrEqual(35);
    expect(stats.textureMemoryMB).toBeLessThanOrEqual(4.0);

    // Measure local carapace + chelicerae + folded body length (~2.5-3.5 m)
    const carapaceMesh = rig.bodyGroup.getObjectByName('scorpion_carapace') as THREE.Mesh;
    expect(carapaceMesh).toBeDefined();
    carapaceMesh.geometry.computeBoundingBox();
    const cBox = carapaceMesh.geometry.boundingBox!;
    const carapaceLengthM = cBox.max.z - cBox.min.z;
    expect(carapaceLengthM).toBeGreaterThanOrEqual(2.3);
    expect(carapaceLengthM).toBeLessThanOrEqual(3.2);

    // Full body bounding length (carapace + chelicerae + tail base in rest pose)
    const fullBox = new THREE.Box3().setFromObject(rig.bodyGroup);
    const size = new THREE.Vector3();
    fullBox.getSize(size);
    const horizontalSpanM = Math.max(size.x, size.z);
    expect(horizontalSpanM).toBeGreaterThanOrEqual(2.5);
    expect(horizontalSpanM).toBeLessThanOrEqual(5.5);

    rig.dispose();
  });

  it('supports all deterministic motion states and subtle idle breathing/tail sway while resting', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);

    // Subtle idle breathing & tail sway during rest in the dark end bay
    rig.setMotionState('resting');
    const restFrames: ScorpionTickTelemetry[] = [];
    for (let i = 0; i < 90; i++) {
      restFrames.push(rig.step());
    }
    const minY = Math.min(...restFrames.map((f) => f.bodyWorld[1]));
    const maxY = Math.max(...restFrames.map((f) => f.bodyWorld[1]));
    const minStingerX = Math.min(...restFrames.map((f) => f.stingerWorld[0]));
    const maxStingerX = Math.max(...restFrames.map((f) => f.stingerWorld[0]));
    expect(maxY - minY).toBeGreaterThan(0.002);
    expect(maxStingerX - minStingerX).toBeGreaterThan(0.01);

    // Every named motion state transitions cleanly and steps without error
    for (const state of SCORPION_MOTION_STATES) {
      rig.setMotionState(state);
      expect(rig.getMotionState()).toBe(state);
      const t = rig.step();
      expect(t.motionState).toBe(state);
      expect(t.floorPenetrationM).toBeLessThanOrEqual(0.005);
    }

    rig.dispose();
  });

  it('supports every action, walks to striking reach without entering walker space, and passes all creature checks at every tick', () => {
    const res = runFullActionSequence(showcaseConfig.seed);
    const { frames, strike0Tip, strike1Tip, maxClawSpreadM, maxStingerHeightM, postEmergePos, postBackAwayZ } = res;

    // Covered all required actions
    const seenActions = new Set<ScorpionAction>(frames.map((f) => f.action));
    for (const expected of [
      'rest',
      'emerge',
      'walk',
      'hiss',
      'tail_lift',
      'strike',
      'back_away',
      'flinch',
      'fall',
    ] as const) {
      expect(seenActions.has(expected)).toBe(true);
    }

    // Emerged from dark end bay to fight position within striking reach of walker [0, -3.5, -96.0]
    expect(Math.hypot(postEmergePos[0] - SCORPION_FIGHT_FLOOR_POS[0], postEmergePos[2] - SCORPION_FIGHT_FLOOR_POS[2])).toBeLessThan(0.15);

    // Backed away from fire along -z
    expect(postBackAwayZ).toBeLessThan(postEmergePos[2] - 1.2);

    // Claws spread wide in hiss/display and tail lifts high
    expect(maxClawSpreadM).toBeGreaterThan(5.0);
    expect(maxStingerHeightM).toBeGreaterThan(2.4);

    // Second strike is not a copy of the first
    const strikeDiff = Math.hypot(
      strike0Tip[0] - strike1Tip[0],
      strike0Tip[1] - strike1Tip[1],
      strike0Tip[2] - strike1Tip[2],
    );
    expect(strikeDiff).toBeGreaterThan(0.15);

    let maxStanceSlideM = 0;
    let maxIkErrorM = 0;
    let maxJointPastLimitDeg = 0;
    let maxFloorPenetrationM = 0;
    let minDistToWalkerM = Infinity;

    for (let t = 0; t < frames.length; t++) {
      const f = frames[t];
      if (f.distanceToWalkerM < minDistToWalkerM) minDistToWalkerM = f.distanceToWalkerM;
      if (f.floorPenetrationM > maxFloorPenetrationM) maxFloorPenetrationM = f.floorPenetrationM;

      for (let i = 0; i < f.legs.length; i++) {
        const leg = f.legs[i];
        if (leg.ikErrorM > maxIkErrorM) maxIkErrorM = leg.ikErrorM;
        if (leg.jointPastLimitDeg > maxJointPastLimitDeg) maxJointPastLimitDeg = leg.jointPastLimitDeg;

        // If foot was in stance on both tick t-1 and tick t, measure XZ drift
        if (t > 0 && leg.stance && frames[t - 1].legs[i].stance) {
          const prev = frames[t - 1].legs[i].actualFootWorld;
          const curr = leg.actualFootWorld;
          const slideXZ = Math.hypot(curr[0] - prev[0], curr[2] - prev[2]);
          if (slideXZ > maxStanceSlideM) maxStanceSlideM = slideXZ;
        }

        // Planted stance foot must sit on gallery floor y = -3.5
        if (leg.stance) {
          expect(Math.abs(leg.actualFootWorld[1] - GALLERY_FLOOR_Y)).toBeLessThanOrEqual(0.001);
        }
      }
    }

    expect(maxStanceSlideM).toBeLessThanOrEqual(0.005);
    expect(maxStanceSlideM).toBeLessThanOrEqual(showcaseConfig.method.creatureChecks.footSlideMaxMm / 1000);
    expect(maxIkErrorM).toBeLessThanOrEqual(0.01);
    expect(maxIkErrorM).toBeLessThanOrEqual(showcaseConfig.method.creatureChecks.legReachMissMaxMm / 1000);
    expect(maxJointPastLimitDeg).toBe(0);
    expect(maxFloorPenetrationM).toBeLessThanOrEqual(
      showcaseConfig.method.creatureChecks.throughFloorOrBodyMaxMm / 1000,
    );
    expect(minDistToWalkerM).toBeGreaterThan(WALKER_BODY_RADIUS_M + 1.5);
    expect(WALKER_FIGHT_POS[1]).toBe(GALLERY_FLOOR_Y);
  });

  it('is bit-identical when stepping two fresh rigs to the same tick with the same seed', () => {
    const a = runFullActionSequence(showcaseConfig.seed);
    const b = runFullActionSequence(showcaseConfig.seed);

    expect(a.frames.length).toBe(b.frames.length);
    for (let t = 0; t < a.frames.length; t++) {
      const fa = a.frames[t];
      const fb = b.frames[t];
      expect(Object.is(fa.bodyYawRad, fb.bodyYawRad)).toBe(true);
      expect(Object.is(fa.clawSpreadM, fb.clawSpreadM)).toBe(true);
      for (let k = 0; k < 3; k++) {
        expect(Object.is(fa.bodyWorld[k], fb.bodyWorld[k])).toBe(true);
        expect(Object.is(fa.stingerWorld[k], fb.stingerWorld[k])).toBe(true);
      }
      for (let i = 0; i < fa.legs.length; i++) {
        const la = fa.legs[i];
        const lb = fb.legs[i];
        expect(Object.is(la.coxaYawRad, lb.coxaYawRad)).toBe(true);
        expect(Object.is(la.femurPitchRad, lb.femurPitchRad)).toBe(true);
        expect(Object.is(la.kneePitchRad, lb.kneePitchRad)).toBe(true);
        for (let k = 0; k < 3; k++) {
          expect(Object.is(la.actualFootWorld[k], lb.actualFootWorld[k])).toBe(true);
        }
      }
    }
  });

  it('sinks defeated carcass below floor and fallen king only when escape_fallen_king is visible', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);
    const scene = new THREE.Scene();
    const escapeGroup = new THREE.Group();
    const fallenKing = new THREE.Object3D();
    fallenKing.name = 'escape_fallen_king';
    escapeGroup.add(fallenKing);
    scene.add(rig.root);
    scene.add(escapeGroup);

    // Defeated state at SCORPION_FIGHT_POS
    rig.bodyGroup.position.set(0, -2.9, -98.8);
    rig.bodyGroup.rotation.z = Math.PI;

    // Daytime after defeat (escape hidden): must NOT sink
    escapeGroup.visible = false;
    scene.updateMatrixWorld(true);
    const dayBox = new THREE.Box3().setFromObject(rig.bodyGroup);
    expect(dayBox.max.y).toBeGreaterThan(-2.8);

    // Escape active (escape_fallen_king visible): must sink cleanly below floor (-3.50) and fallen king (-3.62)
    escapeGroup.visible = true;
    scene.updateMatrixWorld(true);
    const escBox = new THREE.Box3().setFromObject(rig.bodyGroup);
    expect(escBox.max.y).toBeLessThan(-3.75);
    // Stored logical position stays unchanged
    expect(rig.bodyGroup.position.y).toBeCloseTo(-2.9, 6);

    // Non-defeated state during escape: must NOT sink
    rig.bodyGroup.rotation.z = 0;
    scene.updateMatrixWorld(true);
    const aliveBox = new THREE.Box3().setFromObject(rig.bodyGroup);
    expect(aliveBox.max.y).toBeGreaterThan(-2.8);

    // Desktop live defeated state (action === 'fall', upright roll ~0.105 rad) during escape: MUST sink
    rig.setAction({ action: 'fall', targetXZ: [0, -96] });
    for (let i = 0; i < 90; i++) rig.step();
    escapeGroup.visible = false;
    scene.updateMatrixWorld(true);
    const fallDayBox = new THREE.Box3().setFromObject(rig.bodyGroup);
    expect(fallDayBox.max.y).toBeGreaterThan(-3.5);

    escapeGroup.visible = true;
    scene.updateMatrixWorld(true);
    const fallEscBox = new THREE.Box3().setFromObject(rig.bodyGroup);
    expect(fallEscBox.max.y).toBeLessThan(-3.75);

    rig.dispose();
  });

  it('hides unlit contact shadow while tucked at rest or flipped upside-down, and shows it once emerged', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);
    const shadow = rig.root.getObjectByName('scorpion_contact_shadow') as THREE.Mesh;
    expect(shadow).toBeTruthy();
    const shadowMat = shadow.material as THREE.MeshBasicMaterial;

    // Resting in dark end bay (restTuck = 1): must be hidden and zero opacity
    expect(shadow.visible).toBe(false);
    expect(shadowMat.opacity).toBe(0);

    // Emerged fight state (restTuck = 0): must be visible at full grounded opacity
    rig.setAction({ action: 'hiss', targetXZ: [0, -96] });
    rig.step();
    expect(shadow.visible).toBe(true);
    expect(shadowMat.opacity).toBeGreaterThanOrEqual(0.72);

    // Flipped upside-down carcass: contact shadow must hide on matrix update
    rig.bodyGroup.rotation.z = Math.PI;
    rig.bodyGroup.updateMatrix();
    expect(shadow.visible).toBe(false);

    rig.dispose();
  });
});

/**
 * Pin tests for Job 494tm: the 7 escape set-backs across desktop keys,
 * controllers, and tracked hands with 0 place / 0 mech after a real mask lift.
 *
 * Verifies:
 *   1. tools/test-escape-setbacks-three-modes.mjs exists, parses cleanly,
 *      covers all 7 set-back rows x 3 modes, and does not write to world/ or
 *      sound/cues.json.
 *   2. All 7 escape set-backs fire from real input after a real mask lift,
 *      restore the exact set-back coordinates, keep the gold mask in main_hand,
 *      reset room sand (and bridge segments/blades on bridge set-backs), and
 *      allow finishing the escape to escape_canyon_mouth.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { WalkSimulation } from './simulation';
import { buildLayoutColliders } from '../scenes/colliders';
import { liveNumbers, interactLive, stepLiveTicks } from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from './session-input';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);
const NUMS = liveNumbers(showcaseConfig);
const SESSION_NUMS = sessionNumbers(showcaseConfig);
const SCRIPT_PATH = resolve(process.cwd(), 'tools/test-escape-setbacks-three-modes.mjs');

const EXPECTED_SETBACKS = [
  { id: 'sb_escape_burial', room: 'burial' as const, stallWp: 'burial_exit_start', resumeWp: 'burial_exit_start', state: 'escape_burial_start', pos: [-1.312, -3.0, -111.125] as const, maxStallS: 30 },
  { id: 'sb_escape_gallery', room: 'gallery' as const, stallWp: 'gallery_east_gap', resumeWp: 'gallery_dodge_west', state: 'escape_gallery_start', pos: [0.0, -3.5, -104.5] as const, maxStallS: 30 },
  { id: 'sb_escape_keyroom', room: 'keyroom' as const, stallWp: 'keyroom_interior', resumeWp: 'keyroom_interior', state: 'escape_keyroom_start', pos: [0.0, -3.5, -70.0] as const, maxStallS: 30 },
  { id: 'sb_escape_bridge_sand', room: 'bridge' as const, stallWp: 'bridge_south_entry', resumeWp: 'bridge_south_entry', state: 'escape_bridge_start', pos: [0.0, -3.5, -65.0] as const, maxStallS: 30 },
  { id: 'sb_escape_bridge_fall', room: 'bridge' as const, stallWp: 'bridge_span_mid', resumeWp: 'bridge_span_mid', state: 'escape_bridge_start', pos: [0.0, -3.5, -65.0] as const, maxStallS: 15 },
  { id: 'sb_escape_pillars', room: 'pillars' as const, stallWp: 'pillars_mid', resumeWp: 'pillars_mid', state: 'escape_pillars_start', pos: [0.0, -3.5, -53.0] as const, maxStallS: 30 },
  { id: 'sb_escape_ramp', room: 'ramp' as const, stallWp: 'ramp_mid', resumeWp: 'ramp_mid', state: 'escape_ramp_start', pos: [0.0, -3.5, -28.0] as const, maxStallS: 30 },
];

const WAYPOINTS = [
  { name: 'burial_exit_start',      x: -1.0,  z: -109.0, tol: 0.7 },
  { name: 'burial_door_approach',   x:  0.0,  z: -107.0, tol: 0.7 },
  { name: 'burial_threshold_clear', x:  0.0,  z: -103.5, tol: 0.8 },
  { name: 'gallery_dodge_west',     x: -1.8,  z: -101.5, tol: 0.8 },
  { name: 'gallery_past_rubble',    x: -1.8,  z:  -99.5, tol: 0.8 },
  { name: 'gallery_east_gap',       x:  1.0,  z:  -96.5, tol: 0.8 },
  { name: 'gallery_south_exit',     x: -1.2,  z:  -88.0, tol: 0.9 },
  { name: 'keyroom_exit',           x:  0.0,  z:  -72.0, tol: 0.9 },
  { name: 'keyroom_interior',       x:  0.0,  z:  -68.0, tol: 0.8 },
  { name: 'bridge_south_entry',     x:  0.0,  z:  -64.0, tol: 0.35 },
  { name: 'bridge_span_mid',        x:  0.0,  z:  -59.5, tol: 0.7 },
  { name: 'bridge_north_exit',      x:  0.0,  z:  -52.0, tol: 0.9 },
  { name: 'pillars_mid',            x:  0.0,  z:  -40.0, tol: 1.0 },
  { name: 'hall_north_exit',        x:  0.0,  z:  -27.5, tol: 1.0 },
  { name: 'ramp_mid',               x:  0.0,  z:  -14.0, tol: 1.0 },
  { name: 'entry_ramp_exit',        x:  0.0,  z:    2.5, tol: 1.0 },
  { name: 'outer_court',            x:  0.0,  z:    9.0, tol: 1.0 },
  { name: 'outer_passage',          x:  0.0,  z:   22.0, tol: 1.0 },
  { name: 'canyon_mouth_finish',    x:  4.589, z:  29.5, tol: 0.6 },
];

const PRE_LIFT_MECH = {
  doorSealBrushed: true,
  doorSunDiscFitted: true,
  doorSunDiscTurned: true,
  tombDoorOpenProgress: 1,
  pillarsFarDoorOpenProgress: 1,
  bridgeSwingProgress: 1,
  keyRoomGearsJammed: true,
  keyRoomDoorsDropped: false,
  keyRoomDoorsLockedOpen: true,
  keyRoomDoorDropProgress: 0,
  burialOilLit: true,
  burialOilFireProgress: 1,
  sarcophagusUnlocked: true,
  sarcophagusLidOpenProgress: 1,
};

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r < -Math.PI) r += 2 * Math.PI;
  return r;
}

function yawQuat(yaw: number, pitch = 0): [number, number, number, number] {
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2);
  const cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2);
  return [cy * sp, sy * cp, -sy * sp, cy * cp];
}

function syncColliders(colliders: ReturnType<typeof buildLayoutColliders>, m: WalkSimulation['state']['mechanisms']): void {
  for (const c of colliders) {
    if (c.escapeOnly) {
      c.active = /^Heap of boulders where the door was/i.test(c.name)
        ? m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85
        : m.escapeActive;
    } else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = m.tombDoorOpenProgress < 0.85;
    } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
      c.active = m.pillarsFarDoorOpenProgress < 0.85;
    } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
      c.active = m.keyRoomDoorDropProgress > 0.15;
    } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
      c.active = !m.maskLifted;
    }
  }
}

function wpIndex(name: string): number {
  return WAYPOINTS.findIndex((w) => w.name === name);
}

describe('Job 494tm: 7 escape set-backs across desktop, controller, and tracked-hand paths', () => {
  it('runner script exists, passes node --check, covers all 7 set-backs x 3 modes, and touches neither world/ nor sound/cues.json', () => {
    expect(existsSync(SCRIPT_PATH)).toBe(true);
    expect(() => execFileSync(process.execPath, ['--check', SCRIPT_PATH], { stdio: 'pipe' })).not.toThrow();
    const src = readFileSync(SCRIPT_PATH, 'utf8');
    for (const row of EXPECTED_SETBACKS) {
      expect(src).toContain(`'${row.id}'`);
    }
    expect(src).toContain("MODE === 'all' || MODE === 'desktop'");
    expect(src).toContain("MODE === 'all' || MODE === 'controller'");
    expect(src).toContain("MODE === 'all' || MODE === 'hand'");
    expect(src).toContain('placeCallsAfterLift: 0');
    expect(src).toContain('mechCallsAfterLift: 0');
    expect(src).not.toMatch(/writeFileSync\([^)]*(?:world\/|sound\/cues\.json)/);
  });

  it('desktop keys: all 7 escape set-backs fire, put walker back with mask in hand, reset sand/bridge, and finish to escape_canyon_mouth', () => {
    const maxTurnPerStep = ((NUMS.smoothDegreesPerSecond * Math.PI) / 180) * (4 / 60);
    for (const row of EXPECTED_SETBACKS) {
      const sim = new WalkSimulation(1922, 60);
      const colliders = buildLayoutColliders();
      const st = sim.state;
      Object.assign(st.mechanisms, PRE_LIFT_MECH);
      st.walker.x = -1.2;
      st.walker.y = -3.0;
      st.walker.z = -109.6;
      st.walker.yaw = Math.PI / 2;

      expect(interactLive(sim, NUMS).action).toBe('lift_mask');
      expect(st.mechanisms.escapeActive).toBe(true);

      const walk = (fromIdx: number, toIdx: number) => {
        for (let i = fromIdx; i <= toIdx; i++) {
          const wp = WAYPOINTS[i];
          let ok = false;
          for (let step = 0; step < 500; step++) {
            if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) { ok = true; break; }
            const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
            const err = wrapAngle(targetYaw - st.walker.yaw);
            const turn = Math.max(-1, Math.min(1, -err / maxTurnPerStep));
            syncColliders(colliders, st.mechanisms);
            stepLiveTicks(sim, colliders, NUMS, { forward: Math.abs(err) < 0.65 ? 1 : 0, right: 0, turn, run: true }, 4);
          }
          expect(ok, `${row.id} failed walking to ${wp.name}`).toBe(true);
        }
      };

      walk(0, wpIndex(row.stallWp));
      const sbBefore = st.danger.setBackCount;
      for (let s = 0; s < Math.ceil((row.maxStallS * 60) / 4) && st.danger.setBackCount === sbBefore; s++) {
        syncColliders(colliders, st.mechanisms);
        stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 4);
      }

      expect(st.danger.setBackCount).toBe(sbBefore + 1);
      expect(st.danger.lastSetBack?.id).toBe(row.id);
      expect(st.stateId).toBe(row.state);
      expect(Math.hypot(st.walker.x - row.pos[0], st.walker.y - row.pos[1], st.walker.z - row.pos[2])).toBeLessThan(0.01);
      expect(st.tools.inventory.mask.location).toBe('main_hand');
      expect(st.mechanisms.escapeSandLevelM[row.room]).toBeLessThanOrEqual(st.mechanisms.escapeRoomEntrySandM[row.room] + 0.01);
      if (row.room === 'bridge') {
        expect(st.mechanisms.escapeBridgeSegmentsBroken).toBe(0);
        expect(st.mechanisms.bladeFallen.every((b) => !b)).toBe(true);
      }

      walk(wpIndex(row.resumeWp), WAYPOINTS.length - 1);
      expect(st.stateId).toBe('escape_canyon_mouth');
      expect(st.areaId).toBe('1');
      expect(st.tools.inventory.mask.location).toBe('main_hand');
    }
  });

  for (const mode of ['controller', 'hand'] as const) {
    it(`${mode} session-input path: all 7 escape set-backs fire in one unbroken mask-lift run and finish to escape_canyon_mouth`, () => {
      const sim = new WalkSimulation(1922, 60);
      const colliders = buildLayoutColliders();
      const st = sim.state;
      Object.assign(st.mechanisms, PRE_LIFT_MECH);
      st.walker.x = -0.85;
      st.walker.y = -3.0;
      st.walker.z = -110.5;
      st.walker.yaw = -Math.PI / 2;

      const rig = newSessionRigState();
      const isHand = mode === 'hand';
      // Walker stands at (-0.85, -3.0, -110.5) facing -PI/2 (+x toward mask at x=0, z=-110.5);
      // in session floor space (where -z is forward along walker.yaw = -PI/2), local -z is world +x.
      const maskLocal: [number, number, number] = [0.0, 0.85, -0.75];

      // Real lift (squeeze for controller, index pinch for tracked hand)
      const liftOpen: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: yawQuat(0, 0) },
        left: { kind: mode, position: [-0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
        right: { kind: mode, position: maskLocal, quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      };
      stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, liftOpen, 4);
      stepSessionFrame(
        sim,
        colliders,
        NUMS,
        SESSION_NUMS,
        rig,
        {
          ...liftOpen,
          right: {
            ...liftOpen.right!,
            squeeze: isHand ? 0 : 1,
            pinch: isHand ? 1 : 0,
          },
        },
        4,
      );
      expect(st.mechanisms.escapeActive).toBe(true);
      expect(st.tools.inventory.mask.location).toBe('main_hand');

      let phase = 0;
      const walk = (fromIdx: number, toIdx: number) => {
        for (let i = fromIdx; i <= toIdx; i++) {
          const wp = WAYPOINTS[i];
          let ok = false;
          for (let step = 0; step < 500; step++) {
            if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) { ok = true; break; }
            const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
            const headYaw = wrapAngle(targetYaw - rig.rigYaw);
            syncColliders(colliders, st.mechanisms);
            if (isHand) {
              phase += 1;
              const s = phase % 2 === 0 ? 1 : -1;
              const fx = -Math.sin(headYaw), fz = -Math.cos(headYaw);
              const lx = Math.cos(headYaw), lz = -Math.sin(headYaw);
              const lFwd = 0.25 + s * 0.09, rFwd = 0.25 - s * 0.09;
              stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
                head: { position: [0, 1.6, 0], quaternion: yawQuat(headYaw, 0) },
                left: { kind: 'hand', position: [fx * lFwd - lx * 0.22, 1.25, fz * lFwd - lz * 0.22], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
                right: { kind: 'hand', position: [fx * rFwd + lx * 0.22, 1.25, fz * rFwd + lz * 0.22], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 1, stick: [0, 0], stickPressed: false },
              }, 4);
            } else {
              stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
                head: { position: [0, 1.6, 0], quaternion: yawQuat(headYaw, 0) },
                left: { kind: 'controller', position: [-0.25, 1.25, -0.35], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, -1], stickPressed: true },
                right: { kind: 'controller', position: [0.25, 1.25, -0.35], quaternion: [0, 0, 0, 1], squeeze: 1, pinch: 0, stick: [0, 0], stickPressed: false },
              }, 4);
            }
          }
          expect(ok, `${mode} failed walking to ${wp.name}`).toBe(true);
        }
      };

      let curIdx = 0;
      for (const row of EXPECTED_SETBACKS) {
        walk(curIdx, wpIndex(row.stallWp));
        const sbBefore = st.danger.setBackCount;
        const idleSample: SessionSample = {
          head: { position: [0, 1.6, 0], quaternion: yawQuat(0, 0) },
          left: { kind: mode, position: [-0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
          right: { kind: mode, position: [0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: isHand ? 0 : 1, pinch: isHand ? 1 : 0, stick: [0, 0], stickPressed: false },
        };
        for (let s = 0; s < Math.ceil((row.maxStallS * 60) / 4) && st.danger.setBackCount === sbBefore; s++) {
          syncColliders(colliders, st.mechanisms);
          stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, idleSample, 4);
        }
        expect(st.danger.setBackCount).toBe(sbBefore + 1);
        expect(st.danger.lastSetBack?.id).toBe(row.id);
        expect(st.stateId).toBe(row.state);
        expect(Math.hypot(st.walker.x - row.pos[0], st.walker.y - row.pos[1], st.walker.z - row.pos[2])).toBeLessThan(0.01);
        expect(st.tools.inventory.mask.location).toBe('main_hand');
        expect(st.mechanisms.escapeSandLevelM[row.room]).toBeLessThanOrEqual(st.mechanisms.escapeRoomEntrySandM[row.room] + 0.01);
        if (row.room === 'bridge') {
          expect(st.mechanisms.escapeBridgeSegmentsBroken).toBe(0);
          expect(st.mechanisms.bladeFallen.every((b) => !b)).toBe(true);
        }
        curIdx = wpIndex(row.resumeWp);
      }

      walk(curIdx, WAYPOINTS.length - 1);
      expect(st.stateId).toBe('escape_canyon_mouth');
      expect(st.areaId).toBe('1');
      expect(st.tools.inventory.mask.location).toBe('main_hand');
    });
  }
});

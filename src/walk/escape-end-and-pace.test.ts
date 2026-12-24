/**
 * Pin tests for Job 494ud: Escape end-of-game, human pace, prompts, stand-ins,
 * and mask-in-hand verification across desktop keys, controllers, and tracked hands.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { WalkSimulation } from './simulation';
import { buildLayoutColliders } from '../scenes/colliders';
import {
  liveNumbers,
  interactLive,
  stepLiveTicks,
  liveInteractionPrompts,
  sessionPickupPrompts,
  formatSessionInteractionPrompt,
  formatSessionPickupMessage,
  dropHeldLive,
} from './live-step';
import {
  atWalkEnd,
  liveRestartPrompts,
  sessionAsksRestart,
  RESTART_WORDS_DESKTOP,
  RESTART_WORDS_SESSION,
} from './live-restart';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from './session-input';
import { SoundEventRouter } from '../audio/soundEvents';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);
const NUMS = liveNumbers(showcaseConfig);
const SESSION_NUMS = sessionNumbers(showcaseConfig);
const SCRIPT_PATH = resolve(process.cwd(), 'tools/test-escape-end-and-pace-three-modes.mjs');
const PARTS_PATH = resolve(process.cwd(), 'parts/PARTS.json');
const DESKTOP_KEY_PATTERN = /\b(E|Q|R|G|F|W|A|S|D|Shift|Space|Click|ESC)\s*:|\bPress\s+[A-Z]\b/i;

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
  scorpionDefeated: true,
  sarcophagusUnlocked: true,
  sarcophagusLidOpenProgress: 1,
};

const WAYPOINTS = [
  { name: 'burial_exit_start',      x: -1.0,  z: -109.0, tol: 0.7 },
  { name: 'burial_doorway',         x:  0.0,  z: -105.0, tol: 0.6 },
  { name: 'burial_threshold_clear', x:  0.0,  z: -103.5, tol: 0.8 },
  { name: 'gallery_dodge_west',     x: -1.8,  z: -101.5, tol: 0.8 },
  { name: 'gallery_past_rubble',    x: -1.8,  z:  -99.5, tol: 0.8 },
  { name: 'gallery_east_gap',       x:  1.0,  z:  -96.5, tol: 0.8 },
  { name: 'gallery_south_exit',     x: -1.2,  z:  -88.0, tol: 0.9 },
  { name: 'keyroom_center',         x:  0.0,  z:  -74.0, tol: 0.8 },
  { name: 'keyroom_exit',           x:  0.0,  z:  -72.0, tol: 0.9 },
  { name: 'bridge_south_entry',     x:  0.0,  z:  -64.0, tol: 0.35 },
  { name: 'bridge_midspan',         x:  0.0,  z:  -60.0, tol: 0.5 },
  { name: 'bridge_north_exit',      x:  0.0,  z:  -52.0, tol: 0.9 },
  { name: 'pillars_center',         x:  0.0,  z:  -38.0, tol: 0.8 },
  { name: 'hall_north_exit',        x:  0.0,  z:  -27.5, tol: 1.0 },
  { name: 'ramp_mid',               x:  0.0,  z:  -12.0, tol: 0.8 },
  { name: 'ramp_top',               x:  0.0,  z:   -1.5, tol: 0.7 },
  { name: 'entry_ramp_exit',        x:  0.0,  z:    2.5, tol: 1.0 },
  { name: 'outer_court',            x:  0.0,  z:    9.0, tol: 1.0 },
  { name: 'outer_passage',          x:  0.0,  z:   22.0, tol: 1.0 },
  { name: 'canyon_mouth_finish',    x:  4.589, z:  29.5, tol: 0.6 },
];

const HUMAN_STOPS = new Set(['burial_doorway', 'bridge_midspan', 'ramp_top']);

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r < -Math.PI) r += 2 * Math.PI;
  return r;
}

function yawQuat(yaw: number): [number, number, number, number] {
  return [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
}

function syncColliders(colliders: ReturnType<typeof buildLayoutColliders>, m: WalkSimulation['state']['mechanisms']): void {
  for (const c of colliders) {
    if (c.escapeOnly) {
      if (/^Heap of boulders where the door was/i.test(c.name)) {
        c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
      } else {
        c.active = m.escapeActive;
      }
    } else if (
      c.areaId === '2' &&
      (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))
    ) {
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

describe('Job 494ud: escape end-of-game, human pace, prompts, and stand-ins', () => {
  it('runner script exists, parses cleanly, covers all 5 rows and 3 modes, and does not touch world/ or sound/cues.json', () => {
    expect(existsSync(SCRIPT_PATH)).toBe(true);
    execFileSync(process.execPath, ['--check', SCRIPT_PATH], { stdio: 'pipe' });
    const src = readFileSync(SCRIPT_PATH, 'utf8');
    expect(src).toContain('row1_endOfGame');
    expect(src).toContain('row2_humanPace');
    expect(src).toContain('row3_prompts');
    expect(src).toContain('row4_standInsByArea');
    expect(src).toContain('row5_setbacksMask');
    expect(src).not.toMatch(/writeFileSync\([^)]*(world\/|sound\/cues\.json)/);
  });

  it('Row 4: parts/PARTS.json marks 0 parts as stand-in or fallback', () => {
    const raw = JSON.parse(readFileSync(PARTS_PATH, 'utf8')) as {
      units: Record<string, { parts: Array<{ id: string; state: string }> }>;
    };
    const allParts = Object.values(raw.units).flatMap((u) => u.parts);
    expect(allParts.length).toBeGreaterThan(0);
    const nonBuilt = allParts.filter((p) => p.state !== 'built');
    expect(nonBuilt).toEqual([]);
  });

  it('Rows 1-3 (desktop): walking-only human pace with three 2s stops finishes, emits sound cues + R restart prompt, and has no post-mouth stuck state', () => {
    const sim = new WalkSimulation(1922, 60);
    const colliders = buildLayoutColliders();
    const st = sim.state;
    Object.assign(st.mechanisms, PRE_LIFT_MECH);
    st.walker.x = -1.2;
    st.walker.y = -3.0;
    st.walker.z = -109.6;
    st.walker.yaw = Math.PI / 2;

    const router = new SoundEventRouter({ onlyPackCues: false });
    let prevSnap = sim.snapshot();
    interactLive(sim, NUMS);
    expect(st.mechanisms.escapeActive).toBe(true);
    expect(st.tools.inventory.mask.location).toBe('main_hand');

    const maxTurnPerStep = ((NUMS.smoothDegreesPerSecond * Math.PI) / 180) * (4 / 60);
    const cuesSeen = new Set<string>();
    let lastLoops: string[] = [];

    const stepAndRecord = (input: { forward: number; right: number; turn: number; run: boolean }) => {
      syncColliders(colliders, st.mechanisms);
      stepLiveTicks(sim, colliders, NUMS, input, 4);
      const snap = sim.snapshot();
      const diff = router.step(prevSnap, snap);
      for (const p of diff.plays) cuesSeen.add(p.cue);
      lastLoops = diff.loops.map((l) => l.cue);
      prevSnap = snap;
    };

    for (const wp of WAYPOINTS) {
      let ok = false;
      for (let step = 0; step < 800; step++) {
        if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) { ok = true; break; }
        const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
        const err = wrapAngle(targetYaw - st.walker.yaw);
        const turn = Math.max(-1, Math.min(1, -err / maxTurnPerStep));
        const forward = Math.abs(err) < 0.65 ? 1 : 0;
        stepAndRecord({ forward, right: 0, turn, run: false });
      }
      expect(ok, `desktop walk-only failed to reach ${wp.name}`).toBe(true);
      if (HUMAN_STOPS.has(wp.name)) {
        for (let k = 0; k < 30; k++) stepAndRecord({ forward: 0, right: 0, turn: 0, run: false });
      }
    }

    expect(st.danger.setBackCount).toBe(0);
    expect(st.stateId).toBe('escape_canyon_mouth');
    expect(st.areaId).toBe('1');
    expect(st.mechanisms.escapeTombFrontCollapseProgress).toBe(1);
    expect(cuesSeen.has('E06')).toBe(true);
    expect(cuesSeen.has('E13')).toBe(true);
    expect(cuesSeen.has('E14')).toBe(true);
    expect(lastLoops).toContain('A22');
    expect(lastLoops).toContain('A05');
    expect(lastLoops).not.toContain('A18');
    expect(liveRestartPrompts(st, NUMS.eyeHeightM, false).map((m) => m.text)).toEqual([RESTART_WORDS_DESKTOP]);

    // Post-mouth edge cases: walking further and dropping mask still allow restart
    for (let k = 0; k < 15; k++) stepAndRecord({ forward: 1, right: 0, turn: 0, run: false });
    expect(atWalkEnd(st)).toBe(true);
    dropHeldLive(sim, colliders, NUMS);
    expect(atWalkEnd(st)).toBe(true);
  });

  for (const mode of ['controller', 'hand'] as const) {
    it(`Rows 1-3 (${mode} session-input): walk-only human pace with three 2s stops finishes, shows 0 desktop key names in prompts, and restarts cleanly`, () => {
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
      const liftOpen: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: yawQuat(0) },
        left: { kind: mode, position: [-0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
        right: { kind: mode, position: [0.0, 0.85, -0.75], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      };
      stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, liftOpen, 4);
      stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
        ...liftOpen,
        right: { ...liftOpen.right!, squeeze: isHand ? 0 : 1, pinch: isHand ? 1 : 0 },
      }, 4);
      expect(st.mechanisms.escapeActive).toBe(true);
      expect(st.tools.inventory.mask.location).toBe('main_hand');

      const promptsSeen = new Set<string>();
      const collectSessionPrompts = () => {
        const msgs = [
          ...st.tools.activeMessages.map((m) => formatSessionPickupMessage(m, true, mode)),
          ...st.tools.doorSealMessages.map((m) => formatSessionPickupMessage(m, true, mode)),
          ...liveInteractionPrompts(st, NUMS.eyeHeightM, true).map((m) => formatSessionInteractionPrompt(m, true, mode)),
          ...sessionPickupPrompts(st, NUMS.eyeHeightM, true).map((m) => formatSessionPickupMessage(m, true, mode)),
          ...liveRestartPrompts(st, NUMS.eyeHeightM, true),
        ];
        for (const m of msgs) promptsSeen.add(m.text);
      };

      let phase = 0;
      let runningEverTrue = false;
      for (const wp of WAYPOINTS) {
        let ok = false;
        for (let step = 0; step < 800; step++) {
          if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) { ok = true; break; }
          const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
          const headYaw = wrapAngle(targetYaw - rig.rigYaw);
          syncColliders(colliders, st.mechanisms);
          if (isHand) {
            phase += 1;
            const s = phase % 2 === 0 ? 1 : -1;
            const amp = 0.04; // walk-only swing (< 1.5 m/s)
            const fx = -Math.sin(headYaw), fz = -Math.cos(headYaw);
            const lx = Math.cos(headYaw), lz = -Math.sin(headYaw);
            const lFwd = 0.25 + s * amp, rFwd = 0.25 - s * amp;
            stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
              head: { position: [0, 1.6, 0], quaternion: yawQuat(headYaw) },
              left: { kind: 'hand', position: [fx * lFwd - lx * 0.22, 1.25, fz * lFwd - lz * 0.22], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
              right: { kind: 'hand', position: [fx * rFwd + lx * 0.22, 1.25, fz * rFwd + lz * 0.22], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 1, stick: [0, 0], stickPressed: false },
            }, 4);
          } else {
            stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
              head: { position: [0, 1.6, 0], quaternion: yawQuat(headYaw) },
              left: { kind: 'controller', position: [-0.25, 1.25, -0.35], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, -1], stickPressed: false },
              right: { kind: 'controller', position: [0.25, 1.25, -0.35], quaternion: [0, 0, 0, 1], squeeze: 1, pinch: 0, stick: [0, 0], stickPressed: false },
            }, 4);
          }
          if (st.walker.running) runningEverTrue = true;
          collectSessionPrompts();
        }
        expect(ok, `${mode} walk-only failed to reach ${wp.name}`).toBe(true);
        if (HUMAN_STOPS.has(wp.name)) {
          const idleSample: SessionSample = {
            head: { position: [0, 1.6, 0], quaternion: yawQuat(0) },
            left: { kind: mode, position: [-0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
            right: { kind: mode, position: [0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: isHand ? 0 : 1, pinch: isHand ? 1 : 0, stick: [0, 0], stickPressed: false },
          };
          for (let k = 0; k < 30; k++) {
            syncColliders(colliders, st.mechanisms);
            stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, idleSample, 4);
            collectSessionPrompts();
          }
        }
      }

      expect(runningEverTrue).toBe(false);
      expect(st.danger.setBackCount).toBe(0);
      expect(st.stateId).toBe('escape_canyon_mouth');
      expect(liveRestartPrompts(st, NUMS.eyeHeightM, true).map((m) => m.text)).toEqual([RESTART_WORDS_SESSION]);

      // Flag any desktop key names in headset prompts
      const desktopKeyPrompts = [...promptsSeen].filter((t) => DESKTOP_KEY_PATTERN.test(t));
      expect(desktopKeyPrompts).toEqual([]);

      // Restart at the end state (Rulings 538tq, 538tr): only by an unbroken hold of 120 ticks of a fresh press by the hand
      // that holds nothing (controller trigger, or tracked-hand pinch in the air; the left hand here). The hand that holds
      // the mask (the right) never counts.
      const restartHold: Parameters<typeof sessionAsksRestart>[0] = { ticks: 0, stale: false, by: null };
      const heldAsks = (leftDown: boolean, maskHandTrigger: boolean, ticks: number): number => {
        let asked = 0;
        for (let k = 0; k < ticks; k++) {
          const wasAtEnd = atWalkEnd(st);
          const res = stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
            head: { position: [0, 1.6, 0], quaternion: yawQuat(0) },
            left: { kind: mode, position: [-0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: leftDown ? 1 : 0, stick: [0, 0], stickPressed: false },
            right: { kind: mode, position: [0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: isHand ? 0 : 1, pinch: isHand || maskHandTrigger ? 1 : 0, stick: [0, 0], stickPressed: false },
          }, 1);
          if (sessionAsksRestart(restartHold, wasAtEnd, st, res.actions, rig, 1)) asked++;
        }
        return asked;
      };
      expect(heldAsks(false, true, 150)).toBe(0); // the mask hand's trigger (controllers), held
      expect(heldAsks(false, false, 1)).toBe(0);
      expect(heldAsks(true, false, 119)).toBe(0); // 119 ticks held: nothing
      expect(heldAsks(false, false, 1)).toBe(0); // let go: the count is back at zero
      expect(heldAsks(true, false, 60)).toBe(0);
      expect(heldAsks(false, false, 1)).toBe(0);
      expect(heldAsks(true, false, 119)).toBe(0);
      expect(heldAsks(true, false, 1)).toBe(1); // the 120th tick of the unbroken hold
      expect(st.stateId).toBe('escape_canyon_mouth');
    });
  }
});

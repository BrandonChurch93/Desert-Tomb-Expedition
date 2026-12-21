// Ruling 538mm: the Hall of Pillars oil troughs answer by distance from the trough point alone (3.5 m), and the
// prompt asks the same question as the action. Every step and press here goes through the live paths a
// person's input reaches: stepLiveTicks + interactLive (desktop keys) and stepSessionFrame (headset hands).
// The route's script only brings the walker to the ramp (`ramp_past_trap`); no state is set by hand after that,
// except where a test says it places the walker.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation, buildFullRouteScript } from './simulation';
import {
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
  withinPillarsTroughReach,
  PILLARS_TROUGH_POINT,
  PILLARS_TROUGH_REACH_M,
} from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from './session-input';
import { areaIdAtPosition, buildLayoutColliders, type BoxCollider } from '../scenes/colliders';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const n = liveNumbers(config);
const sessionCfg = sessionNumbers(config);
const PROMPT = 'E: Light oil trough';
/** The judge's cold-start stand point: 0.06 m outside the hall's doorway line (z = -28.0), on the ramp's foot. */
const ENTRANCE_STAND: readonly [number, number] = [0, -27.94];

const distToTrough = (x: number, z: number) => Math.hypot(PILLARS_TROUGH_POINT[0] - x, PILLARS_TROUGH_POINT[1] - z);

class Player {
  sim = new WalkSimulation(config.seed);
  colliders: BoxCollider[] = buildLayoutColliders();
  constructor() {
    // Scripted arrival on the ramp, past the dart trap, torch lit in the hand.
    const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
    const b = full.findIndex((c) => c.targetStateId === 'ramp_past_trap');
    this.sim.runScript(full.slice(0, b + 1));
  }
  get s() { return this.sim.state; }
  get w() { return this.sim.state.walker; }
  /** The mouse turns to the point and the forward key is held, one tick at a time, until `stop` says so. */
  keysToward(x: number, z: number, stop: () => boolean, maxTicks = 60 * n.tickHz): boolean {
    for (let t = 0; t < maxTicks; t++) {
      if (stop()) return true;
      const yaw = Math.atan2(-(x - this.w.x), -(z - this.w.z));
      stepLiveTicks(this.sim, this.colliders, n, { forward: 1, right: 0, turn: 0, run: false, yawDelta: yaw - this.w.yaw }, 1);
    }
    return stop();
  }
  /** Down the ramp by keys, along the route's own points, to just short of `z` on the ramp's middle line. */
  downTheRampTo(z: number): void {
    expect(this.keysToward(-1.5, -14.884, () => Math.hypot(-1.5 - this.w.x, -14.884 - this.w.z) < 0.1)).toBe(true);
    expect(this.keysToward(1.5, -19.846, () => Math.hypot(1.5 - this.w.x, -19.846 - this.w.z) < 0.1)).toBe(true);
    expect(this.keysToward(0, z - 2, () => this.w.z <= z)).toBe(true);
  }
  prompts(): string[] { return liveInteractionPrompts(this.s, n.eyeHeightM).map((p) => p.text); }
  pressE(): string { return interactLive(this.sim, n).action; }
}

function hand(over: Partial<SessionHandSample> = {}): SessionHandSample {
  return { kind: 'controller', position: [0, 1.2, -0.3], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false, ...over };
}
const frame = (left: Partial<SessionHandSample> = {}, right: Partial<SessionHandSample> = {}): SessionSample => ({
  head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
  left: hand({ position: [-0.2, 1.2, -0.3], ...left }),
  right: hand({ position: [0.2, 1.2, -0.3], ...right }),
});

describe('Ruling 538mm — Hall of Pillars oil troughs: reach by distance alone, 3.5 m', () => {
  it('the reach is 3.5 m from [-1.9, -29.6] and the doorway line has not moved', () => {
    expect(PILLARS_TROUGH_REACH_M).toBe(3.5);
    expect([...PILLARS_TROUGH_POINT]).toEqual([-1.9, -29.6]);
    expect(areaIdAtPosition(0, -27.99)).toBe('3');
    expect(areaIdAtPosition(0, -28.0)).toBe('4');
    expect(distToTrough(...ENTRANCE_STAND)).toBeCloseTo(2.52, 2);
  });

  it('desktop keys: walking down the ramp, the prompt comes up with the reach, and E lights the troughs from just outside the doorway', () => {
    const p = new Player();
    expect(p.s.tools.inventory.torch.lit).toBe(true);
    expect(p.s.mechanisms.pillarsOilLit).toBe(false);

    // Down the ramp by keys. On every tick the prompt is up exactly when the walker is within reach.
    p.downTheRampTo(-20.5);
    let firstPromptAt: [number, number] | null = null;
    const arrived = p.keysToward(ENTRANCE_STAND[0], ENTRANCE_STAND[1], () => {
      const up = p.prompts().includes(PROMPT);
      expect(up).toBe(withinPillarsTroughReach(p.w.x, p.w.z));
      if (up && !firstPromptAt) firstPromptAt = [p.w.x, p.w.z];
      return Math.hypot(ENTRANCE_STAND[0] - p.w.x, ENTRANCE_STAND[1] - p.w.z) < 0.03;
    });
    expect(arrived).toBe(true);
    expect(firstPromptAt).not.toBeNull();
    expect(distToTrough(firstPromptAt![0], firstPromptAt![1])).toBeLessThan(3.5);
    expect(distToTrough(firstPromptAt![0], firstPromptAt![1])).toBeGreaterThan(3.4);

    // At the stand point: outside the hall (Area 3), prompt up, E lights.
    expect(p.w.z).toBeGreaterThan(-28.0);
    expect(p.s.areaId).toBe('3');
    expect(p.prompts()).toContain(PROMPT);
    expect(p.pressE()).toBe('light_pillars_oil');
    expect(p.s.mechanisms.pillarsOilLit).toBe(true);
    expect(p.prompts()).not.toContain(PROMPT);
  });

  it('desktop keys: from beyond the reach there is no prompt and E does not light; one more step in and it does', () => {
    const p = new Player();
    p.downTheRampTo(-20.5);
    // Walk toward the doorway and stop on the last tick that is still beyond the reach.
    let last: { x: number; z: number; yaw: number } | null = null;
    p.keysToward(ENTRANCE_STAND[0], ENTRANCE_STAND[1], () => {
      if (withinPillarsTroughReach(p.w.x, p.w.z)) return true;
      last = { x: p.w.x, z: p.w.z, yaw: p.w.yaw };
      return false;
    });
    expect(last).not.toBeNull();
    // One tick back out by the back key: beyond the reach again.
    stepLiveTicks(p.sim, p.colliders, n, { forward: -1, right: 0, turn: 0, run: false }, 1);
    expect(distToTrough(p.w.x, p.w.z)).toBeGreaterThanOrEqual(3.5);
    expect(distToTrough(p.w.x, p.w.z)).toBeLessThan(3.6);
    expect(p.prompts()).not.toContain(PROMPT);
    expect(p.pressE()).not.toBe('light_pillars_oil');
    expect(p.s.mechanisms.pillarsOilLit).toBe(false);
    // Forward again by the key until the prompt shows: E lights on that same tick.
    expect(p.keysToward(ENTRANCE_STAND[0], ENTRANCE_STAND[1], () => p.prompts().includes(PROMPT), 30)).toBe(true);
    expect(distToTrough(p.w.x, p.w.z)).toBeLessThan(3.5);
    expect(p.pressE()).toBe('light_pillars_oil');
  });

  it('desktop keys: with the torch not lit there is no prompt and E does not light, in reach or not', () => {
    const p = new Player();
    p.downTheRampTo(-20.5);
    p.s.tools.inventory.torch.lit = false; // placed by the test: a torch that has gone out
    expect(p.keysToward(ENTRANCE_STAND[0], ENTRANCE_STAND[1], () => Math.hypot(ENTRANCE_STAND[0] - p.w.x, ENTRANCE_STAND[1] - p.w.z) < 0.03)).toBe(true);
    expect(p.prompts()).not.toContain(PROMPT);
    expect(p.pressE()).not.toBe('light_pillars_oil');
    expect(p.s.mechanisms.pillarsOilLit).toBe(false);
  });

  it('headset hands: the stick walks to just outside the doorway and the trigger lights the troughs from there', () => {
    const p = new Player();
    p.downTheRampTo(-20.5);
    // Face the stand point with the mouse-free turn of a placed rig, then walk by the left stick.
    const yaw = Math.atan2(-(ENTRANCE_STAND[0] - p.w.x), -(ENTRANCE_STAND[1] - p.w.z));
    stepLiveTicks(p.sim, p.colliders, n, { forward: 0, right: 0, turn: 0, run: false, yawDelta: yaw - p.w.yaw }, 0);
    const rig = newSessionRigState();
    let beyond: string[] = [];
    for (let i = 0; i < 60 * n.tickHz && p.w.z > ENTRANCE_STAND[1]; i++) {
      if (!withinPillarsTroughReach(p.w.x, p.w.z) && beyond.length === 0 && distToTrough(p.w.x, p.w.z) < 4.5) {
        // A trigger press from beyond the reach: nothing lights.
        beyond = stepSessionFrame(p.sim, p.colliders, n, sessionCfg, rig, frame({}, { pinch: 1 }), 1).actions.map((a) => a.action);
        stepSessionFrame(p.sim, p.colliders, n, sessionCfg, rig, frame(), 1);
        expect(p.s.mechanisms.pillarsOilLit).toBe(false);
      }
      stepSessionFrame(p.sim, p.colliders, n, sessionCfg, rig, frame({ stick: [0, -1] }), 1);
    }
    expect(beyond.length).toBeGreaterThan(0);
    expect(beyond).not.toContain('light_pillars_oil');
    expect(p.w.z).toBeGreaterThan(-28.0);
    expect(p.w.z).toBeLessThan(-27.8);
    expect(p.s.areaId).toBe('3');
    expect(p.s.mechanisms.pillarsOilLit).toBe(false);
    const pressed = stepSessionFrame(p.sim, p.colliders, n, sessionCfg, rig, frame({}, { pinch: 1 }), 1);
    expect(pressed.actions.map((a) => a.action)).toContain('light_pillars_oil');
    expect(p.s.mechanisms.pillarsOilLit).toBe(true);
  });

  it('nothing on the Treasury side answers: no point of the Treasury or its doorway is within reach, and E there does not light the troughs', () => {
    // By code over the floor plan, every 0.05 m: the Treasury (Area 4a) and the hall's east strip in front of it.
    let nearest = Infinity;
    for (let x = 4.0; x <= 12.0 + 1e-9; x += 0.05) {
      for (let z = -42.25; z <= -37.25 + 1e-9; z += 0.05) {
        nearest = Math.min(nearest, distToTrough(x, z));
        expect(withinPillarsTroughReach(x, z)).toBe(false);
      }
    }
    expect(nearest).toBeGreaterThan(9.5);

    // Placed by the test at the Treasury doorway and inside the room, lit torch in hand, troughs out.
    for (const [x, z] of [[4.6, -39.75], [5.2, -39.75], [6.5, -37.4], [8.0, -40.0]] as const) {
      const p = new Player();
      p.w.x = x; p.w.y = -3.5; p.w.z = z;
      p.s.areaId = areaIdAtPosition(x, z);
      stepLiveTicks(p.sim, p.colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 1);
      expect(p.prompts()).not.toContain(PROMPT);
      expect(p.pressE()).not.toBe('light_pillars_oil');
      expect(p.s.mechanisms.pillarsOilLit).toBe(false);
    }
  });
});

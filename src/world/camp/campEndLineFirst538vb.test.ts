// Ruling 538vb (carries out 538ux): once the end is reached, the end line outranks every other line.
// Found live (494xk): a pry bar let go at the end lies on the ground; after 3 s its own pick-up line joins the
// list of lines, and the scene draws one line at a time, the nearest: the pry bar's line (0.39 m) took the end
// line's place (2.0 m) 182 ticks after the let-go, and the player lost the words that say how to start again.
// Here: the engine's own list of lines (Engine.syncBlockoutVisuals, the list handed to the scene), on a real walk
// brought to its end from a cold start by the walk's own route script. The scene is a stand-in that keeps the list.
// Node: no page, no headset.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import config from '../../../config/showcase.json';
import { Engine } from '../../core/engine';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import {
  dropHeldLive,
  formatSessionInteractionPrompt,
  formatSessionPickupMessage,
  handTurnPrompt,
  liveInteractionPrompts,
  liveNumbers,
  sessionPickupPrompts,
  stepLiveTicks,
} from '../../walk/live-step';
import { atWalkEnd, liveRestartPrompts } from '../../walk/live-restart';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const EYE = config.walk.eyeHeightM;
const END = 'escape_canyon_mouth';
type Way = 'desktop' | 'controller' | 'hand';
type Line = { text: string; thing?: string; kind?: string };

/** The engine's own list of lines for this walk, as it hands it to the scene. */
function linesOf(sim: WalkSimulation, way: Way, turnLineTicks = 0): Line[] {
  let got: Line[] | null = null;
  const engineLike = {
    blockout: {
      root: new THREE.Group(),
      carriedLight: new THREE.PointLight(),
      escapeUnit: undefined,
      ensureUnitsForZ: vi.fn(),
      setLiveSceneTick: vi.fn(),
      step: vi.fn(),
      syncFromMechanisms: (_m: unknown, msgs: Line[]) => { got = msgs; },
      syncTools: vi.fn(),
    },
    walkSim: sim,
    mode: 'live',
    readingTestView: null,
    readingTestMessages: [],
    activePhase3View: null,
    filmFrameSync: false,
    liveSteppedTick: -1,
    config,
    liveReach: live,
    inSession: way !== 'desktop',
    sessionInputKind: way === 'hand' ? 'hand' : 'controller',
    handTurnPromptRemainingTicks: turnLineTicks,
    scene: new THREE.Scene(),
    ordinaryDesktop: () => false,
    desktopEncounter: { driving: false },
    torchLightLocalPos: new THREE.Vector3(),
    syncCarriedTorchLightWorldPosition: vi.fn(),
  };
  (Engine.prototype as unknown as { syncBlockoutVisuals: () => void }).syncBlockoutVisuals.call(engineLike);
  expect(got).not.toBeNull();
  return got!;
}

/** The six sources of lines, in the engine's order, as they were before this ruling. */
function sixSources(sim: WalkSimulation, way: Way, turnLineTicks = 0): Line[] {
  const s = sim.state;
  const inSession = way !== 'desktop';
  const kind = way === 'hand' ? 'hand' : 'controller';
  return [
    ...s.tools.activeMessages.map((msg) => formatSessionPickupMessage(msg, inSession, kind)),
    ...s.tools.doorSealMessages.map((msg) => formatSessionPickupMessage(msg, inSession, kind)),
    ...liveInteractionPrompts(s, EYE, inSession, live).map((msg) => formatSessionInteractionPrompt(msg, inSession, kind)),
    ...sessionPickupPrompts(s, EYE, inSession).map((msg) => formatSessionPickupMessage(msg, inSession, kind)),
    ...(inSession && kind === 'hand' && turnLineTicks > 0 ? [handTurnPrompt(s, EYE)] : []),
    ...liveRestartPrompts(s, EYE, inSession, kind),
  ] as Line[];
}

const still = { forward: 0, right: 0, turn: 0, run: false };

/** A place given as the walker has it (right, up from the floor under him, -ahead), in the world. */
function world(sim: WalkSimulation, p: [number, number, number]): [number, number, number] {
  const w = sim.state.walker;
  const c = Math.cos(w.yaw), s = Math.sin(w.yaw);
  return [w.x + c * p[0] + s * p[2], w.y + p[1], w.z - s * p[0] + c * p[2]];
}

/** The walk at its end, the mask in the main hand; the pry bar let go by the other hand 0.4 m ahead; then `ticks` ticks standing still. */
function endWithDroppedPryBar(ticks: number): WalkSimulation {
  const colliders = buildLayoutColliders() as BoxCollider[];
  for (const c of colliders) if (c.escapeOnly) c.active = true;
  const sim = new WalkSimulation(config.seed, HZ);
  sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
  expect(sim.state.stateId).toBe(END);
  expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  sim.state.tools.inventory.prybar.location = 'other_hand'; // SEEDED: the pry bar in the other hand
  const r = dropHeldLive(sim, colliders, live, { hand: 'other', at: world(sim, [-0.1, 1.0, -0.4]), handKind: 'hand' });
  expect(r.action).toBe('drop');
  expect(sim.state.tools.inventory.prybar.location).toBe('ground');
  for (let i = 0; i < ticks; i++) stepLiveTicks(sim, colliders, live, still, 1);
  expect(sim.state.stateId).toBe(END);
  expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  return sim;
}

describe('Ruling 538vb: once the end is reached, the end line outranks every other line', () => {
  for (const way of ['desktop', 'controller', 'hand'] as const) {
    it(`${way}: mask held, pry bar dropped at the end, 200 ticks: the end line is the one line`, () => {
      const sim = endWithDroppedPryBar(200);
      // The rival is there: the pry bar's own line is alive in the walk's state, nearer than the end line.
      const rivals = sim.state.tools.activeMessages.filter((m) => m.thing === 'prybar');
      expect(rivals.length, 'the dropped pry bar has its line after 200 ticks').toBe(1);
      const endLine = liveRestartPrompts(sim.state, EYE, way !== 'desktop', way === 'hand' ? 'hand' : 'controller');
      expect(endLine).toHaveLength(1);
      expect(rivals[0].walkerDistanceM!).toBeLessThan(endLine[0].walkerDistanceM!);
      const lines = linesOf(sim, way);
      expect(lines.map((l) => l.text)).toEqual([endLine[0].text]);
      expect(lines).toEqual(endLine);
    }, 120_000);
  }

  it('tracked hands: the one-time turn line does not stand beside the end line either', () => {
    const sim = endWithDroppedPryBar(0);
    const endLine = liveRestartPrompts(sim.state, EYE, true, 'hand');
    expect(linesOf(sim, 'hand', 100)).toEqual(endLine);
  }, 120_000);

  it('at the end with nothing dropped the list is the end line, as it was', () => {
    const sim = new WalkSimulation(config.seed, HZ);
    sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
    expect(atWalkEnd(sim.state)).toBe(true);
    for (const way of ['desktop', 'controller', 'hand'] as const) {
      expect(linesOf(sim, way)).toEqual(liveRestartPrompts(sim.state, EYE, way !== 'desktop', way === 'hand' ? 'hand' : 'controller'));
    }
  }, 120_000);

  it('before the end the list of lines is unchanged: the six sources, in their order, at the camp and through the whole walk', () => {
    const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
    const colliders = buildLayoutColliders() as BoxCollider[];
    let checked = 0, withLines = 0, withDropped = 0;
    // The whole walk, cut at 24 places before its end; at each, the pry bar or the torch (whichever a hand holds) is
    // let go by the desktop's own press and 200 ticks pass, so that dropped-thing lines are among the lines compared.
    for (let k = 0; k < 24; k++) {
      const sim = new WalkSimulation(config.seed, HZ);
      sim.runScript(script.slice(0, Math.floor((script.length * k) / 24)));
      if (atWalkEnd(sim.state)) continue;
      for (const dropFirst of [false, true]) {
        if (dropFirst) {
          const r = dropHeldLive(sim, colliders, live);
          if (r.action !== 'drop') continue;
          for (let i = 0; i < 200; i++) stepLiveTicks(sim, colliders, live, still, 1);
          if (atWalkEnd(sim.state)) continue;
          if (sim.state.tools.activeMessages.length > 0) withDropped++;
        }
        for (const way of ['desktop', 'controller', 'hand'] as const) {
          for (const turnTicks of way === 'hand' ? [0, 100] : [0]) {
            const lines = linesOf(sim, way, turnTicks);
            expect(lines, `cut ${k}, ${way}, state ${sim.state.stateId}`).toEqual(sixSources(sim, way, turnTicks));
            checked++;
            if (lines.length > 0) withLines++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(60);
    expect(withLines).toBeGreaterThan(10);   // the comparison is not of empty lists
    expect(withDropped).toBeGreaterThan(0);  // a dropped thing's line is among them
  }, 240_000);
});

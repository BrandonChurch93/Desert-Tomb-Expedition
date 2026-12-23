// Job 494th (Ruling 538se):
// 1. H04 (prybar_swing): fires once per real swing in all 3 inputs (desktop keys, controllers, tracked hands);
//    rig-local speed only so walking, running, turning, snap turns, set-backs, and hand at rest play 0 H04.
// 2. P26 (mask_set_down, Option A): setting held mask down within sarcophagus reach in Area 8 sets location
//    to 'sarcophagus' and fires P26 once in all 3 inputs; open-floor drop plays P27; holsterTool('mask') stays false;
//    re-pickup is a plain pickup (no escape restart / no lift-cue replay); escape cannot end with mask on stone.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SoundEventRouter } from '../audio/soundEvents';
import { INITIAL_TOOL_POSITIONS, holsterTool, pickUpTool } from './tools';
import { WalkSimulation } from '../walk/simulation';
import { DesktopEncounter } from '../walk/desktopEncounter';
import { BlockoutScene } from '../scenes/blockout';
import { buildLayoutColliders } from '../scenes/colliders';
import {
  dropHeldLive,
  interactLive,
  liveNumbers,
  stepLiveTicks,
} from '../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../walk/session-input';

const showcaseConfig = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const layout = JSON.parse(readFileSync(new URL('../../world/layout.json', import.meta.url), 'utf8'));
const COLLIDERS = buildLayoutColliders();
const LIVE = liveNumbers(showcaseConfig);
const SESSION = sessionNumbers(showcaseConfig);

function makeHand(
  kind: 'controller' | 'hand',
  pos: [number, number, number],
  overrides?: Partial<SessionHandSample>,
): SessionHandSample {
  return {
    kind,
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    middlePinch: 0,
    stick: [0, 0],
    stickPressed: false,
    ...overrides,
  };
}

function makeSample(
  right: SessionHandSample,
  left: SessionHandSample,
): SessionSample {
  return {
    head: { position: [0, 1.65, 0], quaternion: [0, 0, 0, 1] },
    right,
    left,
  };
}

describe('Job 494th (Ruling 538se): H04 prybar swing & P26 mask set down on stone', () => {
  it('H04 fires once per real desktop prybar swing via DesktopEncounter.use()', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    sim.state.areaId = '7';
    sim.state.mechanisms.scorpionEmerged = true;
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -95.0;
    pickUpTool(sim.state.tools, 'prybar', 'main');

    const encounter = new DesktopEncounter();
    const router = new SoundEventRouter({ onlyPackCues: true });
    let prev = sim.snapshot();
    router.step(null, prev);

    const res = encounter.use(sim.state);
    expect(res?.action).toBe('swing_prybar');
    sim.state.tick += 1;
    sim.state.elapsedSeconds += 1 / 60;
    const cur = sim.snapshot();
    const plays = router.step(prev, cur).plays.filter((p) => p.cue === 'H04');
    expect(plays).toHaveLength(1);
    prev = cur;

    // Recovering press does not fire a second H04
    const rec = encounter.use(sim.state);
    expect(rec?.action).toBe('recovering');
    sim.state.tick += 1;
    sim.state.elapsedSeconds += 1 / 60;
    const cur2 = sim.snapshot();
    expect(router.step(prev, cur2).plays.filter((p) => p.cue === 'H04')).toHaveLength(0);
  });

  it('H04 fires once per real rig-local swing for controllers and tracked hands, and 0 times for walk, run, turn, snap turn, set-back, and rest', () => {
    for (const kind of ['controller', 'hand'] as const) {
      const sim = new WalkSimulation(showcaseConfig.seed);
      sim.state.areaId = '7';
      sim.state.walker.x = 0;
      sim.state.walker.y = -3.5;
      sim.state.walker.z = -95.0;
      pickUpTool(sim.state.tools, 'prybar', 'main');

      const st = newSessionRigState();
      const router = new SoundEventRouter({ onlyPackCues: true });
      let prev = sim.snapshot();
      router.step(null, prev);

      const stepAndCountH04 = (sample: SessionSample, ticks = 1): number => {
        stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, st, sample, ticks);
        const cur = sim.snapshot();
        const count = router.step(prev, cur).plays.filter((p) => p.cue === 'H04').length;
        prev = cur;
        return count;
      };

      const holdOverride = { squeeze: kind === 'controller' ? 1 : 0, pinch: kind === 'hand' ? 1 : 0 };
      const restR = makeHand(kind, [0.25, 1.1, -0.35], holdOverride);
      const restL = makeHand(kind, [-0.25, 1.1, -0.35]);

      // 1. Hand at rest -> 0 H04
      let falsePlays = 0;
      for (let i = 0; i < 10; i++) falsePlays += stepAndCountH04(makeSample(restR, restL), 1);

      // 2. Walking (stick) -> 0 H04
      for (let i = 0; i < 10; i++) falsePlays += stepAndCountH04(makeSample(restR, makeHand(kind, [-0.25, 1.1, -0.35], { stick: [0, -1] })), 1);

      // 3. Running (stick + stickPressed) -> 0 H04
      for (let i = 0; i < 10; i++) falsePlays += stepAndCountH04(makeSample(restR, makeHand(kind, [-0.25, 1.1, -0.35], { stick: [0, -1], stickPressed: true })), 1);

      // 4. Smooth turning & snap turning -> 0 H04
      for (let i = 0; i < 5; i++) falsePlays += stepAndCountH04(makeSample(makeHand(kind, [0.25, 1.1, -0.35], { ...holdOverride, stick: [0.9, 0] }), restL), 1);
      falsePlays += stepAndCountH04(makeSample(restR, restL), 1);
      falsePlays += stepAndCountH04(makeSample(makeHand(kind, [0.25, 1.1, -0.35], { ...holdOverride, stick: [-0.9, 0] }), restL), 1);

      // 5. Set-back (walker position reset by trap) -> 0 H04
      sim.state.walker.x = 0;
      sim.state.walker.z = -90.0;
      falsePlays += stepAndCountH04(makeSample(restR, restL), 1);

      expect(falsePlays).toBe(0);

      // 6. Real rig-local swing (>= 1.8 m/s across 3 frames) -> fires H04 ONCE (cooldown blocks duplicate mid-swing)
      let swingPlays = 0;
      swingPlays += stepAndCountH04(makeSample(makeHand(kind, [0.25, 1.1, -0.35], holdOverride), restL), 1);
      swingPlays += stepAndCountH04(makeSample(makeHand(kind, [0.20, 1.1, -0.40], holdOverride), restL), 1); // ~4.2 m/s
      swingPlays += stepAndCountH04(makeSample(makeHand(kind, [0.15, 1.1, -0.45], holdOverride), restL), 1); // still in cooldown
      expect(swingPlays).toBe(1);

      // Wait out 0.45 s cooldown (30 ticks), then swing a second time -> fires ONCE more
      for (let i = 0; i < 30; i++) {
        expect(stepAndCountH04(makeSample(makeHand(kind, [0.15, 1.1, -0.45], holdOverride), restL), 1)).toBe(0);
      }
      expect(stepAndCountH04(makeSample(makeHand(kind, [0.15, 1.1, -0.50], holdOverride), restL), 1)).toBe(1);
    }
  });

  it('P26 Option A: setting held mask down on sarcophagus stone plays P26 once in all 3 inputs; open-floor drop plays P27; re-pickup is plain; escape cannot end with mask on stone', () => {
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      const sim = new WalkSimulation(showcaseConfig.seed);
      sim.state.areaId = '8';
      sim.state.mechanisms.burialOilLit = true;
      sim.state.mechanisms.sarcophagusUnlocked = true;
      sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
      sim.state.mechanisms.maskLifted = true;
      sim.state.mechanisms.escapeActive = true;
      sim.state.mechanisms.escapeFurthestRoom = 'gallery';
      sim.state.mechanisms.escapeRoomEntrySandM.burial = 0.42;
      sim.state.walker.x = -1.312;
      sim.state.walker.y = -3.0;
      sim.state.walker.z = -111.0;
      pickUpTool(sim.state.tools, 'mask', 'main');
      expect(holsterTool(sim.state.tools, 'mask')).toBe(false);

      const router = new SoundEventRouter({ onlyPackCues: true });
      let prev = sim.snapshot();
      router.step(null, prev);

      // 1. Set down on sarcophagus stone -> location === 'sarcophagus', P26 fires ONCE, P27 fires 0
      const handAtStone: [number, number, number] = [
        INITIAL_TOOL_POSITIONS.mask[0] - 0.6,
        INITIAL_TOOL_POSITIONS.mask[1] + 0.1,
        INITIAL_TOOL_POSITIONS.mask[2],
      ];
      const dropRes =
        mode === 'desktop'
          ? dropHeldLive(sim, COLLIDERS, LIVE)
          : dropHeldLive(sim, COLLIDERS, LIVE, { hand: 'main', at: handAtStone, handKind: mode });
      expect(dropRes.action).toBe('set_down_mask');
      expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');

      const curSet = sim.snapshot();
      const setPlays = router.step(prev, curSet).plays;
      expect(setPlays.filter((p) => p.cue === 'P26')).toHaveLength(1);
      expect(setPlays.filter((p) => p.cue === 'P27')).toHaveLength(0);
      prev = curSet;

      // 2. Re-pickup from 'sarcophagus' in all 3 inputs is a plain pick-up (no escape restart / no lift cues)
      const pickupRes =
        mode === 'desktop'
          ? interactLive(sim, LIVE)
          : interactLive(sim, LIVE, { hand: 'main', at: handAtStone, useOnly: false, handKind: mode });
      expect(pickupRes.action).toBe('pickup');
      expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
      expect(sim.state.mechanisms.escapeFurthestRoom).toBe('gallery');
      expect(sim.state.mechanisms.escapeRoomEntrySandM.burial).toBeCloseTo(0.42, 4);
      expect(sim.state.stateId).not.toBe('escape_burial_start');
      const repickPlays = router.step(prev, sim.snapshot()).plays;
      expect(repickPlays.filter((p) => p.cue === 'P26')).toHaveLength(0);
      expect(repickPlays.filter((p) => p.cue === 'E01')).toHaveLength(0);

      // 3. Set down on stone again, then prove escape stays active and CANNOT end at canyon mouth (z >= 28.5)
      const dropAgain =
        mode === 'desktop'
          ? dropHeldLive(sim, COLLIDERS, LIVE)
          : dropHeldLive(sim, COLLIDERS, LIVE, { hand: 'main', at: handAtStone, handKind: mode });
      expect(dropAgain.action).toBe('set_down_mask');
      expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');
      expect(sim.state.mechanisms.escapeActive).toBe(true);
      sim.state.walker.x = 0;
      sim.state.walker.y = 0;
      sim.state.walker.z = 29.0;
      stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 2);
      expect(sim.state.stateId).not.toBe('escape_canyon_mouth');
    }

    // 4. Open-floor drop away from sarcophagus still goes to 'ground' and plays P27 (not P26)
    const simFloor = new WalkSimulation(showcaseConfig.seed);
    simFloor.state.areaId = '8';
    simFloor.state.mechanisms.sarcophagusLidOpenProgress = 1;
    simFloor.state.walker.x = 0;
    simFloor.state.walker.y = -3.0;
    simFloor.state.walker.z = -106.5;
    pickUpTool(simFloor.state.tools, 'mask', 'main');
    const routerFloor = new SoundEventRouter({ onlyPackCues: true });
    const prevFloor = simFloor.snapshot();
    routerFloor.step(null, prevFloor);
    const floorDrop = dropHeldLive(simFloor, COLLIDERS, LIVE, { hand: 'main', at: [0, -2.0, -106.0], handKind: 'hand' });
    expect(floorDrop.action).toBe('drop');
    expect(simFloor.state.tools.inventory.mask.location).toBe('ground');
    const floorPlays = routerFloor.step(prevFloor, simFloor.snapshot()).plays;
    expect(floorPlays.filter((p) => p.cue === 'P27')).toHaveLength(1);
    expect(floorPlays.filter((p) => p.cue === 'P26')).toHaveLength(0);
  });

  it('Ruling 538si: first lift starts escape in all 3 inputs; set-down draws stone mask in BlockoutScene while keeping escape active; re-pickup is plain', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      for (const mode of ['desktop', 'controller', 'hand'] as const) {
        const sim = new WalkSimulation(showcaseConfig.seed);
        sim.state.areaId = '8';
        sim.state.mechanisms.burialOilLit = true;
        sim.state.mechanisms.sarcophagusUnlocked = true;
        sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
        sim.state.mechanisms.maskLifted = false;
        sim.state.mechanisms.escapeActive = false;
        sim.state.walker.x = -1.312;
        sim.state.walker.y = -3.0;
        sim.state.walker.z = -111.0;
        sim.state.walker.yaw = -Math.PI / 2;

        const router = new SoundEventRouter({ onlyPackCues: true });
        let prev = sim.snapshot();
        router.step(null, prev);

        // Before first lift: mask is on stone and drawn in BlockoutScene
        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.syncTools(sim.state.tools);
        expect(scene.burialUnit.maskGroup.visible).toBe(true);

        // (c) First lift starts escape in all 3 inputs (desktop, controllers, tracked hands)
        const handLocal: [number, number, number] = [0.75, 0.62, -0.18];
        const leftRest = makeHand(mode === 'desktop' ? 'controller' : mode, [-0.25, 1.0, -0.2]);
        const st = newSessionRigState();
        if (mode === 'desktop') {
          const liftRes = interactLive(sim, LIVE);
          expect(liftRes.action).toBe('lift_mask');
        } else {
          // Establish open hand then close (squeeze for controller, pinch for tracked hand)
          stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, st, makeSample(makeHand(mode, handLocal), leftRest), 1);
          const grip = mode === 'controller' ? { squeeze: 1 } : { pinch: 1 };
          const liftOut = stepSessionFrame(
            sim,
            COLLIDERS,
            LIVE,
            SESSION,
            st,
            makeSample(makeHand(mode, handLocal, grip), leftRest),
            1,
          );
          expect(liftOut.actions.some((a) => a.action === 'lift_mask')).toBe(true);
        }
        expect(sim.state.mechanisms.maskLifted).toBe(true);
        expect(sim.state.mechanisms.escapeActive).toBe(true);
        expect(sim.state.stateId).toBe('escape_burial_start');
        expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
        prev = sim.snapshot();
        router.step(null, prev);

        // Held mask -> stone mask is hidden in BlockoutScene
        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.syncTools(sim.state.tools);
        expect(scene.burialUnit.maskGroup.visible).toBe(false);

        // Advance escape state so any second escape_burial_start is observable
        sim.state.stateId = 'escape_burial_run';
        sim.state.mechanisms.escapeFurthestRoom = 'gallery';

        // (a) Set down on stone -> stone mask is drawn in live play, maskLifted & escape stay true, P26 fires once
        const handAtStone: [number, number, number] = [
          INITIAL_TOOL_POSITIONS.mask[0] - 0.6,
          INITIAL_TOOL_POSITIONS.mask[1] + 0.1,
          INITIAL_TOOL_POSITIONS.mask[2],
        ];
        const setRes =
          mode === 'desktop'
            ? dropHeldLive(sim, COLLIDERS, LIVE)
            : dropHeldLive(sim, COLLIDERS, LIVE, { hand: 'main', at: handAtStone, handKind: mode });
        expect(setRes.action).toBe('set_down_mask');
        expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');
        expect(sim.state.mechanisms.maskLifted).toBe(true);
        expect(sim.state.mechanisms.escapeActive).toBe(true);
        const setPlays = router.step(prev, sim.snapshot()).plays;
        expect(setPlays.filter((p) => p.cue === 'P26')).toHaveLength(1);
        prev = sim.snapshot();

        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.syncTools(sim.state.tools);
        expect(scene.burialUnit.maskGroup.visible).toBe(true);

        // (b) Re-pickup from stone -> plain pickup (no second lift_mask, no second escape_burial_start), stone mask hidden
        const repickRes =
          mode === 'desktop'
            ? interactLive(sim, LIVE)
            : interactLive(sim, LIVE, { hand: 'main', at: handAtStone, useOnly: false, handKind: mode });
        expect(repickRes.action).toBe('pickup');
        expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
        expect(sim.state.stateId).toBe('escape_burial_run');
        expect(sim.state.mechanisms.escapeFurthestRoom).toBe('gallery');
        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.syncTools(sim.state.tools);
        expect(scene.burialUnit.maskGroup.visible).toBe(false);
      }
    } finally {
      scene.dispose();
    }
  });
});

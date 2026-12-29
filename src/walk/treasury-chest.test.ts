import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { dropTool, pickUpTool, holsterTool } from '../hands/tools';
import { buildTreasuryUnit } from '../world/treasury';
import { buildFullRouteScript, WalkSimulation } from './simulation';
import {
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
  TREASURY_CHEST_DESKTOP_REACH_M,
  TREASURY_CHEST_HAND_REACH_M,
  TREASURY_CHEST_INTERACT_POS,
} from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionSample,
} from './session-input';
import { runWholeTakeWithFallback } from '../perform/performer';

const LIVE = liveNumbers(showcaseConfig);
const SESSION = sessionNumbers(showcaseConfig);

function placeAtChest(sim: WalkSimulation, x = 10.0, z = -40.162): void {
  sim.state.walker.x = x;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = z;
  sim.state.walker.eyeY = -3.5 + LIVE.eyeHeightM;
  sim.state.areaId = '4a';
}

function makeSample(opts: {
  rightPos?: [number, number, number];
  squeeze?: number;
  trigger?: number;
}): SessionSample {
  const rp: [number, number, number] = opts.rightPos ? [...opts.rightPos] : [0, 0.87, -0.85];
  return {
    head: { position: [0, 1.65, 0], quaternion: [0, 0, 0, 1] },
    right: {
      kind: 'controller',
      position: rp,
      quaternion: [0, 0, 0, 1],
      stick: [0, 0],
      stickPressed: false,
      squeeze: opts.squeeze ?? 0,
      pinch: opts.trigger ?? 0,
    },
    left: null,
  };
}

describe('Area 4a optional treasury chest live & scripted interaction (SP8, R3)', () => {
  it.each([
    ['above the ceiling', 10.85, 0, -39.962],
    ['below the floor', 10.85, -6.5, -39.962],
    ['behind the back wall', 12.0, -3.5, -39.962],
  ] as const)('cannot pry or take %s even at the chest coordinates', (_where, x, y, z) => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    placeAtChest(sim, x, z);
    sim.state.walker.y = y;
    sim.state.walker.eyeY = y + LIVE.eyeHeightM;
    pickUpTool(sim.state.tools, 'prybar', 'main');
    holsterTool(sim.state.tools, 'prybar');
    for (const opened of [false, true]) {
      sim.state.mechanisms.treasuryChestOpened = opened;
      expect(interactLive(sim, LIVE).action).toBe('none');
      expect(interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_CHEST_INTERACT_POS] }).action).toBe('none');
      expect(sim.state.mechanisms.treasuryChestOpened).toBe(opened);
      expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);
    }
  });

  it('proves real nearby manual walking: out-of-reach, held use press, walk-away/return while open, take, and walk-away/return empty', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    // Start inside Area 4a near the doorway, out of reach of the hero chest (> 4.5 m away)
    placeAtChest(sim, 6.2, -40.162);
    sim.state.walker.yaw = -Math.PI / 2; // facing +x toward hero chest at x=10.85
    pickUpTool(sim.state.tools, 'prybar', 'main');
    holsterTool(sim.state.tools, 'prybar');

    // 1. Out of reach -> manual press does nothing
    expect(Math.hypot(sim.state.walker.x - TREASURY_CHEST_INTERACT_POS[0], sim.state.walker.z - TREASURY_CHEST_INTERACT_POS[2])).toBeGreaterThan(2.5);
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(false);

    // 2. Walk manually forward (+x) using stepLiveTicks until within desktop reach (<= 1.8 m)
    for (let t = 0; t < 300; t++) {
      stepLiveTicks(sim, [], LIVE, { forward: 1, right: 0, turn: 0, run: false }, 1);
      if (Math.hypot(sim.state.walker.x - TREASURY_CHEST_INTERACT_POS[0], sim.state.walker.z - TREASURY_CHEST_INTERACT_POS[2]) <= 1.2) {
        break;
      }
    }
    const arrivedX = sim.state.walker.x;
    expect(arrivedX).toBeGreaterThan(9.5);

    // 3. Held use press (session trigger/use held across 6 frames): fires pry ONCE, never takes during hold
    const rig = newSessionRigState();
    const nearHand: [number, number, number] = [0, 0.87, -0.85];
    const pryFrame = stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, trigger: 1 }), 1);
    expect(pryFrame.actions.map((a) => a.action)).toEqual(['pry_treasury_chest']);
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);
    for (let h = 0; h < 5; h++) {
      const held = stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, trigger: 1 }), 1);
      expect(held.actions).toEqual([]);
      expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);
    }
    // Release use
    stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, trigger: 0 }), 1);

    // 4. Walk manually away (-x back toward doorway) leaving jewel behind -> out of reach blocks take
    for (let t = 0; t < 180; t++) {
      stepLiveTicks(sim, [], LIVE, { forward: -1, right: 0, turn: 0, run: false }, 1);
    }
    expect(sim.state.walker.x).toBeLessThan(7.5);
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);

    // 5. Walk manually back into nearby reach -> chest is still open & jewel still present; deliberate press takes it
    for (let t = 0; t < 240; t++) {
      stepLiveTicks(sim, [], LIVE, { forward: 1, right: 0, turn: 0, run: false }, 1);
      if (Math.hypot(sim.state.walker.x - TREASURY_CHEST_INTERACT_POS[0], sim.state.walker.z - TREASURY_CHEST_INTERACT_POS[2]) <= 1.2) {
        break;
      }
    }
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);
    expect(interactLive(sim, LIVE).action).toBe('take_treasury_jewel');
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);

    // 6. Walk manually away and return -> returned-empty state persists cleanly, repeated press is no-op
    for (let t = 0; t < 180; t++) {
      stepLiveTicks(sim, [], LIVE, { forward: -1, right: 0, turn: 0, run: false }, 1);
    }
    expect(sim.state.walker.x).toBeLessThan(7.5);
    for (let t = 0; t < 240; t++) {
      stepLiveTicks(sim, [], LIVE, { forward: 1, right: 0, turn: 0, run: false }, 1);
      if (Math.hypot(sim.state.walker.x - TREASURY_CHEST_INTERACT_POS[0], sim.state.walker.z - TREASURY_CHEST_INTERACT_POS[2]) <= 1.2) {
        break;
      }
    }
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);
    expect(interactLive(sim, LIVE).action).toBe('none');
  });

  it('enforces position reach and required prybar tool, then separates pry (open-and-present) from deliberate take and repeated input', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);

    // 1. Out of reach of chest (doorway -> no-op; carved wall -> brushes wall, still out of reach of chest)
    placeAtChest(sim, 5.3, -39.75);
    expect(interactLive(sim, LIVE)).toEqual({ action: 'none', detail: 'Nothing within reach' });
    placeAtChest(sim, 7.6, -41.45);
    expect(interactLive(sim, LIVE).action).toBe('brush_treasury_wall');
    expect(interactLive(sim, LIVE)).toEqual({ action: 'none', detail: 'Nothing within reach' });
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(false);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);

    // 2. Nearby at chest without prybar -> blocked
    placeAtChest(sim, 10.0, -40.162);
    expect(interactLive(sim, LIVE)).toEqual({ action: 'treasury_chest_blocked', detail: 'Missing: prybar' });
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(false);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);

    // 3. Pick up & holster prybar -> first nearby press pries chest open; jewel stays present on cloth
    pickUpTool(sim.state.tools, 'prybar', 'main');
    holsterTool(sim.state.tools, 'prybar');
    expect(interactLive(sim, LIVE)).toEqual({
      action: 'pry_treasury_chest',
      detail: 'Pried open treasury chest',
    });
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);

    // 4. Subsequent deliberate nearby press takes the jewel
    expect(interactLive(sim, LIVE)).toEqual({
      action: 'take_treasury_jewel',
      detail: 'Took gold scorpion jewel',
    });
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);

    // 5. Repeated input after taken -> clean no-op, no duplicate jewel
    expect(interactLive(sim, LIVE)).toEqual({ action: 'none', detail: 'Nothing within reach' });
    expect(interactLive(sim, LIVE)).toEqual({ action: 'none', detail: 'Nothing within reach' });
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);
  });

  it('distinguishes held press from new press in headset session input and checks tracked-hand 3D reach', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    placeAtChest(sim, 10.0, -40.162);
    sim.state.walker.yaw = -Math.PI / 2; // facing +x toward chest [10.85, -2.63, -39.962]
    pickUpTool(sim.state.tools, 'prybar', 'main');
    holsterTool(sim.state.tools, 'prybar');

    // Out-of-reach tracked hand -> no-op
    expect(
      interactLive(sim, LIVE, {
        hand: 'main',
        at: [TREASURY_CHEST_INTERACT_POS[0] - 1.5, TREASURY_CHEST_INTERACT_POS[1], TREASURY_CHEST_INTERACT_POS[2]],
      }).action,
    ).toBe('none');

    const rig = newSessionRigState();
    // Facing +x (yaw = -pi/2), local [0, 0.87, -0.85] maps to world [10.85, -2.63, -40.162] (~0.20 m from chest centre)
    const nearHand: [number, number, number] = [0, 0.87, -0.85];

    // Frame 1: squeeze down -> fires ONE pry_treasury_chest (jewel stays visible)
    const f1 = stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, squeeze: 1 }), 1);
    expect(f1.actions.map((a) => a.action)).toEqual(['pry_treasury_chest']);
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);

    // Frames 2..4: squeeze HELD down -> ZERO events fired, jewel NOT taken!
    for (let i = 0; i < 3; i++) {
      const held = stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, squeeze: 1 }), 1);
      expect(held.actions).toEqual([]);
      expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);
    }

    // Frame 5: release squeeze -> no take
    stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, squeeze: 0 }), 1);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);

    // Frame 6: deliberate NEW squeeze -> takes gold scorpion jewel
    const f6 = stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, squeeze: 1 }), 1);
    expect(f6.actions.map((a) => a.action)).toEqual(['take_treasury_jewel']);
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);

    // Release and press again -> repeated input is a no-op
    stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, squeeze: 0 }), 1);
    const f8 = stepSessionFrame(sim, [], LIVE, SESSION, rig, makeSample({ rightPos: nearHand, squeeze: 1 }), 1);
    expect(f8.actions.map((a) => a.action)).toEqual(['none']);
  });

  it('supports optional bypass (skipping treasury) and leaving the jewel behind without blocking completion', () => {
    // 1. Optional bypass: skip Area 4a completely
    const simSkip = new WalkSimulation(showcaseConfig.seed);
    const skipSummary = simSkip.runScript(buildFullRouteScript({ includeTreasury: false, escapeRun: true }));
    expect(skipSummary.finished).toBe(true);
    expect(simSkip.state.mechanisms.treasuryChestOpened).toBe(false);
    expect(simSkip.state.mechanisms.treasuryJewelTaken).toBe(false);

    // 2. Visitor pries chest open, leaves the jewel on the cloth, and still finishes the walk
    const simLeave = new WalkSimulation(showcaseConfig.seed);
    const leaveScript = buildFullRouteScript({ includeTreasury: true, escapeRun: true }).filter(
      (c) => !(c.kind === 'action' && c.action === 'take_treasury_jewel'),
    );
    const leaveSummary = simLeave.runScript(leaveScript);
    expect(leaveSummary.finished).toBe(true);
    expect(simLeave.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(simLeave.state.mechanisms.treasuryJewelTaken).toBe(false);
  });

  it('splits closed / open-and-present / taken cleanly within the existing dwell and matches identically across both replays', () => {
    const runAndObserve = () => {
      const sim = new WalkSimulation(showcaseConfig.seed);
      const cmds = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
      let openPresentTicks = 0;
      let pryTick: number | null = null;
      let takeTick: number | null = null;
      for (const cmd of cmds) {
        if (cmd.kind === 'move_to' && cmd.to) {
          sim.moveTo(cmd.to, { run: cmd.run, speedScale: cmd.speedScale, targetStateId: cmd.targetStateId });
        } else if (cmd.kind === 'wait') {
          const ticks = Math.max(1, Math.round((cmd.seconds ?? 1) * 60));
          for (let i = 0; i < ticks; i++) {
            sim.stepOneTick();
            if (sim.state.mechanisms.treasuryChestOpened && !sim.state.mechanisms.treasuryJewelTaken) {
              openPresentTicks++;
            }
          }
        } else if (cmd.kind === 'action') {
          sim.performAction(cmd);
          if (cmd.action === 'pry_treasury_chest') {
            pryTick = sim.state.tick;
            expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
            expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);
          }
          if (cmd.action === 'take_treasury_jewel') {
            takeTick = sim.state.tick;
            expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
            expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);
          }
        }
      }
      return {
        finished: sim.state.stateId === 'escape_canyon_mouth',
        totalTicks: sim.state.tick,
        pryTick,
        takeTick,
        openPresentTicks,
      };
    };

    const replay1 = runAndObserve();
    const replay2 = runAndObserve();
    expect(replay1.finished).toBe(true);
    expect(replay1.openPresentTicks).toBe(300); // exact 5.0 s visible jewel dwell
    expect(replay1.takeTick! - replay1.pryTick!).toBe(301); // 300 wait ticks + 1 action tick
    expect(replay2).toEqual(replay1);

    // Performer replay (both firstPass & fallback) also deterministic and completes cleanly
    const perf1 = runWholeTakeWithFallback(showcaseConfig.seed);
    const perf2 = runWholeTakeWithFallback(showcaseConfig.seed);
    expect(perf1.firstPass.summary.finished).toBe(true);
    expect(perf2.firstPass.summary.totalTicks).toBe(perf1.firstPass.summary.totalTicks);
    if (perf1.fallback && perf2.fallback) {
      expect(perf1.fallback.summary.finished).toBe(true);
      expect(perf2.fallback.summary.totalTicks).toBe(perf1.fallback.summary.totalTicks);
    }
  });

  it('hides the single gold scorpion jewel and its lapis inlay cleanly via setJewelTaken with no duplicate jewel mesh', () => {
    const unit = buildTreasuryUnit({ seed: showcaseConfig.seed, tier: 'preview', blenderAssets: false });
    const jewelMeshes = unit.meshes.filter((m) => /treasury_gold_scorpion_jewel/.test(m.name));
    expect(jewelMeshes.map((m) => m.name).sort()).toEqual([
      'treasury_gold_scorpion_jewel',
      'treasury_gold_scorpion_jewel_inlay',
    ]);
    for (const m of jewelMeshes) expect(m.visible).toBe(true);

    unit.setJewelTaken(true);
    for (const m of jewelMeshes) expect(m.visible).toBe(false);

    unit.setJewelTaken(false);
    for (const m of jewelMeshes) expect(m.visible).toBe(true);
    unit.dispose();
  });

  it('scatters small scorpions and scarabs in ordinary play when entering Area 4a with a lit torch', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    // Start inside Area 4a with unlit torch -> creatures stay un-scattered
    placeAtChest(sim, 6.2, -39.75);
    sim.state.tools.inventory.torch.lit = false;
    stepLiveTicks(sim, [], LIVE, { forward: 0, right: 0, turn: 0, run: false }, 2);
    expect(sim.state.mechanisms.treasurySmallCreaturesScattered).toBe(false);

    // Light the torch -> next tick inside Area 4a scatters the creatures
    sim.state.tools.inventory.torch.lit = true;
    stepLiveTicks(sim, [], LIVE, { forward: 0, right: 0, turn: 0, run: false }, 1);
    expect(sim.state.mechanisms.treasurySmallCreaturesScattered).toBe(true);
  });

  it('brushes the Area 4a carved relief wall in live play only when inside the room with the brush', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);

    // Outside north wall -> blocked even with brush
    placeAtChest(sim, 8.6, -42.8);
    pickUpTool(sim.state.tools, 'brush', 'main');
    holsterTool(sim.state.tools, 'brush');
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.treasuryWallBrushed).toBe(false);

    // Inside Area 4a near the carved north wall, without brush -> treasury_wall_blocked
    const simNoBrush = new WalkSimulation(showcaseConfig.seed);
    dropTool(simNoBrush.state.tools, 'brush', [0, 0, 0]);
    placeAtChest(simNoBrush, 8.6, -41.4);
    expect(interactLive(simNoBrush, LIVE).action).toBe('treasury_wall_blocked');
    expect(simNoBrush.state.mechanisms.treasuryWallBrushed).toBe(false);

    // Inside Area 4a near the carved north wall, with brush -> brush_treasury_wall clears veil
    placeAtChest(sim, 8.6, -41.4);
    expect(interactLive(sim, LIVE).action).toBe('brush_treasury_wall');
    expect(sim.state.mechanisms.treasuryWallBrushed).toBe(true);
    // Repeated press is a no-op once brushed
    expect(interactLive(sim, LIVE).action).toBe('none');
  });

  it('emits Area 4a liveInteractionPrompts for chest, jewel, and carved wall on desktop (with E:) and in XR (no key named, Ruling 538lz)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    placeAtChest(sim, 9.6, -40.8);

    const p0 = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false).map((p) => p.text);
    expect(p0).toContain('E: Pry open chest');
    expect(p0).toContain('E: Brush carved wall');
    const p0Xr = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, true).map((p) => p.text);
    expect(p0Xr).toContain('Pry open chest');
    expect(p0Xr).toContain('Brush carved wall');
    expect(p0Xr.every((t) => !t.startsWith('E: '))).toBe(true);

    sim.state.mechanisms.treasuryChestOpened = true;
    const p1 = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false).map((p) => p.text);
    expect(p1).toContain('E: Take gold scorpion jewel');
    expect(p1).not.toContain('E: Pry open chest');
    const p1Xr = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, true).map((p) => p.text);
    expect(p1Xr).not.toContain('Take gold scorpion jewel');
    expect(p1Xr).not.toContain('Pry open chest');

    sim.state.mechanisms.treasuryJewelTaken = true;
    sim.state.mechanisms.treasuryWallBrushed = true;
    expect(liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false)).toEqual([]);
    expect(liveInteractionPrompts(sim.state, LIVE.eyeHeightM, true)).toEqual([]);
  });

  it('Ruling 538mo: E works wherever "E: Pry open chest" shows (straight-in stop + north pass + front aisle), hides prompt out of reach, blocks outside 4a, and leaves headset hand reach unchanged', () => {
    expect(TREASURY_CHEST_HAND_REACH_M).toBe(0.6);
    expect(TREASURY_CHEST_DESKTOP_REACH_M).toBeGreaterThan(1.8134);

    // 1. Measured reachable stand points inside Area 4a:
    //    - straight-in stop against lower-left chest west face [9.049, -3.5, -40.174]
    //    - north-pass stand point [9.864, -3.5, -41.045]
    //    - front-aisle stand point [10.058, -3.5, -40.312]
    const standPoints: ReadonlyArray<readonly [number, number]> = [
      [9.049, -40.174],
      [9.864, -41.045],
      [10.058, -40.312],
    ];
    for (const [x, z] of standPoints) {
      const sim = new WalkSimulation(showcaseConfig.seed);
      pickUpTool(sim.state.tools, 'prybar', 'main');
      placeAtChest(sim, x, z);
      const p0 = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false).map((p) => p.text);
      expect(p0).toContain('E: Pry open chest');
      expect(interactLive(sim, LIVE).action).toBe('pry_treasury_chest');
      expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
      expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);

      const p1 = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false).map((p) => p.text);
      expect(p1).toContain('E: Take gold scorpion jewel');
      expect(interactLive(sim, LIVE).action).toBe('take_treasury_jewel');
      expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);
    }

    // 2. Inside Area 4a but outside desktop reach (e.g. [8.0, -3.5, -39.962], 2.85 m > reach):
    //    prompt does NOT show and E does NOT open the chest.
    const simFar = new WalkSimulation(showcaseConfig.seed);
    pickUpTool(simFar.state.tools, 'prybar', 'main');
    placeAtChest(simFar, 8.0, -39.962);
    expect(liveInteractionPrompts(simFar.state, LIVE.eyeHeightM, false).map((p) => p.text)).not.toContain('E: Pry open chest');
    expect(interactLive(simFar, LIVE).action).toBe('none');
    expect(simFar.state.mechanisms.treasuryChestOpened).toBe(false);

    // 3. Outside Area 4a (east of east wall, in Pillars, north of north wall):
    //    neither prompt nor E can open the chest even within 2.2 m.
    const outsidePoints: ReadonlyArray<readonly [number, number, string]> = [
      [11.9, -39.962, 'outside_east'],
      [5.3, -39.75, '4'],
      [10.85, -42.8, 'outside_north'],
    ];
    for (const [x, z, areaId] of outsidePoints) {
      const simOut = new WalkSimulation(showcaseConfig.seed);
      pickUpTool(simOut.state.tools, 'prybar', 'main');
      placeAtChest(simOut, x, z);
      simOut.state.areaId = areaId;
      expect(liveInteractionPrompts(simOut.state, LIVE.eyeHeightM, false).map((p) => p.text)).not.toContain('E: Pry open chest');
      expect(interactLive(simOut, LIVE).action).toBe('none');
      expect(simOut.state.mechanisms.treasuryChestOpened).toBe(false);
    }
  });
});

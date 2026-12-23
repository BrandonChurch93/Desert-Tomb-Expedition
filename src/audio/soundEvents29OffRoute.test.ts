import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { ScorpionRig } from '../creatures/scorpion';
import { holsterTool, pickUpTool } from '../hands/tools';
import { buildLayoutColliders } from '../scenes/colliders';
import { CAMP_MAP_REST } from '../world/camp/campMap';
import { CAMP_CLOSED_CRATES } from '../world/camp/spec';
import { TREASURY_AMPHORAE } from '../world/treasury/spec';
import { DesktopEncounter } from '../walk/desktopEncounter';
import {
  dropHeldLive,
  interactLive,
  liveNumbers,
  stepLiveTicks,
  TREASURY_COINS_INTERACT_POS,
  TREASURY_POT_INTERACT_POS,
} from '../walk/live-step';
import { WalkSimulation } from '../walk/simulation';
import { SoundEventRouter } from './soundEvents';

const LIVE = liveNumbers(showcaseConfig);
const COLLIDERS = buildLayoutColliders();

function collectPlays(
  router: SoundEventRouter,
  sim: WalkSimulation,
  fn: () => void,
): Set<string> {
  const fired = new Set<string>();
  const prev = sim.snapshot();
  router.step(null, prev);
  fn();
  const next = sim.snapshot();
  for (const p of router.step(prev, next).plays) fired.add(p.cue);
  return fired;
}

function stepAndCollect(
  router: SoundEventRouter,
  sim: WalkSimulation,
  ticks: number,
  input: Parameters<typeof stepLiveTicks>[3],
): Set<string> {
  const fired = new Set<string>();
  let prev = sim.snapshot();
  router.step(null, prev);
  stepLiveTicks(sim, COLLIDERS, LIVE, input, ticks, () => {
    const cur = sim.snapshot();
    for (const p of router.step(prev, cur).plays) fired.add(p.cue);
    prev = cur;
  });
  return fired;
}

describe('494td: real-trigger verification of the 29 cues not fired on the recorded walk', () => {
  it('fires F01, F02, F10 via real off-route walking (stepLiveTicks)', () => {
    // F01: Area 1 Dig Camp desert sand (outside wooden platform x in [19.5..24.5], z in [51.5..55.5])
    const sim1 = new WalkSimulation(showcaseConfig.seed);
    sim1.state.areaId = '1';
    sim1.state.walker.x = 21;
    sim1.state.walker.z = 49;
    sim1.state.walker.yaw = 0;
    const f01 = stepAndCollect(new SoundEventRouter({ onlyPackCues: true }), sim1, 45, { forward: 1, right: 0, turn: 0, run: false });
    expect(f01.has('F01')).toBe(true);

    // F02: Area 2 Canyon / Tomb Front sand
    const sim2 = new WalkSimulation(showcaseConfig.seed);
    sim2.state.areaId = '2';
    sim2.state.walker.x = 0;
    sim2.state.walker.y = 0;
    sim2.state.walker.z = 16;
    sim2.state.walker.yaw = 0;
    const f02 = stepAndCollect(new SoundEventRouter({ onlyPackCues: true }), sim2, 45, { forward: 1, right: 0, turn: 0, run: false });
    expect(f02.has('F02')).toBe(true);

    // F10: Area 9 escape ramp sand (escapeRoomAtZ(z) === 'ramp')
    const sim3 = new WalkSimulation(showcaseConfig.seed);
    sim3.state.areaId = '9';
    sim3.state.mechanisms.escapeActive = true;
    sim3.state.walker.x = 0;
    sim3.state.walker.y = -2.2;
    sim3.state.walker.z = -12;
    sim3.state.walker.yaw = Math.PI;
    const f10 = stepAndCollect(new SoundEventRouter({ onlyPackCues: true }), sim3, 45, { forward: 1, right: 0, turn: 0, run: false });
    expect(f10.has('F10')).toBe(true);
  });

  it('fires H06, H09 (camp crate pry) and P01, P02 (camp map pickup) via real interactLive', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    pickUpTool(sim.state.tools, 'prybar', 'main');
    const crate = CAMP_CLOSED_CRATES[0];
    sim.state.areaId = '1';
    sim.state.walker.x = crate.centre[0];
    sim.state.walker.z = crate.centre[2] + 0.6;
    const cratePlays = collectPlays(new SoundEventRouter({ onlyPackCues: true }), sim, () => {
      const res = interactLive(sim, LIVE, { hand: 'main', at: [crate.centre[0], crate.centre[1] + crate.size[1] / 2, crate.centre[2]], useOnly: true });
      expect(res.action).toBe('pry_camp_crate');
    });
    expect(cratePlays.has('H06')).toBe(true);
    expect(cratePlays.has('H09')).toBe(true);

    const simMap = new WalkSimulation(showcaseConfig.seed);
    simMap.state.areaId = '1';
    simMap.state.walker.x = CAMP_MAP_REST[0];
    simMap.state.walker.z = CAMP_MAP_REST[2] + 0.5;
    const mapPlays = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simMap, () => {
      const res = interactLive(simMap, LIVE, { hand: 'main', at: [...CAMP_MAP_REST] });
      expect(res.action).toBe('pickup_map');
    });
    expect(mapPlays.has('P01')).toBe(true);
    expect(mapPlays.has('P02')).toBe(true);
  });

  it('fires H12, H13, H14, H21, H22, P27 via real dropHeldLive & interactLive (and proves P26 has no non-ground live trigger)', () => {
    // Prybar drop on sand (H12) + pick up from ground (H14)
    const simSand = new WalkSimulation(showcaseConfig.seed);
    simSand.state.areaId = '1';
    simSand.state.walker.x = 12;
    simSand.state.walker.z = 50;
    pickUpTool(simSand.state.tools, 'prybar', 'main');
    const h12 = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simSand, () => {
      dropHeldLive(simSand, COLLIDERS, LIVE, { hand: 'main', at: [12, 1.0, 49.5] });
    });
    expect(h12.has('H12')).toBe(true);
    const pryPos = simSand.state.tools.positions.prybar;
    const h14 = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simSand, () => {
      interactLive(simSand, LIVE, { hand: 'main', at: [pryPos[0], pryPos[1], pryPos[2]] });
    });
    expect(h14.has('H14')).toBe(true);

    // Prybar drop on stone (H13)
    const simStone = new WalkSimulation(showcaseConfig.seed);
    simStone.state.areaId = '4';
    simStone.state.walker.x = 0;
    simStone.state.walker.y = -3.5;
    simStone.state.walker.z = -38;
    pickUpTool(simStone.state.tools, 'prybar', 'main');
    const h13 = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simStone, () => {
      dropHeldLive(simStone, COLLIDERS, LIVE, { hand: 'main', at: [0, -2.5, -38.5] });
    });
    expect(h13.has('H13')).toBe(true);

    // Torch drop on sand (H22) and stone (H21)
    const simTorchSand = new WalkSimulation(showcaseConfig.seed);
    simTorchSand.state.areaId = '1';
    simTorchSand.state.walker.x = 12;
    simTorchSand.state.walker.z = 50;
    pickUpTool(simTorchSand.state.tools, 'torch', 'main');
    const h22 = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simTorchSand, () => {
      dropHeldLive(simTorchSand, COLLIDERS, LIVE, { hand: 'main', at: [12, 1.0, 49.5] });
    });
    expect(h22.has('H22')).toBe(true);

    const simTorchStone = new WalkSimulation(showcaseConfig.seed);
    simTorchStone.state.areaId = '4';
    simTorchStone.state.walker.x = 0;
    simTorchStone.state.walker.y = -3.5;
    simTorchStone.state.walker.z = -38;
    pickUpTool(simTorchStone.state.tools, 'torch', 'main');
    const h21 = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simTorchStone, () => {
      dropHeldLive(simTorchStone, COLLIDERS, LIVE, { hand: 'main', at: [0, -2.5, -38.5] });
    });
    expect(h21.has('H21')).toBe(true);

    // Golden mask drop -> P27 fires; holsterTool rejects mask and dropHeldLive always uses 'ground', so P26 never fires
    const simMask = new WalkSimulation(showcaseConfig.seed);
    simMask.state.areaId = '8';
    simMask.state.walker.x = 0;
    simMask.state.walker.y = -3.0;
    simMask.state.walker.z = -106.5;
    pickUpTool(simMask.state.tools, 'mask', 'main');
    expect(simMask.state.tools.inventory.mask.location).toBe('main_hand');
    expect(holsterTool(simMask.state.tools, 'mask')).toBe(false);
    const maskPlays = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simMask, () => {
      const r = dropHeldLive(simMask, COLLIDERS, LIVE, { hand: 'main', at: [0, -2.0, -106.0] });
      expect(r.action).toBe('drop');
    });
    expect(maskPlays.has('P27')).toBe(true);
    expect(maskPlays.has('P26')).toBe(false);
  });

  it('fires P07, P09, P10, P12, P17 via real Treasury interactLive (and proves P11, P18 have no live-step emitter)', () => {
    const firedAll = new Set<string>();
    const runTreasury = (setup: (sim: WalkSimulation) => void, act: (sim: WalkSimulation) => void) => {
      const sim = new WalkSimulation(showcaseConfig.seed);
      sim.state.areaId = '4a';
      sim.state.walker.y = -3.5;
      sim.state.walker.eyeY = -3.5 + LIVE.eyeHeightM;
      setup(sim);
      const plays = collectPlays(new SoundEventRouter({ onlyPackCues: true }), sim, () => act(sim));
      for (const c of plays) firedAll.add(c);
    };

    // P07 (pickup) + P09 (smash)
    runTreasury(
      (sim) => {
        sim.state.walker.x = TREASURY_POT_INTERACT_POS[0];
        sim.state.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.35;
      },
      (sim) => {
        interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_POT_INTERACT_POS] });
        interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_POT_INTERACT_POS] });
      },
    );
    // P10 (prybar break)
    runTreasury(
      (sim) => {
        pickUpTool(sim.state.tools, 'prybar', 'main');
        holsterTool(sim.state.tools, 'prybar');
        sim.state.walker.x = TREASURY_POT_INTERACT_POS[0];
        sim.state.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.35;
      },
      (sim) => {
        interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_POT_INTERACT_POS], useOnly: true });
      },
    );
    // P12 (jar break)
    runTreasury(
      (sim) => {
        const jar = TREASURY_AMPHORAE[0];
        sim.state.walker.x = jar.centre[0] - 0.5;
        sim.state.walker.z = jar.centre[2];
      },
      (sim) => {
        const jar = TREASURY_AMPHORAE[0];
        interactLive(sim, LIVE, { hand: 'main', at: [jar.centre[0], -2.95, jar.centre[2]], useOnly: true });
      },
    );
    // P17 (coins drop)
    runTreasury(
      (sim) => {
        sim.state.walker.x = TREASURY_COINS_INTERACT_POS[0];
        sim.state.walker.z = TREASURY_COINS_INTERACT_POS[2] + 0.35;
      },
      (sim) => {
        interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_COINS_INTERACT_POS], useOnly: true });
      },
    );

    expect(firedAll.has('P07')).toBe(true);
    expect(firedAll.has('P09')).toBe(true);
    expect(firedAll.has('P10')).toBe(true);
    expect(firedAll.has('P12')).toBe(true);
    expect(firedAll.has('P17')).toBe(true);
    // Named defects: live-step.ts:295-326 never emits treasury_shards_scatter (P11) or treasury_coin_single_drop (P18)
    expect(firedAll.has('P11')).toBe(false);
    expect(firedAll.has('P18')).toBe(false);
  });

  it('fires C04 via real DesktopEncounter.stepCreature (and proves H04 never fires on real DesktopEncounter.use swing)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    sim.state.areaId = '7';
    sim.state.mechanisms.scorpionEmerged = true;
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -95.0;
    sim.state.walker.yaw = Math.PI;
    pickUpTool(sim.state.tools, 'prybar', 'main');

    const rig = new ScorpionRig(showcaseConfig.seed);
    const encounter = new DesktopEncounter();
    const router = new SoundEventRouter({ onlyPackCues: true });
    const fired = new Set<string>();
    let prev = sim.snapshot();
    router.step(null, prev);

    // Trigger real desktop prybar swing (use) + step creature emerge across > 0.85 m
    const swingRes = encounter.use(sim.state);
    expect(swingRes?.action).toBe('swing_prybar');
    for (let i = 0; i < 180; i++) {
      sim.state.tick += 1;
      sim.state.elapsedSeconds += 1 / 60;
      encounter.stepCreature(sim.state, rig);
      const cur = sim.snapshot();
      for (const p of router.step(prev, cur).plays) fired.add(p.cue);
      prev = cur;
    }
    expect(fired.has('C04')).toBe(true);
    // Named defect: DesktopEncounter.use() pushes no WalkEvent, and line 152 only logs on hit (when scorpionHitsTaken already incremented)
    expect(fired.has('H04')).toBe(false);
  });

  it('fires U03, U04, U05, U06, and M27 via real set-back triggers (and proves M35 has no normal-play trigger)', () => {
    const fired = new Set<string>();

    // U04 + M27 + U06 via real Key Room spiked ceiling drop reaching walker eyes
    const simCeil = new WalkSimulation(showcaseConfig.seed);
    simCeil.state.areaId = '6';
    simCeil.state.walker.x = 0;
    simCeil.state.walker.y = -3.5;
    simCeil.state.walker.z = -68;
    simCeil.state.mechanisms.keyTaken = true;
    simCeil.state.mechanisms.keyRoomTrapActive = true;
    simCeil.state.mechanisms.keyRoomCeilingDropM = 0.72;
    const routerCeil = new SoundEventRouter({ onlyPackCues: true });
    let prev = simCeil.snapshot();
    routerCeil.step(null, prev);
    for (let i = 0; i < 240; i++) {
      simCeil.runScript([{ kind: 'wait', seconds: 1 / 60 }]);
      const cur = simCeil.snapshot();
      for (const p of routerCeil.step(prev, cur).plays) fired.add(p.cue);
      prev = cur;
    }
    expect(fired.has('U04')).toBe(true);
    expect(fired.has('M27')).toBe(true);
    expect(fired.has('U06')).toBe(true);

    // U03 via real dart trap set-back
    const simU03 = new WalkSimulation(showcaseConfig.seed);
    const u03 = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simU03, () => {
      simU03.triggerSetBack('sb_ramp_dart');
    });
    expect(u03.has('U03')).toBe(true);

    // U05 via real bridge-fall set-back
    const simU05 = new WalkSimulation(showcaseConfig.seed);
    const u05 = collectPlays(new SoundEventRouter({ onlyPackCues: true }), simU05, () => {
      simU05.triggerSetBack('sb_bridge_fall');
    });
    expect(u05.has('U05')).toBe(true);

    // M35 (Ruling 538sf): jam wedges prybar in gear_recess (no M35); once slabs finish lifting, pulling it free fires M35 once
    const simM35 = new WalkSimulation(showcaseConfig.seed);
    simM35.state.areaId = '6';
    simM35.state.walker.x = -1.9;
    simM35.state.walker.y = -3.5;
    simM35.state.walker.z = -68.8;
    simM35.state.mechanisms.keyRoomTrapActive = true;
    simM35.state.mechanisms.keyRoomDoorDropProgress = 1;
    simM35.state.tools.inventory.key.location = 'rides_at';
    pickUpTool(simM35.state.tools, 'prybar', 'main');
    const routerM35 = new SoundEventRouter({ onlyPackCues: true });
    const jamPlays = collectPlays(routerM35, simM35, () => {
      interactLive(simM35, LIVE);
    });
    expect(simM35.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(jamPlays.has('M35')).toBe(false);
    stepLiveTicks(simM35, buildLayoutColliders(), LIVE, { forward: 0, right: 0, turn: 0, run: false }, Math.ceil(3.1 * 60));
    const pullPlays = collectPlays(routerM35, simM35, () => {
      interactLive(simM35, LIVE);
    });
    expect(simM35.state.mechanisms.keyRoomGearsJammed).toBe(false);
    expect(pullPlays.has('M35')).toBe(true);
  });
});

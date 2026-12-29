import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { SoundEventRouter } from '../../audio/soundEvents';
import { pickUpTool } from '../../hands/tools';
import { buildLayoutColliders } from '../../scenes/colliders';
import {
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { WalkSimulation } from '../../walk/simulation';
import { KEYROOM_GEAR_RECESS } from './spec';

const LIVE = liveNumbers(showcaseConfig);
const SESSION = sessionNumbers(showcaseConfig);

const makeHand = (
  pos: [number, number, number],
  grip: number,
  tracked: boolean,
): SessionHandSample => ({
  kind: tracked ? 'hand' : 'controller',
  position: pos,
  quaternion: [0, 0, 0, 1],
  squeeze: tracked ? 0 : grip,
  pinch: tracked ? grip : 0,
  stick: [0, 0],
  stickPressed: false,
});

const makeSample = (
  headPos: [number, number, number],
  left: SessionHandSample,
  right: SessionHandSample,
): SessionSample => ({
  head: { position: headPos, quaternion: [0, 0, 0, 1] },
  left,
  right,
});

function collectM35(router: SoundEventRouter, sim: WalkSimulation, fn: () => void): number {
  const prev = sim.snapshot();
  fn();
  const next = sim.snapshot();
  let count = 0;
  for (const p of router.step(prev, next).plays) {
    if (p.cue === 'M35') count += 1;
  }
  return count;
}

function setupKeyRoomAtGears(): { sim: WalkSimulation; colliders: ReturnType<typeof buildLayoutColliders> } {
  const sim = new WalkSimulation(showcaseConfig.seed);
  const colliders = buildLayoutColliders();
  sim.state.areaId = '6';
  sim.state.walker.x = -1.9;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = -68.8;
  sim.state.mechanisms.keyRoomTrapActive = true;
  sim.state.mechanisms.keyRoomDoorDropProgress = 1;
  sim.state.mechanisms.keyRoomDoorsLockedOpen = false;
  sim.state.mechanisms.keyRoomGearsJammed = false;
  sim.state.tools.inventory.key.location = 'rides_at';
  sim.state.tools.inventory.key.everPickedUp = true;
  sim.state.tools.inventory.torch.location = 'other_hand';
  sim.state.tools.inventory.torch.lit = true;
  sim.state.tools.inventory.torch.everPickedUp = true;
  pickUpTool(sim.state.tools, 'prybar', 'main');
  return { sim, colliders };
}

function barLocalPos(sim: WalkSimulation): [number, number, number] {
  const bp = sim.state.tools.positions.prybar;
  return [
    bp[0] - sim.state.walker.x,
    bp[1] - sim.state.walker.y,
    bp[2] - sim.state.walker.z,
  ];
}

function gearLocalPos(sim: WalkSimulation): [number, number, number] {
  const g = KEYROOM_GEAR_RECESS.largeGearCenter;
  return [
    g[0] - sim.state.walker.x,
    g[1] - sim.state.walker.y,
    g[2] - sim.state.walker.z,
  ];
}

function walkTo(
  sim: WalkSimulation,
  colliders: ReturnType<typeof buildLayoutColliders>,
  targetX: number,
  targetZ: number,
): void {
  for (let i = 0; i < 600; i++) {
    const dx = targetX - sim.state.walker.x;
    const dz = targetZ - sim.state.walker.z;
    if (Math.hypot(dx, dz) < 0.25) return;
    sim.state.walker.yaw = Math.atan2(-dx, -dz);
    stepLiveTicks(sim, colliders, LIVE, { forward: 1, right: 0, turn: 0, run: true }, 4);
  }
  throw new Error(`Did not reach [${targetX}, ${targetZ}]; stuck at [${sim.state.walker.x.toFixed(2)}, ${sim.state.walker.z.toFixed(2)}]`);
}

describe('Ruling 538sf (494tj): pulling the wedged pry bar free of Key Room gears', () => {
  it('desktop E: wedges on jam (no M35), blocks prompt/pull while slabs lift, pulls once slabs are up with M35 once, never re-arms', () => {
    const { sim, colliders } = setupKeyRoomAtGears();
    const router = new SoundEventRouter({ onlyPackCues: true });

    // 1. Jam with E -> wedged in gear_recess, no M35
    let jamRes!: ReturnType<typeof interactLive>;
    const m35OnJam = collectM35(router, sim, () => {
      jamRes = interactLive(sim, LIVE);
    });
    expect(jamRes.action).toBe('jam_gears');
    expect(m35OnJam).toBe(0);
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(sim.state.mechanisms.keyRoomTrapActive).toBe(false);
    expect(sim.state.mechanisms.keyRoomDoorsLockedOpen).toBe(true);

    // 2. Mid-lift (1.5 s): slabs still lifting -> no pull prompt, E cannot pull
    stepLiveTicks(sim, colliders, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 90);
    expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);
    const midPrompts = liveInteractionPrompts(sim.state, 6, false).map((p) => p.text);
    expect(midPrompts.some((l) => /pull pry bar/i.test(l))).toBe(false);
    let midRes!: ReturnType<typeof interactLive>;
    const m35Mid = collectM35(router, sim, () => {
      midRes = interactLive(sim, LIVE);
    });
    expect(midRes.action).not.toBe('pull_prybar_from_gears');
    expect(m35Mid).toBe(0);
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);

    // 3. Wait until slabs are fully up -> pull prompt appears, E pulls bar into main_hand & fires M35 once
    stepLiveTicks(sim, colliders, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 120);
    expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(0);
    const upPrompts = liveInteractionPrompts(sim.state, 6, false).map((p) => p.text);
    expect(upPrompts).toContain('E: Take pry bar — doors stay open');

    let pullRes!: ReturnType<typeof interactLive>;
    const m35OnPull = collectM35(router, sim, () => {
      pullRes = interactLive(sim, LIVE);
    });
    expect(pullRes.action).toBe('pull_prybar_from_gears');
    expect(m35OnPull).toBe(1);
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
    expect(sim.state.mechanisms.keyRoomTrapActive).toBe(false);
    expect(sim.state.mechanisms.keyRoomDoorsLockedOpen).toBe(true);

    // 4. Second E press does not re-fire M35 or re-arm room
    const m35Again = collectM35(router, sim, () => {
      interactLive(sim, LIVE);
    });
    expect(m35Again).toBe(0);
    expect(sim.state.mechanisms.keyRoomTrapActive).toBe(false);
    expect(sim.state.mechanisms.keyRoomDoorsLockedOpen).toBe(true);
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
  });

  for (const mode of [
    { name: 'controllers', tracked: false },
    { name: 'tracked hands', tracked: true },
  ] as const) {
    it(`${mode.name}: touch-jam wedges bar (no M35), held or early grip cannot pull, fresh grip once slabs are up pulls bar & fires M35 once`, () => {
      const { sim, colliders } = setupKeyRoomAtGears();
      const router = new SoundEventRouter({ onlyPackCues: true });
      const st = newSessionRigState();
      const head: [number, number, number] = [0, 1.6, 0];
      const leftRest = makeHand([-0.35, 1.25, -0.25], 1, mode.tracked);
      sim.state.walker.x = -1.95;
      sim.state.walker.z = -68.8;
      const gLocal = gearLocalPos(sim);

      // Seed held grip away from gears before touching gears
      stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand([0, 1.4, -0.2], 1, mode.tracked)), 1);

      // 1. Touch gears while holding prybar -> jams & wedges in gear_recess, no M35
      const m35Jam = collectM35(router, sim, () => {
        stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(gLocal, 1, mode.tracked)), 1);
      });
      expect(m35Jam).toBe(0);
      expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');

      // 2. Keeping grip closed while slabs lift does NOT pull it
      stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 1, mode.tracked)), 60);
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');

      // 3. Release grip (no drop), then fresh grip while slabs are STILL lifting -> blocked
      stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 0, mode.tracked)), 1);
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);
      const m35Early = collectM35(router, sim, () => {
        stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 1, mode.tracked)), 1);
      });
      expect(m35Early).toBe(0);
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');

      // 4. Open hand and wait until slabs are fully up
      stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 0, mode.tracked)), 150);
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(0);

      // 5. Fresh grip at the wedged bar pulls it into main_hand & fires M35 once
      let pullOut!: ReturnType<typeof stepSessionFrame>;
      const m35Pull = collectM35(router, sim, () => {
        pullOut = stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 1, mode.tracked)), 1);
      });
      expect(pullOut.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
      expect(m35Pull).toBe(1);
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
      expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
      expect(sim.state.mechanisms.keyRoomTrapActive).toBe(false);
      expect(sim.state.mechanisms.keyRoomDoorsLockedOpen).toBe(true);

      // 6. Another release + fresh grip at the gears does not re-fire M35 or re-arm
      stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand([0, 1.4, -0.2], 0, mode.tracked)), 1);
      const m35Again = collectM35(router, sim, () => {
        stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(gLocal, 1, mode.tracked)), 1);
      });
      expect(m35Again).toBe(0);
      expect(sim.state.mechanisms.keyRoomTrapActive).toBe(false);
      expect(sim.state.mechanisms.keyRoomDoorsLockedOpen).toBe(true);
    });
  }

  for (const inputMode of ['desktop', 'controllers', 'tracked hands'] as const) {
    it(`Condition (b) no dead end (${inputMode}): leave Key Room through Door 4 to Gallery without the bar, return through Door 4, and pull it free`, () => {
      const { sim, colliders } = setupKeyRoomAtGears();
      const router = new SoundEventRouter({ onlyPackCues: true });

      // Jam gears and wait for slabs to lift completely
      expect(interactLive(sim, LIVE).action).toBe('jam_gears');
      stepLiveTicks(sim, colliders, LIVE, { forward: 0, right: 0, turn: 0, run: false }, Math.ceil(3.1 * 60));
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(0);
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');

      // Walk out through Door 4 into Area 7 (Gallery of Kings) WITHOUT pulling the pry bar
      walkTo(sim, colliders, 0, -69.2);
      walkTo(sim, colliders, 0, -73.0);
      expect(sim.state.areaId).toBe('7');
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');

      // Walk BACK through Door 4 into Area 6 (Key Room) and return to the gears
      walkTo(sim, colliders, 0, -69.0);
      expect(sim.state.areaId).toBe('6');
      walkTo(sim, colliders, -1.9, -68.8);

      // Pull the bar free in the tested input mode
      let m35Count = 0;
      if (inputMode === 'desktop') {
        let res!: ReturnType<typeof interactLive>;
        m35Count = collectM35(router, sim, () => {
          res = interactLive(sim, LIVE);
        });
        expect(res.action).toBe('pull_prybar_from_gears');
      } else {
        const tracked = inputMode === 'tracked hands';
        const st = newSessionRigState();
        const head: [number, number, number] = [0, 1.6, 0];
        const leftRest = makeHand([-0.35, 1.25, -0.25], 1, tracked);
        sim.state.walker.yaw = 0;
        // Open hand frame, then fresh grip at wedged bar
        stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 0, tracked)), 1);
        let pullOut!: ReturnType<typeof stepSessionFrame>;
        m35Count = collectM35(router, sim, () => {
          pullOut = stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 1, tracked)), 1);
        });
        expect(pullOut.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
      }

      expect(m35Count).toBe(1);
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
      expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
      expect(sim.state.mechanisms.keyRoomTrapActive).toBe(false);
      expect(sim.state.mechanisms.keyRoomDoorsLockedOpen).toBe(true);
    });
  }

  it('Condition (c) set-backs: wedged bar stays wedged on non-ceiling set-back; pulled bar follows normal set-back rules', () => {
    const { sim, colliders } = setupKeyRoomAtGears();

    // Jam gears and wait for slabs to lift
    expect(interactLive(sim, LIVE).action).toBe('jam_gears');
    stepLiveTicks(sim, colliders, LIVE, { forward: 0, right: 0, turn: 0, run: false }, Math.ceil(3.1 * 60));
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');

    // Trigger Gallery scorpion set-back while bar is still wedged -> stays wedged
    sim.triggerSetBack('sb_gallery_scorpion');
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(sim.state.mechanisms.keyRoomDoorsLockedOpen).toBe(true);

    // Return to gears and pull it free
    sim.state.areaId = '6';
    sim.state.walker.x = -1.9;
    sim.state.walker.z = -68.8;
    expect(interactLive(sim, LIVE).action).toBe('pull_prybar_from_gears');
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);

    // Trigger Gallery scorpion set-back AFTER pull -> bar stays carried (not returned to gear_recess)
    sim.triggerSetBack('sb_gallery_scorpion');
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
  });

  for (const mode of ['desktop', 'headset'] as const) {
    it(`Ruling 538sj (a) no-dead-end scorpion recovery (${mode}): leave Key Room with bar wedged, hit strike_scorpion_blocked, return, pull bar, and defeat scorpion`, () => {
      const { sim, colliders } = setupKeyRoomAtGears();
      const m = sim.state.mechanisms;

      // 1. Jam gears and wait for slabs to lift completely, leaving bar wedged
      expect(interactLive(sim, LIVE).action).toBe('jam_gears');
      stepLiveTicks(sim, colliders, LIVE, { forward: 0, right: 0, turn: 0, run: false }, Math.ceil(3.1 * 60));
      expect(m.keyRoomDoorDropProgress).toBe(0);
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');

      // 2. Walk out of Key Room through Door 4 into Area 7 (Gallery) and reach the giant scorpion
      walkTo(sim, colliders, 0, -69.2);
      walkTo(sim, colliders, 0, -73.0);
      expect(sim.state.areaId).toBe('7');
      walkTo(sim, colliders, 0, -82.5);
      m.scorpionEmerged = true;
      m.scorpionPosition = [0, -3.5, -84.5];

      // 3. Try to strike scorpion without the bar -> strike_scorpion_blocked
      const st = newSessionRigState();
      const head: [number, number, number] = [0, 1.6, 0];
      const leftRest = makeHand([-0.35, 1.25, -0.25], 1, false);
      if (mode === 'desktop') {
        expect(interactLive(sim, LIVE).action).toBe('strike_scorpion_blocked');
      } else {
        sim.state.walker.yaw = 0;
        const sLocal: [number, number, number] = [
          m.scorpionPosition[0] - sim.state.walker.x,
          -2.5 - sim.state.walker.y,
          m.scorpionPosition[2] - sim.state.walker.z,
        ];
        stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(sLocal, 0, false)), 1);
        const blocked = stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, { ...makeHand(sLocal, 0, false), pinch: 1 }), 1);
        expect(blocked.actions.some((a) => a.action === 'strike_scorpion_blocked')).toBe(true);
        stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(sLocal, 0, false)), 1);
      }
      expect(m.scorpionDefeated).toBe(false);

      // 4. Walk back through Door 4 into Key Room (nothing locks) and pull the wedged bar free
      walkTo(sim, colliders, 0, -73.0);
      walkTo(sim, colliders, 0, -69.0);
      expect(sim.state.areaId).toBe('6');
      walkTo(sim, colliders, -1.9, -68.8);
      if (mode === 'desktop') {
        expect(interactLive(sim, LIVE).action).toBe('pull_prybar_from_gears');
      } else {
        sim.state.walker.yaw = 0;
        stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 0, false)), 1);
        const pulled = stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(barLocalPos(sim), 1, false)), 1);
        expect(pulled.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
      }
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
      expect(m.keyRoomGearsJammed).toBe(false);

      // 5. Walk back through Door 4 to the scorpion and defeat it with the retrieved bar
      walkTo(sim, colliders, 0, -69.2);
      walkTo(sim, colliders, 0, -73.0);
      expect(sim.state.areaId).toBe('7');
      walkTo(sim, colliders, 0, -82.5);
      for (let hit = 0; hit < m.scorpionHitsRequired + 2 && !m.scorpionDefeated; hit++) {
        const sp = m.scorpionPosition;
        walkTo(sim, colliders, sp[0], sp[2] + 2.0);
        if (mode === 'desktop') {
          expect(interactLive(sim, LIVE).action).toBe('strike_scorpion');
        } else {
          sim.state.walker.yaw = 0;
          const sLocal: [number, number, number] = [
            sp[0] - sim.state.walker.x,
            -2.5 - sim.state.walker.y,
            sp[2] - sim.state.walker.z,
          ];
          stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(sLocal, 1, false)), 1);
          const strike = stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, { ...makeHand(sLocal, 1, false), pinch: 1 }), 1);
          expect(strike.actions.some((a) => a.action === 'strike_scorpion')).toBe(true);
          stepSessionFrame(sim, colliders, LIVE, SESSION, st, makeSample(head, leftRest, makeHand(sLocal, 1, false)), 1);
        }
        stepLiveTicks(sim, colliders, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 40);
      }
      expect(m.scorpionDefeated).toBe(true);
    });
  }
});

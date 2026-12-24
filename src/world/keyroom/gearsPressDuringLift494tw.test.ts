import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { SoundEventRouter } from '../../audio/soundEvents';
import { holsterTool, pickUpTool, stepToolSystem } from '../../hands/tools';
import { buildLayoutColliders } from '../../scenes/colliders';
import {
  interactLive,
  KEYROOM_WALL_TORCH_REACH_M,
  KEYROOM_WALL_TORCH_TOUCH_M,
  keyRoomWallTorchInReach,
  liveInteractionPrompts,
  liveNumbers,
  ridingToolWorldPosition,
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
import { KEYROOM_GEAR_RECESS, KEYROOM_TORCHES } from './spec';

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

const IDLE = { forward: 0, right: 0, turn: 0, run: false } as const;
const setBackCount = (sim: WalkSimulation): number =>
  sim.state.events.filter((e) => e.type === 'setback').length;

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

function setupColdKeyRoomAtGears(walkerX = -1.9, walkerZ = -68.8) {
  const sim = new WalkSimulation(showcaseConfig.seed);
  const colliders = buildLayoutColliders();
  sim.state.areaId = '6';
  sim.state.walker.x = walkerX;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = walkerZ;
  sim.state.mechanisms.keyRoomTrapActive = true;
  sim.state.mechanisms.keyRoomDoorDropProgress = 1;
  sim.state.mechanisms.keyRoomDoorsLockedOpen = false;
  sim.state.mechanisms.keyRoomGearsJammed = false;
  sim.state.mechanisms.keyRoomWallTorchesLit = [false, false];
  sim.state.tools.inventory.key.location = 'rides_at';
  sim.state.tools.inventory.key.everPickedUp = true;
  sim.state.tools.inventory.torch.location = 'other_hand';
  sim.state.tools.inventory.torch.lit = true;
  sim.state.tools.inventory.torch.everPickedUp = true;
  pickUpTool(sim.state.tools, 'prybar', 'main');
  return { sim, colliders };
}

function localOf(sim: WalkSimulation, world: readonly [number, number, number]): [number, number, number] {
  return [
    world[0] - sim.state.walker.x,
    world[1] - sim.state.walker.y,
    world[2] - sim.state.walker.z,
  ];
}

describe('Job 494tw (Ruling 538sq) — gears press during lift & wedged bar point', () => {
  it('Observation 2: game uses [-2.76, -2.06, -69.18] from KEYROOM_GEAR_RECESS.largeGearCenter', () => {
    const { sim } = setupColdKeyRoomAtGears(-1.9, -68.8);
    expect(KEYROOM_GEAR_RECESS.largeGearCenter).toEqual([-2.9, -2.02, -69.18]);
    const jam = interactLive(sim, LIVE);
    expect(jam.action).toBe('jam_gears');
    const bp = sim.state.tools.positions.prybar;
    expect(bp[0]).toBeCloseTo(-2.76, 6);
    expect(bp[1]).toBeCloseTo(-2.06, 6);
    expect(bp[2]).toBeCloseTo(-69.18, 6);

    const flame = KEYROOM_TORCHES[0].flamePos;
    const walkerDist2d = Math.hypot(flame[0] - (-1.9), flame[2] - (-68.8));
    const barDist3d = Math.hypot(flame[0] - bp[0], flame[1] - bp[1], flame[2] - bp[2]);
    expect(walkerDist2d).toBeLessThanOrEqual(KEYROOM_WALL_TORCH_REACH_M);
    expect(barDist3d).toBeGreaterThan(KEYROOM_WALL_TORCH_TOUCH_M);
  });

  it('Desktop keys (cold start): E at gears during lift waits instead of lighting far wall torch; pull and torch light work after', () => {
    const { sim, colliders } = setupColdKeyRoomAtGears(-1.4, -68.8);
    const router = new SoundEventRouter();
    expect(setBackCount(sim)).toBe(0);

    // 1. Jam with E -> wedged in gear_recess, slabs lifting
    let jamAction = '';
    const m35OnJam = collectM35(router, sim, () => {
      jamAction = interactLive(sim, LIVE).action;
    });
    expect(jamAction).toBe('jam_gears');
    expect(m35OnJam).toBe(0);
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);
    expect(sim.state.mechanisms.keyRoomWallTorchesLit[0]).toBe(false);

    // 2. Halfway through the lift (~1.5 s), press E -> pull_prybar_wait, NOT light_keyroom_torch
    stepLiveTicks(sim, colliders, LIVE, IDLE, 90);
    expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);
    expect(keyRoomWallTorchInReach(sim.state, false)).toBe(-1);

    let earlyAction = '';
    const m35Early = collectM35(router, sim, () => {
      earlyAction = interactLive(sim, LIVE).action;
    });
    expect(earlyAction).toBe('pull_prybar_wait');
    expect(m35Early).toBe(0);
    expect(sim.state.mechanisms.keyRoomWallTorchesLit[0]).toBe(false);
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    expect(sim.state.tools.doorSealMessages).toHaveLength(1);
    const waitText = sim.state.tools.doorSealMessages[0].text.toLowerCase();
    expect(waitText).toContain('wait');
    expect(waitText).not.toContain('pull');
    expect(waitText).not.toContain('free');
    const promptsDuringLift = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false);
    expect(promptsDuringLift.some((p) => /pull|free/i.test(p.text))).toBe(false);

    // 3. Finish lift -> E pulls pry bar free (M35 once), clears wait message, torch stays unlit
    stepLiveTicks(sim, colliders, LIVE, IDLE, 180);
    expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(0);
    let pullAction = '';
    const m35Pull = collectM35(router, sim, () => {
      pullAction = interactLive(sim, LIVE).action;
    });
    expect(pullAction).toBe('pull_prybar_from_gears');
    expect(m35Pull).toBe(1);
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    expect(sim.state.tools.doorSealMessages).toHaveLength(0);
    expect(sim.state.mechanisms.keyRoomWallTorchesLit[0]).toBe(false);

    // 4. After pulling bar, E lights the far wall torch normally
    const light = interactLive(sim, LIVE);
    expect(light.action).toBe('light_keyroom_torch');
    expect(sim.state.mechanisms.keyRoomWallTorchesLit[0]).toBe(true);
    expect(setBackCount(sim)).toBe(0);
  });

  for (const tracked of [false, true]) {
    const label = tracked ? 'Tracked hands' : 'Controllers';
    it(`${label} (cold start): empty right grip at wedged bar during lift waits instead of lighting far wall torch`, () => {
      const { sim, colliders } = setupColdKeyRoomAtGears(-1.9, -68.8);
      const rig = newSessionRigState();
      const router = new SoundEventRouter();
      const head: [number, number, number] = [0, 1.6, 0];
      const leftTorchHand: [number, number, number] = [-0.25, 1.0, -0.2];
      expect(setBackCount(sim)).toBe(0);

      // Ruling 538tw: in a headset an empty press at range no longer jams the gears. The pry bar is drawn
      // from the belt first (the open hand at its riding point, then closed there), then carried to the gear.
      // As in play: the torch hand is already shut on the torch and the pry bar rides on the belt.
      rig.closed.other = true;
      holsterTool(sim.state.tools, 'prybar');
      stepToolSystem(sim.state.tools, 0, [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z], LIVE.eyeHeightM, true);
      expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
      const barRide = localOf(sim, ridingToolWorldPosition(sim.state.walker, 'prybar', sim.state.tools.positions.prybar));
      for (const grip of [0, 1]) {
        stepSessionFrame(
          sim,
          colliders,
          LIVE,
          SESSION,
          rig,
          makeSample(head, makeHand(leftTorchHand, 1, tracked), makeHand(barRide, grip, tracked)),
          1,
        );
      }
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
      expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);

      // 1. Touch large gear while holding pry bar -> jams & wedges in gear_recess
      const m35Jam = collectM35(router, sim, () => {
        stepSessionFrame(
          sim,
          colliders,
          LIVE,
          SESSION,
          rig,
          makeSample(head, makeHand(leftTorchHand, 1, tracked), makeHand(localOf(sim, KEYROOM_GEAR_RECESS.largeGearCenter), 1, tracked)),
          1,
        );
      });
      expect(m35Jam).toBe(0);
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);
      expect(sim.state.mechanisms.keyRoomWallTorchesLit[0]).toBe(false);

      // 2. Release grip & advance partway through lift (~1.5 s)
      const bpLocal = localOf(sim, sim.state.tools.positions.prybar);
      stepSessionFrame(
        sim,
        colliders,
        LIVE,
        SESSION,
        rig,
        makeSample(head, makeHand(leftTorchHand, 1, tracked), makeHand(bpLocal, 0, tracked)),
        1,
      );
      stepLiveTicks(sim, colliders, LIVE, IDLE, 90);
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);

      // 3. Empty right squeeze/pinch at the wedged bar during lift -> pull_prybar_wait, NOT light_keyroom_torch
      let earlyActions: string[] = [];
      const m35Early = collectM35(router, sim, () => {
        const res = stepSessionFrame(
          sim,
          colliders,
          LIVE,
          SESSION,
          rig,
          makeSample(head, makeHand(leftTorchHand, 1, tracked), makeHand(bpLocal, 1, tracked)),
          1,
        );
        earlyActions = res.actions.map((a) => a.action);
      });
      expect(earlyActions).toContain('pull_prybar_wait');
      expect(earlyActions).not.toContain('light_keyroom_torch');
      expect(m35Early).toBe(0);
      expect(sim.state.mechanisms.keyRoomWallTorchesLit[0]).toBe(false);
      expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
      expect(sim.state.tools.doorSealMessages).toHaveLength(1);
      expect(sim.state.tools.doorSealMessages[0].text.toLowerCase()).not.toMatch(/pull|free/);

      // 4. Release grip & wait for slabs to finish lifting
      stepSessionFrame(
        sim,
        colliders,
        LIVE,
        SESSION,
        rig,
        makeSample(head, makeHand(leftTorchHand, 1, tracked), makeHand(bpLocal, 0, tracked)),
        1,
      );
      stepLiveTicks(sim, colliders, LIVE, IDLE, 180);
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(0);

      // 5. Fresh empty right squeeze/pinch at the wedged bar -> pulls pry bar free (M35 once), clears wait message
      let pullActions: string[] = [];
      const m35Pull = collectM35(router, sim, () => {
        const res = stepSessionFrame(
          sim,
          colliders,
          LIVE,
          SESSION,
          rig,
          makeSample(head, makeHand(leftTorchHand, 1, tracked), makeHand(bpLocal, 1, tracked)),
          1,
        );
        pullActions = res.actions.map((a) => a.action);
      });
      expect(pullActions).toContain('pull_prybar_from_gears');
      expect(m35Pull).toBe(1);
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
      expect(sim.state.tools.doorSealMessages).toHaveLength(0);
      expect(sim.state.mechanisms.keyRoomWallTorchesLit[0]).toBe(false);
      expect(setBackCount(sim)).toBe(0);
    });
  }
});

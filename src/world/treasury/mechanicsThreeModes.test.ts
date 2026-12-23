import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { holsterTool, pickUpTool } from '../../hands/tools';
import { buildLayoutColliders } from '../../scenes/colliders';
import {
  dropHeldLive,
  interactLive,
  liveNumbers,
  stepLiveTicks,
  TREASURY_COINS_INTERACT_POS,
  TREASURY_POT_INTERACT_POS,
} from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { WalkSimulation } from '../../walk/simulation';
import { TREASURY_AMPHORAE, TREASURY_AREA_ID, TREASURY_DOOR } from './spec';

const LIVE = liveNumbers(showcaseConfig);
const SESSION = sessionNumbers(showcaseConfig);
const COLLIDERS = buildLayoutColliders();
const EYE_H = LIVE.eyeHeightM;
const FLOOR_Y = -3.5;

const IDENTITY_Q = [0, 0, 0, 1] as const;
const FACE_EAST_Q = [0, -Math.SQRT1_2, 0, Math.SQRT1_2] as const; // yaw = -pi/2
const FACE_WEST_Q = [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const; // yaw = +pi/2

function givePrybar(sim: WalkSimulation): void {
  pickUpTool(sim.state.tools, 'prybar', 'main');
  holsterTool(sim.state.tools, 'prybar');
}

function makeHand(
  kind: 'hand' | 'controller',
  pos: readonly [number, number, number],
  opts: Partial<Pick<SessionHandSample, 'squeeze' | 'pinch' | 'stick' | 'stickPressed'>> = {},
): SessionHandSample {
  return {
    kind,
    position: [pos[0], pos[1], pos[2]],
    quaternion: IDENTITY_Q,
    squeeze: opts.squeeze ?? 0,
    pinch: opts.pinch ?? 0,
    stick: opts.stick ?? [0, 0],
    stickPressed: opts.stickPressed ?? false,
  };
}

/** Local hand position in session floor space for a given world target when walker is at (wx, wy, wz) with yaw = 0. */
function localOffset(wx: number, wy: number, wz: number, target: readonly [number, number, number]): [number, number, number] {
  return [target[0] - wx, target[1] - wy, target[2] - wz];
}

describe('Treasury mechanics on 97th — three modes (tracked hands, controllers, desktop keys)', () => {
  it('tracked hands: doorway both ways, chest open, jewel take (final), pots touched, coins touched', () => {
    const sim = new WalkSimulation(42);
    const input = newSessionRigState();
    sim.state.walker.x = 4.6;
    sim.state.walker.y = FLOOR_Y;
    sim.state.walker.z = TREASURY_DOOR.centre[2];
    sim.state.walker.eyeY = FLOOR_Y + EYE_H;
    sim.state.walker.yaw = -Math.PI / 2;
    sim.state.areaId = '4';
    givePrybar(sim);

    // 1. Doorway entry (Hall -> Treasury) via tracked-hands arm-swing facing east (+X forward)
    for (let i = 0; i < 180; i++) {
      const swing = Math.sin(i * 0.12) * 0.22;
      const sample: SessionSample = {
        head: { position: [0, EYE_H, 0], quaternion: FACE_EAST_Q },
        left: makeHand('hand', [0.25 + swing, 1.05, -0.25]),
        right: makeHand('hand', [0.25 - swing, 1.05, 0.25]),
      };
      stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, input, sample, 1);
    }
    const entryX = sim.state.walker.x;
    const entryArea = sim.state.areaId;
    expect(entryX).toBeGreaterThan(6.0);
    expect(entryArea).toBe(TREASURY_AREA_ID);

    // 2. Doorway exit (Treasury -> Hall) via tracked-hands arm-swing facing west (-X forward)
    const exitInput = newSessionRigState();
    sim.state.walker.yaw = Math.PI / 2;
    for (let i = 0; i < 180; i++) {
      const swing = Math.sin(i * 0.12) * 0.22;
      const sample: SessionSample = {
        head: { position: [0, EYE_H, 0], quaternion: FACE_WEST_Q },
        left: makeHand('hand', [-0.25 - swing, 1.05, 0.25]),
        right: makeHand('hand', [-0.25 + swing, 1.05, -0.25]),
      };
      stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, exitInput, sample, 1);
    }
    const exitX = sim.state.walker.x;
    const exitArea = sim.state.areaId;
    expect(exitX).toBeLessThan(5.0);
    expect(exitArea).toBe('4');

    // 3. Chest open by tracked-hand pinch from west stand spot (x=9.049, z=-39.962)
    const handInput = newSessionRigState();
    sim.state.areaId = TREASURY_AREA_ID;
    sim.state.walker.x = 9.049;
    sim.state.walker.y = FLOOR_Y;
    sim.state.walker.z = -39.962;
    sim.state.walker.eyeY = FLOOR_Y + EYE_H;
    sim.state.walker.yaw = 0;
    const chestHandLocal = localOffset(9.049, FLOOR_Y, -39.962, [9.931, -2.6, -39.962]);
    const fChest = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', chestHandLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fChest.actions.map((a) => a.action)).toContain('pry_treasury_chest');
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);

    // Release pinch
    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', chestHandLocal, { pinch: 0 }),
      },
      1,
    );

    // 4. Jewel take by tracked-hand pinch (Ruling 538rr: final collected treasure)
    const fJewel = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', chestHandLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fJewel.actions.map((a) => a.action)).toContain('take_treasury_jewel');
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);
    // Releasing pinch does not drop the jewel (Ruling 538rr)
    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', chestHandLocal, { pinch: 0 }),
      },
      1,
    );
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);

    // 5. Pots touched (storage jar break + clay pot pickup & smash)
    const jar0 = TREASURY_AMPHORAE[0];
    sim.state.walker.x = jar0.centre[0] - 0.5;
    sim.state.walker.z = jar0.centre[2];
    const jarLocal = localOffset(sim.state.walker.x, FLOOR_Y, sim.state.walker.z, [jar0.centre[0], -2.95, jar0.centre[2]]);
    const fJar = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', jarLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fJar.actions.map((a) => a.action)).toContain('break_treasury_jar');

    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', jarLocal, { pinch: 0 }),
      },
      1,
    );

    sim.state.walker.x = TREASURY_POT_INTERACT_POS[0];
    sim.state.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.35;
    const potLocal = localOffset(sim.state.walker.x, FLOOR_Y, sim.state.walker.z, TREASURY_POT_INTERACT_POS);
    const fPotPick = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', potLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fPotPick.actions.map((a) => a.action)).toContain('pickup_treasury_pot');
    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', potLocal, { pinch: 0 }),
      },
      1,
    );
    const fPotSmash = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', potLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fPotSmash.actions.map((a) => a.action)).toContain('smash_treasury_pot');
    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', potLocal, { pinch: 0 }),
      },
      1,
    );

    // 6. Coins touched (gold heap pour/drop)
    sim.state.walker.x = TREASURY_COINS_INTERACT_POS[0];
    sim.state.walker.z = TREASURY_COINS_INTERACT_POS[2] + 0.35;
    const coinsLocal = localOffset(sim.state.walker.x, FLOOR_Y, sim.state.walker.z, TREASURY_COINS_INTERACT_POS);
    const fCoins = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      handInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.2, 1.0, -0.2]),
        right: makeHand('hand', coinsLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fCoins.actions.map((a) => a.action)).toContain('drop_treasury_coins');

    console.info(
      `TREASURY_3MODES hand: entryX=${entryX.toFixed(3)} area=${entryArea} exitX=${exitX.toFixed(3)} area=${exitArea} chest=true jewel=true jar=break_treasury_jar pot=pickup+smash coins=drop_treasury_coins`,
    );
  });

  it('controllers: doorway both ways, chest open, jewel take (final), pots touched, coins touched', () => {
    const sim = new WalkSimulation(42);
    const input = newSessionRigState();
    sim.state.walker.x = 4.6;
    sim.state.walker.y = FLOOR_Y;
    sim.state.walker.z = TREASURY_DOOR.centre[2];
    sim.state.walker.eyeY = FLOOR_Y + EYE_H;
    sim.state.walker.yaw = -Math.PI / 2;
    sim.state.areaId = '4';
    givePrybar(sim);

    // 1. Doorway entry via left controller stick forward facing east
    for (let i = 0; i < 120; i++) {
      stepSessionFrame(
        sim,
        COLLIDERS,
        LIVE,
        SESSION,
        input,
        {
          head: { position: [0, EYE_H, 0], quaternion: FACE_EAST_Q },
          left: makeHand('controller', [-0.25, 1.05, -0.3], { stick: [0, -1] }),
          right: makeHand('controller', [0.25, 1.05, -0.3]),
        },
        1,
      );
    }
    const entryX = sim.state.walker.x;
    const entryArea = sim.state.areaId;
    expect(entryX).toBeGreaterThan(6.0);
    expect(entryArea).toBe(TREASURY_AREA_ID);

    // 2. Doorway exit via left controller stick forward facing west
    sim.state.walker.yaw = Math.PI / 2;
    for (let i = 0; i < 120; i++) {
      stepSessionFrame(
        sim,
        COLLIDERS,
        LIVE,
        SESSION,
        input,
        {
          head: { position: [0, EYE_H, 0], quaternion: FACE_WEST_Q },
          left: makeHand('controller', [-0.25, 1.05, -0.3], { stick: [0, -1] }),
          right: makeHand('controller', [0.25, 1.05, -0.3]),
        },
        1,
      );
    }
    const exitX = sim.state.walker.x;
    const exitArea = sim.state.areaId;
    expect(exitX).toBeLessThan(5.0);
    expect(exitArea).toBe('4');

    // 3. Chest open by controller trigger (pinch=1) from west stand spot
    const ctrlInput = newSessionRigState();
    sim.state.areaId = TREASURY_AREA_ID;
    sim.state.walker.x = 9.049;
    sim.state.walker.y = FLOOR_Y;
    sim.state.walker.z = -39.962;
    sim.state.walker.eyeY = FLOOR_Y + EYE_H;
    sim.state.walker.yaw = 0;
    const chestLocal = localOffset(9.049, FLOOR_Y, -39.962, [9.931, -2.6, -39.962]);
    const fChest = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', chestLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fChest.actions.map((a) => a.action)).toContain('pry_treasury_chest');
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', chestLocal, { pinch: 0, squeeze: 0 }),
      },
      1,
    );

    // 4. Jewel take by controller squeeze (squeeze=1)
    const fJewel = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', chestLocal, { squeeze: 1 }),
      },
      1,
    );
    expect(fJewel.actions.map((a) => a.action)).toContain('take_treasury_jewel');
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);
    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', chestLocal, { squeeze: 0 }),
      },
      1,
    );
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);

    // 5. Pots touched (storage jar break + clay pot prybar break on trigger)
    const jar0 = TREASURY_AMPHORAE[0];
    sim.state.walker.x = jar0.centre[0] - 0.5;
    sim.state.walker.z = jar0.centre[2];
    const jarLocal = localOffset(sim.state.walker.x, FLOOR_Y, sim.state.walker.z, [jar0.centre[0], -2.95, jar0.centre[2]]);
    const fJar = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', jarLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fJar.actions.map((a) => a.action)).toContain('break_treasury_jar');
    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', jarLocal, { pinch: 0 }),
      },
      1,
    );

    sim.state.walker.x = TREASURY_POT_INTERACT_POS[0];
    sim.state.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.35;
    const potLocal = localOffset(sim.state.walker.x, FLOOR_Y, sim.state.walker.z, TREASURY_POT_INTERACT_POS);
    const fPotBreak = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', potLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fPotBreak.actions.map((a) => a.action)).toContain('break_treasury_pot_prybar');
    stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', potLocal, { pinch: 0 }),
      },
      1,
    );

    // 6. Coins touched
    sim.state.walker.x = TREASURY_COINS_INTERACT_POS[0];
    sim.state.walker.z = TREASURY_COINS_INTERACT_POS[2] + 0.35;
    const coinsLocal = localOffset(sim.state.walker.x, FLOOR_Y, sim.state.walker.z, TREASURY_COINS_INTERACT_POS);
    const fCoins = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESSION,
      ctrlInput,
      {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.2, 1.0, -0.2]),
        right: makeHand('controller', coinsLocal, { pinch: 1 }),
      },
      1,
    );
    expect(fCoins.actions.map((a) => a.action)).toContain('drop_treasury_coins');

    console.info(
      `TREASURY_3MODES controller: entryX=${entryX.toFixed(3)} area=${entryArea} exitX=${exitX.toFixed(3)} area=${exitArea} chest=true jewel=true jar=break_treasury_jar pot=break_treasury_pot_prybar coins=drop_treasury_coins`,
    );
  });

  it('desktop keys: doorway both ways, chest open, jewel take (final), pots touched, coins touched', () => {
    const sim = new WalkSimulation(42);
    sim.state.walker.x = 4.6;
    sim.state.walker.y = FLOOR_Y;
    sim.state.walker.z = TREASURY_DOOR.centre[2];
    sim.state.walker.eyeY = FLOOR_Y + EYE_H;
    sim.state.walker.yaw = -Math.PI / 2;
    sim.state.areaId = '4';
    givePrybar(sim);

    // 1. Doorway entry (W facing east)
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 120);
    const entryX = sim.state.walker.x;
    const entryArea = sim.state.areaId;
    expect(entryX).toBeGreaterThan(6.0);
    expect(entryArea).toBe(TREASURY_AREA_ID);

    // 2. Doorway exit (W facing west)
    sim.state.walker.yaw = Math.PI / 2;
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 120);
    const exitX = sim.state.walker.x;
    const exitArea = sim.state.areaId;
    expect(exitX).toBeLessThan(5.0);
    expect(exitArea).toBe('4');

    // 3. Chest open (E key) from west stand spot
    sim.state.areaId = TREASURY_AREA_ID;
    sim.state.walker.x = 9.049;
    sim.state.walker.z = -39.962;
    sim.state.walker.yaw = -Math.PI / 2;
    const rChest = interactLive(sim, LIVE);
    expect(rChest.action).toBe('pry_treasury_chest');
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);

    // 4. Jewel take (E key)
    const rJewel = interactLive(sim, LIVE);
    expect(rJewel.action).toBe('take_treasury_jewel');
    expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);
    expect(interactLive(sim, LIVE).action).toBe('none');

    // 5. Pots touched (storage jar break + clay pot pickup & smash on E key)
    const jar0 = TREASURY_AMPHORAE[0];
    sim.state.walker.x = jar0.centre[0] - 0.5;
    sim.state.walker.z = jar0.centre[2];
    expect(interactLive(sim, LIVE).action).toBe('break_treasury_jar');

    sim.state.walker.x = TREASURY_POT_INTERACT_POS[0];
    sim.state.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.35;
    expect(interactLive(sim, LIVE).action).toBe('pickup_treasury_pot');
    expect(interactLive(sim, LIVE).action).toBe('smash_treasury_pot');

    // 6. Coins touched (E key at gold heap, clear of north wall dust veil)
    sim.state.walker.x = TREASURY_COINS_INTERACT_POS[0] - 0.25;
    sim.state.walker.z = TREASURY_COINS_INTERACT_POS[2] + 0.55;
    sim.state.walker.yaw = 0;
    expect(interactLive(sim, LIVE).action).toBe('drop_treasury_coins');

    console.info(
      `TREASURY_3MODES desktop: entryX=${entryX.toFixed(3)} area=${entryArea} exitX=${exitX.toFixed(3)} area=${exitArea} chest=true jewel=true jar=break_treasury_jar pot=pickup+smash coins=drop_treasury_coins`,
    );
  });

  it('desktop keys full 12-mechanic table (494sw): doorway, scorpions, sconce holder, wall brush, chest, reveal, take, return, jars/pot, coins, night escape', () => {
    const sim = new WalkSimulation(42);
    sim.state.walker.x = 4.6;
    sim.state.walker.y = FLOOR_Y;
    sim.state.walker.z = TREASURY_DOOR.centre[2];
    sim.state.walker.eyeY = FLOOR_Y + EYE_H;
    sim.state.walker.yaw = -Math.PI / 2;
    sim.state.areaId = '4';
    givePrybar(sim);
    sim.state.tools.inventory.brush.location = 'rides_at';
    sim.state.tools.inventory.brush.everPickedUp = true;
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.everPickedUp = true;
    sim.state.tools.inventory.torch.lit = true;

    const out: Record<string, { pass: boolean; sec: string; stop: string }> = {};
    const fmt = (ticks: number) => `${(ticks / 60).toFixed(2)}s`;
    const pos = () => `(${sim.state.walker.x.toFixed(3)}, ${sim.state.walker.y.toFixed(3)}, ${sim.state.walker.z.toFixed(3)}) area=${sim.state.areaId}`;

    // 1. Doorway entry (Area 4 -> 4a)
    let t0 = sim.state.tick;
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 100);
    out.doorway_entry = {
      pass: sim.state.areaId === TREASURY_AREA_ID && sim.state.walker.x > 6.0,
      sec: fmt(sim.state.tick - t0),
      stop: `${pos()} (y=${sim.state.walker.y.toFixed(3)}, flat -3.500m threshold)`,
    };
    expect(out.doorway_entry.pass).toBe(true);

    // 2. Small scorpions & scarabs scatter
    out.small_scorpions = {
      pass: Boolean(sim.state.mechanisms.treasurySmallCreaturesScattered),
      sec: fmt(sim.state.tick - t0),
      stop: `scattered=${sim.state.mechanisms.treasurySmallCreaturesScattered}, torchLit=${sim.state.tools.inventory.torch.lit} at ${pos()}`,
    };
    expect(out.small_scorpions.pass).toBe(true);

    // 3. Doorway exit (Area 4a -> 4)
    sim.state.walker.yaw = Math.PI / 2;
    t0 = sim.state.tick;
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 100);
    out.doorway_exit = {
      pass: sim.state.areaId === '4' && sim.state.walker.x < 5.0,
      sec: fmt(sim.state.tick - t0),
      stop: pos(),
    };
    expect(out.doorway_exit.pass).toBe(true);

    // 4. Doorway wall sconce torch holder (holder_treasury_entry: Q to stand torch in holder, E to take back)
    sim.state.areaId = TREASURY_AREA_ID;
    sim.state.walker.x = 6.35;
    sim.state.walker.z = -38.95;
    sim.state.walker.yaw = 0;
    t0 = sim.state.tick;
    const rPlace = dropHeldLive(sim, COLLIDERS, LIVE);
    const holderAfterPlace = sim.state.tools.torchHolderId;
    const rTakeBack = interactLive(sim, LIVE);
    out.wall_sconce_holder = {
      pass: holderAfterPlace === 'holder_treasury_entry' && sim.state.tools.inventory.torch.location === 'other_hand',
      sec: fmt(Math.max(1, sim.state.tick - t0)),
      stop: `place=${rPlace.action} (holder=${holderAfterPlace}), regrab=${rTakeBack.action} at ${pos()}`,
    };
    expect(out.wall_sconce_holder.pass).toBe(true);

    // 5. Wall brush (brush_treasury_wall)
    sim.state.walker.x = 8.0;
    sim.state.walker.z = -41.35;
    sim.state.walker.yaw = 0;
    t0 = sim.state.tick;
    const rBrush = interactLive(sim, LIVE);
    out.wall_brush = {
      pass: rBrush.action === 'brush_treasury_wall' && sim.state.mechanisms.treasuryWallBrushed,
      sec: fmt(Math.max(1, sim.state.tick - t0)),
      stop: `action=${rBrush.action}, wallBrushed=${sim.state.mechanisms.treasuryWallBrushed} at ${pos()}`,
    };
    expect(out.wall_brush.pass).toBe(true);

    // 6. Opening hero chest (west stand spot x=9.049, z=-39.962)
    sim.state.walker.x = 9.049;
    sim.state.walker.z = -39.962;
    sim.state.walker.yaw = -Math.PI / 2;
    t0 = sim.state.tick;
    const rChest = interactLive(sim, LIVE);
    out.open_hero_chest = {
      pass: rChest.action === 'pry_treasury_chest' && sim.state.mechanisms.treasuryChestOpened,
      sec: fmt(Math.max(1, sim.state.tick - t0)),
      stop: `action=${rChest.action}, opened=${sim.state.mechanisms.treasuryChestOpened} at ${pos()}`,
    };
    expect(out.open_hero_chest.pass).toBe(true);

    // 7. Jewel reveal
    out.jewel_reveal = {
      pass: sim.state.mechanisms.treasuryChestOpened && !sim.state.mechanisms.treasuryJewelTaken,
      sec: fmt(1),
      stop: `opened=${sim.state.mechanisms.treasuryChestOpened}, taken=${sim.state.mechanisms.treasuryJewelTaken} at ${pos()}`,
    };
    expect(out.jewel_reveal.pass).toBe(true);

    // 8. Taking the jewel (final)
    t0 = sim.state.tick;
    const rJewel = interactLive(sim, LIVE);
    const rAgain = interactLive(sim, LIVE);
    out.take_jewel = {
      pass: rJewel.action === 'take_treasury_jewel' && sim.state.mechanisms.treasuryJewelTaken && rAgain.action === 'none',
      sec: fmt(Math.max(1, sim.state.tick - t0)),
      stop: `action=${rJewel.action}, taken=${sim.state.mechanisms.treasuryJewelTaken}, repeat=${rAgain.action} (hand-mount=494sq) at ${pos()}`,
    };
    expect(out.take_jewel.pass).toBe(true);

    // 9. Empty cloth on return (exit to Area 4 and walk back into 4a)
    t0 = sim.state.tick;
    sim.state.walker.x = 6.6;
    sim.state.walker.z = TREASURY_DOOR.centre[2];
    sim.state.walker.yaw = Math.PI / 2;
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 100);
    expect(sim.state.areaId).toBe('4');
    sim.state.walker.yaw = -Math.PI / 2;
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 100);
    out.empty_cloth_on_return = {
      pass: sim.state.areaId === TREASURY_AREA_ID && sim.state.mechanisms.treasuryChestOpened && sim.state.mechanisms.treasuryJewelTaken,
      sec: fmt(sim.state.tick - t0),
      stop: `opened=${sim.state.mechanisms.treasuryChestOpened}, taken=${sim.state.mechanisms.treasuryJewelTaken} at ${pos()}`,
    };
    expect(out.empty_cloth_on_return.pass).toBe(true);

    // 10. Storage jars & clay pot
    const jar0 = TREASURY_AMPHORAE[0];
    sim.state.walker.x = jar0.centre[0] - 0.5;
    sim.state.walker.z = jar0.centre[2];
    t0 = sim.state.tick;
    const rJar = interactLive(sim, LIVE);
    sim.state.walker.x = TREASURY_POT_INTERACT_POS[0];
    sim.state.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.35;
    const rPotPick = interactLive(sim, LIVE);
    const rPotSmash = interactLive(sim, LIVE);
    out.pots_and_jars = {
      pass: rJar.action === 'break_treasury_jar' && rPotPick.action === 'pickup_treasury_pot' && rPotSmash.action === 'smash_treasury_pot',
      sec: fmt(Math.max(1, sim.state.tick - t0)),
      stop: `jar=${rJar.action}, pot=${rPotPick.action}+${rPotSmash.action} at ${pos()}`,
    };
    expect(out.pots_and_jars.pass).toBe(true);

    // 11. Gold coins
    sim.state.walker.x = TREASURY_COINS_INTERACT_POS[0] - 0.25;
    sim.state.walker.z = TREASURY_COINS_INTERACT_POS[2] + 0.55;
    sim.state.walker.yaw = 0;
    t0 = sim.state.tick;
    const rCoins = interactLive(sim, LIVE);
    out.gold_coins = {
      pass: rCoins.action === 'drop_treasury_coins',
      sec: fmt(Math.max(1, sim.state.tick - t0)),
      stop: `action=${rCoins.action} at ${pos()}`,
    };
    expect(out.gold_coins.pass).toBe(true);

    // 12. Treasury during the night escape
    sim.state.mechanisms.maskLifted = true;
    sim.state.mechanisms.escapeActive = true;
    sim.state.walker.x = 4.6;
    sim.state.walker.z = TREASURY_DOOR.centre[2];
    sim.state.walker.yaw = -Math.PI / 2;
    sim.state.areaId = '4';
    t0 = sim.state.tick;
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 80);
    const inArea = sim.state.areaId;
    const inX = sim.state.walker.x;
    sim.state.walker.yaw = Math.PI / 2;
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 80);
    out.night_escape = {
      pass: inArea === TREASURY_AREA_ID && sim.state.areaId === '4' && sim.state.mechanisms.treasuryJewelTaken,
      sec: fmt(sim.state.tick - t0),
      stop: `in=${inArea}(x=${inX.toFixed(3)}), out=${sim.state.areaId}(x=${sim.state.walker.x.toFixed(3)}), escape=${sim.state.mechanisms.escapeActive}`,
    };
    expect(out.night_escape.pass).toBe(true);

    console.info(`TREASURY_494SW_DESKTOP ${JSON.stringify(out)}`);
  });
});

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import {
  KEY_ROOM_SLABS,
  buildLayoutColliders,
  floorHeightAt,
  keyRoomSlabCentreY,
  syncBridgeBladeColliders,
  type BoxCollider,
} from '../../scenes/colliders';
import { BlockoutScene } from '../../scenes/blockout';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';
import { BURIAL_SARCOPHAGUS } from '../burial/spec';
import { buildEscapeUnit } from './index';
import { ESCAPE_DOORWAY_HEAP } from './spec';

/**
 * Exact live collider sync from `src/scenes/blockoutCore.ts:2909-2937` so ordinary-play
 * tests exercise the same solid walls, doors, blades, and escape rubble as the real game.
 */
function syncLiveColliders(sim: WalkSimulation, colliders: readonly BoxCollider[]): void {
  const m = sim.state.mechanisms;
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
    } else if (
      c.areaId === '6' &&
      (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))
    ) {
      const slab = KEY_ROOM_SLABS.find((k) => k.name.test(c.name));
      if (slab) c.centre[1] = keyRoomSlabCentreY(slab, m.keyRoomDoorDropProgress);
      c.active = true;
    } else if (c.areaId === '8' && /^Sarcophagus lid/i.test(c.name)) {
      const slide = Math.max(0, Math.min(1, m.sarcophagusLidOpenProgress));
      c.centre[0] = BURIAL_SARCOPHAGUS.lidRestCentre[0] + slide * BURIAL_SARCOPHAGUS.lidMaxSlideX;
      c.active = true;
    } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
      c.active = !m.maskLifted;
    }
  }
  syncBridgeBladeColliders(colliders, m.bladeAnglesRad, m.bladeFallen);
}

const nums = liveNumbers(showcaseConfig);

/** Steer walker in ordinary play via `stepLiveTicks` only (zero teleporting / zero state seeding). */
function walkTo(
  sim: WalkSimulation,
  colliders: readonly BoxCollider[],
  tx: number,
  tz: number,
  opts: { run?: boolean; maxTicks?: number; tolM?: number; waitBladeSafe?: boolean } = {},
): void {
  const run = opts.run ?? false;
  const maxTicks = opts.maxTicks ?? 2400;
  const tolM = opts.tolM ?? 0.35;
  const w = sim.state.walker;
  for (let i = 0; i < maxTicks; i++) {
    syncLiveColliders(sim, colliders);
    const dx = tx - w.x;
    const dz = tz - w.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= tolM) return;

    // When crossing the active blade bridge inbound, wait just before the next blade if it is near centre
    if (opts.waitBladeSafe && !sim.state.mechanisms.escapeActive && w.z <= -55.0 && w.z >= -64.0) {
      const bladeZs = [-57.0, -58.667, -60.333, -62.0];
      const blocked = bladeZs.some((bz, idx) => {
        if (sim.state.mechanisms.bladeFallen[idx]) return false;
        const aheadDist = w.z - bz;
        return aheadDist > 0.15 && aheadDist < 0.75 && Math.abs(sim.state.mechanisms.bladeAnglesRad[idx]) < 0.2165; // within 1.6 m of the middle, of 1.75 m (Ruling 538qd; was 0.55 rad: 2.19 m of 3.16 m)
      });
      if (blocked) {
        stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, 1);
        continue;
      }
    }

    // Face target: forward moves along (-sin(yaw), -cos(yaw))
    w.yaw = Math.atan2(-dx, -dz);
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run }, 1);
  }
  throw new Error(
    `walkTo(${tx}, ${tz}) stalled at (${w.x.toFixed(2)}, ${w.y.toFixed(2)}, ${w.z.toFixed(2)}) area=${sim.state.areaId} state=${sim.state.stateId}`,
  );
}

function waitTicks(sim: WalkSimulation, colliders: readonly BoxCollider[], ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    syncLiveColliders(sim, colliders);
    stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, 1);
  }
}

/**
 * Walks unseeded from Dig Camp (`camp_arrival`) through Areas 1..8 and lifts the golden burial mask.
 */
function walkUnseededToMaskLift(): { sim: WalkSimulation; colliders: BoxCollider[] } {
  const sim = new WalkSimulation(showcaseConfig.seed);
  const colliders = buildLayoutColliders();
  expect(sim.state.stateId).toBe('camp_arrival');
  expect(sim.state.mechanisms.escapeActive).toBe(false);

  // 1. Area 1 (Dig Camp): walk to open crate, pick up torch, prybar, disc; light torch at map-table lamp
  const cratePos = sim.state.tools.positions.torch;
  walkTo(sim, colliders, cratePos[0], cratePos[2] + 0.6, { run: true });
  for (let i = 0; i < 3; i++) {
    const res = interactLive(sim, nums);
    expect(res.action).toBe('pickup');
  }
  expect(sim.state.tools.inventory.torch.everPickedUp).toBe(true);
  expect(sim.state.tools.inventory.prybar.everPickedUp).toBe(true);
  expect(sim.state.tools.inventory.disc.everPickedUp).toBe(true);

  // Beside the table, within the key's 1.6 m of the map-table oil lamp (24.36, 52.154) (Ruling 538oc item 2),
  // then back clear of the table
  walkTo(sim, colliders, 24.303, 53.293, { run: true });
  expect(interactLive(sim, nums).action).toBe('light_torch');
  expect(sim.state.tools.inventory.torch.lit).toBe(true);
  walkTo(sim, colliders, 23.0, 53.4, { run: true });

  // 2. Walk from Dig Camp through canyon mouth & slot to Area 2 (Tomb Front)
  walkTo(sim, colliders, 12.0, 38.0, { run: true });
  walkTo(sim, colliders, 4.589, 28.553, { run: true });
  walkTo(sim, colliders, 0.0, 22.0, { run: true });
  walkTo(sim, colliders, 0.0, 10.0, { run: true });
  walkTo(sim, colliders, 0.0, 2.2, { run: true });

  const doorRes = interactLive(sim, nums);
  expect(doorRes.action).toBe('door_open');
  // Wait for tomb door slab to drop clear (>= 0.85)
  for (let i = 0; i < 700 && sim.state.mechanisms.tombDoorOpenProgress < 0.86; i++) {
    waitTicks(sim, colliders, 1);
  }
  expect(sim.state.mechanisms.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.85);

  // 3. Area 3 (Entry Ramp) -> Area 4 (Hall of Pillars)
  walkTo(sim, colliders, 0.0, -2.0, { run: true });
  // Past the raised stone on its left: in hand play a foot on it fires the darts and sets the walker back to the
  // top of the ramp (SP11; Ruling 538ly, the Entry Ramp hand-play candidate).
  walkTo(sim, colliders, -0.9, -6.5, { run: true });
  walkTo(sim, colliders, -0.9, -9.2, { run: true });
  walkTo(sim, colliders, 0.0, -28.0, { run: true });
  walkTo(sim, colliders, -1.5, -29.6, { run: true });
  expect(interactLive(sim, nums).action).toBe('light_pillars_oil');

  // Turn the 4 mirrors, each by its own press at its own stand (Ruling 538ma: the far door opens only after the
  // mirrors are turned, and the fourth mirror has its press). Hall of Pillars owner's lines, candidate 494kr.
  const mirrorStands: ReadonlyArray<readonly [number, number]> = [[1.4, -32.04], [-1.27, -37.7], [1.4, -38.08], [1.4, -44.69]];
  mirrorStands.forEach(([mx, mz], i) => {
    walkTo(sim, colliders, mx, mz, { run: true });
    expect(interactLive(sim, nums).action).toBe(i === 3 ? 'align_four_mirrors' : 'align_mirror');
  });
  walkTo(sim, colliders, 0.0, -51.5, { run: true });
  for (let i = 0; i < 500 && sim.state.mechanisms.pillarsFarDoorOpenProgress < 0.86; i++) {
    waitTicks(sim, colliders, 1);
  }
  expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBeGreaterThanOrEqual(0.85);

  // 4. Area 5 (Blade Bridge): light oil basin, pull chain, wait for swing, cross span
  walkTo(sim, colliders, 0.0, -54.5, { run: true });
  walkTo(sim, colliders, -1.2, -55.2, { run: true });
  expect(interactLive(sim, nums).action).toBe('light_bridge_oil');
  walkTo(sim, colliders, 1.2, -55.4, { run: true });
  expect(interactLive(sim, nums).action).toBe('pull_bridge_chain');
  for (let i = 0; i < 400 && sim.state.mechanisms.bridgeSwingProgress < 0.99; i++) {
    waitTicks(sim, colliders, 1);
  }
  walkTo(sim, colliders, 0.0, -55.6, { run: false });
  // Order 243: match Order 213 inward deck pacing (1.3 m/s) by waiting at each blade gap until the blade is clear
  // and swinging outward, then walking across with 0 set-backs (same real-player cadence as entry-states-live.test.ts).
  const bridgeSbBefore = sim.state.danger.setBackCount;
  const WAIT_Z = [-56.75, -58.5, -60.0, -61.5];
  for (let bi = 0; bi < WAIT_Z.length; bi++) {
    walkTo(sim, colliders, 0.0, WAIT_Z[bi]!, { run: false });
    let prevX = Math.abs(Math.sin(sim.state.mechanisms.bladeAnglesRad[bi]!) * 7.45);
    for (let t = 0; t < 600; t++) {
      waitTicks(sim, colliders, 1);
      const curX = Math.abs(Math.sin(sim.state.mechanisms.bladeAnglesRad[bi]!) * 7.45);
      if (curX >= 0.4 && curX <= 0.9 && curX > prevX) break;
      prevX = curX;
    }
  }
  walkTo(sim, colliders, 0.0, -64.5, { run: false });
  expect(sim.state.danger.setBackCount).toBe(bridgeSbBefore);
  expect(sim.state.walker.z).toBeLessThanOrEqual(-64.0);

  // 5. Area 6 (Key Room): take key from pedestal, jam gears with prybar
  walkTo(sim, colliders, 0.0, -67.5, { run: true });
  expect(interactLive(sim, nums).action).toBe('take_key');
  expect(sim.state.tools.inventory.key.everPickedUp).toBe(true);
  expect(sim.state.mechanisms.keyRoomTrapActive).toBe(true);
  walkTo(sim, colliders, -1.4, -68.8, { run: true });
  expect(interactLive(sim, nums).action).toBe('jam_gears');
  expect(sim.state.mechanisms.keyRoomDoorsLockedOpen).toBe(true);
  stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, Math.ceil(3.1 * nums.tickHz));
  expect(interactLive(sim, nums).action).toBe('pull_prybar_from_gears');

  // 6. Area 7 (Gallery of Kings): walk down aisle past centre sand cone, trigger & defeat giant scorpion with prybar
  walkTo(sim, colliders, 0.0, -72.0, { run: true });
  walkTo(sim, colliders, -1.2, -85.0, { run: true });
  walkTo(sim, colliders, 0.0, -95.2, { run: true });
  expect(sim.state.mechanisms.scorpionEmerged).toBe(true);
  for (let i = 0; i < 10 && !sim.state.mechanisms.scorpionDefeated; i++) {
    const sp = sim.state.mechanisms.scorpionPosition;
    walkTo(sim, colliders, sp[0], sp[2] + 2.5, { run: true, tolM: 0.8 });
    const strike = interactLive(sim, nums);
    expect(strike.action).toBe('strike_scorpion');
  }
  expect(sim.state.mechanisms.scorpionDefeated).toBe(true);

  // 7. Area 8 (Burial Chamber): light oil, unlock sarcophagus, push lid, lift golden mask
  walkTo(sim, colliders, 0.0, -105.4, { run: true });
  expect(interactLive(sim, nums).action).toBe('light_burial_oil');
  walkTo(sim, colliders, -0.4, -108.8, { run: true });
  expect(interactLive(sim, nums).action).toBe('unlock_sarcophagus');
  walkTo(sim, colliders, -1.3, -110.25, { run: true });
  expect(interactLive(sim, nums).action).toBe('push_sarcophagus_lid');
  waitTicks(sim, colliders, 15);
  expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThan(0);
  expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBeLessThan(0.85);
  expect(interactLive(sim, nums).action).toBe('sarcophagus_lid_sliding');
  for (let i = 0; i < 450 && sim.state.mechanisms.sarcophagusLidOpenProgress < 0.99; i++) {
    waitTicks(sim, colliders, 1);
  }
  expect(interactLive(sim, nums).action).toBe('lift_mask');
  expect(sim.state.mechanisms.escapeActive).toBe(true);
  expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  expect(sim.state.stateId).toBe('escape_burial_start');

  return { sim, colliders };
}

describe('Area 9 Escape — unseeded ordinary-play walkthrough (Dig Camp to Canyon Mouth)', () => {
  it('completes a full unseeded walk from Dig Camp through Burial mask lift and all 7 escape rooms to escape_canyon_mouth', () => {
    const { sim, colliders } = walkUnseededToMaskLift();
    const setBacksAtMask = sim.state.danger.setBackCount;

    // Exit Burial Chamber -> Gallery of Kings
    walkTo(sim, colliders, 0.0, -103.5, { run: true });
    expect(sim.state.mechanisms.escapeFurthestRoom).toBe('gallery');

    // Navigate Gallery of Kings around fallen king (-101.1), falling king (-97.2), and sand cones (-95..-85)
    walkTo(sim, colliders, 0.0, -102.5, { run: true });
    walkTo(sim, colliders, -1.8, -102.0, { run: true });
    walkTo(sim, colliders, -1.8, -99.5, { run: true });
    walkTo(sim, colliders, 1.0, -97.0, { run: true });
    walkTo(sim, colliders, 1.0, -93.5, { run: true });
    walkTo(sim, colliders, -1.2, -88.0, { run: true });
    walkTo(sim, colliders, -1.2, -83.0, { run: true });
    walkTo(sim, colliders, 0.0, -72.0, { run: true });
    expect(sim.state.mechanisms.escapeKingsToppled).toBeGreaterThan(0);

    // Pass through Key Room (both doors locked open)
    walkTo(sim, colliders, 0.0, -69.5, { run: true });
    expect(sim.state.mechanisms.escapeFurthestRoom).toBe('keyroom');
    walkTo(sim, colliders, 0.0, -64.5, { run: true });
    expect(sim.state.mechanisms.escapeFurthestRoom).toBe('bridge');

    // Cross Blade Bridge during escape: 4 blades drop ahead, 5 span segments break behind
    walkTo(sim, colliders, 0.0, -55.0, { run: true });
    expect(sim.state.mechanisms.bladeFallen.every(Boolean)).toBe(true);
    expect(sim.state.mechanisms.escapeBridgeSegmentsBroken).toBe(5);

    // Run through Hall of Pillars -> Entry Ramp
    walkTo(sim, colliders, 0.0, -52.0, { run: true });
    expect(sim.state.mechanisms.escapeFurthestRoom).toBe('pillars');
    walkTo(sim, colliders, 0.0, -27.5, { run: true });
    expect(sim.state.mechanisms.escapePillarsFallen).toBeGreaterThan(0);
    expect(sim.state.mechanisms.escapeFurthestRoom).toBe('ramp');

    // Climb Entry Ramp and exit Tomb Front doorway before boulder heap seals behind
    walkTo(sim, colliders, 0.0, 2.5, { run: true });
    expect(sim.state.mechanisms.escapeTombFrontCollapseProgress).toBe(0);

    // Move out into canyon court (z = 3.2 -> 8.2): tomb front collapses behind walker
    walkTo(sim, colliders, 0.0, 9.0, { run: true });
    expect(sim.state.mechanisms.escapeTombFrontCollapseProgress).toBe(1);
    syncLiveColliders(sim, colliders);
    const heapCollider = colliders.find((c) => /^Heap of boulders where the door was/i.test(c.name));
    expect(heapCollider?.active).toBe(true);

    // Walk through canyon slot to Canyon Mouth terminal state (z >= 28.5)
    walkTo(sim, colliders, 0.0, 22.0, { run: true });
    walkTo(sim, colliders, 4.589, 29.0, { run: true });
    expect(sim.state.stateId).toBe('escape_canyon_mouth');
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
    expect(sim.state.danger.fallingPieceHits.length).toBe(0);
    expect(sim.state.danger.setBackCount).toBe(setBacksAtMask);
  });

  it('triggers live rising-sand set-back in Gallery and breaking-bridge set-back on Bridge span, resetting room state while keeping mask in hand', () => {
    const { sim, colliders } = walkUnseededToMaskLift();

    // 1. Enter Gallery, advance past fallen/falling kings to topple kings, then stand still until sand catches walker
    walkTo(sim, colliders, 0.0, -103.5, { run: true });
    walkTo(sim, colliders, 0.0, -102.5, { run: true });
    walkTo(sim, colliders, -1.8, -102.0, { run: true });
    walkTo(sim, colliders, -1.8, -99.5, { run: true });
    walkTo(sim, colliders, 1.0, -97.0, { run: true });
    walkTo(sim, colliders, 1.0, -92.0, { run: true });
    const sbBeforeSand = sim.state.danger.setBackCount;
    for (let i = 0; i < 1800 && sim.state.danger.setBackCount === sbBeforeSand; i++) {
      waitTicks(sim, colliders, 1);
    }
    expect(sim.state.danger.setBackCount).toBe(sbBeforeSand + 1);
    expect(sim.state.stateId).toBe('escape_gallery_start');
    expect(sim.state.mechanisms.escapeKingsToppled).toBe(0);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');

    // 2. Run out through Gallery & Key Room to Bridge span, then stop on the span until breaking bridge sets walker back
    walkTo(sim, colliders, 0.0, -102.5, { run: true });
    walkTo(sim, colliders, -1.8, -102.0, { run: true });
    walkTo(sim, colliders, -1.8, -99.5, { run: true });
    walkTo(sim, colliders, 1.0, -97.0, { run: true });
    walkTo(sim, colliders, 1.0, -93.5, { run: true });
    walkTo(sim, colliders, -1.2, -88.0, { run: true });
    walkTo(sim, colliders, -1.2, -83.0, { run: true });
    walkTo(sim, colliders, 0.0, -72.0, { run: true });
    walkTo(sim, colliders, 0.0, -65.0, { run: true });
    walkTo(sim, colliders, 0.0, -59.5, { run: true });
    const sbBeforeBridge = sim.state.danger.setBackCount;
    for (let i = 0; i < 600 && sim.state.danger.setBackCount === sbBeforeBridge; i++) {
      waitTicks(sim, colliders, 1);
    }
    expect(sim.state.danger.setBackCount).toBe(sbBeforeBridge + 1);
    expect(sim.state.stateId).toBe('escape_bridge_start');
    expect(sim.state.mechanisms.escapeBridgeSegmentsBroken).toBe(0);
    expect(sim.state.mechanisms.bladeFallen.every((b) => !b)).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });

  it('Area 8 Burial ordinary play: carries real torch & key pickups, climbs two 0.25 m dais steps, reports lid mid-slide feedback, supports mask drop/re-pickup on dry ground, and enforces mask in hand at canyon mouth', () => {
    // 1. Two 0.25 m dais steps inside |x| <= 1.875, chamber floor -3.5 m outside dais width
    expect(floorHeightAt(0, -107.0)).toBe(-3.5);
    expect(floorHeightAt(0, -107.75)).toBe(-3.25);
    expect(floorHeightAt(0, -108.0)).toBe(-3.0);
    expect(floorHeightAt(0, -110.25)).toBe(-3.0);
    expect(floorHeightAt(2.4, -110.25)).toBe(-3.5);

    const { sim, colliders } = walkUnseededToMaskLift();
    // Torch and key were genuinely carried in from their real Area 1 & Area 6 pickups
    expect(sim.state.tools.inventory.torch.everPickedUp).toBe(true);
    expect(sim.state.tools.inventory.torch.lit).toBe(true);
    expect(sim.state.tools.inventory.key.everPickedUp).toBe(true);

    // Run out through Area 8 on `sim` to test dry-ground mask drop, re-pickup, and canyon-mouth mask-in-hand gate
    walkTo(sim, colliders, 0.0, -103.5, { run: true });
    walkTo(sim, colliders, 0.0, -102.5, { run: true });
    walkTo(sim, colliders, -1.8, -102.0, { run: true });
    walkTo(sim, colliders, -1.8, -99.5, { run: true });
    walkTo(sim, colliders, 1.0, -97.0, { run: true });
    walkTo(sim, colliders, 1.0, -93.5, { run: true });
    walkTo(sim, colliders, -1.2, -88.0, { run: true });
    walkTo(sim, colliders, -1.2, -83.0, { run: true });
    walkTo(sim, colliders, 0.0, -72.0, { run: true });
    walkTo(sim, colliders, 0.0, -69.5, { run: true });
    walkTo(sim, colliders, 0.0, -64.5, { run: true });
    walkTo(sim, colliders, 0.0, -55.0, { run: true });
    walkTo(sim, colliders, 0.0, -52.0, { run: true });
    walkTo(sim, colliders, 0.0, -27.5, { run: true });
    walkTo(sim, colliders, 0.0, 2.5, { run: true });
    walkTo(sim, colliders, 0.0, 22.0, { run: true });

    // Drop golden mask on dry canyon ground before z = 28.5
    const dropRes = dropHeldLive(sim, colliders, nums);
    expect(dropRes.action).toBe('drop');
    expect(sim.state.tools.inventory.mask.location).toBe('ground');

    // Crossing z >= 28.5 without the mask in hand must NOT finish at escape_canyon_mouth
    walkTo(sim, colliders, 4.589, 29.0, { run: true });
    expect(sim.state.walker.z).toBeGreaterThanOrEqual(28.5);
    expect(sim.state.stateId).not.toBe('escape_canyon_mouth');

    // Walk back to the dropped mask, pick it up, and cross z >= 28.5 with mask in hand
    const maskPos = sim.state.tools.positions.mask;
    walkTo(sim, colliders, maskPos[0], maskPos[2] + 0.4, { run: true });
    const pickupRes = interactLive(sim, nums);
    expect(pickupRes.action).toBe('pickup');
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');

    walkTo(sim, colliders, 4.589, 29.0, { run: true });
    expect(sim.state.stateId).toBe('escape_canyon_mouth');
  });

  it('Area 8 Burial BlockoutScene collider sync translates Sarcophagus lid (+0.75 m) and deactivates mask collider after unseeded lift', () => {
    const { sim, colliders } = walkUnseededToMaskLift();

    // Verify BlockoutScene.syncFromMechanisms moves Sarcophagus lid collider and deactivates mask collider
    const blockout = new BlockoutScene(showcaseConfig.seed);
    try {
      const lidCollider = blockout.colliders.find((c) => c.areaId === '8' && /^Sarcophagus lid/i.test(c.name));
      const maskCollider = blockout.colliders.find(
        (c) => c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name),
      );
      expect(lidCollider).toBeDefined();
      expect(maskCollider).toBeDefined();

      // At rest (slide = 0, maskLifted = false)
      const restSim = new WalkSimulation(showcaseConfig.seed);
      blockout.syncFromMechanisms(restSim.state.mechanisms, []);
      expect(lidCollider!.centre[0]).toBeCloseTo(BURIAL_SARCOPHAGUS.lidRestCentre[0], 4);
      expect(maskCollider!.active).toBe(true);

      // After real unseeded mask lift (slide >= 0.99, maskLifted = true)
      blockout.syncFromMechanisms(sim.state.mechanisms, []);
      expect(lidCollider!.centre[0]).toBeCloseTo(
        BURIAL_SARCOPHAGUS.lidRestCentre[0] +
          sim.state.mechanisms.sarcophagusLidOpenProgress * BURIAL_SARCOPHAGUS.lidMaxSlideX,
        4,
      );
      expect(lidCollider!.centre[0]).toBeGreaterThan(BURIAL_SARCOPHAGUS.lidRestCentre[0] + 0.74);
      expect(maskCollider!.active).toBe(false);
    } finally {
      blockout.dispose();
    }
    expect(colliders.length).toBeGreaterThan(0);
  });

  it('keeps doorway boulder heap unsealed while exiting inside (tombFrontCollapseProgress = 0) even with high interior sand, then seals as player exits', () => {
    const unit = buildEscapeUnit({ tier: 'rough', initialActive: true, initialProgress: 0.5 });
    try {
      const heap = unit.group.getObjectByName(ESCAPE_DOORWAY_HEAP.id);
      expect(heap).toBeTruthy();

      // Player climbing Entry Ramp toward exit doorway (z = -6, clear of deepInteriorEscape <= -28 and heapEyeClearance)
      // Interior sand is high (escapeProgress = 0.75), but tomb front has NOT collapsed yet (0)
      unit.setEyePosition([0, -1.0, -6.0]);
      unit.setEscapeProgress(0.75);
      unit.setTombFrontCollapseProgress?.(0);
      expect(heap!.visible).toBe(false);
      expect(heap!.position.y).toBeCloseTo(-1.15, 4);

      // Player exits past z = 3.2 into canyon court (z = 6.0): tombFrontCollapseProgress = 0.56
      unit.setEyePosition([0, 0.45, 6.0]);
      unit.setTombFrontCollapseProgress?.(0.56);
      expect(heap!.visible).toBe(true);
      expect(heap!.scale.y).toBeCloseTo(0.35 + 0.65 * 0.56, 4);

      // Player at canyon court (z = 16.9): full collapse (1.0)
      unit.setEyePosition([0.052, 0.45, 16.984]);
      unit.setTombFrontCollapseProgress?.(1.0);
      expect(heap!.visible).toBe(true);
      expect(heap!.position.y).toBeCloseTo(0, 4);
      expect(heap!.scale.y).toBeCloseTo(1, 4);

      // Standalone fixed-view caller (escape.s13a): calling setEscapeProgress directly clears override
      unit.setTombFrontCollapseProgress?.(0);
      expect(heap!.visible).toBe(false);
      unit.setEscapeProgress(0.92);
      expect(heap!.visible).toBe(true);
      expect(heap!.scale.y).toBeGreaterThan(0.9);
    } finally {
      unit.dispose();
    }
  });
});

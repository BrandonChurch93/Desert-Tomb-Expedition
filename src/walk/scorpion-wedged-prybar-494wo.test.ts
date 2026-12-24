// Job 494wo (Addendum mail 283 items b & c):
// Pins where the controller swing is lost when a walk/row script omits pull_prybar_from_gears
// after Area 6 jam_gears (Ruling 538sf), and pins sb_gallery_scorpion setback reset.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers } from './live-step';
import { SESSION_HIT_RECOVER_S, SessionEncounter } from './sessionEncounter';

const HZ = config.clock.tickHz;
const NUMS = liveNumbers(config);
const FAR: [number, number, number] = [0.2, 1.2, -0.3];
const NEAR: [number, number, number] = [0.2, 1.2, -0.4];

function afterArea6JamWithoutPull(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, HZ);
  const s = sim.state;
  s.tools.inventory.prybar.location = 'rides_at';
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.areaId = '6';
  s.stateId = 'keyroom_trap_active';
  s.walker.x = -1.4;
  s.walker.y = -3.5;
  s.walker.z = -68.8;
  s.mechanisms.keyTaken = true;
  s.mechanisms.keyRoomTrapActive = true;
  s.mechanisms.keyRoomDoorsDropped = true;
  expect(sim.performAction({ kind: 'action', action: 'jam_gears' })).toBe(true);
  expect(s.mechanisms.keyRoomGearsJammed).toBe(true);
  expect(s.tools.inventory.prybar.location).toBe('gear_recess');
  // Let both Key Room slabs finish lifting (~3.1 s)
  for (let i = 0; i < 200; i++) sim.stepOneTick();
  expect(s.mechanisms.keyRoomDoorDropProgress).toBe(0);
  return sim;
}

describe('Job 494wo — wedged prybar swing loss (Addendum b) and Row 29 setback (Addendum c)', () => {
  it('omitting pull_prybar_from_gears leaves prybar in gear_recess: SessionEncounter gets null hand and interactLive blocks', () => {
    const sim = afterArea6JamWithoutPull();
    const s = sim.state;
    // Enter Gallery without pulling prybar from gears (reproduces Sound 494vy on 118th and Treasury 494vg Row 30 on 117th)
    s.areaId = '7';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.z = -95.2;
    sim.stepOneTick();
    expect(s.mechanisms.scorpionEmerged).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('gear_recess');

    // Mirrors src/core/engine.ts:1135-1138: barAt !== 'main_hand' && barAt !== 'other_hand' -> barHand = null
    const enc = new SessionEncounter();
    const barAt = s.tools.inventory.prybar.location;
    const handLocal = barAt === 'main_hand' || barAt === 'other_hand' ? NEAR : null;
    expect(handLocal).toBeNull();
    expect(enc.step(sim, handLocal, 1, () => true)).toBeNull();
    expect(s.mechanisms.scorpionHitsTaken).toBe(0);
    expect(s.mechanisms.scorpionDefeated).toBe(false);

    // Mirrors tools/emulator-full-playthrough-494tc.mjs pre-c28edfb9 line 524 emptyHandUse('right')
    const sp = s.mechanisms.scorpionPosition;
    const res = interactLive(sim, NUMS, { hand: 'main', at: [sp[0], -2.5, sp[2]], useOnly: true });
    expect(res.action).toBe('strike_scorpion_blocked');
    expect(s.mechanisms.scorpionHitsTaken).toBe(0);
  });

  it('pulling prybar from gears puts it in main_hand and SessionEncounter physical swings defeat the scorpion', () => {
    const sim = afterArea6JamWithoutPull();
    const s = sim.state;
    expect(sim.performAction({ kind: 'action', action: 'pull_prybar_from_gears', hand: 'main' })).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');

    s.areaId = '7';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.z = -95.2;
    sim.stepOneTick();
    expect(s.mechanisms.scorpionEmerged).toBe(true);

    const enc = new SessionEncounter();
    let last: 'hit' | 'defeated' | null = null;
    for (let k = 0; k < 6 && !s.mechanisms.scorpionDefeated; k++) {
      enc.step(sim, FAR, 1, () => false);
      sim.stepOneTick();
      last = enc.step(sim, NEAR, 1, () => true);
      for (let i = 0; i < Math.round(SESSION_HIT_RECOVER_S * HZ) + 2; i++) sim.stepOneTick();
    }
    expect(last).toBe('defeated');
    expect(s.mechanisms.scorpionDefeated).toBe(true);
    expect(s.mechanisms.scorpionHitsTaken).toBe(s.mechanisms.scorpionHitsRequired);
    expect(s.stateId).toBe('gallery_scorpion_defeated');
  });

  it('sb_gallery_scorpion (Row 29) resets walker to [0, -3.5, -70.2] and sets scorpionEmerged=false by design', () => {
    const sim = afterArea6JamWithoutPull();
    const s = sim.state;
    s.areaId = '7';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.z = -95.6;
    sim.stepOneTick();
    expect(s.mechanisms.scorpionEmerged).toBe(true);

    expect(sim.performAction({ kind: 'action', action: 'take_scorpion_hit' })).toBe(true);
    expect(s.danger.lastSetBack?.id).toBe('sb_gallery_scorpion');
    expect(s.stateId).toBe('gallery_entry');
    expect(s.walker.x).toBe(0);
    expect(s.walker.y).toBe(-3.5);
    expect(s.walker.z).toBe(-70.2);
    expect(s.mechanisms.scorpionEmerged).toBe(false);
    expect(s.mechanisms.scorpionHitsTaken).toBe(0);
  });
});

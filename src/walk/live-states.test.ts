// State ids followed in hand-driven play (whole-walk row G2). Code evidence, not a picture.
// Every step here is what a person's input can reach: `stepLiveTicks` (the stick or the keys, the look) and
// `interactLive` (the press). No scripted performer, and the walker is never put anywhere: he walks from the start.
// The route through the tomb is the one of src/world/escape/escapeOrdinaryPlay.test.ts (the Escape builder's).
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import {
  KEY_ROOM_SLABS, areaIdAtPosition, buildLayoutColliders, keyRoomSlabCentreY, syncBridgeBladeColliders, type BoxCollider,
} from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from './live-step';
import {
  LIVE_STATE_CAMP_RETURN_M, LIVE_STATE_STEPS, followLiveStates, liveStateActsOfTable, nextLiveState,
} from './live-states';
import { WALK_STATE_TABLE, allStates } from './state-table';

const live = liveNumbers(config);
const STILL = { forward: 0, right: 0, turn: 0, run: false };
const say = (line: string): void => console.log(`LIVESTATES ${line}`);
const f3 = (v: number): string => v.toFixed(3);

/** The live colliders as the page keeps them (src/scenes/blockoutCore.ts, syncFromMechanisms): doors, slabs, heap. */
function syncLiveColliders(sim: WalkSimulation, colliders: readonly BoxCollider[]): void {
  const m = sim.state.mechanisms;
  for (const c of colliders) {
    if (c.escapeOnly) {
      c.active = /^Heap of boulders where the door was/i.test(c.name)
        ? m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85 : m.escapeActive;
    } else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = m.tombDoorOpenProgress < 0.85;
    } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
      c.active = m.pillarsFarDoorOpenProgress < 0.85;
    } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
      const slab = KEY_ROOM_SLABS.find((k) => k.name.test(c.name));
      if (slab) c.centre[1] = keyRoomSlabCentreY(slab, m.keyRoomDoorDropProgress);
      c.active = true;
    }
  }
  syncBridgeBladeColliders(colliders, m.bladeAnglesRad, m.bladeFallen);
}

interface Walk { sim: WalkSimulation; colliders: BoxCollider[] }
function freshWalk(): Walk {
  return { sim: new WalkSimulation(config.seed, config.clock.tickHz), colliders: buildLayoutColliders() as BoxCollider[] };
}

/** Walks by the live step alone: the look turns him to the place, forward is held. */
function walkTo(k: Walk, x: number, z: number, o: { run?: boolean; tolM?: number; maxTicks?: number; blades?: boolean } = {}): number {
  const w = k.sim.state.walker;
  const m = k.sim.state.mechanisms;
  const tol = o.tolM ?? 0.35;
  for (let i = 0; i < (o.maxTicks ?? 2400); i++) {
    syncLiveColliders(k.sim, k.colliders);
    if (Math.hypot(x - w.x, z - w.z) <= tol) return i;
    if (o.blades && !m.escapeActive && w.z <= -55.0 && w.z >= -64.0) {
      const near = [-57.0, -58.667, -60.333, -62.0].some((bz, idx) =>
        !m.bladeFallen[idx] && w.z - bz > 0.15 && w.z - bz < 0.75 && Math.abs(m.bladeAnglesRad[idx]) < 0.2165); // blade within 1.6 m of the middle, of 1.75 m (Ruling 538qd; was 0.55 rad: 2.19 m of 3.16 m)
      if (near) { stepLiveTicks(k.sim, k.colliders, live, STILL, 1); continue; }
    }
    const want = Math.atan2(-(x - w.x), -(z - w.z));
    stepLiveTicks(k.sim, k.colliders, live, { forward: 1, right: 0, turn: 0, run: o.run ?? true, yawDelta: want - w.yaw }, 1);
  }
  throw new Error(`walk to (${x}, ${z}) stalled at (${f3(w.x)}, ${f3(w.z)}), state ${k.sim.state.stateId}`);
}
function wait(k: Walk, ticks: number): void {
  for (let i = 0; i < ticks; i++) { syncLiveColliders(k.sim, k.colliders); stepLiveTicks(k.sim, k.colliders, live, STILL, 1); }
}
function press(k: Walk): string {
  const r = interactLive(k.sim, live).action;
  wait(k, 1);
  return r;
}
function takeToolsAndLight(k: Walk): void {
  const crate = k.sim.state.tools.positions.torch;
  walkTo(k, crate[0], crate[2] + 0.6);
  for (let i = 0; i < 3; i++) expect(press(k)).toBe('pickup');
  // beside the table, within the key's 1.6 m of the lamp (Ruling 538oc item 2), then back clear of the table
  walkTo(k, 24.303, 53.293);
  expect(press(k)).toBe('light_torch');
  walkTo(k, 23.0, 53.4);
}

/**
 * Down the entry ramp past the raised stone of the dart trap, on its left, where the state table sends the walker
 * (`ramp_past_trap` at x -0.9; the stone lies from x -0.25 to 1.15, z -8.247 to -7.347: src/world/ramp/spec.ts).
 * The two points are those of src/walk/live-ramp.test.ts. A foot on the stone sets the walker back to the top.
 */
function pastTheStone(k: Walk): void {
  walkTo(k, -0.9, -6.5, { run: false, tolM: 0.12 });
  walkTo(k, -0.9, -9.2, { run: false, tolM: 0.12 });
}

/**
 * The four mirrors of the hall of pillars, each by its own press at its own stand (Ruling 538ma; the stands are those
 * of src/world/escape/escapeOrdinaryPlay.test.ts). The fourth press is the one that opens the far door.
 */
function turnMirrors(k: Walk): void {
  const stands: ReadonlyArray<readonly [number, number]> = [[1.4, -32.04], [-1.27, -37.7], [1.4, -38.08], [1.4, -44.69]];
  stands.forEach(([x, z], i) => {
    walkTo(k, x, z);
    expect(press(k)).toBe(i === 3 ? 'align_four_mirrors' : 'align_mirror');
  });
}

describe('the table and the follower fit', () => {
  it('every step of the table that is not a set-back has its condition, and no condition is for a step the table lacks', () => {
    const acts = liveStateActsOfTable();
    expect(acts.length).toBeGreaterThan(50);
    for (const act of acts) expect(LIVE_STATE_STEPS[act], act).toBeTypeOf('function');
    for (const act of Object.keys(LIVE_STATE_STEPS)) expect(acts, act).toContain(act);
    const setBacks = allStates(WALK_STATE_TABLE).flatMap((n) => n.transitions.filter((tr) => tr.setBackId).map((tr) => tr.act));
    for (const act of setBacks) expect(LIVE_STATE_STEPS[act], act).toBeUndefined();
    say(`table: ${allStates(WALK_STATE_TABLE).length} states, ${acts.length} steps followed (${new Set(acts).size} acts), ${setBacks.length} set-back steps left to triggerSetBack`);
  });

  it('at the start nothing has come true', () => {
    const k = freshWalk();
    expect(nextLiveState(k.sim.state)).toBeNull();
    expect(followLiveStates(k.sim)).toEqual([]);
    wait(k, 120);
    expect(k.sim.state.stateId).toBe('camp_arrival');
    expect(k.sim.state.visitedStates).toEqual(['camp_arrival']);
  });
});

describe('the camp and the canyon mouth, by hand', () => {
  it('a walker who takes nothing and walks to the canyon is at front_canyon_entry; back in the camp he is at camp_arrival again', () => {
    const k = freshWalk();
    const s = k.sim.state;
    walkTo(k, 12.0, 38.0);
    expect(s.stateId).toBe('camp_arrival');
    walkTo(k, 4.589, 28.3, { tolM: 0.15 });
    expect(s.stateId).toBe('front_canyon_entry');
    expect(s.visitedStates).toEqual(['camp_arrival', 'front_canyon_entry']);
    expect(s.areaId).toBe('2');
    // to and fro over the line of the cliff face: no new id until he is LIVE_STATE_CAMP_RETURN_M in front of it
    walkTo(k, 5.2, 29.4, { tolM: 0.15, run: false });
    expect(areaIdAtPosition(s.walker.x, s.walker.z)).toBe('1');
    expect(s.stateId).toBe('front_canyon_entry');
    walkTo(k, 4.589, 28.3, { tolM: 0.15, run: false });
    expect(s.visitedStates).toEqual(['camp_arrival', 'front_canyon_entry']);
    walkTo(k, 8.0, 32.5, { tolM: 0.2 });
    // The rule is the line of the cliff face, not a z (Ruling 538pv item 2; the line is in
    // src/world/camp/campSandEdge.ts). The z below is true of this one place and stays as it was written;
    // src/world/camp/campBackInCampByFaceLine.test.ts holds the rule over the whole camp.
    expect(s.walker.z).toBeGreaterThan(28.553 + LIVE_STATE_CAMP_RETURN_M);
    expect(s.stateId).toBe('camp_arrival');
    expect(s.visitedStates).toEqual(['camp_arrival', 'front_canyon_entry', 'camp_arrival']);
    say(`no tools: ${s.visitedStates.join(' > ')}`);
  });

  it('tools, then the torch lit, then out: each id as its thing comes true', () => {
    const k = freshWalk();
    const s = k.sim.state;
    const crate = s.tools.positions.torch;
    walkTo(k, crate[0], crate[2] + 0.6);
    expect(press(k)).toBe('pickup');
    expect(press(k)).toBe('pickup');
    expect(s.stateId).toBe('camp_arrival'); // two of three
    expect(press(k)).toBe('pickup');
    expect(s.stateId).toBe('camp_tools_taken');
    walkTo(k, 24.303, 53.293); // beside the table, within the key's 1.6 m of the lamp (Ruling 538oc item 2)
    expect(press(k)).toBe('light_torch');
    expect(s.stateId).toBe('camp_torch_lit');
    walkTo(k, 23.0, 53.4);
    walkTo(k, 12.0, 38.0);
    walkTo(k, 4.589, 28.3, { tolM: 0.15 });
    expect(s.visitedStates).toEqual(['camp_arrival', 'camp_tools_taken', 'camp_torch_lit', 'front_canyon_entry']);
  });

  it('the torch alone, lit, is camp_torch_lit; leaving then passes to the canyon without camp_tools_taken ever written', () => {
    const k = freshWalk();
    const s = k.sim.state;
    const inv = s.tools.inventory;
    const torch = s.tools.positions.torch;
    walkTo(k, torch[0] + 0.5, torch[2] + 0.5, { tolM: 0.1, run: false }); // the torch is the nearest of the three
    expect(press(k)).toBe('pickup');
    expect([inv.torch.everPickedUp, inv.prybar.everPickedUp, inv.disc.everPickedUp]).toEqual([true, false, false]);
    expect(s.stateId).toBe('camp_arrival');
    // round to the far side of the lamp, out of the desktop's reach of the two things still in the crate
    walkTo(k, 25.6, 53.6, { tolM: 0.2 });
    walkTo(k, 25.7, 50.9, { tolM: 0.3 });
    walkTo(k, 25.0, 51.3, { tolM: 0.2 }); // up to the lamp, within the key's 1.6 m of it (Ruling 538oc item 2)
    expect(press(k)).toBe('light_torch');
    expect([inv.torch.lit, inv.prybar.everPickedUp, inv.disc.everPickedUp]).toEqual([true, false, false]);
    expect(s.stateId).toBe('camp_torch_lit');
    walkTo(k, 12.0, 38.0);
    walkTo(k, 4.589, 28.3, { tolM: 0.15 });
    expect(s.visitedStates).toEqual(['camp_arrival', 'camp_torch_lit', 'front_canyon_entry']);
    say(`torch only: ${s.visitedStates.join(' > ')}`);
  });

  it('the map read (the flag set by the test: this base has no hand path to it), then out without the tools: two states passed over', () => {
    const k = freshWalk();
    const s = k.sim.state;
    s.mechanisms.campMapRead = true;
    wait(k, 1);
    expect(s.stateId).toBe('camp_map_read');
    walkTo(k, 12.0, 38.0);
    walkTo(k, 4.589, 28.3, { tolM: 0.15 });
    expect(s.visitedStates).toEqual(['camp_arrival', 'camp_map_read', 'front_canyon_entry']);
  });
});

describe('a set-back on the way in, by hand', () => {
  it('a step off the near ledge with no bridge sets the walker back; the id is the set-back’s own and the follower does not run ahead of him', () => {
    const k = freshWalk();
    const s = k.sim.state;
    const m = s.mechanisms;
    takeToolsAndLight(k);
    for (const [x, z] of [[12.0, 38.0], [4.589, 28.553], [0, 22.0], [0, 10.0], [0, 2.2]] as const) walkTo(k, x, z);
    expect(press(k)).toBe('door_open');
    for (let i = 0; i < 700 && m.tombDoorOpenProgress < 0.86; i++) wait(k, 1);
    walkTo(k, 0.0, -2.0);
    pastTheStone(k);
    walkTo(k, 0.0, -28.0);
    walkTo(k, -1.5, -29.6);
    expect(press(k)).toBe('light_pillars_oil');
    turnMirrors(k);
    walkTo(k, 0.0, -51.5);
    for (let i = 0; i < 500 && m.pillarsFarDoorOpenProgress < 0.86; i++) wait(k, 1);
    walkTo(k, 0.0, -55.2, { tolM: 0.1 });
    expect(s.stateId).toBe('bridge_near_ledge');
    const before = s.danger.setBackCount;
    for (let i = 0; i < 300 && s.danger.setBackCount === before; i++) {
      syncLiveColliders(k.sim, k.colliders);
      stepLiveTicks(k.sim, k.colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: -s.walker.yaw }, 1);
    }
    expect(s.danger.setBackCount).toBe(before + 1);
    expect(s.danger.lastSetBack?.id).toBe('sb_bridge_fall');
    wait(k, 60);
    expect(s.stateId).toBe('bridge_near_ledge');
    expect(m.bridgeChainPulled).toBe(false);
    const tail = s.visitedStates.slice(s.visitedStates.indexOf('pillars_mirrors_aligned'));
    say(`fall with no bridge: ${tail.join(' > ')}; set back to (${f3(s.walker.x)}, ${f3(s.walker.z)})`);
    expect(tail).toEqual(['pillars_mirrors_aligned', 'bridge_near_ledge']);
    expect(s.visitedStates).not.toContain('bridge_crossing');
  });
});

describe('the dart trap of the entry ramp, by hand', () => {
  it('a foot on the raised stone: on the tick of the set-back the id is ramp_top, the set-back’s own; the brazier still burns, so the next tick is ramp_brazier_lit; then round the stone', () => {
    const k = freshWalk();
    const s = k.sim.state;
    const m = s.mechanisms;
    takeToolsAndLight(k);
    for (const [x, z] of [[12.0, 38.0], [4.589, 28.553], [0, 22.0], [0, 10.0], [0, 2.2]] as const) walkTo(k, x, z);
    expect(press(k)).toBe('door_open');
    for (let i = 0; i < 700 && m.tombDoorOpenProgress < 0.86; i++) wait(k, 1);
    walkTo(k, 0.0, -2.0);
    expect(s.stateId).toBe('ramp_top');
    walkTo(k, 1.0, -4.961, { run: false, tolM: 0.12 });
    expect(press(k)).toBe('light_ramp_brazier');
    expect(s.stateId).toBe('ramp_brazier_lit');
    walkTo(k, 0.45, -6.7, { run: false, tolM: 0.12 }); // past the id's own line (z -6.549), short of the stone (z -7.347)
    expect(s.stateId).toBe('ramp_dart_trap');
    expect(s.danger.setBackCount).toBe(0);
    // straight on, onto the stone: one live tick at a time until the darts fire
    for (let i = 0; i < 300 && s.danger.setBackCount === 0; i++) {
      syncLiveColliders(k.sim, k.colliders);
      stepLiveTicks(k.sim, k.colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: -s.walker.yaw }, 1);
    }
    expect(s.danger.setBackCount).toBe(1);
    expect(s.danger.lastSetBack?.id).toBe('sb_ramp_dart');
    expect([s.walker.x, s.walker.z]).toEqual([0, 0]);
    expect(s.stateId).toBe('ramp_top'); // the set-back's own id: the follower does not write on this tick
    expect(m.rampBrazierLit).toBe(true);
    wait(k, 1);
    expect(s.stateId).toBe('ramp_brazier_lit'); // the fire stays lit over a set-back (state table, sb_ramp_dart)
    wait(k, 60);
    expect(s.stateId).toBe('ramp_brazier_lit');
    const afterSetBack = s.visitedStates.length;
    pastTheStone(k);
    expect(s.danger.setBackCount).toBe(1);
    const tail = s.visitedStates.slice(s.visitedStates.indexOf('ramp_top'));
    say(`dart set-back: ${tail.join(' > ')}`);
    expect(tail).toEqual(['ramp_top', 'ramp_brazier_lit', 'ramp_dart_trap', 'ramp_top', 'ramp_brazier_lit', 'ramp_dart_trap', 'ramp_past_trap']);
    expect(s.visitedStates.length).toBe(afterSetBack + 2);
  });

  it('the stone pressed with the pry bar from beside it: the trap is spent and the walker goes straight over it, no set-back', () => {
    const k = freshWalk();
    const s = k.sim.state;
    const m = s.mechanisms;
    takeToolsAndLight(k);
    for (const [x, z] of [[12.0, 38.0], [4.589, 28.553], [0, 22.0], [0, 10.0], [0, 2.2]] as const) walkTo(k, x, z);
    expect(press(k)).toBe('door_open');
    for (let i = 0; i < 700 && m.tombDoorOpenProgress < 0.86; i++) wait(k, 1);
    walkTo(k, 0.0, -2.0);
    walkTo(k, 0.45, -6.7, { run: false, tolM: 0.12 });
    expect(s.stateId).toBe('ramp_dart_trap');
    // Order 420 (F04): facing the stone presses it first; turning to face the brazier lights it second.
    const firstPress = press(k);
    s.walker.yaw = Math.atan2(-(1.85 - s.walker.x), -(-5.324 - s.walker.z));
    const presses = [firstPress, press(k)];
    expect(presses).toEqual(['press_dart_stone_prybar', 'light_ramp_brazier']);
    expect(m.dartStonePressed).toBe(true);
    walkTo(k, 0.45, -9.2, { run: false, tolM: 0.12 });
    expect(s.danger.setBackCount).toBe(0);
    expect(s.stateId).toBe('ramp_past_trap');
    say(`stone pressed with the bar (${presses.join(', ')}): ${s.visitedStates.slice(s.visitedStates.indexOf('ramp_top')).join(' > ')}`);
  });
});

describe('the whole walk by hand, from the start to the canyon mouth at night', () => {
  it('writes every state of the way in and all fifteen of the escape, in the table’s order', () => {
    const k = freshWalk();
    const s = k.sim.state;
    const m = s.mechanisms;
    const areas: string[] = [];
    const seeArea = (): void => { if (areas[areas.length - 1] !== s.areaId) areas.push(s.areaId); };

    takeToolsAndLight(k);
    walkTo(k, 12.0, 38.0);
    walkTo(k, 4.589, 28.553);
    walkTo(k, 0.0, 22.0);
    walkTo(k, 0.0, 10.0);
    expect(s.stateId).toBe('front_canyon_entry');
    walkTo(k, 0.0, 2.2);
    expect(s.stateId).toBe('front_door_seal');
    seeArea();
    const door = press(k);
    for (let i = 0; i < 700 && m.tombDoorOpenProgress < 0.86; i++) wait(k, 1);
    expect(m.doorSunDiscTurned).toBe(true);
    expect(s.stateId).toBe('front_door_open');
    const atDoor = [...s.visitedStates];

    walkTo(k, 0.0, -2.0);
    expect(s.stateId).toBe('ramp_top');
    seeArea();
    pastTheStone(k);
    expect(s.stateId).toBe('ramp_past_trap');
    expect(s.danger.setBackCount).toBe(0);
    walkTo(k, 0.0, -28.0);
    seeArea();
    walkTo(k, -1.5, -29.6);
    expect(press(k)).toBe('light_pillars_oil');
    turnMirrors(k);
    walkTo(k, 0.0, -51.5);
    for (let i = 0; i < 500 && m.pillarsFarDoorOpenProgress < 0.86; i++) wait(k, 1);
    expect(s.stateId).toBe('pillars_mirrors_aligned');

    walkTo(k, 0.0, -54.5);
    walkTo(k, -1.2, -55.2, { tolM: 0.1 }); // to within 0.1 m: the ledge's line is at z -55.0, and 0.35 m short of the point can be short of the line
    seeArea();
    expect(s.stateId).toBe('bridge_near_ledge');
    expect(press(k)).toBe('light_bridge_oil');
    expect(s.stateId).toBe('bridge_lit');
    walkTo(k, 1.2, -55.4);
    expect(press(k)).toBe('pull_bridge_chain');
    expect(s.stateId).toBe('bridge_extended');
    for (let i = 0; i < 400 && m.bridgeSwingProgress < 0.99; i++) wait(k, 1);
    walkTo(k, 0.0, -55.2);
    // Follow the near-ledge cue ("Wait for the gap, then walk across."): wait before each blade until clear
    // and swinging outward, then walk across with 0 set-backs.
    const bridgeWaitZ = [-56.4, -58.15, -59.65, -61.15];
    for (let bi = 0; bi < bridgeWaitZ.length; bi++) {
      walkTo(k, 0.0, bridgeWaitZ[bi]!, { run: false, tolM: 0.12 });
      let prevX = Math.abs(Math.sin(m.bladeAnglesRad[bi]!) * 7.45);
      for (let t = 0; t < 400; t++) {
        wait(k, 1);
        const curX = Math.abs(Math.sin(m.bladeAnglesRad[bi]!) * 7.45);
        if (curX >= 0.4 && curX <= 0.9 && curX > prevX) break;
        prevX = curX;
      }
    }
    walkTo(k, 0.0, -64.5, { run: false, tolM: 0.15 });
    expect(s.walker.z).toBeLessThanOrEqual(-64.0);
    expect(s.stateId).toBe('bridge_far_ledge');
    const bridgeSetBacks = s.danger.setBackCount;

    walkTo(k, 0.0, -67.5);
    seeArea();
    expect(press(k)).toBe('take_key');
    expect(s.stateId).toBe('keyroom_trap_active');
    walkTo(k, -1.4, -68.8);
    expect(press(k)).toBe('jam_gears');
    expect(s.stateId).toBe('keyroom_unlocked');
    wait(k, Math.ceil(3.1 * 60));
    expect(press(k)).toBe('pull_prybar_from_gears');
    walkTo(k, 0.0, -72.0);
    seeArea();
    expect(s.stateId).toBe('gallery_entry');
    walkTo(k, -1.2, -85.0);
    walkTo(k, 0.0, -95.2);
    expect(m.scorpionEmerged).toBe(true);
    for (let i = 0; i < 10 && !m.scorpionDefeated; i++) {
      const sp = m.scorpionPosition;
      walkTo(k, sp[0], sp[2] + 2.5, { tolM: 0.8 });
      expect(interactLive(k.sim, live).action).toBe('strike_scorpion');
    }
    wait(k, 1);
    expect(s.stateId).toBe('gallery_scorpion_defeated');
    walkTo(k, 0.0, -105.4);
    seeArea();
    expect(s.stateId).toBe('burial_entry');
    expect(press(k)).toBe('light_burial_oil');
    walkTo(k, -0.4, -108.8);
    expect(press(k)).toBe('unlock_sarcophagus');
    walkTo(k, -1.3, -110.25);
    expect(press(k)).toBe('push_sarcophagus_lid');
    for (let i = 0; i < 450 && m.sarcophagusLidOpenProgress < 0.99; i++) wait(k, 1);
    expect(interactLive(k.sim, live).action).toBe('lift_mask');
    expect(s.stateId).toBe('escape_burial_start');
    const wayIn = [...s.visitedStates];
    const setBacksAtMask = s.danger.setBackCount;

    // the escape
    for (const [x, z] of [[0, -103.5], [0, -102.5], [-1.8, -102.0], [-1.8, -99.5], [1.0, -97.0], [1.0, -93.5], [-1.2, -88.0],
      [-1.2, -83.0], [0, -72.0], [0, -69.5], [0, -64.5], [0, -55.0], [0, -52.0], [0, -27.5], [0, 2.5]] as const) {
      walkTo(k, x, z);
      expect(s.areaId).toBe(areaIdAtPosition(s.walker.x, s.walker.z)); // the area stays the one he stands in, never 9
    }
    expect(s.stateId).toBe('escape_tomb_front');
    walkTo(k, 0.0, 9.0);
    walkTo(k, 0.0, 22.0);
    expect(s.stateId).toBe('escape_tomb_front');
    // The mask let go in the canyon: at the mouth without it the walk has not ended. Taken up again, it ends there.
    expect(dropHeldLive(k.sim, k.colliders, live).action).toBe('drop');
    expect(s.tools.inventory.mask.location).toBe('ground');
    const maskAt = [...s.tools.positions.mask];
    walkTo(k, 4.589, 29.0);
    expect(s.walker.z).toBeGreaterThanOrEqual(28.553);
    wait(k, 60);
    expect(s.stateId).toBe('escape_tomb_front');
    expect(s.visitedStates).not.toContain('escape_canyon_mouth');
    walkTo(k, maskAt[0], maskAt[2] + 0.4);
    expect(press(k)).toBe('pickup');
    expect(s.tools.inventory.mask.location).toBe('main_hand');
    expect(s.stateId).toBe('escape_tomb_front');
    walkTo(k, 4.589, 29.0);
    expect(s.stateId).toBe('escape_canyon_mouth');
    expect(k.sim.snapshot().visitedStates[s.visitedStates.length - 1]).toBe('escape_canyon_mouth');
    const escape = s.visitedStates.slice(wayIn.length - 1);

    say(`door press ${door}; set-backs: ${bridgeSetBacks} on the way in, ${s.danger.setBackCount - setBacksAtMask} in the escape; areas met ${areas.join(' ')}`);
    say(`to the open door: ${atDoor.join(' > ')}`);
    say(`way in (${wayIn.length} ids): ${wayIn.join(' > ')}`);
    say(`escape (${escape.length} ids): ${escape.join(' > ')}`);

    expect(atDoor).toEqual(['camp_arrival', 'camp_tools_taken', 'camp_torch_lit', 'front_canyon_entry', 'front_door_seal', 'front_seal_cleared', 'front_door_open']);
    // the escape: all fifteen, each once, in the table's order (no set-back on this run)
    const escapeIds = WALK_STATE_TABLE.areas.find((a) => a.areaId === '9')!.states.map((n) => n.id);
    expect(escapeIds.length).toBe(15);
    expect(s.danger.setBackCount).toBe(setBacksAtMask);
    expect(escape).toEqual(escapeIds);
    // the way in: with the set-backs of the bridge taken out, every id is in the table's order and none is the old stuck id
    const order = new Map(allStates(WALK_STATE_TABLE).map((n, i) => [n.id, i] as const));
    if (bridgeSetBacks === 0) {
      for (let i = 1; i < wayIn.length; i++) expect(order.get(wayIn[i])!, `${wayIn[i - 1]} > ${wayIn[i]}`).toBeGreaterThan(order.get(wayIn[i - 1])!);
    }
    for (const id of ['ramp_top', 'ramp_dart_trap', 'ramp_past_trap', 'pillars_entry', 'pillars_lit', 'pillars_mirrors_aligned',
      'bridge_near_ledge', 'bridge_lit', 'bridge_extended', 'bridge_crossing', 'bridge_far_ledge', 'keyroom_entry',
      'keyroom_trap_active', 'keyroom_unlocked', 'gallery_entry', 'gallery_approaching', 'gallery_scorpion_fight',
      'gallery_scorpion_defeated', 'burial_entry', 'burial_lit', 'burial_unlocked', 'burial_lid_open', 'escape_burial_start']) {
      expect(wayIn, id).toContain(id);
    }
    // not written, and rightly: the map was not read, the brazier not lit, the treasury not entered
    for (const id of ['camp_map_read', 'ramp_brazier_lit', 'treasury_entry', 'treasury_chest_opened', 'treasury_wall_cleared']) {
      expect(s.visitedStates, id).not.toContain(id);
    }
  }, 120_000);
});

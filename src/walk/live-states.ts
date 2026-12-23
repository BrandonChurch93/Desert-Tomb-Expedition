// State ids followed in hand-driven play (whole-walk row G2; lead Rulings 538mf and 538mh, Dec 21, 2026).
//
// The scripted walk records a state id at the end of each of its legs. Hand play had no such record: the id stayed
// `camp_arrival` from the camp to the hall of pillars, and in the escape only four of fifteen ids were written.
// This file follows the walker through `src/walk/state-table.json` instead. Once a live tick it looks at the
// transitions of the state the walk is in and records the next state as soon as what that step asks for is true:
// a thing done (read from the mechanisms and the tools) or a place reached (read from the walker's position).
//
// It writes no state of its own: every id is a node of the table, reached along the table's transitions.
// Set-backs are not followed here; `WalkSimulation.triggerSetBack` records their return state as before.

import { areaIdAtPosition, BRIDGE_SHAFT } from '../scenes/colliders';
import { CAMP_SAND_HALF_OUT_M, campSandLocal } from '../world/camp/campSandEdge';
import { WALK_STATE_TABLE, allStates, isToolWithWalker, stateIndexMap, stateNodeMap, type WalkTransition } from './state-table';
import type { FullWalkState, WalkSimulation } from './simulation';

const NODES = stateNodeMap(WALK_STATE_TABLE);
const ORDER = stateIndexMap(WALK_STATE_TABLE);

/** The tomb door's seal on the floor plan and the reach of its press (src/walk/live-step.ts, the door-seal press). */
export const LIVE_STATE_SEAL_AT: readonly [number, number] = [0, 1.1];
export const LIVE_STATE_SEAL_REACH_M = 3.0;
/**
 * A walker counts as back in the camp only this far in front of the camp's cliff face, so that a step to and fro
 * on the line between camp and canyon does not write the two ids over and over. The builder's number. The line is
 * the face itself, which the layout turns with the camp (`areaIdAtPosition`, Ruling 538ox item 3), not one z
 * (Ruling 538pv item 2).
 */
export const LIVE_STATE_CAMP_RETURN_M = 2.0;
/**
 * A step whose own condition has not come true may be passed over when a later step's has: at most this many states
 * in a row (a walker who reads the map and leaves the camp without the tools passes over two).
 */
export const LIVE_STATE_PASS_OVER_MAX = 2;
/** The most ids one call writes (the longest chain of the table that can come true at once is far shorter). */
const ADVANCE_MAX = 16;

type Holds = (s: FullWalkState) => boolean;

const nodeZ = (id: string): number => NODES.get(id)!.position[2];
/** Going in: the walker has come down to the z of the state's own point. */
const inwardTo = (id: string): Holds => (s) => !s.mechanisms.escapeActive && s.walker.z <= nodeZ(id);
/** Going out, in the escape: the walker has come up to the z of the state's own point. */
const outwardTo = (id: string): Holds => (s) => s.mechanisms.escapeActive && s.walker.z >= nodeZ(id);
const withWalker = (s: FullWalkState, id: 'torch' | 'prybar' | 'disc'): boolean => isToolWithWalker(s.tools.inventory[id], false);
const outOfCamp: Holds = (s) => areaIdAtPosition(s.walker.x, s.walker.z) !== '1';
/** The mask is in one of the walker's hands (the end state's own words: "gold burial mask in main hand"). */
const maskInHand: Holds = (s) => {
  const at = s.tools.inventory.mask.location;
  return at === 'main_hand' || at === 'other_hand';
};
/** In the dig camp and more than `LIVE_STATE_CAMP_RETURN_M` in front of the line of its cliff face, at any z. */
const backInCamp: Holds = (s) =>
  !s.mechanisms.escapeActive &&
  areaIdAtPosition(s.walker.x, s.walker.z) === '1' &&
  campSandLocal(s.walker.x, s.walker.z)[1] + CAMP_SAND_HALF_OUT_M > LIVE_STATE_CAMP_RETURN_M;
const inTreasury: Holds = (s) => areaIdAtPosition(s.walker.x, s.walker.z) === '4a';
const inHall: Holds = (s) => areaIdAtPosition(s.walker.x, s.walker.z) === '4';

/**
 * What each step of the table asks for, by its `act`. Every transition of the table that is not a set-back has a
 * line here (src/walk/live-states.test.ts proves it), so a new step in the table cannot go unfollowed unseen.
 */
export const LIVE_STATE_STEPS: Readonly<Record<string, Holds>> = {
  // Area 1, the dig camp
  read_map: (s) => s.mechanisms.campMapRead,
  take_camp_tools: (s) => withWalker(s, 'torch') && withWalker(s, 'prybar') && withWalker(s, 'disc'),
  light_torch_at_lamp: (s) => s.tools.inventory.torch.lit && withWalker(s, 'torch'),
  leave_camp_early: outOfCamp,
  walk_to_canyon_mouth: outOfCamp,
  // Area 2, the canyon and the tomb front
  walk_canyon_to_door: (s) =>
    Math.hypot(s.walker.x - LIVE_STATE_SEAL_AT[0], s.walker.z - LIVE_STATE_SEAL_AT[1]) <= LIVE_STATE_SEAL_REACH_M,
  return_to_camp_for_tools: backInCamp,
  return_to_camp_from_door: backInCamp,
  return_to_camp_for_missing_tool: backInCamp,
  brush_door_seal: (s) => s.mechanisms.doorSealBrushed,
  fit_and_turn_sun_disc: (s) => s.mechanisms.doorSunDiscTurned,
  enter_tomb_threshold: inwardTo('ramp_top'),
  // Area 3, the entry ramp
  light_ramp_brazier: (s) => s.mechanisms.rampBrazierLit,
  approach_dart_trap_unlit: inwardTo('ramp_dart_trap'),
  approach_dart_trap: inwardTo('ramp_dart_trap'),
  clear_dart_trap: inwardTo('ramp_past_trap'),
  light_ramp_torches_and_descend: inwardTo('pillars_entry'),
  // Area 4, the hall of pillars, and 4a, the treasury
  light_pillars_oil_troughs: (s) => s.mechanisms.pillarsOilLit,
  align_four_mirrors: (s) => s.mechanisms.sunBeamHitsSeal,
  enter_treasury_before_mirrors: inTreasury,
  enter_treasury_after_mirrors: inTreasury,
  cross_pillars_far_door: inwardTo('bridge_near_ledge'),
  pry_treasury_chest: (s) => inTreasury(s) && s.mechanisms.treasuryChestOpened,
  brush_treasury_wall_first: (s) => inTreasury(s) && s.mechanisms.treasuryWallBrushed,
  brush_treasury_wall: (s) => inTreasury(s) && s.mechanisms.treasuryWallBrushed,
  exit_treasury_to_hall: inHall,
  exit_treasury_after_chest: inHall,
  exit_treasury_complete: inHall,
  // Area 5, the blade bridge
  light_bridge_oil_basin: (s) => s.mechanisms.bridgeOilBasinLit,
  pull_bridge_chain_dark: (s) => s.mechanisms.bridgeChainPulled,
  pull_bridge_chain: (s) => s.mechanisms.bridgeChainPulled,
  // "Step onto the bridge span": the span begins where the shaft does (world/layout.json, area 5, "Shaft").
  step_onto_bridge: (s) => !s.mechanisms.escapeActive && s.mechanisms.bridgeChainPulled && s.walker.z < BRIDGE_SHAFT.maxZ,
  reach_far_ledge: inwardTo('bridge_far_ledge'),
  enter_keyroom_doorway: inwardTo('keyroom_entry'),
  // Area 6, the key room
  take_key_from_pedestal: (s) => s.mechanisms.keyTaken,
  jam_gears_with_prybar: (s) => s.mechanisms.keyRoomGearsJammed || s.mechanisms.keyRoomDoorsLockedOpen,
  enter_gallery: inwardTo('gallery_entry'),
  // Area 7, the gallery of kings
  walk_gallery_lighting_torches: inwardTo('gallery_approaching'),
  trigger_scorpion_emergence: (s) => s.mechanisms.scorpionEmerged && !s.mechanisms.scorpionDefeated,
  defeat_scorpion: (s) => s.mechanisms.scorpionDefeated,
  enter_burial_chamber: inwardTo('burial_entry'),
  // Area 8, the burial chamber
  light_burial_oil_channel: (s) => s.mechanisms.burialOilLit,
  unlock_sarcophagus: (s) => s.mechanisms.sarcophagusUnlocked,
  push_sarcophagus_lid: (s) => s.mechanisms.sarcophagusLidOpenProgress > 0,
  lift_burial_mask: (s) => s.mechanisms.maskLifted,
  // Area 9, the escape: each id at the z of its own point, going out
  run_out_of_burial: outwardTo('escape_burial_run'),
  exit_burial_to_gallery: outwardTo('escape_gallery_start'),
  run_gallery_escape: outwardTo('escape_gallery_run'),
  reach_escape_keyroom: outwardTo('escape_keyroom_start'),
  run_keyroom_escape: outwardTo('escape_keyroom_run'),
  reach_escape_bridge: outwardTo('escape_bridge_start'),
  run_bridge_ledge: outwardTo('escape_bridge_ledge_run'),
  run_onto_breaking_bridge: outwardTo('escape_bridge_span_run'),
  reach_escape_pillars: outwardTo('escape_pillars_start'),
  run_pillars_escape: outwardTo('escape_pillars_run'),
  reach_escape_ramp: outwardTo('escape_ramp_start'),
  run_up_ramp_escape: outwardTo('escape_ramp_run'),
  // "Clear the threshold [0, 0, 0] onto the sand drift [0, -0.1, 1.1]": the drift's point, not the state's own
  // (16.882 is where the walker stands in the court once the front has fallen in behind him).
  exit_tomb_doorway: (s) => s.mechanisms.escapeActive && s.walker.z >= LIVE_STATE_SEAL_AT[1],
  // The walk ends at the mouth with the mask in a hand. A walker who let it go on the way out and comes to the mouth
  // without it has not ended the walk: the id waits until he comes there with it.
  walk_to_canyon_mouth_end: (s) => outwardTo('escape_canyon_mouth')(s) && maskInHand(s),
};

const holds = (tr: WalkTransition, s: FullWalkState): boolean => !tr.setBackId && (LIVE_STATE_STEPS[tr.act]?.(s) ?? false);
/** A step that leads on along the route (not a way back to the camp or out of the treasury, and not a set-back). */
const leadsOn = (from: string, tr: WalkTransition): boolean => !tr.setBackId && (ORDER.get(tr.to) ?? -1) > (ORDER.get(from) ?? -1);

/**
 * The state the walk goes to next from the one it is in, or null while nothing has come true.
 * First the state's own steps, in the table's order. If none holds, steps of the states that lead on from it are
 * tried, passing over at most `LIVE_STATE_PASS_OVER_MAX` states whose own step has not come true (never over a way
 * back and never over a set-back).
 */
export function nextLiveState(s: FullWalkState): string | null {
  const here = NODES.get(s.stateId);
  if (!here) return null;
  for (const tr of here.transitions) if (tr.to !== here.id && holds(tr, s)) return tr.to;
  let rim = here.transitions.filter((tr) => leadsOn(here.id, tr)).map((tr) => tr.to);
  const seen = new Set<string>([here.id, ...rim]);
  for (let passed = 1; passed <= LIVE_STATE_PASS_OVER_MAX && rim.length > 0; passed++) {
    const further: string[] = [];
    for (const id of rim) {
      const node = NODES.get(id);
      if (!node) continue;
      for (const tr of node.transitions) {
        if (!leadsOn(id, tr) || seen.has(tr.to)) continue;
        if (holds(tr, s)) return tr.to;
        seen.add(tr.to);
        further.push(tr.to);
      }
    }
    rim = further;
  }
  return null;
}

/**
 * Once a live tick: records every state that has come true, in order, and gives their ids. Each is recorded with
 * the area the walker stands in, as the gallery ids of the escape already were (the table files every escape state
 * under area 9; hand play keeps the room by position).
 */
export function followLiveStates(sim: WalkSimulation): string[] {
  const s = sim.state;
  const written: string[] = [];
  for (let i = 0; i < ADVANCE_MAX; i++) {
    const next = nextLiveState(s);
    if (!next || next === s.stateId) break;
    sim.recordTargetState(next, areaIdAtPosition(s.walker.x, s.walker.z));
    written.push(next);
  }
  return written;
}

/** Every act of the table that is not a set-back: what `LIVE_STATE_STEPS` must cover. */
export function liveStateActsOfTable(): string[] {
  return allStates(WALK_STATE_TABLE).flatMap((n) => n.transitions.filter((tr) => !tr.setBackId).map((tr) => tr.act));
}

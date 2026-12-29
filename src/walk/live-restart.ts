// The restart at the end (Ruling 538mh, job 7; Rulings 538tm and 538tq, job 494vk). The state table names no
// control for it and its end state is terminal, so the end holds until a deliberate act: an unbroken hold of
// RESTART_HOLD_TICKS ticks. Desktop, the R key held; headset, a trigger or a squeeze held (controllers) or a pinch
// in the air held (tracked hands), by a hand that holds nothing. A press let go sooner asks nothing. The hold acts
// only at the walk's end state, the canyon mouth, and puts the whole game back at the Dig Camp start.
import { MESSAGE_VISUAL_STYLE, type HandSlot, type WorldMessagePlacement } from '../hands/tools';
import type { FullWalkState } from './simulation';
import { WALK_STATE_TABLE } from './state-table';

/** The desktop key that starts the game again at the end: `KeyboardEvent.code`. */
export const RESTART_KEY_CODE = 'KeyR';
export const RESTART_WORDS_DESKTOP = 'Hold R to start again';
/** Per-way headset end words (Rulings 538ta, 538tq): controllers squeeze and hold; tracked hands pinch the air (clear of the waist belt) and hold. */
export const RESTART_WORDS_CONTROLLER = 'Squeeze and hold to start again';
export const RESTART_WORDS_HAND = 'Pinch the air and hold to start again';
export const RESTART_WORDS_SESSION = RESTART_WORDS_CONTROLLER;
/**
 * The same words when no hand is empty (Ruling 538uq, job 494xk): the mask in one hand and a thing in the other.
 * Only a hand that holds nothing can ask the restart, so the line says what to do first.
 */
export const RESTART_WORDS_CONTROLLER_HANDS_FULL = 'Release one grip, then squeeze and hold to start again';
export const RESTART_WORDS_HAND_HANDS_FULL = 'Open one hand, then pinch the air and hold to start again';
/** How far ahead of the walker the words stand, m: inside the one-prompt reach of the world's words. */
export const RESTART_WORDS_AHEAD_M = 2.0;
/** The unbroken hold that starts the game again, in ticks (Ruling 538tq): 2.0 s at the walk's 60 ticks a second. */
export const RESTART_HOLD_TICKS = 120;

/** True once the walk stands at its end state (the canyon mouth, mask in hand): the only place a restart acts. */
export function atWalkEnd(state: Pick<FullWalkState, 'stateId'>): boolean {
  return state.stateId === WALK_STATE_TABLE.endStateId;
}

/** What a hold at the end carries from one stepped frame to the next. It is no part of the walker's state. */
export interface RestartHold {
  /** Ticks the control has been down, unbroken, at the end state. */
  ticks: number;
  /** Desktop: the key went down before the walk stood at its end; that press never counts. */
  stale: boolean;
  /** Headset: the hand and the control whose press began the hold (`grab`: squeeze or pinch; `use`: trigger). */
  by: { hand: HandSlot; kind: 'grab' | 'use' } | null;
}

export function newRestartHold(): RestartHold {
  return { ticks: 0, stale: false, by: null };
}

/**
 * The desktop's hold. `keyDown`: R is down (a key repeat is no new press; key up ends the hold). The count runs
 * only over ticks that began and ended at the end state, starts again from 0 when the key is let go, and a key
 * that went down before the end never counts. True once, on the tick the hold comes to RESTART_HOLD_TICKS.
 */
export function keyHoldAsksRestart(
  hold: RestartHold,
  wasAtEnd: boolean,
  state: Pick<FullWalkState, 'stateId'>,
  keyDown: boolean,
  ticks: number,
): boolean {
  if (!keyDown) { hold.ticks = 0; hold.stale = false; return false; }
  if (!wasAtEnd || !atWalkEnd(state)) { hold.ticks = 0; hold.stale = true; return false; }
  if (hold.stale) return false;
  hold.ticks += ticks;
  if (hold.ticks < RESTART_HOLD_TICKS) return false;
  hold.ticks = 0;
  hold.stale = true;
  return true;
}

/**
 * A session's hold. It begins with a hand's fresh press (a controller's trigger, or a squeeze or pinch) that found
 * nothing to use or take, by a hand that holds nothing, in a frame that began at the end state; it runs while that
 * same control of that same hand stays down (`down`: the session's own note of each hand, closed or using) and the
 * hand still holds nothing. A let-go puts the count back to 0. The hand that holds the mask never counts, and a
 * press that takes a thing (the key off the belt) never begins a hold. True once, on the tick the hold comes to
 * RESTART_HOLD_TICKS.
 */
export function sessionAsksRestart(
  hold: RestartHold,
  wasAtEnd: boolean,
  state: Pick<FullWalkState, 'stateId' | 'tools'>,
  actions: ReadonlyArray<{ hand: HandSlot; kind: 'grab' | 'release' | 'use'; action: string }>,
  down: { closed: Record<HandSlot, boolean>; using: Record<HandSlot, boolean> },
  ticks: number,
): boolean {
  if (!wasAtEnd || !atWalkEnd(state)) { hold.ticks = 0; hold.by = null; return false; }
  const empty = (hand: HandSlot): boolean =>
    !Object.values(state.tools.inventory).some((t) => t.location === (hand === 'main' ? 'main_hand' : 'other_hand'));
  const by = hold.by;
  if (by && (by.kind === 'grab' ? down.closed[by.hand] : down.using[by.hand]) && empty(by.hand)) {
    hold.ticks += ticks;
  } else {
    hold.by = null;
    hold.ticks = 0;
    for (const a of actions) {
      if (a.kind === 'release' || a.action !== 'none' || !empty(a.hand)) continue;
      hold.by = { hand: a.hand, kind: a.kind };
      hold.ticks = ticks;
      break;
    }
  }
  if (hold.ticks < RESTART_HOLD_TICKS) return false;
  hold.ticks = 0;
  hold.by = null;
  return true;
}

/** The words at the end: which hold starts the game again. They stand ahead of the walker, where he looks. */
export function liveRestartPrompts(
  state: FullWalkState,
  eyeHeightM: number,
  inSession = false,
  inputKind: 'controller' | 'hand' = 'controller',
): WorldMessagePlacement[] {
  if (!atWalkEnd(state)) return [];
  const w = state.walker;
  // Forward is (-sin(yaw), -cos(yaw)), as the live step has it.
  const x = w.x - Math.sin(w.yaw) * RESTART_WORDS_AHEAD_M;
  const z = w.z - Math.cos(w.yaw) * RESTART_WORDS_AHEAD_M;
  // Both hands full (the mask and a torch, a pry bar, the key off the belt): no hand can ask until one is opened.
  const held = Object.values(state.tools.inventory);
  const noHandEmpty = held.some((t) => t.location === 'main_hand') && held.some((t) => t.location === 'other_hand');
  const text = !inSession
    ? RESTART_WORDS_DESKTOP
    : inputKind === 'hand'
      ? (noHandEmpty ? RESTART_WORDS_HAND_HANDS_FULL : RESTART_WORDS_HAND)
      : (noHandEmpty ? RESTART_WORDS_CONTROLLER_HANDS_FULL : RESTART_WORDS_CONTROLLER);
  return [{
    thing: 'mask',
    kind: 'take',
    text,
    worldPosition: [x, w.y + eyeHeightM - 0.35, z],
    atReadingDistance: true,
    strongShadow: true,
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: RESTART_WORDS_AHEAD_M,
    opacity: 1,
  }];
}

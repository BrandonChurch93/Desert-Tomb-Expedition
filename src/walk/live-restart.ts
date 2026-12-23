// The restart at the end (Ruling 538mh, job 7). The state table names no control for it, so the builder chose:
// desktop, the R key; headset, a trigger press (or an empty hand's pinch) that does nothing else. Both act only
// at the walk's end state, the canyon mouth, and put the whole game back at the Dig Camp start.
import { MESSAGE_VISUAL_STYLE, type WorldMessagePlacement } from '../hands/tools';
import type { FullWalkState } from './simulation';
import { WALK_STATE_TABLE } from './state-table';

/** The desktop key that starts the game again at the end: `KeyboardEvent.code`. */
export const RESTART_KEY_CODE = 'KeyR';
export const RESTART_WORDS_DESKTOP = 'R: Start again';
/** Per-way headset end words (Ruling 538ta): controllers squeeze; tracked hands pinch the air (clear of the waist belt). */
export const RESTART_WORDS_CONTROLLER = 'Squeeze to start again';
export const RESTART_WORDS_HAND = 'Pinch the air to start again';
export const RESTART_WORDS_SESSION = RESTART_WORDS_CONTROLLER;
/** How far ahead of the walker the words stand, m: inside the one-prompt reach of the world's words. */
export const RESTART_WORDS_AHEAD_M = 2.0;

/** True once the walk stands at its end state (the canyon mouth, mask in hand): the only place a restart acts. */
export function atWalkEnd(state: Pick<FullWalkState, 'stateId'>): boolean {
  return state.stateId === WALK_STATE_TABLE.endStateId;
}

/**
 * A session's frame asks for the restart: the frame began at the end state, and a hand's fresh press in it (a
 * controller's trigger, or a squeeze or pinch of an empty hand) found nothing to use or take. A press that picks
 * the mask up again, and any let-go, never asks.
 */
export function sessionAsksRestart(
  wasAtEnd: boolean,
  state: Pick<FullWalkState, 'stateId'>,
  actions: ReadonlyArray<{ kind: 'grab' | 'release' | 'use'; action: string }>,
): boolean {
  if (!wasAtEnd || !atWalkEnd(state)) return false;
  return actions.some((a) => a.kind !== 'release' && a.action === 'none');
}

/** The words at the end: which press starts the game again. They stand ahead of the walker, where he looks. */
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
  const text = !inSession
    ? RESTART_WORDS_DESKTOP
    : inputKind === 'hand'
      ? RESTART_WORDS_HAND
      : RESTART_WORDS_CONTROLLER;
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

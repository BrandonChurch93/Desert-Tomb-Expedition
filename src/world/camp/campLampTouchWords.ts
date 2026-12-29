// The words at the camp's lamp for a wearer with tracked hands (Ruling 538pd item 3, lead, Dec 22, 2026): "with
// tracked hands no words tell the player to touch the unlit torch to the lamp flame, and the camp is the first thing
// a headset player meets. Add one prompt for tracked hands only, shown while the unlit torch is in a tracked hand
// near the lamp and gone once the torch is lit; no words about a press."
// A tracked hand has no trigger, and its pinch is the grip that holds the torch: the touch at the flame
// (campTouchUse.ts) is the one way it lights. Controllers and the desktop's keys keep the words they have.
// The line is not among the kit's words (config/showcase.json `messages`; kit/02-SUBJECT.md, The pick-up messages):
// it awaits the manager's addendum. Pure state and arithmetic: no three.js, no clock, no chance.

import { MESSAGE_VISUAL_STYLE, type ToolSystemState, type WorldMessagePlacement } from '../../hands/tools';
import { CAMP_OIL_LAMP } from './spec';

/** The line for tracked hands, word for word as Ruling 538pd gives it. */
export const CAMP_LAMP_TOUCH_WORDS = 'Touch the torch to the lamp flame.';
/** The line for controllers (Order 232): trigger pull or touching the flame lights the held unlit torch. */
export const CAMP_LAMP_CONTROLLER_WORDS = 'Pull trigger or touch lamp to light torch.';
/**
 * Near the lamp: from the walker to the flame, on the ground. The builder's number: the 2.5 m inside which the
 * scene draws a `take` line at all (src/scenes/blockoutCore.ts, syncWorldMessages); from further off the line
 * would be in the list and never drawn.
 */
export const CAMP_LAMP_TOUCH_WORDS_NEAR_M = 2.5;
/** The words stand this far over the flame: the 0.35 m of the session's other prompts over their things (src/walk/live-step.ts, sessionPickupPrompts). */
export const CAMP_LAMP_TOUCH_WORDS_UP_M = 0.35;

/** What a session's hand is this frame (src/walk/session-input.ts, `SessionHandSample.kind`). */
export type CampHandKind = 'controller' | 'hand';

export function isCampLampTouchWords(msg: { readonly thing: string; readonly kind: string; readonly text: string }): boolean {
  return (
    msg.thing === 'torch' &&
    msg.kind === 'take' &&
    (msg.text === CAMP_LAMP_TOUCH_WORDS || msg.text === CAMP_LAMP_CONTROLLER_WORDS)
  );
}

/**
 * The line as it stands this frame, or null. `handsAre` is what the session's hands are: the hand that holds the
 * torch, or the other hand when the headset has lost sight of that one; null when it sees neither, or outside a
 * session. The line stands while the torch is unlit in a hand and the walker is within
 * `CAMP_LAMP_TOUCH_WORDS_NEAR_M` of the flame, using tracked-hand or controller wording to match `handsAre`.
 */
export function campLampTouchWords(
  state: { readonly tools: ToolSystemState; readonly walker: { readonly x: number; readonly z: number } },
  handsAre: CampHandKind | null,
): WorldMessagePlacement | null {
  if (handsAre !== 'hand' && handsAre !== 'controller') return null;
  const torch = state.tools.inventory.torch;
  if (torch.lit || (torch.location !== 'main_hand' && torch.location !== 'other_hand')) return null;
  const f = CAMP_OIL_LAMP.firePoint;
  const d = Math.hypot(f[0] - state.walker.x, f[2] - state.walker.z);
  if (d > CAMP_LAMP_TOUCH_WORDS_NEAR_M) return null;
  return {
    thing: 'torch',
    kind: 'take',
    text: handsAre === 'hand' ? CAMP_LAMP_TOUCH_WORDS : CAMP_LAMP_CONTROLLER_WORDS,
    worldPosition: [f[0], f[1] + CAMP_LAMP_TOUCH_WORDS_UP_M, f[2]],
    atReadingDistance: true,
    strongShadow: true, // the camp stands in daylight: the stronger shadow, as its "Take the pry bar." has
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: d,
    opacity: 1,
  };
}

/** Takes the line out of the list of words the scene draws (`tools.doorSealMessages`), if it is there. */
export function clearCampLampTouchWords(tools: ToolSystemState): void {
  if (tools.doorSealMessages.some(isCampLampTouchWords)) {
    tools.doorSealMessages = tools.doorSealMessages.filter((msg) => !isCampLampTouchWords(msg));
  }
}

/**
 * Once a session frame, after its ticks: the line is put into the list of words the scene draws, or taken out of
 * it. The live tick takes it out again (src/walk/press-words.ts, tidyPressWords), so it stands for one frame's
 * draw and no longer unless the next frame puts it back: a walk that leaves the session for the keys never keeps it.
 */
export function syncCampLampTouchWords(
  state: { readonly tools: ToolSystemState; readonly walker: { readonly x: number; readonly z: number } },
  handsAre: CampHandKind | null,
): WorldMessagePlacement | null {
  clearCampLampTouchWords(state.tools);
  const words = campLampTouchWords(state, handsAre);
  if (words) state.tools.doorSealMessages = [...state.tools.doorSealMessages, words];
  return words;
}

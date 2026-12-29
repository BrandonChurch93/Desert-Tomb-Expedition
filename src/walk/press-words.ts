// The words of a blocked press (lead Ruling 538mg, Dec 21, 2026): a press that is answered `..._blocked` because a
// thing is missing shows the kit's own line for that thing, floating in the world in front of the walker. One path
// for the desktop's keys and the headset's hands: `interactLive` passes every answer through `showBlockedPressWords`.
//
// No new words: the lines are those of `config/showcase.json`, `messages` (kit/02-SUBJECT.md, The pick-up messages;
// line 358: "These messages are the only words in the world that are not carved, painted or written on a thing").
// The words go into `tools.doorSealMessages`, the one list of press words that both the desktop and the headset
// already draw (src/core/engine.ts; src/scenes/blockoutCore.ts, syncFromWalkState).

import { MESSAGE_VISUAL_STYLE, type ToolSystemState, type WorldMessagePlacement } from '../hands/tools';
import { areaIdAtPosition, buildLayoutColliders, type BoxCollider } from '../scenes/colliders';
import { isCampLampTouchWords } from '../world/camp/campLampTouchWords';
import { WALK_STATE_TABLE, isToolWithWalker, type ToolId, type Vec3 } from './state-table';

/** A press's answer, as `interactLive` gives it. */
export interface PressAnswer {
  action: string;
  detail: string;
}

/** What the words need of the walk: the walker and his things. `FullWalkState` fits. */
export interface PressWordsState {
  walker: { x: number; y: number; z: number; yaw: number };
  tools: ToolSystemState;
}

/**
 * Words of a blocked press go when the walker is further than this from them on the floor plan (he has left the
 * place), or when he has the thing. The builder's number; the same 3.0 m as the door seal's reach.
 */
export const PRESS_WORDS_LEAVE_M = 3.0;
/**
 * The tomb door's seal on the floor plan (src/walk/live-step.ts, the door-seal press). Its reach is not held here:
 * the caller hands over the config's `walk.reach.doorSealM` (`LiveNumbers.doorSealReachM`).
 */
const DOOR_SEAL_AT: readonly [number, number] = [0, 1.1];
/** The two kinds this file places and tidies. The renderer shows a word of these kinds before any `take` prompt. */
const PRESS_WORD_KINDS: ReadonlySet<WorldMessagePlacement['kind']> = new Set(['leftBehind', 'dropped_far_once']);

/** The words keep this far off a solid of the layout on the way out from the eye, and never come nearer than the least. */
export const PRESS_WORDS_CLEAR_M = 0.3;
export const PRESS_WORDS_LEAST_M = 0.6;

let layoutSolids: BoxCollider[] | null = null;

/** Whether a point lies in a standing solid of world/layout.json (its box or drum, turned as the layout turns it). */
export function pointInLayoutSolid(x: number, y: number, z: number): boolean {
  layoutSolids ??= buildLayoutColliders().filter((c) => c.active && !c.moves && c.category !== 'void');
  for (const c of layoutSolids) {
    if (Math.abs(y - c.centre[1]) > c.size[1] * 0.5) continue;
    const ox = x - c.centre[0], oz = z - c.centre[2];
    const co = Math.cos(c.turnYRad), si = Math.sin(c.turnYRad);
    const lx = ox * co - oz * si, lz = ox * si + oz * co;
    if (c.shape === 'cylinder' ? Math.hypot(lx, lz) <= c.size[0] * 0.5 : Math.abs(lx) <= c.size[0] * 0.5 && Math.abs(lz) <= c.size[2] * 0.5) return true;
  }
  return false;
}

/**
 * How far out the words go along (dx, dz) from the walker at height y: the reading distance, or less where a solid
 * of the layout stands in the way (the words are drawn with a depth test: inside a wall nobody reads them).
 */
export function clearReadDistanceM(x: number, y: number, z: number, dx: number, dz: number): number {
  const d = MESSAGE_VISUAL_STYLE.readDistanceM;
  for (let s = 0.1; s <= d + PRESS_WORDS_CLEAR_M + 1e-9; s += 0.05) {
    if (pointInLayoutSolid(x + dx * s, y, z + dz * s)) return Math.min(d, Math.max(PRESS_WORDS_LEAST_M, s - PRESS_WORDS_CLEAR_M));
  }
  return d;
}

const ALL_THINGS: readonly ToolId[] = ['torch', 'prybar', 'disc', 'brush', 'key', 'mask'];

/** The things a blocked answer names: `Missing: prybar, key` gives `['prybar', 'key']`. Any other answer: none. */
export function missingThingsOf(answer: PressAnswer): ToolId[] {
  if (!answer.action.endsWith('_blocked')) return [];
  const m = /^Missing:\s*(.*)$/.exec(answer.detail);
  if (!m) return [];
  return m[1]
    .split(',')
    .map((part) => part.trim())
    .filter((part): part is ToolId => (ALL_THINGS as readonly string[]).includes(part));
}

/** Honest location lines when the pry bar is missing at the scorpion (Orders 291 & 299). */
export const PRYBAR_IN_GEARS_LINE =
  'Your pry bar is in the Key Room gears. Go back and take it; the doors stay open.';
const PRYBAR_DROPPED_LINE = 'You dropped your pry bar. Go back and pick it up.';
const PRYBAR_IN_CAMP_LINE = 'Your pry bar is back in the camp crate. Go back and take it.';

/** Hand pickup reach (matches HAND_REACH_M in src/walk/live-step.ts). */
const HAND_PICKUP_REACH_M = 0.35;

/**
 * The kit's line for a thing the walker lacks, or null when he has it or the kit has no line for it.
 * Never taken, walker in the camp: its take line ("Take the pry bar."). Never taken, walker elsewhere: its
 * left-behind line ("Your pry bar is still at the camp."). Wedged in the Key Room gears: its gears line.
 * Otherwise its dropped line ("Pick up your pry bar.", "Pick up the key.").
 */
export function missingThingLine(
  state: PressWordsState,
  thing: ToolId,
): { kind: WorldMessagePlacement['kind']; text: string } | null {
  const tool = state.tools.inventory[thing];
  if (isToolWithWalker(tool, false)) return null;
  if (thing === 'prybar' && tool.location === 'gear_recess') {
    return { kind: 'leftBehind', text: PRYBAR_IN_GEARS_LINE };
  }
  const g = WALK_STATE_TABLE.globalMessages;
  const meta = g.items.find((i) => i.thing === thing) ?? g.neededLater.find((i) => i.thing === thing);
  if (!meta) return null;
  if (!tool.everPickedUp) {
    const inCamp = areaIdAtPosition(state.walker.x, state.walker.z) === '1';
    if (inCamp && meta.take) return { kind: 'leftBehind', text: meta.take };
    if (meta.leftBehind) return { kind: 'leftBehind', text: meta.leftBehind };
  }
  return { kind: 'dropped_far_once', text: meta.dropped };
}

/**
 * Puts the line of each missing thing at reading distance in front of the walker (nearer where a wall of the layout
 * stands in the way): the way he faces, or toward the hand that pressed. Earlier press words are replaced; entries of other kinds in the list stay. Returns the new words.
 */
export function showMissingThingWords(
  state: PressWordsState,
  eyeHeightM: number,
  things: readonly ToolId[],
  by?: { at: Vec3 },
): WorldMessagePlacement[] {
  const w = state.walker;
  let dx = -Math.sin(w.yaw), dz = -Math.cos(w.yaw);
  if (by) {
    const hx = by.at[0] - w.x, hz = by.at[2] - w.z;
    const len = Math.hypot(hx, hz);
    if (len > 0.05) { dx = hx / len; dz = hz / len; }
  }
  const d = clearReadDistanceM(w.x, w.y + eyeHeightM + 0.08, w.z, dx, dz);
  const area = areaIdAtPosition(w.x, w.z);
  const placed: WorldMessagePlacement[] = [];
  for (const thing of things) {
    const line = missingThingLine(state, thing);
    if (!line) continue;
    const tp = state.tools.positions[thing];
    placed.push({
      thing,
      kind: line.kind,
      text: line.text,
      // The height rule of the tools' own reading-distance words (src/hands/tools.ts), level with the eye.
      worldPosition: [w.x + dx * d, w.y + eyeHeightM + 0.08 + placed.length * 0.2, w.z + dz * d],
      atReadingDistance: true,
      strongShadow: area === '1' || area === '2',
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: Math.hypot(tp[0] - w.x, tp[1] - w.y, tp[2] - w.z),
      opacity: 1,
    });
  }
  if (placed.length > 0) {
    state.tools.doorSealMessages = [
      ...state.tools.doorSealMessages.filter((msg) => !PRESS_WORD_KINDS.has(msg.kind)),
      ...placed,
    ];
  }
  return placed;
}

/**
 * Every press's answer passes through here. A blocked answer that names missing things shows their words; the
 * answer is returned as it came. The tomb door's own press is left alone: `evaluateDoorSealGate` has already put
 * the gate's words in the list.
 */
export function showBlockedPressWords<T extends PressAnswer>(
  state: PressWordsState,
  eyeHeightM: number,
  answer: T,
  by?: { at: Vec3 },
): T {
  if (answer.action === 'door_blocked') return answer;
  if (answer.action === 'strike_scorpion_blocked') {
    // Order 299: at the scorpion, keep telling the player where the pry bar is (gears / dropped / camp crate)
    // across controllers, tracked hands, and desktop. Only show a pick-up line if the dropped pry bar is actually
    // within hand pick-up reach right here.
    const bar = state.tools.inventory.prybar;
    const barPos = state.tools.positions.prybar;
    const barReachableHere =
      bar.location === 'ground' &&
      Boolean(by) &&
      Math.hypot(barPos[0] - by!.at[0], barPos[1] - by!.at[1], barPos[2] - by!.at[2]) < HAND_PICKUP_REACH_M;
    if (!barReachableHere) {
      const text =
        bar.location === 'gear_recess'
          ? PRYBAR_IN_GEARS_LINE
          : bar.location === 'ground'
            ? PRYBAR_DROPPED_LINE
            : PRYBAR_IN_CAMP_LINE;
      const w = state.walker;
      let dx = -Math.sin(w.yaw), dz = -Math.cos(w.yaw);
      if (by) {
        const hx = by.at[0] - w.x, hz = by.at[2] - w.z;
        const len = Math.hypot(hx, hz);
        if (len > 0.05) { dx = hx / len; dz = hz / len; }
      }
      const d = clearReadDistanceM(w.x, w.y + eyeHeightM + 0.08, w.z, dx, dz);
      const area = areaIdAtPosition(w.x, w.z);
      state.tools.doorSealMessages = [
        ...state.tools.doorSealMessages.filter((msg) => !PRESS_WORD_KINDS.has(msg.kind)),
        {
          thing: 'prybar',
          kind: 'leftBehind',
          text,
          worldPosition: [w.x + dx * d, w.y + eyeHeightM + 0.08, w.z + dz * d],
          atReadingDistance: true,
          strongShadow: area === '1' || area === '2',
          style: MESSAGE_VISUAL_STYLE,
          walkerDistanceM: Math.hypot(barPos[0] - w.x, barPos[1] - w.y, barPos[2] - w.z),
          opacity: 1,
        },
      ];
      return answer;
    }
  }
  if (answer.action === 'treasury_chest_blocked') {
    showWrongToolWords(state, eyeHeightM, 'prybar', by);
    return answer;
  }
  const things = missingThingsOf(answer);
  if (things.length > 0) showMissingThingWords(state, eyeHeightM, things, by);
  return answer;
}

const WRONG_TOOL_TEXT: Readonly<Record<ToolId, string>> = {
  key: 'Pick up the key.',
  prybar: 'Pick up the pry bar.',
  torch: 'Pick up the torch.',
  brush: 'Pick up the brush.',
  disc: 'Pick up the sun disc.',
  mask: 'Pick up the gold mask.',
};

/**
 * Wrong-tool line for a target touched with the wrong held tool (Ruling 538rh / 494rb):
 * game-wide in the pattern "Pick up the key." / "Pick up the pry bar.".
 */
export function wrongToolLine(thing: ToolId): { kind: 'dropped_far_once'; text: string } {
  return { kind: 'dropped_far_once', text: WRONG_TOOL_TEXT[thing] };
}

/**
 * Places wrong-tool words at reading distance in front of the walker (clear of layout walls),
 * even when the required tool is riding on the belt/satchel rather than held in a hand.
 */
export function showWrongToolWords(
  state: PressWordsState,
  eyeHeightM: number,
  thing: ToolId,
  by?: { at: Vec3 },
): WorldMessagePlacement {
  const w = state.walker;
  let dx = -Math.sin(w.yaw), dz = -Math.cos(w.yaw);
  if (by) {
    const hx = by.at[0] - w.x, hz = by.at[2] - w.z;
    const len = Math.hypot(hx, hz);
    if (len > 0.05) { dx = hx / len; dz = hz / len; }
  }
  const d = clearReadDistanceM(w.x, w.y + eyeHeightM + 0.08, w.z, dx, dz);
  const area = areaIdAtPosition(w.x, w.z);
  const line = wrongToolLine(thing);
  const tp = state.tools.positions[thing];
  const msg: WorldMessagePlacement = {
    thing,
    kind: line.kind,
    text: line.text,
    worldPosition: [w.x + dx * d, w.y + eyeHeightM + 0.08, w.z + dz * d],
    atReadingDistance: true,
    strongShadow: area === '1' || area === '2',
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: Math.hypot(tp[0] - w.x, tp[1] - w.y, tp[2] - w.z),
    opacity: 1,
  };
  state.tools.doorSealMessages = [
    ...state.tools.doorSealMessages.filter((m) => !PRESS_WORD_KINDS.has(m.kind)),
    msg,
  ];
  return msg;
}

/**
 * Once a live tick: a press word goes when the walker has its thing, or has gone more than `PRESS_WORDS_LEAVE_M`
 * from the words. Words within the tomb door's reach (`doorSealReachM`, the config's `walk.reach.doorSealM`, plus
 * the reading distance) are the door seal's own and are not touched here.
 */
export function tidyPressWords(state: PressWordsState, doorSealReachM: number): void {
  const list = state.tools.doorSealMessages;
  if (list.length === 0) return;
  const w = state.walker;
  const doorZone = doorSealReachM + MESSAGE_VISUAL_STYLE.readDistanceM;
  const kept = list.filter((msg) => {
    // The camp lamp's words for tracked hands stand for one frame's draw: the session's next frame puts them back
    // while they hold (src/world/camp/campLampTouchWords.ts, Ruling 538pd). The desktop's ticks never do.
    if (isCampLampTouchWords(msg)) return false;
    if (!PRESS_WORD_KINDS.has(msg.kind)) return true;
    const [x, , z] = msg.worldPosition;
    if (Math.hypot(x - DOOR_SEAL_AT[0], z - DOOR_SEAL_AT[1]) <= doorZone) return true;
    const tool = state.tools.inventory[msg.thing];
    // Wrong-tool prompts ("Pick up the key." / "Pick up the pry bar.") clear when the tool is in a hand, not merely riding.
    const isWrongToolPrompt = msg.text === WRONG_TOOL_TEXT[msg.thing];
    if (isWrongToolPrompt) {
      if (tool.location === 'main_hand' || tool.location === 'other_hand') return false;
    } else if (isToolWithWalker(tool, false)) {
      return false;
    }
    return Math.hypot(x - w.x, z - w.z) <= PRESS_WORDS_LEAVE_M;
  });
  if (kept.length !== list.length) state.tools.doorSealMessages = kept;
}

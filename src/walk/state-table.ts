// The walk as a state table and pure, deterministic rules for transitions,
// set-backs, the door-seal gate, and pick-up / dropped / unreachable tool messages.
// Phase 1, steps 1 and 2 (kit/08-BUILD-ORDER.md). No drawing, no wall clock.

import rawTable from './state-table.json';

export type Vec3 = [number, number, number];

export type ToolId = 'torch' | 'prybar' | 'disc' | 'key' | 'mask' | 'brush';
export type HandSlot = 'main' | 'other';

export type ToolLocation =
  | 'camp_crate'
  | 'pedestal'
  | 'sarcophagus'
  | 'main_hand'
  | 'other_hand'
  | 'rides_at'
  | 'door_seal_holder'
  | 'door_slab_embedded'
  | 'ground'
  | 'unreachable';

export interface WalkTransition {
  act: string;
  description: string;
  to: string;
  optional: boolean;
  requiresTools?: ToolId[];
  doorSealGate?: boolean;
  setBackId?: string;
}

export interface WalkStateNode {
  id: string;
  areaId: string;
  unit: string;
  name: string;
  description: string;
  position: Vec3;
  terminal: boolean;
  optional: boolean;
  settledRefs: string[];
  openPoints: string[];
  transitions: WalkTransition[];
}

export interface WalkMechanism {
  id: string;
  name: string;
  trigger: string;
  changes: string;
  parts: string[];
  settledRefs: string[];
  openPoints: string[];
}

export interface WalkSetBack {
  id: string;
  obstacle: string;
  cause: string;
  unit: string;
  fromStateId: string;
  returnStateId: string;
  setBackTo: string;
  setBackPosition: Vec3;
  cue: string;
  returnCue: string;
  flashSeconds: number;
  resets: string;
  persists: string;
  settledRefs: string[];
}

export interface WalkMessageRule {
  id: string;
  thing: string;
  kind: 'take' | 'leftBehind' | 'dropped' | 'wayForwardDropped';
  text: string;
  shownWhen: string;
  clearedWhen: string;
}

export interface WalkCreatureBeat {
  name: string;
  unit: string;
  trigger: string;
  behavior: string;
  openPoints?: string[];
}

export interface WalkArea {
  areaId: string;
  unit: string;
  name: string;
  optional: boolean;
  pictures: string[];
  floorLevelM: number;
  states: WalkStateNode[];
  mechanisms: WalkMechanism[];
  setBacks: WalkSetBack[];
  messages: WalkMessageRule[];
  creatures: WalkCreatureBeat[];
}

export interface GlobalMessageItem {
  thing: ToolId;
  mustCarry: boolean;
  take?: string;
  where?: string;
  dropped: string;
  leftBehind?: string;
  returnsTo: string;
  returnKind: 'hand' | 'rides_at';
  defaultHand: 'main' | 'other' | 'both' | 'either';
}

export interface WalkStateTable {
  project: string;
  phase: string;
  sources: string[];
  startStateId: string;
  endStateId: string;
  timing: {
    dropSeconds: number;
    dropFarM: number;
    returnSeconds: number;
    readDistanceM: number;
    flashSeconds: number;
    eyeHeightM: number;
    walkSpeedMps: number;
    runSpeedMps: number;
    returnCue: string;
  };
  areas: WalkArea[];
  globalMessages: {
    look: string;
    lookFallback: string;
    fixedToScreen: boolean;
    sound: string;
    language: string;
    wayForward: string;
    unreachablePlaces: string;
    items: GlobalMessageItem[];
    neededLater: GlobalMessageItem[];
    noMessage: string[];
  };
  outlineActSequence: string[];
}

export const WALK_STATE_TABLE: WalkStateTable = rawTable as unknown as WalkStateTable;

/** Returns every state node in route order across all areas. */
export function allStates(table: WalkStateTable = WALK_STATE_TABLE): WalkStateNode[] {
  const out: WalkStateNode[] = [];
  for (const area of table.areas) out.push(...area.states);
  return out;
}

/** Maps each state id to its 0-based index in route order. */
export function stateIndexMap(table: WalkStateTable = WALK_STATE_TABLE): Map<string, number> {
  const map = new Map<string, number>();
  allStates(table).forEach((s, idx) => map.set(s.id, idx));
  return map;
}

/** Maps each state id to its WalkStateNode. */
export function stateNodeMap(table: WalkStateTable = WALK_STATE_TABLE): Map<string, WalkStateNode> {
  const map = new Map<string, WalkStateNode>();
  for (const s of allStates(table)) map.set(s.id, s);
  return map;
}

/** Returns all set-back definitions in route order. */
export function allSetBacks(table: WalkStateTable = WALK_STATE_TABLE): WalkSetBack[] {
  const out: WalkSetBack[] = [];
  for (const area of table.areas) out.push(...area.setBacks);
  return out;
}

/** Returns all mechanism definitions in route order. */
export function allMechanisms(table: WalkStateTable = WALK_STATE_TABLE): WalkMechanism[] {
  const out: WalkMechanism[] = [];
  for (const area of table.areas) out.push(...area.mechanisms);
  return out;
}

/** Returns all creature beats in route order. */
export function allCreatureBeats(table: WalkStateTable = WALK_STATE_TABLE): WalkCreatureBeat[] {
  const out: WalkCreatureBeat[] = [];
  for (const area of table.areas) out.push(...area.creatures);
  return out;
}

/** Executes a sequence of outline acts from startId and returns the visited states. */
export function runActSequence(
  acts: readonly string[],
  table: WalkStateTable = WALK_STATE_TABLE,
  startId: string = table.startStateId,
): { startStateId: string; endStateId: string; visitedStateIds: string[] } {
  const nodes = stateNodeMap(table);
  let current = nodes.get(startId);
  if (!current) throw new Error(`Unknown start state: ${startId}`);
  const visitedStateIds: string[] = [current.id];

  for (const act of acts) {
    const edge = current.transitions.find((t) => t.act === act);
    if (!edge) {
      throw new Error(`Act "${act}" is not valid from state "${current.id}"`);
    }
    const next = nodes.get(edge.to);
    if (!next) {
      throw new Error(`Transition "${act}" from "${current.id}" targets unknown state "${edge.to}"`);
    }
    current = next;
    visitedStateIds.push(current.id);
  }

  return { startStateId: startId, endStateId: current.id, visitedStateIds };
}

/** BFS shortest path from fromStateId to table.endStateId; returns null if unreachable. */
export function findPathToEnd(
  fromStateId: string,
  table: WalkStateTable = WALK_STATE_TABLE,
): string[] | null {
  const nodes = stateNodeMap(table);
  if (!nodes.has(fromStateId)) return null;
  if (fromStateId === table.endStateId) return [fromStateId];

  const queue: string[][] = [[fromStateId]];
  const seen = new Set<string>([fromStateId]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const last = nodes.get(path[path.length - 1])!;
    for (const edge of last.transitions) {
      if (seen.has(edge.to)) continue;
      const nextPath = [...path, edge.to];
      if (edge.to === table.endStateId) return nextPath;
      seen.add(edge.to);
      queue.push(nextPath);
    }
  }
  return null;
}

export interface ToolState {
  id: ToolId;
  location: ToolLocation;
  everPickedUp: boolean;
  droppedElapsedS: number;
  unreachableElapsedS: number;
  distanceM: number;
  farReminderShown: boolean;
  lit: boolean;
  lastHand: HandSlot;
}

export type ToolInventory = Record<ToolId, ToolState>;

export interface ActiveMessage {
  thing: ToolId;
  kind: 'take' | 'leftBehind' | 'dropped_above' | 'dropped_far_once';
  text: string;
  atReadingDistance: boolean;
}

export interface DoorSealCheck {
  allowed: boolean;
  missingTools: ToolId[];
  messages: ActiveMessage[];
}

export function createInitialInventory(): ToolInventory {
  return {
    torch: {
      id: 'torch',
      location: 'camp_crate',
      everPickedUp: false,
      droppedElapsedS: 0,
      unreachableElapsedS: 0,
      distanceM: 0,
      farReminderShown: false,
      lit: false,
      lastHand: 'other',
    },
    prybar: {
      id: 'prybar',
      location: 'camp_crate',
      everPickedUp: false,
      droppedElapsedS: 0,
      unreachableElapsedS: 0,
      distanceM: 0,
      farReminderShown: false,
      lit: false,
      lastHand: 'main',
    },
    disc: {
      id: 'disc',
      location: 'camp_crate',
      everPickedUp: false,
      droppedElapsedS: 0,
      unreachableElapsedS: 0,
      distanceM: 0,
      farReminderShown: false,
      lit: false,
      lastHand: 'main',
    },
    brush: {
      id: 'brush',
      location: 'rides_at',
      everPickedUp: true,
      droppedElapsedS: 0,
      unreachableElapsedS: 0,
      distanceM: 0,
      farReminderShown: false,
      lit: false,
      lastHand: 'main',
    },
    key: {
      id: 'key',
      location: 'pedestal',
      everPickedUp: false,
      droppedElapsedS: 0,
      unreachableElapsedS: 0,
      distanceM: 0,
      farReminderShown: false,
      lit: false,
      lastHand: 'main',
    },
    mask: {
      id: 'mask',
      location: 'sarcophagus',
      everPickedUp: false,
      droppedElapsedS: 0,
      unreachableElapsedS: 0,
      distanceM: 0,
      farReminderShown: false,
      lit: false,
      lastHand: 'main',
    },
  };
}

/** True when a tool is with the walker: in a hand, where it rides, or (for torch at the door seal) in the door seal iron holder. */
export function isToolWithWalker(tool: ToolState, atDoorSeal: boolean): boolean {
  if (tool.location === 'main_hand' || tool.location === 'other_hand' || tool.location === 'rides_at') {
    return true;
  }
  if (atDoorSeal && tool.id === 'torch' && tool.location === 'door_seal_holder') {
    return true;
  }
  return false;
}

function messageMetaFor(thing: ToolId, table: WalkStateTable): GlobalMessageItem {
  const found =
    table.globalMessages.items.find((i) => i.thing === thing) ??
    table.globalMessages.neededLater.find((i) => i.thing === thing);
  if (!found) throw new Error(`No message metadata for tool: ${thing}`);
  return found;
}

/**
 * Evaluates the way-forward gate at the tomb front door seal (messages.wayForward).
 * The sun disc will not turn until every tool in messages.items (torch, prybar, disc)
 * is with the walker (in a hand, where it rides, or the torch in the iron holder at the door seal),
 * and the door seal has been brushed clear (requiring the brush).
 */
export function canTurnSunDiscAtDoorSeal(
  inv: ToolInventory,
  sealBrushed: boolean,
  table: WalkStateTable = WALK_STATE_TABLE,
): DoorSealCheck {
  const missingTools: ToolId[] = [];
  const messages: ActiveMessage[] = [];

  for (const item of table.globalMessages.items) {
    const state = inv[item.thing];
    if (!isToolWithWalker(state, true)) {
      missingTools.push(item.thing);
      if (!state.everPickedUp && item.leftBehind) {
        messages.push({
          thing: item.thing,
          kind: 'leftBehind',
          text: item.leftBehind,
          atReadingDistance: true,
        });
      } else {
        messages.push({
          thing: item.thing,
          kind: 'dropped_far_once',
          text: item.dropped,
          atReadingDistance: true,
        });
      }
    }
  }

  if (!sealBrushed && !isToolWithWalker(inv.brush, true)) {
    const brushMeta = messageMetaFor('brush', table);
    missingTools.push('brush');
    messages.push({
      thing: 'brush',
      kind: 'dropped_far_once',
      text: brushMeta.dropped,
      atReadingDistance: true,
    });
  }

  return {
    allowed: sealBrushed && missingTools.length === 0,
    missingTools,
    messages,
  };
}

function findOccupantOfHand(inv: ToolInventory, hand: HandSlot): ToolState | undefined {
  const loc: ToolLocation = hand === 'main' ? 'main_hand' : 'other_hand';
  return Object.values(inv).find((t) => t.location === loc);
}

function isProtectedHandItem(id: ToolId): boolean {
  return id === 'torch' || id === 'mask';
}

function returnToHand(tool: ToolState, inv: ToolInventory, table: WalkStateTable): void {
  const preferred: HandSlot = tool.lastHand;
  const alternate: HandSlot = preferred === 'main' ? 'other' : 'main';

  const preferredOcc = findOccupantOfHand(inv, preferred);
  if (!preferredOcc) {
    tool.location = preferred === 'main' ? 'main_hand' : 'other_hand';
    return;
  }
  const alternateOcc = findOccupantOfHand(inv, alternate);
  if (!alternateOcc) {
    tool.location = alternate === 'main' ? 'main_hand' : 'other_hand';
    return;
  }

  // Both hands full: preferred hand gives way unless it holds torch or mask,
  // in which case the other hand gives way. Neither torch nor mask is ever let fall.
  let yieldHand: HandSlot = preferred;
  let yieldItem = preferredOcc;
  if (isProtectedHandItem(preferredOcc.id) && !isProtectedHandItem(alternateOcc.id)) {
    yieldHand = alternate;
    yieldItem = alternateOcc;
  }

  const yieldMeta = messageMetaFor(yieldItem.id, table);
  if (yieldMeta.returnKind === 'rides_at') {
    yieldItem.location = 'rides_at';
  } else {
    yieldItem.location = 'ground';
    yieldItem.droppedElapsedS = 0;
  }
  tool.location = yieldHand === 'main' ? 'main_hand' : 'other_hand';
}

/**
 * Steps tool timers by dtSeconds, auto-returning unreachable tools after returnSeconds
 * with no message, and computes currently active floating world messages.
 */
export function stepToolsAndMessages(
  inv: ToolInventory,
  dtSeconds: number,
  table: WalkStateTable = WALK_STATE_TABLE,
): ActiveMessage[] {
  const { dropSeconds, dropFarM, returnSeconds } = table.timing;
  const active: ActiveMessage[] = [];
  const allTracked: GlobalMessageItem[] = [
    ...table.globalMessages.items,
    ...table.globalMessages.neededLater,
  ];

  for (const meta of allTracked) {
    const tool = inv[meta.thing];

    // Start messages at the dig camp crate (only for messages.items while never picked up)
    if (tool.location === 'camp_crate' && !tool.everPickedUp && meta.take) {
      active.push({
        thing: tool.id,
        kind: 'take',
        text: meta.take,
        atReadingDistance: false,
      });
      continue;
    }

    // Unreachable tool: never shows dropped words; auto-returns after returnSeconds with no message
    if (tool.location === 'unreachable') {
      tool.droppedElapsedS = 0;
      tool.farReminderShown = false;
      tool.unreachableElapsedS += dtSeconds;
      if (tool.unreachableElapsedS >= returnSeconds) {
        tool.unreachableElapsedS = 0;
        if (meta.returnKind === 'hand') {
          returnToHand(tool, inv, table);
        } else {
          tool.location = 'rides_at';
        }
      }
      continue;
    }

    // Reachable dropped tool on the ground
    if (tool.location === 'ground') {
      tool.unreachableElapsedS = 0;
      tool.droppedElapsedS += dtSeconds;
      if (tool.droppedElapsedS >= dropSeconds) {
        if (tool.distanceM > dropFarM) {
          if (!tool.farReminderShown) {
            tool.farReminderShown = true;
            active.push({
              thing: tool.id,
              kind: 'dropped_far_once',
              text: meta.dropped,
              atReadingDistance: true,
            });
          }
        } else {
          active.push({
            thing: tool.id,
            kind: 'dropped_above',
            text: meta.dropped,
            atReadingDistance: false,
          });
        }
      }
      continue;
    }

    // Held or riding or embedded: reset drop/unreachable timers
    tool.droppedElapsedS = 0;
    tool.unreachableElapsedS = 0;
    tool.farReminderShown = false;
  }

  return active;
}

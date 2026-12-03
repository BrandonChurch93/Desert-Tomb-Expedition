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
  /** Cue played when the thing is picked up from the floor (addendum 006, rule 12). Read by `proveCueRows`. */
  pickedUpFromFloorCue?: string;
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

function isRidesAtText(returnsToLower: string): boolean {
  return (
    (returnsToLower.includes('belt') ||
      returnsToLower.includes('satchel') ||
      returnsToLower.includes('hip') ||
      returnsToLower.includes('where it rides')) &&
    !returnsToLower.includes('ground')
  );
}

/**
 * Resolves and validates a tool's return destination from BOTH `returnKind` and `returnsTo`.
 * Rejects missing fields, `'ground'`, or mismatched `returnsTo` text (e.g. `"the ground"`).
 */
export function resolveReturnDestination(meta: GlobalMessageItem): 'hand' | 'rides_at' {
  const returnsTo = typeof meta.returnsTo === 'string' ? meta.returnsTo.trim().toLowerCase() : '';
  if (!returnsTo) {
    throw new Error(`Tool "${meta.thing}" is missing returnsTo`);
  }
  if (meta.returnKind === 'hand' && returnsTo.includes('hand') && !returnsTo.includes('ground')) {
    return 'hand';
  }
  if (meta.returnKind === 'rides_at' && isRidesAtText(returnsTo)) {
    return 'rides_at';
  }
  throw new Error(
    `Invalid return rule for tool "${meta.thing}": returnKind="${String(meta.returnKind)}", returnsTo="${String(meta.returnsTo)}"`,
  );
}

/** Finds a transition by state ID and act name in the state table. */
export function findTransition(
  fromStateId: string,
  act: string,
  table: WalkStateTable = WALK_STATE_TABLE,
): WalkTransition | undefined {
  const node = stateNodeMap(table).get(fromStateId);
  return node?.transitions.find((t) => t.act === act);
}

/**
 * Checks whether the walker currently holds all tools listed in `edge.requiresTools`
 * (and, if `edge.doorSealGate` is true, filters by `mustCarry` from `table.globalMessages`).
 */
export function checkTransitionTools(
  fromStateId: string,
  act: string,
  inv: ToolInventory,
  atDoorSeal: boolean,
  table: WalkStateTable = WALK_STATE_TABLE,
): { allowed: boolean; missingTools: ToolId[] } {
  const edge = findTransition(fromStateId, act, table);
  if (!edge) return { allowed: true, missingTools: [] };
  const required = edge.requiresTools ?? [];
  const enforced = edge.doorSealGate
    ? required.filter((t) => messageMetaFor(t, table).mustCarry)
    : required;
  const missingTools = enforced.filter((t) => !isToolWithWalker(inv[t], atDoorSeal));
  return { allowed: missingTools.length === 0, missingTools };
}

/**
 * Evaluates the way-forward gate at the tomb front door seal (messages.wayForward).
 * Reads `doorSealGate`, `requiresTools`, and `mustCarry` directly from the state table:
 * the sun disc will not turn until every gated must-carry tool is with the walker
 * (in a hand, where it rides, or the torch in the iron holder at the door seal),
 * and the door seal has been brushed clear (using `brush_door_seal.requiresTools`).
 */
export function canTurnSunDiscAtDoorSeal(
  inv: ToolInventory,
  sealBrushed: boolean,
  table: WalkStateTable = WALK_STATE_TABLE,
): DoorSealCheck {
  const missingTools: ToolId[] = [];
  const messages: ActiveMessage[] = [];

  const gateEdge = findTransition('front_seal_cleared', 'fit_and_turn_sun_disc', table);
  const brushEdge = findTransition('front_door_seal', 'brush_door_seal', table);

  if (gateEdge?.doorSealGate) {
    const requiredByEdge = gateEdge.requiresTools ?? [];
    for (const toolId of requiredByEdge) {
      const item = messageMetaFor(toolId, table);
      if (!item.mustCarry) continue;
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
  }

  if (!sealBrushed) {
    const brushReqs = brushEdge?.requiresTools ?? [];
    for (const toolId of brushReqs) {
      if (!isToolWithWalker(inv[toolId], true)) {
        const meta = messageMetaFor(toolId, table);
        if (!missingTools.includes(toolId)) missingTools.push(toolId);
        messages.push({
          thing: toolId,
          kind: 'dropped_far_once',
          text: meta.dropped,
          atReadingDistance: true,
        });
      }
    }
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
  if (resolveReturnDestination(yieldMeta) === 'rides_at') {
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
        if (resolveReturnDestination(meta) === 'hand') {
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

// ---------------------------------------------------------------------------
// Walk Proofs (Phase 1, kit/08-BUILD-ORDER.md line 75)
// ---------------------------------------------------------------------------

export interface ProofResult {
  ok: boolean;
  errors: string[];
}

export interface WorldLayoutDoorLike {
  name: string;
  centre: number[];
  leads_to: string;
}

export interface WorldLayoutPathPointLike {
  p: number[];
  note?: string;
}

export interface WorldLayoutAreaLike {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level?: number;
  obstacle_start?: { p: number[] };
  doors?: WorldLayoutDoorLike[];
  path?: WorldLayoutPathPointLike[];
}

export interface WorldLayoutLike {
  areas: WorldLayoutAreaLike[];
}

export interface ShowcaseConfigItemLike {
  thing: string;
  returnsTo: string;
}

export interface ShowcaseConfigLike {
  messages: {
    unreachable: string;
    items: ShowcaseConfigItemLike[];
    neededLater: ShowcaseConfigItemLike[];
  };
}

/**
 * Proof 1: The outline's acts (from kit/02-SUBJECT.md, passed in externally rather than
 * read from the table) match the table's outline sequence, execute cleanly from start to end,
 * and visit every required area 1..9.
 */
export function proveOutlineActs(
  table: WalkStateTable,
  requiredOutlineActs: readonly string[],
): ProofResult {
  const errors: string[] = [];

  if (table.outlineActSequence.length !== requiredOutlineActs.length) {
    errors.push(
      `table.outlineActSequence length (${table.outlineActSequence.length}) does not match required outline acts (${requiredOutlineActs.length})`,
    );
  } else {
    for (let i = 0; i < requiredOutlineActs.length; i++) {
      if (table.outlineActSequence[i] !== requiredOutlineActs[i]) {
        errors.push(
          `table.outlineActSequence[${i}] is "${table.outlineActSequence[i]}", expected "${requiredOutlineActs[i]}"`,
        );
      }
    }
  }

  const nodes = stateNodeMap(table);
  try {
    const run = runActSequence(requiredOutlineActs, table);
    if (run.startStateId !== table.startStateId) {
      errors.push(`Outline run started at "${run.startStateId}", expected "${table.startStateId}"`);
    }
    if (run.endStateId !== table.endStateId) {
      errors.push(`Outline run ended at "${run.endStateId}", expected "${table.endStateId}"`);
    }
    const visitedAreas = Array.from(new Set(run.visitedStateIds.map((id) => nodes.get(id)!.areaId)));
    const expectedAreas = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (const areaId of expectedAreas) {
      if (!visitedAreas.includes(areaId)) {
        errors.push(`Outline run did not visit required area "${areaId}"`);
      }
    }
  } catch (err) {
    errors.push(`Executing required outline acts failed: ${(err as Error).message}`);
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Proof 2: No dead end — every state is reachable from startStateId and has a path to endStateId.
 */
export function proveNoDeadEnds(table: WalkStateTable): ProofResult {
  const errors: string[] = [];
  const states = allStates(table);
  const nodes = stateNodeMap(table);

  const reachable = new Set<string>([table.startStateId]);
  const queue: string[] = [table.startStateId];
  while (queue.length > 0) {
    const cur = nodes.get(queue.shift()!);
    if (!cur) continue;
    for (const edge of cur.transitions) {
      if (!reachable.has(edge.to)) {
        reachable.add(edge.to);
        queue.push(edge.to);
      }
    }
  }

  for (const state of states) {
    if (!reachable.has(state.id)) {
      errors.push(`State "${state.id}" is unreachable from "${table.startStateId}"`);
    }
    if (!findPathToEnd(state.id, table)) {
      errors.push(`State "${state.id}" is a dead end (no path to "${table.endStateId}")`);
    }
  }

  return { ok: errors.length === 0, errors };
}

function physicalRoomAreaIdForState(node: WalkStateNode): string {
  if (node.areaId !== '9') return node.areaId;
  if (node.id.startsWith('escape_burial_')) return '8';
  if (node.id.startsWith('escape_gallery_')) return '7';
  if (node.id.startsWith('escape_keyroom_')) return '6';
  if (node.id.startsWith('escape_bridge_')) return '5';
  if (node.id.startsWith('escape_pillars_')) return '4';
  if (node.id.startsWith('escape_ramp_')) return '3';
  if (node.id === 'escape_tomb_front' || node.id === 'escape_canyon_mouth') return '2';
  return node.areaId;
}

function pointInBounds(p: readonly number[], bounds: { min: number[]; max: number[] }, eps = 1e-4): boolean {
  return (
    p[0] >= bounds.min[0] - eps &&
    p[0] <= bounds.max[0] + eps &&
    p[1] >= bounds.min[1] - eps &&
    p[1] <= bounds.max[1] + eps &&
    p[2] >= bounds.min[2] - eps &&
    p[2] <= bounds.max[2] + eps
  );
}

function pointEquals(a: readonly number[], b: readonly number[], eps = 1e-4): boolean {
  return (
    Math.abs(a[0] - b[0]) <= eps &&
    Math.abs(a[1] - b[1]) <= eps &&
    Math.abs(a[2] - b[2]) <= eps
  );
}

function reachableOnForwardGraph(
  table: WalkStateTable,
  fromId: string,
  blockedId?: string,
): Set<string> {
  const nodes = stateNodeMap(table);
  const visited = new Set<string>();
  if (fromId === blockedId || !nodes.has(fromId)) return visited;
  visited.add(fromId);
  const queue: string[] = [fromId];
  while (queue.length > 0) {
    const cur = nodes.get(queue.shift()!);
    if (!cur) continue;
    for (const edge of cur.transitions) {
      if (edge.setBackId) continue; // exclude set-back edges to compute forward progress
      if (edge.to === blockedId || visited.has(edge.to)) continue;
      visited.add(edge.to);
      queue.push(edge.to);
    }
  }
  return visited;
}

/**
 * Derives the exact expected set-back coordinate for a set-back from `world/layout.json`.
 * - First-pass obstacles (`unit !== 'escape'`): `layoutArea.obstacle_start.p`.
 * - Escape obstacles (`unit === 'escape'`):
 *   - Area 8 (burial chamber): the start of Area 9's escape path (`area9.path[0].p`, matching
 *     the sarcophagus mask-lift point at the end of Area 8's path).
 *   - Areas 3..7 (ramp, pillars, bridge, keyroom, gallery): the doorway from the deeper room
 *     (`leads_to === String(Number(roomAreaId) + 1)`) at the deeper room's `floor_level`.
 */
export function expectedSetBackPositionFromLayout(
  sb: WalkSetBack,
  returnNode: WalkStateNode,
  worldLayout: WorldLayoutLike,
): Vec3 | null {
  const layoutByAreaId = new Map<string, WorldLayoutAreaLike>(
    worldLayout.areas.map((a) => [a.id, a]),
  );
  const roomAreaId = physicalRoomAreaIdForState(returnNode);
  const layoutArea = layoutByAreaId.get(roomAreaId);
  if (!layoutArea) return null;

  if (sb.unit !== 'escape') {
    const p = layoutArea.obstacle_start?.p;
    return p && p.length === 3 ? [p[0], p[1], p[2]] : null;
  }

  if (roomAreaId === '8') {
    const escapeArea = layoutByAreaId.get('9');
    const p = escapeArea?.path?.[0]?.p;
    return p && p.length === 3 ? [p[0], p[1], p[2]] : null;
  }

  const roomNum = Number(roomAreaId);
  if (!Number.isInteger(roomNum)) return null;
  const deeperAreaId = String(roomNum + 1);
  const deeperArea = layoutByAreaId.get(deeperAreaId);
  const entryDoor = layoutArea.doors?.find((d) => d.leads_to === deeperAreaId);
  if (!entryDoor || entryDoor.centre.length !== 3 || deeperArea?.floor_level === undefined) {
    return null;
  }
  return [entryDoor.centre[0], deeperArea.floor_level, entryDoor.centre[2]];
}

/**
 * Proof 3: Every set-back returns to a state strictly BEFORE its obstacle on the actual
 * directed forward path from startStateId to the obstacle (strict dominator check, NOT array order),
 * its `setBackPosition` lies inside the return state's physical room bounding box from
 * `world/layout.json`, matches the exact named layout coordinate for that obstacle (both
 * first-pass `obstacle_start.p` and every `sb_escape_*` doorway/start point), and lies strictly
 * before the obstacle state's position along the direction of travel (`-z` inward, `+z` escape).
 */
export function proveSetBacksBeforeObstacles(
  table: WalkStateTable,
  worldLayout: WorldLayoutLike,
): ProofResult {
  const errors: string[] = [];
  const nodes = stateNodeMap(table);
  const layoutByAreaId = new Map<string, WorldLayoutAreaLike>(
    worldLayout.areas.map((a) => [a.id, a]),
  );
  const forwardReachableFromStart = reachableOnForwardGraph(table, table.startStateId);

  for (const sb of allSetBacks(table)) {
    const fromNode = nodes.get(sb.fromStateId);
    const returnNode = nodes.get(sb.returnStateId);
    if (!fromNode) {
      errors.push(`Set-back "${sb.id}" has unknown fromStateId "${sb.fromStateId}"`);
      continue;
    }
    if (!returnNode) {
      errors.push(`Set-back "${sb.id}" has unknown returnStateId "${sb.returnStateId}"`);
      continue;
    }
    if (sb.returnStateId === sb.fromStateId) {
      errors.push(`Set-back "${sb.id}" returns to the obstacle state itself ("${sb.fromStateId}")`);
      continue;
    }

    // Directed-path check: obstacle must be forward-reachable from start,
    // returnStateId must strictly dominate fromStateId (removing returnStateId disconnects
    // fromStateId from start), and fromStateId must be forward-reachable from returnStateId.
    if (!forwardReachableFromStart.has(sb.fromStateId)) {
      errors.push(`Set-back "${sb.id}" obstacle "${sb.fromStateId}" is not forward-reachable from start`);
    } else {
      const withoutReturn = reachableOnForwardGraph(table, table.startStateId, sb.returnStateId);
      if (withoutReturn.has(sb.fromStateId)) {
        errors.push(
          `Set-back "${sb.id}" returnStateId "${sb.returnStateId}" is NOT strictly before "${sb.fromStateId}" on every forward path from "${table.startStateId}"`,
        );
      }
      const fromReturn = reachableOnForwardGraph(table, sb.returnStateId);
      if (!fromReturn.has(sb.fromStateId)) {
        errors.push(
          `Set-back "${sb.id}" obstacle "${sb.fromStateId}" is not forward-reachable from returnStateId "${sb.returnStateId}"`,
        );
      }
    }

    // Bounding-box check against world/layout.json for the return state's physical room
    const roomAreaId = physicalRoomAreaIdForState(returnNode);
    const layoutArea = layoutByAreaId.get(roomAreaId);
    if (!layoutArea) {
      errors.push(
        `Set-back "${sb.id}" return state "${sb.returnStateId}" maps to unknown world/layout.json area "${roomAreaId}"`,
      );
      continue;
    }

    const inBounds = pointInBounds(sb.setBackPosition, layoutArea.bounds);
    const atObstacleStart =
      layoutArea.obstacle_start?.p !== undefined &&
      pointEquals(sb.setBackPosition, layoutArea.obstacle_start.p);

    if (!inBounds && !atObstacleStart) {
      errors.push(
        `Set-back "${sb.id}" setBackPosition [${sb.setBackPosition.join(', ')}] lies outside area "${roomAreaId}" bounds (min [${layoutArea.bounds.min.join(', ')}], max [${layoutArea.bounds.max.join(', ')}])`,
      );
    }

    // Exact named layout point check for BOTH first-pass and escape set-backs
    const expectedPos = expectedSetBackPositionFromLayout(sb, returnNode, worldLayout);
    if (!expectedPos) {
      errors.push(
        `Set-back "${sb.id}" could not derive an expected coordinate from world/layout.json for area "${roomAreaId}"`,
      );
    } else if (!pointEquals(sb.setBackPosition, expectedPos)) {
      errors.push(
        `Set-back "${sb.id}" setBackPosition [${sb.setBackPosition.join(', ')}] does not match world/layout.json point [${expectedPos.join(', ')}] for area "${roomAreaId}"`,
      );
    }

    // Spatial direction-of-travel check: setBackPosition must lie strictly before the obstacle
    // position along the travel axis (-z inward, +z during the escape).
    if (sb.unit === 'escape') {
      if (sb.setBackPosition[2] >= fromNode.position[2]) {
        errors.push(
          `Set-back "${sb.id}" setBackPosition z=${sb.setBackPosition[2]} is not strictly before obstacle "${sb.fromStateId}" (z=${fromNode.position[2]}) along the escape (+z) direction`,
        );
      }
    } else if (sb.setBackPosition[2] <= fromNode.position[2]) {
      errors.push(
        `Set-back "${sb.id}" setBackPosition z=${sb.setBackPosition[2]} is not strictly before obstacle "${sb.fromStateId}" (z=${fromNode.position[2]}) along the inward (-z) direction`,
      );
    }
  }

  return { ok: errors.length === 0, errors };
}

const TRACKED_OUTSIDE_TOOLS: readonly ToolId[] = ['torch', 'prybar', 'disc', 'brush'];

function toolBit(tool: ToolId): number {
  const idx = TRACKED_OUTSIDE_TOOLS.indexOf(tool);
  return idx >= 0 ? 1 << idx : 0;
}

/**
 * Proof 4: Exhaustive BFS over every path in the state graph from `table.startStateId`,
 * tracking held tools (with arbitrary drops allowed at any outside state) and whether
 * the door seal was actually brushed with the brush. Fails if ANY path reaches
 * `front_door_open` or any state beyond the door (`ramp_*`, etc.) with a required tool missing.
 */
export function proveDoorSealGate(
  table: WalkStateTable,
  showcaseConfig: ShowcaseConfigLike,
): ProofResult {
  const errors: string[] = [];
  const nodes = stateNodeMap(table);
  const requiredCampTools = showcaseConfig.messages.items.map((i) => i.thing as ToolId);

  const isBeyondDoor = (node: WalkStateNode): boolean =>
    node.id === 'front_door_open' || (node.areaId !== '1' && node.areaId !== '2');

  const metaByTool = new Map<ToolId, GlobalMessageItem>();
  for (const item of [...table.globalMessages.items, ...table.globalMessages.neededLater]) {
    metaByTool.set(item.thing, item);
  }

  interface BfsState {
    stateId: string;
    heldMask: number;
    brushedWithBrush: boolean;
    path: string[];
  }

  // Walker starts at dig camp with only the brush on their hip; torch, prybar, disc are at camp crate.
  const startState: BfsState = {
    stateId: table.startStateId,
    heldMask: toolBit('brush'),
    brushedWithBrush: false,
    path: [table.startStateId],
  };

  const stateKey = (s: BfsState): string => `${s.stateId}|${s.heldMask}|${s.brushedWithBrush ? 1 : 0}`;
  const visited = new Set<string>([stateKey(startState)]);
  const queue: BfsState[] = [startState];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const node = nodes.get(cur.stateId);
    if (!node) continue;

    // Outside the door, the walker may drop any currently held tool at any state
    for (const tool of TRACKED_OUTSIDE_TOOLS) {
      const bit = toolBit(tool);
      if ((cur.heldMask & bit) !== 0) {
        const dropped: BfsState = {
          stateId: cur.stateId,
          heldMask: cur.heldMask & ~bit,
          brushedWithBrush: cur.brushedWithBrush,
          path: [...cur.path, `drop(${tool})`],
        };
        const key = stateKey(dropped);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push(dropped);
        }
      }
    }

    for (const edge of node.transitions) {
      const nextNode = nodes.get(edge.to);
      if (!nextNode) continue;

      // Determine tools enforced by the table on this edge
      const rawRequired = edge.requiresTools ?? [];
      const enforcedTools = edge.doorSealGate
        ? rawRequired.filter((t) => metaByTool.get(t)?.mustCarry === true)
        : rawRequired;

      const canTake = enforcedTools.every((t) => (cur.heldMask & toolBit(t)) !== 0);
      if (!canTake) continue;

      let nextMask = cur.heldMask;
      if (edge.act === 'take_camp_tools') {
        for (const t of requiredCampTools) {
          nextMask |= toolBit(t);
        }
      }

      const nextBrushed =
        edge.act === 'brush_door_seal'
          ? cur.brushedWithBrush || (cur.heldMask & toolBit('brush')) !== 0
          : cur.brushedWithBrush;

      const nextPath = [...cur.path, `${edge.act}->${edge.to}`];

      if (isBeyondDoor(nextNode)) {
        const missingCamp = requiredCampTools.filter((t) => (nextMask & toolBit(t)) === 0);
        if (missingCamp.length > 0) {
          errors.push(
            `Path [${nextPath.join(' => ')}] reaches "${edge.to}" beyond the door missing required tool(s): [${missingCamp.join(', ')}]`,
          );
          return { ok: false, errors };
        }
        if (!nextBrushed) {
          errors.push(
            `Path [${nextPath.join(' => ')}] reaches "${edge.to}" beyond the door without brushing the door seal with the brush`,
          );
          return { ok: false, errors };
        }
        if (!edge.doorSealGate) {
          errors.push(
            `Path [${nextPath.join(' => ')}] crosses into "${edge.to}" via edge "${edge.act}" with doorSealGate != true`,
          );
          return { ok: false, errors };
        }
        // Do not need to expand states already beyond the door
        continue;
      }

      const nextState: BfsState = {
        stateId: edge.to,
        heldMask: nextMask,
        brushedWithBrush: nextBrushed,
        path: nextPath,
      };
      const key = stateKey(nextState);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push(nextState);
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Proof 5: Every tool that cannot be reached comes back according to `config/showcase.json`
 * (`messages.items` and `messages.neededLater`), NOT the table's own copy, and live
 * `stepToolsAndMessages` actually returns each tool with no message.
 */
export function proveUnreachableToolReturns(
  table: WalkStateTable,
  showcaseConfig: ShowcaseConfigLike,
): ProofResult {
  const errors: string[] = [];

  if (table.globalMessages.unreachablePlaces !== showcaseConfig.messages.unreachable) {
    errors.push(
      `table.globalMessages.unreachablePlaces is "${String(table.globalMessages.unreachablePlaces)}", expected "${showcaseConfig.messages.unreachable}" from config/showcase.json`,
    );
  }

  const configItems: ShowcaseConfigItemLike[] = [
    ...showcaseConfig.messages.items,
    ...showcaseConfig.messages.neededLater,
  ];
  const tableItems = new Map<string, GlobalMessageItem>();
  for (const item of [...table.globalMessages.items, ...table.globalMessages.neededLater]) {
    tableItems.set(item.thing, item);
  }

  for (const cfgItem of configItems) {
    const thing = cfgItem.thing as ToolId;
    const cfgReturnsTo = cfgItem.returnsTo;
    const cfgLower = cfgReturnsTo.toLowerCase();
    const expectedKind: 'hand' | 'rides_at' | null = cfgLower.includes('hand')
      ? 'hand'
      : isRidesAtText(cfgLower)
        ? 'rides_at'
        : null;

    if (!expectedKind) {
      errors.push(`config/showcase.json has unrecognized returnsTo "${cfgReturnsTo}" for "${thing}"`);
      continue;
    }

    const tableMeta = tableItems.get(thing);
    if (!tableMeta) {
      errors.push(`Tool "${thing}" from config/showcase.json is missing from table.globalMessages`);
      continue;
    }

    if (tableMeta.returnsTo !== cfgReturnsTo) {
      errors.push(
        `Tool "${thing}" returnsTo is "${String(tableMeta.returnsTo)}", expected "${cfgReturnsTo}" from config/showcase.json`,
      );
    }

    if (tableMeta.returnKind !== expectedKind) {
      errors.push(
        `Tool "${thing}" returnKind is "${String(tableMeta.returnKind)}", expected "${expectedKind}" from config/showcase.json`,
      );
    }

    try {
      const resolved = resolveReturnDestination(tableMeta);
      if (resolved !== expectedKind) {
        errors.push(
          `Tool "${thing}" resolved destination "${resolved}" does not match expected "${expectedKind}"`,
        );
      }
    } catch (err) {
      errors.push((err as Error).message);
      continue;
    }

    // Verify live stepToolsAndMessages returns the tool from 'unreachable' with no message
    const inv = createInitialInventory();
    inv[thing].everPickedUp = true;
    inv[thing].location = 'unreachable';
    const beforeReturn = stepToolsAndMessages(inv, table.timing.returnSeconds - 0.1, table);
    if (beforeReturn.some((m) => m.thing === thing)) {
      errors.push(`Tool "${thing}" showed a message while unreachable`);
    }
    const atReturn = stepToolsAndMessages(inv, 0.2, table);
    if (atReturn.some((m) => m.thing === thing)) {
      errors.push(`Tool "${thing}" showed a message upon auto-returning from unreachable`);
    }
    const afterLoc = inv[thing].location as ToolLocation;
    if (expectedKind === 'hand') {
      if (afterLoc !== 'main_hand' && afterLoc !== 'other_hand') {
        errors.push(`Tool "${thing}" returned to "${afterLoc}", expected a hand`);
      }
    } else if (afterLoc !== 'rides_at') {
      errors.push(`Tool "${thing}" returned to "${afterLoc}", expected "rides_at"`);
    }
  }

  return { ok: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// Cue rows (kit/addenda/006-a-status-and-its-turn-cue-list.md, rules 11 and 12)
// ---------------------------------------------------------------------------

/**
 * One row the cue list asks of the table: the cues named at a state, at a mechanism row,
 * or on a thing of `globalMessages` (picked up from the floor).
 */
export interface CueRowExpectation {
  /** Where the row comes from, e.g. "006 rule 11". */
  rule: string;
  kind: 'state' | 'mechanism' | 'item';
  /** State id, mechanism id, or thing. */
  at: string;
  cues: string[];
  /** Cues the row names only as replaced ("in place of ..."); the area plays them nowhere. */
  inPlaceOf?: string[];
  /** Where the Markdown copy holds the cue: the row itself (default) or the row's area section. */
  markdownIn?: 'row' | 'area';
}

function hasCueId(text: string, cueId: string): boolean {
  return new RegExp(`(^|[^A-Za-z0-9])${cueId}([^A-Za-z0-9]|$)`).test(text);
}

function withoutInPlaceOf(text: string): string {
  return text.replace(/in place of [^.;)|]*/g, '');
}

function areaOwnText(area: WalkArea): string {
  const parts: string[] = [];
  for (const s of area.states) {
    parts.push(s.description, ...s.openPoints, ...s.transitions.map((t) => t.description));
  }
  for (const m of area.mechanisms) parts.push(m.trigger, m.changes, ...m.openPoints);
  for (const c of area.creatures) parts.push(c.trigger, c.behavior);
  return parts.join('\n');
}

interface CueRowPlace {
  /** The table's own words at the row. */
  text: string;
  /** The words of the row's area (empty for a thing, which has no area). */
  areaText: string;
  /** How the Markdown copy starts the row's line. */
  markdownLineStart: string;
}

function findCueRowPlace(table: WalkStateTable, row: CueRowExpectation): CueRowPlace | undefined {
  if (row.kind === 'item') {
    const item = [...table.globalMessages.items, ...table.globalMessages.neededLater].find(
      (i) => i.thing === row.at,
    );
    if (!item) return undefined;
    return {
      text: item.pickedUpFromFloorCue ?? '',
      areaText: '',
      markdownLineStart: '- Picked up from the floor',
    };
  }
  for (const area of table.areas) {
    if (row.kind === 'state') {
      const state = area.states.find((s) => s.id === row.at);
      if (state) {
        return {
          text: state.description,
          areaText: areaOwnText(area),
          markdownLineStart: `| \`${state.id}\` |`,
        };
      }
    } else {
      const mech = area.mechanisms.find((m) => m.id === row.at);
      if (mech) {
        return {
          text: `${mech.trigger}\n${mech.changes}`,
          areaText: areaOwnText(area),
          markdownLineStart: `| ${mech.name} |`,
        };
      }
    }
  }
  return undefined;
}

/**
 * Proof 6: every cue row of addendum 006 (rules 11 and 12) stands in the table at the place
 * named, with an id the cue list holds, and the Markdown copy holds the same row.
 * `rows` and `cueIds` come from outside the table (the rules and `sound/cues.json`).
 */
export function proveCueRows(
  table: WalkStateTable,
  markdown: string,
  cueIds: ReadonlySet<string>,
  rows: readonly CueRowExpectation[],
): ProofResult {
  const errors: string[] = [];
  const mdLines = markdown.split('\n');
  const mdSections = markdown.split('\n## ');

  for (const row of rows) {
    const label = `${row.rule}, ${row.kind} "${row.at}"`;
    for (const cue of [...row.cues, ...(row.inPlaceOf ?? [])]) {
      if (!cueIds.has(cue)) errors.push(`${label}: cue ${cue} is not in the cue list`);
    }

    const place = findCueRowPlace(table, row);
    if (!place) {
      errors.push(`${label}: the table has no such ${row.kind}`);
      continue;
    }
    for (const cue of row.cues) {
      if (!hasCueId(withoutInPlaceOf(place.text), cue)) {
        errors.push(`${label}: the table does not name cue ${cue} there`);
      }
    }

    const mdLine = mdLines.find((l) => l.startsWith(place.markdownLineStart));
    const mdSection = mdLine === undefined ? undefined : mdSections.find((sec) => sec.includes(mdLine));
    if (mdLine === undefined || mdSection === undefined) {
      errors.push(`${label}: STATE-TABLE.md has no line for it`);
      continue;
    }
    const mdText = row.markdownIn === 'area' ? mdSection : mdLine;
    for (const cue of row.cues) {
      if (!hasCueId(withoutInPlaceOf(mdText), cue)) {
        errors.push(`${label}: STATE-TABLE.md does not name cue ${cue} there`);
      }
    }

    for (const cue of row.inPlaceOf ?? []) {
      if (!hasCueId(place.text, cue)) {
        errors.push(`${label}: the table does not say that cue ${cue} is replaced there`);
      }
      if (hasCueId(withoutInPlaceOf(place.areaText), cue)) {
        errors.push(`${label}: the table still plays cue ${cue} in that area`);
      }
      if (!hasCueId(mdLine, cue)) {
        errors.push(`${label}: STATE-TABLE.md does not say that cue ${cue} is replaced there`);
      }
      if (hasCueId(withoutInPlaceOf(mdSection), cue)) {
        errors.push(`${label}: STATE-TABLE.md still plays cue ${cue} in that area`);
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

// Phase 1, step 2 proof suite (kit/08-BUILD-ORDER.md):
// Proves the walk state table and tool/message/set-back rules with no drawing.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  WALK_STATE_TABLE,
  allStates,
  stateIndexMap,
  stateNodeMap,
  allSetBacks,
  allCreatureBeats,
  runActSequence,
  findPathToEnd,
  createInitialInventory,
  canTurnSunDiscAtDoorSeal,
  stepToolsAndMessages,
  type ToolId,
} from './state-table';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);
const worldLayout = JSON.parse(
  readFileSync(new URL('../../world/layout.json', import.meta.url), 'utf8'),
);
const stateTableMarkdown = readFileSync(
  new URL('./STATE-TABLE.md', import.meta.url),
  'utf8',
);

describe('walk state table structure and source alignment', () => {
  it('lists every area in route order matching world/layout.json', () => {
    const layoutAreaIds = worldLayout.areas.map((a: { id: string }) => a.id);
    const tableAreaIds = WALK_STATE_TABLE.areas.map((a) => a.areaId);
    expect(tableAreaIds).toEqual(layoutAreaIds);
    expect(tableAreaIds).toEqual(['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']);
  });

  it('has unique state ids, valid transition targets, and exactly one terminal end state', () => {
    const states = allStates();
    const ids = states.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);

    const nodes = stateNodeMap();
    const terminals = states.filter((s) => s.terminal);
    expect(terminals.map((s) => s.id)).toEqual([WALK_STATE_TABLE.endStateId]);

    for (const s of states) {
      if (s.terminal) {
        expect(s.transitions).toEqual([]);
      } else {
        expect(s.transitions.length).toBeGreaterThan(0);
      }
      for (const t of s.transitions) {
        expect(nodes.has(t.to)).toBe(true);
      }
    }
  });

  it('matches timing, danger, messages, and creatures from config/showcase.json', () => {
    expect(WALK_STATE_TABLE.timing.dropSeconds).toBe(showcaseConfig.messages.dropSeconds);
    expect(WALK_STATE_TABLE.timing.dropFarM).toBe(showcaseConfig.messages.dropFarM);
    expect(WALK_STATE_TABLE.timing.returnSeconds).toBe(showcaseConfig.messages.returnSeconds);
    expect(WALK_STATE_TABLE.timing.readDistanceM).toBe(showcaseConfig.messages.readDistanceM);
    expect(WALK_STATE_TABLE.timing.flashSeconds).toBe(showcaseConfig.danger.flashSeconds);
    expect(WALK_STATE_TABLE.timing.eyeHeightM).toBe(showcaseConfig.walk.eyeHeightM);
    expect(WALK_STATE_TABLE.timing.walkSpeedMps).toBe(showcaseConfig.walk.walkSpeedMps);
    expect(WALK_STATE_TABLE.timing.runSpeedMps).toBe(showcaseConfig.walk.runSpeedMps);
    expect(WALK_STATE_TABLE.timing.returnCue).toBe(showcaseConfig.danger.returnCue);

    expect(WALK_STATE_TABLE.globalMessages.items.map((i) => i.thing)).toEqual(
      showcaseConfig.messages.items.map((i: { thing: string }) => i.thing),
    );
    expect(WALK_STATE_TABLE.globalMessages.neededLater.map((i) => i.thing)).toEqual(
      showcaseConfig.messages.neededLater.map((i: { thing: string }) => i.thing),
    );
    expect(WALK_STATE_TABLE.globalMessages.noMessage).toEqual(showcaseConfig.messages.noMessage);

    const creatureNames = new Set(allCreatureBeats().map((c) => c.name));
    expect(creatureNames.has(showcaseConfig.creatures.scorpion.name)).toBe(true);
    for (const small of showcaseConfig.creatures.small) {
      expect(creatureNames.has(small.name)).toBe(true);
    }
  });

  it('covers every cause in config/showcase.json danger.causes with matching cues and layout positions', () => {
    const setBacks = allSetBacks();
    expect(setBacks.length).toBe(showcaseConfig.danger.causes.length);

    for (const cause of showcaseConfig.danger.causes) {
      const match = setBacks.find((sb) => sb.cause === cause.what);
      expect(match, `missing set-back for danger cause: ${cause.what}`).toBeDefined();
      expect(match!.unit).toBe(cause.unit);
      expect(match!.cue).toBe(cause.cue);
      expect(match!.returnCue).toBe(showcaseConfig.danger.returnCue);
      expect(match!.flashSeconds).toBe(showcaseConfig.danger.flashSeconds);

      if (cause.from === 'world/layout.json') {
        const layoutArea = worldLayout.areas.find(
          (a: { unit: string; id: string }) =>
            a.unit === cause.unit || (cause.unit === 'scorpion' && a.id === '7'),
        );
        expect(layoutArea?.obstacle_start?.p).toBeDefined();
        expect(match!.setBackPosition).toEqual(layoutArea.obstacle_start.p);
      }
    }
  });

  it('keeps STATE-TABLE.md in sync with every state id and set-back id', () => {
    for (const s of allStates()) {
      expect(stateTableMarkdown).toContain(`\`${s.id}\``);
    }
    for (const sb of allSetBacks()) {
      expect(stateTableMarkdown).toContain(`\`${sb.id}\``);
    }
  });
});

describe('proof 1: outline acts reach the last state from the first state', () => {
  it('reaches escape_canyon_mouth from camp_arrival via the full outline (including treasury)', () => {
    const result = runActSequence(WALK_STATE_TABLE.outlineActSequence);
    expect(result.startStateId).toBe(WALK_STATE_TABLE.startStateId);
    expect(result.endStateId).toBe(WALK_STATE_TABLE.endStateId);

    const nodes = stateNodeMap();
    const visitedAreas = new Set(result.visitedStateIds.map((id) => nodes.get(id)!.areaId));
    expect([...visitedAreas]).toEqual(['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']);
  });

  it('also reaches escape_canyon_mouth when skipping the optional treasury (area 4a)', () => {
    const withoutTreasury = WALK_STATE_TABLE.outlineActSequence.filter(
      (act) =>
        ![
          'enter_treasury_before_mirrors',
          'pry_treasury_chest',
          'brush_treasury_wall',
          'exit_treasury_complete',
        ].includes(act),
    );
    const result = runActSequence(withoutTreasury);
    expect(result.endStateId).toBe(WALK_STATE_TABLE.endStateId);
  });
});

describe('proof 2: no state is a dead end (and no state is unreachable)', () => {
  it('every non-terminal state has a valid path to the last state', () => {
    for (const s of allStates()) {
      const path = findPathToEnd(s.id);
      expect(path, `dead-end state: ${s.id}`).not.toBeNull();
      expect(path![path!.length - 1]).toBe(WALK_STATE_TABLE.endStateId);
    }
  });

  it('every state is reachable from the first state', () => {
    const nodes = stateNodeMap();
    const seen = new Set<string>([WALK_STATE_TABLE.startStateId]);
    const queue = [WALK_STATE_TABLE.startStateId];
    while (queue.length > 0) {
      const cur = nodes.get(queue.shift()!)!;
      for (const edge of cur.transitions) {
        if (!seen.has(edge.to)) {
          seen.add(edge.to);
          queue.push(edge.to);
        }
      }
    }
    const unreachable = allStates()
      .map((s) => s.id)
      .filter((id) => !seen.has(id));
    expect(unreachable).toEqual([]);
  });
});

describe('proof 3: every set-back returns to a state before its obstacle', () => {
  it('places every set-back return state strictly before its obstacle state in route order', () => {
    const indexById = stateIndexMap();
    const nodes = stateNodeMap();

    for (const sb of allSetBacks()) {
      const fromIdx = indexById.get(sb.fromStateId);
      const returnIdx = indexById.get(sb.returnStateId);
      expect(fromIdx, `unknown fromStateId ${sb.fromStateId}`).toBeDefined();
      expect(returnIdx, `unknown returnStateId ${sb.returnStateId}`).toBeDefined();
      expect(
        returnIdx! < fromIdx!,
        `set-back ${sb.id} returns to ${sb.returnStateId} (${returnIdx}) which is not before ${sb.fromStateId} (${fromIdx})`,
      ).toBe(true);

      const fromNode = nodes.get(sb.fromStateId)!;
      const edge = fromNode.transitions.find(
        (t) => t.setBackId === sb.id && t.to === sb.returnStateId,
      );
      expect(edge, `missing transition for set-back ${sb.id}`).toBeDefined();

      // From the set-back return state, the walker can still reach the end state
      expect(findPathToEnd(sb.returnStateId)).not.toBeNull();
    }
  });
});

describe('proof 4: way forward at the tomb front door seal stays shut until all tools are with the walker', () => {
  it('shows all three start take messages at camp and clears each when picked up', () => {
    const inv = createInitialInventory();
    const initial = stepToolsAndMessages(inv, 0);
    expect(initial.map((m) => m.text)).toEqual([
      'Take the torch.',
      'Take the pry bar.',
      'Take the sun disc.',
    ]);

    inv.torch.location = 'other_hand';
    inv.torch.everPickedUp = true;
    const afterTorch = stepToolsAndMessages(inv, 0);
    expect(afterTorch.map((m) => m.text)).toEqual(['Take the pry bar.', 'Take the sun disc.']);

    inv.prybar.location = 'main_hand';
    inv.prybar.everPickedUp = true;
    inv.disc.location = 'rides_at';
    inv.disc.everPickedUp = true;
    expect(stepToolsAndMessages(inv, 0)).toEqual([]);
  });

  it('keeps the door seal shut when any tool in messages.items is left at camp or dropped on the way', () => {
    const inv = createInitialInventory();
    // None picked up
    const noneTaken = canTurnSunDiscAtDoorSeal(inv, true);
    expect(noneTaken.allowed).toBe(false);
    expect(noneTaken.missingTools).toEqual(['torch', 'prybar', 'disc']);
    expect(noneTaken.messages.map((m) => m.text)).toEqual([
      'Your torch is still at the camp.',
      'Your pry bar is still at the camp.',
      'Your sun disc is still at the camp.',
    ]);

    // Torch and disc with walker, prybar never picked up -> leftBehind message
    inv.torch.location = 'other_hand';
    inv.torch.everPickedUp = true;
    inv.disc.location = 'rides_at';
    inv.disc.everPickedUp = true;
    const missingPrybar = canTurnSunDiscAtDoorSeal(inv, true);
    expect(missingPrybar.allowed).toBe(false);
    expect(missingPrybar.missingTools).toEqual(['prybar']);
    expect(missingPrybar.messages[0].text).toBe('Your pry bar is still at the camp.');

    // Prybar picked up then dropped on the way -> dropped words at reading distance
    inv.prybar.everPickedUp = true;
    inv.prybar.location = 'ground';
    const droppedPrybar = canTurnSunDiscAtDoorSeal(inv, true);
    expect(droppedPrybar.allowed).toBe(false);
    expect(droppedPrybar.messages[0].text).toBe('Pick up your pry bar.');
    expect(droppedPrybar.messages[0].atReadingDistance).toBe(true);

    // Brush dropped before seal is brushed -> shows brush dropped words
    inv.prybar.location = 'rides_at';
    inv.brush.location = 'ground';
    const droppedBrush = canTurnSunDiscAtDoorSeal(inv, false);
    expect(droppedBrush.allowed).toBe(false);
    expect(droppedBrush.missingTools).toEqual(['brush']);
    expect(droppedBrush.messages[0].text).toBe('Pick up your brush.');
  });

  it('opens the door seal when all messages.items are with the walker, including torch in the door-seal iron holder', () => {
    const inv = createInitialInventory();
    inv.torch.everPickedUp = true;
    inv.torch.location = 'door_seal_holder';
    inv.torch.lit = true;
    inv.prybar.everPickedUp = true;
    inv.prybar.location = 'rides_at';
    inv.disc.everPickedUp = true;
    inv.disc.location = 'main_hand';

    const check = canTurnSunDiscAtDoorSeal(inv, true);
    expect(check.allowed).toBe(true);
    expect(check.missingTools).toEqual([]);
    expect(check.messages).toEqual([]);
  });
});

describe('proof 5: dropped tool messages and unreachable tool auto-return', () => {
  it('shows dropped words after dropSeconds, shows once at reading distance past dropFarM, and clears on pickup', () => {
    const inv = createInitialInventory();
    inv.torch.everPickedUp = true;
    inv.torch.location = 'other_hand';
    inv.disc.everPickedUp = true;
    inv.disc.location = 'rides_at';
    inv.prybar.everPickedUp = true;
    inv.prybar.location = 'ground';
    inv.prybar.distanceM = 2.0;

    // Before dropSeconds (3 s): no message
    expect(stepToolsAndMessages(inv, 2.9)).toEqual([]);

    // At dropSeconds (3.0 s) and within dropFarM (4 m): dropped words above tool
    const atDrop = stepToolsAndMessages(inv, 0.1);
    expect(atDrop).toEqual([
      {
        thing: 'prybar',
        kind: 'dropped_above',
        text: 'Pick up your pry bar.',
        atReadingDistance: false,
      },
    ]);

    // Walker walks past dropFarM (4 m): shows once at reading distance, then fades
    inv.prybar.distanceM = 4.5;
    const farOnce = stepToolsAndMessages(inv, 1.0);
    expect(farOnce).toEqual([
      {
        thing: 'prybar',
        kind: 'dropped_far_once',
        text: 'Pick up your pry bar.',
        atReadingDistance: true,
      },
    ]);
    // Subsequent step while still far: faded (does not repeat)
    expect(stepToolsAndMessages(inv, 1.0)).toEqual([]);

    // Picked back up: clears cleanly
    inv.prybar.location = 'main_hand';
    expect(stepToolsAndMessages(inv, 1.0)).toEqual([]);
  });

  it('auto-returns unreachable tools after returnSeconds with no dropped words meanwhile', () => {
    const cases: Array<{ thing: ToolId; expectedLocation: string }> = [
      { thing: 'prybar', expectedLocation: 'rides_at' },
      { thing: 'disc', expectedLocation: 'rides_at' },
      { thing: 'key', expectedLocation: 'rides_at' },
      { thing: 'brush', expectedLocation: 'rides_at' },
      { thing: 'torch', expectedLocation: 'other_hand' },
      { thing: 'mask', expectedLocation: 'main_hand' },
    ];

    for (const { thing, expectedLocation } of cases) {
      const inv = createInitialInventory();
      // Start with all camp tools picked up so start messages don't interfere
      inv.torch.everPickedUp = true;
      inv.torch.location = 'rides_at';
      inv.torch.lit = true;
      inv.prybar.everPickedUp = true;
      inv.prybar.location = 'rides_at';
      inv.disc.everPickedUp = true;
      inv.disc.location = 'rides_at';
      inv.key.everPickedUp = true;
      inv.key.location = 'rides_at';
      inv.mask.everPickedUp = true;
      inv.mask.location = 'sarcophagus';

      // First drop on ground past dropSeconds so a dropped message is active
      inv[thing].location = 'ground';
      inv[thing].distanceM = 1.0;
      const beforeUnreachable = stepToolsAndMessages(inv, 3.0);
      expect(beforeUnreachable.some((m) => m.thing === thing)).toBe(true);

      // Now becomes unreachable (e.g. falls down bridge shaft or under escape sand):
      // dropped words clear immediately and stay clear during the 8 s wait
      inv[thing].location = 'unreachable';
      expect(stepToolsAndMessages(inv, 3.0)).toEqual([]);
      expect(stepToolsAndMessages(inv, 4.9)).toEqual([]);
      expect(inv[thing].location).toBe('unreachable');

      // At 8.0 s (returnSeconds): returns automatically with NO message
      expect(stepToolsAndMessages(inv, 0.1)).toEqual([]);
      expect(inv[thing].location).toBe(expectedLocation);
      if (thing === 'torch') {
        expect(inv.torch.lit).toBe(true);
      }
    }
  });

  it('never drops the torch when the mask returns to a full pair of hands', () => {
    const inv = createInitialInventory();
    inv.torch.everPickedUp = true;
    inv.torch.location = 'other_hand';
    inv.torch.lit = true;
    inv.prybar.everPickedUp = true;
    inv.prybar.location = 'main_hand';
    inv.disc.everPickedUp = true;
    inv.disc.location = 'door_slab_embedded';
    inv.mask.everPickedUp = true;
    inv.mask.lastHand = 'other'; // preferred hand holds torch
    inv.mask.location = 'unreachable';

    expect(stepToolsAndMessages(inv, 8.0)).toEqual([]);
    // Mask yields prybar (to rides_at) instead of dropping torch
    expect(inv.torch.location).toBe('other_hand');
    expect(inv.mask.location).toBe('main_hand');
    expect(inv.prybar.location).toBe('rides_at');
  });
});

// Phase 1, step 2 proof suite (kit/08-BUILD-ORDER.md line 75):
// Proves the walk state table and tool/message/set-back rules with no drawing,
// with mutation-failure negative tests for every proof.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  WALK_STATE_TABLE,
  allStates,
  stateNodeMap,
  allSetBacks,
  allCreatureBeats,
  runActSequence,
  findPathToEnd,
  createInitialInventory,
  canTurnSunDiscAtDoorSeal,
  stepToolsAndMessages,
  proveOutlineActs,
  proveNoDeadEnds,
  proveSetBacksBeforeObstacles,
  expectedSetBackPositionFromLayout,
  proveDoorSealGate,
  proveUnreachableToolReturns,
  proveCueRows,
  type CueRowExpectation,
  type ToolId,
  type WalkStateTable,
} from './state-table';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);
const worldLayout = JSON.parse(
  readFileSync(new URL('../../world/layout.json', import.meta.url), 'utf8'),
);
const soundCues = JSON.parse(
  readFileSync(new URL('../../sound/cues.json', import.meta.url), 'utf8'),
);
const stateTableJsonText = readFileSync(
  new URL('./state-table.json', import.meta.url),
  'utf8',
);
const stateTableMarkdown = readFileSync(
  new URL('./STATE-TABLE.md', import.meta.url),
  'utf8',
);

function cloneTable(table: WalkStateTable = WALK_STATE_TABLE): WalkStateTable {
  return structuredClone(table);
}

/**
 * Required sequence of outline acts from `kit/02-SUBJECT.md` (Areas 1 through 9,
 * including the optional treasury beat in Area 4a), hardcoded independently of
 * `src/walk/state-table.json` so Proof 1 cannot pass by reading the table's own list.
 */
const SUBJECT_OUTLINE_ACTS: readonly string[] = [
  // Area 1: The dig camp
  'read_map',
  'take_camp_tools',
  'light_torch_at_lamp',
  'walk_to_canyon_mouth',
  // Area 2: The canyon and tomb front
  'walk_canyon_to_door',
  'brush_door_seal',
  'fit_and_turn_sun_disc',
  'enter_tomb_threshold',
  // Area 3: The entry ramp
  'light_ramp_brazier',
  'approach_dart_trap',
  'clear_dart_trap',
  'light_ramp_torches_and_descend',
  // Area 4: The hall of pillars (and Area 4a: The side room / treasury)
  'light_pillars_oil_troughs',
  'enter_treasury_before_mirrors',
  'pry_treasury_chest',
  'brush_treasury_wall',
  'exit_treasury_complete',
  'align_four_mirrors',
  'cross_pillars_far_door',
  // Area 5: The blade bridge
  'light_bridge_oil_basin',
  'pull_bridge_chain',
  'step_onto_bridge',
  'reach_far_ledge',
  // Area 6: The key room
  'enter_keyroom_doorway',
  'take_key_from_pedestal',
  'jam_gears_with_prybar',
  // Area 7: The gallery of kings and the giant scorpion
  'enter_gallery',
  'walk_gallery_lighting_torches',
  'trigger_scorpion_emergence',
  'defeat_scorpion',
  // Area 8: The burial chamber
  'enter_burial_chamber',
  'light_burial_oil_channel',
  'unlock_sarcophagus',
  'push_sarcophagus_lid',
  'lift_burial_mask',
  // Area 9: The escape
  'run_out_of_burial',
  'exit_burial_to_gallery',
  'run_gallery_escape',
  'reach_escape_keyroom',
  'run_keyroom_escape',
  'reach_escape_bridge',
  'run_bridge_ledge',
  'run_onto_breaking_bridge',
  'reach_escape_pillars',
  'run_pillars_escape',
  'reach_escape_ramp',
  'run_up_ramp_escape',
  'exit_tomb_doorway',
  'walk_to_canyon_mouth_end',
];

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
    expect(WALK_STATE_TABLE.globalMessages.unreachablePlaces).toBe(
      showcaseConfig.messages.unreachable,
    );

    const creatureNames = new Set(allCreatureBeats().map((c) => c.name));
    expect(creatureNames.has(showcaseConfig.creatures.scorpion.name)).toBe(true);
    for (const small of showcaseConfig.creatures.small) {
      expect(creatureNames.has(small.name)).toBe(true);
    }
  });

  it('covers every cause in config/showcase.json danger.causes with matching cues and layout positions', () => {
    const setBacks = allSetBacks();
    const nodes = stateNodeMap();
    expect(setBacks.length).toBe(showcaseConfig.danger.causes.length);

    for (const cause of showcaseConfig.danger.causes) {
      const match = setBacks.find((sb) => sb.cause === cause.what);
      expect(match, `missing set-back for danger cause: ${cause.what}`).toBeDefined();
      expect(match!.unit).toBe(cause.unit);
      expect(match!.cue).toBe(cause.cue);
      expect(match!.setBackTo).toBe(cause.setBackTo);
      expect(match!.returnCue).toBe(showcaseConfig.danger.returnCue);
      expect(match!.flashSeconds).toBe(showcaseConfig.danger.flashSeconds);

      const returnNode = nodes.get(match!.returnStateId)!;
      const expectedFromLayout = expectedSetBackPositionFromLayout(match!, returnNode, worldLayout);
      expect(expectedFromLayout, `no layout point for ${match!.id}`).not.toBeNull();
      expect(match!.setBackPosition).toEqual(expectedFromLayout);

      if (cause.from === 'world/layout.json') {
        const layoutArea = worldLayout.areas.find(
          (a: { unit: string; id: string }) =>
            a.unit === cause.unit || (cause.unit === 'scorpion' && a.id === '7'),
        );
        expect(layoutArea?.obstacle_start?.p).toBeDefined();
        expect(match!.setBackPosition).toEqual(layoutArea.obstacle_start.p);
      } else if (cause.unit === 'escape') {
        const coordMatch = /^\[([^\]]+)\]/.exec(cause.setBackTo);
        expect(coordMatch, `escape cause missing leading [x,y,z]: ${cause.setBackTo}`).not.toBeNull();
        const configCoords = coordMatch![1].split(',').map((n) => Number(n.trim()));
        expect(match!.setBackPosition).toEqual(configCoords);
      }
    }
  });

  it('keeps STATE-TABLE.md in sync with every state id, set-back id, and sound cue reconciliation', () => {
    for (const s of allStates()) {
      expect(stateTableMarkdown).toContain(`\`${s.id}\``);
    }
    for (const sb of allSetBacks()) {
      expect(stateTableMarkdown).toContain(`\`${sb.id}\``);
    }
    // Part E reconciliation: scorpion at rest uses C06 (never "waits silently");
    // P20, P22, M26, M06 are referenced in both JSON and Markdown. H07 and H14 left this
    // list with addendum 006, rule 11: M35 plays in their place (proof 6 holds that row).
    expect(stateTableJsonText).not.toContain('waits silently');
    expect(stateTableMarkdown).not.toContain('waits silently');
    for (const cue of ['C06', 'P20', 'P22', 'M26', 'M06']) {
      expect(stateTableJsonText).toContain(cue);
      expect(stateTableMarkdown).toContain(cue);
    }
  });
});

describe('proof 1: outline acts reach the last state from the first state', () => {
  it('passes on the real table using the hardcoded kit/02-SUBJECT.md outline acts', () => {
    const proof = proveOutlineActs(WALK_STATE_TABLE, SUBJECT_OUTLINE_ACTS);
    expect(proof.errors).toEqual([]);
    expect(proof.ok).toBe(true);

    const run = runActSequence(SUBJECT_OUTLINE_ACTS, WALK_STATE_TABLE);
    const nodes = stateNodeMap();
    const visitedAreas = Array.from(new Set(run.visitedStateIds.map((id) => nodes.get(id)!.areaId)));
    expect(visitedAreas).toEqual(['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']);
  });

  it('also reaches escape_canyon_mouth when skipping the optional treasury (area 4a)', () => {
    const withoutTreasury = SUBJECT_OUTLINE_ACTS.filter(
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

  it('FAILS when read_map is dropped from the outline', () => {
    const mutated = cloneTable();
    mutated.outlineActSequence = mutated.outlineActSequence.filter((a) => a !== 'read_map');
    const proof = proveOutlineActs(mutated, SUBJECT_OUTLINE_ACTS);
    expect(proof.ok).toBe(false);
    expect(proof.errors.length).toBeGreaterThan(0);

    // Also fails if read_map transition itself is dropped from camp_arrival
    const mutatedGraph = cloneTable();
    const campArrival = mutatedGraph.areas[0].states.find((s) => s.id === 'camp_arrival')!;
    campArrival.transitions = campArrival.transitions.filter((t) => t.act !== 'read_map');
    const graphProof = proveOutlineActs(mutatedGraph, SUBJECT_OUTLINE_ACTS);
    expect(graphProof.ok).toBe(false);
  });

  it('FAILS when light_ramp_brazier and approach_dart_trap are swapped for approach_dart_trap_unlit', () => {
    const mutated = cloneTable();
    const idx = mutated.outlineActSequence.indexOf('light_ramp_brazier');
    expect(idx).toBeGreaterThan(-1);
    mutated.outlineActSequence.splice(idx, 2, 'approach_dart_trap_unlit');
    const proof = proveOutlineActs(mutated, SUBJECT_OUTLINE_ACTS);
    expect(proof.ok).toBe(false);
    expect(proof.errors.length).toBeGreaterThan(0);

    // Also fails if ramp_top drops light_ramp_brazier so only approach_dart_trap_unlit remains
    const mutatedGraph = cloneTable();
    const rampTop = mutatedGraph.areas
      .find((a) => a.areaId === '3')!
      .states.find((s) => s.id === 'ramp_top')!;
    rampTop.transitions = rampTop.transitions.filter((t) => t.act !== 'light_ramp_brazier');
    const graphProof = proveOutlineActs(mutatedGraph, SUBJECT_OUTLINE_ACTS);
    expect(graphProof.ok).toBe(false);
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
    const proof = proveNoDeadEnds(WALK_STATE_TABLE);
    expect(proof.errors).toEqual([]);
    expect(proof.ok).toBe(true);
  });
});

describe('proof 3: every set-back returns to a state before its obstacle', () => {
  it('verifies every set-back returns strictly before its obstacle on the directed forward path and inside its area bounds', () => {
    const proof = proveSetBacksBeforeObstacles(WALK_STATE_TABLE, worldLayout);
    expect(proof.errors).toEqual([]);
    expect(proof.ok).toBe(true);

    const nodes = stateNodeMap();
    for (const sb of allSetBacks()) {
      const fromNode = nodes.get(sb.fromStateId)!;
      const edge = fromNode.transitions.find(
        (t) => t.setBackId === sb.id && t.to === sb.returnStateId,
      );
      expect(edge, `missing transition for set-back ${sb.id}`).toBeDefined();
      expect(findPathToEnd(sb.returnStateId)).not.toBeNull();
    }
  });

  it('FAILS if ramp_past_trap is moved above ramp_dart_trap in the array with sb_ramp_dart pointed at it', () => {
    const mutated = cloneTable();
    const area3 = mutated.areas.find((a) => a.areaId === '3')!;
    const pastIdx = area3.states.findIndex((s) => s.id === 'ramp_past_trap');
    const [pastNode] = area3.states.splice(pastIdx, 1);
    const trapIdx = area3.states.findIndex((s) => s.id === 'ramp_dart_trap');
    area3.states.splice(trapIdx, 0, pastNode);

    const sb = area3.setBacks.find((s) => s.id === 'sb_ramp_dart')!;
    sb.returnStateId = 'ramp_past_trap';

    const proof = proveSetBacksBeforeObstacles(mutated, worldLayout);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('sb_ramp_dart'))).toBe(true);
  });

  it('FAILS if keyroom_unlocked is moved above keyroom_trap_active with sb_keyroom_ceiling pointed at it', () => {
    const mutated = cloneTable();
    const area6 = mutated.areas.find((a) => a.areaId === '6')!;
    const unlockedIdx = area6.states.findIndex((s) => s.id === 'keyroom_unlocked');
    const [unlockedNode] = area6.states.splice(unlockedIdx, 1);
    const trapIdx = area6.states.findIndex((s) => s.id === 'keyroom_trap_active');
    area6.states.splice(trapIdx, 0, unlockedNode);

    const sb = area6.setBacks.find((s) => s.id === 'sb_keyroom_ceiling')!;
    sb.returnStateId = 'keyroom_unlocked';

    const proof = proveSetBacksBeforeObstacles(mutated, worldLayout);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('sb_keyroom_ceiling'))).toBe(true);
  });

  it('FAILS if escape_tomb_front is moved above escape_ramp_run with sb_escape_ramp pointed at it', () => {
    const mutated = cloneTable();
    const area9 = mutated.areas.find((a) => a.areaId === '9')!;
    const frontIdx = area9.states.findIndex((s) => s.id === 'escape_tomb_front');
    const [frontNode] = area9.states.splice(frontIdx, 1);
    const rampIdx = area9.states.findIndex((s) => s.id === 'escape_ramp_run');
    area9.states.splice(rampIdx, 0, frontNode);

    const sb = area9.setBacks.find((s) => s.id === 'sb_escape_ramp')!;
    sb.returnStateId = 'escape_tomb_front';

    const proof = proveSetBacksBeforeObstacles(mutated, worldLayout);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('sb_escape_ramp'))).toBe(true);
  });

  it('FAILS if sb_escape_ramp.setBackPosition is set to the tomb front position', () => {
    const mutated = cloneTable();
    const area9 = mutated.areas.find((a) => a.areaId === '9')!;
    const sb = area9.setBacks.find((s) => s.id === 'sb_escape_ramp')!;
    const tombFrontNode = area9.states.find((s) => s.id === 'escape_tomb_front')!;
    sb.setBackPosition = [...tombFrontNode.position];

    const proof = proveSetBacksBeforeObstacles(mutated, worldLayout);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('sb_escape_ramp') && e.includes('outside'))).toBe(true);
  });

  it('FAILS if sb_escape_ramp.setBackPosition is moved from [0, -3.5, -28] to [0, 0, 0] (top of the ramp, past the sand)', () => {
    const mutated = cloneTable();
    const area9 = mutated.areas.find((a) => a.areaId === '9')!;
    const sb = area9.setBacks.find((s) => s.id === 'sb_escape_ramp')!;
    sb.setBackPosition = [0, 0, 0];

    const proof = proveSetBacksBeforeObstacles(mutated, worldLayout);
    expect(proof.ok).toBe(false);
    expect(
      proof.errors.some(
        (e) => e.includes('sb_escape_ramp') && e.includes('does not match world/layout.json'),
      ),
    ).toBe(true);
    expect(
      proof.errors.some(
        (e) => e.includes('sb_escape_ramp') && e.includes('not strictly before obstacle'),
      ),
    ).toBe(true);
  });

  it('FAILS if sb_escape_pillars.setBackPosition is moved from [0, -3.5, -53] to [0, -3.5, -28] (ramp-side door of the hall)', () => {
    const mutated = cloneTable();
    const area9 = mutated.areas.find((a) => a.areaId === '9')!;
    const sb = area9.setBacks.find((s) => s.id === 'sb_escape_pillars')!;
    sb.setBackPosition = [0, -3.5, -28];

    const proof = proveSetBacksBeforeObstacles(mutated, worldLayout);
    expect(proof.ok).toBe(false);
    expect(
      proof.errors.some(
        (e) => e.includes('sb_escape_pillars') && e.includes('does not match world/layout.json'),
      ),
    ).toBe(true);
    expect(
      proof.errors.some(
        (e) => e.includes('sb_escape_pillars') && e.includes('not strictly before obstacle'),
      ),
    ).toBe(true);
  });

  it('FAILS if any sb_escape_* setBackPosition is moved off its world/layout.json coordinate', () => {
    const escapeSetBacks = allSetBacks().filter((sb) => sb.id.startsWith('sb_escape_'));
    expect(escapeSetBacks.length).toBe(7);

    for (const target of escapeSetBacks) {
      const mutated = cloneTable();
      const area9 = mutated.areas.find((a) => a.areaId === '9')!;
      const sb = area9.setBacks.find((s) => s.id === target.id)!;
      sb.setBackPosition = [sb.setBackPosition[0], sb.setBackPosition[1], sb.setBackPosition[2] + 1];

      const proof = proveSetBacksBeforeObstacles(mutated, worldLayout);
      expect(proof.ok, `expected mutation of ${target.id} to fail`).toBe(false);
      expect(
        proof.errors.some(
          (e) => e.includes(target.id) && e.includes('does not match world/layout.json'),
        ),
      ).toBe(true);
    }
  });
});

describe('proof 4: way forward at the tomb front door seal stays shut until all tools are with the walker', () => {
  it('passes exhaustive BFS over every path from startStateId on the real table', () => {
    const proof = proveDoorSealGate(WALK_STATE_TABLE, showcaseConfig);
    expect(proof.errors).toEqual([]);
    expect(proof.ok).toBe(true);
  });

  it('FAILS if prybar is removed from fit_and_turn_sun_disc.requiresTools', () => {
    const mutated = cloneTable();
    const sealCleared = mutated.areas
      .find((a) => a.areaId === '2')!
      .states.find((s) => s.id === 'front_seal_cleared')!;
    const gate = sealCleared.transitions.find((t) => t.act === 'fit_and_turn_sun_disc')!;
    gate.requiresTools = gate.requiresTools!.filter((t) => t !== 'prybar');

    const proof = proveDoorSealGate(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('prybar'))).toBe(true);
  });

  it('FAILS if doorSealGate is set to false on fit_and_turn_sun_disc', () => {
    const mutated = cloneTable();
    const sealCleared = mutated.areas
      .find((a) => a.areaId === '2')!
      .states.find((s) => s.id === 'front_seal_cleared')!;
    const gate = sealCleared.transitions.find((t) => t.act === 'fit_and_turn_sun_disc')!;
    gate.doorSealGate = false;

    const proof = proveDoorSealGate(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('doorSealGate'))).toBe(true);
  });

  it('FAILS if prybar.mustCarry is set to false', () => {
    const mutated = cloneTable();
    const prybar = mutated.globalMessages.items.find((i) => i.thing === 'prybar')!;
    prybar.mustCarry = false;

    const proof = proveDoorSealGate(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('prybar'))).toBe(true);
  });

  it('FAILS if brush_door_seal.requiresTools is emptied', () => {
    const mutated = cloneTable();
    const doorSeal = mutated.areas
      .find((a) => a.areaId === '2')!
      .states.find((s) => s.id === 'front_door_seal')!;
    const brushEdge = doorSeal.transitions.find((t) => t.act === 'brush_door_seal')!;
    brushEdge.requiresTools = [];

    const proof = proveDoorSealGate(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('brush'))).toBe(true);
  });

  it('FAILS if leave_camp_early is pointed at front_door_open', () => {
    const mutated = cloneTable();
    const campArrival = mutated.areas
      .find((a) => a.areaId === '1')!
      .states.find((s) => s.id === 'camp_arrival')!;
    const leaveEarly = campArrival.transitions.find((t) => t.act === 'leave_camp_early')!;
    leaveEarly.to = 'front_door_open';

    const proof = proveDoorSealGate(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('front_door_open'))).toBe(true);
  });

  it('FAILS if return_to_camp_from_door is pointed at ramp_top', () => {
    const mutated = cloneTable();
    const frontDoorSeal = mutated.areas
      .find((a) => a.areaId === '2')!
      .states.find((s) => s.id === 'front_door_seal')!;
    const returnToCamp = frontDoorSeal.transitions.find((t) => t.act === 'return_to_camp_from_door')!;
    returnToCamp.to = 'ramp_top';

    const proof = proveDoorSealGate(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('ramp_top'))).toBe(true);
  });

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
    const noneTaken = canTurnSunDiscAtDoorSeal(inv, true);
    expect(noneTaken.allowed).toBe(false);
    expect(noneTaken.missingTools).toEqual(['torch', 'prybar', 'disc']);
    expect(noneTaken.messages.map((m) => m.text)).toEqual([
      'Your torch is still at the camp.',
      'Your pry bar is still at the camp.',
      'Your sun disc is still at the camp.',
    ]);

    inv.torch.location = 'other_hand';
    inv.torch.everPickedUp = true;
    inv.disc.location = 'rides_at';
    inv.disc.everPickedUp = true;
    const missingPrybar = canTurnSunDiscAtDoorSeal(inv, true);
    expect(missingPrybar.allowed).toBe(false);
    expect(missingPrybar.missingTools).toEqual(['prybar']);
    expect(missingPrybar.messages[0].text).toBe('Your pry bar is still at the camp.');

    inv.prybar.everPickedUp = true;
    inv.prybar.location = 'ground';
    const droppedPrybar = canTurnSunDiscAtDoorSeal(inv, true);
    expect(droppedPrybar.allowed).toBe(false);
    expect(droppedPrybar.messages[0].text).toBe('Pick up your pry bar.');
    expect(droppedPrybar.messages[0].atReadingDistance).toBe(true);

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
  it('verifies every tool return rule against config/showcase.json on the real table', () => {
    const proof = proveUnreachableToolReturns(WALK_STATE_TABLE, showcaseConfig);
    expect(proof.errors).toEqual([]);
    expect(proof.ok).toBe(true);
  });

  it('FAILS if disc returnKind is set to ground', () => {
    const mutated = cloneTable();
    const disc = mutated.globalMessages.items.find((i) => i.thing === 'disc')! as unknown as Record<
      string,
      unknown
    >;
    disc.returnKind = 'ground';

    const proof = proveUnreachableToolReturns(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('disc'))).toBe(true);
  });

  it('FAILS if key returnKind is set to ground', () => {
    const mutated = cloneTable();
    const key = mutated.globalMessages.neededLater.find((i) => i.thing === 'key')! as unknown as Record<
      string,
      unknown
    >;
    key.returnKind = 'ground';

    const proof = proveUnreachableToolReturns(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('key'))).toBe(true);
  });

  it('FAILS if disc returnKind and returnsTo are removed', () => {
    const mutated = cloneTable();
    const disc = mutated.globalMessages.items.find((i) => i.thing === 'disc')! as unknown as Record<
      string,
      unknown
    >;
    delete disc.returnKind;
    delete disc.returnsTo;

    const proof = proveUnreachableToolReturns(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('disc'))).toBe(true);
  });

  it('FAILS if disc returnsTo is changed to "the ground"', () => {
    const mutated = cloneTable();
    const disc = mutated.globalMessages.items.find((i) => i.thing === 'disc')!;
    disc.returnsTo = 'the ground';

    const proof = proveUnreachableToolReturns(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('disc'))).toBe(true);
  });

  it('FAILS if ", under the sand of the escape" is removed from globalMessages.unreachablePlaces', () => {
    const mutated = cloneTable();
    expect(mutated.globalMessages.unreachablePlaces).toContain(', under the sand of the escape');
    mutated.globalMessages.unreachablePlaces = mutated.globalMessages.unreachablePlaces.replace(
      ', under the sand of the escape',
      '',
    );

    const proof = proveUnreachableToolReturns(mutated, showcaseConfig);
    expect(proof.ok).toBe(false);
    expect(proof.errors.some((e) => e.includes('unreachablePlaces'))).toBe(true);
  });

  it('shows dropped words after dropSeconds, shows once at reading distance past dropFarM, and clears on pickup', () => {
    const inv = createInitialInventory();
    inv.torch.everPickedUp = true;
    inv.torch.location = 'other_hand';
    inv.disc.everPickedUp = true;
    inv.disc.location = 'rides_at';
    inv.prybar.everPickedUp = true;
    inv.prybar.location = 'ground';
    inv.prybar.distanceM = 2.0;

    expect(stepToolsAndMessages(inv, 2.9)).toEqual([]);

    const atDrop = stepToolsAndMessages(inv, 0.1);
    expect(atDrop).toEqual([
      {
        thing: 'prybar',
        kind: 'dropped_above',
        text: 'Pick up your pry bar.',
        atReadingDistance: false,
      },
    ]);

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
    expect(stepToolsAndMessages(inv, 1.0)).toEqual([]);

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

      inv[thing].location = 'ground';
      inv[thing].distanceM = 1.0;
      const beforeUnreachable = stepToolsAndMessages(inv, 3.0);
      expect(beforeUnreachable.some((m) => m.thing === thing)).toBe(true);

      inv[thing].location = 'unreachable';
      expect(stepToolsAndMessages(inv, 3.0)).toEqual([]);
      expect(stepToolsAndMessages(inv, 4.9)).toEqual([]);
      expect(inv[thing].location).toBe('unreachable');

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
    inv.mask.lastHand = 'other';
    inv.mask.location = 'unreachable';

    expect(stepToolsAndMessages(inv, 8.0)).toEqual([]);
    expect(inv.torch.location).toBe('other_hand');
    expect(inv.mask.location).toBe('main_hand');
    expect(inv.prybar.location).toBe('rides_at');
  });
});

/**
 * The cue rows of `kit/addenda/006-a-status-and-its-turn-cue-list.md`, rules 11 and 12,
 * hardcoded from the two rules and independent of `src/walk/state-table.json`, so Proof 6
 * cannot pass by reading the table's own words.
 */
const ADDENDUM_006_CUE_ROWS: readonly CueRowExpectation[] = [
  // Rule 11
  { rule: '006 rule 11', kind: 'state', at: 'front_door_open', cues: ['M07'] },
  { rule: '006 rule 11', kind: 'state', at: 'pillars_mirrors_aligned', cues: ['M13', 'M14'] },
  { rule: '006 rule 11', kind: 'mechanism', at: 'treasury_loose_treasure', cues: ['P10', 'P11'] },
  { rule: '006 rule 11', kind: 'mechanism', at: 'treasury_loose_treasure', cues: ['P12'] },
  { rule: '006 rule 11', kind: 'mechanism', at: 'treasury_loose_treasure', cues: ['P23'] },
  { rule: '006 rule 11', kind: 'mechanism', at: 'burial_heaped_treasure', cues: ['P23'] },
  { rule: '006 rule 11', kind: 'state', at: 'keyroom_trap_active', cues: ['M21', 'M22', 'M23'] },
  { rule: '006 rule 11', kind: 'state', at: 'keyroom_unlocked', cues: ['M35'], inPlaceOf: ['H07', 'H14'] },
  { rule: '006 rule 11', kind: 'state', at: 'gallery_approaching', cues: ['C06'], markdownIn: 'area' },
  { rule: '006 rule 11', kind: 'state', at: 'gallery_scorpion_fight', cues: ['C07'] },
  { rule: '006 rule 11', kind: 'state', at: 'gallery_scorpion_defeated', cues: ['C13'] },
  { rule: '006 rule 11', kind: 'state', at: 'burial_lid_open', cues: ['M36', 'M34'] },
  // Rule 12
  { rule: '006 rule 12', kind: 'state', at: 'front_seal_cleared', cues: ['M01', 'P05'] },
  { rule: '006 rule 12', kind: 'mechanism', at: 'bridge_shaft_tool_fall', cues: ['H13', 'H21', 'P06', 'P21', 'P27'] },
  { rule: '006 rule 12', kind: 'item', at: 'key', cues: ['P24'] },
  { rule: '006 rule 12', kind: 'item', at: 'brush', cues: ['H29'] },
  { rule: '006 rule 12', kind: 'mechanism', at: 'keyroom_spiked_ceiling', cues: ['M06'] },
];

const SOUND_CUE_IDS: ReadonlySet<string> = new Set(
  (soundCues.cues as { id: string }[]).map((c) => c.id),
);

/** Takes one cue id out of a text, the way a row that lost its cue would read. */
function stripCue(text: string, cue: string): string {
  return text.split(cue).join('(no cue)');
}

/** Breaks the table at one row: the cue leaves the row's own words. */
function tableWithoutCueAt(row: CueRowExpectation, cue: string): WalkStateTable {
  const mutated = cloneTable();
  if (row.kind === 'item') {
    const item = [...mutated.globalMessages.items, ...mutated.globalMessages.neededLater].find(
      (i) => i.thing === row.at,
    )!;
    delete item.pickedUpFromFloorCue;
    return mutated;
  }
  for (const area of mutated.areas) {
    for (const st of area.states) {
      if (row.kind === 'state' && st.id === row.at) st.description = stripCue(st.description, cue);
    }
    for (const m of area.mechanisms) {
      if (row.kind === 'mechanism' && m.id === row.at) {
        m.trigger = stripCue(m.trigger, cue);
        m.changes = stripCue(m.changes, cue);
      }
    }
  }
  return mutated;
}

describe('proof 6: the cue rows of addendum 006 (rules 11 and 12) stand in the table and its copy', () => {
  it('passes on the real table, the real STATE-TABLE.md and the ids of sound/cues.json', () => {
    const proof = proveCueRows(WALK_STATE_TABLE, stateTableMarkdown, SOUND_CUE_IDS, ADDENDUM_006_CUE_ROWS);
    expect(proof.errors).toEqual([]);
    expect(proof.ok).toBe(true);
  });

  it('reads a cue list that holds the five new ids of addendum 006', () => {
    for (const id of ['P28', 'P29', 'H30', 'M35', 'M36']) {
      expect(SOUND_CUE_IDS.has(id), id).toBe(true);
    }
  });

  for (const row of ADDENDUM_006_CUE_ROWS) {
    for (const cue of row.cues) {
      it(`FAILS if cue ${cue} leaves ${row.kind} ${row.at} in the table (${row.rule})`, () => {
        const proof = proveCueRows(
          tableWithoutCueAt(row, cue),
          stateTableMarkdown,
          SOUND_CUE_IDS,
          ADDENDUM_006_CUE_ROWS,
        );
        expect(proof.ok).toBe(false);
        expect(proof.errors.join('\n')).toContain(`"${row.at}": the table does not name cue ${cue} there`);
      });

      it(`FAILS if cue ${cue} leaves the line of ${row.kind} ${row.at} in STATE-TABLE.md (${row.rule})`, () => {
        const proof = proveCueRows(
          WALK_STATE_TABLE,
          stripCue(stateTableMarkdown, `\`${cue}\``),
          SOUND_CUE_IDS,
          ADDENDUM_006_CUE_ROWS,
        );
        expect(proof.ok).toBe(false);
        expect(proof.errors.join('\n')).toContain(
          `"${row.at}": STATE-TABLE.md does not name cue ${cue} there`,
        );
      });

      it(`FAILS if cue ${cue} is not in the cue list (${row.rule}, ${row.kind} ${row.at})`, () => {
        const ids = new Set(SOUND_CUE_IDS);
        ids.delete(cue);
        const proof = proveCueRows(WALK_STATE_TABLE, stateTableMarkdown, ids, ADDENDUM_006_CUE_ROWS);
        expect(proof.ok).toBe(false);
        expect(proof.errors.join('\n')).toContain(`"${row.at}": cue ${cue} is not in the cue list`);
      });
    }
  }

  it('FAILS if the mechanism row treasury_loose_treasure is renamed away', () => {
    const mutated = cloneTable();
    for (const area of mutated.areas) {
      for (const m of area.mechanisms) {
        if (m.id === 'treasury_loose_treasure') m.id = 'treasury_loose_things';
      }
    }
    const proof = proveCueRows(mutated, stateTableMarkdown, SOUND_CUE_IDS, ADDENDUM_006_CUE_ROWS);
    expect(proof.ok).toBe(false);
    expect(proof.errors.join('\n')).toContain('mechanism "treasury_loose_treasure": the table has no such mechanism');
  });

  it('FAILS if the key room row plays H07 and H14 again where M35 plays in their place', () => {
    const mutated = cloneTable();
    for (const area of mutated.areas) {
      for (const m of area.mechanisms) {
        if (m.id === 'keyroom_spiked_ceiling') {
          expect(m.changes).toContain('(cue M35, in place of H07 and H14;');
          m.changes = m.changes.replace('(cue M35, in place of H07 and H14;', '(cues H07, H14;');
        }
      }
    }
    const proof = proveCueRows(mutated, stateTableMarkdown, SOUND_CUE_IDS, ADDENDUM_006_CUE_ROWS);
    expect(proof.ok).toBe(false);
    const text = proof.errors.join('\n');
    expect(text).toContain('"keyroom_unlocked": the table still plays cue H07 in that area');
    expect(text).toContain('"keyroom_unlocked": the table still plays cue H14 in that area');
  });

  it('FAILS if STATE-TABLE.md plays H07 and H14 again in the key room', () => {
    const old = 'for walker to take back (cue `M35`, in place of `H07` and `H14`). |';
    expect(stateTableMarkdown).toContain(old);
    const brokenMarkdown = stateTableMarkdown.replace(old, 'for walker to take back (cues `H07`, `H14`). |');
    const proof = proveCueRows(WALK_STATE_TABLE, brokenMarkdown, SOUND_CUE_IDS, ADDENDUM_006_CUE_ROWS);
    expect(proof.ok).toBe(false);
    expect(proof.errors.join('\n')).toContain('"keyroom_unlocked": STATE-TABLE.md still plays cue H07 in that area');
  });

  it('FAILS if the words "in place of H07 and H14" leave keyroom_unlocked', () => {
    const mutated = cloneTable();
    const st = allStates(mutated).find((s) => s.id === 'keyroom_unlocked')!;
    st.description = st.description.replace(', in place of H07 and H14', '');
    const proof = proveCueRows(mutated, stateTableMarkdown, SOUND_CUE_IDS, ADDENDUM_006_CUE_ROWS);
    expect(proof.ok).toBe(false);
    expect(proof.errors.join('\n')).toContain('"keyroom_unlocked": the table does not say that cue H07 is replaced there');
  });
});

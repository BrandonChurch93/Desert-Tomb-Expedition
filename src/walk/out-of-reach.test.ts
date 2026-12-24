// Follow-up 7, item 2: three places a thing or the walker cannot be, each as the kit has it.
//  - kit/02-SUBJECT.md line 344: "The known places (`messages.unreachable`): down the shaft under the blade bridge,
//    behind a shut door or a dropped slab, under the sand of the escape."
//  - kit/02-SUBJECT.md line 345: "In the escape a thing that has gone under the rising sand counts as out of reach
//    whatever the depth".
//  - kit/02-SUBJECT.md line 292: "The blade bridge (area 5) | A blade, or a fall from the bridge | The near ledge, at
//    the start of the bridge: [0, -3.5, -55.0]".
//  - kit/02-SUBJECT.md line 79: "The entry slab hangs at z -65.85 and travels 2.2 m down. The far door slab hangs at
//    z -70.15 and travels 2.0 m."
// Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import layout from '../../world/layout.json';
import {
  BRIDGE_SHAFT, KEY_ROOM_SLABS, buildLayoutColliders, fallsIntoBridgeShaft, keyRoomSide, keyRoomSlabCentreY,
  keyRoomSlabStopsWalker, onBridgeDeck, overBridgeShaft,
} from '../scenes/colliders';
import { escapeRoomAtZ } from '../scenes/mechanisms';
import { WalkSimulation } from './simulation';
import { dropHeldLive, liveNumbers, stepLiveTicks } from './live-step';

const live = liveNumbers(config);
const RETURN_TICKS = config.messages.returnSeconds * config.clock.tickHz;
const still = { forward: 0, right: 0, turn: 0, run: false };

function walkAt(x: number, y: number, z: number): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const w = sim.state.walker;
  w.x = x; w.y = y; w.z = z; w.eyeY = y + config.walk.eyeHeightM;
  return sim;
}
function hold(sim: WalkSimulation, id: 'brush' | 'prybar'): void {
  sim.state.tools.inventory[id].location = 'main_hand';
  sim.state.tools.inventory[id].everPickedUp = true;
}
function lay(sim: WalkSimulation, id: 'brush' | 'prybar', at: [number, number, number]): void {
  const t = sim.state.tools.inventory[id];
  t.location = 'ground'; t.everPickedUp = true; t.droppedElapsedS = 0; t.unreachableElapsedS = 0;
  sim.state.tools.positions[id] = at;
}
const wordsFor = (sim: WalkSimulation, id: string) => sim.state.tools.activeMessages.filter((w) => w.thing === id);

describe('the shaft under the blade bridge (kit/02-SUBJECT.md lines 344 and 292; world/layout.json, area 5, "Shaft")', () => {
  it('is where the layout gives it', () => {
    const area = (layout as any).areas.find((a: any) => a.id === '5');
    const shaft = area.solids.find((s: any) => s.name === 'Shaft');
    expect(shaft.kind).toBe('void');
    expect(shaft.centre).toEqual([0.0, -9.5, -59.75]);
    expect(shaft.size).toEqual([5.5, 12.0, 7.5]);
    expect(BRIDGE_SHAFT.minX).toBeCloseTo(-2.75, 9);
    expect(BRIDGE_SHAFT.maxX).toBeCloseTo(2.75, 9);
    expect(BRIDGE_SHAFT.minZ).toBeCloseTo(-63.5, 9);
    expect(BRIDGE_SHAFT.maxZ).toBeCloseTo(-56.0, 9);
    expect(BRIDGE_SHAFT.floorY).toBeCloseTo(-15.5, 9);
    expect(BRIDGE_SHAFT.deckHalfWidthM).toBeCloseTo(0.8, 9);
    expect(overBridgeShaft(0, -55.9)).toBe(false);
    expect(overBridgeShaft(0, -56.1)).toBe(true);
    expect(overBridgeShaft(0, -63.6)).toBe(false);
  });

  it('has a deck only once the bridge is level, only as wide as the bridge, and not where a piece broke away', () => {
    expect(onBridgeDeck(0, -60, 0)).toBe(false);
    expect(onBridgeDeck(0, -60, 0.989)).toBe(false);
    expect(onBridgeDeck(0, -60, 1)).toBe(true);
    expect(onBridgeDeck(0.81, -60, 1)).toBe(false);
    expect(fallsIntoBridgeShaft(0.81, -60, 1)).toBe(true);
    expect(fallsIntoBridgeShaft(0.81, -55, 1)).toBe(false);
    // Two pieces of five gone from the far-ledge end: 3 m of the 7.5 m.
    expect(onBridgeDeck(0, -63.0, 1, 2)).toBe(false);
    expect(onBridgeDeck(0, -60.4, 1, 2)).toBe(true);
  });

  it('a walker who steps off the near ledge with no bridge has fallen and is set back to [0, -3.5, -55.0] (line 292)', () => {
    const sim = walkAt(0.5, -3.5, -55.7);
    const colliders = buildLayoutColliders();
    stepLiveTicks(sim, colliders, live, { ...still, headShift: [0, -0.2] }, 0);
    expect(sim.state.danger.setBackCount).toBe(0);
    expect(sim.state.walker.z).toBeCloseTo(-55.9, 6);
    stepLiveTicks(sim, colliders, live, { ...still, headShift: [0, -0.2] }, 0);
    expect(sim.state.danger.setBackCount).toBe(1);
    expect(sim.state.danger.lastSetBack?.id).toBe('sb_bridge_fall');
    expect([sim.state.walker.x, sim.state.walker.y, sim.state.walker.z]).toEqual([0, -3.5, -55.0]);
  });

  it('a walker on the level bridge stands on it, and falls from its side', () => {
    const sim = walkAt(0, -3.5, -60);
    sim.state.mechanisms.bridgeChainPulled = true;
    sim.state.mechanisms.bridgeSwingProgress = 1;
    const colliders = buildLayoutColliders();
    stepLiveTicks(sim, colliders, live, { ...still, headShift: [0.5, 0] }, 0);
    expect(sim.state.danger.setBackCount).toBe(0);
    expect(sim.state.walker.x).toBeCloseTo(0.5, 6);
    expect(sim.state.walker.y).toBe(-3.5);
    stepLiveTicks(sim, colliders, live, { ...still, headShift: [0.4, 0] }, 0);
    expect(sim.state.danger.setBackCount).toBe(1);
    expect(sim.state.danger.lastSetBack?.id).toBe('sb_bridge_fall');
    expect([sim.state.walker.x, sim.state.walker.y, sim.state.walker.z]).toEqual([0, -3.5, -55.0]);
  });

  it('a thing let go over the shaft is out of reach, gets no words, and is back at its returnsTo after messages.returnSeconds (line 344)', () => {
    const sim = walkAt(0.5, -3.5, -55.7);
    hold(sim, 'brush');
    const colliders = buildLayoutColliders();
    const r = dropHeldLive(sim, colliders, live, { hand: 'main', at: [0.5, -2.6, -56.3] });
    expect(r.action).toBe('drop_unreachable');
    expect(r.detail).toContain('down the shaft under the blade bridge');
    expect(sim.state.tools.inventory.brush.location).toBe('unreachable');
    expect(sim.state.tools.positions.brush[1]).toBeLessThan(-15);
    let words = 0;
    for (let t = 0; t < RETURN_TICKS - 1; t++) { sim.stepOneTick(); words += wordsFor(sim, 'brush').length; }
    expect(sim.state.tools.inventory.brush.location).toBe('unreachable');
    sim.stepOneTick(); sim.stepOneTick();
    words += wordsFor(sim, 'brush').length;
    expect(sim.state.tools.inventory.brush.location).toBe('rides_at');
    expect(words).toBe(0);
  });

  it('a thing let go over the level bridge lies on it, and beside it goes down the shaft', () => {
    const sim = walkAt(0, -3.5, -60);
    sim.state.mechanisms.bridgeSwingProgress = 1;
    hold(sim, 'brush');
    const colliders = buildLayoutColliders();
    expect(dropHeldLive(sim, colliders, live, { hand: 'main', at: [0.3, -2.6, -60.3] }).action).toBe('drop');
    expect(sim.state.tools.inventory.brush.location).toBe('ground');
    hold(sim, 'prybar');
    expect(dropHeldLive(sim, colliders, live, { hand: 'main', at: [0.95, -2.6, -60.3] }).action).toBe('drop_unreachable');
  });
});

describe('a dropped slab of the key room (kit/02-SUBJECT.md lines 79 and 344; world/layout.json, area 6)', () => {
  const [entry, far] = KEY_ROOM_SLABS;

  it('travels as the kit and the layout have it: 2.2 m and 2.0 m, each its own height, down to the floor', () => {
    expect([entry.z, entry.travelM, entry.heightM]).toEqual([-65.85, 2.2, 2.2]);
    expect([far.z, far.travelM, far.heightM]).toEqual([-70.15, 2.0, 2.0]);
    expect(keyRoomSlabCentreY(entry, 0)).toBeCloseTo(-0.2, 9);
    expect(keyRoomSlabCentreY(entry, 1) - entry.heightM / 2).toBeCloseTo(-3.5, 9);
    expect(keyRoomSlabCentreY(far, 1) - far.heightM / 2).toBeCloseTo(-3.5, 9);
    expect(keyRoomSlabStopsWalker(entry, 0, config.walk.eyeHeightM)).toBe(false);
    expect(keyRoomSlabStopsWalker(entry, 1, config.walk.eyeHeightM)).toBe(true);
    expect([keyRoomSide(-64), keyRoomSide(-65.85), keyRoomSide(-67), keyRoomSide(-71)]).toEqual([0, -1, 1, 2]);
  });

  it('the doorway under it stops the walker and a hand; with the slab up both pass', () => {
    for (const progress of [0, 1]) {
      const colliders = buildLayoutColliders();
      const slab = colliders.find((c) => c.areaId === '6' && entry.name.test(c.name))!;
      slab.centre[1] = keyRoomSlabCentreY(entry, progress);
      const sim = walkAt(0, -3.5, -65.0);
      for (let i = 0; i < 20; i++) stepLiveTicks(sim, colliders, live, { ...still, headShift: [0, -0.1] }, 0);
      if (progress === 0) expect(sim.state.walker.z).toBeCloseTo(-67.0, 6);
      else expect(sim.state.walker.z).toBeGreaterThan(-65.85 + 0.15 + 0.19);
      const at = walkAt(0, -3.5, -65.0);
      hold(at, 'brush');
      const r = dropHeldLive(at, colliders, live, { hand: 'main', at: [0, -2.6, -65.85] });
      expect(r.action).toBe(progress === 0 ? 'drop' : 'drop_unreachable');
    }
  });

  it('a thing behind it is out of reach: no words, and back at its returnsTo after messages.returnSeconds', () => {
    const sim = walkAt(-0.6, -3.5, -67.2);
    lay(sim, 'brush', [0, -3.42, -64.5]);
    lay(sim, 'prybar', [0.5, -3.42, -67.5]);
    sim.stepOneTick();
    expect(sim.state.tools.inventory.brush.location).toBe('ground');
    sim.state.mechanisms.keyRoomDoorDropProgress = 1;
    sim.stepOneTick();
    expect(sim.state.tools.inventory.brush.location).toBe('unreachable');
    expect(sim.state.tools.inventory.prybar.location).toBe('ground');
    let words = 0;
    for (let t = 0; t < RETURN_TICKS + 1; t++) { sim.stepOneTick(); words += wordsFor(sim, 'brush').length; }
    expect(words).toBe(0);
    expect(sim.state.tools.inventory.brush.location).toBe('rides_at');
  });
});

describe('under the sand of the escape (kit/02-SUBJECT.md lines 344 and 345)', () => {
  it('names a thing\'s room by the escape\'s own thresholds', () => {
    expect([escapeRoomAtZ(-108), escapeRoomAtZ(-90), escapeRoomAtZ(-67), escapeRoomAtZ(-60), escapeRoomAtZ(-40), escapeRoomAtZ(-10), escapeRoomAtZ(5)])
      .toEqual(['burial', 'gallery', 'keyroom', 'bridge', 'pillars', 'ramp', 'outside']);
  });

  it('a thing under the sand is out of reach whatever the depth: its words go at once, none come, and it comes back', () => {
    const sim = walkAt(0.5, -3.0, -108);
    lay(sim, 'brush', [0, -2.92, -108]);
    for (let t = 0; t < config.messages.dropSeconds * config.clock.tickHz + 2; t++) sim.stepOneTick();
    expect(wordsFor(sim, 'brush').map((w) => w.kind)).toEqual(['dropped_above']);
    const m = sim.state.mechanisms;
    m.escapeActive = true;
    m.escapeFurthestRoom = 'burial';
    m.escapeSandLevelM.burial = 0.1; // 2 cm of sand over the thing
    sim.stepOneTick();
    expect(sim.state.tools.inventory.brush.location).toBe('unreachable');
    expect(wordsFor(sim, 'brush')).toEqual([]);
    let words = 0;
    let back = -1;
    for (let t = 1; t <= RETURN_TICKS + 2 && back < 0; t++) {
      sim.stepOneTick();
      words += wordsFor(sim, 'brush').length;
      if (sim.state.tools.inventory.brush.location === 'rides_at') back = t;
    }
    expect(words).toBe(0);
    expect(back).toBeGreaterThanOrEqual(RETURN_TICKS - 1);
    expect(back).toBeLessThanOrEqual(RETURN_TICKS + 1);
  });

  it('a thing over the sand, and any thing outside the escape, stays where it lies', () => {
    const sim = walkAt(0.5, -3.0, -108);
    lay(sim, 'brush', [0, -2.92, -108]);
    sim.state.mechanisms.escapeSandLevelM.burial = 1.0; // sand numbers without the escape: nothing happens
    sim.stepOneTick();
    expect(sim.state.tools.inventory.brush.location).toBe('ground');
  });
});

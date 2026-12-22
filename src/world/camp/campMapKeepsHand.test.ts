// Ruling 538oc item 2, second part: the map left the hand with no let-go and no word when a tool was taken with
// the other hand full ("the silent map drop"). kit/09 item 11 gives the map no message, so it is not told: it stays.
// Hand-driven play: a fresh walk from the start, the live step's own press and let-go (the desktop keys), no state
// set by hand. The last test is the rule alone, and says so. Code evidence, not a picture.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { INITIAL_TOOL_POSITIONS, pickUpTool } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { campMapInitial, carryCampMap, isCampMapHeld, takeCampMap, type CampMapFields } from './campMap';

const live = liveNumbers(config);
const colliders = buildLayoutColliders() as BoxCollider[];
const say = (line: string): void => console.log(`CAMPMAPHAND ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const STILL = { forward: 0, right: 0, turn: 0, run: false };
const NO_SHAFT = { bridgeSwingProgress: 0, segmentsBroken: 0 };
/** Where the state table has the walker stand to read the map (src/walk/STATE-TABLE.md, `camp_map_read`). */
const READ_STAND: readonly [number, number] = [24.303, 53.293];
const CAMP_TOOLS = ['torch', 'prybar', 'disc'] as const;

/** Turn (the mouse) to face a place and hold W until within `stopM` of it or the ticks run out. */
function walkTo(sim: WalkSimulation, x: number, z: number, stopM: number, maxTicks = 3600): number {
  const w = sim.state.walker;
  let ticks = 0;
  while (Math.hypot(x - w.x, z - w.z) > stopM && ticks < maxTicks) {
    const want = Math.atan2(-(x - w.x), -(z - w.z));
    stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: want - w.yaw }, 1);
    ticks++;
  }
  return ticks;
}

describe('camp map: it leaves the hand only when the player lets it go', () => {
  it('Ruling 538oc item 2: the map taken first stays in the hand while the three tools are taken at the crate; the let-go key lets it go', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const s = sim.state;
    const m = s.mechanisms as typeof s.mechanisms & CampMapFields;
    const w = s.walker;
    const inv = s.tools.inventory;
    const state = (): string => `map ${m.campMapLocation}; ${CAMP_TOOLS.map((id) => `${id} ${inv[id].location}`).join(', ')}`;

    walkTo(sim, READ_STAND[0], READ_STAND[1], 0.05);
    const take = interactLive(sim, live);
    expect(take.action).toBe('pickup_map');
    expect(m.campMapLocation).toBe('main_hand');

    // To the open crate with the map in the hand; the key three times, half a second apart. No let-go is pressed.
    walkTo(sim, INITIAL_TOOL_POSITIONS.prybar[0], INITIAL_TOOL_POSITIONS.prybar[2], 1.0);
    const lines: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = interactLive(sim, live);
      stepLiveTicks(sim, colliders, live, STILL, 30);
      lines.push(`press ${i + 1}: ${r.action} (${r.detail}) -> ${state()}`);
      expect(r.action, lines.join(' | ')).toBe('pickup');
      expect(isCampMapHeld(m), `the map left the hand with no let-go: ${lines.join(' | ')}`).toBe(true);
      expect(Math.hypot(m.campMapPosition[0] - w.x, m.campMapPosition[2] - w.z)).toBeLessThan(0.6);
    }
    say(lines.join(' | '));
    // The three tools are with him: the torch in a hand, the two that can ride on the belt and in the satchel.
    expect(inv.torch.location).toBe('other_hand');
    expect([inv.prybar.location, inv.disc.location]).toEqual(['rides_at', 'rides_at']);
    expect(m.campMapLocation).toBe('main_hand');
    expect(s.events.some((e) => e.detail.startsWith('camp_tools_taken'))).toBe(true);

    // The camp goes on as before with the map in the hand: the torch is lit at the lamp from the reading place.
    walkTo(sim, READ_STAND[0], READ_STAND[1], 0.05);
    const lit = interactLive(sim, live);
    expect(lit.action).toBe('light_torch');
    expect(inv.torch.lit).toBe(true);
    expect(m.campMapLocation).toBe('main_hand');

    // Out on the sand the let-go key lets the map go, and only then; the next let-go is a tool's.
    walkTo(sim, 27.5, 57.0, 0.1);
    stepLiveTicks(sim, colliders, live, STILL, 60);
    expect(m.campMapLocation).toBe('main_hand');
    const drop = dropHeldLive(sim, colliders, live);
    say(`lamp: ${lit.action}; carried to (${f3(w.x)}, ${f3(w.z)}); let-go key: ${drop.action} (${drop.detail}); ${state()}; map at (${f3(m.campMapPosition[0])}, ${f3(m.campMapPosition[1])}, ${f3(m.campMapPosition[2])}), ${f3(Math.hypot(m.campMapPosition[0] - w.x, m.campMapPosition[2] - w.z))} m from him`);
    expect([drop.action, drop.detail]).toEqual(['drop', 'Dropped map']);
    expect(m.campMapLocation).toBe('ground');
    expect(Math.hypot(m.campMapPosition[0] - w.x, m.campMapPosition[2] - w.z)).toBeCloseTo(0.75, 2);
    expect(inv.torch.location).toBe('other_hand');
    const texts = [...s.tools.activeMessages, ...s.tools.doorSealMessages].map((p) => p.text);
    expect(texts.filter((t) => /map/i.test(t))).toEqual([]); // kit/09 item 11: the map gets no message
  });

  it('the rule alone: a tool that comes into the map\'s hand goes to ride, or sends the other hand\'s tool to ride; only two things that cannot ride put the map down', () => {
    const w = { x: 30, y: -1.2, z: 60, yaw: 1.1 };
    // torch in the other hand, then a tool that can ride comes into the map's hand: that tool rides, the map stays
    let tools = new WalkSimulation(config.seed, config.clock.tickHz).state.tools;
    let m: CampMapFields = { campMapRead: false, ...campMapInitial() };
    pickUpTool(tools, 'torch');
    expect(takeCampMap(tools, m, w, live.eyeHeightM)).toBe('main');
    pickUpTool(tools, 'disc');
    expect(tools.inventory.disc.location).toBe('main_hand');
    carryCampMap(tools, m, w, live.eyeHeightM, colliders, NO_SHAFT);
    expect([m.campMapLocation, tools.inventory.disc.location, tools.inventory.torch.location]).toEqual(['main_hand', 'rides_at', 'other_hand']);

    // pry bar in the main hand, the map in the other, then the torch (it cannot ride) comes into the map's hand:
    // the pry bar rides and the map takes its hand
    tools = new WalkSimulation(config.seed, config.clock.tickHz).state.tools;
    m = { campMapRead: false, ...campMapInitial() };
    pickUpTool(tools, 'prybar');
    expect(takeCampMap(tools, m, w, live.eyeHeightM)).toBe('other');
    pickUpTool(tools, 'torch');
    carryCampMap(tools, m, w, live.eyeHeightM, colliders, NO_SHAFT);
    expect([m.campMapLocation, tools.inventory.prybar.location, tools.inventory.torch.location]).toEqual(['main_hand', 'rides_at', 'other_hand']);

    // the torch and the mask: neither can ride, both are needed and the map is not; the map is put down (known limit)
    tools = new WalkSimulation(config.seed, config.clock.tickHz).state.tools;
    m = { campMapRead: false, ...campMapInitial() };
    pickUpTool(tools, 'torch');
    expect(takeCampMap(tools, m, w, live.eyeHeightM)).toBe('main');
    pickUpTool(tools, 'mask');
    carryCampMap(tools, m, w, live.eyeHeightM, colliders, NO_SHAFT);
    expect([m.campMapLocation, tools.inventory.mask.location, tools.inventory.torch.location]).toEqual(['ground', 'main_hand', 'other_hand']);
  });
});

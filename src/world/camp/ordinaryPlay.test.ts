// Restart of Dec 21: the dig camp's mechanics in ordinary play, as far as code can say it. A fresh walk (no state set
// by hand): the walker starts where the game starts him, moves only by the live step's own inputs (the mouse's turn
// and W) and acts only by the press (interactLive). What each press answers is printed and held.
// Code evidence, not a picture: nothing here says how any of it looks.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveInteractionPrompts, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { INITIAL_TOOL_POSITIONS } from '../../hands/tools';
import { CAMP_CLOSED_CRATES, CAMP_MAP_TABLE } from './spec';

const live = liveNumbers(config);
const colliders = buildLayoutColliders();
const say = (line: string): void => console.log(`CAMP ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const GO = { forward: 1, right: 0, turn: 0, run: false };

/** Turn (the mouse) to face a place and hold W until within `stopM` of it or stopped; returns the ticks walked. */
function walkTo(sim: WalkSimulation, x: number, z: number, stopM: number, maxTicks = 3600): number {
  const w = sim.state.walker;
  let ticks = 0;
  while (Math.hypot(x - w.x, z - w.z) > stopM && ticks < maxTicks) {
    const want = Math.atan2(-(x - w.x), -(z - w.z));
    stepLiveTicks(sim, colliders as BoxCollider[], live, { ...GO, yawDelta: want - w.yaw }, 1);
    ticks++;
  }
  return ticks;
}

describe('dig camp, ordinary play from the start: what each press does', () => {
  it('the three tools are taken from the open crate and the torch is lit at the lamp; what the map and the closed crates answer is printed', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const s = sim.state;
    const w = s.walker;
    say(`start: state ${s.stateId}, area ${s.areaId}, walker (${f3(w.x)}, ${f3(w.y)}, ${f3(w.z)}); tools: ${Object.entries(s.tools.inventory).map(([k, v]) => `${k} ${v.location}`).join(', ')}`);
    expect(s.areaId).toBe('1');
    // a press where he starts
    const first = interactLive(sim, live);
    say(`press at the start, ${f3(Math.hypot(INITIAL_TOOL_POSITIONS.torch[0] - w.x, INITIAL_TOOL_POSITIONS.torch[2] - w.z))} m from the torch in the crate: ${first.action} (${first.detail})`);

    const fresh = new WalkSimulation(config.seed, config.clock.tickHz);
    const t = fresh.state;
    const crate = INITIAL_TOOL_POSITIONS.prybar;
    const toCrate = walkTo(fresh, crate[0], crate[2], 1.0);
    say(`walked to the open crate in ${toCrate} ticks, stands (${f3(t.walker.x)}, ${f3(t.walker.z)})`);
    const taken: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = interactLive(fresh, live);
      taken.push(`${r.action}: ${r.detail}`);
      stepLiveTicks(fresh, colliders as BoxCollider[], live, { forward: 0, right: 0, turn: 0, run: false }, 30);
    }
    say(`three presses at the crate: ${taken.join('; ')}; then: ${(['torch', 'prybar', 'disc'] as const).map((k) => `${k} ${t.tools.inventory[k].location}`).join(', ')}; messages shown: ${t.tools.activeMessages.length}`);
    for (const k of ['torch', 'prybar', 'disc'] as const) expect(t.tools.inventory[k].everPickedUp).toBe(true);

    // the lamp on the map table
    const toLamp = walkTo(fresh, 24.36, 52.154, 1.2);
    const prompts = liveInteractionPrompts(t, live.eyeHeightM).map((p) => p.text);
    const lit = interactLive(fresh, live);
    say(`walked to the lamp in ${toLamp} ticks, stands (${f3(t.walker.x)}, ${f3(t.walker.z)}); prompts: ${JSON.stringify(prompts)}; press: ${lit.action}; torch lit: ${t.tools.inventory.torch.lit}`);
    expect(t.tools.inventory.torch.lit).toBe(true);

    // the map on the table: a press with the torch lit and nothing else in reach
    const table = CAMP_MAP_TABLE.centre;
    walkTo(fresh, table[0], table[2], 1.0);
    const map = interactLive(fresh, live);
    say(`press at the map table (${f3(Math.hypot(table[0] - t.walker.x, table[2] - t.walker.z))} m from its middle): ${map.action} (${map.detail}); campMapRead ${t.mechanisms.campMapRead}`);

    // the closed crates, pry bar in hand
    const answers: string[] = [];
    for (const c of CAMP_CLOSED_CRATES) {
      const ticks = walkTo(fresh, c.centre[0], c.centre[2], 1.1);
      const r = interactLive(fresh, live);
      answers.push(`${c.id} (${ticks} ticks, ${f3(Math.hypot(c.centre[0] - t.walker.x, c.centre[2] - t.walker.z))} m): ${r.action}`);
    }
    say(`presses at the closed crates, pry bar ${t.tools.inventory.prybar.location}: ${answers.join('; ')}; campClosedCratesOpened ${t.mechanisms.campClosedCratesOpened}`);
    say(`state at the end: ${t.stateId}, area ${t.areaId}`);
  });
});

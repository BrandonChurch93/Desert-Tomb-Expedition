// A take is a preset, a seed and a list of inputs, run through once without drawing, with what every drawn thing
// needs at every tick written down (kit/05-ARCHITECTURE.md, Determinism). Frames are drawn from the take alone.
import { sha256Text } from '../core/sha256';
import { Simulation, type Arena, type Input, type WorldState } from '../walk/state';

export interface Take {
  format: 'dte-take';
  version: 1;
  preset: string;
  seed: number;
  tickHz: number;
  /** How many ticks the take runs. It holds ticks + 1 rows: the state before the first tick and after each. */
  ticks: number;
  inputs: Input[];
  /** One row a tick: [x, z, floorY, yaw, pitch] of the walker. */
  walker: number[][];
  /** For each fire, the tick it was lit at, or -1 if it is never lit in the take. */
  fires: number[];
  /** The take's sound events. Phase 0 has no sound, so this is empty: nothing is made up. */
  events: { tick: number; cue: string; at: [number, number, number] }[];
}

export function makeTake(preset: string, initial: WorldState, arena: Arena, inputs: readonly Input[], ticks: number): Take {
  const sim = new Simulation(initial, arena);
  const sorted = inputs.map((i) => ({ ...i })).sort((a, b) => a.tick - b.tick);
  sim.addInputs(sorted);
  const walker: number[][] = [];
  const row = (s: WorldState) => [s.walker.x, s.walker.z, s.walker.floorY, s.walker.yaw, s.walker.pitch];
  walker.push(row(sim.state));
  for (let t = 0; t < ticks; t++) { sim.step(1); walker.push(row(sim.state)); }
  return { format: 'dte-take', version: 1, preset, seed: initial.seed, tickHz: arena.tickHz, ticks, inputs: sorted, walker, fires: sim.state.fires.slice(), events: [] };
}

/** The take as a file: one fixed text for one take. */
export function serializeTake(take: Take): string { return JSON.stringify(take) + '\n'; }
export function takeHash(take: Take): string { return sha256Text(serializeTake(take)); }

export function parseTake(text: string | Take): Take {
  const t: Take = typeof text === 'string' ? JSON.parse(text) : text;
  if (!t || t.format !== 'dte-take' || t.version !== 1) throw new Error('not a take of this build (format dte-take, version 1)');
  if (!Array.isArray(t.walker) || t.walker.length !== t.ticks + 1) throw new Error(`the take holds ${Array.isArray(t.walker) ? t.walker.length : 0} rows; ${t.ticks + 1} are needed for ${t.ticks} ticks`);
  return t;
}

/** What a frame is drawn from: the walker and the fires at a tick of the take (a fraction of a tick blends two rows). */
export interface Moment { time: number; x: number; z: number; floorY: number; yaw: number; pitch: number; fires: number[] }
export function momentAt(take: Take, time: number): Moment {
  const t = Math.min(Math.max(time, 0), take.ticks);
  const i = Math.min(Math.floor(t), take.ticks);
  const j = Math.min(i + 1, take.ticks);
  const f = t - i;
  const a = take.walker[i], b = take.walker[j];
  const mix = (k: number) => a[k] + (b[k] - a[k]) * f;
  return { time, x: mix(0), z: mix(1), floorY: mix(2), yaw: mix(3), pitch: mix(4), fires: take.fires };
}

// The state of the walk and its step (kit/05-ARCHITECTURE.md, The state).
// Phase 0 holds what the scaffold needs: the walker, the head's turn, which fires are lit, and the controls held.
// The state changes only at a tick, from the seed and the inputs of that tick. No drawing, no wall clock.

/** One input, given at its tick number. Controls (move, run, turn) hold until another input changes them. */
export interface Input {
  tick: number;
  /** [forward, right], each from -1 to 1: the move asked for. */
  move?: [number, number];
  run?: boolean;
  /** From -1 (left) to 1 (right): smooth turning, as a fraction of walk.turn.smoothDegreesPerSecond. */
  turn?: number;
  /** The head's yaw and pitch in radians, set outright (a mouse or a headset gives these). */
  yaw?: number;
  pitch?: number;
  /** Fires lit at this tick, by index. In Phase 0 this is a test input: the torch's touch is built later. */
  light?: number[];
}

export interface WorldState {
  tick: number;
  seed: number;
  preset: string;
  walker: { x: number; z: number; floorY: number; yaw: number; pitch: number };
  controls: { move: [number, number]; run: boolean; turn: number };
  /** For each fire, the tick it was lit at, or -1 while it is unlit. */
  fires: number[];
}

/** What the step needs to know of the place and of the config. */
export interface Arena {
  tickHz: number;
  walkSpeedMps: number;
  runSpeedMps: number;
  smoothDegreesPerSecond: number;
  bodyWidthM: number;
  /** The allowed floor, as a box in x and z (the walker's round body stays inside it). */
  floor: { minX: number; maxX: number; minZ: number; maxZ: number; y: number };
  fireCount: number;
}

export function cloneState(s: WorldState): WorldState {
  return { tick: s.tick, seed: s.seed, preset: s.preset, walker: { ...s.walker }, controls: { move: [s.controls.move[0], s.controls.move[1]], run: s.controls.run, turn: s.controls.turn }, fires: s.fires.slice() };
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** Steps the state by one tick, in place. `inputs` are the inputs whose tick is the state's tick. */
export function stepState(s: WorldState, inputs: readonly Input[], arena: Arena): void {
  for (const i of inputs) {
    if (i.move) s.controls.move = [clamp(i.move[0], -1, 1), clamp(i.move[1], -1, 1)];
    if (typeof i.run === 'boolean') s.controls.run = i.run;
    if (typeof i.turn === 'number') s.controls.turn = clamp(i.turn, -1, 1);
    if (typeof i.yaw === 'number') s.walker.yaw = i.yaw;
    if (typeof i.pitch === 'number') s.walker.pitch = clamp(i.pitch, -1.5, 1.5);
    if (i.light) for (const f of i.light) if (Number.isInteger(f) && f >= 0 && f < arena.fireCount && s.fires[f] < 0) s.fires[f] = s.tick;
  }
  const dt = 1 / arena.tickHz;
  s.walker.yaw -= s.controls.turn * ((arena.smoothDegreesPerSecond * Math.PI) / 180) * dt;
  const speed = s.controls.run ? arena.runSpeedMps : arena.walkSpeedMps;
  const [fwd, right] = s.controls.move;
  if (fwd !== 0 || right !== 0) {
    const sin = Math.sin(s.walker.yaw), cos = Math.cos(s.walker.yaw);
    // yaw 0 faces -z (into the site); +x is the walker's right.
    const dx = (-sin * fwd + cos * right) * speed * dt;
    const dz = (-cos * fwd - sin * right) * speed * dt;
    const r = arena.bodyWidthM / 2;
    s.walker.x = clamp(s.walker.x + dx, arena.floor.minX + r, arena.floor.maxX - r);
    s.walker.z = clamp(s.walker.z + dz, arena.floor.minZ + r, arena.floor.maxZ - r);
  }
  s.tick += 1;
}

/** A state stepped from a list of inputs. The same seed and inputs give the same state at every tick. */
export class Simulation {
  state: WorldState;
  readonly arena: Arena;
  private byTick = new Map<number, Input[]>();
  constructor(initial: WorldState, arena: Arena) { this.state = cloneState(initial); this.arena = arena; }
  /** Adds inputs, each at its tick number. An input for a tick already past is refused. */
  addInputs(list: readonly Input[]): void {
    for (const i of list) {
      if (!Number.isInteger(i.tick) || i.tick < this.state.tick) throw new Error(`input at tick ${i.tick} cannot be run: the state is at tick ${this.state.tick}`);
      const at = this.byTick.get(i.tick);
      if (at) at.push(i); else this.byTick.set(i.tick, [i]);
    }
  }
  step(ticks: number): void {
    for (let n = 0; n < ticks; n++) {
      const at = this.byTick.get(this.state.tick) ?? [];
      this.byTick.delete(this.state.tick);
      stepState(this.state, at, this.arena);
    }
  }
  snapshot(): WorldState { return cloneState(this.state); }
}

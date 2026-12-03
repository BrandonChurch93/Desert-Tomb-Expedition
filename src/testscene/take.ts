// The preset, the one fixed view and the one short take of the heavy test scene.
// They are defined here, in the test scene's own folder, not in the config: nothing here ships.
import type { Arena, Input, WorldState } from '../walk/state';
import type { Moment } from '../capture/take';
import type { Hall } from './hall';

export const HEAVY_PRESET = 'heavy-test';
export const HEAVY_VIEW = 'heavy-test.fixed';
export const HEAVY_TAKE = 'heavy-test.walk';

export function heavyArena(config: any, hall: Hall): Arena {
  return {
    tickHz: config.clock.tickHz,
    walkSpeedMps: config.walk.walkSpeedMps,
    runSpeedMps: config.walk.runSpeedMps,
    smoothDegreesPerSecond: config.walk.turn.smoothDegreesPerSecond,
    bodyWidthM: config.walk.bodyWidthM,
    floor: { minX: hall.min[0], maxX: hall.max[0], minZ: hall.min[2], maxZ: hall.max[2], y: hall.floorY },
    fireCount: hall.fires.length,
  };
}

/** The start of the preset: the walker just inside the door from the key room, facing down the hall, no fire lit. */
export function heavyInitial(config: any, hall: Hall, seed: number): WorldState {
  return {
    tick: 0, seed, preset: HEAVY_PRESET,
    walker: { x: 0, z: hall.max[2] - 0.8, floorY: hall.floorY, yaw: 0, pitch: -0.05 },
    controls: { move: [0, 0], run: false, turn: 0 },
    fires: hall.fires.map(() => -1),
  };
}

/** The short take: a walk down the hall while the fires come up one at a time, one every half second. */
export function heavyWalkInputs(config: any, hall: Hall): { inputs: Input[]; ticks: number } {
  const hz = config.clock.tickHz;
  const gap = hz / 2;
  const inputs: Input[] = [{ tick: 0, move: [1, 0] }];
  hall.fires.forEach((_, i) => inputs.push({ tick: Math.round(hz / 4) + i * gap, light: [i] }));
  const ticks = Math.round(hz / 4) + hall.fires.length * gap + hz;
  inputs.push({ tick: ticks - 1, move: [0, 0] });
  return { inputs, ticks };
}

/** The one fixed view: from the door, down the hall, every fire long lit. The heaviest state of the scene. */
export function heavyViewMoment(_config: any, hall: Hall): Moment {
  return { time: 0, x: 0, z: hall.max[2] - 1.0, floorY: hall.floorY, yaw: 0, pitch: -0.06, fires: hall.fires.map(() => -100000) };
}

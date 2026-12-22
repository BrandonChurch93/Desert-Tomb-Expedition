import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import config from '../../config/showcase.json';
import { BlockoutSceneCore } from './blockoutCore';
import { WalkSimulation } from '../walk/simulation';

const ROOT = resolve(__dirname, '../..');

describe('Ruling 538ql — walker-position forwarder', () => {
  it('forwards setWalkerPosition and syncFromWalkState walker coordinates to pillarsUnit', () => {
    const scene = new BlockoutSceneCore(1, 'rough', true);
    try {
      // Safe no-op before pillarsUnit is loaded
      expect(() => scene.setWalkerPosition(0, 0, 50)).not.toThrow();

      const spy = vi.fn();
      const noop = (): void => {};
      (scene as unknown as { pillarsUnit: Record<string, unknown> }).pillarsUnit = {
        setWalkerPosition: spy,
        setTroughsLit: noop,
        setTroughFireProgress: noop,
        setBeamActive: noop,
        setBeamLegs: noop,
        setFarDoorOpen: noop,
        setMirrorAngle: noop,
        setEscapeNight: noop,
        setSmallScorpionsScattered: noop,
        update: noop,
      };

      scene.setWalkerPosition(0.25, -2.95, -24.5);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenLastCalledWith(0.25, -2.95, -24.5);

      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.walker.x = -0.4;
      sim.state.walker.y = -2.95;
      sim.state.walker.z = -31.2;
      scene.syncFromWalkState(sim.state);
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy).toHaveBeenLastCalledWith(-0.4, -2.95, -31.2);
    } finally {
      scene.dispose();
    }
  });

  it('wires the 1-line live walker-position forwarder in src/core/engine.ts next to escapeUnit.setEyePosition', () => {
    const src = readFileSync(resolve(ROOT, 'src/core/engine.ts'), 'utf8');
    expect(src).toContain('this.blockout.setWalkerPosition(s.walker.x, s.walker.y, s.walker.z);');
  });
});

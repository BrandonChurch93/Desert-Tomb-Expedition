import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Engine } from './engine';

const config = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);

function makeFakeEngine(mode: string) {
  const engine = new Engine(config, { mode, scene: 'blockout', seed: config.seed, preset: 'capture', tier: 'rough' });
  const compile = vi.fn();
  const disposeRenderer = vi.fn();
  const groupA = new THREE.Group();
  groupA.visible = false;
  const groupB = new THREE.Group();
  groupB.visible = false;
  (engine as any).renderer = { compile, dispose: disposeRenderer };
  (engine as any).blockout = {
    areas: new Map([
      ['3', { group: groupA }],
      ['4', { group: groupB }],
    ]),
  };
  (engine as any).deferredWarmupAreaIds = ['3', '4'];
  return { engine, compile, disposeRenderer, groupA, groupB };
}

describe('Engine background room warm-up', () => {
  it('never schedules or compiles in non-live modes (capture, probe, autopilot, film, review)', () => {
    vi.useFakeTimers();
    try {
      for (const mode of ['capture', 'probe', 'autopilot', 'film', 'review']) {
        const { engine, compile } = makeFakeEngine(mode);
        (engine as any).scheduleBackgroundWarmup(10);
        vi.advanceTimersByTime(500);
        expect(compile).not.toHaveBeenCalled();
        expect(engine.warmupPending()).toBe(2);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('compiles queued rooms one-by-one in live mode, restores visibility, and stops when empty', () => {
    vi.useFakeTimers();
    try {
      const { engine, compile, groupA, groupB } = makeFakeEngine('live');
      const seenVisible: boolean[] = [];
      compile.mockImplementation((obj: THREE.Object3D) => {
        seenVisible.push(obj.visible);
      });
      (engine as any).scheduleBackgroundWarmup(120);
      expect(compile).not.toHaveBeenCalled();

      vi.advanceTimersByTime(120);
      expect(compile).toHaveBeenCalledTimes(1);
      expect(seenVisible[0]).toBe(true);
      expect(groupA.visible).toBe(false);
      expect(engine.warmupPending()).toBe(1);

      vi.advanceTimersByTime(60);
      expect(compile).toHaveBeenCalledTimes(2);
      expect(seenVisible[1]).toBe(true);
      expect(groupB.visible).toBe(false);
      expect(engine.warmupPending()).toBe(0);

      vi.advanceTimersByTime(1000);
      expect(compile).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('clears the pending timer and queue on dispose() so no compile fires afterward', () => {
    vi.useFakeTimers();
    try {
      const { engine, compile, disposeRenderer } = makeFakeEngine('live');
      (engine as any).scheduleBackgroundWarmup(120);
      expect((engine as any).warmupTimer).not.toBeNull();

      engine.dispose();
      expect((engine as any).warmupTimer).toBeNull();
      expect(engine.warmupPending()).toBe(0);
      expect(disposeRenderer).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(500);
      expect(compile).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});

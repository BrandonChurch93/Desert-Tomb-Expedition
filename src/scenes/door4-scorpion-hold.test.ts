import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BlockoutScene, DOOR_HOLD_SPECS } from './blockout';
import { WalkSimulation } from '../walk/simulation';

const showcaseConfig = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));

type Internal = {
  deferredGroups: Map<string, { status: { ready: boolean; triggered: boolean } }>;
  triggerGroupById: (id: string, z: number | null) => Promise<void>;
  activeDoorHold: { spec: { id: string } } | null;
  keyroomUnit: unknown;
};

const setReady = (internal: Internal, ids: readonly string[], ready = true): void => {
  for (const id of ids) internal.deferredGroups.get(id)!.status.ready = ready;
};

describe('Ruling 538pb item 1 (538py) — door 4 holds for the scorpion too', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('door 4 requires gallery_scorpion, and door 5 still does', () => {
    const door4 = DOOR_HOLD_SPECS.find((d) => d.id === 'door4_gallery_south')!;
    const door5 = DOOR_HOLD_SPECS.find((d) => d.id === 'door5_burial_seal')!;
    expect(door4.requiredGroups).toEqual(['gallery_hall', 'gallery_kings_near', 'gallery_kings_far', 'gallery_scorpion']);
    expect(door5.requiredGroups).toEqual(['gallery_scorpion', 'burial']);
  });

  it('door 4 stays shut and solid while only the scorpion is not ready, and opens when it is', () => {
    const scene = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      const internal = scene as unknown as Internal;
      const triggered: string[] = [];
      internal.triggerGroupById = (id: string) => {
        triggered.push(id);
        return Promise.resolve();
      };
      const setDoorDrop = vi.fn();
      internal.keyroomUnit = {
        setCeilingHeight: vi.fn(),
        setDoorDrop,
        setKeyTaken: vi.fn(),
        setTorchesLit: vi.fn(),
        update: vi.fn(),
        dispose: vi.fn(),
      };

      // The hall and every king are ready; the scorpion is not.
      setReady(internal, ['gallery_hall', 'gallery_kings_near', 'gallery_kings_far']);
      setReady(internal, ['gallery_scorpion'], false);

      // Solid: a step through the door is put back at the door, and the door asks for the scorpion.
      expect(scene.clampWalkerZForDoorHolds(-69.3, -69.9, 350)).toBe(-69.6);
      expect(triggered).toContain('gallery_scorpion');
      expect(internal.activeDoorHold?.spec.id).toBe('door4_gallery_south');
      for (let i = 0; i < 120; i++) expect(scene.clampWalkerZForDoorHolds(-69.6, -69.9, 16.67)).toBe(-69.6);

      // Shut: the Key Room's exit slab stays down (exit = 1) although the entry door is open.
      const sim = new WalkSimulation(showcaseConfig.seed);
      sim.state.elapsedSeconds = 10.0;
      sim.state.mechanisms.keyRoomDoorDropProgress = 0;
      scene.syncFromWalkState(sim.state);
      expect(setDoorDrop).toHaveBeenLastCalledWith(0, 1);

      // The scorpion is ready: the walker gets by and the hold is over.
      setReady(internal, ['gallery_scorpion']);
      expect(scene.clampWalkerZForDoorHolds(-69.6, -69.9, 16.67)).toBe(-69.9);
      expect(internal.activeDoorHold).toBeNull();
    } finally {
      scene.dispose();
    }
  });

  it('a walker in the Hall of Pillars sets the scorpion download off in the same step as the hall, before the near kings', () => {
    const scene = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      const internal = scene as unknown as Internal;
      const triggered: string[] = [];
      internal.triggerGroupById = (id: string) => {
        triggered.push(id);
        return Promise.resolve();
      };
      setReady(internal, ['camp_extras', 'ramp_corridors', 'pillars_treasury', 'bridge_keyroom']);
      // North of the Hall of Pillars' arch nothing of the gallery is asked for by position.
      scene.ensureUnitsForZ(-17.5);
      for (const id of ['gallery_hall', 'gallery_kings_near', 'gallery_scorpion']) expect(triggered).not.toContain(id);
      scene.ensureUnitsForZ(-18.5);
      // The hall is not ready yet and the scorpion has been asked for all the same, in the same call.
      expect(internal.deferredGroups.get('gallery_hall')!.status.ready).toBe(false);
      expect(triggered).toContain('gallery_hall');
      expect(triggered).toContain('gallery_scorpion');
      // The near kings keep their own rule (after the hall); nothing behind door 5 is pulled forward.
      expect(triggered).not.toContain('gallery_kings_near');
      expect(triggered).not.toContain('burial');
      expect(triggered).not.toContain('gallery_kings_far');
      // No door before door 4 is ready: the scorpion is not asked for ahead of an earlier door's files.
      triggered.length = 0;
      setReady(internal, ['bridge_keyroom'], false);
      scene.ensureUnitsForZ(-18.5);
      expect(triggered).not.toContain('gallery_scorpion');
      expect(triggered).not.toContain('gallery_hall');
    } finally {
      scene.dispose();
    }
  });

  it('the page\'s own loading order starts the scorpion in the same step as the hall and the near kings', async () => {
    const scene = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    vi.useFakeTimers();
    vi.stubGlobal('window', {});
    try {
      const internal = scene as unknown as Internal;
      const steps: string[] = [];
      const open = new Map<string, () => void>();
      internal.triggerGroupById = (id: string) => {
        steps.push(id);
        return new Promise<void>((resolve) => open.set(id, resolve));
      };
      const finish = async (id: string): Promise<void> => {
        steps.push(`${id} ready`);
        open.get(id)!();
        await vi.advanceTimersByTimeAsync(0);
      };
      scene.startPrefetchChain();
      await vi.advanceTimersByTimeAsync(2200);
      await finish('ramp_corridors');
      await vi.advanceTimersByTimeAsync(6000);
      await finish('pillars_treasury');
      // The bridge and Key Room get their 3 s head start; then the gallery's parts start, all in one step.
      await vi.advanceTimersByTimeAsync(3000);
      expect(steps).toEqual([
        'ramp_corridors',
        'ramp_corridors ready',
        'pillars_treasury',
        'pillars_treasury ready',
        'bridge_keyroom',
        'gallery_hall',
        'gallery_kings_near',
        'gallery_scorpion',
      ]);
      // The burial waits for them, as before; the far kings stay last.
      await finish('bridge_keyroom');
      await finish('gallery_hall');
      await finish('gallery_kings_near');
      expect(steps).not.toContain('burial');
      await finish('gallery_scorpion');
      expect(steps[steps.length - 1]).toBe('burial');
      await finish('burial');
      await finish('escape');
      expect(steps[steps.length - 1]).toBe('gallery_kings_far');
      // The scorpion is asked for once.
      expect(steps.filter((s) => s === 'gallery_scorpion')).toHaveLength(1);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      scene.dispose();
    }
  });
});

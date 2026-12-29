import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BlockoutScene, DOOR_HOLD_SPECS } from './blockout';
import { WalkSimulation } from '../walk/simulation';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);

describe('Lead Rulings 538jl / 538kh — Door 4 holds for gallery_kings_far and eases slab release', () => {
  it('holds walker, shows hold cue, keeps exit slab shut (1) while not ready, eases reopen at normal rate, keeps trap unchanged, and adds 0 escape-return hold ticks', () => {
    const spec = DOOR_HOLD_SPECS.find((d) => d.id === 'door4_gallery_south');
    expect(spec).toBeDefined();
    // Ruling 538pb item 1 (538py): the scorpion is on door 4's list too (its own test: door4-scorpion-hold.test.ts).
    expect(spec!.requiredGroups).toEqual(['gallery_hall', 'gallery_kings_near', 'gallery_kings_far', 'gallery_scorpion']);

    const scene = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      const internal = scene as unknown as {
        deferredGroups: Map<string, { status: { ready: boolean; readyAtMs: number | null } }>;
        triggerGroupById: (id: string, z: number | null) => Promise<void>;
        activeDoorHold: { spec: { id: string }; elapsedMs: number } | null;
        doorHoldCueSprite: {
          visible: boolean;
          position: { x: number; y: number; z: number };
          renderOrder: number;
          material: { depthTest: boolean };
        } | null;
        doorHoldDustPoints: {
          visible: boolean;
          geometry: { getAttribute: (name: string) => { array: Float32Array; count: number } };
        } | null;
        keyroomUnit: {
          setCeilingHeight: (y: number) => void;
          setDoorDrop: (entry: number, exit: number) => void;
          setKeyTaken: (taken: boolean) => void;
          setTorchesLit: (lit: boolean) => void;
          update: (t: number) => void;
          dispose: () => void;
        } | null;
      };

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

      // Near kings & hall are ready, but far kings are still upgrading
      internal.deferredGroups.get('gallery_hall')!.status.ready = true;
      internal.deferredGroups.get('gallery_kings_near')!.status.ready = true;
      // The scorpion is ready here, so this test stays the far kings' own hold.
      internal.deferredGroups.get('gallery_scorpion')!.status.ready = true;
      internal.deferredGroups.get('gallery_kings_far')!.status.ready = false;

      const heldZ = scene.clampWalkerZForDoorHolds(-69.3, -69.9, 350);
      expect(heldZ).toBe(-69.6);
      expect(triggered).toContain('gallery_kings_far');
      expect(internal.activeDoorHold?.spec.id).toBe('door4_gallery_south');
      expect(internal.doorHoldCueSprite?.visible).toBe(true);
      // Cue and falling lintel dust must render in front of the closed Key Room exit slab (z = -70.15)
      expect(internal.doorHoldCueSprite!.position.z).toBeCloseTo(-70.02, 4);
      expect(internal.doorHoldCueSprite!.position.z).toBeGreaterThan(-70.15);
      expect(internal.doorHoldCueSprite!.renderOrder).toBe(20);
      expect(internal.doorHoldCueSprite!.material.depthTest).toBe(false);
      expect(internal.doorHoldDustPoints?.visible).toBe(true);
      const dustAttr = internal.doorHoldDustPoints!.geometry.getAttribute('position');
      for (let i = 0; i < dustAttr.count; i++) {
        expect(dustAttr.array[i * 3 + 2]).toBeGreaterThan(-70.15);
      }
      const stat = scene.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south');
      expect(stat?.holdTicks).toBe(1);

      // Physical Door 4 exit slab stays shut (exit = 1) while gallery_kings_far is unready,
      // even when the Key Room is unlocked and the entry door is open (keyRoomDoorDropProgress = 0)
      const sim = new WalkSimulation(showcaseConfig.seed);
      sim.state.elapsedSeconds = 10.0;
      sim.state.mechanisms.keyRoomDoorsLockedOpen = true;
      sim.state.mechanisms.keyRoomDoorDropProgress = 0;
      scene.syncFromWalkState(sim.state);
      expect(setDoorDrop).toHaveBeenLastCalledWith(0, 1);

      // Once gallery_kings_far finishes, walker releases and cue clears
      internal.deferredGroups.get('gallery_kings_far')!.status.ready = true;
      const releasedZ = scene.clampWalkerZForDoorHolds(-69.6, -69.9, 16.67);
      expect(releasedZ).toBe(-69.9);
      expect(internal.activeDoorHold).toBeNull();
      expect(internal.doorHoldCueSprite?.visible).toBe(false);
      expect(internal.doorHoldDustPoints?.visible).toBe(false);

      // Exit slab eases from 1 down to trap value (0) at the normal trap reopening rate (dt / 3.0)
      const dt = 1 / 60;
      const maxNormalStep = dt / 3.0;
      let prevExit = 1;
      for (let tick = 1; tick <= 185; tick++) {
        sim.state.tick = tick;
        sim.state.elapsedSeconds = 10.0 + tick * dt;
        scene.syncFromWalkState(sim.state);
        const [entryArg, exitArg] = setDoorDrop.mock.calls[setDoorDrop.mock.calls.length - 1] as [number, number];
        expect(entryArg).toBe(0);
        expect(prevExit - exitArg).toBeLessThanOrEqual(maxNormalStep + 1e-9);
        prevExit = exitArg;
      }
      expect(prevExit).toBe(0);

      // Trap sequence unchanged once door4Ready is true: both doors drop (0 -> 1) and reopen (1 -> 0) together
      for (const dropVal of [0.25, 0.6, 1.0]) {
        sim.state.elapsedSeconds += dt;
        sim.state.mechanisms.keyRoomDoorDropProgress = dropVal;
        scene.syncFromWalkState(sim.state);
        expect(setDoorDrop).toHaveBeenLastCalledWith(dropVal, dropVal);
      }
      for (let step = 1; step <= 180; step++) {
        sim.state.elapsedSeconds += dt;
        const expected = Math.max(0, 1 - (step * dt) / 3.0);
        sim.state.mechanisms.keyRoomDoorDropProgress = expected;
        scene.syncFromWalkState(sim.state);
        const [entryArg, exitArg] = setDoorDrop.mock.calls[setDoorDrop.mock.calls.length - 1] as [number, number];
        expect(entryArg).toBeCloseTo(expected, 6);
        expect(exitArg).toBeCloseTo(expected, 6);
      }

      // Escape run back (northbound from Gallery through Door 4 into Key Room) never holds again
      const holdTicksBeforeReturn =
        scene.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south')?.holdTicks ?? 0;
      const returnZ = scene.clampWalkerZForDoorHolds(-70.2, -69.0, 16.67);
      expect(returnZ).toBe(-69.0);
      expect(
        scene.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south')?.holdTicks ?? 0,
      ).toBe(holdTicksBeforeReturn);
    } finally {
      scene.dispose();
    }
  });
});

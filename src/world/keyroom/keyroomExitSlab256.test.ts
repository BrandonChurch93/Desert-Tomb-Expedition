import { describe, expect, it } from 'vitest';
import { BlockoutScene } from '../../scenes/blockout';
import {
  KEY_ROOM_SLABS,
  keyRoomExitDoorDropProgress,
  keyRoomSlabCentreY,
  resolveHorizontalCollision,
} from '../../scenes/colliders';
import { createInitialMechanismState } from '../../scenes/mechanisms';
import { KEYROOM_DOORS } from './spec';

describe('Order 256: Key Room far/exit slab blocks walking into Area 7 Gallery until key + gears trap is solved', () => {
  it('keeps entry slab open and far/exit slab shut (visual + collider) before keyRoomDoorsLockedOpen', () => {
    const scene = new BlockoutScene(1922, 'rough');
    try {
      const m = createInitialMechanismState(1922);
      expect(m.keyTaken).toBe(false);
      expect(m.keyRoomDoorsLockedOpen).toBe(false);
      expect(m.keyRoomDoorDropProgress).toBe(0);
      expect(keyRoomExitDoorDropProgress(m)).toBe(1);

      scene.syncFromMechanisms(m);

      const entryMesh = scene.keyroomUnit.group.getObjectByName('keyroom_door_entry')!;
      const exitMesh = scene.keyroomUnit.group.getObjectByName('keyroom_door_exit')!;
      const entrySolid = scene.colliders.find((c) => c.areaId === '6' && /^Entry door slab/i.test(c.name))!;
      const exitSolid = scene.colliders.find((c) => c.areaId === '6' && /^Far door slab/i.test(c.name))!;

      const [entrySpec, farSpec] = KEY_ROOM_SLABS;
      // Entry slab is open (drop = 0)
      expect(entryMesh.position.y).toBeCloseTo(KEYROOM_DOORS.entry.openCenterY, 4);
      expect(entrySolid.centre[1]).toBeCloseTo(keyRoomSlabCentreY(entrySpec, 0), 4);

      // Far/exit slab is shut (drop = 1)
      expect(exitMesh.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);
      expect(exitSolid.centre[1]).toBeCloseTo(keyRoomSlabCentreY(farSpec, 1), 4);

      // Walker can enter Area 6 from Blade Bridge (crossing z = -66.0)
      let z = -65.0;
      for (let i = 0; i < 20; i += 1) {
        z = resolveHorizontalCollision(0, -3.5, z - 0.1, 0.2, 1.65, scene.colliders, { x: 0, z }).z;
      }
      expect(z).toBeCloseTo(-67.0, 3);

      // Walker CANNOT skip past the pedestal into Area 7 Gallery (far slab sits at z = -70.15)
      let exitZ = -68.8;
      for (let i = 0; i < 32; i += 1) {
        exitZ = resolveHorizontalCollision(0, -3.5, exitZ - 0.1, 0.2, 1.65, scene.colliders, { x: 0, z: exitZ }).z;
      }
      expect(exitZ).toBeGreaterThan(-70.15);
    } finally {
      scene.dispose();
    }
  });

  it('opens far/exit slab once gears are jammed (keyRoomDoorsLockedOpen) and slabs finish lifting', () => {
    const scene = new BlockoutScene(1922, 'rough');
    try {
      const m = createInitialMechanismState(1922);
      m.keyTaken = true;
      m.keyRoomGearsJammed = true;
      m.keyRoomDoorsLockedOpen = true;
      m.keyRoomDoorDropProgress = 0;

      // Mark gallery deferred groups ready so Door 4 hold does not hold the exit slab in this unit test
      const internal = scene as unknown as {
        deferredGroups: Map<string, { status: { ready: boolean } }>;
      };
      for (const id of ['gallery_hall', 'gallery_kings_near', 'gallery_kings_far', 'gallery_scorpion']) {
        const g = internal.deferredGroups.get(id);
        if (g) g.status.ready = true;
      }

      scene.syncFromMechanisms(m);

      const exitMesh = scene.keyroomUnit.group.getObjectByName('keyroom_door_exit')!;
      const exitSolid = scene.colliders.find((c) => c.areaId === '6' && /^Far door slab/i.test(c.name))!;
      expect(exitMesh.position.y).toBeCloseTo(KEYROOM_DOORS.exit.openCenterY, 4);
      expect(exitSolid.centre[1]).toBeCloseTo(keyRoomSlabCentreY(KEY_ROOM_SLABS[1], 0), 4);

      // Walker passes cleanly through z = -70.15 into Area 7 Gallery of Kings
      let passedZ = -68.8;
      for (let i = 0; i < 32; i += 1) {
        passedZ = resolveHorizontalCollision(0, -3.5, passedZ - 0.1, 0.2, 1.65, scene.colliders, { x: 0, z: passedZ }).z;
      }
      expect(passedZ).toBeCloseTo(-72.0, 3);
    } finally {
      scene.dispose();
    }
  });
});

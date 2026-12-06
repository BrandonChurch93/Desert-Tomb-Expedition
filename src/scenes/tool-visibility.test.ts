import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from './blockout';
import {
  createToolSystemState,
  holsterTool,
  pickUpTool,
  placeTorchInHolder,
  takeTorchFromHolder,
} from '../hands/tools';
import { upgradeToolRootWithHero, type LoadedHeroTool } from '../hands/heroLoader';

describe('global tool visibility and mount isolation (syncTools + toolMount)', () => {
  it('preserves camp crate, world holders, stowed state, and hand-mounted transforms for both stand-ins and loaded hero props', () => {
    const scene = new BlockoutScene(1);
    const sys = createToolSystemState();
    try {
      const torchObj = scene.toolMeshes.get('torch')!;
      const prybarObj = scene.toolMeshes.get('prybar')!;
      const discObj = scene.toolMeshes.get('disc')!;

      // 1. Camp crate state: visible at crate positions
      scene.syncTools(sys);
      expect(torchObj.visible).toBe(true);
      expect(prybarObj.visible).toBe(true);
      expect(discObj.visible).toBe(true);
      expect(torchObj.parent).toBe(scene.toolsGroup);

      // 2. Unmounted pickup (still parented to toolsGroup): hidden from world crate (matches crate-tools contract)
      pickUpTool(sys, 'torch', 'other');
      pickUpTool(sys, 'prybar', 'main');
      scene.syncTools(sys);
      expect(torchObj.visible).toBe(false);
      expect(prybarObj.visible).toBe(false);

      // 3. Mounted in left & right hands (performer / XR / still hand mount): syncTools must NOT clobber local transform or visibility
      scene.handsPair.left.toolMount.add(torchObj);
      torchObj.position.set(0, -0.02, 0);
      torchObj.rotation.set(-0.2, 0, 0.08);
      torchObj.visible = true;

      scene.handsPair.right.toolMount.add(prybarObj);
      prybarObj.position.set(0, 0, 0);
      prybarObj.rotation.set(-0.24, -0.35, -0.1);
      prybarObj.visible = true;

      scene.syncTools(sys);
      expect(torchObj.parent).toBe(scene.handsPair.left.toolMount);
      expect(torchObj.visible).toBe(true);
      expect(torchObj.position.toArray()).toEqual([0, -0.02, 0]);
      expect(prybarObj.parent).toBe(scene.handsPair.right.toolMount);
      expect(prybarObj.visible).toBe(true);
      expect(prybarObj.position.toArray()).toEqual([0, 0, 0]);

      // 4. Loaded hero prop upgrade inside tool root preserves mounted visibility & local transform identically to stand-in
      const heroGroup = new THREE.Group();
      heroGroup.name = 'hero_torch_mock';
      heroGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), new THREE.MeshStandardMaterial()));
      const mockHero: LoadedHeroTool = {
        spec: {
          id: 'torch',
          label: 'Pitch Torch',
          url: '/assets/tools/torch.glb',
          targetLengthM: 0.56,
          alignAxis: 'y',
          handlePivotFraction: 0.25,
          handOffset: [0, 0, 0],
          handRotation: [0, 0, 0],
        },
        root: heroGroup,
        triangles: 12,
        meshCount: 1,
        dispose: () => {},
      } as unknown as LoadedHeroTool;
      upgradeToolRootWithHero(torchObj, mockHero);
      scene.syncTools(sys);
      expect(torchObj.visible).toBe(true);
      expect(heroGroup.visible).toBe(true);
      expect(torchObj.position.toArray()).toEqual([0, -0.02, 0]);

      // 5. Iron holders: unmount back to toolsGroup -> visible at exact holder world position (both door_seal_holder and holder_sarcophagus)
      scene.toolsGroup.add(torchObj);
      const doorHolder = placeTorchInHolder(sys, 'holder_door_seal');
      scene.syncTools(sys);
      expect(sys.inventory.torch.location).toBe('door_seal_holder');
      expect(torchObj.visible).toBe(true);
      expect(torchObj.position.toArray()).toEqual(doorHolder.position);

      const sarcHolder = placeTorchInHolder(sys, 'holder_sarcophagus');
      scene.syncTools(sys);
      expect(sys.inventory.torch.location).toBe('rides_at');
      expect(sys.torchHolderId).toBe('holder_sarcophagus');
      expect(torchObj.visible).toBe(true);
      expect(torchObj.position.toArray()).toEqual(sarcHolder.position);

      // 6. Stowed torch state (rides_at with torchHolderId === null): hidden cleanly (and holsterTool refuses lit/unlit torch)
      takeTorchFromHolder(sys, 'other');
      expect(holsterTool(sys, 'torch')).toBe(false);
      sys.inventory.torch.location = 'rides_at';
      sys.torchHolderId = null;
      scene.syncTools(sys);
      expect(sys.inventory.torch.location).toBe('rides_at');
      expect(sys.torchHolderId).toBeNull();
      expect(torchObj.visible).toBe(false);

      // 7. Right-hand prybar unmount -> stowed hidden cleanly
      scene.toolsGroup.add(prybarObj);
      holsterTool(sys, 'prybar');
      scene.syncTools(sys);
      expect(prybarObj.visible).toBe(false);
    } finally {
      scene.dispose();
    }
  });
});

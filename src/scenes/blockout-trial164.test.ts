import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BlockoutScene } from './blockout';
import {
  createToolSystemState,
  holsterTool,
  pickUpTool,
  placeTorchInHolder,
  syncCarriedPositions,
  takeTorchFromHolder,
} from '../hands/tools';

describe('Trial 164: held tools follow hand mounts regardless of when hands were attached', () => {
  it('reparents unheld tools to toolsGroup on crate/holder and reseats held tools at grip-local pose on pickup', () => {
    const scene = new BlockoutScene(1);
    try {
      const tools = createToolSystemState();
      const torch = scene.torchAsset.root;
      const prybar = scene.toolMeshes.get('prybar')!;
      const disc = scene.toolMeshes.get('disc')!;
      const leftMount = scene.handsPair.left.toolMount;
      const rightMount = scene.handsPair.right.toolMount;

      // Simulate setHandsMounted(true) at tick 0 while torch & prybar are still on camp_crate
      scene.handsPair.root.visible = true;
      leftMount.add(torch);
      torch.position.set(0, -0.08, 0);
      torch.rotation.set(-0.20, 0.0, 0.08);
      rightMount.add(prybar);
      prybar.position.set(0, -0.06, 0);
      prybar.rotation.set(-0.24, -0.35, -0.10);

      // Tick before pickup: torch & prybar are still on camp_crate -> must sit in toolsGroup at crate world coords
      scene.syncTools(tools);
      expect(torch.parent === scene.toolsGroup, `torch parent was ${torch.parent?.name}`).toBe(true);
      expect(torch.position.toArray()).toEqual(tools.positions.torch);
      expect(prybar.parent === scene.toolsGroup, `prybar parent was ${prybar.parent?.name}`).toBe(true);
      expect(prybar.position.toArray()).toEqual(tools.positions.prybar);

      // Torch pickup -> must mount to leftMount at grip-local pose (0, -0.08, 0), NOT crate world coords
      pickUpTool(tools, 'torch', 'other');
      syncCarriedPositions(tools, [0.065, -3.5, -39.75]);
      scene.syncTools(tools);
      expect(torch.parent === leftMount, `torch parent was ${torch.parent?.name}`).toBe(true);
      expect(torch.visible).toBe(true);
      expect(torch.position.toArray()).toEqual([0, -0.08, 0]);
      expect(torch.rotation.toArray().slice(0, 3)).toEqual([-0.2, 0, 0.08]);

      // Holder put-down -> must reparent back to toolsGroup at holder world coords
      const holder = placeTorchInHolder(tools, 'holder_door_seal');
      scene.syncTools(tools);
      expect(torch.parent === scene.toolsGroup, `torch parent was ${torch.parent?.name}`).toBe(true);
      expect(torch.visible).toBe(true);
      expect(torch.position.toArray()).toEqual(holder.position);

      // Next pickup from holder -> must remount to leftMount at (0, -0.08, 0), NOT holder coords
      takeTorchFromHolder(tools);
      syncCarriedPositions(tools, [0.065, -3.5, -39.75]);
      scene.syncTools(tools);
      expect(torch.parent === leftMount, `torch parent was ${torch.parent?.name}`).toBe(true);
      expect(torch.visible).toBe(true);
      expect(torch.position.toArray()).toEqual([0, -0.08, 0]);

      // Prybar pickup & holster -> rightMount at (0, -0.06, 0), then back to toolsGroup hidden
      pickUpTool(tools, 'prybar', 'main');
      syncCarriedPositions(tools, [0.065, -3.5, -39.75]);
      scene.syncTools(tools);
      expect(prybar.parent === rightMount, `prybar parent was ${prybar.parent?.name}`).toBe(true);
      expect(prybar.visible).toBe(true);
      expect(prybar.position.toArray()).toEqual([0, -0.06, 0]);
      holsterTool(tools, 'prybar');
      scene.syncTools(tools);
      expect(prybar.parent === scene.toolsGroup, `prybar parent was ${prybar.parent?.name}`).toBe(true);
      expect(prybar.visible).toBe(false);

      // Disc pickup & holster -> covers non-torch/non-prybar tool IDs too (Trial 168: rim-hold offset)
      pickUpTool(tools, 'disc', 'main');
      scene.syncTools(tools);
      expect(disc.parent === rightMount, `disc parent was ${disc.parent?.name}`).toBe(true);
      expect(disc.visible).toBe(true);
      expect(disc.position.toArray()).toEqual([-0.125, 0.045, -0.02]);
      holsterTool(tools, 'disc');
      scene.syncTools(tools);
      expect(disc.parent === scene.toolsGroup, `disc parent was ${disc.parent?.name}`).toBe(true);
      expect(disc.visible).toBe(false);
    } finally {
      scene.dispose();
    }
  });

  it('leaves tools in toolsGroup when hands are not attached (desktop live / walk recorder guard)', () => {
    const scene = new BlockoutScene(1);
    try {
      const tools = createToolSystemState();
      const torch = scene.torchAsset.root;
      scene.handsPair.root.visible = false;
      pickUpTool(tools, 'torch', 'other');
      syncCarriedPositions(tools, [0.065, -3.5, -39.75]);
      scene.syncTools(tools);
      expect(torch.parent).toBe(scene.toolsGroup);
      expect(torch.visible).toBe(false);
    } finally {
      scene.dispose();
    }
  });
});

import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import cfg from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { TORCH_CARRIED_MOUNT, TORCH_PICKUP_MOUNT } from '../hands/loader';
import { dropTool, holsterTool, pickUpTool, placeTorchInHolder, syncCarriedPositions, takeTorchFromHolder } from '../hands/tools';
import { WalkSimulation } from '../walk/simulation';
import { FixedClock } from './clock';
import { Engine } from './engine';

// No XR session or framebuffer is needed to exercise the exact scene-graph ownership.
vi.mock('@iwsdk/core', () => ({ World: class {} }));
function performer() {
  const scene = new BlockoutScene(1922);
  const engine = Object.assign(Object.create(Engine.prototype) as
    Pick<Engine, 'startPerformerClip' | 'stepPerformerClip'> & { walkSim: WalkSimulation }, {
    blockout: scene, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(),
    config: cfg, sampler: { exposure: 1 }, clock: new FixedClock(cfg.clock),
    mountedToolsInHands: false, handsMotionPhaseS: 0,
  });
  engine.startPerformerClip('human-motion', 1922, 4);
  const tool = engine.walkSim.state.tools;
  const frame = () => engine.stepPerformerClip(0);
  return { scene, tool, frame, torch: scene.torchAsset.root };
}
describe('performer inventory, mount space and visible world props', () => {
  it('leaves the held torch at its local grip over repeated updates with axial shaft clearance, not at a world-space offset', () => {
    const { scene, torch, tool, frame } = performer();
    try {
      pickUpTool(tool, 'torch', 'other');
      const carriedOrigin = new THREE.Vector3(...TORCH_CARRIED_MOUNT.position);
      const shaftAxis = new THREE.Vector3(0, 1, 0)
        .applyEuler(new THREE.Euler(...TORCH_PICKUP_MOUNT.rotation, 'XYZ'))
        .normalize();
      for (const z of [-3, -59, -106]) {
        syncCarriedPositions(tool, [1.3, -3.5, z]); frame();
        expect(torch.parent).toBe(scene.handsPair.left.toolMount);
        expect(torch.visible).toBe(true);
        // Motion ownership: stays invariant in local toolMount space, never drifting to world coords
        expect(torch.position.toArray()).toEqual([...TORCH_PICKUP_MOUNT.position]);
        expect(torch.rotation.toArray().slice(0, 3)).toEqual([...TORCH_PICKUP_MOUNT.rotation]);
        expect(torch.position.length()).toBeLessThan(0.05);
        // Real shaft clearance: pickup mount stays axially aligned (< 0.5 mm lateral drift) along the tilted shaft
        const delta = torch.position.clone().sub(carriedOrigin);
        const alongShaft = delta.dot(shaftAxis);
        const lateralDriftM = delta.clone().addScaledVector(shaftAxis, -alongShaft).length();
        expect(alongShaft).toBeGreaterThan(0.04);
        expect(alongShaft).toBeLessThan(0.08);
        expect(lateralDriftM).toBeLessThan(0.0005);
      }
    } finally { scene.dispose(); }
  });
  it('shows a parked torch at the iron ring, picks up the same prop, then drops it in world space', () => {
    const { scene, torch, tool, frame } = performer();
    try {
      pickUpTool(tool, 'torch', 'other'); frame();
      const h = placeTorchInHolder(tool, 'holder_keyroom');
      syncCarriedPositions(tool, [0, -3.5, -81]); frame();
      expect(torch.parent).toBe(scene.toolsGroup); expect(torch.visible).toBe(true);
      expect(torch.position.toArray()).toEqual(h.position);
      takeTorchFromHolder(tool); frame();
      expect(torch.parent).toBe(scene.handsPair.left.toolMount); expect(torch.visible).toBe(true);
      dropTool(tool, 'torch', [1.2, -3.5, -72]); frame();
      expect(torch.parent).toBe(scene.toolsGroup); expect(torch.visible).toBe(true);
      expect(torch.position.toArray()).toEqual([1.2, -3.5, -72]);
    } finally { scene.dispose(); }
  });
  it('keeps the right-hand pry bar visible in its grip, hidden on the belt, and the untouched brush in place', () => {
    const { scene, tool, frame } = performer();
    try {
      const pry = scene.toolMeshes.get('prybar')!, brush = scene.toolMeshes.get('brush')!;
      const pos = brush.position.toArray(), visibility = brush.visible;
      pickUpTool(tool, 'prybar', 'main'); frame();
      expect(pry.parent).toBe(scene.handsPair.right.toolMount); expect(pry.visible).toBe(true);
      expect(pry.position.toArray()).toEqual([0, 0, 0]);
      expect(holsterTool(tool, 'prybar')).toBe(true); frame();
      expect(pry.parent).toBe(scene.toolsGroup); expect(pry.visible).toBe(false);
      expect(brush.position.toArray()).toEqual(pos); expect(brush.visible).toBe(visibility);
    } finally { scene.dispose(); }
  });
});

import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import cfg from '../../config/showcase.json';
import {
  dropTool,
  lightWalkerTorch,
  pickUpTool,
  placeTorchInHolder,
  syncCarriedPositions,
  takeTorchFromHolder,
} from '../hands/tools';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { FixedClock } from './clock';
import { Engine } from './engine';

vi.mock('@iwsdk/core', () => ({ World: class {} }));

function makeLiveDesktopEngine() {
  const blockout = new BlockoutScene(1922);
  const walkSim = new WalkSimulation(1922, cfg.clock.tickHz);
  const scene = new THREE.Scene();
  scene.add(blockout.root);
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 120);
  const engine = Object.assign(Object.create(Engine.prototype) as any, {
    mode: 'live',
    config: cfg,
    options: { mode: 'live', tier: 'rough', scene: 'blockout' },
    blockout,
    walkSim,
    scene,
    camera,
    clock: new FixedClock(cfg.clock),
    sampler: { exposure: 1 },
    mountedToolsInHands: false,
    handsMotionPhaseS: 0,
    carriedTorchActive: false,
    carriedTorchLight: null,
    sessionRig: null,
    performerClip: null,
    readingTestView: false,
    readingTestCamera: null,
    customCamera: null,
    renderer: { xr: { isPresenting: false } },
  });

  const stepFrame = () => {
    engine.syncBlockoutVisuals();
    engine.placeBlockoutCamera();
  };

  const snapshot = () => {
    const torchRoot = blockout.torchAsset.root;
    const light = blockout.torchAsset.light;
    const flame = blockout.torchAsset.flameGroup;
    const worldPos = new THREE.Vector3();
    torchRoot.updateMatrixWorld(true);
    torchRoot.getWorldPosition(worldPos);
    return {
      location: walkSim.state.tools.inventory.torch.location,
      lit: walkSim.state.tools.inventory.torch.lit,
      holderId: walkSim.state.tools.torchHolderId,
      parentName: torchRoot.parent?.name ?? null,
      inLeftMount: torchRoot.parent === blockout.handsPair.left.toolMount,
      inToolsGroup: torchRoot.parent === blockout.toolsGroup,
      torchVisible: torchRoot.visible,
      handsRootVisible: blockout.handsPair.root.visible,
      leftHandVisible: blockout.handsPair.left.root.visible,
      rightHandVisible: blockout.handsPair.right.root.visible,
      flameVisible: flame.visible,
      lightVisible: light.visible,
      lightIntensity: Number(light.intensity.toFixed(3)),
      standInLightIntensity: Number((engine.carriedTorchLight?.intensity ?? 0).toFixed(3)),
      carriedTorchActive: engine.carriedTorchActive,
      worldPos: worldPos.toArray().map((n) => Number(n.toFixed(3))),
    };
  };

  return { engine, blockout, walkSim, stepFrame, snapshot };
}

describe('desktop live held-torch inventory-to-draw wiring (R29)', () => {
  it('syncs mesh and light across crate, held/lit, drop, re-pickup, and sarcophagus-holder states', () => {
    const { blockout, walkSim, stepFrame, snapshot } = makeLiveDesktopEngine();
    const tools = walkSim.state.tools;
    try {
      // 1. Crate (initial unheld, unlit)
      stepFrame();
      const sCrate = snapshot();
      expect(sCrate.location).toBe('camp_crate');
      expect(sCrate.inToolsGroup).toBe(true);
      expect(sCrate.torchVisible).toBe(true);
      expect(sCrate.handsRootVisible).toBe(false);
      expect(sCrate.flameVisible).toBe(false);
      expect(sCrate.lightVisible).toBe(false);
      expect(sCrate.lightIntensity).toBe(0);

      // 2a. Held + unlit (picked up from camp crate, before oil lamp)
      pickUpTool(tools, 'torch', 'other');
      syncCarriedPositions(tools, [23.0, -1.2, 54.0]);
      stepFrame();
      const sHeldUnlit = snapshot();
      expect(sHeldUnlit.location).toBe('other_hand');
      expect(sHeldUnlit.lit).toBe(false);
      expect(sHeldUnlit.inLeftMount).toBe(true);
      expect(sHeldUnlit.torchVisible).toBe(true);
      expect(sHeldUnlit.handsRootVisible).toBe(true);
      expect(sHeldUnlit.flameVisible).toBe(false);
      expect(sHeldUnlit.lightVisible).toBe(false);
      expect(sHeldUnlit.lightIntensity).toBe(0);

      // 2b. Held + lit (normal desktop camp pickup + oil lamp)
      lightWalkerTorch(tools);
      stepFrame();
      const sHeldLit = snapshot();
      expect(sHeldLit.location).toBe('other_hand');
      expect(sHeldLit.lit).toBe(true);
      expect(sHeldLit.inLeftMount).toBe(true);
      expect(sHeldLit.torchVisible).toBe(true);
      expect(sHeldLit.handsRootVisible).toBe(true);
      expect(sHeldLit.leftHandVisible).toBe(true);
      expect(sHeldLit.rightHandVisible).toBe(false);
      expect(sHeldLit.flameVisible).toBe(true);
      expect(sHeldLit.lightVisible).toBe(true);
      expect(sHeldLit.lightIntensity).toBeGreaterThan(0);
      expect(sHeldLit.standInLightIntensity).toBe(0);

      // 3. Drop onto ground while lit
      const dropPos: [number, number, number] = [23.2, -1.2, 54.5];
      dropTool(tools, 'torch', dropPos);
      stepFrame();
      const sDrop = snapshot();
      expect(sDrop.location).toBe('ground');
      expect(sDrop.inToolsGroup).toBe(true);
      expect(sDrop.torchVisible).toBe(true);
      expect(sDrop.handsRootVisible).toBe(false);
      expect(sDrop.flameVisible).toBe(true);
      expect(sDrop.lightVisible).toBe(true);
      expect(sDrop.lightIntensity).toBeGreaterThan(0);
      expect(sDrop.standInLightIntensity).toBe(0);
      expect(sDrop.worldPos).toEqual(dropPos);

      // 4. Re-pickup from ground
      pickUpTool(tools, 'torch', 'other');
      syncCarriedPositions(tools, [23.1, -1.2, 54.4]);
      stepFrame();
      const sRepick = snapshot();
      expect(sRepick.location).toBe('other_hand');
      expect(sRepick.inLeftMount).toBe(true);
      expect(sRepick.torchVisible).toBe(true);
      expect(sRepick.handsRootVisible).toBe(true);
      expect(sRepick.flameVisible).toBe(true);
      expect(sRepick.lightVisible).toBe(true);
      expect(sRepick.lightIntensity).toBeGreaterThan(0);

      // 5. Sarcophagus iron holder (parked & lit in world holder)
      const holder = placeTorchInHolder(tools, 'holder_sarcophagus');
      stepFrame();
      const sHolder = snapshot();
      expect(sHolder.holderId).toBe('holder_sarcophagus');
      expect(sHolder.inToolsGroup).toBe(true);
      expect(sHolder.torchVisible).toBe(true);
      expect(sHolder.handsRootVisible).toBe(false);
      expect(sHolder.flameVisible).toBe(true);
      expect(sHolder.lightVisible).toBe(true);
      expect(sHolder.lightIntensity).toBeGreaterThan(0);
      expect(sHolder.standInLightIntensity).toBe(0);
      expect(sHolder.worldPos).toEqual(holder.position.map((n) => Number(n.toFixed(3))));

      // 6. Take back from sarcophagus holder
      takeTorchFromHolder(tools, 'other');
      stepFrame();
      const sFromHolder = snapshot();
      expect(sFromHolder.inLeftMount).toBe(true);
      expect(sFromHolder.torchVisible).toBe(true);
      expect(sFromHolder.handsRootVisible).toBe(true);
      expect(sFromHolder.lightVisible).toBe(true);
      expect(sFromHolder.lightIntensity).toBeGreaterThan(0);
    } finally {
      blockout.dispose();
    }
  });

  it('restores both hands visibility and turns off desktop torch light when unmounting or entering WebXR', () => {
    const { engine, blockout, walkSim, stepFrame } = makeLiveDesktopEngine();
    const tools = walkSim.state.tools;
    try {
      pickUpTool(tools, 'torch', 'other');
      lightWalkerTorch(tools);
      stepFrame();
      expect(blockout.handsPair.left.root.visible).toBe(true);
      expect(blockout.handsPair.right.root.visible).toBe(false);

      // Unmount (capture/film transition) restores both hands visibility
      engine.unmountToolsFromHands();
      expect(blockout.handsPair.root.visible).toBe(false);
      expect(blockout.handsPair.left.root.visible).toBe(true);
      expect(blockout.handsPair.right.root.visible).toBe(true);
      expect(blockout.torchAsset.root.parent).toBe(blockout.toolsGroup);

      // Re-mount and enter WebXR session -> desktop carriedTorchActive cleared cleanly
      stepFrame();
      expect(engine.carriedTorchActive).toBe(true);
      engine.beginSession();
      expect(engine.carriedTorchActive).toBe(false);
      expect(blockout.handsPair.root.visible).toBe(false);
      expect(blockout.handsPair.left.root.visible).toBe(true);
      expect(blockout.handsPair.right.root.visible).toBe(true);
    } finally {
      blockout.dispose();
    }
  });
});

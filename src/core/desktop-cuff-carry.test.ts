import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Engine } from './engine';
import { ALL_TOOL_IDS, type ToolId } from '../hands/tools';

interface TestableEngine {
  syncDesktopHeldHands: () => void;
  syncCarriedTorchAndHands: (dt: number) => void;
  customCamera: unknown;
  performerClip: unknown;
  blockout: {
    handsPair: {
      root: THREE.Group;
      left: { toolMount: THREE.Group; root: THREE.Group };
      right: { toolMount: THREE.Group; root: THREE.Group };
    };
    toolsGroup: THREE.Group;
    toolMeshes: Map<ToolId, THREE.Object3D>;
  };
}

function makeMockEngine(mode: 'live' | 'autopilot' | 'capture', xrPresenting = false) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 500);
  camera.position.set(23.3, 0.45, 55.1);
  camera.updateMatrixWorld(true);

  const handsRoot = new THREE.Group();
  handsRoot.name = 'explorer-hands';
  handsRoot.visible = false;
  scene.add(handsRoot);

  const makeHandRig = (side: 'left' | 'right') => {
    const root = new THREE.Group();
    root.name = `explorer_hand_${side}`;
    const toolMount = new THREE.Group();
    toolMount.name = `explorer_tool_mount_${side}`;
    root.add(toolMount);
    const continuation = new THREE.Mesh();
    continuation.name = `explorer_forearm_continuation_${side}`;
    continuation.visible = false;
    root.add(continuation);
    handsRoot.add(root);
    return {
      side,
      root,
      toolMount,
      continuation,
      setGrip: () => {},
    };
  };

  const left = makeHandRig('left');
  const right = makeHandRig('right');
  const toolsGroup = new THREE.Group();
  scene.add(toolsGroup);

  const toolMeshes = new Map<ToolId, THREE.Object3D>();
  const inventory: Record<ToolId, { location: string; lit?: boolean }> = {} as Record<
    ToolId,
    { location: string; lit?: boolean }
  >;
  for (const id of ALL_TOOL_IDS) {
    const m = new THREE.Group();
    m.name = `tool_${id}`;
    toolsGroup.add(m);
    toolMeshes.set(id, m);
    inventory[id] = { location: 'camp_crate', lit: id === 'torch' };
  }

  const engine = Object.create(Engine.prototype) as TestableEngine & Record<string, unknown>;
  engine.mode = mode;
  engine.sessionRig = null;
  engine.renderer = { xr: { isPresenting: xrPresenting } };
  engine.performerClip = null;
  engine.readingTestCamera = null;
  engine.customCamera = null;
  engine.scene = scene;
  engine.camera = camera;
  engine.mountedToolsInHands = false;
  engine.carriedTorchActive = false;
  engine.applyHandsMotionPose = () => {};
  engine.walkSim = {
    state: {
      elapsedSeconds: 1.0,
      tools: { inventory },
    },
  };
  engine.blockout = {
    handsPair: {
      root: handsRoot,
      left,
      right,
    },
    toolsGroup,
    toolMeshes,
  };
  return { engine, handsRoot, left, right, toolsGroup, toolMeshes, inventory };
}

describe('Minimal desktop carry and folded forearm sleeve continuation (R15)', () => {
  it('mounts held tools in desktop live mode and enables desktop-only forearm continuations per active hand', () => {
    const { engine, handsRoot, left, right, toolsGroup, toolMeshes, inventory } = makeMockEngine('live');

    engine.syncDesktopHeldHands();
    expect(handsRoot.visible).toBe(false);
    expect(left.continuation.visible).toBe(false);
    expect(right.continuation.visible).toBe(false);

    // Pick up torch (left hand only)
    inventory.torch.location = 'other_hand';
    engine.syncDesktopHeldHands();
    expect(handsRoot.visible).toBe(true);
    expect(left.root.visible).toBe(true);
    expect(right.root.visible).toBe(false);
    expect(left.continuation.visible).toBe(true);
    expect(right.continuation.visible).toBe(false);
    expect(toolMeshes.get('torch')?.parent).toBe(left.toolMount);

    // Pick up prybar (both hands held) and verify isolated prybar grip contact seat on cord wrap
    inventory.prybar.location = 'main_hand';
    engine.syncDesktopHeldHands();
    expect(left.continuation.visible).toBe(true);
    expect(right.continuation.visible).toBe(true);
    expect(toolMeshes.get('prybar')?.parent).toBe(right.toolMount);
    expect(toolMeshes.get('torch')?.position.y).toBeCloseTo(-0.02, 5);
    expect(toolMeshes.get('prybar')?.position.x).toBeCloseTo(-0.018, 5);
    expect(toolMeshes.get('prybar')?.position.y).toBeCloseTo(0.025, 5);

    // Drop prybar -> unmounts to toolsGroup and hides right continuation
    inventory.prybar.location = 'ground';
    engine.syncDesktopHeldHands();
    expect(toolMeshes.get('prybar')?.parent).toBe(toolsGroup);
    expect(right.root.visible).toBe(false);
    expect(right.continuation.visible).toBe(false);
    expect(left.continuation.visible).toBe(true);
  });

  it('keeps forearm continuation hidden in capture mode, XR, performer clip, and film camera', () => {
    const cap = makeMockEngine('capture');
    cap.inventory.torch.location = 'other_hand';
    cap.inventory.prybar.location = 'main_hand';
    cap.engine.syncDesktopHeldHands();
    expect(cap.handsRoot.visible).toBe(false);
    expect(cap.left.continuation.visible).toBe(false);
    expect(cap.right.continuation.visible).toBe(false);

    const xr = makeMockEngine('live', true);
    xr.inventory.torch.location = 'other_hand';
    xr.engine.syncDesktopHeldHands();
    expect(xr.left.continuation.visible).toBe(false);

    const film = makeMockEngine('live');
    film.inventory.torch.location = 'other_hand';
    film.inventory.prybar.location = 'main_hand';
    film.engine.syncDesktopHeldHands();
    expect(film.left.continuation.visible).toBe(true);
    film.engine.customCamera = { pos: [24, 0.2, 56], lookAt: [22, -1, 54], vfovDeg: 50 };
    film.engine.syncDesktopHeldHands();
    expect(film.left.continuation.visible).toBe(false);
    expect(film.right.continuation.visible).toBe(false);
  });
});

describe('Carried torch flame live animation time isolation (R17)', () => {
  function makeVisualSyncMock(mode: 'live' | 'autopilot' | 'capture', xrPresenting = false) {
    const base = makeMockEngine(mode, xrPresenting);
    const torchUpdates: Array<{ t: number; lit: boolean }> = [];
    const blockout = base.engine.blockout as Record<string, unknown>;
    blockout.simTimeS = 0;
    blockout.syncFromMechanisms = () => {};
    blockout.torchAsset = {
      update: (t: number, lit = true) => {
        torchUpdates.push({ t, lit });
      },
    };
    blockout.syncTools = (tools: { inventory: { torch: { lit?: boolean } } }) => {
      // Mirrors BlockoutScene.syncTools calling torchAsset.update(this.simTimeS, lastTorchLit)
      torchUpdates.push({ t: blockout.simTimeS as number, lit: Boolean(tools.inventory.torch.lit) });
    };
    const walkState = (base.engine.walkSim as { state: Record<string, unknown> }).state;
    walkState.walker = { z: 54 };
    walkState.mechanisms = {};
    walkState.tools = {
      inventory: base.inventory,
      activeMessages: [],
      doorSealMessages: [],
    };
    base.engine.readingTestView = null;
    base.engine.readingTestMessages = [];
    return { ...base, torchUpdates, walkState, blockout };
  }

  it('keeps unlit carried torch dark (SP14), advances lit carried flame time without touching world simTimeS, pauses cleanly, and survives drop + re-pickup', () => {
    const { engine, inventory, torchUpdates, walkState, blockout } = makeVisualSyncMock('live');
    const syncVisuals = () => (engine as unknown as { syncBlockoutVisuals: () => void }).syncBlockoutVisuals();

    // 1. Unlit control: carried torch before oil lamp stays lit=false
    inventory.torch.location = 'other_hand';
    inventory.torch.lit = false;
    walkState.elapsedSeconds = 0.5;
    torchUpdates.length = 0;
    syncVisuals();
    expect(torchUpdates.at(-1)).toEqual({ t: 0, lit: false });
    expect(blockout.simTimeS).toBe(0);

    // 2. Lit at oil lamp: carried flame time tracks elapsedSeconds while world simTimeS stays 0
    inventory.torch.lit = true;
    walkState.elapsedSeconds = 1.25;
    torchUpdates.length = 0;
    syncVisuals();
    expect(torchUpdates.at(-1)).toEqual({ t: 1.25, lit: true });
    expect(blockout.simTimeS).toBe(0);

    // 3. Later live tick while turning: advances monotonically
    walkState.elapsedSeconds = 2.75;
    torchUpdates.length = 0;
    syncVisuals();
    expect(torchUpdates.at(-1)).toEqual({ t: 2.75, lit: true });
    expect(blockout.simTimeS).toBe(0);

    // 4. Paused control: elapsedSeconds unchanged -> deterministic constant flame time
    torchUpdates.length = 0;
    syncVisuals();
    expect(torchUpdates.at(-1)).toEqual({ t: 2.75, lit: true });

    // 5. Drop lit torch -> no longer carried, only syncTools runs (world clock untouched)
    inventory.torch.location = 'ground';
    walkState.elapsedSeconds = 3.1;
    torchUpdates.length = 0;
    syncVisuals();
    expect(torchUpdates.at(-1)).toEqual({ t: 0, lit: true });

    // 6. Retrieve lit torch -> immediately resumes carried flame time at elapsedSeconds
    inventory.torch.location = 'other_hand';
    walkState.elapsedSeconds = 3.45;
    torchUpdates.length = 0;
    syncVisuals();
    expect(torchUpdates.at(-1)).toEqual({ t: 3.45, lit: true });
    expect(blockout.simTimeS).toBe(0);
  });

  it('does not override flame time in capture mode, XR, performer clip, or custom camera', () => {
    for (const cfg of [
      { mode: 'capture' as const, xr: false, custom: false, perf: false },
      { mode: 'live' as const, xr: true, custom: false, perf: false },
      { mode: 'live' as const, xr: false, custom: true, perf: false },
      { mode: 'live' as const, xr: false, custom: false, perf: true },
    ]) {
      const { engine, inventory, torchUpdates, walkState } = makeVisualSyncMock(cfg.mode, cfg.xr);
      inventory.torch.location = 'other_hand';
      inventory.torch.lit = true;
      walkState.elapsedSeconds = 4.2;
      if (cfg.custom) engine.customCamera = { pos: [24, 0.2, 56], lookAt: [22, -1, 54], vfovDeg: 50 };
      if (cfg.perf) engine.performerClip = { clipName: 'camp-motion' };
      torchUpdates.length = 0;
      (engine as unknown as { syncBlockoutVisuals: () => void }).syncBlockoutVisuals();
      expect(torchUpdates.at(-1)).toEqual({ t: 0, lit: true });
    }
  });
});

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

    // Pick up prybar (both hands held)
    inventory.prybar.location = 'main_hand';
    engine.syncDesktopHeldHands();
    expect(left.continuation.visible).toBe(true);
    expect(right.continuation.visible).toBe(true);
    expect(toolMeshes.get('prybar')?.parent).toBe(right.toolMount);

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

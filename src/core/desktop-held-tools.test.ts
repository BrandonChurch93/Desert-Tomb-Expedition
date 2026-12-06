import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Engine } from './engine';
import { ALL_TOOL_IDS, type ToolId } from '../hands/tools';

interface TestableEngine {
  syncDesktopHeldHands: () => void;
  syncCarriedTorchAndHands: (dt: number) => void;
  desktopPickupEase: { toolId: ToolId; hand: 'left' | 'right'; startS: number; durationS: number } | null;
  blockout: {
    handsRoot: THREE.Group;
    handsPair: {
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
    const wrist = new THREE.Group();
    const palm = new THREE.Group();
    const toolMount = new THREE.Group();
    toolMount.name = `explorer_tool_mount_${side}`;
    palm.add(toolMount);
    wrist.add(palm);
    root.add(wrist);
    handsRoot.add(root);
    return {
      side,
      root,
      wrist,
      palm,
      toolMount,
      fingerJoints: [],
      setGrip: () => {},
    };
  };

  const left = makeHandRig('left');
  const right = makeHandRig('right');

  const toolsGroup = new THREE.Group();
  toolsGroup.name = 'hands-tools';
  scene.add(toolsGroup);

  const toolMeshes = new Map<ToolId, THREE.Object3D>();
  const inventory = {} as Record<ToolId, { location: string; lit?: boolean }>;
  for (const id of ALL_TOOL_IDS) {
    const obj = new THREE.Group();
    obj.name = id;
    toolsGroup.add(obj);
    toolMeshes.set(id, obj);
    inventory[id] = { location: 'camp_crate', lit: false };
  }
  const torch = toolMeshes.get('torch')!;
  const prybar = toolMeshes.get('prybar')!;

  const state = {
    elapsedSeconds: 1.0,
    tools: {
      inventory,
    },
  };

  const mock: Record<string, unknown> = {
    mode,
    scene,
    camera,
    sessionRig: null,
    readingTestCamera: null,
    customCamera: null,
    performerClip: null,
    desktopPickupEase: null,
    carriedTorchActive: false,
    mountedToolsInHands: false,
    config: { clock: { tickHz: 60 } },
    renderer: { xr: { isPresenting: xrPresenting } },
    walkSim: { state },
    blockout: {
      handsRoot,
      handsPair: { root: handsRoot, left, right },
      toolsGroup,
      toolMeshes,
      torchAsset: { update: () => {} },
    },
  };

  // Bind Engine getters/methods onto the mock without spinning up WebGL.
  Object.setPrototypeOf(mock, Engine.prototype);

  return {
    mock: mock as unknown as TestableEngine,
    state,
    handsRoot,
    left,
    right,
    toolsGroup,
    torch,
    prybar,
  };
}

describe('desktop held-tool visibility and attached carry-rise continuity', () => {
  it('keeps hands hidden at cold start when no tool is held in live mode', () => {
    const { mock, handsRoot, torch, toolsGroup } = makeMockEngine('live');
    mock.syncDesktopHeldHands();
    expect(handsRoot.visible).toBe(false);
    expect(torch.parent).toBe(toolsGroup);
    expect(torch.visible).toBe(true);
    expect(mock.desktopPickupEase).toBeNull();
  });

  it('mounts torch into left.toolMount on pickup and raises hand+torch as one locked unit over 0.25s', () => {
    const { mock, state, handsRoot, left, right, torch } = makeMockEngine('live');
    state.tools.inventory.torch.location = 'other_hand';
    mock.syncDesktopHeldHands();

    expect(handsRoot.visible).toBe(true);
    expect(left.root.visible).toBe(true);
    expect(right.root.visible).toBe(false);
    expect(torch.parent).toBe(left.toolMount);
    expect(torch.visible).toBe(true);
    expect(mock.desktopPickupEase).toEqual({
      toolId: 'torch',
      hand: 'left',
      startS: 1.0,
      durationS: 0.25,
    });

    // At t = 1.0 (u = 0): hand + locked torch start lowered by 0.24 m together.
    mock.syncCarriedTorchAndHands(0.016);
    const yStart = left.root.position.y;
    expect(torch.parent).toBe(left.toolMount);

    // At t = 1.125 (u = 0.5, alpha = 0.5): raised halfway, still locked in left.toolMount.
    state.elapsedSeconds = 1.125;
    mock.syncDesktopHeldHands();
    mock.syncCarriedTorchAndHands(0.016);
    const yMid = left.root.position.y;
    expect(yMid - yStart).toBeCloseTo(0.12, 1);
    expect(torch.parent).toBe(left.toolMount);

    // At t = 1.26 (u >= 1): ease finishes cleanly and clears desktopPickupEase.
    state.elapsedSeconds = 1.26;
    mock.syncDesktopHeldHands();
    mock.syncCarriedTorchAndHands(0.016);
    const yEnd = left.root.position.y;
    expect(yEnd - yStart).toBeCloseTo(0.24, 1);
    expect(mock.desktopPickupEase).toBeNull();
    expect(torch.parent).toBe(left.toolMount);
  });

  it('restores dropped torch to toolsGroup and hides desktop hands', () => {
    const { mock, state, handsRoot, torch, toolsGroup } = makeMockEngine('live');
    state.tools.inventory.torch.location = 'other_hand';
    mock.syncDesktopHeldHands();
    expect(torch.parent).toBe(mock.blockout!.handsPair.left.toolMount);

    state.tools.inventory.torch.location = 'ground';
    mock.syncDesktopHeldHands();
    expect(torch.parent).toBe(toolsGroup);
    expect(torch.visible).toBe(true);
    expect(handsRoot.visible).toBe(false);
    expect(mock.desktopPickupEase).toBeNull();
  });

  it('mounts held torch identically in autopilot mode', () => {
    const { mock, state, handsRoot, left, torch } = makeMockEngine('autopilot');
    state.tools.inventory.torch.location = 'other_hand';
    mock.syncDesktopHeldHands();
    expect(handsRoot.visible).toBe(true);
    expect(left.root.visible).toBe(true);
    expect(torch.parent).toBe(left.toolMount);
    expect(torch.visible).toBe(true);
  });

  it('leaves capture mode and presenting XR completely untouched', () => {
    const cap = makeMockEngine('capture', false);
    cap.state.tools.inventory.torch.location = 'other_hand';
    cap.mock.syncDesktopHeldHands();
    expect(cap.handsRoot.visible).toBe(false);
    expect(cap.torch.parent).toBe(cap.toolsGroup);

    const xr = makeMockEngine('live', true);
    xr.state.tools.inventory.torch.location = 'other_hand';
    xr.mock.syncDesktopHeldHands();
    expect(xr.handsRoot.visible).toBe(false);
    expect(xr.torch.parent).toBe(xr.toolsGroup);
  });
});

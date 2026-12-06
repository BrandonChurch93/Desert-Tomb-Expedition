import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Engine } from './engine';
import { ALL_TOOL_IDS, type ToolId } from '../hands/tools';

interface TestableEngine {
  syncDesktopHeldHands: () => void;
  syncCarriedTorchAndHands: (dt: number) => void;
  lastRestingToolPoses: Map<ToolId, { pos: THREE.Vector3; quat: THREE.Quaternion }>;
  desktopGrasps: Partial<
    Record<
      'left' | 'right',
      {
        toolId: ToolId;
        hand: 'left' | 'right';
        startS: number;
        reachEndS: number;
        closeEndS: number;
        liftEndS: number;
        restWorldPos: THREE.Vector3;
        restWorldQuat: THREE.Quaternion;
        mounted: boolean;
      }
    >
  >;
  blockout: {
    handsRoot: THREE.Group;
    handsPair: {
      left: { toolMount: THREE.Group; root: THREE.Group; grip: string };
      right: { toolMount: THREE.Group; root: THREE.Group; grip: string };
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
    toolMount.position.set(0, 0.02, -0.05);
    const forearmExt = new THREE.Mesh();
    forearmExt.name = `explorer_forearm_continuation_${side}`;
    forearmExt.visible = false;
    palm.add(toolMount);
    wrist.add(palm);
    root.add(wrist);
    root.add(forearmExt);
    handsRoot.add(root);
    const rig = {
      side,
      root,
      wrist,
      palm,
      toolMount,
      forearmExt,
      fingerJoints: [],
      grip: 'relaxed',
      setGrip(g: string) {
        rig.grip = g;
      },
    };
    return rig;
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
  torch.position.set(22.4, -0.935, 54.39);
  const prybar = toolMeshes.get('prybar')!;
  prybar.position.set(22.0, -0.955, 54.45);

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
    lastRestingToolPoses: new Map(),
    desktopGrasps: {},
    carriedTorchActive: false,
    mountedToolsInHands: false,
    handsMotionPhaseS: 0,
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

describe('R11 desktop localized finger-to-shaft grasp (reach -> close -> lift)', () => {
  it('keeps hands hidden at cold start and snapshots resting tool poses', () => {
    const { mock, handsRoot, torch, toolsGroup } = makeMockEngine('live');
    mock.syncDesktopHeldHands();
    expect(handsRoot.visible).toBe(false);
    expect(torch.parent).toBe(toolsGroup);
    expect(torch.visible).toBe(true);
    expect(mock.lastRestingToolPoses.get('torch')?.pos.x).toBeCloseTo(22.4, 3);
  });

  it('reaches with open fingers, closes on resting torch shaft with zero drift, then lifts attached', () => {
    const { mock, state, handsRoot, left, right, torch, toolsGroup } = makeMockEngine('live');
    // Snapshot resting pose before pickup
    mock.syncDesktopHeldHands();
    const restPos = torch.position.clone();

    // Pickup torch -> starts reach phase (t = 1.0..1.24s)
    state.tools.inventory.torch.location = 'other_hand';
    mock.syncDesktopHeldHands();
    mock.syncCarriedTorchAndHands(0.016);

    expect(handsRoot.visible).toBe(true);
    expect(left.root.visible).toBe(true);
    expect(right.root.visible).toBe(false);
    expect(left.grip).toBe('relaxed');
    expect(torch.parent).toBe(toolsGroup);
    expect(torch.visible).toBe(true);
    expect(torch.position.distanceTo(restPos)).toBeCloseTo(0, 6);

    // Close phase (t = 1.30s): fingers close on resting shaft, prop stays stationary in crate
    state.elapsedSeconds = 1.30;
    mock.syncDesktopHeldHands();
    mock.syncCarriedTorchAndHands(0.016);
    expect(left.grip).toBe('torch');
    expect(torch.parent).toBe(toolsGroup);
    expect(torch.visible).toBe(true);
    expect(torch.position.distanceTo(restPos)).toBeCloseTo(0, 6);

    // Lift phase (t = 1.42s): mounts into left.toolMount and lifts smoothly
    state.elapsedSeconds = 1.42;
    mock.syncDesktopHeldHands();
    mock.syncCarriedTorchAndHands(0.016);
    expect(torch.parent).toBe(left.toolMount);
    expect(torch.visible).toBe(true);

    // Post-lift carry (t = 1.80s): grasp clears cleanly, torch remains mounted
    state.elapsedSeconds = 1.80;
    mock.syncDesktopHeldHands();
    mock.syncCarriedTorchAndHands(0.016);
    expect(mock.desktopGrasps.left).toBeUndefined();
    expect(torch.parent).toBe(left.toolMount);
  });

  it('runs right-hand reach -> close -> lift for prybar and cleanly handles drop + ground re-pickup', () => {
    const { mock, state, handsRoot, right, prybar, toolsGroup } = makeMockEngine('live');
    mock.syncDesktopHeldHands();
    const cratePos = prybar.position.clone();

    state.tools.inventory.prybar.location = 'main_hand';
    mock.syncDesktopHeldHands();
    expect(right.grip).toBe('relaxed');
    expect(prybar.parent).toBe(toolsGroup);
    expect(prybar.position.distanceTo(cratePos)).toBeCloseTo(0, 6);

    state.elapsedSeconds = 1.30;
    mock.syncDesktopHeldHands();
    expect(right.grip).toBe('prybar');
    expect(prybar.parent).toBe(toolsGroup);

    state.elapsedSeconds = 1.45;
    mock.syncDesktopHeldHands();
    expect(prybar.parent).toBe(right.toolMount);

    // Drop to ground (syncTools places dropped prop at ground world pose while in toolsGroup)
    state.tools.inventory.prybar.location = 'ground';
    mock.syncDesktopHeldHands();
    expect(prybar.parent).toBe(toolsGroup);
    expect(prybar.visible).toBe(true);
    expect(handsRoot.visible).toBe(false);
    expect(mock.desktopGrasps.right).toBeUndefined();

    // Next resting tick snapshots the new ground pose
    prybar.position.set(22.9, -1.1, 54.8);
    prybar.updateMatrixWorld(true);
    mock.syncDesktopHeldHands();

    // Re-pickup from ground starts a fresh reach phase at the ground position
    state.elapsedSeconds = 2.0;
    state.tools.inventory.prybar.location = 'main_hand';
    mock.syncDesktopHeldHands();
    expect(prybar.parent).toBe(toolsGroup);
    expect(prybar.position.x).toBeCloseTo(22.9, 3);
  });

  it('leaves capture mode, presenting XR, and performer clip completely untouched (including forearm continuation)', () => {
    const cap = makeMockEngine('capture', false);
    cap.state.tools.inventory.torch.location = 'other_hand';
    cap.mock.syncDesktopHeldHands();
    expect(cap.handsRoot.visible).toBe(false);
    expect(cap.torch.parent).toBe(cap.toolsGroup);
    expect(cap.left.forearmExt.visible).toBe(false);
    expect(cap.right.forearmExt.visible).toBe(false);

    const xr = makeMockEngine('live', true);
    xr.state.tools.inventory.torch.location = 'other_hand';
    xr.mock.syncDesktopHeldHands();
    expect(xr.handsRoot.visible).toBe(false);
    expect(xr.torch.parent).toBe(xr.toolsGroup);
    expect(xr.left.forearmExt.visible).toBe(false);

    const perf = makeMockEngine('live', false);
    (perf.mock as unknown as Record<string, unknown>).performerClip = { name: 'camp-motion' };
    perf.state.tools.inventory.torch.location = 'other_hand';
    perf.mock.syncDesktopHeldHands();
    expect(perf.handsRoot.visible).toBe(false);
    expect(perf.left.forearmExt.visible).toBe(false);
  });

  it('enables forearm continuation only during active desktop grasp/carry and hides it on drop', () => {
    const { mock, state, left, right } = makeMockEngine('live');
    mock.syncDesktopHeldHands();
    expect(left.forearmExt.visible).toBe(false);
    expect(right.forearmExt.visible).toBe(false);

    state.tools.inventory.torch.location = 'other_hand';
    mock.syncDesktopHeldHands();
    expect(left.forearmExt.visible).toBe(true);

    state.tools.inventory.torch.location = 'ground';
    mock.syncDesktopHeldHands();
    expect(left.forearmExt.visible).toBe(false);
    expect(right.forearmExt.visible).toBe(false);
  });
});

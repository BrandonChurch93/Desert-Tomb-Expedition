import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Engine } from './engine';

function makeFakeHandsPair() {
  const root = new THREE.Group();
  root.name = 'explorer_hands_pair';
  root.visible = false;

  const makeSide = (side: 'left' | 'right') => {
    const sideRoot = new THREE.Group();
    sideRoot.name = `explorer_hand_${side}`;
    const toolMount = new THREE.Group();
    toolMount.name = `explorer_tool_mount_${side}`;
    sideRoot.add(toolMount);
    root.add(sideRoot);
    let grip = 'relaxed';
    return {
      root: sideRoot,
      toolMount,
      setGrip: (g: string) => {
        grip = g;
      },
      getGrip: () => grip,
    };
  };

  const left = makeSide('left');
  const right = makeSide('right');
  return { root, left, right };
}

function makeEngineHarness() {
  const engine = Object.create(Engine.prototype) as any;
  engine.mode = 'live';
  engine.config = { clock: { tickHz: 60 } };
  engine.options = { mode: 'live', tier: 'rough', scene: 'blockout' };
  engine.camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
  engine.carriedTorchActive = false;
  engine.mountedToolsInHands = false;
  const handsPair = makeFakeHandsPair();
  const toolsGroup = new THREE.Group();
  const torchRoot = new THREE.Group();
  const prybarRoot = new THREE.Group();
  toolsGroup.add(torchRoot);
  toolsGroup.add(prybarRoot);

  const toolMeshes = new Map<string, THREE.Object3D>([
    ['torch', torchRoot],
    ['prybar', prybarRoot],
  ]);

  const inventory = {
    torch: { id: 'torch', location: 'camp_crate', lit: false },
    prybar: { id: 'prybar', location: 'camp_crate', lit: false },
    disc: { id: 'disc', location: 'camp_crate', lit: false },
    brush: { id: 'brush', location: 'rides_at', lit: false },
    key: { id: 'key', location: 'pedestal', lit: false },
    mask: { id: 'mask', location: 'sarcophagus', lit: false },
  };

  engine.blockout = {
    handsPair,
    toolsGroup,
    toolMeshes,
    torchAsset: {
      root: torchRoot,
      update: () => {},
      light: { intensity: 0, visible: false, color: new THREE.Color() },
    },
    simTimeS: 0,
    syncFromMechanisms: () => {},
    syncTools: () => {},
  };
  engine.walkSim = {
    state: {
      tick: 0,
      elapsedSeconds: 0,
      walker: { x: 23, y: -1.2, z: 55, yaw: 0, pitch: 0 },
      mechanisms: {},
      tools: {
        inventory,
        activeMessages: [],
        doorSealMessages: [],
        torchHolderId: null,
      },
    },
  };
  engine.scene = new THREE.Scene();
  engine.readingTestView = false;
  engine.sessionRig = null;
  engine.performerClip = null;
  engine.readingTestCamera = null;
  engine.customCamera = null;
  engine.lastDesktopTorchActive = false;

  return { engine, handsPair, toolsGroup, torchRoot, prybarRoot, inventory };
}

describe('desktop live carried hands wiring (R20)', () => {
  it('mounts already-loaded hands and held tools on pickup, unmounts on drop, and remounts on repick without changing tool state or gallery time', () => {
    const { engine, handsPair, toolsGroup, torchRoot, prybarRoot, inventory } = makeEngineHarness();

    // 1. Initial empty hands
    engine.syncBlockoutVisuals();
    expect(handsPair.root.visible).toBe(false);
    expect(torchRoot.parent).toBe(toolsGroup);
    expect(prybarRoot.parent).toBe(toolsGroup);

    // 2. Native pickup torch (unlit dark control) and pry bar
    inventory.torch.location = 'other_hand';
    inventory.prybar.location = 'main_hand';
    engine.syncBlockoutVisuals();

    expect(handsPair.root.visible).toBe(true);
    expect(handsPair.left.root.visible).toBe(true);
    expect(handsPair.right.root.visible).toBe(true);
    expect(torchRoot.parent).toBe(handsPair.left.toolMount);
    expect(prybarRoot.parent).toBe(handsPair.right.toolMount);
    expect(inventory.torch.lit).toBe(false);
    expect(engine.blockout.simTimeS).toBe(0);

    // 3. Light torch at oil lamp (tool state driven externally by WalkSimulation)
    inventory.torch.lit = true;
    engine.syncBlockoutVisuals();
    expect(engine.carriedTorchActive).toBe(true);
    expect(engine.blockout.simTimeS).toBe(0);

    // 4. Native drop both tools -> clean unmount and hands hidden
    inventory.prybar.location = 'ground';
    inventory.torch.location = 'ground';
    engine.syncBlockoutVisuals();
    expect(handsPair.root.visible).toBe(false);
    expect(torchRoot.parent).toBe(toolsGroup);
    expect(prybarRoot.parent).toBe(toolsGroup);
    expect(engine.carriedTorchActive).toBe(false);

    // 5. Native repick both tools -> clean remount with lit state preserved
    inventory.torch.location = 'other_hand';
    inventory.prybar.location = 'main_hand';
    engine.syncBlockoutVisuals();
    expect(handsPair.root.visible).toBe(true);
    expect(torchRoot.parent).toBe(handsPair.left.toolMount);
    expect(prybarRoot.parent).toBe(handsPair.right.toolMount);
    expect(engine.carriedTorchActive).toBe(true);
    expect(engine.blockout.simTimeS).toBe(0);
  });
});

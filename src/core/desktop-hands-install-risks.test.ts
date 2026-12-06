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

  return { root, left: makeSide('left'), right: makeSide('right') };
}

function makeHarness() {
  const engine = Object.create(Engine.prototype) as any;
  engine.mode = 'live';
  engine.config = { clock: { tickHz: 60 }, walk: { eyeHeightM: 1.67 } };
  engine.options = { mode: 'live', tier: 'rough', scene: 'blockout' };
  engine.scene = new THREE.Scene();
  engine.camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
  engine.scene.add(engine.camera);
  engine.format = { width: 1280, height: 720, fps: 60 };
  engine.clock = { stepped: true, release: () => {} };
  engine.setFormat = () => {};
  engine.placeBlockoutCamera = () => {};
  engine.finishSessionWaits = () => {};
  engine.readingTestView = false;
  engine.readingTestCamera = null;
  engine.customCamera = null;
  engine.performerClip = null;
  engine.sessionRig = null;
  engine.handsMotionPhaseS = 0;
  engine.carriedTorchActive = false;
  engine.mountedToolsInHands = false;

  const standInLight = new THREE.PointLight(0xffaa44, 0, 12, 2);
  standInLight.visible = false;
  engine.scene.add(standInLight);
  engine.carriedTorchLight = standInLight;

  const handsPair = makeFakeHandsPair();
  engine.scene.add(handsPair.root);

  const toolsGroup = new THREE.Group();
  engine.scene.add(toolsGroup);
  const torchRoot = new THREE.Group();
  const prybarRoot = new THREE.Group();
  const discRoot = new THREE.Group();
  const brushRoot = new THREE.Group();
  const keyRoot = new THREE.Group();
  const maskRoot = new THREE.Group();
  for (const r of [torchRoot, prybarRoot, discRoot, brushRoot, keyRoot, maskRoot]) {
    toolsGroup.add(r);
  }

  const torchLight = new THREE.PointLight(0xffaa44, 0, 12, 2);
  torchLight.visible = false;
  torchRoot.add(torchLight);

  const toolMeshes = new Map<string, THREE.Object3D>([
    ['torch', torchRoot],
    ['prybar', prybarRoot],
    ['disc', discRoot],
    ['brush', brushRoot],
    ['key', keyRoot],
    ['mask', maskRoot],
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
      light: torchLight,
    },
    simTimeS: 0,
    syncFromMechanisms: () => {},
    syncTools: () => {},
  };
  engine.walkSim = {
    state: {
      tick: 120,
      elapsedSeconds: 2.0,
      walker: { x: 23, y: -1.2, z: 55, eyeY: 0.47, yaw: 0, pitch: 0 },
      mechanisms: {},
      tools: {
        inventory,
        activeMessages: [],
        doorSealMessages: [],
        torchHolderId: null,
      },
    },
  };

  const countPointLights = () => {
    let n = 0;
    engine.scene.traverse((o: THREE.Object3D) => {
      if (o instanceof THREE.PointLight) n++;
    });
    return n;
  };

  return {
    engine,
    handsPair,
    toolsGroup,
    torchRoot,
    prybarRoot,
    discRoot,
    torchLight,
    standInLight,
    inventory,
    countPointLights,
  };
}

describe('R22 desktop carried hands installation risks', () => {
  it('handles empty, left-only, right-only, and both hands cleanly across 30 pickup/drop cycles without accumulating rigs or lights', () => {
    const h = makeHarness();
    const initialLights = h.countPointLights();
    const initialSceneChildren = h.engine.scene.children.length;

    for (let cycle = 0; cycle < 30; cycle++) {
      // 1. Both hands empty
      h.inventory.torch.location = 'camp_crate';
      h.inventory.torch.lit = false;
      h.inventory.prybar.location = 'camp_crate';
      h.engine.syncBlockoutVisuals();
      h.engine.syncCarriedTorchAndHands();
      expect(h.handsPair.root.visible).toBe(false);
      expect(h.torchRoot.parent).toBe(h.toolsGroup);
      expect(h.prybarRoot.parent).toBe(h.toolsGroup);
      expect(h.torchLight.visible).toBe(false);
      expect(h.standInLight.visible).toBe(false);

      // 2. Left hand only (torch, unlit)
      h.inventory.torch.location = 'other_hand';
      h.engine.syncBlockoutVisuals();
      h.engine.syncCarriedTorchAndHands();
      expect(h.handsPair.root.visible).toBe(true);
      expect(h.handsPair.left.root.visible).toBe(true);
      expect(h.handsPair.right.root.visible).toBe(false);
      expect(h.torchRoot.parent).toBe(h.handsPair.left.toolMount);
      expect(h.prybarRoot.parent).toBe(h.toolsGroup);
      expect(h.torchLight.visible).toBe(false);
      expect(h.standInLight.visible).toBe(false);

      // 3. Right hand only (pry bar)
      h.inventory.torch.location = 'ground';
      h.inventory.prybar.location = 'main_hand';
      h.engine.syncBlockoutVisuals();
      h.engine.syncCarriedTorchAndHands();
      expect(h.handsPair.root.visible).toBe(true);
      expect(h.handsPair.left.root.visible).toBe(false);
      expect(h.handsPair.right.root.visible).toBe(true);
      expect(h.torchRoot.parent).toBe(h.toolsGroup);
      expect(h.prybarRoot.parent).toBe(h.handsPair.right.toolMount);

      // 4. Both hands together (lit torch + pry bar) -> single light only (never doubled)
      h.inventory.torch.location = 'other_hand';
      h.inventory.torch.lit = true;
      h.engine.syncBlockoutVisuals();
      h.engine.syncCarriedTorchAndHands();
      expect(h.handsPair.root.visible).toBe(true);
      expect(h.handsPair.left.root.visible).toBe(true);
      expect(h.handsPair.right.root.visible).toBe(true);
      expect(h.torchRoot.parent).toBe(h.handsPair.left.toolMount);
      expect(h.prybarRoot.parent).toBe(h.handsPair.right.toolMount);
      expect(h.torchLight.visible).toBe(true);
      expect(h.standInLight.visible).toBe(false);
      expect(h.standInLight.intensity).toBe(0);
    }

    // Zero accumulation of rigs or lights after 30 full cycles
    expect(h.countPointLights()).toBe(initialLights);
    expect(h.engine.scene.children.length).toBe(initialSceneChildren);
    expect(h.handsPair.root.children.length).toBe(2);
    expect(h.handsPair.left.toolMount.children.length).toBe(1);
    expect(h.handsPair.right.toolMount.children.length).toBe(1);
  });

  it('entering and leaving a headset session does not leak carriedTorchActive or double the carried light', () => {
    const h = makeHarness();

    // Hold lit torch in desktop live play
    h.inventory.torch.location = 'other_hand';
    h.inventory.torch.lit = true;
    h.engine.syncBlockoutVisuals();
    h.engine.syncCarriedTorchAndHands();
    expect(h.engine.carriedTorchActive).toBe(true);
    expect(h.torchLight.visible).toBe(true);
    expect(h.standInLight.visible).toBe(false);

    // Enter headset session (beginSession)
    expect(h.engine.beginSession()).toBe(true);
    expect(h.engine.carriedTorchActive).toBe(false);
    expect(h.standInLight.visible).toBe(false);
    expect(h.standInLight.intensity).toBe(0);

    // Even if syncCarriedTorchAndHands runs during session, stand-in light must NOT turn on
    h.engine.syncCarriedTorchAndHands();
    expect(h.standInLight.visible).toBe(false);
    expect(h.standInLight.intensity).toBe(0);

    // Leave headset session (endSession) -> desktop live play restores cleanly with single light
    h.engine.endSession();
    h.engine.syncCarriedTorchAndHands();
    expect(h.handsPair.root.visible).toBe(true);
    expect(h.torchRoot.parent).toBe(h.handsPair.left.toolMount);
    expect(h.torchLight.visible).toBe(true);
    expect(h.standInLight.visible).toBe(false);
  });

  it('single-hand desktop live play does not leave the other hand invisible in film/capture mountToolsInHands', () => {
    const h = makeHarness();

    // Hold ONLY torch in left hand -> right hand hidden during desktop play
    h.inventory.torch.location = 'other_hand';
    h.inventory.prybar.location = 'camp_crate';
    h.engine.syncBlockoutVisuals();
    expect(h.handsPair.left.root.visible).toBe(true);
    expect(h.handsPair.right.root.visible).toBe(false);

    // Transition into film/capture path (unmount + mountToolsInHands)
    h.engine.unmountToolsFromHands();
    h.engine.mountToolsInHands(1.0);
    expect(h.handsPair.root.visible).toBe(true);
    expect(h.handsPair.left.root.visible).toBe(true);
    expect(h.handsPair.right.root.visible).toBe(true);
  });

  it('leaving desktop live play while holding disc unmounts disc back to toolsGroup cleanly', () => {
    const h = makeHarness();

    h.inventory.disc.location = 'main_hand';
    h.engine.syncBlockoutVisuals();
    expect(h.discRoot.parent).toBe(h.handsPair.right.toolMount);

    h.engine.beginSession();
    expect(h.discRoot.parent).toBe(h.toolsGroup);
  });
});

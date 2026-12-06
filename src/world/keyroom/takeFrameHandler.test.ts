/**
 * Round 29: the real take-frame handler, driven headlessly. Branch-only code evidence, not visual proof.
 *
 * Round 28 held the engine's side of the recorded inventory by matching the source text of `Engine.frame()`.
 * Here the engine itself runs in node: the real constructor, the real `reset()`, `step()`, `drawLive()`,
 * `loadTake('escape.walk')`, `frame(index)`, `setHandsMounted()` and `stepBlockoutLive()`, with the real
 * `BlockoutScene`. Nothing is drawn. The one boundary that is replaced is the GPU:
 *   - `Engine.init()` is not called (it asks the SDK's `World.create` for a WebGL2 canvas); its non-GPU lines are
 *     done here by hand (the scene is built and added, the tier and the format are set, `reset()` is called);
 *   - `engine.renderer` is a stand-in that counts nothing and draws nothing;
 *   - `engine.sampler.draw()` is a stand-in that does not call the per-sample drawing: it is the place a picture
 *     would be made, and there the test reads the scene (after the handler's own syncs, camera placement,
 *     carried-torch and hands sync, and the room culling the renderer would ask for).
 *
 * What is read at that place: the inventory against the actual hand mount (which mesh hangs from a hand, whether
 * the hands are drawn, whether a flame light burns) and the holder (the torch standing lit at the sarcophagus).
 *
 * The samples (the brief's): before the mask is lifted (the film's inward frames come from `step()` and
 * `drawLive()`: the key room going in, and the last tick before the lift), after the lift (frame 0 of the take),
 * and the key room on the way back (frame 450).
 *
 * Deliberate inspection (`setHandsMounted`) is held in its own block, apart from normal film playback.
 * The known edge (a hands mount after a take frame, then live steps) is recorded as it stands, not fixed here.
 */
import { afterAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import cfg from '../../../config/showcase.json';
import { BlockoutScene } from '../../scenes/blockout';
import { Engine } from '../../core/engine';
import { ALL_TOOL_IDS, IRON_TORCH_HOLDERS } from '../../hands/tools';
import { recordEscapeWalkTake } from '../../walk/simulation';
import { CARRIED_TORCH_DISTANCE } from '../../scene/carriedTorchByPlace';

// The SDK's World is only asked for in Engine.init(), which is the GPU boundary and is not called.
vi.mock('@iwsdk/core', () => ({ World: class {} }));

const SEED = 1922;
const SARCOPHAGUS_HOLDER = IRON_TORCH_HOLDERS.find((h) => h.id === 'holder_sarcophagus')!.position;

/** What stands in the scene at the place a picture would be made. */
interface Seen {
  tick: number;
  areaId: string;
  z: number;
  inventory: Record<string, string>;
  torchLit: boolean;
  torchHolderId: string | null;
  inAHand: string[];
  mounted: boolean;
  handsDrawn: boolean;
  /** Tool meshes hanging from a hand's mount, by tool id. */
  onAHandMount: string[];
  torchParent: 'left hand mount' | 'right hand mount' | 'world tools' | 'other';
  torchDrawn: boolean;
  torchWorld: [number, number, number];
  eyeToTorchM: number;
  torchToHolderM: number;
  flameLightOn: boolean;
  flameLightIntensity: number;
  standInLightOn: boolean;
  maskMeshDrawn: boolean;
  holderMeshDrawn: boolean;
}

interface Headless {
  engine: Engine;
  /** Every reading taken at the place a picture would be made, in order. */
  seen: Seen[];
  /** The reading of the last drawing asked for. */
  last: () => Seen;
  /** How often the stand-in renderer was asked to draw: stays 0. */
  gpuDraws: () => number;
}

function headlessEngine(): Headless {
  const engine = new Engine(cfg, { seed: SEED, preset: 'escape.walk', mode: 'capture', tier: 'rough', scene: 'blockout' });
  const e = engine as any;
  const seen: Seen[] = [];
  let gpuDraws = 0;
  // The GPU boundary: a renderer that draws nothing, a sampler that makes no picture.
  e.renderer = {
    info: { autoReset: true, render: { calls: 0, triangles: 0 } },
    shadowMap: { enabled: false },
    domElement: { style: {} },
    setSize: () => undefined,
    setRenderTarget: () => undefined,
    render: () => { gpuDraws += 1; },
  };
  e.sampler = {
    exposure: 1,
    setSize: () => undefined,
    draw: () => {
      // The renderer asks for the room culling of the drawing camera before it draws (Engine.init wires it so).
      e.cullRoomsFor(engine.camera);
      seen.push(look(engine));
      return new Uint8Array(0);
    },
  };
  // Engine.init()'s lines that need no GPU, in its order.
  const scene = new BlockoutScene(SEED, 'rough');
  engine.blockout = scene;
  engine.scene.background = new THREE.Color(0xdca56c);
  engine.scene.add(scene.root);
  engine.camera.near = 0.05;
  engine.camera.far = 360;
  engine.setTier('rough');
  engine.setFormat(engine.format.width, engine.format.height, engine.format.fps);
  engine.reset();
  return { engine, seen, last: () => seen[seen.length - 1], gpuDraws: () => gpuDraws };
}

function drawn(engine: Engine, obj: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) {
    if (!o.visible) return false;
    if (o === engine.scene) return true;
  }
  return false;
}

function look(engine: Engine): Seen {
  const e = engine as any;
  const scene = engine.blockout!;
  const s = engine.walkSim!.state;
  const tools = s.tools;
  const { left, right } = scene.handsPair;
  const torch = scene.toolMeshes.get('torch')!;
  const torchWorld = new THREE.Vector3();
  engine.scene.updateMatrixWorld(true);
  torch.getWorldPosition(torchWorld);
  const eye = new THREE.Vector3().setFromMatrixPosition(engine.camera.matrixWorld);
  const holder = new THREE.Vector3(...SARCOPHAGUS_HOLDER);
  const flame = scene.torchAsset.light;
  const standIn: THREE.PointLight | null = e.carriedTorchLight;
  const holderMesh = scene.root.getObjectByName('holder_sarcophagus')!;
  return {
    tick: s.tick,
    areaId: s.areaId,
    z: s.walker.z,
    inventory: Object.fromEntries(ALL_TOOL_IDS.map((id) => [id, tools.inventory[id].location])),
    torchLit: tools.inventory.torch.lit,
    torchHolderId: tools.torchHolderId,
    inAHand: ALL_TOOL_IDS.filter((id) => /_hand$/.test(tools.inventory[id].location)).map((id) => `${id}:${tools.inventory[id].location}`),
    mounted: e.mountedToolsInHands,
    handsDrawn: drawn(engine, scene.handsPair.root),
    onAHandMount: ALL_TOOL_IDS.filter((id) => {
      const p = scene.toolMeshes.get(id)?.parent;
      return p === left.toolMount || p === right.toolMount;
    }),
    torchParent: torch.parent === left.toolMount ? 'left hand mount' : torch.parent === right.toolMount ? 'right hand mount' : torch.parent === scene.toolsGroup ? 'world tools' : 'other',
    torchDrawn: drawn(engine, torch),
    torchWorld: [torchWorld.x, torchWorld.y, torchWorld.z],
    eyeToTorchM: eye.distanceTo(torchWorld),
    torchToHolderM: torchWorld.distanceTo(holder),
    flameLightOn: drawn(engine, flame) && flame.intensity > 0,
    flameLightIntensity: flame.intensity,
    standInLightOn: Boolean(standIn && drawn(engine, standIn) && standIn.intensity > 0),
    maskMeshDrawn: drawn(engine, scene.toolMeshes.get('mask')!),
    holderMeshDrawn: drawn(engine, holderMesh),
  };
}

const RANGE = CARRIED_TORCH_DISTANCE;
/** Frame 450 of the take at 30 frames a second is tick 900 of it: the key room on the way back (z -75.895). */
const AFTER_LIFT_FRAME = 0;
const KEY_RETURN_FRAME = 450;

describe('normal film playback of the take through the real Engine.frame(), nothing drawn (Round 29)', () => {
  const page = headlessEngine();
  const record = recordEscapeWalkTake(SEED, cfg.clock.tickHz);
  afterAll(() => page.engine.blockout?.dispose());
  const loaded = page.engine.loadTake('escape.walk');
  let afterLift: Seen;

  it('the page loads the take without a GPU and holds a frame for every second tick of the record', () => {
    expect(loaded.preset).toBe('escape.walk');
    expect(page.engine.format.fps).toBe(30);
    expect(loaded.ticks).toBe(record.length - 1);
    expect(loaded.frames).toBe(Math.floor((record.length - 1) / 2) + 1);
  });

  it('frame 0, the burial chamber after the mask is lifted: inventory, hand mount and holder agree on the torch', () => {
    const r = page.engine.frame(AFTER_LIFT_FRAME);
    expect(r.index).toBe(AFTER_LIFT_FRAME);
    afterLift = page.last();
    // the inventory, as the walk recorded it
    expect(afterLift.tick).toBe(record[0].tick);
    expect(afterLift.inventory.torch).toBe('rides_at');
    expect(afterLift.torchHolderId).toBe('holder_sarcophagus');
    expect(afterLift.torchLit).toBe(true);
    expect(afterLift.inAHand).toEqual(['mask:main_hand']);
    // the actual hand mount: nothing hangs from a hand, no hands are drawn
    expect(afterLift.mounted).toBe(false);
    expect(afterLift.onAHandMount).toEqual([]);
    expect(afterLift.handsDrawn).toBe(false);
    // the holder: the iron holder is drawn, the torch stands in it and burns, within reach of the eye
    expect(afterLift.holderMeshDrawn).toBe(true);
    expect(afterLift.torchParent).toBe('world tools');
    expect(afterLift.torchDrawn).toBe(true);
    expect(afterLift.torchToHolderM).toBeLessThan(1e-6);
    expect(afterLift.eyeToTorchM).toBeLessThan(RANGE);
    expect(afterLift.flameLightOn).toBe(true);
    expect(afterLift.standInLightOn).toBe(false);
    // recorded as it stands: the mask the inventory holds in the main hand is drawn in no hand
    expect(afterLift.maskMeshDrawn).toBe(false);
  });

  it('frame 450, the key room on the way back: the mask alone is held, nothing is mounted, the torch stays at its holder', () => {
    page.engine.frame(KEY_RETURN_FRAME);
    const back = page.last();
    expect(back.tick).toBe(record[2 * KEY_RETURN_FRAME].tick);
    expect(back.z).toBeCloseTo(-75.895, 3);
    expect(back.inAHand).toEqual(['mask:main_hand']);
    expect(back.inventory.torch).toBe('rides_at');
    expect(back.torchHolderId).toBe('holder_sarcophagus');
    expect(back.mounted).toBe(false);
    expect(back.onAHandMount).toEqual([]);
    expect(back.handsDrawn).toBe(false);
    expect(back.torchParent).toBe('world tools');
    expect(back.torchToHolderM).toBeLessThan(1e-6);
    expect(back.eyeToTorchM).toBeGreaterThan(2 * RANGE);
    expect(back.standInLightOn).toBe(false);
  });

  it('every sampled frame leaves the walk\'s own tools in the engine, in any order, and a frame reads the same again', () => {
    for (const index of [1768, 0, 900, 183, 450, 1, 1200]) {
      page.engine.frame(index);
      const snap = record[2 * index];
      const tools = page.engine.walkSim!.state.tools;
      expect(page.last().tick).toBe(snap.tick);
      expect(tools.inventory).toEqual(snap.tools.inventory);
      expect(tools.positions).toEqual(snap.tools.positions);
      expect(tools.torchHolderId).toBe(snap.tools.torchHolderId);
      expect(tools.inventory).not.toBe(snap.tools.inventory);
    }
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(afterLift);
    expect(page.gpuDraws()).toBe(0);
  });
});

describe('before the mask is lifted: the film\'s inward walk through the real Engine.step() and drawLive() (Round 29)', () => {
  const page = headlessEngine();
  afterAll(() => page.engine.blockout?.dispose());
  const state = () => page.engine.walkSim!.state;
  let beforeLift: Seen;

  it('the key room going in: the inventory holds the lit torch in the other hand; recorded as it stands, the engine mounts and lights nothing', () => {
    let guard = 0;
    while (state().areaId !== '6' && guard++ < 40000) page.engine.step(1);
    expect(state().areaId).toBe('6');
    page.engine.drawLive(true);
    const inward = page.last();
    expect(inward.z).toBeLessThan(-60);
    expect(inward.z).toBeGreaterThan(-80);
    // the inventory
    expect(inward.inventory.torch).toBe('other_hand');
    expect(inward.torchLit).toBe(true);
    expect(inward.torchHolderId).toBeNull();
    expect(inward.inAHand).toEqual(['torch:other_hand']);
    // the actual hand mount (the hands worker's path; not fixed here): no mount, no hands, no torch, no flame
    expect(inward.mounted).toBe(false);
    expect(inward.onAHandMount).toEqual([]);
    expect(inward.handsDrawn).toBe(false);
    expect(inward.torchDrawn).toBe(false);
    expect(inward.flameLightOn).toBe(false);
    expect(inward.standInLightOn).toBe(false);
    // the holder ahead stands empty
    expect(inward.torchToHolderM).toBeGreaterThan(2 * RANGE);
  });

  it('the burial chamber just before the lift: the torch stands in the sarcophagus holder and both hands are free', () => {
    let guard = 0;
    let atTheMask: Seen | null = null;
    while (!state().mechanisms.maskLifted && guard++ < 40000) {
      if (state().walker.z < -111.12) {
        page.engine.drawLive(true);
        atTheMask = page.last();
      }
      page.engine.step(1);
    }
    expect(state().mechanisms.maskLifted).toBe(true);
    expect(atTheMask).not.toBeNull();
    beforeLift = atTheMask!;
    expect(beforeLift.tick).toBe(state().tick - 1);
    expect(beforeLift.inventory.torch).toBe('rides_at');
    expect(beforeLift.torchHolderId).toBe('holder_sarcophagus');
    expect(beforeLift.torchLit).toBe(true);
    expect(beforeLift.inAHand).toEqual([]);
    expect(beforeLift.inventory.mask).toBe('sarcophagus');
    expect(beforeLift.mounted).toBe(false);
    expect(beforeLift.onAHandMount).toEqual([]);
    expect(beforeLift.handsDrawn).toBe(false);
    expect(beforeLift.holderMeshDrawn).toBe(true);
    expect(beforeLift.torchDrawn).toBe(true);
    expect(beforeLift.torchToHolderM).toBeLessThan(1e-6);
    expect(beforeLift.eyeToTorchM).toBeLessThan(RANGE);
  });

  it('recorded as it stands: on the walked page the torch in the holder has its flame light hidden, before the lift and in the take\'s frame 0 after it', () => {
    // The engine hid the flame light while the torch was carried unmounted; setting the torch in a holder does not show it again.
    expect(beforeLift.flameLightIntensity).toBeGreaterThan(0);
    expect(beforeLift.flameLightOn).toBe(false);
    page.engine.drawLive(true);
    const liftedByStep = page.last();
    expect(liftedByStep.inAHand).toEqual(['mask:main_hand']);
    expect(liftedByStep.torchHolderId).toBe('holder_sarcophagus');
    expect(liftedByStep.flameLightOn).toBe(false);

    page.engine.loadTake('escape.walk');
    page.engine.frame(AFTER_LIFT_FRAME);
    const walkedFrame0 = page.last();
    const fresh = headlessEngine();
    try {
      fresh.engine.loadTake('escape.walk');
      fresh.engine.frame(AFTER_LIFT_FRAME);
      // the same frame on a fresh page: the same inventory, mount and holder; the flame light alone differs
      expect(fresh.last().flameLightOn).toBe(true);
      expect(walkedFrame0.flameLightOn).toBe(false);
      expect({ ...walkedFrame0, flameLightOn: true }).toEqual(fresh.last());
    } finally {
      fresh.engine.blockout?.dispose();
    }
    expect(page.gpuDraws()).toBe(0);
  });
});

describe('deliberate inspection, apart from normal film playback (Round 29)', () => {
  const page = headlessEngine();
  afterAll(() => page.engine.blockout?.dispose());
  page.engine.loadTake('escape.walk');

  it('setHandsMounted(true) puts the lit torch in the left hand for a take frame; taken off, the frame reads as it did before', () => {
    page.engine.frame(AFTER_LIFT_FRAME);
    const normal = page.last();
    expect(normal.mounted).toBe(false);

    expect(page.engine.setHandsMounted(true)).toEqual({ mounted: true });
    page.engine.frame(AFTER_LIFT_FRAME);
    const inspected = page.last();
    expect(inspected.mounted).toBe(true);
    expect(inspected.inventory.torch).toBe('other_hand');
    expect(inspected.torchLit).toBe(true);
    expect(inspected.torchHolderId).toBeNull();
    expect(inspected.handsDrawn).toBe(true);
    expect(inspected.onAHandMount).toEqual(['torch', 'prybar']);
    expect(inspected.torchParent).toBe('left hand mount');
    expect(inspected.torchDrawn).toBe(true);
    expect(inspected.eyeToTorchM).toBeLessThan(1);
    expect(inspected.torchToHolderM).toBeGreaterThan(1);
    expect(inspected.flameLightOn).toBe(true);
    expect(inspected.standInLightOn).toBe(false);

    expect(page.engine.setHandsMounted(false)).toEqual({ mounted: false });
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(normal);
    expect(page.gpuDraws()).toBe(0);
  });

  it('recorded as it stands: an inspection still drawn earlier on the page leaves its own light or mount in a later take frame', () => {
    // a Phase 3 inspection still (the gallery's LOOK camera) leaves the stand-in carried light burning at the eye
    page.engine.still('gallery.look');
    page.engine.frame(KEY_RETURN_FRAME);
    const afterLook = page.last();
    expect(afterLook.inAHand).toEqual(['mask:main_hand']);
    expect(afterLook.torchHolderId).toBe('holder_sarcophagus');
    expect(afterLook.mounted).toBe(false);
    expect(afterLook.standInLightOn).toBe(true);
    // the hands inspection still leaves its mount: the take frame then keeps the torch in the hand
    page.engine.still('hands.test');
    page.engine.frame(KEY_RETURN_FRAME);
    const afterHands = page.last();
    expect(afterHands.mounted).toBe(true);
    expect(afterHands.inventory.torch).toBe('other_hand');
    expect(afterHands.torchParent).toBe('left hand mount');
    // taking the mount off returns the frame to the record
    page.engine.setHandsMounted(false);
    page.engine.frame(KEY_RETURN_FRAME);
    expect(page.last().mounted).toBe(false);
    expect(page.last().torchHolderId).toBe('holder_sarcophagus');
    expect(page.last().onAHandMount).toEqual([]);
    expect(page.gpuDraws()).toBe(0);
  });
});

describe('the known edge, recorded as it stands and not fixed in this patch (Round 29)', () => {
  it('a hands mount after a take frame, then a live tick: the inventory says holder while the torch mesh hangs from the hand mount, placed by world numbers', () => {
    const page = headlessEngine();
    try {
      page.engine.loadTake('escape.walk');
      page.engine.frame(KEY_RETURN_FRAME);
      page.engine.setHandsMounted(true);
      page.engine.stepBlockoutLive({ forward: 0, right: 0, turn: 0, run: false }, 1);
      page.engine.drawLive(true);
      const edge = page.last();
      // the inventory: still the record (a live tick does not consult the mount)
      expect(edge.inventory.torch).toBe('rides_at');
      expect(edge.torchHolderId).toBe('holder_sarcophagus');
      expect(edge.inAHand).toEqual(['mask:main_hand']);
      // the actual mount: the torch mesh is a child of the left hand's mount and is drawn
      expect(edge.mounted).toBe(true);
      expect(edge.handsDrawn).toBe(true);
      expect(edge.torchParent).toBe('left hand mount');
      expect(edge.torchDrawn).toBe(true);
      // and stands neither in the hand nor in the holder: the holder's world numbers were set inside the mount
      expect(edge.eyeToTorchM).toBeGreaterThan(2 * RANGE);
      expect(edge.torchToHolderM).toBeGreaterThan(2 * RANGE);
      expect(page.gpuDraws()).toBe(0);
    } finally {
      page.engine.blockout?.dispose();
    }
  });
});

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
 *
 * Round 30: the flame light of the torch standing in a holder is resolved from who holds the torch now, not from
 * what the last drawing left on the light. Round 29 recorded it stale (hidden after a walk, a camp drawing or a
 * still; carrying the inspection's colour, range and decay after a hands mount). The last block holds the
 * controls: cold against previously walked, an earlier drawing or seek, an earlier hands inspection, and the
 * holder and the hands after a reset. The mask and the carried torch that no hand shows stay a separate, open
 * issue: no inspection light and no mount is put on to cover them, and the tests say so.
 *
 * Round 31: the stand-in light at the eye is a staged view's own light (26 stills ask for it, at a camera set for
 * them, with no hand drawn). It was carried into ordinary play: a film frame after such a still held it at the
 * walker's eye beside the holder's flame, two lights for the one torch. The tests below trace the real ways out of
 * an inspection (the film's frame, a mount taken off at the walker's own eye, a camera set by hand afterwards, the
 * reset) and the fresh walk into holder use, and hold the inspection views themselves as they were.
 */
import { afterAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import cfg from '../../../config/showcase.json';
import { BlockoutScene } from '../../scenes/blockout';
import { Engine } from '../../core/engine';
import { ALL_TOOL_IDS, IRON_TORCH_HOLDERS } from '../../hands/tools';
import { recordEscapeWalkTake } from '../../walk/simulation';
import { CARRIED_TORCH_COLOR, CARRIED_TORCH_DECAY, CARRIED_TORCH_DISTANCE, evaluateCarriedTorchIntensity } from '../../scene/carriedTorchByPlace';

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
  /** The flame light's colour, range and decay as they stand on the light. */
  flameColor: string;
  flameRangeM: number;
  flameDecay: number;
  /** From the torch to its flame light, world metres: the light is where the torch is. */
  flameToTorchM: number;
  standInLightOn: boolean;
  /** The stand-in light as it burns (null while it is out or was never made): strength, colour, range, decay, metres from the eye. */
  standIn: { intensity: number; color: string; rangeM: number; decay: number; eyeToLightM: number } | null;
  /** A camera set for a view or by hand holds the eye (true), or the eye is the walker's own (false). */
  stagedCamera: boolean;
  /** How many lights burn for the one torch: its own flame light and the stand-in at the eye. */
  lightsForTheTorch: number;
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
  const flameWorld = new THREE.Vector3();
  flame.getWorldPosition(flameWorld);
  const standIn: THREE.PointLight | null = e.carriedTorchLight;
  const holderMesh = scene.root.getObjectByName('holder_sarcophagus')!;
  const flameOn = drawn(engine, flame) && flame.intensity > 0;
  const standInOn = Boolean(standIn && drawn(engine, standIn) && standIn.intensity > 0);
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
    flameLightOn: flameOn,
    flameLightIntensity: flame.intensity,
    flameColor: `#${flame.color.getHexString()}`,
    flameRangeM: flame.distance,
    flameDecay: flame.decay,
    flameToTorchM: flameWorld.distanceTo(torchWorld),
    standInLightOn: standInOn,
    standIn: standInOn && standIn
      ? { intensity: standIn.intensity, color: `#${standIn.color.getHexString()}`, rangeM: standIn.distance, decay: standIn.decay, eyeToLightM: eye.distanceTo(standIn.getWorldPosition(new THREE.Vector3())) }
      : null,
    stagedCamera: e.customCamera !== null,
    lightsForTheTorch: (flameOn ? 1 : 0) + (standInOn ? 1 : 0),
    maskMeshDrawn: drawn(engine, scene.toolMeshes.get('mask')!),
    holderMeshDrawn: drawn(engine, holderMesh),
  };
}

const RANGE = CARRIED_TORCH_DISTANCE;
/** The torch's own flame light as `src/hands/models.ts` builds it: what burns in a holder. */
const FLAME_AS_BUILT = { flameColor: '#ffae54', flameRangeM: 16, flameDecay: 1.65 };
/** The carried look of `config/look.json` (lightGroups.torch) that a hands inspection puts on the same light. */
const FLAME_AS_CARRIED = { flameColor: `#${new THREE.Color(CARRIED_TORCH_COLOR).getHexString()}`, flameRangeM: CARRIED_TORCH_DISTANCE, flameDecay: CARRIED_TORCH_DECAY };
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
    expect(afterLift).toMatchObject(FLAME_AS_BUILT);
    expect(afterLift.flameToTorchM).toBeLessThan(0.5);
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

  it('Round 30: the walk sets the torch in the holder and its flame light burns there from that drawing on', () => {
    // going in, the torch was carried and the engine had put the flame light out (the open hand-mount issue);
    // in the holder the light is the holder's again: on, as built, where the torch stands
    expect(beforeLift.flameLightOn).toBe(true);
    expect(beforeLift.flameLightIntensity).toBeGreaterThan(9);
    expect(beforeLift).toMatchObject(FLAME_AS_BUILT);
    expect(beforeLift.flameToTorchM).toBeLessThan(0.5);
    expect(beforeLift.standInLightOn).toBe(false);
    expect(beforeLift.mounted).toBe(false);
  });

  it('Round 30, cold against previously walked: after the lift by step() and in the take\'s frames the walked page reads as a cold page does', () => {
    // (Round 29 recorded the flame light hidden here: the engine hid it while the torch was carried and never showed it again.)
    page.engine.drawLive(true);
    const liftedByStep = page.last();
    expect(liftedByStep.inAHand).toEqual(['mask:main_hand']);
    expect(liftedByStep.torchHolderId).toBe('holder_sarcophagus');
    expect(liftedByStep.flameLightOn).toBe(true);
    expect(liftedByStep).toMatchObject(FLAME_AS_BUILT);

    page.engine.loadTake('escape.walk');
    const cold = headlessEngine();
    try {
      cold.engine.loadTake('escape.walk');
      for (const index of [AFTER_LIFT_FRAME, KEY_RETURN_FRAME, 183]) {
        page.engine.frame(index);
        cold.engine.frame(index);
        expect(cold.last().flameLightOn).toBe(true);
        expect(page.last()).toEqual(cold.last());
      }
    } finally {
      cold.engine.blockout?.dispose();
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
    expect(inspected).toMatchObject(FLAME_AS_CARRIED);
    expect(inspected.flameToTorchM).toBeLessThan(0.5);
    expect(inspected.standInLightOn).toBe(false);

    expect(page.engine.setHandsMounted(false)).toEqual({ mounted: false });
    page.engine.frame(AFTER_LIFT_FRAME);
    // Round 30: field for field, the flame light's colour, range and decay too (the inspection's look does not stay on it)
    expect(page.last()).toMatchObject(FLAME_AS_BUILT);
    expect(page.last()).toEqual(normal);
    expect(page.gpuDraws()).toBe(0);
  });

  it('an inspection still drawn earlier on the page: its stand-in light does not follow into a take frame (Round 31); recorded as it stands, the hands still\'s mount does', () => {
    // (Round 29 recorded the gallery still's stand-in light burning at the eye in the later take frame.)
    page.engine.still('gallery.look');
    expect(page.last().standInLightOn).toBe(true);
    page.engine.frame(KEY_RETURN_FRAME);
    const afterLook = page.last();
    expect(afterLook.inAHand).toEqual(['mask:main_hand']);
    expect(afterLook.torchHolderId).toBe('holder_sarcophagus');
    expect(afterLook.mounted).toBe(false);
    expect(afterLook.standInLightOn).toBe(false);
    expect(afterLook.lightsForTheTorch).toBe(1);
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

describe('Round 30: the holder torch\'s flame light comes from who holds the torch now, not from the last drawing', () => {
  const cold = headlessEngine();
  cold.engine.loadTake('escape.walk');
  cold.engine.frame(AFTER_LIFT_FRAME);
  const coldFrame0 = cold.last();
  cold.engine.frame(KEY_RETURN_FRAME);
  const coldReturn = cold.last();
  const page = headlessEngine();
  page.engine.loadTake('escape.walk');
  afterAll(() => {
    cold.engine.blockout?.dispose();
    page.engine.blockout?.dispose();
  });
  /** Normal playback: nothing is mounted and no inspection light burns, and the open mask and hand issue is not covered. */
  const expectPlainPlayback = (r: Seen): void => {
    expect(r.mounted).toBe(false);
    expect(r.onAHandMount).toEqual([]);
    expect(r.handsDrawn).toBe(false);
    expect(r.standInLightOn).toBe(false);
    expect(r.inAHand).toEqual(['mask:main_hand']);
    expect(r.maskMeshDrawn).toBe(false);
  };

  it('the cold page: frame 0 and the later return both hold the flame light on, as built, at the torch in its holder', () => {
    for (const r of [coldFrame0, coldReturn]) {
      expect(r.torchHolderId).toBe('holder_sarcophagus');
      expect(r.torchToHolderM).toBeLessThan(1e-6);
      expect(r.flameLightOn).toBe(true);
      expect(r).toMatchObject(FLAME_AS_BUILT);
      expect(r.flameToTorchM).toBeLessThan(0.5);
      expectPlainPlayback(r);
    }
    expect(coldFrame0.eyeToTorchM).toBeLessThan(RANGE);
    expect(coldReturn.eyeToTorchM).toBeGreaterThan(2 * RANGE);
  });

  it('an earlier drawing with the torch elsewhere (the camp, a still, a seek between them) leaves nothing on the light', () => {
    // the camp: the torch lies unlit in the crate, its flame light is out
    page.engine.reset();
    page.engine.drawLive(true);
    const camp = page.last();
    expect(camp.inventory.torch).toBe('camp_crate');
    expect(camp.torchLit).toBe(false);
    expect(camp.flameLightOn).toBe(false);
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(coldFrame0);
    // a judged still of the key room, then a seek to the return and back
    page.engine.still('keyroom.test');
    expect(page.last().flameLightOn).toBe(false);
    page.engine.frame(KEY_RETURN_FRAME);
    expect(page.last()).toEqual(coldReturn);
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(coldFrame0);
    expect(page.gpuDraws()).toBe(0);
  });

  it('an earlier hands inspection: its look stays on the mounted torch only; mount off, the holder\'s light is as built again', () => {
    page.engine.setHandsMounted(true);
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toMatchObject({ mounted: true, torchParent: 'left hand mount', flameLightOn: true, ...FLAME_AS_CARRIED });
    page.engine.setHandsMounted(false);
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(coldFrame0);
    // the hands inspection still (hands.test) and its mount, then the mount taken off
    page.engine.still('hands.test');
    expect(page.last()).toMatchObject({ mounted: true, flameLightOn: true, ...FLAME_AS_CARRIED });
    page.engine.setHandsMounted(false);
    page.engine.frame(KEY_RETURN_FRAME);
    // The holder's own light is as on a cold page, and (Round 31) the still's stand-in light at the eye is out:
    // the frame reads as on a cold page in every field.
    expect(page.last()).toEqual(coldReturn);
    expect(page.last()).toMatchObject({ flameLightOn: true, ...FLAME_AS_BUILT });
    expect(page.gpuDraws()).toBe(0);
  });

  it('the holder after a reset: the light goes out with the torch back in the crate and burns again in the next frame of the take', () => {
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last().flameLightOn).toBe(true);
    page.engine.reset();
    page.engine.drawLive(true);
    const camp = page.last();
    expect(camp.torchHolderId).toBeNull();
    expect(camp.flameLightOn).toBe(false);
    expect(camp.torchToHolderM).toBeGreaterThan(2 * RANGE);
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(coldFrame0);
  });

  it('the holder with the torch put out: the light is off while the torch in the holder is unlit, and on again with the take\'s next frame', () => {
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(coldFrame0);
    page.engine.walkSim!.state.tools.inventory.torch.lit = false;
    page.engine.drawLive(true);
    expect(page.last()).toMatchObject({ torchHolderId: 'holder_sarcophagus', torchLit: false, flameLightOn: false });
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(coldFrame0);
  });

  it('the hands after a reset: a mount dropped by reset() leaves no hand, no mounted mesh and no carried look in the take\'s frames', () => {
    page.engine.setHandsMounted(true);
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toMatchObject({ mounted: true, ...FLAME_AS_CARRIED });
    page.engine.reset();
    page.engine.drawLive(true);
    const camp = page.last();
    expect(camp.mounted).toBe(false);
    expect(camp.handsDrawn).toBe(false);
    expect(camp.onAHandMount).toEqual([]);
    expect(camp.flameLightOn).toBe(false);
    page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toEqual(coldFrame0);
    page.engine.frame(KEY_RETURN_FRAME);
    expect(page.last()).toEqual(coldReturn);
    expect(page.gpuDraws()).toBe(0);
  });
});

/** Every still that asks for the stand-in light at its own camera (MEASURED through still(), Round 31). */
const STAND_IN_STILLS = [
  'gallery.look', 'gallery.test', 'scorpion.test', 'scorpion.fit', 'burial.mask.close', 'burial.mummy.close',
  'gallery.king1.close', 'gallery.king2.close', 'gallery.king2.face', 'gallery.king3.close', 'gallery.king3.feet',
  'gallery.king4.close', 'gallery.king5.close', 'gallery.king6.close', 'gallery.king7.close', 'gallery.king7.front',
  'gallery.king8.close', 'mechanisms.keyroom', 'pillars.s04', 'treasury.s05', 'corridors.pillars', 'corridors.gallery',
];
/** Stills that ask for no stand-in light. */
const PLAIN_STILLS = ['keyroom.test', 'burial.test', 'exterior.camp', 'ramp.s03', 'escape.s12'];
const STAND_IN_AS_ASKED = { color: `#${new THREE.Color(CARRIED_TORCH_COLOR).getHexString()}`, rangeM: CARRIED_TORCH_DISTANCE, decay: CARRIED_TORCH_DECAY };
const IDLE = { forward: 0, right: 0, turn: 0, run: false };
const LAST_FRAME = 1768;

describe('Round 31: the stand-in light at the eye is a staged view\'s own; it does not pass into ordinary play, and one torch has one light', () => {
  const cold = headlessEngine();
  cold.engine.loadTake('escape.walk');
  const coldFrames = [AFTER_LIFT_FRAME, KEY_RETURN_FRAME, LAST_FRAME].map((i) => { cold.engine.frame(i); return cold.last(); });
  const page = headlessEngine();
  page.engine.loadTake('escape.walk');
  afterAll(() => { cold.engine.blockout?.dispose(); page.engine.blockout?.dispose(); });
  /**
   * What the picture can show of the torch's own light: while that light is out, the colour, range and decay last
   * written to it draw nothing (they are written again whenever it is lit), so they are left out of a comparison.
   */
  const shown = (r: Seen): Seen | Record<string, unknown> => (r.flameLightOn ? r : { ...r, flameColor: null, flameRangeM: null, flameDecay: null });
  /** The view's tick, where every still stands. */
  const stillIntensity = (tick: number): number => evaluateCarriedTorchIntensity(tick / cfg.clock.tickHz);

  it('inside the view, as asked: each still that asks for it holds the stand-in at its own camera, as config/look.json gives it, and it is the only light of the torch', () => {
    for (const view of STAND_IN_STILLS) {
      page.engine.still(view);
      const r = page.last();
      expect(r.stagedCamera, view).toBe(true);
      expect(r.standIn, view).toMatchObject(STAND_IN_AS_ASKED);
      expect(r.standIn!.intensity, view).toBeCloseTo(stillIntensity(r.tick), 10);
      // at the flame of a torch held by a walker standing at the camera's place in plan (kit/04-LOOK.md): near the eye
      expect(r.standIn!.eyeToLightM, view).toBeLessThan(2.5);
      // the staged state keeps the torch unlit in its crate at the camp: the stand-in is the one light
      expect(r.inventory.torch, view).toBe('camp_crate');
      expect(r.flameLightOn, view).toBe(false);
      expect(r.lightsForTheTorch, view).toBe(1);
      expect(r.mounted, view).toBe(false);
    }
    for (const view of PLAIN_STILLS) {
      page.engine.still(view);
      expect(page.last().lightsForTheTorch, view).toBe(0);
    }
    // the hands inspection: the mounted torch's own light with the carried look, the stand-in out
    page.engine.still('hands.test');
    expect(page.last()).toMatchObject({ mounted: true, torchParent: 'left hand mount', flameLightOn: true, standIn: null, lightsForTheTorch: 1, ...FLAME_AS_CARRIED });
    expect(page.last().flameLightIntensity).toBeCloseTo(stillIntensity(page.last().tick), 10);
    expect(page.gpuDraws()).toBe(0);
  });

  it('out of the view into the film: after every such still the take\'s frames read as on a cold page, the holder\'s flame alone', () => {
    for (const view of [...STAND_IN_STILLS, 'hands.test']) {
      page.engine.still(view);
      if (view === 'hands.test') page.engine.setHandsMounted(false);
      [AFTER_LIFT_FRAME, KEY_RETURN_FRAME, LAST_FRAME].forEach((i, k) => {
        page.engine.frame(i);
        expect(page.last(), `${view}, frame ${i}`).toEqual(coldFrames[k]);
      });
    }
    for (const r of coldFrames) {
      expect(r.stagedCamera).toBe(false);
      expect(r).toMatchObject({ torchHolderId: 'holder_sarcophagus', flameLightOn: true, standIn: null, lightsForTheTorch: 1, ...FLAME_AS_BUILT });
    }
    expect(page.gpuDraws()).toBe(0);
  });

  it('a film frame, then a camera set by hand beside the holder: no stand-in comes back from a still drawn before', () => {
    const beside: [number, number, number] = [-0.6, -1.4, -110.25];
    const at: [number, number, number] = [-1.85, -1.5, -110.25];
    cold.engine.frame(AFTER_LIFT_FRAME); cold.engine.setCamera(beside, at, 50); cold.engine.drawLive(true);
    page.engine.still('gallery.look'); page.engine.frame(AFTER_LIFT_FRAME); page.engine.setCamera(beside, at, 50); page.engine.drawLive(true);
    expect(page.last()).toEqual(cold.last());
    expect(page.last()).toMatchObject({ stagedCamera: true, flameLightOn: true, standIn: null, lightsForTheTorch: 1 });
    expect(page.last().eyeToTorchM).toBeLessThan(1.5);
  });

  it('the deliberate inspection stays: the stand-ins audit\'s own sequence (a still, hands off and on, a camera set) holds one light each time', () => {
    const eye: [number, number, number] = [-2.2, -1.85, -73.0];
    const holderGallery: [number, number, number] = [-3.3, -2.0, -73.0];
    page.engine.still('gallery.look');
    page.engine.setHandsMounted(false); page.engine.setCamera(eye, holderGallery, 50); page.engine.drawLive(true);
    expect(page.last().standIn).toMatchObject(STAND_IN_AS_ASKED);
    expect(page.last().standIn!.eyeToLightM).toBeLessThan(1.1);
    expect(page.last()).toMatchObject({ mounted: false, flameLightOn: false, lightsForTheTorch: 1 });
    page.engine.setHandsMounted(true, 1.0); page.engine.setCamera(eye, holderGallery, 50); page.engine.drawLive(true);
    expect(page.last()).toMatchObject({ mounted: true, flameLightOn: true, standIn: null, lightsForTheTorch: 1, ...FLAME_AS_CARRIED });
    page.engine.setHandsMounted(false); page.engine.setCamera(eye, holderGallery, 50); page.engine.drawLive(true);
    expect(page.last().standIn).toMatchObject(STAND_IN_AS_ASKED);
    expect(page.last().lightsForTheTorch).toBe(1);
    // and the mount asked for in the film stays in the film's frame, with the torch's own light and no stand-in
    page.engine.still('hands.test'); page.engine.frame(AFTER_LIFT_FRAME);
    expect(page.last()).toMatchObject({ mounted: true, torchParent: 'left hand mount', flameLightOn: true, standIn: null, lightsForTheTorch: 1, ...FLAME_AS_CARRIED });
    page.engine.setHandsMounted(false);
  });

  it('a mount taken off at the walker\'s own eye leaves no lamp there: the page that drew a view before reads as the cold page', () => {
    const mountOnOff = (h: Headless): Seen[] => {
      h.engine.reset(); h.engine.drawLive(true); const before = h.last();
      h.engine.setHandsMounted(true); h.engine.drawLive(true); const on = h.last();
      h.engine.setHandsMounted(false); h.engine.stepBlockoutLive(IDLE, 1); h.engine.drawLive(true); const off = h.last();
      return [before, on, off];
    };
    page.engine.still('gallery.look');
    const used = mountOnOff(page);
    const fresh = mountOnOff(cold);
    expect(used.map(shown)).toEqual(fresh.map(shown));
    expect(used[1]).toMatchObject({ stagedCamera: false, mounted: true, flameLightOn: true, standIn: null, lightsForTheTorch: 1, ...FLAME_AS_CARRIED });
    // the torch lies unlit in its crate: no light burns for it
    expect(used[2]).toMatchObject({ stagedCamera: false, mounted: false, torchLit: false, lightsForTheTorch: 0 });
    expect(used[2].inventory.torch).toBe('camp_crate');
  });

  it('from a fresh walk into holder use, and the same walk after a view and a reset: never two lights, one in each holder, and both pages read alike', () => {
    const walk = (h: Headless): Seen[] => {
      const out: Seen[] = [];
      const st = () => h.engine.walkSim!.state;
      let was = '';
      while (st().tick < 20700) {
        h.engine.step(1);
        const t = st().tools;
        const now = `${t.inventory.torch.location}/${t.inventory.torch.lit}/${t.torchHolderId}`;
        if (now !== was || st().tick % 1500 === 0) { was = now; h.engine.drawLive(true); out.push(h.last()); }
      }
      return out;
    };
    cold.engine.reset();
    const fresh = walk(cold);
    page.engine.still('gallery.look'); page.engine.reset();
    const used = walk(page);
    expect(used.map(shown)).toEqual(fresh.map(shown));
    const holders = new Set<string>();
    for (const r of fresh) {
      expect(r.stagedCamera).toBe(false);
      expect(r.standIn).toBeNull();
      expect(r.lightsForTheTorch).toBeLessThanOrEqual(1);
      if (r.torchHolderId !== null && r.torchLit) {
        holders.add(r.torchHolderId);
        expect(r).toMatchObject({ flameLightOn: true, lightsForTheTorch: 1, ...FLAME_AS_BUILT });
        expect(r.flameToTorchM).toBeLessThan(0.5);
      } else {
        // carried with no mount (the open hand-mount issue) or still in its crate: no light, and none is put on here
        expect(r.lightsForTheTorch).toBe(0);
      }
    }
    expect([...holders].sort()).toEqual(['holder_door_seal', 'holder_sarcophagus']);
    expect(page.gpuDraws()).toBe(0);
  }, 30000);

  it('recorded as it stands: a staged view held while the walk runs on unseen keeps its own lamp when the unseen torch is set in a holder far off', () => {
    // (the page with view=gallery.look and mode=autopilot: the camera stays the view's, so the view is not left)
    page.engine.still('gallery.look');
    const st = () => page.engine.walkSim!.state;
    while (st().tools.torchHolderId === null && st().tick < 6000) page.engine.step(1);
    page.engine.drawLive(true);
    const r = page.last();
    expect(r.stagedCamera).toBe(true);
    expect(r.torchHolderId).toBe('holder_door_seal');
    expect(r.standIn).toMatchObject(STAND_IN_AS_ASKED);
    expect(r.flameLightOn).toBe(true);
    // the two lights stand further apart than both ranges together: no surface is lit by both
    expect(r.eyeToTorchM).toBeGreaterThan(FLAME_AS_BUILT.flameRangeM + CARRIED_TORCH_DISTANCE);
    page.engine.reset();
  }, 30000);
});

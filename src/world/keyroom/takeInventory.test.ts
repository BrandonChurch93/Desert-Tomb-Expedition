// Round 28: the recorded film walk (the `escape.walk` take) reproduces the walk's own tool inventory.
// Source only: the walk's own simulation, the take's own recorder and the scene's own sync, run in node.
// No picture is drawn.
//
// Before this round `Engine.frame()` wrote a fixed inventory over every frame of the take: torch lit in the
// other hand, key in the sarcophagus. The walk itself sets the torch in the standing iron holder beside the
// sarcophagus before the mask is lifted and carries the mask alone through the whole escape. Now each
// snapshot of the take carries the tools as the walk had them at that tick, and `frame()` writes those.
//
// Three samples of the recorded walk are held here:
//   1. inward, the key room going in: the lit torch in the other hand, in no holder;
//   2. the burial chamber after the mask is lifted (the take's first frame): the torch lit in the sarcophagus
//      holder and lighting from there, the mask in the main hand;
//   3. the key room's return doorway: the mask alone in a hand, the torch still in its holder, out of reach.
// The take itself holds no inward frame (it starts as the mask is lifted). The inward sample is the same
// walk's record put through the same two functions the take uses, so that nothing is forced either way.
//
// The route is not changed. The kit: `kit/02-SUBJECT.md`, What the walker can do, row "Frees a hand" ("The torch
// stays lit in the holder and is taken back"), and Point 9 ("In the escape the walker carries the mask in the
// main hand ... the torch may be carried, but the fires already lit light the way"): no cue of the escape
// requires the torch to be taken back. `kit/04-LOOK.md`, 3. The light: "One flame, carried in the hand or set
// in an iron holder, and it lights from where it is."

import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from '../../scenes/blockout';
import {
  WalkSimulation,
  applyTakeSnapshotTools,
  buildFullRouteScript,
  recordEscapeWalkTake,
  takeSnapshotOf,
  type EscapeTakeSnapshot,
} from '../../walk/simulation';
import { ALL_TOOL_IDS, IRON_TORCH_HOLDERS, createToolSystemState, type ToolSystemState } from '../../hands/tools';
import { CARRIED_TORCH_DISTANCE } from '../../scene/carriedTorchByPlace';

const SEED = 1922;
const TICK_HZ = 60;
/** The return doorway's stand used in Rounds 26 and 27: the first escape tick at or past z -75.9. */
const RETURN_Z = -75.9;
const SARCOPHAGUS_HOLDER = IRON_TORCH_HOLDERS.find((h) => h.id === 'holder_sarcophagus')!.position;

/** The same walk, recorded tick by tick with the take's own snapshot maker: the inward sample and the truth for the escape. */
function recordWholeWalk(includeTreasury = false): { inward: EscapeTakeSnapshot; escape: Map<number, EscapeTakeSnapshot> } {
  const sim = new WalkSimulation(SEED, TICK_HZ);
  let inward: EscapeTakeSnapshot | null = null;
  const escape = new Map<number, EscapeTakeSnapshot>();
  sim.onTick = (s) => {
    if (!s.mechanisms.escapeActive) {
      if (!inward && s.areaId === '6') inward = takeSnapshotOf(s);
      return;
    }
    escape.set(s.tick, takeSnapshotOf(s));
  };
  sim.runScript(buildFullRouteScript({ includeTreasury, escapeRun: true }));
  if (!inward) throw new Error('the walk never reached the key room going in');
  return { inward, escape };
}

/** The tool state a fresh page has before any frame of the take: everything where the camp has it. */
function freshPageTools(): ToolSystemState {
  return createToolSystemState();
}

/** The tool state the take's frames had before this round: the fixed pin of `Engine.frame()`, word for word. */
function oldPinTools(): ToolSystemState {
  const tools = createToolSystemState();
  const inv = tools.inventory;
  inv.torch.location = 'other_hand';
  inv.torch.lit = true;
  inv.mask.location = 'main_hand';
  inv.prybar.location = 'rides_at';
  inv.disc.location = 'door_slab_embedded';
  inv.key.location = 'sarcophagus';
  return tools;
}

/** What `Engine.frame()` does with the tools of one frame of the take: the snapshot's record over whatever stood before. */
function filmFrameTools(snap: EscapeTakeSnapshot, before: ToolSystemState): ToolSystemState {
  applyTakeSnapshotTools(before, snap);
  return before;
}

/** What `Engine.frame()` does to the scene after that: sync, step the units to the snapshot's tick, sync again. */
function filmFrameSync(scene: BlockoutScene, snap: EscapeTakeSnapshot, tools: ToolSystemState): void {
  scene.syncFromMechanisms(snap.mechanisms, []);
  scene.syncTools(tools);
  scene.step(snap.tick, 1 / TICK_HZ);
  scene.syncFromMechanisms(snap.mechanisms, []);
  scene.syncTools(tools);
}

function drawnUnderRoot(scene: BlockoutScene, obj: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) {
    if (!o.visible) return false;
    if (o === scene.root) return true;
  }
  return false;
}

function toolsInAHand(tools: Pick<ToolSystemState, 'inventory'>): string[] {
  return ALL_TOOL_IDS.filter((id) => {
    const loc = tools.inventory[id].location;
    return loc === 'main_hand' || loc === 'other_hand';
  }).map((id) => `${id}:${tools.inventory[id].location}`);
}

describe('the recorded film walk reproduces the recorded torch and holder inventory (Round 28)', () => {
  const walk = recordWholeWalk();
  const take = recordEscapeWalkTake(SEED, TICK_HZ);
  const afterMaskLift = take[0];
  const keyReturn = take.find((s) => s.z >= RETURN_Z)!;
  let shared: BlockoutScene | null = null;
  const sceneOnce = (): BlockoutScene => (shared ??= new BlockoutScene(SEED));
  afterAll(() => shared?.dispose());

  it('every snapshot of the take carries the tools as the walk had them at that tick', () => {
    expect(take.length).toBeGreaterThan(1000);
    expect(take.length).toBe(walk.escape.size);
    let differing = 0;
    for (const snap of take) {
      const truth = walk.escape.get(snap.tick)!;
      if (JSON.stringify(snap.tools) !== JSON.stringify(truth.tools)) differing += 1;
    }
    expect(differing).toBe(0);
    // through the whole escape nothing but the mask is ever in a hand
    const handsSeen = new Set(take.map((s) => toolsInAHand(s.tools).join(',')));
    expect([...handsSeen]).toEqual(['mask:main_hand']);
  });

  it('a frame of the take holds the recorded inventory whatever stood before it: a fresh page or the old pin', () => {
    for (const snap of [afterMaskLift, keyReturn, take[take.length - 1]]) {
      const fromFresh = filmFrameTools(snap, freshPageTools());
      const fromOldPin = filmFrameTools(snap, oldPinTools());
      for (const got of [fromFresh, fromOldPin]) {
        expect(got.inventory).toEqual(snap.tools.inventory);
        expect(got.positions).toEqual(snap.tools.positions);
        expect(got.torchHolderId).toBe(snap.tools.torchHolderId);
      }
      // the record is copied, never shared: a later live step cannot write into the take
      expect(fromFresh.inventory.torch).not.toBe(snap.tools.inventory.torch);
      expect(fromFresh.positions.torch).not.toBe(snap.tools.positions.torch);
    }
  });

  it('inward, the key room going in: the lit torch is in the other hand and in no holder', () => {
    const { inward } = walk;
    expect(inward.areaId).toBe('6');
    expect(inward.mechanisms.escapeActive).toBe(false);
    const tools = filmFrameTools(inward, freshPageTools());
    expect(tools.inventory.torch.location).toBe('other_hand');
    expect(tools.inventory.torch.lit).toBe(true);
    expect(tools.torchHolderId).toBeNull();
    expect(tools.inventory.mask.location).toBe('sarcophagus');
    // the torch travels with the walker, within an arm of the eye
    const eye = new THREE.Vector3(inward.x, inward.eyeY, inward.z);
    expect(eye.distanceTo(new THREE.Vector3(...tools.positions.torch))).toBeLessThan(1);

    const scene = sceneOnce();
    filmFrameSync(scene, inward, tools);
    // it stands in no holder of the world (drawing it in the hand is the hands' own path, not this one)
    const torch = scene.toolMeshes.get('torch')!;
    expect(drawnUnderRoot(scene, torch)).toBe(false);
  });

  it('the burial chamber after the mask is lifted: the torch burns in the sarcophagus holder and the mask is in the main hand', () => {
    expect(afterMaskLift.mechanisms.escapeActive).toBe(true);
    expect(afterMaskLift.mechanisms.maskLifted).toBe(true);
    expect(afterMaskLift.areaId).toBe('9');
    const tools = filmFrameTools(afterMaskLift, oldPinTools());
    expect(tools.inventory.torch.location).toBe('rides_at');
    expect(tools.inventory.torch.lit).toBe(true);
    expect(tools.torchHolderId).toBe('holder_sarcophagus');
    expect(tools.positions.torch).toEqual([...SARCOPHAGUS_HOLDER]);
    expect(toolsInAHand(tools)).toEqual(['mask:main_hand']);
    expect(tools.inventory.prybar.location).toBe('rides_at');
    expect(tools.inventory.key.location).toBe('rides_at');
    expect(tools.inventory.disc.location).toBe('door_slab_embedded');

    const scene = sceneOnce();
    filmFrameSync(scene, afterMaskLift, tools);
    const torch = scene.toolMeshes.get('torch')!;
    const flameLight = scene.torchAsset.light;
    const world = new THREE.Vector3();
    expect(drawnUnderRoot(scene, torch)).toBe(true);
    torch.getWorldPosition(world);
    expect(world.toArray()).toEqual([...SARCOPHAGUS_HOLDER]);
    // it lights from where it is: the flame's own light, within reach of the walker beside the sarcophagus
    expect(drawnUnderRoot(scene, flameLight)).toBe(true);
    expect(flameLight.intensity).toBeGreaterThan(0);
    const eye = new THREE.Vector3(afterMaskLift.x, afterMaskLift.eyeY, afterMaskLift.z);
    expect(eye.distanceTo(world)).toBeLessThan(CARRIED_TORCH_DISTANCE);
    expect(drawnUnderRoot(scene, scene.handsPair.root)).toBe(false);
  });

  it('the key room return: the mask alone is in a hand and the torch stands in its holder, out of reach', () => {
    expect(keyReturn.z).toBeGreaterThanOrEqual(RETURN_Z);
    expect(keyReturn.z).toBeLessThan(RETURN_Z + 0.1);
    const tools = filmFrameTools(keyReturn, oldPinTools());
    expect(toolsInAHand(tools)).toEqual(['mask:main_hand']);
    expect(tools.inventory.torch.location).toBe('rides_at');
    expect(tools.inventory.torch.lit).toBe(true);
    expect(tools.torchHolderId).toBe('holder_sarcophagus');
    expect(tools.positions.torch).toEqual([...SARCOPHAGUS_HOLDER]);

    const scene = sceneOnce();
    filmFrameSync(scene, keyReturn, tools);
    const torch = scene.toolMeshes.get('torch')!;
    const world = new THREE.Vector3();
    expect(drawnUnderRoot(scene, torch)).toBe(true);
    torch.getWorldPosition(world);
    expect(world.toArray()).toEqual([...SARCOPHAGUS_HOLDER]);
    const eye = new THREE.Vector3(keyReturn.x, keyReturn.eyeY, keyReturn.z);
    expect(eye.distanceTo(world)).toBeGreaterThan(2 * CARRIED_TORCH_DISTANCE);
    expect(drawnUnderRoot(scene, scene.handsPair.root)).toBe(false);
  });

  it('the film autopilot\'s route (with the treasury) holds the same tools at the three samples as the take\'s route', () => {
    // Engine.reset() queues the route with the treasury for the film's inward frames; the take records it without.
    const film = recordWholeWalk(true);
    const filmEscape = [...film.escape.values()];
    const offset = filmEscape[0].tick - afterMaskLift.tick;
    expect(filmEscape.length).toBe(take.length);
    expect(film.inward.z).toBeCloseTo(walk.inward.z, 6);
    expect(film.inward.tools).toEqual(walk.inward.tools);
    expect(filmEscape[0].tools).toEqual(afterMaskLift.tools);
    const filmReturn = film.escape.get(keyReturn.tick + offset)!;
    expect(filmReturn.z).toBeCloseTo(keyReturn.z, 6);
    expect(filmReturn.tools).toEqual(keyReturn.tools);
    for (const s of filmEscape) expect(toolsInAHand(s.tools)).toEqual(['mask:main_hand']);
  });

  it('Engine.frame() writes the snapshot\'s tools; only a deliberate hands mount still puts the torch in a hand', () => {
    const source = readFileSync('src/core/engine.ts', 'utf8');
    const from = source.indexOf('  frame(index: number)');
    const to = source.indexOf('  still(view: string)');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    const frameBody = source.slice(from, to);
    const apply = frameBody.indexOf('applyTakeSnapshotTools(this.walkSim.state.tools, snap);');
    expect(apply).toBeGreaterThan(0);
    // the inspection's block: directly after the record is written, and under the mount's own flag
    const mount = /\n      if \(this\.mountedToolsInHands\) \{\n[\s\S]*?\n      \}\n/.exec(frameBody);
    expect(mount).not.toBeNull();
    expect(mount!.index).toBeGreaterThan(apply);
    expect(mount![0]).toContain("tools.inventory.torch.location = 'other_hand';");
    // outside that block no line of frame() sets a tool's place, its flame or the torch's holder
    const rest = frameBody.replace(mount![0], '\n');
    expect(rest).not.toMatch(/\.location\s*=[^=]/);
    expect(rest).not.toMatch(/\.lit\s*=[^=]/);
    expect(rest).not.toMatch(/torchHolderId\s*=[^=]/);
  });
});

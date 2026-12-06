// Round 27: why the ordinary escape shows no carried light and no hands at the key room's return doorway.
// Source only: the walk's own simulation and the scene's own sync, run in node. No picture is drawn.
//
// What is measured here:
//   1. The walk's own inventory. Going in, the walker carries the lit torch in the other hand (the control).
//      At the sarcophagus the route sets the torch in the standing iron holder (`place_torch_holder`,
//      `holder_sarcophagus`) and never takes it up again: through the whole escape the torch stands in the
//      burial chamber, more than twice its light's range behind the return doorway, and the walker carries
//      the mask alone.
//   2. The live path's scene sync (`Engine.stepBlockoutLive` -> `syncBlockoutVisuals` -> `syncFromMechanisms`
//      + `syncTools`). A tool in a hand is drawn only when a still view has parented it to a hand mount; the
//      live path never does, so the control loses its torch mesh and hands as well. It is not the key room.
//   3. Room culling switches room groups only. The tools and the hands hang from the scene root.
//   4. Corrected in Round 28: the `escape.walk` take's `frame()` pinned the torch into the other hand,
//      against the walk's own inventory. With that pin the torch was drawn nowhere. The take now holds the
//      walk's own tools (`takeInventory.test.ts`); here it is held that the pin is gone.

import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from '../../scenes/blockout';
import { cloneMechanismState, type MechanismState } from '../../scenes/mechanisms';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { IRON_TORCH_HOLDERS, type ToolSystemState } from '../../hands/tools';
import { CARRIED_TORCH_DISTANCE } from '../../scene/carriedTorchByPlace';

interface Moment {
  tick: number;
  areaId: string;
  x: number;
  eyeY: number;
  z: number;
  mechanisms: MechanismState;
  tools: ToolSystemState;
}

/** The return doorway's stand used in Round 26: the first escape tick at or past z -75.9. */
const RETURN_Z = -75.9;
const SARCOPHAGUS_HOLDER = IRON_TORCH_HOLDERS.find((h) => h.id === 'holder_sarcophagus')!.position;

function recordWalk(): { control: Moment; keyReturn: Moment; torchInHandDuringEscape: number; escapeTicks: number } {
  const sim = new WalkSimulation(1922, 60);
  let control: Moment | null = null;
  let keyReturn: Moment | null = null;
  let torchInHandDuringEscape = 0;
  let escapeTicks = 0;
  const take = (s: WalkSimulation['state']): Moment => ({
    tick: s.tick,
    areaId: s.areaId,
    x: s.walker.x,
    eyeY: s.walker.eyeY,
    z: s.walker.z,
    mechanisms: cloneMechanismState(s.mechanisms),
    tools: structuredClone(s.tools),
  });
  sim.onTick = (s) => {
    if (!s.mechanisms.escapeActive) {
      // the control: the first tick in the key room going in, before the escape
      if (!control && s.areaId === '6') control = take(s);
      return;
    }
    escapeTicks += 1;
    const loc = s.tools.inventory.torch.location;
    if (loc === 'main_hand' || loc === 'other_hand') torchInHandDuringEscape += 1;
    if (!keyReturn && s.walker.z >= RETURN_Z) keyReturn = take(s);
  };
  sim.runScript(buildFullRouteScript({ includeTreasury: false, escapeRun: true }));
  if (!control || !keyReturn) throw new Error('the walk never reached the key room');
  return { control, keyReturn, torchInHandDuringEscape, escapeTicks };
}

/** What `Engine.stepBlockoutLive` does to the scene after its ticks. */
function liveSync(scene: BlockoutScene, m: Moment): void {
  scene.syncFromMechanisms(m.mechanisms, [...m.tools.activeMessages, ...m.tools.doorSealMessages]);
  scene.syncTools(m.tools);
}

function drawnUnderRoot(scene: BlockoutScene, obj: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) {
    if (!o.visible) return false;
    if (o === scene.root) return true;
  }
  return false;
}

function insideARoomGroup(scene: BlockoutScene, obj: THREE.Object3D): boolean {
  const rooms = new Set<THREE.Object3D>([...scene.areas.values()].map((a) => a.group));
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) if (rooms.has(o)) return true;
  return false;
}

describe('key room return: carried light and hands (Round 27)', () => {
  const walk = recordWalk();
  let shared: BlockoutScene | null = null;
  const sceneOnce = (): BlockoutScene => (shared ??= new BlockoutScene(1922));
  afterAll(() => shared?.dispose());

  it('the walk itself: the torch is carried going in and stands in the sarcophagus holder through the whole escape', () => {
    const { control, keyReturn } = walk;

    expect(control.areaId).toBe('6');
    expect(control.mechanisms.escapeActive).toBe(false);
    expect(control.tools.inventory.torch.location).toBe('other_hand');
    expect(control.tools.inventory.torch.lit).toBe(true);
    expect(control.tools.torchHolderId).toBeNull();

    expect(keyReturn.z).toBeGreaterThanOrEqual(RETURN_Z);
    expect(keyReturn.z).toBeLessThan(RETURN_Z + 0.1);
    expect(keyReturn.mechanisms.escapeActive).toBe(true);
    expect(keyReturn.tools.inventory.torch.location).toBe('rides_at');
    expect(keyReturn.tools.inventory.torch.lit).toBe(true);
    expect(keyReturn.tools.torchHolderId).toBe('holder_sarcophagus');
    expect(keyReturn.tools.positions.torch).toEqual([...SARCOPHAGUS_HOLDER]);
    expect(keyReturn.tools.inventory.mask.location).toBe('main_hand');

    expect(walk.escapeTicks).toBeGreaterThan(1000);
    expect(walk.torchInHandDuringEscape).toBe(0);
  });

  it('the live sync draws no hand-held torch and no hands: the ordinary carry (control) and the key return alike', () => {
    const scene = sceneOnce();
    const torch = scene.toolMeshes.get('torch')!;
    const mask = scene.toolMeshes.get('mask')!;
    const flameLight = scene.torchAsset.light;
    const world = new THREE.Vector3();

    // control: lit torch in the other hand, going in
    liveSync(scene, walk.control);
    expect(drawnUnderRoot(scene, torch)).toBe(false);
    expect(drawnUnderRoot(scene, flameLight)).toBe(false);
    expect(drawnUnderRoot(scene, scene.handsPair.root)).toBe(false);
    expect(torch.parent).toBe(scene.toolsGroup);

    // key return, the walk's own inventory: the torch burns in the burial chamber's holder, out of its light's reach
    liveSync(scene, walk.keyReturn);
    expect(drawnUnderRoot(scene, torch)).toBe(true);
    expect(drawnUnderRoot(scene, flameLight)).toBe(true);
    torch.getWorldPosition(world);
    expect(world.toArray()).toEqual([...SARCOPHAGUS_HOLDER]);
    const eye = new THREE.Vector3(walk.keyReturn.x, walk.keyReturn.eyeY, walk.keyReturn.z);
    expect(eye.distanceTo(world)).toBeGreaterThan(2 * CARRIED_TORCH_DISTANCE);
    expect(drawnUnderRoot(scene, mask)).toBe(false);
    expect(drawnUnderRoot(scene, scene.handsPair.root)).toBe(false);

    // key return as the `escape.walk` take's frame() pinned it before Round 28: the torch is drawn nowhere
    const pinned = structuredClone(walk.keyReturn);
    pinned.tools.inventory.torch.location = 'other_hand';
    pinned.tools.inventory.torch.lit = true;
    liveSync(scene, pinned);
    expect(drawnUnderRoot(scene, torch)).toBe(false);
    expect(drawnUnderRoot(scene, flameLight)).toBe(false);
    expect(drawnUnderRoot(scene, scene.handsPair.root)).toBe(false);
  });

  it('room culling at the return doorway leaves the tools, the hands and the torch light alone', () => {
    const scene = sceneOnce();
    liveSync(scene, walk.keyReturn);
    const before = [scene.toolsGroup.visible, scene.handsGroup.visible, scene.torchAsset.light.visible];
    const eye: [number, number, number] = [walk.keyReturn.x, walk.keyReturn.eyeY, walk.keyReturn.z];
    const seen = scene.applyRoomCulling(eye, true, {});
    expect(seen.visible).toContain('keyroom');
    expect([scene.toolsGroup.visible, scene.handsGroup.visible, scene.torchAsset.light.visible]).toEqual(before);
    expect(scene.toolsGroup.parent).toBe(scene.root);
    expect(scene.handsGroup.parent).toBe(scene.root);
    expect(insideARoomGroup(scene, scene.toolMeshes.get('torch')!)).toBe(false);
    expect(insideARoomGroup(scene, scene.handsPair.root)).toBe(false);
    expect(insideARoomGroup(scene, scene.torchAsset.light)).toBe(false);
    scene.applyRoomCulling(eye, false, {});
  });

  // Round 27 kept this as `it.fails` (a known defect). Round 28 corrected `Engine.frame()`: it writes the
  // snapshot's own tools. Only under a deliberate hands mount is the torch still put in a hand
  // (`takeInventory.test.ts` holds that).
  it('the escape.walk take no longer pins the torch into a hand', () => {
    const engineSource = readFileSync('src/core/engine.ts', 'utf8');
    expect(/\n      inv\.torch\.location = '([a-z_]+)';/.exec(engineSource)).toBeNull();
    expect(engineSource).toContain('applyTakeSnapshotTools(this.walkSim.state.tools, snap);');
    expect(walk.keyReturn.tools.inventory.torch.location).toBe('rides_at');
  });
});

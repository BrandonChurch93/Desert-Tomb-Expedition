// Round 28, git-ignored: after the correction. Node only, nothing drawn.
// Each sample goes through the two functions Engine.frame() now uses (takeSnapshotOf at record time, applyTakeSnapshotTools at frame time),
// starting from the old pin's state, then through the scene's own sync as frame() does it.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BlockoutScene } from '../../../src/scenes/blockout';
import { WalkSimulation, buildFullRouteScript, recordEscapeWalkTake, takeSnapshotOf, applyTakeSnapshotTools, type EscapeTakeSnapshot } from '../../../src/walk/simulation';
import { createToolSystemState, ALL_TOOL_IDS, IRON_TORCH_HOLDERS, type ToolSystemState } from '../../../src/hands/tools';
import { CARRIED_TORCH_DISTANCE } from '../../../src/scene/carriedTorchByPlace';

const src = readFileSync('src/core/engine.ts', 'utf8');
const body = src.slice(src.indexOf('  frame(index: number)'), src.indexOf('  still(view: string)'));
console.log('lines of Engine.frame() that write the tools:'); body.split('\n').filter((l) => /applyTakeSnapshotTools|mountedToolsInHands|\.location = |\.lit = |torchHolderId = /.test(l)).forEach((l) => console.log('   ', l.trim()));

const take = recordEscapeWalkTake(1922, 60);
console.log(`\ntake escape.walk: ${take.length} snapshots, ticks ${take[0].tick} to ${take[take.length - 1].tick}; a snapshot holds: ${Object.keys(take[0]).join(', ')}; holds the tools: ${'tools' in take[0]}`);
const afterLift = take[0]; const keyReturn = take.find((s) => s.z >= -75.9)!;
let inward: EscapeTakeSnapshot | null = null; const truth = new Map<number, EscapeTakeSnapshot>();
const sim = new WalkSimulation(1922, 60);
sim.onTick = (s) => { if (!s.mechanisms.escapeActive) { if (!inward && s.areaId === '6') inward = takeSnapshotOf(s); return; } truth.set(s.tick, takeSnapshotOf(s)); };
sim.runScript(buildFullRouteScript({ includeTreasury: false, escapeRun: true }));
let differing = 0; for (const s of take) if (JSON.stringify(s.tools) !== JSON.stringify(truth.get(s.tick)!.tools)) differing++;
console.log(`snapshots of the take whose tools differ from the walk's own at the same tick: ${differing} of ${take.length}`);
const hands = new Set(take.map((s) => ALL_TOOL_IDS.filter((id) => /_hand$/.test(s.tools.inventory[id].location)).map((id) => `${id} ${s.tools.inventory[id].location}`).join(', ')));
console.log(`what is in a hand through the take: ${[...hands].join(' / ')}`);
const holder = new THREE.Vector3(...IRON_TORCH_HOLDERS.find((h) => h.id === 'holder_sarcophagus')!.position);
const inReach = take.filter((s) => new THREE.Vector3(s.x, s.eyeY, s.z).distanceTo(holder) <= CARRIED_TORCH_DISTANCE);
console.log(`snapshots with the eye within the torch's range (${CARRIED_TORCH_DISTANCE} m) of the holder: ${inReach.length} of ${take.length}, ticks ${inReach[0].tick} to ${inReach[inReach.length - 1].tick} (the first ${(inReach.length / 60).toFixed(1)} s of ${(take.length / 60).toFixed(1)} s); last of them at z ${inReach[inReach.length - 1].z.toFixed(2)}`);

function oldPin(): ToolSystemState { const t = createToolSystemState(); const inv = t.inventory; inv.torch.location = 'other_hand'; inv.torch.lit = true; inv.mask.location = 'main_hand'; inv.prybar.location = 'rides_at'; inv.disc.location = 'door_slab_embedded'; inv.key.location = 'sarcophagus'; return t; }
const line = (t: ToolSystemState) => ALL_TOOL_IDS.map((id) => `${id} ${t.inventory[id].location}${id === 'torch' ? (t.inventory[id].lit ? ' lit' : ' unlit') : ''}`).join(', ') + `; torch holder ${t.torchHolderId}; torch at ${t.positions.torch.map((v) => +v.toFixed(3))}`;
const scene = new BlockoutScene(1922);
const drawn = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) { if (!p.visible) return false; if (p === scene.root) return true; } return false; };
function look(name: string, snap: EscapeTakeSnapshot) {
  const tools = oldPin(); applyTakeSnapshotTools(tools, snap);
  scene.syncFromMechanisms(snap.mechanisms, []); scene.syncTools(tools); scene.step(snap.tick, 1 / 60); scene.syncFromMechanisms(snap.mechanisms, []); scene.syncTools(tools);
  const torch = scene.toolMeshes.get('torch')!; const w = new THREE.Vector3(); torch.getWorldPosition(w);
  const eye = new THREE.Vector3(snap.x, snap.eyeY, snap.z);
  console.log(`\n${name} (tick ${snap.tick}, x ${snap.x.toFixed(3)}, z ${snap.z.toFixed(3)}):\n    inventory after the frame's write: ${line(tools)}\n    scene: torch mesh drawn ${drawn(torch)}; its flame light drawn ${drawn(scene.torchAsset.light)} (intensity ${scene.torchAsset.light.intensity.toFixed(2)}); eye to torch ${eye.distanceTo(w).toFixed(2)} m; hands drawn ${drawn(scene.handsPair.root)}`);
}
look('inward, key room going in (the walk\'s record through the same functions; the take holds no frame of it)', inward!);
look(`burial chamber after the mask is lifted (take snapshot ${take.indexOf(afterLift)})`, afterLift);
look(`key room return (take snapshot ${take.indexOf(keyReturn)})`, keyReturn);

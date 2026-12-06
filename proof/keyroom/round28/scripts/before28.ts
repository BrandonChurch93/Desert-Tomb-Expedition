// Round 28, git-ignored: the failure as the source stood before the correction. Node only, nothing drawn.
// The take's frame() pin is read from src/core/engine.ts as text, printed, and applied word for word to a fresh page's tools;
// the result is set beside the walk's own record at the same tick, and both are put through the scene's own sync.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BlockoutScene } from '../../../src/scenes/blockout';
import { cloneMechanismState } from '../../../src/scenes/mechanisms';
import { WalkSimulation, buildFullRouteScript, recordEscapeWalkTake } from '../../../src/walk/simulation';
import { createToolSystemState, cloneToolSystemState, ALL_TOOL_IDS, type ToolSystemState } from '../../../src/hands/tools';

const src = readFileSync('src/core/engine.ts', 'utf8');
const body = src.slice(src.indexOf('  frame(index: number)'), src.indexOf('  still(view: string)'));
const pinLines = body.split('\n').filter((l) => /^\s*inv\.[a-z]+\.(location|lit) = /.test(l)).map((l) => l.trim());
console.log('pin lines in Engine.frame() (src/core/engine.ts):', pinLines.length); pinLines.forEach((l) => console.log('   ', l));

const take = recordEscapeWalkTake(1922, 60);
console.log(`take escape.walk: ${take.length} snapshots, ticks ${take[0].tick} to ${take[take.length - 1].tick}; a snapshot holds: ${Object.keys(take[0]).join(', ')}; holds the tools: ${'tools' in take[0]}`);
const afterLift = take[0]; const keyReturn = take.find((s) => s.z >= -75.9)!;
const truth = new Map<number, ToolSystemState>(); let inward: any = null;
const sim = new WalkSimulation(1922, 60);
sim.onTick = (s) => {
  if (!s.mechanisms.escapeActive) { if (!inward && s.areaId === '6') inward = { tick: s.tick, x: s.walker.x, eyeY: s.walker.eyeY, z: s.walker.z, mechanisms: cloneMechanismState(s.mechanisms), tools: cloneToolSystemState(s.tools) }; return; }
  if (s.tick === afterLift.tick || s.tick === keyReturn.tick) truth.set(s.tick, cloneToolSystemState(s.tools));
};
sim.runScript(buildFullRouteScript({ includeTreasury: false, escapeRun: true }));

function pinned(): ToolSystemState {
  const tools = createToolSystemState(); const inv: any = tools.inventory;
  for (const l of pinLines) { const m = /^inv\.([a-z]+)\.(location|lit) = (.+);$/.exec(l)!; inv[m[1]][m[2]] = m[3] === 'true' ? true : m[3] === 'false' ? false : m[3].replace(/'/g, ''); }
  return tools;
}
const line = (t: ToolSystemState) => ALL_TOOL_IDS.map((id) => `${id} ${t.inventory[id].location}${id === 'torch' ? (t.inventory[id].lit ? ' lit' : ' unlit') : ''}`).join(', ') + `; torch holder ${t.torchHolderId}; torch at ${t.positions.torch.map((v) => +v.toFixed(3))}`;
const scene = new BlockoutScene(1922);
const drawn = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) { if (!p.visible) return false; if (p === scene.root) return true; } return false; };
function look(name: string, snap: any, tools: ToolSystemState) {
  scene.syncFromMechanisms(snap.mechanisms, []); scene.syncTools(tools); scene.step(snap.tick, 1 / 60); scene.syncFromMechanisms(snap.mechanisms, []); scene.syncTools(tools);
  const torch = scene.toolMeshes.get('torch')!; const w = new THREE.Vector3(); torch.getWorldPosition(w);
  const eye = new THREE.Vector3(snap.x, snap.eyeY, snap.z);
  console.log(`  ${name}\n    inventory: ${line(tools)}\n    scene: torch mesh drawn ${drawn(torch)}; its flame light drawn ${drawn(scene.torchAsset.light)} (intensity ${scene.torchAsset.light.intensity.toFixed(2)}); eye to torch ${eye.distanceTo(w).toFixed(2)} m`);
}
console.log(`\ninward, key room going in (tick ${inward.tick}, z ${inward.z.toFixed(3)}); the take holds no frame of it:`); look('the walk\'s record', inward, inward.tools);
for (const [name, snap] of [['burial chamber after the mask is lifted', afterLift], ['key room return', keyReturn]] as const) {
  console.log(`\n${name} (take snapshot ${take.indexOf(snap)}, tick ${snap.tick}, x ${snap.x.toFixed(3)}, z ${snap.z.toFixed(3)}):`);
  look('the walk\'s record', snap, truth.get(snap.tick)!);
  look('Engine.frame() as it stands (the pin over a fresh page)', snap, pinned());
  const t = truth.get(snap.tick)!, p = pinned();
  const wrong = ALL_TOOL_IDS.filter((id) => t.inventory[id].location !== p.inventory[id].location).map((id) => `${id}: frame ${p.inventory[id].location}, walk ${t.inventory[id].location}`);
  console.log(`    FAILURE: ${wrong.length} tools stand elsewhere than the walk has them: ${wrong.join('; ')}; torch holder: frame ${p.torchHolderId}, walk ${t.torchHolderId}`);
}

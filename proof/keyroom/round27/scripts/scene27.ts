// Round 27, git-ignored: the scene's own sync at the control and at the key return, by code (node, nothing drawn).
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { BlockoutScene } from '../../../src/scenes/blockout';
import { cloneMechanismState } from '../../../src/scenes/mechanisms';
import { WalkSimulation, buildFullRouteScript } from '../../../src/walk/simulation';
import { CARRIED_TORCH_DISTANCE } from '../../../src/scene/carriedTorchByPlace';
const sim = new WalkSimulation(1922, 60); const got: any = {};
const take = (s: any) => ({ tick: s.tick, areaId: s.areaId, x: s.walker.x, eyeY: s.walker.eyeY, z: s.walker.z, mechanisms: cloneMechanismState(s.mechanisms), tools: structuredClone(s.tools) });
sim.onTick = (s: any) => { if (!s.mechanisms.escapeActive) { if (!got.control && s.areaId === '6') got.control = take(s); return; } if (!got.keyReturn && s.walker.z >= -75.9) got.keyReturn = take(s); };
sim.runScript(buildFullRouteScript({ includeTreasury: false, escapeRun: true }));
const scene = new BlockoutScene(1922); const v = new THREE.Vector3();
const drawn = (o: any) => { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === scene.root) return true; } return false; };
const show = (name: string, m: any) => {
  scene.syncFromMechanisms(m.mechanisms, []); scene.syncTools(m.tools);
  const torch = scene.toolMeshes.get('torch')!, mask = scene.toolMeshes.get('mask')!, prybar = scene.toolMeshes.get('prybar')!, L = scene.torchAsset.light;
  torch.getWorldPosition(v); const eye = new THREE.Vector3(m.x, m.eyeY, m.z);
  const cull = scene.applyRoomCulling([m.x, m.eyeY, m.z], true, {});
  console.log(name, JSON.stringify({ tick: m.tick, area: m.areaId, eye: eye.toArray().map((n) => +n.toFixed(3)), torchInv: m.tools.inventory.torch.location, lit: m.tools.inventory.torch.lit, holder: m.tools.torchHolderId,
    torchMeshDrawn: drawn(torch), torchParent: torch.parent?.name, torchAt: v.toArray().map((n) => +n.toFixed(3)), eyeToTorchM: +eye.distanceTo(v).toFixed(2), torchRangeM: CARRIED_TORCH_DISTANCE,
    flameLight: { intensity: +L.intensity.toFixed(3), visible: L.visible, drawn: drawn(L) }, maskDrawn: drawn(mask), prybarDrawn: drawn(prybar), handsDrawn: drawn(scene.handsPair.root),
    roomsDrawn: cull.visible, toolsGroupVisible: scene.toolsGroup.visible, handsGroupVisible: scene.handsGroup.visible }));
};
show('control', got.control); show('keyReturn-real', got.keyReturn);
const pin = structuredClone(got.keyReturn); pin.tools.inventory.torch.location = 'other_hand'; pin.tools.inventory.torch.lit = true; show('keyReturn-take-pin', pin);
const src = readFileSync('src/core/engine.ts', 'utf8').split('\n');
src.forEach((l, i) => { if (/carriedTorchActive = true|mountToolsInHands\(|inv\.torch\.location =|blockout\.step\(/.test(l)) { let j = i; while (j > 0 && !/^  (private |async )?[a-zA-Z]+\(.*\).*\{\s*$|^  (private |async )?[a-zA-Z]+\(\s*$/.test(src[j])) j--; console.log(`engine.ts:${i + 1} ${l.trim()}   <- in ${src[j].trim().slice(0, 60)} (line ${j + 1})`); } });

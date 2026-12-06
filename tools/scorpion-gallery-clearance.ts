// CPU-only geometric check. The runtime installs canonical GLB geometry into the animated rig;
// perform that same assignment without loading surface maps or exposing an object on window.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ScorpionRig, SCORPION_FIGHT_FLOOR_POS, type ScorpionAction } from '../src/creatures/scorpion';
import { resolveScorpionPartName } from '../src/creatures/scorpionLoader';
import { LAYOUT_AREAS } from '../src/scenes/colliders';
import config from '../config/showcase.json';

async function main() {
  const file = process.argv[2] ?? 'public/assets/creatures/scorpion/scorpion.glb';
  const b = readFileSync(file);
  const gltf = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
  const shapes = new Map<string, THREE.BufferGeometry>();
  gltf.scene.traverse(o => { if (o instanceof THREE.Mesh) shapes.set(o.name, o.geometry); });
  const rig = new ScorpionRig(config.seed), meshes: THREE.Mesh[] = [];
  rig.root.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const key = resolveScorpionPartName(o.name);
    if (!key) return;
    const g = shapes.get(key); assert.ok(g, key);
    o.geometry = g; g.computeBoundingBox(); meshes.push(o);
  });
  assert.equal(meshes.length, 34);
  const solids = LAYOUT_AREAS.find(a => a.unit === 'gallery')!.solids
    .filter(s => s.kind === 'plinth' || s.kind === 'statue').map(s => {
      // resolveHorizontalCollision uses the layout centre, size and plan yaw, not decorative tilt.
      // King 3 leans in the art, but its gameplay box, like all the others here, has zero plan yaw.
      assert.equal(s.shape, 'box'); assert.ok(!s.turn_y_deg, s.name);
      return { name: s.name, kind: s.kind, box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(...s.centre), new THREE.Vector3(...s.size)) };
    });
  assert.equal(solids.length, 32);
  const gap = (a: THREE.Box3, b: THREE.Box3) => Math.hypot(
    Math.max(0, b.min.x-a.max.x, a.min.x-b.max.x),
    Math.max(0, b.min.y-a.max.y, a.min.y-b.max.y),
    Math.max(0, b.min.z-a.max.z, a.min.z-b.max.z));
  const bounds = new THREE.Box3(), tri = new THREE.Triangle();
  const phases = [
    {key:'approach', action:'emerge', ticks:240}, {key:'hiss', action:'hiss', ticks:90},
    {key:'tail lift', action:'tail_lift', ticks:90}, {key:'overhead strike', action:'strike', ticks:60, strikeVariant:0},
    {key:'sweep strike', action:'strike', ticks:60, strikeVariant:1},
    {key:'back away', action:'back_away', ticks:90},
    // Continue on the same rig and retained foot targets, as in the authored motion cycle.
    // Do not initialise a fresh, already aligned rig for the return or the fall.
    ...(process.argv.includes('--through-fall') ? [
      {key:'return', action:'walk', ticks:90},
      {key:'flinch', action:'flinch', ticks:48},
      {key:'fall', action:'fall', ticks:108},
    ] as const : [])
  ] as const;
  const out = [];
  for (const phase of phases) {
    const { key, action, ticks } = phase;
    rig.setAction({ action: action as ScorpionAction,
      ...(action==='emerge'||action==='walk'?{targetXZ:[SCORPION_FIGHT_FLOOR_POS[0],SCORPION_FIGHT_FLOOR_POS[2]] as const}:{}),
      ...('strikeVariant' in phase?{strikeVariant:phase.strikeVariant}:{}) });
    const hit = new Map<string, { first: number, last: number, ticks: number }>();
    let pairsTested=0;
    for (let t=1;t<=ticks;t++) {
      rig.step(); rig.root.updateMatrixWorld(true);
      for (const m of meshes) {
        bounds.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
        const nearby=solids.filter(s=>gap(bounds,s.box)===0);
        if (!nearby.length) continue;
        const pos=m.geometry.getAttribute('position'), ix=m.geometry.index;
        const verts=Array.from({length:pos.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld));
        for (const s of nearby) {
          pairsTested++; const n=ix?ix.count:pos.count;
          for(let k=0;k<n;k+=3) {
            tri.set(verts[ix?ix.getX(k):k],verts[ix?ix.getX(k+1):k+1],verts[ix?ix.getX(k+2):k+2]);
            if (!s.box.intersectsTriangle(tri)) continue;
            const pair=m.name+' / '+s.name, h=hit.get(pair)??{first:t,last:t,ticks:0};
            h.last=t;h.ticks++;hit.set(pair,h);break;
          }
        }
      }
    }
    out.push({phase:key,ticks,overlappingBoundsTested:pairsTested,intersections:Object.fromEntries(hit)});
  }
  console.log(JSON.stringify({seed:config.seed,meshes:meshes.length,layoutBoxes:solids.length,
    scope:'Transformed GLB triangles versus all 16 gallery plinth and 16 statue collision boxes. No test of floor, pillars, torch bowls or rendered shadows.',phases:out},null,2));
  rig.dispose();
}
main().catch(e=>{console.error(e);process.exitCode=1;});

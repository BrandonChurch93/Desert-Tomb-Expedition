import { readFileSync } from 'node:fs';
import { Matrix4, Mesh, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { it, expect } from 'vitest';
import { ScorpionRig, GALLERY_FLOOR_Y } from './scorpion';
import { resolveScorpionPartName, scorpionJointGeometry } from './scorpionLoader';

async function makeRig(kind: string) {
  const rig = new ScorpionRig(1922, 60), meshes: Mesh[] = [];
  rig.root.traverse(o => { if (o instanceof Mesh && !o.userData.scorpionFx) meshes.push(o); });
  if (kind === 'sculpt') {
    const bytes = readFileSync('public/assets/creatures/scorpion/scorpion.glb');
    const glb = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
    for (const mesh of meshes) {
      const src = glb.scene.getObjectByName(resolveScorpionPartName(mesh.name)!) as Mesh;
      mesh.geometry = scorpionJointGeometry(src.geometry);
      mesh.userData.heroAsset = 'blender_scorpion_r1';
    }
  }
  return {rig, meshes};
}

// Check triangles in their posed joint frames; nominal segment lengths and AABBs can hide a gap.
it.each(['fallback', 'sculpt'])('joins all eight %s claw sockets in the displayed poses', async kind => {
  const {rig, meshes} = await makeRig(kind);
  const joints = ['L','R'].flatMap(side => {
    const names = ['scorpion_carapace', ...['upper','forearm','palm','movable'].map(p => 'scorpion_claw_'+p+'_mesh_'+side)];
    return names.slice(1).map((name,i) => {
      const a=meshes.find(m=>m.name===names[i])!, b=meshes.find(m=>m.name===name)!;
      return {a,b, tree:new MeshBVH(a.geometry.clone()), id:names[i]+' : '+name};
    });
  });
  const missing:string[]=[]; let samples=0;
  for(const action of ['rest','hiss','strike','flinch','fall'] as const) {
    rig.setAction({action});
    for(let t=1;t<=120;t++) {
      rig.step();
      if (![1,16,60,120].includes(t)) continue;
      for(const {a,b,tree,id} of joints) {
        samples++;
        const relative=new Matrix4().copy(a.matrixWorld).invert().multiply(b.matrixWorld);
        if(!tree.intersectsGeometry(b.geometry,relative)) missing.push(action+'/'+t+' '+id);
      }
    }
  }
  rig.dispose();
  console.log(JSON.stringify({kind,clawJointSamples:samples,misses:missing.length,firstMiss:missing[0]}));
  expect(missing).toEqual([]);
});

// Check the rendered surface, not the rig's diagnostic markers or a whole-mesh AABB.
it.each(['fallback', 'sculpt'])('keeps every %s vertex above the paving throughout the fall', async kind => {
  const {rig, meshes}=await makeRig(kind);
  rig.setAction({ action: 'hiss' });
  for (let i = 0; i < 100; i++) rig.step();
  rig.setAction({ action: 'fall' });
  const targets = new Map<string, number[]>();
  let lowest = Infinity, part = '', worstTick = 0, slide = 0, miss = 0, joint = 0, settledShell = Infinity;
  const lows: Record<string, number> = {}, v = new Vector3();
  for (let tick = 1; tick <= 240; tick++) {
    const frame = rig.step();
    for (const leg of frame.legs) {
      const ref = targets.get(leg.id) ?? leg.targetWorld; targets.set(leg.id, ref);
      slide = Math.max(slide, Math.hypot(leg.actualFootWorld[0]-ref[0], leg.actualFootWorld[2]-ref[2]));
      miss = Math.max(miss, leg.ikErrorM); joint = Math.max(joint, leg.jointPastLimitDeg);
    }
    for (const mesh of meshes) {
      const p = mesh.geometry.getAttribute('position');
      let lo = Infinity;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
        lo = Math.min(lo, v.y - GALLERY_FLOOR_Y);
      }
      if (lo < lowest) { lowest = lo; part = mesh.name; worstTick = tick; }
      lows[mesh.name] = Math.min(lows[mesh.name] ?? Infinity, lo);
      if (tick === 240 && mesh.name === 'scorpion_carapace') settledShell = lo;
    }
  }
  console.log(JSON.stringify({kind, lowest, part, worstTick, slide, miss, joint, settledShell,
    worstParts:Object.entries(lows).sort((a,b)=>a[1]-b[1]).slice(0,4)}));
  expect(lowest).toBeGreaterThanOrEqual(-.001);
  expect(Math.abs(settledShell)).toBeLessThanOrEqual(.001);
  expect(slide).toBeLessThanOrEqual(.001); expect(miss).toBeLessThanOrEqual(.001);
  expect(joint).toBeLessThan(1e-6);
  rig.dispose();
});

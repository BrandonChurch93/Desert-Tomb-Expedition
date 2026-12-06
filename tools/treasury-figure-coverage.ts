// Inspect the placed triangles, not just vertices: a large wall triangle can cross a small
// volume without a single vertex in it. Run from the repo root with vite-node.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildTreasuryUnit } from '../src/world/treasury';

async function main() {
  const blob = readFileSync('public/assets/pillars_treasury/treasury.glb');
  const room = (await new GLTFLoader().parseAsync(
    blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength) as ArrayBuffer, '',
  )).scene;
  const unit = buildTreasuryUnit({seed: 404, tier: 'rough'});
  const figure = unit.group.getObjectByName('treasury_toppled_statue')!;
  room.updateMatrixWorld(true);
  figure.updateWorldMatrix(true, true);
  const toFigure = figure.matrixWorld.clone().invert();
  const box = (x:number,y:number,z:number,w:number,h:number,d:number) =>
    new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x,y,z),new THREE.Vector3(w,h,d));
  // The head, shoulders and robe enclose their original local forms (src/world/treasury/geometry.ts).
  const probes = {head:box(0,.52,0,.24*.92,.24*1.12,.24*.95), shoulders:box(0,.28,0,.42,.26,.22),
    robe:box(0,-.22,0,.42,.92,.42)};
  const controls = {floor:box(8.7,-3.48,-39.4,.62,.18,.62),northWall:box(9.224,-2.4,-42.15,.62,.7,.2)};
  function inspect(root:THREE.Object3D) {
    const hits = {head:0,shoulders:0,robe:0,floor:0,northWall:0};
    let triangles=0;
    root.traverse(o=>{
      if (!(o instanceof THREE.Mesh)) return;
      const {geometry:g}=o, pos=g.getAttribute('position'), ix=g.index, n=ix?.count ?? pos.count;
      const tri=new THREE.Triangle();
      for (let i=0;i<n;i+=3) {
        for (const [k,v] of [tri.a,tri.b,tri.c].entries()) {
          v.fromBufferAttribute(pos,ix ? ix.getX(i+k) : i+k).applyMatrix4(o.matrixWorld);
        }
        for (const name of Object.keys(controls) as (keyof typeof controls)[]) if (controls[name].intersectsTriangle(tri)) hits[name]++;
        for (const v of [tri.a,tri.b,tri.c]) v.applyMatrix4(toFigure);
        for (const name of Object.keys(probes) as (keyof typeof probes)[]) if (probes[name].intersectsTriangle(tri)) hits[name]++;
        triangles++;
      }
    });
    return {triangles,...hits};
  }
  try { console.log(JSON.stringify({figurePosition:figure.position.toArray(),glb:inspect(room),existingStandIn:inspect(figure)})); }
  finally { unit.dispose(); }
}
main().catch(e=>{ console.error(e);process.exitCode=1; });

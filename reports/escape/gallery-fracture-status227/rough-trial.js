// The chipped lip stays original. Simplification is independent per loose stone,
// never crosses a seam bordering the protected patch, and never prunes a piece.
import * as T from 'three';
import {MeshoptSimplifier as S} from 'meshoptimizer';
import {pieces} from './pieces.cjs';
export {smallerMountedMaps,cheaperBlock as previousBlock} from '../gallery-fracture-status226/rough-trial.js';
const check=(v,m)=>{if(!v)throw Error(m);};
export const lip=[.509,.197,-.439];
export async function cheaperBlock(original){
  await S.ready;
  const {position:p,normal:n,uv:u}=original.attributes,idx=original.index.array;
  const parts=pieces(idx,p.array),budgets=[144,64,52];
  check(parts.length===3&&parts.every((g,i)=>g.ids.length===3*[396,176,176][i]),'Unexpected rubble topology');
  const attrs=new Float32Array(p.count*5),keys=[],dist=[];
  for(let i=0;i<p.count;i++){
    const xyz=[p.getX(i),p.getY(i),p.getZ(i)];
    keys.push(xyz.map(x=>Math.round(x*1e5)).join(','));dist.push(Math.hypot(...xyz.map((x,k)=>x-lip[k])));
    attrs.set([n.getX(i),n.getY(i),n.getZ(i),u.getX(i),u.getY(i)],5*i);
  }
  const all=[],records=[],keptOriginal=[];
  for(const [i,g] of parts.entries()){
    const fixed=[],rest=[],pins=new Set();
    for(let j=0;j<g.ids.length;j+=3){
      const face=g.ids.slice(j,j+3),d=face.map(k=>dist[k]);
      if(Math.min(...d)<.075||Math.max(...d)<.16){fixed.push(...face);face.forEach(k=>pins.add(keys[k]));}
      else rest.push(...face);
    }
    const locked=Uint8Array.from(keys,k=>pins.has(k)?1:0);
    const [reduced,error]=S.simplifyWithAttributes(Uint32Array.from(rest),p.array,3,attrs,5,
      [.15,.15,.15,.12,.12],locked,Math.max(3,3*budgets[i]-fixed.length),1,['Permissive']);
    all.push(...fixed,...reduced);keptOriginal.push(...fixed);
    records.push({source:g.ids.length/3,kept:(fixed.length+reduced.length)/3,protectedFaces:fixed.length/3,pinnedPositions:pins.size,error});
  }
  const verts=[],remap=new Map();
  const compact=all.map(k=>{if(!remap.has(k)){remap.set(k,verts.length);verts.push(k);}return remap.get(k);});
  const geometry=new T.BufferGeometry();
  for(const name of ['position','normal','uv']){
    const a=original.attributes[name],data=new Float32Array(verts.length*a.itemSize);
    verts.forEach((v,i)=>{for(let k=0;k<a.itemSize;k++)data[i*a.itemSize+k]=a.array[v*a.itemSize+k];});
    geometry.setAttribute(name,new T.BufferAttribute(data,a.itemSize));}
  geometry.setIndex(compact);geometry.setAttribute('uv1',geometry.attributes.uv);
  geometry.computeBoundingBox();geometry.computeBoundingSphere();original.computeBoundingBox();
  const topology=pieces(geometry.index.array,geometry.attributes.position.array);
  check(topology.length===3,'Rubble disconnected during simplification');
  // Verify original vertex values and oriented triangles in the final, compact buffer.
  const faces=new Set();for(let j=0;j<compact.length;j+=3)faces.add(compact.slice(j,j+3).join(','));
  for(let j=0;j<keptOriginal.length;j+=3){
    const a=keptOriginal.slice(j,j+3);check(faces.has(a.map(v=>remap.get(v)).join(',')),'Missing lip triangle');
    for(const v of a)for(const name of ['position','normal','uv']){
      const orig=original.attributes[name],out=geometry.attributes[name];
      for(let k=0;k<orig.itemSize;k++)check(orig.array[v*orig.itemSize+k]===out.array[remap.get(v)*orig.itemSize+k],'Changed lip attribute');}}
  const size=g=>g.boundingBox.getSize(new T.Vector3()).toArray(),sizes=[size(original),size(geometry)];
  check(keptOriginal.length>0&&sizes[1].every((v,k)=>v/sizes[0][k]>.94&&v/sizes[0][k]<=1.00001),'Invalid rubble bounds');
  return {geometry,record:{originalTriangles:idx.length/3,trialTriangles:compact.length/3,components:records,lip,
    protectedFaces:keptOriginal.length/3,verifiedExactPatch:true,originalVertices:p.count,trialVertices:verts.length,boundsMeters:sizes}};
}

// Study only. Never mutate the assembled sand, its two growth targets, or a
// paving material. Attach one additive offset to a clone's absolute morphs.
import * as T from 'three';
export const studyGrowth=.48, floorY=-3.5;
const pinZ=-95, V=()=>new T.Vector3(), edgeWeights=new WeakMap();
export const isNear=(g,i)=>Math.abs(g.attributes.position.getZ(i)-pinZ)<1.8;
export const weight=t=>Math.sin(Math.PI*Math.max(0,Math.min(1,t)))**2 *
  (t>0&&t<1?1/Math.sin(Math.PI*studyGrowth)**2:0);
export function setStudyGrowth(mesh,t){
  mesh.morphTargetInfluences[0]=1-t;mesh.morphTargetInfluences[1]=t;
  if(mesh.morphTargetInfluences.length===3)mesh.morphTargetInfluences[2]=weight(t);
  const edge=edgeWeights.get(mesh.material);if(edge)edge.value=weight(t);
}
// Flood the indexed faces outward from the tip. Vertices around one loop
// vary in height; bucketing their Y values would misidentify the shoulders.
export function rings(mesh){
  const g=mesh.geometry,ids=Array.from({length:g.attributes.position.count},(_,i)=>i).filter(i=>isNear(g,i));
  const links=new Map(ids.map(i=>[i,new Set()])),apex=ids.filter(i=>g.attributes.galleryDepth.getX(i)>.999);
  if(apex.length!==1)throw Error('Expected one source apex');
  const idx=g.index.array;
  for(let j=0;j<idx.length;j+=3){
    const tri=idx.slice(j,j+3);if(!links.has(tri[0]))continue;
    for(const i of tri)for(const k of tri)if(i!==k)links.get(i).add(k);
  }
  const seen=new Set(apex),groups=[apex];
  for(let j=0;j<groups.length;j++){
    const next=[];for(const i of groups[j])for(const k of links.get(i))if(!seen.has(k)){seen.add(k);next.push(k);}
    if(next.length)groups.push(next);
  }
  const r=groups.map((ids,key)=>{
    const p=ids.map(i=>mesh.getVertexPosition(i,V()));
    const centre=p.reduce((sum,v)=>sum.add(v),V()).divideScalar(p.length);
    return {key,ids,radius:p.reduce((a,v)=>a+Math.hypot(v.x-centre.x,v.z-centre.z),0)/p.length,height:centre.y-floorY};
  });
  if(r.length!==8||seen.size!==155||r.slice(1).some(q=>q.ids.length!==22)||
    !r.at(-1).ids.every(i=>g.attributes.galleryDepth.getX(i)===0))throw Error('First mound topology changed');
  return r;
}
// Scratch geometry has the same welded faces as the original. Compute the
// rotation due solely to the trial, then rotate the production growth normal
// by that amount rather than replacing its authored shading wholesale.
function normalField(base,dy){
  const a=new Float32Array(base.geometry.attributes.position.count*3),v=V();
  for(let i=0;i<a.length/3;i++){base.getVertexPosition(i,v);v.y+=dy?.[i]||0;v.toArray(a,3*i);}
  const g=new T.BufferGeometry();g.setIndex(base.geometry.index);
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();
  return g.attributes.normal;
}
export function softerSlope(base){
  const g=base.geometry.clone(),p=g.attributes.position,n=g.attributes.normal,r=rings(base);
  if(g.morphTargetsRelative||g.morphAttributes.position.length!==2)throw Error('Unexpected growth format');
  const dy=new Float32Array(p.count),last=r.at(-1).radius,peak=r[0].height;
  for(const row of r.slice(1,-1)){
    const eased=peak*.5*(1+Math.cos(Math.PI*row.radius/last));
    for(const i of row.ids)dy[i]=.84*(eased-row.height);
  }
  const oldN=normalField(base),newN=normalField(base,dy),pos3=new Float32Array(p.count*3),norm3=new Float32Array(p.count*3);
  const a=V(),b=V(),vn=V(),ref=V(),delta=V(),q=new T.Quaternion(),ends=g.morphAttributes.normal;
  for(let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i);a.y+=dy[i];a.toArray(pos3,i*3);
    vn.fromBufferAttribute(n,i);
    if(isNear(g,i)){
      ref.fromBufferAttribute(ends[0],i).lerp(b.fromBufferAttribute(ends[1],i),studyGrowth);
      q.setFromUnitVectors(a.fromBufferAttribute(oldN,i),b.fromBufferAttribute(newN,i));
      delta.copy(ref).applyQuaternion(q).sub(ref);vn.add(delta);
    }
    vn.toArray(norm3,i*3);
  }
  g.morphAttributes.position.push(new T.Float32BufferAttribute(pos3,3));
  g.morphAttributes.normal.push(new T.Float32BufferAttribute(norm3,3));
  g.computeBoundingBox();g.computeBoundingSphere();
  const trial=new T.Mesh(g,base.material);setStudyGrowth(trial,studyGrowth);return trial;
}
export function sandMaterial(base,edge,mask=false){
  const mat=base.clone(),uniform={value:0},strength={value:weight(studyGrowth)};
  if(edge)edgeWeights.set(mat,strength);
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-s223-'+Number(edge)+'-'+Number(mask);
  mat.onBeforeCompile=(s,renderer)=>{
    base.onBeforeCompile(s,renderer);
    const old='grainHash(floor(foot * 220.)) > cover';
    if(!s.fragmentShader.includes(old))throw Error('Production edge rule changed');
    if(edge){
      s.uniforms.edgeStudyWeight=strength;
      s.fragmentShader='uniform float edgeStudyWeight;\n'+s.fragmentShader;
      // Redraw only the small transition on the first mound. Connected,
      // wind-oriented patches replace most single-grain binary decisions.
      const threshold=`mix(grainHash(floor(foot * 220.)),
        .22+.51*driftNoise(foot*vec2(27.,48.)+vec2(2.1*edgeVariation,-1.3*edgeVariation))
           +.055*(grainHash(floor(foot*220.))-.5),
        abs(foot.y+95.)<1.8 ? clamp(edgeStudyWeight,0.,1.) : 0.) > cover`;
      s.fragmentShader=s.fragmentShader.replace(old,threshold);
    }
    if(mask){
      s.uniforms.apronProbe=uniform;s.fragmentShader='uniform float apronProbe;\n'+s.fragmentShader;
      const hook='#include <dithering_fragment>';
      s.fragmentShader=s.fragmentShader.replace(hook,hook+
        '\nif(vGalleryDrift>.5 && abs(vDriftPoint.z+95.)<1.8 && vDriftDepth<.22) gl_FragColor.rgb=vec3(apronProbe);');
    }
  };
  return {mat,uniform,strength};
}

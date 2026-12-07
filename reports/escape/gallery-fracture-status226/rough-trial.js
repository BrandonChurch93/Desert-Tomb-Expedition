// Isolated rough-tier experiment. Keep installed files and CPU-side controls intact.
import * as T from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';

function requireThat(ok,msg){if(!ok)throw new Error(msg);}
export async function cheaperBlock(original){
  await MeshoptSimplifier.ready;
  const {position:p,normal:n,uv:u}=original.attributes;
  const originalIndex=original.index.array,attributes=new Float32Array(p.count*5);
  for(let i=0;i<p.count;i++)attributes.set([n.getX(i),n.getY(i),n.getZ(i),u.getX(i),u.getY(i)],5*i);
  const [index,error]=MeshoptSimplifier.simplifyWithAttributes(originalIndex,p.array,3,attributes,5,
    [.12,.12,.12,.10,.10],null,232*3,1,['Permissive','Prune']);
  const remap=new Map(),vertices=[];
  const compact=Array.from(index,k=>{if(!remap.has(k)){remap.set(k,vertices.length);vertices.push(k);}return remap.get(k);});
  const geometry=new T.BufferGeometry();
  for(const name of ['position','normal','uv']){
    const a=original.attributes[name],data=new Float32Array(vertices.length*a.itemSize);
    for(let i=0;i<vertices.length;i++)for(let j=0;j<a.itemSize;j++)data[i*a.itemSize+j]=a.array[vertices[i]*a.itemSize+j];
    geometry.setAttribute(name,new T.BufferAttribute(data,a.itemSize));}
  geometry.setAttribute('uv1',geometry.attributes.uv);geometry.setIndex(compact);
  geometry.computeBoundingBox();geometry.computeBoundingSphere();original.computeBoundingBox();
  const dimensions=g=>g.boundingBox.getSize(new T.Vector3()).toArray();
  const sizes=[dimensions(original),dimensions(geometry)];
  requireThat(index.length<originalIndex.length&&sizes[1].every((v,i)=>v/sizes[0][i]>.94&&v/sizes[0][i]<=1.00001),'Rubble silhouette bounds changed too much');
  return {geometry,record:{originalTriangles:originalIndex.length/3,trialTriangles:index.length/3,
    originalVertices:p.count,trialVertices:vertices.length,relativeMeshoptError:error,boundsMeters:sizes}};
}

const decodeSrgb=Array.from({length:256},(_,i)=>{const x=i/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});
const encodeSrgb=x=>255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055);
async function smallMap(old,side,kind,id){
  const im=old.image,src=document.createElement('canvas'),out=document.createElement('canvas');
  src.width=im.width;src.height=im.height;out.width=out.height=side;
  requireThat(im.width===1024&&im.height===1024&&Number.isInteger(1024/side),'Unexpected texture dimensions');
  const a=src.getContext('2d',{willReadFrequently:true}),b=out.getContext('2d');
  a.drawImage(im,0,0);const data=a.getImageData(0,0,1024,1024).data,result=b.createImageData(side,side),s=1024/side;
  for(let y=0,d=0;y<side;y++)for(let x=0;x<side;x++,d+=4){
    let r=0,g=0,k=0,alpha=0;
    for(let j=0;j<s;j++)for(let i=0;i<s;i++){
      const t=4*((y*s+j)*1024+x*s+i);
      if(kind==='albedo'){r+=decodeSrgb[data[t]];g+=decodeSrgb[data[t+1]];k+=decodeSrgb[data[t+2]];}
      else {r+=data[t];g+=data[t+1];k+=data[t+2];}alpha+=data[t+3];}
    r/=s*s;g/=s*s;k/=s*s;
    if(kind==='albedo'){r=encodeSrgb(r);g=encodeSrgb(g);k=encodeSrgb(k);}
    if(kind==='normal'){r=r/127.5-1;g=g/127.5-1;k=k/127.5-1;
      const l=Math.hypot(r,g,k)||1;r=(r/l+1)*127.5;g=(g/l+1)*127.5;k=(k/l+1)*127.5;}
    result.data.set([Math.round(r),Math.round(g),Math.round(k),Math.round(alpha/(s*s))],d);}
  b.putImageData(result,0,0);
  const blob=await new Promise((ok,fail)=>out.toBlob(v=>v?ok(v):fail(Error('PNG encoding failed')),'image/png'));
  const url=URL.createObjectURL(blob),decoded=new Image();decoded.src=url;
  try {await decoded.decode();}finally{URL.revokeObjectURL(url);}
  requireThat(decoded.naturalWidth===side&&decoded.naturalHeight===side,'Trial PNG failed independent decode');
  const texture=old.clone();texture.source=new T.Source(decoded);texture.name=id+'_'+kind+'_'+side;texture.needsUpdate=true;
  requireThat(old.source!==texture.source&&old.image.width===1024,'Changed the control texture');
  src.width=out.width=1;return texture;
}
export async function smallerMountedMaps(loaded){
  const rows=[];
  for(const {spec,material:m} of loaded){
    requireThat(m.aoMap===m.metalnessMap&&m.aoMap===m.roughnessMap,'Original ORM not shared');
    const albedo=await smallMap(m.map,512,'albedo',spec.id),normal=await smallMap(m.normalMap,512,'normal',spec.id),
      orm=await smallMap(m.aoMap,256,'orm',spec.id);
    m.map=albedo;m.normalMap=normal;m.aoMap=m.roughnessMap=m.metalnessMap=orm;m.needsUpdate=true;
    rows.push({asset:spec.id,maps:[albedo,normal,orm].map(t=>({name:t.name,width:t.image.naturalWidth,height:t.image.naturalHeight}))});
  }
  return rows;
}

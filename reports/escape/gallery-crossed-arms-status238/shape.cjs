'use strict';
// Repousee relief from the two existing MPFB-derived, decimated arm shells. No new surface or finish.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const arms=[
  {name:'over arm',lo:9540,hi:10410,root:-.255,hand:.26,axial:.138,crossLift:.100,handLift:.043},
  {name:'under arm',lo:10410,hi:11280,root:.40,hand:-.085,axial:.122,crossLift:.041,handLift:.022}
];
const smooth=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t));
function field(a,y,z){
  const t=Math.max(0,Math.min(1,(z-a.root)/(a.hand-a.root))),s=smooth(t);
  // Leave the shoulder socket and upper arm seated in the torso. Bow out the
  // middle; keep both hands close to the opposite shoulders, not floating en bloc.
  const front=smooth((y+.095)/.18),arch=Math.sin(Math.PI*t)**2;
  return [front*a.axial*s,front*(a.crossLift*arch+a.handLift*s)];
}
function make(source){
  assert.equal(sha(source),'97404ab6c33bc2c08de9ece1018eb634130b33dd88ba3988ff8c253f39d5af1e','wrong source model');
  const at=20+source.readUInt32LE(12),j=JSON.parse(source.toString('utf8',20,at));
  assert.equal(source.toString('ascii',at+4,at+8),'BIN\0');assert.equal(source.readUInt32LE(8),source.length);
  const src=source.subarray(at+8),bin=Buffer.from(src),p=j.meshes[0].primitives[0];
  assert.deepEqual(p,{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3,TEXCOORD_1:4},material:0});
  const count=j.accessors[0].count,base=i=>j.bufferViews[j.accessors[i].bufferView].byteOffset||0;
  assert.equal(count,17406);
  const read=(buf,k,i)=>[0,1,2].map(d=>buf.readFloatLE(base(k)+12*i+4*d));
  const put=(k,i,vs)=>vs.forEach((v,d)=>bin.writeFloatLE(v,base(k)+12*i+4*d));
  const rows=[],allowed=new Uint8Array(bin.length),step=.00001;
  for(const a of arms){
    let moved=0,fixed=0,rear=0,maxLift=0,maxAdvance=0,minJac=Infinity,maxNormErr=0;
    for(let i=a.lo;i<a.hi;i++){
      const [x,y,z]=read(src,0,i),[nx,ny,nz]=read(src,1,i),[dx,dy]=field(a,y,z);
      if(dx===0&&dy===0){fixed++;if(y<=-.095)rear++;continue;}
      const diff=(s,t)=>s.map((v,k)=>(v-t[k])/(2*step));
      const [xy,yy]=diff(field(a,y+step,z),field(a,y-step,z));
      const [xz,yz]=diff(field(a,y,z+step),field(a,y,z-step));
      const det=1+yy;assert(det>.98);minJac=Math.min(minJac,det);
      const ey=(ny-xy*nx)/det,ez=nz-xz*nx-yz*ey,l=Math.hypot(nx,ey,ez);
      put(0,i,[x+dx,y+dy,z]);put(1,i,[nx/l,ey/l,ez/l]);
      maxNormErr=Math.max(maxNormErr,Math.abs(1-Math.hypot(...read(bin,1,i))));
      allowed.fill(1,base(0)+12*i,base(0)+12*i+8);
      allowed.fill(1,base(1)+12*i,base(1)+12*i+12);
      maxLift=Math.max(maxLift,read(bin,0,i)[1]-y);maxAdvance=Math.max(maxAdvance,read(bin,0,i)[0]-x);moved++;
    }
    assert(moved>200&&fixed>30&&rear>20&&maxNormErr<1e-5);
    rows.push({name:a.name,triangles:(a.hi-a.lo)/3,movedCorners:moved,fixedCorners:fixed,rearCornersAnchored:rear,maxLiftM:maxLift,maxHeadwardM:maxAdvance,minJac,maxNormErr});
  }
  // Check every stored byte, including both embedded textures, all UVs and vertex colors.
  for(let i=0;i<bin.length;i++)if(bin[i]!==src[i])assert(allowed[i]);
  const mn=[Infinity,Infinity,Infinity],mx=mn.map(x=>-x);
  for(let i=0;i<count;i++)read(bin,0,i).forEach((v,k)=>{mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v);});
  assert(mx[1]<.35&&Math.abs(mn[1]+.35)<1e-6,'Outside obstacle height');
  j.accessors[0].min=mn;j.accessors[0].max=mx;
  let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const header=Buffer.from(source.subarray(0,20));header.writeUInt32LE(json.length,12);header.writeUInt32LE(28+json.length+bin.length,8);
  const bytes=Buffer.concat([header,json,source.subarray(at,at+8),bin]);
  return {bytes,proof:{baseline:sha(source),candidate:sha(bytes),triangles:count/3,primitives:j.meshes[0].primitives.length,rows,
    bounds:{min:mn,max:mx},geometryOutsideArmsUnchanged:true,allMaterialAndTextureBytesUnchanged:true,
    method:'Smooth local forward bend toward opposing shoulders and unequal lift at the crossing. Normals transformed by inverse-transpose Jacobian. Horizontal footprint is not claimed identical; the game collider is not edited.'}};
}
if(require.main===module){
  const source=path.resolve(__dirname,'../gallery-firelit-relief-status236/firelit-king.glb'),dest=path.resolve(process.argv[2]||__dirname);
  const {bytes,proof}=make(fs.readFileSync(source));fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'crossed-arms.glb'),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(dest,'shape-check.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(proof);
}module.exports={make,arms};

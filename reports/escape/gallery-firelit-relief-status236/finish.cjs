'use strict';
// An uninstalled material study of the low, broken gallery king. Use the existing PBR
// swatches rather than splitting the prop or adding a light. The model stays one draw.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const ranges=[
  {role:'first broken face',a:5493,b:6123,stone:true},
  {role:'face and headdress',a:6123,b:9540,u:.625,gain:[.74,.81,.94],lift:[13,11,8]},
  {role:'crossed arms',a:9540,b:11280,u:.875,gain:[.56,.62,.75],lift:[8,7,5]},
  {role:'neck and beard',a:11280,b:11808,u:.875,gain:[.22,.25,.30],lift:[4,3,2]},
  {role:'second broken face',a:16272,b:16854,stone:true}
];
function make(source){
  assert.equal(sha(source),'39d5a3642f2113971d3f92a7bcc74619bf50212a7a352272f06df67769bdc88e','Unexpected starting model');
  const b=Buffer.from(source),end=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,end));
  assert.equal(b.readUInt32LE(8),b.length);assert.equal(b.toString('ascii',end+4,end+8),'BIN\0');
  assert.deepEqual(j.meshes[0].primitives[0],{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3,TEXCOORD_1:4},material:0});
  const n=j.accessors[0].count;assert.equal(n,17406);
  const offset=k=>end+8+(j.bufferViews[k].byteOffset||0);
  const c0=offset(2),u0=offset(3),norm=offset(1),allowed=new Uint8Array(b.length);
  for(const r of ranges)for(let i=r.a;i<r.b;i++){
    const c=c0+i*4,u=u0+i*8;
    assert.equal(b.readFloatLE(u),r.stone?.375:.125);assert.equal(b.readFloatLE(u+4),.5);
    // Patina collects in recesses; on upward planes more of the warm underlayer is visible.
    // The effect is in object space and does not depend on the camera or the fire positions.
    const up=Math.min(1,Math.max(0,(b.readFloatLE(norm+12*i+4)+.22)/1.12));
    const wear=.45+.55*up;
    for(let k=0;k<3;k++){
      const old=source[c+k],gain=r.stone?[.30,.40,.52][k]:r.gain[k],lift=r.stone?[13,13,12][k]:r.lift[k];
      b[c+k]=Math.min(255,Math.round(old+wear*(old*gain+lift)));
      allowed[c+k]=1;
    }
    if(!r.stone){b.writeFloatLE(r.u,u);allowed.fill(1,u,u+4);}
  }
  // Only these RGB bytes and the selected U components may change. In particular:
  // both complete PNGs, grain UVs, all alpha, eyes/brows, feet, and all geometry are protected.
  let changed=0;for(let i=0;i<b.length;i++)if(source[i]!==b[i]){assert.equal(allowed[i],1);changed++;}
  assert(changed>0);
  return {bytes:b,proof:{baseline:sha(source),candidate:sha(b),triangles:n/3,changedBytes:changed,
    ranges,endIsExclusive:true,unchangedOutsideAllowedBytes:true,
    protected:['positions','normals','all alpha','eyes and brows','feet','remainder of robe','waist grain atlas and coordinates','PBR palette image']}};
}
if(require.main===module){
  const root=process.env.DTE_ROOT||path.resolve(__dirname,'../../..');
  const base=path.join(root,'reports/escape/gallery-grain-status233/fractured-king.glb'),out=process.argv[2]||__dirname;
  const {bytes,proof}=make(fs.readFileSync(base));fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'firelit-king.glb'),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(out,'material-check.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(proof);
}
module.exports={make};

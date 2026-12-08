'use strict';
// Status 240, one outline trial. Starts from the Status 239 wrist trial and writes a new file beside this script.
// It may change only the positions and normals of corners 10410 to 11279 (the under arm). No new surface, no finish change.
// The upper arm and elbow (model z >= 0.26) stay. The wrist and hand swing about the elbow, toward the far upper arm.
// Run: node shape.cjs [destination folder]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const START='a46f0ed4f4cfe381239d8270447bad1c2003ddef9e4b3ffd1060497d15822c2a';
const LO=10410,HI=11280,OVER_LO=9540;
// The layout solid of the fallen king, in the model's own frame: 3.5 long (x), 0.7 high (y), 1.0 wide (z).
const SOLID_HALF=[1.75,.35,.5];
const field={swingDeg:28,elbow:{x:.22,z:.33},liftM:.03,zStart:.26,zFull:.14,yFixed:.06,yFull:.115};
const smooth=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t));
function move(x,y,z){
  const w=smooth((field.zStart-z)/(field.zStart-field.zFull)),a=-field.swingDeg*Math.PI/180*w,c=Math.cos(a),s=Math.sin(a);
  const dx=x-field.elbow.x,dz=z-field.elbow.z;
  return [field.elbow.x+c*dx-s*dz,y+field.liftM*w*smooth((y-field.yFixed)/(field.yFull-field.yFixed)),field.elbow.z+s*dx+c*dz];
}
const inv3=m=>{const [a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,det=a*A+b*B+c*C;
  return {det,m:[A,c*h-b*i,b*f-c*e,B,a*i-c*g,c*d-a*f,C,b*g-a*h,a*e-b*d].map(v=>v/det)};};
function make(source){
  assert.equal(sha(source),START,'wrong starting model');
  const at=20+source.readUInt32LE(12),j=JSON.parse(source.toString('utf8',20,at));
  assert.equal(source.toString('ascii',at+4,at+8),'BIN\0');assert.equal(source.readUInt32LE(8),source.length);
  const src=source.subarray(at+8),bin=Buffer.from(src),p=j.meshes[0].primitives[0];
  assert.deepEqual(p,{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3,TEXCOORD_1:4},material:0});
  const count=j.accessors[0].count,base=i=>j.bufferViews[j.accessors[i].bufferView].byteOffset||0;
  assert.equal(count,17406);
  const read=(buf,k,i)=>[0,1,2].map(d=>buf.readFloatLE(base(k)+12*i+4*d));
  const put=(k,i,vs)=>vs.forEach((v,d)=>bin.writeFloatLE(v,base(k)+12*i+4*d));
  const allowed=new Uint8Array(bin.length),step=.00001;
  let moved=0,fixed=0,upperArmFixed=0,upperArmCorners=0,maxMove=0,minDet=Infinity,maxDet=0,maxNormErr=0;
  for(let i=LO;i<HI;i++){
    const q=read(src,0,i),n=read(src,1,i),to=move(...q);
    if(q[2]>=field.zStart)upperArmCorners++;
    if(to.every((v,k)=>v===q[k])){fixed++;if(q[2]>=field.zStart)upperArmFixed++;continue;}
    // A normal goes by the inverse transpose of the Jacobian of the map, taken by central differences.
    const J=[];for(let r=0;r<3;r++)J.push(0,0,0);
    for(let c=0;c<3;c++){const hi=q.slice(),lo=q.slice();hi[c]+=step;lo[c]-=step;const a=move(...hi),b=move(...lo);for(let r=0;r<3;r++)J[r*3+c]=(a[r]-b[r])/(2*step);}
    const {det,m}=inv3(J);assert(det>.5,'surface folded');minDet=Math.min(minDet,det);maxDet=Math.max(maxDet,det);
    const e=[0,1,2].map(c=>m[c]*n[0]+m[3+c]*n[1]+m[6+c]*n[2]),l=Math.hypot(...e);   // transpose of the inverse times n
    put(0,i,to);put(1,i,e.map(v=>v/l));
    maxNormErr=Math.max(maxNormErr,Math.abs(1-Math.hypot(...read(bin,1,i))));
    allowed.fill(1,base(0)+12*i,base(0)+12*i+12);allowed.fill(1,base(1)+12*i,base(1)+12*i+12);
    maxMove=Math.max(maxMove,Math.hypot(...read(bin,0,i).map((v,k)=>v-q[k])));moved++;
  }
  assert.equal(upperArmFixed,upperArmCorners,'upper arm moved');assert(moved>300&&maxNormErr<1e-5);
  // Every stored byte is compared: both textures, all UVs, all vertex colours, every corner outside 10410 to 11279.
  let changedBytes=0,first=Infinity,last=-1;
  for(let i=0;i<bin.length;i++)if(bin[i]!==src[i]){assert(allowed[i],'byte outside the allowed corners changed');changedBytes++;}
  for(let i=0;i<count;i++)if(![0,1].every(k=>read(bin,k,i).every((v,d)=>v===read(src,k,i)[d]))){first=Math.min(first,i);last=Math.max(last,i);}
  assert(first>=LO&&last<HI);
  const extent=(buf,lo,hi)=>{const mn=[Infinity,Infinity,Infinity],mx=mn.map(x=>-x);
    for(let i=lo;i<hi;i++)read(buf,0,i).forEach((v,k)=>{mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v);});return {min:mn,max:mx};};
  // Overhang: how far a part reaches past the layout solid on each axis (0 when inside).
  const over=e=>({pastMin:e.min.map((v,k)=>Math.max(0,-SOLID_HALF[k]-v)),pastMax:e.max.map((v,k)=>Math.max(0,v-SOLID_HALF[k]))});
  const all=extent(bin,0,count),armBefore=extent(src,LO,HI),armAfter=extent(bin,LO,HI),rest=extent(src,0,LO);
  assert(all.max[1]<.35&&Math.abs(all.min[1]+.35)<1e-6,'Outside obstacle height');
  // The swing must add no overhang: the under arm may not reach further past the solid than it did.
  const oa=over(armAfter),ob=over(armBefore);
  for(const side of ['pastMin','pastMax'])oa[side].forEach((v,k)=>assert(v<=ob[side][k]+1e-9,'under arm reaches further past the layout solid'));
  // Where the two arms lie over each other, seen from above: which one is on top.
  const tri=(buf,i)=>[read(buf,0,i),read(buf,0,i+1),read(buf,0,i+2)];
  const topAt=(buf,lo,hi,x,z)=>{let best=-Infinity;for(let i=lo;i<hi;i+=3){const [a,b,c]=tri(buf,i);
    const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-12)continue;
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,w=1-u-v;
    if(u<0||v<0||w<0)continue;best=Math.max(best,u*a[1]+v*b[1]+w*c[1]);}return best;};
  const lap=buf=>{let both=0,underOnTop=0,most=0;for(let x=.10;x<.96;x+=.02)for(let z=-.50;z<.27;z+=.02){
    const u=topAt(buf,LO,HI,x,z),o=topAt(src,OVER_LO,LO,x,z);if(u===-Infinity||o===-Infinity)continue;both++;if(u>o){underOnTop++;most=Math.max(most,u-o);}}
    return {samplesWhereBothArmsLie:both,samplesWhereTheUnderArmIsOnTop:underOnTop,mostAboveTheOverArmM:most};};
  const boundsUnchanged=JSON.stringify(j.accessors[0].min)===JSON.stringify(all.min)&&JSON.stringify(j.accessors[0].max)===JSON.stringify(all.max);
  j.accessors[0].min=all.min;j.accessors[0].max=all.max;
  let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const header=Buffer.from(source.subarray(0,20));header.writeUInt32LE(json.length,12);header.writeUInt32LE(28+json.length+bin.length,8);
  const bytes=Buffer.concat([header,json,source.subarray(at,at+8),bin]);
  return {bytes,proof:{start:sha(source),trial:sha(bytes),startBytes:source.length,trialBytes:bytes.length,triangles:count/3,primitives:j.meshes[0].primitives.length,
    cornersAllowed:[LO,HI-1],firstChangedCorner:first,lastChangedCorner:last,movedCorners:moved,fixedCorners:fixed,
    upperArmCorners,upperArmCornersFixed:upperArmFixed,changedBytes,field,maxMoveM:maxMove,minJacobian:minDet,maxJacobian:maxDet,maxNormErr,
    onlyPositionsAndNormalsOfTheUnderArmChanged:true,everyOtherByteOfTheBufferUnchanged:true,jsonBoundsUnchanged:boundsUnchanged,
    layoutSolidHalfSizeM:SOLID_HALF,
    extentM:{wholeModelAfter:all,underArmBefore:armBefore,underArmAfter:armAfter,everythingBeforeTheArms:rest},
    reachPastTheLayoutSolidM:{wholeModelAfter:over(all),underArmBefore:ob,underArmAfter:oa},
    armsOverEachOther:{before:lap(src),after:lap(bin)},
    method:'The wrist and hand of the under arm turn by 28 degrees about a vertical line through its elbow (x 0.22, z 0.33), toward the far upper arm, and rise by up to 3 cm. The turn fades in along the forearm from z 0.26 to z 0.14, so the upper arm and elbow stay and the long forearm triangles follow. Normals go by the inverse transpose of the Jacobian. The elbow is not moved sideways. The game collider is not edited and nothing is installed.'}};
}
if(require.main===module){
  const source=path.join(__dirname,'../gallery-wrist-status239/wrist-trial.glb'),dest=path.resolve(process.argv[2]||__dirname);
  const {bytes,proof}=make(fs.readFileSync(source));fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'forearm-trial.glb'),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(dest,'shape-check.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(proof,null,1));
}module.exports={make,field,START};

'use strict';
// Status 239, one wrist-only trial. Starts from the Status 238 trial model and writes a new file beside this script.
// It may change only the positions and normals of corners 10410 to 11279 (the under arm). No new surface, no finish change.
// Run: DTE_ROOT=<checkout of main at 27e5bda3 or later> node shape.cjs [destination folder]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const START='4b0b0b33030ed0992096d9e09cec5f72f419103411683ab2ebcd85dfc17df1aa';
const LO=10410,HI=11280,OVER_LO=9540;
// The under arm runs from its shoulder (model z about 0.40) across the chest to its hand (z about -0.085).
// Upper arm and elbow: z >= 0.26, untouched. Lower forearm, wrist and hand: full effect from z <= 0.10.
const field={liftM:.05,zStart:.26,zFull:.14,yFixed:.06,yFull:.115,crossing:{x:.62,z:.07,radiusM:.14}};
const smooth=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t));
// Raise the top of the lower forearm, the wrist and the hand off the chest. What lies in the chest stays where it is,
// so the wall of the forearm that faces the aisle grows taller and no gap opens under the arm.
// Under the over arm the two shells already run into each other in the Status 238 model, so there the rise is held back:
// the wrist passes under the other arm and the hand comes up again beyond it.
function lift(x,y,z){
  const c=field.crossing,under=smooth(1-Math.hypot(x-c.x,z-c.z)/c.radiusM);
  return field.liftM*(1-under)*smooth((field.zStart-z)/(field.zStart-field.zFull))*smooth((y-field.yFixed)/(field.yFull-field.yFixed));
}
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
  let moved=0,fixed=0,upperArmFixed=0,upperArmCorners=0,inChestFixed=0,maxLift=0,minStretch=Infinity,maxStretch=0,maxNormErr=0;
  for(let i=LO;i<HI;i++){
    const [x,y,z]=read(src,0,i),[nx,ny,nz]=read(src,1,i),dy=lift(x,y,z);
    if(z>=field.zStart)upperArmCorners++;
    if(dy===0){fixed++;if(z>=field.zStart)upperArmFixed++;else if(y<=field.yFixed)inChestFixed++;continue;}
    // The map is (x, y, z) -> (x, y + g(x, y, z), z). A normal goes by the inverse transpose of its Jacobian.
    const gx=(lift(x+step,y,z)-lift(x-step,y,z))/(2*step),gy=(lift(x,y+step,z)-lift(x,y-step,z))/(2*step),gz=(lift(x,y,z+step)-lift(x,y,z-step))/(2*step);
    const det=1+gy;assert(det>.98,'surface folded');minStretch=Math.min(minStretch,det);maxStretch=Math.max(maxStretch,det);
    const ey=ny/det,ex=nx-gx*ey,ez=nz-gz*ey,l=Math.hypot(ex,ey,ez);
    put(0,i,[x,y+dy,z]);put(1,i,[ex/l,ey/l,ez/l]);
    maxNormErr=Math.max(maxNormErr,Math.abs(1-Math.hypot(...read(bin,1,i))));
    allowed.fill(1,base(0)+12*i+4,base(0)+12*i+8);   // the y of the position only
    allowed.fill(1,base(1)+12*i,base(1)+12*i+12);    // the normal
    maxLift=Math.max(maxLift,read(bin,0,i)[1]-y);moved++;
  }
  assert.equal(upperArmFixed,upperArmCorners,'upper arm moved');
  assert(moved>300&&maxNormErr<1e-5);
  // Every stored byte is compared: both textures, all UVs, all vertex colours, every corner outside 10410 to 11279.
  let changedBytes=0,first=Infinity,last=-1;
  for(let i=0;i<bin.length;i++)if(bin[i]!==src[i]){assert(allowed[i],'byte outside the allowed corners changed');changedBytes++;}
  for(let i=0;i<count;i++){
    const same=[0,1].every(k=>read(bin,k,i).every((v,d)=>v===read(src,k,i)[d]));
    if(!same){first=Math.min(first,i);last=Math.max(last,i);}
  }
  assert(first>=LO&&last<HI);
  // Clearance: the raised under arm must stay below the top of the over arm where the two cross, seen from above.
  const tri=(buf,i)=>[read(buf,0,i),read(buf,0,i+1),read(buf,0,i+2)];
  const topAt=(buf,lo,hi,x,z)=>{let best=-Infinity;for(let i=lo;i<hi;i+=3){const [a,b,c]=tri(buf,i);
    const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-12)continue;
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,w=1-u-v;
    if(u<0||v<0||w<0)continue;best=Math.max(best,u*a[1]+v*b[1]+w*c[1]);}return best;};
  let crossings=0,minClearBefore=Infinity,minClearAfter=Infinity,reliefBefore=0,reliefAfter=0,reliefN=0;
  for(let x=.30;x<.96;x+=.02)for(let z=-.20;z<.27;z+=.02){
    const u0=topAt(src,LO,HI,x,z);if(u0===-Infinity)continue;
    const u1=topAt(bin,LO,HI,x,z),o=topAt(src,OVER_LO,LO,x,z);
    // Only under the body of the over arm (its top at 0.25 m or more), not under its sloping side wall.
    if(o>=.25){crossings++;minClearBefore=Math.min(minClearBefore,o-u0);minClearAfter=Math.min(minClearAfter,o-u1);continue;}
    // Where the over arm does not cover it: how far the under arm stands above the body beneath it.
    const body=Math.max(topAt(src,0,OVER_LO,x,z),topAt(src,HI,count,x,z));
    if(o===-Infinity&&body>-Infinity&&z<=field.zFull+.1){reliefBefore+=u0-body;reliefAfter+=u1-body;reliefN++;}
  }
  assert(minClearAfter>.01,'under arm pokes through the top of the over arm');
  const mn=[Infinity,Infinity,Infinity],mx=mn.map(x=>-x);
  for(let i=0;i<count;i++)read(bin,0,i).forEach((v,k)=>{mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v);});
  assert(mx[1]<.35&&Math.abs(mn[1]+.35)<1e-6,'Outside obstacle height');
  const boundsUnchanged=JSON.stringify(j.accessors[0].min)===JSON.stringify(mn)&&JSON.stringify(j.accessors[0].max)===JSON.stringify(mx);
  j.accessors[0].min=mn;j.accessors[0].max=mx;
  let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const header=Buffer.from(source.subarray(0,20));header.writeUInt32LE(json.length,12);header.writeUInt32LE(28+json.length+bin.length,8);
  const bytes=Buffer.concat([header,json,source.subarray(at,at+8),bin]);
  return {bytes,proof:{start:sha(source),trial:sha(bytes),triangles:count/3,primitives:j.meshes[0].primitives.length,
    cornersAllowed:[LO,HI-1],firstChangedCorner:first,lastChangedCorner:last,movedCorners:moved,fixedCorners:fixed,
    upperArmCorners,upperArmCornersFixed:upperArmFixed,cornersFixedInTheChest:inChestFixed,changedBytes,
    field,maxLiftM:maxLift,minVerticalStretch:minStretch,maxVerticalStretch:maxStretch,maxNormErr,
    onlyTheYOfPositionsAndTheNormalsChanged:true,everyOtherByteOfTheBufferUnchanged:true,jsonBoundsUnchanged:boundsUnchanged,
    underTheBodyOfTheOverArm:{samples:crossings,leastGapBelowItsTopBeforeM:minClearBefore,leastGapBelowItsTopAfterM:minClearAfter},
    whereTheUnderArmLiesOpenOnTheBody:{samples:reliefN,meanHeightAboveBodyBeforeM:reliefBefore/reliefN,meanHeightAboveBodyAfterM:reliefAfter/reliefN},
    bounds:{min:mn,max:mx},
    method:'The top of the under arm, from mid forearm to the hand, is raised by up to 5 cm. Corners at or below y 0.06 m stay, corners at or above y 0.115 m rise in full, and the rise fades in along the arm from z 0.26 to z 0.14. Within 14 cm of the crossing point (x 0.62, z 0.07) the rise is held back, to nothing at the point itself, because the two arm shells already run into each other there. Normals go by the inverse transpose of the Jacobian. The game collider is not edited and nothing is installed.'}};
}
if(require.main===module){
  const root=path.resolve(process.env.DTE_ROOT||path.join(__dirname,'../../..'));
  const source=path.join(root,'reports/escape/gallery-crossed-arms-status238/crossed-arms.glb'),dest=path.resolve(process.argv[2]||__dirname);
  const {bytes,proof}=make(fs.readFileSync(source));fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'wrist-trial.glb'),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(dest,'shape-check.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(proof);
}module.exports={make,field,START};

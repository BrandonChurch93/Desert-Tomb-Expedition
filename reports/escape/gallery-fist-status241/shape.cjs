'use strict';
// Status 241, a new hand end for the under arm of the Status 240 trial. Not a rotation: the forearm keeps its line.
// The 196 triangles of the old wrist and hand lump are laid out again as a tapered wrist and a closed fist standing on
// its edge: four finger bands on the side that faces the head, the back of the hand on the other side, a thumb on top.
// The 16 forearm triangles keep their elbow ends and close in on the narrower wrist.
// Only positions and normals of corners 10410 to 11279 may change. Colours, UVs, textures and every other corner stay.
// Run: node shape.cjs [destination folder]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const START='b87b5dd8f534b02857330786b860fdcf9f631251ec4fa2ee829b1e619a02fcab',EARLIER='a46f0ed4f4cfe381239d8270447bad1c2003ddef9e4b3ffd1060497d15822c2a';
const LO=10410,HI=11280,OVER_LO=9540,SOLID_HALF=[1.75,.35,.5];
// The hand's own frame: s runs from the elbow along the forearm, t across it toward the head, y is up.
const frame={elbow:[.22,.33],along:[.423,-.906],across:[.906,.423]};
const plan={wrist:{s:.495,t:.045,y:.175,halfWide:.047,halfHigh:.05},
  fist:{t:.03,bottom:.10,top:.315,sHeel:.56,sFull:.60,sKnuckle:.74,sEnd:.775,sCap:.788,
    crest:.066,groove:.036,back:.065},
  thumb:{s0:.585,s1:.725,t0:-.012,t1:.05,rise:.018},creaseDeg:45};
const world=(s,t,y)=>[frame.elbow[0]+s*frame.along[0]+t*frame.across[0],y,frame.elbow[1]+s*frame.along[1]+t*frame.across[1]];
const local=p=>{const dx=p[0]-frame.elbow[0],dz=p[2]-frame.elbow[1];return [dx*frame.along[0]+dz*frame.along[1],dx*frame.across[0]+dz*frame.across[1],p[1]];};
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
function hand(){
  const f=plan.fist,w=plan.wrist,yc=(f.bottom+f.top)/2,band=(f.top-f.bottom)/8;
  // The fist's section in (t, y), counter-clockwise seen from the knuckle end: nine points up the finger side, then round.
  const section=[];
  for(let k=0;k<=8;k++)section.push([f.t+(k===0||k===8?.045:k%2?f.crest:f.groove),f.bottom+k*band]);
  section.push([f.t-.03,f.top],[f.t-.06,f.top-.015],[f.t-f.back,f.top-.05],[f.t-f.back,f.bottom+.05],[f.t-.06,f.bottom+.015],[f.t-.02,f.bottom]);
  const K=section.length;
  const round=(c,rt,ry)=>section.map(([t,y])=>{const a=Math.atan2((y-yc)/(f.top-f.bottom),(t-f.t)/(f.crest+f.back));return [c[0]+rt*Math.cos(a),c[1]+ry*Math.sin(a)];});
  const mix=(A,B,q)=>A.map((p,i)=>[p[0]+(B[i][0]-p[0])*q,p[1]+(B[i][1]-p[1])*q]);
  const scale=(A,q)=>A.map(([t,y])=>[f.t+(t-f.t)*q,yc+(y-yc)*q]);
  const rings=[[w.s,round([w.t,w.y],w.halfWide*1.03,w.halfHigh*1.03)],[f.sHeel,mix(round([f.t,yc],.062,.088),section,.5)],
    [f.sFull,section],[f.sKnuckle,section],[f.sEnd,scale(section,.8)],[f.sCap,scale(section,.45)]].map(([s,r])=>r.map(([t,y])=>world(s,t,y)));
  const faces=[],mid=s=>world(s,f.t,yc);
  rings.slice(0,-1).forEach((r,j)=>{const n=rings[j+1],s=[w.s,f.sHeel,f.sFull,f.sKnuckle,f.sEnd,f.sCap][j];
    for(let k=0;k<K;k++){const k1=(k+1)%K;faces.push({v:[r[k],r[k1],n[k1]],inside:mid(s)},{v:[r[k],n[k1],n[k]],inside:mid(s)});}});
  const tip=world(f.sCap+.004,f.t,yc),last=rings[rings.length-1];
  for(let k=0;k<K;k++)faces.push({v:[last[k],last[(k+1)%K],tip],inside:mid(f.sEnd)});
  // The thumb: a low wedge along the top, on the finger side, narrowing to its tip.
  const th=plan.thumb,T=(s,t,y)=>world(s,f.t+t,y),y0=f.top-.004,y1=f.top+th.rise,tm=(th.t0+th.t1)/2;
  const b=[T(th.s0,th.t0,y0),T(th.s0,th.t1,y0),T(th.s1,tm+.012,y0),T(th.s1,tm-.012,y0)],u=[T(th.s0+.01,th.t0+.006,y1),T(th.s0+.01,th.t1-.006,y1),T(th.s1-.012,tm+.008,y1-.006),T(th.s1-.012,tm-.008,y1-.006)];
  const inT=T((th.s0+th.s1)/2,tm,y0-.01);
  for(const [p,q,r,s] of [[u[0],u[1],u[2],u[3]],[b[0],b[1],u[1],u[0]],[b[1],b[2],u[2],u[1]],[b[2],b[3],u[3],u[2]],[b[3],b[0],u[0],u[3]]])faces.push({v:[p,q,r],inside:inT},{v:[p,r,s],inside:inT});
  for(const fc of faces){let n=cross(sub(fc.v[1],fc.v[0]),sub(fc.v[2],fc.v[0]));const c=fc.v[0].map((_,k)=>(fc.v[0][k]+fc.v[1][k]+fc.v[2][k])/3);
    if(dot(n,sub(c,fc.inside))<0){fc.v=[fc.v[0],fc.v[2],fc.v[1]];n=n.map(v=>-v);}fc.area=Math.hypot(...n)/2;fc.n=unit(n);}
  // Corner normals: neighbours at the same place are averaged when their faces lie within the crease angle.
  const key=p=>p.map(v=>v.toFixed(6)).join(),at=new Map();
  faces.forEach((fc,i)=>fc.v.forEach(p=>{const k=key(p);at.set(k,(at.get(k)||[]).concat(i));}));
  const cosCrease=Math.cos(plan.creaseDeg*Math.PI/180);
  for(const fc of faces)fc.normals=fc.v.map(p=>unit(at.get(key(p)).map(i=>faces[i]).filter(o=>dot(o.n,fc.n)>=cosCrease).reduce((s,o)=>s.map((v,k)=>v+o.n[k]*o.area),[0,0,0])));
  return {faces,wristRing:rings[0],sectionPoints:K,park:mid((f.sFull+f.sKnuckle)/2)};
}
function make(source,earlier){
  assert.equal(sha(source),START,'wrong starting model');assert.equal(sha(earlier),EARLIER,'wrong Status 239 model');
  const at=20+source.readUInt32LE(12),j=JSON.parse(source.toString('utf8',20,at));
  assert.equal(source.toString('ascii',at+4,at+8),'BIN\0');assert.equal(source.readUInt32LE(8),source.length);
  const src=source.subarray(at+8),bin=Buffer.from(src),old=earlier.subarray(20+earlier.readUInt32LE(12)+8),p=j.meshes[0].primitives[0];
  assert.deepEqual(p,{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3,TEXCOORD_1:4},material:0});
  const count=j.accessors[0].count,base=i=>j.bufferViews[j.accessors[i].bufferView].byteOffset||0;assert.equal(count,17406);
  const read=(buf,k,i)=>[0,1,2].map(d=>buf.readFloatLE(base(k)+12*i+4*d));
  const allowed=new Uint8Array(bin.length);
  const put=(k,i,vs)=>{vs.forEach((v,d)=>bin.writeFloatLE(v,base(k)+12*i+4*d));allowed.fill(1,base(k)+12*i,base(k)+12*i+12);};
  // The wrist and hand are the corners that lay at z < 0.14 in the Status 239 model, as in Status 240.
  const inHand=i=>old.readFloatLE(base(0)+12*i+8)<.14,handTris=[],bridge=[];let upperTris=0;
  for(let i=LO;i<HI;i+=3){const n=[0,1,2].filter(k=>inHand(i+k)).length;if(n===3)handTris.push(i);else if(n)bridge.push(i);else upperTris++;}
  // The stored winding must face outward the way this script builds it.
  let agree=0;for(let i=0;i<count;i+=3){const [a,b,c]=[0,1,2].map(k=>read(src,0,i+k));if(dot(cross(sub(b,a),sub(c,a)),read(src,1,i))>0)agree++;}
  assert(agree>count/3*.95,'stored winding is not counter-clockwise');
  const {faces,wristRing,sectionPoints,park}=hand();assert(faces.length<=handTris.length,'not enough triangles: '+faces.length+' > '+handTris.length);
  // Colours stay with their corners. The darker old triangles go to the faces that look down, so the creases stay dark.
  const light=i=>[0,1,2].reduce((s,k)=>s+bin[base(2)+4*(i+k)]+bin[base(2)+4*(i+k)+1]+bin[base(2)+4*(i+k)+2],0);
  const byLight=handTris.slice().sort((a,b)=>light(a)-light(b)||a-b),byUp=faces.map((f,i)=>i).sort((a,b)=>faces[a].n[1]-faces[b].n[1]||a-b);
  const used=new Set();
  byUp.forEach((fi,r)=>{const i=byLight[Math.round(r*(byLight.length-1)/(byUp.length-1))];assert(!used.has(i));used.add(i);
    faces[fi].v.forEach((v,k)=>{put(0,i+k,v);put(1,i+k,faces[fi].normals[k]);});});
  const parked=handTris.filter(i=>!used.has(i));
  for(const i of parked)for(let k=0;k<3;k++){put(0,i+k,park);put(1,i+k,[0,1,0]);}   // spare triangles, closed to a point inside the fist
  // The forearm: each wrist-end corner goes to the place on the new wrist ring that lies at its own angle round the arm.
  const w=plan.wrist,ends=[];for(const i of bridge)for(let k=0;k<3;k++)if(inHand(i+k))ends.push(i+k);
  const c0=ends.map(i=>local(read(src,0,i))).reduce((s,q)=>s.map((v,k)=>v+q[k]/ends.length),[0,0,0]);
  for(const i of ends){const q=local(read(src,0,i)),a=Math.atan2(q[2]-c0[2],q[1]-c0[1]);put(0,i,world(w.s,w.t+w.halfWide*Math.cos(a),w.y+w.halfHigh*Math.sin(a)));}
  const bn=new Map(),bkey=i=>read(bin,0,i).map(v=>v.toFixed(6)).join();let bridgeFlipped=0;
  for(const i of bridge){const [a,b,c]=[0,1,2].map(k=>read(bin,0,i+k)),n=cross(sub(b,a),sub(c,a)),n0=(()=>{const [d,e,f]=[0,1,2].map(k=>read(src,0,i+k));return cross(sub(e,d),sub(f,d));})();
    if(dot(unit(n),unit(n0))<0)bridgeFlipped++;for(let k=0;k<3;k++)if(inHand(i+k)){const key=bkey(i+k);bn.set(key,(bn.get(key)||[0,0,0]).map((v,d)=>v+n[d]));}}
  for(const i of ends)put(1,i,unit(bn.get(bkey(i))));
  let changedBytes=0,first=Infinity,last=-1,upperArmCorners=0,upperArmFixed=0,movedCorners=0;
  for(let i=0;i<bin.length;i++)if(bin[i]!==src[i]){assert(allowed[i],'byte outside the allowed corners changed');changedBytes++;}
  for(let i=0;i<count;i++){const same=k=>read(bin,k,i).every((v,d)=>v===read(src,k,i)[d]);
    if(i>=LO&&i<HI&&old.readFloatLE(base(0)+12*i+8)>=.26){upperArmCorners++;if(same(0)&&same(1))upperArmFixed++;}
    if(!same(0))movedCorners++;if(!same(0)||!same(1)){first=Math.min(first,i);last=Math.max(last,i);}}
  assert(first>=LO&&last<HI);assert.equal(upperArmFixed,upperArmCorners,'upper arm moved');
  const extent=(buf,lo,hi,pick=()=>true)=>{const mn=[Infinity,Infinity,Infinity],mx=mn.map(x=>-x);
    for(let i=lo;i<hi;i++)if(pick(i))read(buf,0,i).forEach((v,k)=>{mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v);});return {min:mn,max:mx};};
  const over=e=>({pastMin:e.min.map((v,k)=>Math.max(0,-SOLID_HALF[k]-v)),pastMax:e.max.map((v,k)=>Math.max(0,v-SOLID_HALF[k]))});
  const all=extent(bin,0,count),armBefore=extent(src,LO,HI),armAfter=extent(bin,LO,HI);
  assert(all.max[1]<.35&&Math.abs(all.min[1]+.35)<1e-6,'Outside obstacle height');
  const oa=over(armAfter),ob=over(armBefore);
  for(const side of ['pastMin','pastMax'])oa[side].forEach((v,k)=>assert(v<=ob[side][k]+1e-9,'under arm reaches further past the layout solid'));
  // What the fist stands on: the top of everything else under its footprint.
  const topAt=(lo,hi,x,z)=>{let best=-Infinity;for(let i=lo;i<hi;i+=3){const [a,b,c]=[0,1,2].map(k=>read(src,0,i+k));
    const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-12)continue;
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;if(u<0||v<0||1-u-v<0)continue;best=Math.max(best,u*a[1]+v*b[1]+(1-u-v)*c[1]);}return best;};
  const under=[];for(const s of [.60,.67,.74])for(const t of [-.03,.03,.09]){const q=world(s,t,0);under.push(Math.max(topAt(0,LO,q[0],q[2]),topAt(HI,count,q[0],q[2])));}
  const handSpan=buf=>{const e=extent(buf,LO,HI,i=>inHand(i)&&!bridge.includes(i-(i-LO)%3)&&!parked.includes(i-(i-LO)%3));const q=[];for(let i=LO;i<HI;i++)if(inHand(i)&&!bridge.includes(i-(i-LO)%3)&&!parked.includes(i-(i-LO)%3))q.push(local(read(buf,0,i)));
    return {along:[Math.min(...q.map(v=>v[0])),Math.max(...q.map(v=>v[0]))],across:[Math.min(...q.map(v=>v[1])),Math.max(...q.map(v=>v[1]))],height:[e.min[1],e.max[1]]};};
  const boundsUnchanged=JSON.stringify(j.accessors[0].min)===JSON.stringify(all.min)&&JSON.stringify(j.accessors[0].max)===JSON.stringify(all.max);
  j.accessors[0].min=all.min;j.accessors[0].max=all.max;
  let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const header=Buffer.from(source.subarray(0,20));header.writeUInt32LE(json.length,12);header.writeUInt32LE(28+json.length+bin.length,8);
  const bytes=Buffer.concat([header,json,source.subarray(at,at+8),bin]);
  return {bytes,proof:{start:sha(source),startBytes:source.length,trial:sha(bytes),trialBytes:bytes.length,triangles:count/3,primitives:j.meshes[0].primitives.length,
    cornersAllowed:[LO,HI-1],firstChangedCorner:first,lastChangedCorner:last,movedCorners,changedBytes,
    underArmTriangles:{oldWristAndHand:handTris.length,usedForTheNewWristAndFist:faces.length,spareClosedToAPointInsideTheFist:parked.length,forearm:bridge.length,upperArmAndElbowUntouched:upperTris},
    upperArmCorners,upperArmCornersFixed:upperArmFixed,forearmTrianglesTurnedOver:bridgeFlipped,sectionPoints,plan,frame,
    handM:{before:handSpan(src),after:handSpan(bin)},topOfWhatLiesUnderTheFistM:{least:Math.min(...under),most:Math.max(...under),fistBottom:plan.fist.bottom},
    onlyPositionsAndNormalsOfTheUnderArmChanged:true,coloursUVsAndTexturesUnchanged:true,everyOtherByteOfTheBufferUnchanged:true,jsonBoundsUnchanged:boundsUnchanged,
    layoutSolidHalfSizeM:SOLID_HALF,extentM:{wholeModelAfter:all,underArmBefore:armBefore,underArmAfter:armAfter},
    reachPastTheLayoutSolidM:{wholeModelAfter:over(all),underArmBefore:ob,underArmAfter:oa},
    method:'The old wrist and hand lump of the under arm is laid out again from its own triangles as a wrist that narrows and a closed fist on its edge: four finger bands on the side toward the head, the back of the hand on the other side, a thumb on top. Each triangle keeps its colours and UVs; the darker ones go to the faces that look down. The forearm triangles keep their elbow ends and meet the narrower wrist. No rotation of the arm. The game collider is not edited and nothing is installed.'}};
}
if(require.main===module){
  const dest=path.resolve(process.argv[2]||__dirname);
  const {bytes,proof}=make(fs.readFileSync(path.join(__dirname,'../gallery-forearm-status240/forearm-trial.glb')),fs.readFileSync(path.join(__dirname,'../gallery-wrist-status239/wrist-trial.glb')));
  fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'fist-trial.glb'),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(dest,'shape-check.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(proof));
}module.exports={make,plan,START};

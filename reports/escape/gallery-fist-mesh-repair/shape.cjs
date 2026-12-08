'use strict';
// Mesh repair of the Status 241 fist trial. Geometry only: no picture is made here.
// The wrist and hand triangles of the under arm are laid out again as one closed, outward-facing skin that is joined
// edge to edge to the eight wrist points of the forearm, and a thumb that is a closed body of its own.
// Shape: a clenched hand on its edge. The wrist widens into the heel of the palm; four fingers of unequal size fold
// round the far end, the row of knuckles slants back toward the little finger, the fingertips step down onto the palm.
// Every face is wound from the layout itself; none is turned by guessing from a point inside.
// Only positions and normals of the old wrist and hand triangles may change. The forearm's wrist points stay where
// Status 241 put them. Colours, UVs, textures and every other corner stay.
// Run: node shape.cjs [destination folder]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const START='1bb408632cc42d16a9085067193db9f8d9d0bfaa5b2937737e5b736434788c2e',EARLIER='a46f0ed4f4cfe381239d8270447bad1c2003ddef9e4b3ffd1060497d15822c2a';
const LO=10410,HI=11280,SOLID_HALF=[1.75,.35,.5];
// The hand's own frame: s runs from the elbow along the forearm, t across it toward the head, y is up.
const frame={elbow:[.22,.33],along:[.423,-.906],across:[.906,.423]};
const plan={t0:.03,bottom:.105,
  fingers:[{name:'little',high:.045,crest:.057},{name:'ring',high:.051,crest:.064},{name:'middle',high:.055,crest:.066},{name:'index',high:.054,crest:.062}],
  grooveDeep:.018,corner:.040,back:.062,
  palm:{s:.605,front:.034,frontCorner:.028,back:.058},tips:{s:.622,crestShare:.92},
  joint:{s:.728},round:{s:.762,frontShare:.78,knuckle:.068,valley:.059},end:{s:.776,frontShare:.45,knuckle:.047,valley:.041},
  slantBack:.028,
  thumb:{path:[[.565,.050,.266],[.635,.066,.293],[.690,.070,.305],[.734,.058,.303]],halfWide:[.024,.023,.021,.016],halfHigh:[.022,.021,.019,.014]},
  creaseDeg:50};
const world=(s,t,y)=>[frame.elbow[0]+s*frame.along[0]+t*frame.across[0],y,frame.elbow[1]+s*frame.along[1]+t*frame.across[1]];
const local=p=>{const dx=p[0]-frame.elbow[0],dz=p[2]-frame.elbow[1];return [dx*frame.along[0]+dz*frame.along[1],dx*frame.across[0]+dz*frame.across[1],p[1]];};
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
const key=p=>p.map(v=>Math.fround(v).toFixed(6)).join();
// Six times the volume a set of faces encloses; positive when they face outward.
const volume6=faces=>faces.reduce((s,f)=>s+dot(f[0],cross(f[1],f[2])),0);
function hand(wrist){
  const f=plan,top=f.bottom+f.fingers.reduce((s,g)=>s+g.high,0);
  // Heights of the front column: bottom corner, then crest and groove of each finger, top corner.
  const front=[{y:f.bottom,kind:'corner'}];let y=f.bottom;
  f.fingers.forEach((g,i)=>{front.push({y:y+g.high/2,kind:'crest',crest:g.crest});y+=g.high;front.push(i<3?{y,kind:'groove',crest:Math.min(g.crest,f.fingers[i+1].crest)}:{y,kind:'corner'});});
  // The back column, top to bottom: a knuckle for each finger and a valley between.
  const back=front.slice(1,-1).reverse().map(p=>({y:p.y,kind:p.kind==='crest'?'knuckle':'valley'}));
  const K=front.length+back.length,slant=y=>-f.slantBack*(1-(y-f.bottom)/(top-f.bottom));
  const ring=(s,slanted,ft,bt)=>front.map(p=>[s+(slanted?slant(p.y):0),f.t0+ft(p),p.y]).concat(back.map(p=>[s+(slanted?slant(p.y):0),f.t0-bt(p),p.y]));
  const fingerT=share=>p=>p.kind==='corner'?f.corner*share:p.kind==='crest'?p.crest*share:(p.crest-f.grooveDeep)*share;
  const rings=[
    ring(f.palm.s,false,p=>p.kind==='corner'?f.palm.frontCorner:f.palm.front,()=>f.palm.back),          // heel of the palm, no fingers yet
    ring(f.tips.s,false,fingerT(f.tips.crestShare),()=>f.back),                                          // fingertips, stepping up from the palm
    ring(f.joint.s,true,fingerT(1),p=>p.kind==='knuckle'?f.back+.003:f.back),                            // the fold of the fingers, widest
    ring(f.round.s,true,fingerT(f.round.frontShare),p=>p.kind==='knuckle'?f.round.knuckle:f.round.valley), // rounding the end, knuckles standing out
    ring(f.end.s,true,fingerT(f.end.frontShare),p=>p.kind==='knuckle'?f.end.knuckle:f.end.valley)];      // the end face
  const soft=new Set();rings.slice(1).forEach(r=>front.forEach((p,k)=>{if(p.kind==='crest')soft.add(key(world(...r[k])));}));
  const tris=[];
  // Wrist to palm: both loops are walked by angle round their own middles and zipped together.
  const angles=loop=>{const c=[1,2].map(d=>loop.reduce((s,p)=>s+p[d],0)/loop.length);return loop.map(p=>Math.atan2(p[2]-c[1],p[1]-c[0]));};
  const sortLoop=loop=>{const a=angles(loop),o=loop.map((p,i)=>i).sort((i,j)=>a[i]-a[j]);return {pts:o.map(i=>loop[i]),a:o.map(i=>a[i])};};
  const W=sortLoop(wrist),a0=angles(rings[0]);
  // The section must already run counter-clockwise with rising angle, from the place where the angle wraps.
  const startAt=a0.indexOf(Math.min(...a0)),R={pts:rings[0].map((_,i)=>rings[0][(i+startAt)%K]),a:a0.map((_,i)=>a0[(i+startAt)%K])};
  for(let i=1;i<K;i++)assert(R.a[i]>R.a[i-1],'section does not run round its middle');
  for(let i=1;i<W.pts.length;i++)assert(W.a[i]>W.a[i-1]);
  const n=W.pts.length,wa=i=>i<n?W.a[i]:W.a[i-n]+2*Math.PI,ra=j=>j<K?R.a[j]:R.a[j-K]+2*Math.PI;
  for(let i=0,j=0;i<n||j<K;){
    if(i<n&&(j===K||wa(i+1)<=ra(j+1))){tris.push([W.pts[i],W.pts[(i+1)%n],R.pts[j%K]]);i++;}
    else{tris.push([W.pts[i%n],R.pts[(j+1)%K],R.pts[j]]);j++;}
  }
  const stitched=tris.length;
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<K;k++){const r=rings[j],q=rings[j+1],k1=(k+1)%K;tris.push([r[k],r[k1],q[k1]],[r[k],q[k1],q[k]]);}
  // The end face: the front and back columns are zipped together from the bottom up.
  const last=rings[rings.length-1],fc=last.slice(0,front.length),bc=last.slice(front.length).reverse();
  for(let i=0,j=0;i<fc.length-1||j<bc.length-1;){
    if(i<fc.length-1&&(j===bc.length-1||fc[i+1][2]<=bc[j+1][2])){tris.push([fc[i],fc[i+1],bc[j]]);i++;}
    else{tris.push([fc[i],bc[j+1],bc[j]]);j++;}
  }
  // A wrist point goes back to the very place it was read from, so that the skin shares its edges with the forearm.
  const place=p=>p.stored||world(...p);
  let skin=tris.map(t=>t.map(place));
  // Outward: the skin, with the wrist closed for the sum only, must enclose a positive volume.
  const wc=W.pts.reduce((s,p)=>s.map((v,d)=>v+p[d]/n),[0,0,0]),lid=W.pts.map((p,i)=>[place(W.pts[(i+1)%n]),place(p),world(...wc)]);
  const turned=volume6(skin.concat(lid))<0;if(turned)skin=skin.map(t=>[t[0],t[2],t[1]]);
  const skinCm3=Math.abs(volume6(skin.concat(lid)))/6*1e6;
  // The thumb: a closed four-sided body along its path, from the heel of the palm over the folded index finger.
  const th=f.thumb,sections=th.path.map((c,i)=>{const d=unit(sub(th.path[Math.min(i+1,3)],th.path[Math.max(i-1,0)])),side=unit(cross(d,[0,0,1])),up=unit(cross(side,d));
    // side lies in the (s,t) plane across the path; up is mostly height. In this frame's order (s,t,y).
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>c.map((v,k)=>v+a*side[k]*th.halfWide[i]+b*up[k]*th.halfHigh[i]));});
  let thumb=[];
  for(let i=0;i<3;i++)for(let k=0;k<4;k++){const r=sections[i],q=sections[i+1],k1=(k+1)%4;thumb.push([r[k],r[k1],q[k1]],[r[k],q[k1],q[k]]);}
  thumb.push([sections[0][0],sections[0][2],sections[0][1]],[sections[0][0],sections[0][3],sections[0][2]],[sections[3][0],sections[3][1],sections[3][2]],[sections[3][0],sections[3][2],sections[3][3]]);
  thumb=thumb.map(t=>t.map(p=>world(...p)));if(volume6(thumb)<0)thumb=thumb.map(t=>[t[0],t[2],t[1]]);
  const faces=skin.map(v=>({v,part:'skin'})).concat(thumb.map(v=>({v,part:'thumb'})));
  for(const fc of faces){const n=cross(sub(fc.v[1],fc.v[0]),sub(fc.v[2],fc.v[0]));fc.area=Math.hypot(...n)/2;fc.n=unit(n);assert(fc.area>1e-7,'a face without area');}
  // Corner normals: faces that meet at a place are averaged when they lie within the crease angle. The crests of the
  // fingers are always rounded; the grooves between them stay sharp because their two sides lie further apart.
  const at=new Map();faces.forEach((fc,i)=>fc.v.forEach(p=>{const k=fc.part+key(p);at.set(k,(at.get(k)||[]).concat(i));}));
  const cosCrease=Math.cos(f.creaseDeg*Math.PI/180),cosSoft=Math.cos(115*Math.PI/180);
  for(const fc of faces)fc.normals=fc.v.map(p=>unit(at.get(fc.part+key(p)).map(i=>faces[i]).filter(o=>dot(o.n,fc.n)>=(fc.part==='skin'&&soft.has(key(p))?cosSoft:cosCrease)).reduce((s,o)=>s.map((v,k)=>v+o.n[k]*o.area),[0,0,0])));
  const mid=rings[2].reduce((s,p)=>s.map((v,d)=>v+p[d]/K),[0,0,0]);
  return {faces,sectionPoints:K,top,park:world(...mid),counts:{wristToPalm:stitched,rings:(rings.length-1)*K*2,endFace:K-2,thumb:thumb.length},skinTurnedAsAWhole:turned,skinCm3,thumbCm3:volume6(thumb)/6*1e6};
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
  // The wrist and hand are the corners that lay at z < 0.14 in the Status 239 model, as in Status 240 and 241.
  const inHand=i=>old.readFloatLE(base(0)+12*i+8)<.14,handTris=[],bridge=[];let upperTris=0;
  for(let i=LO;i<HI;i+=3){const n=[0,1,2].filter(k=>inHand(i+k)).length;if(n===3)handTris.push(i);else if(n)bridge.push(i);else upperTris++;}
  // The forearm's wrist points, read as stored (single precision), so that the new skin meets them exactly.
  const wristPts=new Map();for(const i of bridge)for(let k=0;k<3;k++)if(inHand(i+k)){const q=read(src,0,i+k);wristPts.set(key(q),q);}
  assert.equal(wristPts.size,8,'the forearm does not end in eight wrist points');
  const wrist=[...wristPts.values()].map(q=>Object.assign(local(q),{stored:q}));
  const {faces,sectionPoints,top,park,counts,skinTurnedAsAWhole,skinCm3,thumbCm3}=hand(wrist);assert(faces.length<=handTris.length,'not enough triangles: '+faces.length+' > '+handTris.length);
  // Colours stay with their corners. The darker old triangles go to the faces that look down, as in Status 241.
  const light=i=>[0,1,2].reduce((s,k)=>s+bin[base(2)+4*(i+k)]+bin[base(2)+4*(i+k)+1]+bin[base(2)+4*(i+k)+2],0);
  const byLight=handTris.slice().sort((a,b)=>light(a)-light(b)||a-b),byUp=faces.map((f,i)=>i).sort((a,b)=>faces[a].n[1]-faces[b].n[1]||a-b);
  const used=new Set();
  byUp.forEach((fi,r)=>{const i=byLight[Math.round(r*(byLight.length-1)/(byUp.length-1))];assert(!used.has(i));used.add(i);
    faces[fi].v.forEach((v,k)=>{put(0,i+k,v);put(1,i+k,faces[fi].normals[k]);});});
  const parked=handTris.filter(i=>!used.has(i));
  for(const i of parked)for(let k=0;k<3;k++){put(0,i+k,park);put(1,i+k,[0,1,0]);}   // spare triangles, closed to a point inside the fist
  let changedBytes=0,first=Infinity,last=-1,upperArmCorners=0,upperArmFixed=0,movedCorners=0,forearmCorners=0,forearmFixed=0;
  for(let i=0;i<bin.length;i++)if(bin[i]!==src[i]){assert(allowed[i],'byte outside the allowed corners changed');changedBytes++;}
  const same=(k,i)=>read(bin,k,i).every((v,d)=>v===read(src,k,i)[d]);
  for(let i=0;i<count;i++){
    if(i>=LO&&i<HI&&old.readFloatLE(base(0)+12*i+8)>=.26){upperArmCorners++;if(same(0,i)&&same(1,i))upperArmFixed++;}
    if(!same(0,i))movedCorners++;if(!same(0,i)||!same(1,i)){first=Math.min(first,i);last=Math.max(last,i);}}
  for(const i of bridge)for(let k=0;k<3;k++){forearmCorners++;if(same(0,i+k)&&same(1,i+k))forearmFixed++;}
  assert(first>=LO&&last<HI);assert.equal(upperArmFixed,upperArmCorners,'upper arm moved');assert.equal(forearmFixed,forearmCorners,'the forearm or its wrist points moved');
  const extent=(buf,lo,hi,pick=()=>true)=>{const mn=[Infinity,Infinity,Infinity],mx=mn.map(x=>-x);
    for(let i=lo;i<hi;i++)if(pick(i))read(buf,0,i).forEach((v,k)=>{mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v);});return {min:mn,max:mx};};
  const over=e=>({pastMin:e.min.map((v,k)=>Math.max(0,-SOLID_HALF[k]-v)),pastMax:e.max.map((v,k)=>Math.max(0,v-SOLID_HALF[k]))});
  const all=extent(bin,0,count),armBefore=extent(src,LO,HI),armAfter=extent(bin,LO,HI);
  assert(all.max[1]<.35&&Math.abs(all.min[1]+.35)<1e-6,'Outside obstacle height');
  // Outer clearance: the under arm may not reach outside the box it filled in Status 241, on any side.
  armAfter.min.forEach((v,k)=>assert(v>=armBefore.min[k]-1e-7,'under arm reaches further out, low side of axis '+k));
  armAfter.max.forEach((v,k)=>assert(v<=armBefore.max[k]+1e-7,'under arm reaches further out, high side of axis '+k));
  const live=i=>inHand(i)&&used.has(i-(i-LO)%3),handSpan=(buf,pick)=>{const q=[];for(let i=LO;i<HI;i++)if(pick(i))q.push(local(read(buf,0,i)));
    return Object.fromEntries(['along','across','height'].map((n,d)=>[n,[Math.min(...q.map(v=>v[d])),Math.max(...q.map(v=>v[d]))]]));};
  // In the Status 241 model the 21 spare triangles sat at one point; leave them out of its span.
  const liveBefore=i=>{if(!inHand(i)||bridge.includes(i-(i-LO)%3))return false;const t=i-(i-LO)%3,[a,b,c]=[0,1,2].map(k=>read(src,0,t+k));return Math.hypot(...cross(sub(b,a),sub(c,a)))>1e-12;};
  const boundsUnchanged=JSON.stringify(j.accessors[0].min)===JSON.stringify(all.min)&&JSON.stringify(j.accessors[0].max)===JSON.stringify(all.max);
  j.accessors[0].min=all.min;j.accessors[0].max=all.max;
  let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const header=Buffer.from(source.subarray(0,20));header.writeUInt32LE(json.length,12);header.writeUInt32LE(28+json.length+bin.length,8);
  const bytes=Buffer.concat([header,json,source.subarray(at,at+8),bin]);
  return {bytes,proof:{start:sha(source),startBytes:source.length,candidate:sha(bytes),candidateBytes:bytes.length,triangles:count/3,primitives:j.meshes[0].primitives.length,
    cornersAllowed:[LO,HI-1],firstChangedCorner:first,lastChangedCorner:last,movedCorners,changedBytes,
    underArmTriangles:{oldWristAndHand:handTris.length,usedForTheNewHand:faces.length,...counts,spareClosedToAPointInsideTheFist:parked.length,forearm:bridge.length,upperArmAndElbowUntouched:upperTris},
    upperArmCorners,upperArmCornersFixed:upperArmFixed,forearmCorners,forearmCornersFixed:forearmFixed,wristPoints:wrist.length,skinTurnedAsAWhole,volumeCm3:{handSkinWithTheWristClosedForTheSum:skinCm3,thumb:thumbCm3},sectionPoints,plan,fistTopM:top,frame,
    handM:{before:handSpan(src,liveBefore),after:handSpan(bin,live)},
    onlyPositionsAndNormalsOfTheOldHandTrianglesChanged:true,coloursUVsAndTexturesUnchanged:true,everyOtherByteOfTheBufferUnchanged:true,jsonBoundsUnchanged:boundsUnchanged,
    layoutSolidHalfSizeM:SOLID_HALF,extentM:{wholeModelAfter:all,underArmBefore:armBefore,underArmAfter:armAfter},
    reachPastTheLayoutSolidM:{wholeModelAfter:over(all),underArmBefore:over(armBefore),underArmAfter:over(armAfter)},
    method:'The wrist and hand triangles of the Status 241 trial are laid out again as one closed skin, wound outward by construction and joined edge to edge to the eight wrist points of the forearm, with a thumb that is a closed body of its own set into the top of the fist. Each triangle keeps its colours and UVs; the darker ones go to the faces that look down. The forearm, its wrist points, the pose and every other part are untouched. No picture was made. The game collider is not edited and nothing is installed.'}};
}
if(require.main===module){
  const dest=path.resolve(process.argv[2]||__dirname);
  const {bytes,proof}=make(fs.readFileSync(path.join(__dirname,'../gallery-fist-status241/fist-trial.glb')),fs.readFileSync(path.join(__dirname,'../gallery-wrist-status239/wrist-trial.glb')));
  fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'fist-repair.glb'),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(dest,'shape-check.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(proof));
}module.exports={make,plan,START};

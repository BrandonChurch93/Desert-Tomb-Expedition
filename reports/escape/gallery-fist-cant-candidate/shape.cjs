'use strict';
// A silhouette candidate for the under hand, made from the repaired mesh (gallery-fist-mesh-repair). Geometry only:
// no picture is made here.
// Two changes of the big shape, and no finer grooves:
//  1. The palm is canted inward: the whole fist is rolled about the forearm's line so that its palm side turns down
//     toward the chest and its top leans toward the head. From the aisle the hand then leans instead of standing as a peg.
//  2. The thumb is part of the one skin: a lobe along the top on the palm side, parted from the knuckle mass by a
//     valley that runs the whole length of the fist, so that it shows when the hand is seen along the forearm.
//     The separate thumb body of the repair, which crossed the skin, is gone.
// The skin is still one closed, outward-wound skin joined edge to edge to the eight wrist points of the forearm.
// Only positions and normals of the old wrist and hand triangles may change. Colours, UVs, textures and every other
// corner stay. The hand must stay inside the layout solid and inside the box of the whole model.
// Run: node shape.cjs [destination folder]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const START='2f7363bae650b2c2f35eac4a84da6ca3002068e6815a64b3e774672634a009f4',EARLIER='a46f0ed4f4cfe381239d8270447bad1c2003ddef9e4b3ffd1060497d15822c2a';
const LO=10410,HI=11280,SOLID_HALF=[1.75,.35,.5];
// The hand's own frame: s runs from the elbow along the forearm, t across it toward the head, y is up.
const frame={elbow:[.22,.33],along:[.423,-.906],across:[.906,.423]};
// The fist's section is laid out upright in (u, v): u toward the palm side, v up the stack of fingers from the
// little finger. It is then scaled, canted and set down.
const plan={cantDeg:20,size:1.08,pivotT:.012,bottom:.105,
  fingers:[{name:'little',high:.038,crest:.054},{name:'ring',high:.043,crest:.060},{name:'middle',high:.046,crest:.062},{name:'index',high:.045,crest:.058}],
  grooveDeep:.014,corner:.038,
  thumb:{frontShoulder:[.068,.180],top:[.050,.210],backShoulder:[.030,.200],valley:[.006,.138]},
  noThumb:{frontShoulder:[.040,.158],top:[.028,.160],backShoulder:[.016,.152],valley:[.006,.138]},
  knuckleCorner:{inFromBack:.008,v:.176,rise:.010},
  rings:[
    {name:'heel of the palm',s:.605,front:'palm',back:.056,knuckle:0,valley:0,thumb:.55,corner:0,slant:false},
    {name:'fingertips',s:.622,front:.92,back:.060,knuckle:0,valley:0,thumb:.9,corner:.3,slant:false},
    {name:'fold of the fingers',s:.728,front:1,back:.060,knuckle:.003,valley:0,thumb:1,corner:.7,slant:true},
    {name:'rounding the end',s:.762,front:.78,back:.057,knuckle:.009,valley:0,thumb:.35,corner:1,slant:true},
    {name:'end face',s:.776,front:.45,back:.039,knuckle:.006,valley:0,thumb:0,corner:.6,slant:true}],
  palm:{front:.034,frontCorner:.028},slantBack:.028,creaseDeg:50};
const world=(s,t,y)=>[frame.elbow[0]+s*frame.along[0]+t*frame.across[0],y,frame.elbow[1]+s*frame.along[1]+t*frame.across[1]];
const local=p=>{const dx=p[0]-frame.elbow[0],dz=p[2]-frame.elbow[1];return [dx*frame.along[0]+dz*frame.along[1],dx*frame.across[0]+dz*frame.across[1],p[1]];};
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
const key=p=>p.map(v=>Math.fround(v).toFixed(6)).join();
// Six times the volume a set of faces encloses; positive when they face outward.
const volume6=faces=>faces.reduce((s,f)=>s+dot(f[0],cross(f[1],f[2])),0);
function hand(wrist){
  const f=plan,high=f.fingers.reduce((s,g)=>s+g.high,0),mix=(a,b,q)=>a.map((v,k)=>v+(b[k]-v)*q);
  // The section, counter-clockwise in (u, v): up the palm side over the four fingers, over the thumb, down the back.
  const section=r=>{const pts=[];let v=0;
    const fu=(kind,crest)=>r.front==='palm'?(kind==='corner'?f.palm.frontCorner:f.palm.front):(kind==='corner'?f.corner:kind==='crest'?crest:crest-f.grooveDeep)*r.front;
    pts.push({u:fu('corner'),v:0,kind:'corner'});
    f.fingers.forEach((g,i)=>{pts.push({u:fu('crest',g.crest),v:v+g.high/2,kind:'crest'});v+=g.high;if(i<3)pts.push({u:fu('groove',Math.min(g.crest,f.fingers[i+1].crest)),v,kind:'groove'});});
    for(const name of ['frontShoulder','top','backShoulder','valley']){const [u,w]=mix(f.noThumb[name],f.thumb[name],r.thumb);pts.push({u:r.front==='palm'?Math.min(u,f.palm.front+.006):u>0?u*Math.min(1,r.front+.25):u,v:w,kind:name==='valley'?'valley':'thumb'});}
    pts.push({u:-r.back+f.knuckleCorner.inFromBack,v:f.knuckleCorner.v+f.knuckleCorner.rise*r.corner,kind:'corner'});
    const back=[];v=0;f.fingers.forEach((g,i)=>{if(i<3){back.push({u:-r.back-r.knuckle,v:v+g.high/2,kind:'knuckle'});v+=g.high;back.push({u:-r.back-r.valley,v,kind:'backValley'});}});
    return pts.concat(back.reverse());};
  const sections=f.rings.map(section),K=sections[0].length;
  // Scale, cant about the bottom middle, then set the lowest point of the whole fist on the given height.
  const c=Math.cos(f.cantDeg*Math.PI/180),sn=Math.sin(f.cantDeg*Math.PI/180);
  const turned=sections.map(sec=>sec.map(p=>({...p,t:f.pivotT+f.size*(p.u*c+p.v*sn),y:f.size*(-p.u*sn+p.v*c)})));
  const lowest=Math.min(...turned.flat().map(p=>p.y)),lift=f.bottom-lowest;
  const rings=turned.map((sec,j)=>sec.map(p=>[f.rings[j].s+(f.rings[j].slant?-f.slantBack*(1-p.v/high):0),p.t,p.y+lift]));
  const soft=new Set();rings.slice(1).forEach((r,j)=>sections[j+1].forEach((p,k)=>{if(p.kind==='crest'||p.kind==='thumb')soft.add(key(world(...r[k])));}));
  sections[0].forEach((p,k)=>{if(p.kind==='thumb')soft.add(key(world(...rings[0][k])));});
  const tris=[];
  // Wrist to palm: both loops are walked by angle round their own middles and zipped together.
  const angles=loop=>{const m=[1,2].map(d=>loop.reduce((s,p)=>s+p[d],0)/loop.length);return loop.map(p=>Math.atan2(p[2]-m[1],p[1]-m[0]));};
  const sortLoop=loop=>{const a=angles(loop),o=loop.map((p,i)=>i).sort((i,j)=>a[i]-a[j]);return {pts:o.map(i=>loop[i]),a:o.map(i=>a[i])};};
  const W=sortLoop(wrist),a0=angles(rings[0]);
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
  // The end face: the last section is cut into triangles by taking off one corner at a time, each time the corner
  // whose triangle is the least thin.
  const last=rings[rings.length-1],flat=turned[turned.length-1].map(p=>[p.t,p.y]),left=last.map((_,i)=>i);
  const area2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
  const thin=(a,b,d)=>area2(a,b,d)/Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(d[0]-b[0],d[1]-b[1]),Math.hypot(a[0]-d[0],a[1]-d[1]));
  while(left.length>3){let cut=-1,bestThin=0;
    for(let i=0;i<left.length;i++){const a=left[(i+left.length-1)%left.length],b=left[i],d=left[(i+1)%left.length];if(area2(flat[a],flat[b],flat[d])<=1e-12)continue;
      if(left.every(o=>o===a||o===b||o===d||!(area2(flat[a],flat[b],flat[o])>=0&&area2(flat[b],flat[d],flat[o])>=0&&area2(flat[d],flat[a],flat[o])>=0))&&thin(flat[a],flat[b],flat[d])>bestThin){cut=i;bestThin=thin(flat[a],flat[b],flat[d]);}}
    assert(cut>=0,'the end face cannot be cut into triangles');const m=left.length;
    tris.push([last[left[(cut+m-1)%m]],last[left[cut]],last[left[(cut+1)%m]]]);left.splice(cut,1);}
  tris.push(left.map(i=>last[i]));
  // A wrist point goes back to the very place it was read from, so that the skin shares its edges with the forearm.
  const place=p=>p.stored||world(...p);
  let skin=tris.map(t=>t.map(place));
  // Outward: the skin, with the wrist closed for the sum only, must enclose a positive volume.
  const wc=W.pts.reduce((s,p)=>s.map((v,d)=>v+p[d]/n),[0,0,0]),lid=W.pts.map((p,i)=>[place(W.pts[(i+1)%n]),place(p),world(...wc)]);
  const turnedOver=volume6(skin.concat(lid))<0;if(turnedOver)skin=skin.map(t=>[t[0],t[2],t[1]]);
  const skinCm3=Math.abs(volume6(skin.concat(lid)))/6*1e6;
  const faces=skin.map(v=>({v,part:'skin'}));
  for(const fc of faces){const nn=cross(sub(fc.v[1],fc.v[0]),sub(fc.v[2],fc.v[0]));fc.area=Math.hypot(...nn)/2;fc.n=unit(nn);assert(fc.area>1e-7,'a face without area');}
  // Corner normals: faces that meet at a place are averaged when they lie within the crease angle. The crests of the
  // fingers and the thumb are always rounded; grooves and the valley stay sharp where their sides lie far apart.
  const at=new Map();faces.forEach((fc,i)=>fc.v.forEach(p=>{const k=key(p);at.set(k,(at.get(k)||[]).concat(i));}));
  const cosCrease=Math.cos(f.creaseDeg*Math.PI/180),cosSoft=Math.cos(115*Math.PI/180);
  for(const fc of faces)fc.normals=fc.v.map(p=>unit(at.get(key(p)).map(i=>faces[i]).filter(o=>dot(o.n,fc.n)>=(soft.has(key(p))?cosSoft:cosCrease)).reduce((s,o)=>s.map((v,k)=>v+o.n[k]*o.area),[0,0,0])));
  const mid=rings[2].reduce((s,p)=>s.map((v,d)=>v+p[d]/K),[0,0,0]);
  return {faces,sectionPoints:K,park:world(...mid),counts:{wristToPalm:stitched,rings:(rings.length-1)*K*2,endFace:K-2},skinTurnedAsAWhole:turnedOver,skinCm3,
    sectionM:turned[2].map(p=>({kind:p.kind,across:+p.t.toFixed(4),height:+(p.y+lift).toFixed(4)}))};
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
  // The wrist and hand are the corners that lay at z < 0.14 in the Status 239 model, as in every pass since.
  const inHand=i=>old.readFloatLE(base(0)+12*i+8)<.14,handTris=[],bridge=[];let upperTris=0;
  for(let i=LO;i<HI;i+=3){const n=[0,1,2].filter(k=>inHand(i+k)).length;if(n===3)handTris.push(i);else if(n)bridge.push(i);else upperTris++;}
  // The forearm's wrist points, read as stored (single precision), so that the new skin meets them exactly.
  const wristPts=new Map();for(const i of bridge)for(let k=0;k<3;k++)if(inHand(i+k)){const q=read(src,0,i+k);wristPts.set(key(q),q);}
  assert.equal(wristPts.size,8,'the forearm does not end in eight wrist points');
  const wrist=[...wristPts.values()].map(q=>Object.assign(local(q),{stored:q}));
  const {faces,sectionPoints,park,counts,skinTurnedAsAWhole,skinCm3,sectionM}=hand(wrist);assert(faces.length<=handTris.length,'not enough triangles: '+faces.length+' > '+handTris.length);
  // Colours stay with their corners. The darker old triangles go to the faces that look down, as before.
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
  // Collision envelope: the hand must lie inside the layout solid, the under arm may reach no further past it than
  // before, and the box of the whole model may not grow.
  const oa=over(armAfter),ob=over(armBefore);
  for(const side of ['pastMin','pastMax'])oa[side].forEach((v,k)=>assert(v<=ob[side][k]+1e-9,'under arm reaches further past the layout solid'));
  const handBox=extent(bin,LO,HI,i=>inHand(i)&&used.has(i-(i-LO)%3));
  handBox.min.forEach((v,k)=>assert(v>-SOLID_HALF[k],'hand outside the layout solid'));handBox.max.forEach((v,k)=>assert(v<SOLID_HALF[k],'hand outside the layout solid'));
  const allBefore=extent(src,0,count);all.min.forEach((v,k)=>assert(v===allBefore.min[k]));all.max.forEach((v,k)=>assert(v===allBefore.max[k],'the box of the whole model grew'));
  const live=i=>inHand(i)&&used.has(i-(i-LO)%3),handSpan=(buf,pick)=>{const q=[];for(let i=LO;i<HI;i++)if(pick(i))q.push(local(read(buf,0,i)));
    return Object.fromEntries(['along','across','height'].map((n,d)=>[n,[Math.min(...q.map(v=>v[d])),Math.max(...q.map(v=>v[d]))]]));};
  // Spare triangles of the starting model sat at one point; leave them out of its span.
  const liveBefore=i=>{if(!inHand(i)||bridge.includes(i-(i-LO)%3))return false;const t=i-(i-LO)%3,[a,b,c]=[0,1,2].map(k=>read(src,0,t+k));return Math.hypot(...cross(sub(b,a),sub(c,a)))>1e-12;};
  const boundsUnchanged=JSON.stringify(j.accessors[0].min)===JSON.stringify(all.min)&&JSON.stringify(j.accessors[0].max)===JSON.stringify(all.max);
  j.accessors[0].min=all.min;j.accessors[0].max=all.max;
  let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const header=Buffer.from(source.subarray(0,20));header.writeUInt32LE(json.length,12);header.writeUInt32LE(28+json.length+bin.length,8);
  const bytes=Buffer.concat([header,json,source.subarray(at,at+8),bin]);
  return {bytes,proof:{start:sha(source),startBytes:source.length,candidate:sha(bytes),candidateBytes:bytes.length,triangles:count/3,primitives:j.meshes[0].primitives.length,
    cornersAllowed:[LO,HI-1],firstChangedCorner:first,lastChangedCorner:last,movedCorners,changedBytes,
    underArmTriangles:{oldWristAndHand:handTris.length,usedForTheNewHand:faces.length,...counts,spareClosedToAPointInsideTheFist:parked.length,forearm:bridge.length,upperArmAndElbowUntouched:upperTris},
    upperArmCorners,upperArmCornersFixed:upperArmFixed,forearmCorners,forearmCornersFixed:forearmFixed,wristPoints:wrist.length,skinTurnedAsAWhole,volumeCm3:{handSkinWithTheWristClosedForTheSum:skinCm3},sectionPoints,plan,sectionAtTheFoldOfTheFingersM:sectionM,frame,
    handM:{before:handSpan(src,liveBefore),after:handSpan(bin,live)},
    onlyPositionsAndNormalsOfTheOldHandTrianglesChanged:true,coloursUVsAndTexturesUnchanged:true,everyOtherByteOfTheBufferUnchanged:true,jsonBoundsUnchanged:boundsUnchanged,
    layoutSolidHalfSizeM:SOLID_HALF,extentM:{wholeModelAfter:all,underArmBefore:armBefore,underArmAfter:armAfter},
    reachPastTheLayoutSolidM:{wholeModelAfter:over(all),underArmBefore:ob,underArmAfter:oa},handBoxM:handBox,roomLeftInsideTheLayoutSolidM:{low:handBox.min.map((v,k)=>v+SOLID_HALF[k]),high:handBox.max.map((v,k)=>SOLID_HALF[k]-v)},
    method:'The wrist and hand triangles of the repaired mesh are laid out again as one closed skin, wound outward by construction and joined edge to edge to the eight wrist points of the forearm. The fist is canted about the line of the forearm and the thumb is a lobe of the same skin, parted from the knuckle mass by a valley. Each triangle keeps its colours and UVs; the darker ones go to the faces that look down. The forearm, its wrist points, the pose and every other part are untouched. No picture was made. The game collider is not edited and nothing is installed.'}};
}
if(require.main===module){
  const dest=path.resolve(process.argv[2]||__dirname);
  const {bytes,proof}=make(fs.readFileSync(path.join(__dirname,'../gallery-fist-mesh-repair/fist-repair.glb')),fs.readFileSync(path.join(__dirname,'../gallery-wrist-status239/wrist-trial.glb')));
  fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'fist-cant.glb'),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(dest,'shape-check.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(proof));
}module.exports={make,plan,START};

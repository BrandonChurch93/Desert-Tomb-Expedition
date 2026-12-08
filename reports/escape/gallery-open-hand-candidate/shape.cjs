'use strict';
// A pose candidate for the fallen king's arm on the aisle side (his left; corners 10410 to 11279, the "under arm" of
// the earlier passes). Geometry only: no picture is made here.
// The approved picture S12 shows this arm lying alongside the body near the floor, palm up, fingers gently curled.
// The raised fist is given up. The arm's 290 triangles are laid out again as one closed skin:
//   a shoulder end seated in the flank where the old shell sat, the upper arm coming down along the flank, the elbow,
//   the forearm running toward the feet, the wrist, and an open hand resting on its back with four curled fingers
//   and a thumb.
// Only positions and normals of those 290 triangles change. Their colours and UVs stay with them (all 870 corners
// share one UV; the darker triangles go to the faces that look down), so the surface keeps its appearance. Every other
// corner, both textures and the material are the same bytes. To go back, use the start file.
// The arm must stay inside the layout solid and above the floor, and the box of the whole model may not change.
// Run: node shape.cjs [destination folder]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const START='2f7363bae650b2c2f35eac4a84da6ca3002068e6815a64b3e774672634a009f4';
const LO=10410,HI=11280,SOLID_HALF=[1.75,.35,.5],FLOOR=-.35;
// Model axes: x toward the head, y up, z toward the aisle. Lengths in metres.
const plan={
  // Rings of the arm: middle, half width (across, level) and half height.
  arm:[
    {name:'shoulder end, seated in the flank',c:[.60,-.135,.385],a:.060,b:.060},
    {name:'upper arm',c:[.46,-.165,.410],a:.056,b:.056},
    {name:'above the elbow',c:[.31,-.200,.430],a:.052,b:.052},
    {name:'elbow',c:[.17,-.222,.437],a:.050,b:.048},
    {name:'forearm',c:[-.03,-.246,.435],a:.046,b:.040},
    {name:'lower forearm',c:[-.20,-.262,.427],a:.040,b:.032},
    {name:'wrist',c:[-.30,-.286,.420],a:.036,b:.025}],
  sides:8,
  // The palm: three sections of ten points, five along the palm side (up) and five along the back (down).
  palm:{middleZ:.410,cup:[0,.004,.006,.004,0],
    sections:[{name:'heel',x:-.335,y:-.303,wide:.088,thick:.032,cup:1},{name:'middle',x:-.385,y:-.318,wide:.098,thick:.032,cup:1},
      {name:'knuckles',x:-.435,thick:.024,wide:.100,cup:0,restOnFloor:.002,back:[.012,.005,0,0,.004]}]},
  // Fingers from the little finger (toward the body) to the index (toward the aisle). Each rises from the floor in
  // three joints: the angles are above level.
  fingers:{scale:[.78,.95,1,.93],lengths:[.046,.034,.028],riseDeg:[8,30,56],halfWide:[.0095,.0092,.0080],thick:[.022,.020,.016]},
  // The thumb grows from the aisle side of the palm, turns toward the fingers and lifts.
  thumb:[{c:[-.372,-.297,.472],dir:[-.45,.25,.85],a:.017,b:.013},{c:[-.398,-.283,.480],dir:[-.8,.4,.35],a:.012,b:.011},{c:[-.424,-.268,.478],dir:[-.85,.5,.1],a:.009,b:.009}],
  creaseDeg:50};
const sub=(a,b)=>a.map((v,k)=>v-b[k]),add=(a,b)=>a.map((v,k)=>v+b[k]),mul=(a,s)=>a.map(v=>v*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
const key=p=>p.map(v=>Math.fround(v).toFixed(6)).join();
function skin(){
  const tris=[],part=[],quad=(a,b,c,d,name)=>{tris.push([a,b,c],[a,c,d]);part.push(name,name);},tri=(a,b,c,name)=>{tris.push([a,b,c]);part.push(name);};
  // The arm: rings set square to the run of the arm at each place.
  const A=plan.arm,n=plan.sides,rings=A.map((r,i)=>{const dir=unit(sub(A[Math.min(i+1,A.length-1)].c,A[Math.max(i-1,0)].c)),U=unit(cross([0,1,0],dir)),V=cross(dir,U);
    return Array.from({length:n},(_,j)=>{const t=(j+.5)*2*Math.PI/n;return add(r.c,add(mul(U,r.a*Math.cos(t)),mul(V,r.b*Math.sin(t))));});});
  const cap=add(A[0].c,mul(unit(sub(A[0].c,A[1].c)),.02));
  for(let j=0;j<n;j++)tri(cap,rings[0][j],rings[0][(j+1)%n],'shoulder end');
  const armPart=i=>i<3?'upper arm':'forearm';
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++)quad(rings[i][j],rings[i][(j+1)%n],rings[i+1][(j+1)%n],rings[i+1][j],armPart(i));
  // The palm sections. Index 0..4 run along the palm side from the body side to the aisle side; 5..9 run back underneath.
  const P=plan.palm,sections=P.sections.map(s=>{const y=s.restOnFloor!==undefined?FLOOR+s.restOnFloor+s.thick/2:s.y,top=[],under=[];
    for(let i=0;i<5;i++){const z=P.middleZ-s.wide/2+i*s.wide/4,x=s.x+(s.back?s.back[i]:0);top.push([x,y+s.thick/2-P.cup[i]*s.cup,z]);under.push([x,y-s.thick/2,z]);}
    return top.concat(under.reverse());});
  // Wrist to heel: both loops are walked by angle round their own middles and zipped together.
  const angles=loop=>{const m=[1,2].map(d=>loop.reduce((s,p)=>s+p[d],0)/loop.length);return loop.map(p=>Math.atan2(p[1]-m[0],p[2]-m[1]));};
  const sortLoop=loop=>{const a=angles(loop),o=loop.map((p,i)=>i).sort((i,j)=>a[i]-a[j]);return {pts:o.map(i=>loop[i]),a:o.map(i=>a[i])};};
  const W=sortLoop(rings[rings.length-1]),R=sortLoop(sections[0]),nw=W.pts.length,K=R.pts.length;
  const wa=i=>i<nw?W.a[i]:W.a[i-nw]+2*Math.PI,ra=j=>j<K?R.a[j]:R.a[j-K]+2*Math.PI;
  for(let i=0,j=0;i<nw||j<K;){
    if(i<nw&&(j===K||wa(i+1)<=ra(j+1))){tri(W.pts[i],W.pts[(i+1)%nw],R.pts[j%K],'wrist to palm');i++;}
    else{tri(W.pts[i%nw],R.pts[(j+1)%K],R.pts[j],'wrist to palm');j++;}}
  for(let s=0;s<2;s++)for(let k=0;k<10;k++){if(s===0&&k===4)continue;   // the place of the thumb is left open
    quad(sections[s][k],sections[s][(k+1)%10],sections[s+1][(k+1)%10],sections[s+1][k],'palm');}
  // A digit: four-sided, from a base of four points through further sections to a closed tip.
  const digit=(base,further,name)=>{const all=[base].concat(further);
    for(let s=0;s<all.length-1;s++)for(let k=0;k<4;k++)quad(all[s][k],all[s][(k+1)%4],all[s+1][(k+1)%4],all[s+1][k],name);
    const e=all[all.length-1];quad(e[0],e[1],e[2],e[3],name);};
  const F=plan.fingers,C=sections[2],tips=[];
  for(let i=0;i<4;i++){const base=[C[i],C[i+1],C[8-i],C[9-i]];let c=base.reduce((s,p)=>add(s,mul(p,.25)),[0,0,0]);const further=[];
    for(let k=0;k<3;k++){const rise=F.riseDeg[k]*Math.PI/180,next=F.riseDeg[Math.min(k+1,2)]*Math.PI/180,m=(rise+next)/2;
      c=add(c,mul([-Math.cos(rise),Math.sin(rise),0],F.lengths[k]*F.scale[i]));const up=[Math.sin(m),Math.cos(m),0],h=F.thick[k]/2,w=F.halfWide[k];
      further.push([add(c,add(mul(up,h),[0,0,-w])),add(c,add(mul(up,h),[0,0,w])),add(c,add(mul(up,-h),[0,0,w])),add(c,add(mul(up,-h),[0,0,-w]))]);}
    digit(base,further,'finger');tips.push(c);}
  const tb=[sections[0][4],sections[1][4],sections[1][5],sections[0][5]];
  digit(tb,plan.thumb.map(t=>{const dir=unit(t.dir),v=unit(sub([0,1,0],mul(dir,dir[1]))),u=cross(dir,v);
    return [add(t.c,add(mul(u,-t.a),mul(v,t.b))),add(t.c,add(mul(u,t.a),mul(v,t.b))),add(t.c,add(mul(u,t.a),mul(v,-t.b))),add(t.c,add(mul(u,-t.a),mul(v,-t.b)))];}),'thumb');
  // Winding: neighbours across every shared edge are made to run opposite ways, then the whole skin is turned outward.
  const faces=tris.map((v,i)=>({v:v.map(p=>p.map(Math.fround)),part:part[i]})),E=new Map();
  faces.forEach((f,i)=>{f.k=f.v.map(key);assert(new Set(f.k).size===3,'a face with two corners at one place');
    for(let e=0;e<3;e++){const a=f.k[e],b=f.k[(e+1)%3],id=a<b?a+'|'+b:b+'|'+a;E.set(id,(E.get(id)||[]).concat({i,forward:a<b}));}});
  for(const [id,u] of E)assert.equal(u.length,2,'an edge not shared by exactly two faces: '+id+' '+u.map(x=>faces[x.i].part));
  const at=faces.map(()=>[]);for(const u of E.values()){at[u[0].i].push({o:u[1].i,same:u[0].forward===u[1].forward});at[u[1].i].push({o:u[0].i,same:u[0].forward===u[1].forward});}
  const flip=new Int8Array(faces.length).fill(-1);flip[0]=0;const stack=[0];let seen=1;
  while(stack.length){const i=stack.pop();for(const {o,same} of at[i]){const want=same?1-flip[i]:flip[i];if(flip[o]<0){flip[o]=want;seen++;stack.push(o);}else assert.equal(flip[o],want,'the skin cannot be wound one way');}}
  assert.equal(seen,faces.length,'the skin is in more than one piece');
  let turnedByNeighbours=0;faces.forEach((f,i)=>{if(flip[i]){f.v=[f.v[0],f.v[2],f.v[1]];turnedByNeighbours++;}});
  const vol6=()=>faces.reduce((s,f)=>s+dot(f.v[0],cross(f.v[1],f.v[2])),0);
  const turnedAsAWhole=vol6()<0;if(turnedAsAWhole)for(const f of faces)f.v=[f.v[0],f.v[2],f.v[1]];
  for(const f of faces){const nn=cross(sub(f.v[1],f.v[0]),sub(f.v[2],f.v[0]));f.area=Math.hypot(...nn)/2;f.n=unit(nn);f.k=f.v.map(key);assert(f.area>1e-7,'a face without area');}
  // Corner normals: faces that meet at a place are averaged when they lie within the crease angle.
  const where=new Map();faces.forEach((f,i)=>f.k.forEach(k=>where.set(k,(where.get(k)||[]).concat(i))));
  const cosCrease=Math.cos(plan.creaseDeg*Math.PI/180);
  for(const f of faces)f.normals=f.k.map(k=>unit(where.get(k).map(i=>faces[i]).filter(o=>dot(o.n,f.n)>=cosCrease).reduce((s,o)=>s.map((v,d)=>v+o.n[d]*o.area),[0,0,0])));
  const count={};for(const f of faces)count[f.part]=(count[f.part]||0)+1;
  return {faces,count,edges:E.size,places:where.size,turnedByNeighbours,turnedAsAWhole,volumeCm3:vol6()/6*1e6,fingerTips:tips};
}
function make(source){
  assert.equal(sha(source),START,'wrong starting model');
  const at=20+source.readUInt32LE(12),j=JSON.parse(source.toString('utf8',20,at));
  assert.equal(source.toString('ascii',at+4,at+8),'BIN\0');assert.equal(source.readUInt32LE(8),source.length);
  const src=source.subarray(at+8),bin=Buffer.from(src),p=j.meshes[0].primitives[0];
  assert.deepEqual(p,{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3,TEXCOORD_1:4},material:0});
  const count=j.accessors[0].count,base=i=>j.bufferViews[j.accessors[i].bufferView].byteOffset||0;assert.equal(count,17406);
  const read=(buf,k,i)=>[0,1,2].map(d=>buf.readFloatLE(base(k)+12*i+4*d));
  const allowed=new Uint8Array(bin.length);
  const put=(k,i,vs)=>{vs.forEach((v,d)=>bin.writeFloatLE(v,base(k)+12*i+4*d));allowed.fill(1,base(k)+12*i,base(k)+12*i+12);};
  const made=skin(),{faces}=made;assert.equal(faces.length,(HI-LO)/3,'the skin must use every triangle of the arm, no more and no fewer');
  // One UV for all corners of the arm, so a triangle looks the same wherever it goes.
  for(const a of [3,4])for(let i=LO+1;i<HI;i++)assert(src.subarray(base(a)+8*i,base(a)+8*i+8).equals(src.subarray(base(a)+8*LO,base(a)+8*LO+8)),'the arm has more than one UV');
  // Colours stay with their corners. The darker old triangles go to the faces that look down.
  const light=i=>[0,1,2].reduce((s,k)=>s+bin[base(2)+4*(i+k)]+bin[base(2)+4*(i+k)+1]+bin[base(2)+4*(i+k)+2],0);
  const old=[];for(let i=LO;i<HI;i+=3)old.push(i);
  const byLight=old.slice().sort((a,b)=>light(a)-light(b)||a-b),byUp=faces.map((f,i)=>i).sort((a,b)=>faces[a].n[1]-faces[b].n[1]||a-b);
  const partOf={};byUp.forEach((fi,r)=>{const i=byLight[r];partOf[i]=faces[fi].part;faces[fi].v.forEach((v,k)=>{put(0,i+k,v);put(1,i+k,faces[fi].normals[k]);});});
  let changedBytes=0,first=Infinity,last=-1,movedCorners=0;
  for(let i=0;i<bin.length;i++)if(bin[i]!==src[i]){assert(allowed[i],'byte outside the arm changed');changedBytes++;}
  const same=(k,i)=>read(bin,k,i).every((v,d)=>v===read(src,k,i)[d]);
  for(let i=0;i<count;i++){if(!same(0,i))movedCorners++;if(!same(0,i)||!same(1,i)){first=Math.min(first,i);last=Math.max(last,i);}}
  assert(first>=LO&&last<HI);
  const extent=(buf,lo,hi,pick=()=>true)=>{const mn=[Infinity,Infinity,Infinity],mx=mn.map(x=>-x);
    for(let i=lo;i<hi;i++)if(pick(i))read(buf,0,i).forEach((v,k)=>{mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v);});return {min:mn,max:mx};};
  const over=e=>({pastMin:e.min.map((v,k)=>Math.max(0,-SOLID_HALF[k]-v)),pastMax:e.max.map((v,k)=>Math.max(0,v-SOLID_HALF[k]))});
  const all=extent(bin,0,count),allBefore=extent(src,0,count),armBefore=extent(src,LO,HI),armAfter=extent(bin,LO,HI);
  // Envelope: the arm wholly inside the layout solid and not under the floor; the box of the whole model the same.
  armAfter.min.forEach((v,k)=>assert(v>=-SOLID_HALF[k],'arm outside the layout solid'));armAfter.max.forEach((v,k)=>assert(v<=SOLID_HALF[k],'arm outside the layout solid'));
  assert(armAfter.min[1]>=FLOOR,'arm under the floor');
  all.min.forEach((v,k)=>assert.equal(v,allBefore.min[k],'the box of the whole model changed'));all.max.forEach((v,k)=>assert.equal(v,allBefore.max[k],'the box of the whole model changed'));
  const boundsUnchanged=JSON.stringify(j.accessors[0].min)===JSON.stringify(all.min)&&JSON.stringify(j.accessors[0].max)===JSON.stringify(all.max);assert(boundsUnchanged);
  const bytes=Buffer.concat([source.subarray(0,at+8),bin]);assert.equal(bytes.length,source.length);
  const partBox=name=>extent(bin,LO,HI,i=>partOf[i-(i-LO)%3]===name);
  return {bytes,proof:{start:sha(source),startBytes:source.length,candidate:sha(bytes),candidateBytes:bytes.length,triangles:count/3,primitives:j.meshes[0].primitives.length,
    cornersAllowed:[LO,HI-1],firstChangedCorner:first,lastChangedCorner:last,movedCorners,changedBytes,
    armTriangles:{old:old.length,usedForTheNewArm:faces.length,spare:old.length-faces.length,byPart:made.count},
    skin:{edges:made.edges,places:made.places,everyEdgeSharedByExactlyTwoFaces:true,onePiece:true,facesTurnedToAgreeWithTheirNeighbours:made.turnedByNeighbours,turnedAsAWhole:made.turnedAsAWhole,volumeCm3:made.volumeCm3},
    plan,floorM:FLOOR,lowestPointOfTheArmAboveTheFloorM:armAfter.min[1]-FLOOR,
    onlyPositionsAndNormalsOfTheArmChanged:true,coloursUVsTexturesAndMaterialUnchanged:true,jsonUnchanged:true,jsonBoundsUnchanged:boundsUnchanged,
    layoutSolidHalfSizeM:SOLID_HALF,extentM:{wholeModelBefore:allBefore,wholeModelAfter:all,armBefore,armAfter,
      byPart:Object.fromEntries(Object.keys(made.count).map(n=>[n,partBox(n)]))},
    reachPastTheLayoutSolidM:{wholeModelAfter:over(all),armBefore:over(armBefore),armAfter:over(armAfter)},
    roomLeftInsideTheLayoutSolidM:{low:armAfter.min.map((v,k)=>v+SOLID_HALF[k]),high:armAfter.max.map((v,k)=>SOLID_HALF[k]-v)},
    partOfEachOldTriangle:partOf,
    method:'The 290 triangles of the arm on the aisle side are laid out again as one closed skin: a shoulder end seated in the flank, upper arm, elbow, forearm, wrist and an open hand on its back with four curled fingers and a thumb. Each triangle keeps its colours and UVs; the darker ones go to the faces that look down. Every other part is untouched. No picture was made. The game collider and the layout are not edited and nothing is installed.'}};
}
if(require.main===module){
  const dest=path.resolve(process.argv[2]||__dirname);
  const {bytes,proof}=make(fs.readFileSync(path.join(__dirname,'../gallery-fist-mesh-repair/fist-repair.glb')));
  fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'open-hand.glb'),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(dest,'shape-check.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
  const {partOfEachOldTriangle,plan:_,...brief}=proof;console.log(JSON.stringify(brief));
}module.exports={make,plan,START};

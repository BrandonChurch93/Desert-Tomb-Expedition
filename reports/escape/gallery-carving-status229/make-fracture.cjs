// Offline art build. Only the derived, downsampled surface is stored in the trial;
// no Blender dependency, original texture, standing king or gameplay code is changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const T=require('three'),{PNG}=require('pngjs'),{MeshoptSimplifier:S}=require('meshoptimizer');
const {pieces}=require('../gallery-fracture-status227/pieces.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
const pub=path.join(root,'public/assets'),model='gallery/kings/king2/king2';
const asGLB=f=>{const b=fs.readFileSync(f),l=b.readUInt32LE(12);return {j:JSON.parse(b.subarray(20,20+l)),b:b.subarray(28+l)};};
function attr(gl,id){
  const {j,b}=gl,a=j.accessors[id],v=j.bufferViews[a.bufferView],n={VEC2:2,VEC3:3,VEC4:4,SCALAR:1}[a.type];
  const C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType];
  assert(C&&n&&!v.byteStride&&!a.sparse,'Expected packed GLB data');
  return new C(b.buffer,b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),n*a.count);
}
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t;
function seek(v,test){if(!v||typeof v!=='object')return null;if(test(v))return v;
  for(const a of Object.values(v)){const hit=seek(a,test);if(hit)return hit;}return null;}
const layout=JSON.parse(fs.readFileSync(path.join(root,'world/layout.json'))),anchor=seek(layout,o=>o.name?.startsWith?.('Fallen king across'));
assert(anchor&&anchor.size.length===3);
const plan=JSON.parse(fs.readFileSync(path.join(pub,'gallery/architecture/placement.json')));
const floorPlace=plan.placements.find(o=>o.id==='Gallery floor'),floor=asGLB(path.join(pub,'gallery/architecture',plan.parts.floor.glb));
const fp=floor.j.meshes[0].primitives[0],fa=attr(floor,fp.attributes.POSITION),fi=attr(floor,fp.indices);
const up=v3(0,1,0),floorV=i=>v3().fromArray(fa,i*3).applyAxisAngle(up,floorPlace.turnYDeg*Math.PI/180).add(v3(...floorPlace.position));
const plates=[];for(let i=0;i<fi.length;i+=3)plates.push([floorV(fi[i]),floorV(fi[i+1]),floorV(fi[i+2])]);
assert(Number.isFinite(anchor.turn_y_deg)&&floorPlace,'Missing obstacle yaw or floor placement');
const kingToWorld=new T.Matrix4().makeRotationY(anchor.turn_y_deg*Math.PI/180).setPosition(...anchor.centre);
function signedGap(p){
  const w=p.clone().applyMatrix4(kingToWorld),ray=new T.Ray(v3(w.x,w.y+5,w.z),v3(0,-1,0)),hit=v3();
  for(const tri of plates)if(ray.intersectTriangle(...tri,false,hit)){const gap=w.y-hit.y;assert(Number.isFinite(gap));return gap;}
  throw Error('A piece leaves the actual gallery paving');
}
function writeGLB(parts,info){
  const flat=parts.flatMap(q=>q.tris.flat()),n=flat.length;
  const positions=new Float32Array(n*3),normals=new Float32Array(n*3),colours=new Uint8Array(n*4),uv=new Float32Array(n*2);
  const lo=v3(Infinity,Infinity,Infinity),hi=v3(-Infinity,-Infinity,-Infinity);
  flat.forEach((v,i)=>{assert([...v.p.toArray(),...v.n.toArray(),...v.c].every(Number.isFinite),'Nonfinite derived vertex');v.p.toArray(positions,i*3);v.n.clone().normalize().toArray(normals,i*3);lo.min(v.p);hi.max(v.p);
    for(let k=0;k<3;k++)colours[4*i+k]=Math.round(255*T.MathUtils.clamp(v.c[k],0,1));colours[4*i+3]=255;
    uv[2*i]=((v.kind??0)+.5)/4;uv[2*i+1]=.5;});
  // Four physical responses in one draw: inherited gilding, raw limestone,
  // oxidised recess, worn gilding. No large texture or nonstandard shader.
  const palette=new PNG({width:4,height:1});palette.data.set([255,141,139,255,255,246,1,255,255,197,72,255,255,170,114,255]);
  const png=PNG.sync.write(palette),fields=[positions,normals,colours,uv].map(a=>Buffer.from(a.buffer)),geoBytes=fields.reduce((s,b)=>s+b.length,0);
  const bin=Buffer.concat([...fields,png,Buffer.alloc((4-png.length%4)%4)]);
  let ofs=0;const views=fields.map(f=>{const o=ofs;ofs+=f.length;return {buffer:0,byteOffset:o,byteLength:f.length,target:34962};});
  const desc={asset:{version:'2.0',generator:'Desert Tomb Expedition | carved robe and fracture'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{mesh:0,name:'Eighth_plinth_carved_robe'}],meshes:[{name:'Fractured_king_and_spalls',extras:info,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3},material:0}]}],
    images:[{name:'Four surface responses',bufferView:4,mimeType:'image/png'}],
    samplers:[{magFilter:9728,minFilter:9728,wrapS:33071,wrapT:33071}],textures:[{source:0,sampler:0,name:'Gilt and limestone palette'}],
    materials:[{name:'Gilded folds and matte stone',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:1,roughnessFactor:1,metallicRoughnessTexture:{index:0}}}],
    buffers:[{byteLength:bin.length}],bufferViews:[...views,{buffer:0,byteOffset:geoBytes,byteLength:png.length}],accessors:[
      {bufferView:0,componentType:5126,count:n,type:'VEC3',min:lo.toArray(),max:hi.toArray()},
      {bufferView:1,componentType:5126,count:n,type:'VEC3'},
      {bufferView:2,componentType:5121,normalized:true,count:n,type:'VEC4'},
      {bufferView:3,componentType:5126,count:n,type:'VEC2'}]};
  let js=Buffer.from(JSON.stringify(desc));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);
  const head=Buffer.alloc(20),bh=Buffer.alloc(8);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+js.length+bin.length,8);
  head.writeUInt32LE(js.length,12);head.write('JSON',16);bh.writeUInt32LE(bin.length,0);bh.write('BIN\0',4);
  const filename=path.join(dest,'fractured-king.glb');fs.writeFileSync(filename+'.building',Buffer.concat([head,js,bh,bin]),{flag:'wx'});
  fs.renameSync(filename+'.building',filename);
}
function colSRGB(x){return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}
function mix(a,b,t){return {p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),c:a.c.map((q,i)=>lerp(q,b.c[i],t))};}
const core=[.28,.215,.145],edge=[.40,.26,.115],inner=[.13,.106,.08];
function face(a,b,c,ca,cb=ca,cc=ca,toward=null){
  let n=v3().subVectors(b,a).cross(v3().subVectors(c,a)).normalize();
  if(toward&&n.dot(toward)<0){[b,c]=[c,b];[cb,cc]=[cc,cb];n.negate();}
  return [a,b,c].map((p,i)=>({p:p.clone(),n:n.clone(),c:[ca,cb,cc][i].slice()}));
}
function capBoundary(edges,side,out){
  // Distinct crossing loops get distinct centres: the arm, ornament and body
  // are not spanned by one invented disk. Only the exposed edges get a warm rim.
  const key=p=>p.toArray().map(x=>Math.round(x*1e4)).join(','),neighbors=new Map(),points=new Map();
  for(const [a,b] of edges){const ka=key(a),kb=key(b);if(ka===kb)continue;
    for(const [i,j,p] of [[ka,kb,a],[kb,ka,b]]){if(!neighbors.has(i))neighbors.set(i,new Set());neighbors.get(i).add(j);points.set(i,p);}}
  const assigned=new Map();let loops=0;
  for(const k of points.keys()){if(assigned.has(k))continue;const todo=[k],seen=new Set([k]),ct=v3();
    while(todo.length){const q=todo.pop();ct.add(points.get(q));for(const e of neighbors.get(q))if(!seen.has(e)){seen.add(e);todo.push(e);}}
    ct.multiplyScalar(1/seen.size);for(const q of seen)assigned.set(q,ct);loops++;}
  const towards=v3(-side,0,0);
  for(const [a,b] of edges){if(key(a)===key(b))continue;const ct=assigned.get(key(a));
    const recess=p=>{const v=p.clone().lerp(ct,.12);v.x+=side*.014;return v;},aa=recess(a),bb=recess(b);
    const deep=ct.clone();deep.x+=side*.052;
    out.push(face(a,b,bb,edge,edge,core,towards),face(a,bb,aa,edge,core,core,towards),face(aa,bb,deep,core,core,inner,towards).map(v=>({...v,kind:1})));}
  return loops;
}
const {sin,cos,PI}=Math,angle=k=>2*PI*k;
// A broad fault, a projecting lip and two missing wedges. The two shells
// share the large fault but lose different amounts of the brittle outer rim.
const chip=(a,c,w)=>Math.max(0,1-Math.abs(Math.atan2(sin(a-c),cos(a-c)))/w);
const breakup=(y,z,side)=>{
  const yy=(y+.09)/.18,zz=(z-.014)/.27,a=Math.atan2(zz,yy);
  const rim=Math.min(1,Math.hypot(yy,zz)),heel=chip(a,-.42,.51),corner=chip(a,1.30,.42);
  const step=Math.max(-1,Math.min(1,(z+.34*y+.07)/.035));
  const common=-.107+.27*y+.36*z+.025*step
    +rim*(.083*chip(a,.45,.53)-.092*heel+.052*chip(a,-1.92,.48));
  return T.MathUtils.clamp(common+side*rim*(side<0?.075*corner+.035*heel:.052*heel+.028*corner),-.32,.052);
};
const makeFace=(arr,a,b,c,col,kind,to)=>arr.push(face(a,b,c,col,col,col,to).map(v=>({...v,kind})));
const shade=(c,f)=>c.map(x=>Math.max(0,Math.min(1,x*f)));
// Join rings of unequal resolution without a starburst of thin triangles.
function bridge(arr,A,B,emit){let i=0,j=0;while(i<A.length||j<B.length){
  const a=A[i%A.length],b=B[j%B.length];
  if((i+1)/A.length<(j+1)/B.length){emit(arr,a,A[(i+1)%A.length],b,i+j);i++;}
  else{emit(arr,a,B[(j+1)%B.length],b,i+j);j++;}}}
function rockFace(arr,rim,side){
  // A chipped outer skin and courses of split limestone. Do not triangulate
  // everything back to the middle: that made the waist look like a rosette.
  const normal=v3(-side,side*.35,side*.28),ct=rim.reduce((p,q)=>p.add(q),v3()).divideScalar(rim.length);
  const innerRim=Array.from({length:24},(_,i)=>{const p=rim[Math.round(i*rim.length/24)%rim.length].clone();
    p.lerp(ct,.075+.036*cos(i*.87)+.015*sin(i*1.41));p.x+=side*(.012+.006*cos(i*1.63));return p;});
  bridge(arr,rim,innerRim,(out,a,b,c,k)=>makeFace(out,a,b,c,shade([.35,.245,.144],.93+.065*cos(k*.8)),3,normal));
  const rows=[];
  for(let j=0;j<=12;j++){const a=innerRim[(24-j)%24],b=innerRim[j],row=[a];
    if(j&&j<12){const num=a.distanceTo(b)>.32?4:2;
      for(let k=1;k<=num;k++){const t=(k+.20*sin(j*2.17+k))/(num+1),p=a.clone().lerp(b,t);
        p.y+=.011*sin(2.97*k+.91*j)*sin(PI*t);
        const ledge=.5+.5*Math.tanh((p.y+.40*p.z+.083)/.023);
        p.x=breakup(p.y,p.z,side)+side*(.013+.038*ledge+.008*cos(17*p.z-4*p.y));row.push(p);}
      row.push(b);}rows.push(row);}
  const facet=(a,b,c)=>{const y=(a.y+b.y+c.y)/3,z=(a.z+b.z+c.z)/3;
    const level=.96+.11*Math.tanh((y+.40*z+.083)/.023)+.035*sin(16*z-6*y);
    makeFace(arr,a,b,c,shade([.30,.251,.193],level),1,normal);};
  for(let j=0;j<12;j++){const A=rows[j],B=rows[j+1];let i=0,k=0;
    while(i+1<A.length||k+1<B.length){
      if(k+1>=B.length||(i+1<A.length&&(i+1)/(A.length-1)<(k+1)/(B.length-1)))facet(A[i],A[++i],B[k]);
      else {facet(A[i],B[k+1],B[k]);k++;}}}
}
const gaussian=x=>Math.exp(-x*x),angular=(a,b)=>Math.atan2(sin(a-b),cos(a-b));
function foldField(a,u){
  // Unequal shoulders, widths, lean and lengths. Two folds die out before
  // reaching the belt; the main diagonal lap is shaped, not a painted stripe.
  const lobes=[[.39,.38,.178,-.95,1],[-.63,.32,.153,-.62,.83],[1.53,.39,.166,.40,.96],[-1.68,.37,.147,-.40,.73],[2.58,.35,.105,.48,.56]];
  let d=0;for(const [at,w,h,sweep,end] of lobes){
    const drift=at+sweep*(1-u)**1.35+.18*sin(PI*u)*cos(at);
    const fade=T.MathUtils.smoothstep(end+.14-u,0,.26),width=w*(1.12-.33*u);
    const x=angular(a,drift)/width;
    d+=h*fade*(gaussian(x/(x<0?1.32:.76))-.75*gaussian((x-.94)/.61));}
  // Secondary crease forks away from the long lap and dies into the fabric.
  d-=.072*gaussian(angular(a,-.14-.95*(1-u))/.22)*gaussian((u-.49)/.29);
  return d;
}
function soften(surface,weight){
  const map=new Map(),key=p=>p.toArray().map(x=>Math.round(x*1e6)).join('/');
  for(const tri of surface){const [a,b,c]=tri.map(v=>v.p),n=b.clone().sub(a).cross(c.clone().sub(a));
    for(const v of tri){const k=key(v.p);if(!map.has(k))map.set(k,v3());map.get(k).add(n);}}
  for(const tri of surface)for(const v of tri)v.n.lerp(map.get(key(v.p)).clone().normalize(),weight).normalize();
}
function carvedRobe(arr){
  // The straight kilt is replaced, not hidden under a second tube. The feet
  // meet a flared hem; the folds fan away from the hips, with an offset front lap.
  const sections=[[-1.42,.174,.198,-.095],[-1.397,.185,.217,-.095],[-1.36,.196,.231,-.096],
    [-1.322,.18,.218,-.095],[-1.20,.188,.225,-.10],[-.99,.209,.251,-.103],[-.74,.215,.279,-.094],
    [-.61,.211,.289,-.094],[-.50,.205,.294,-.093],[-.41,.195,.286,-.091],[-.34,.182,.276,-.089],[-.273,.181,.268,-.088],[-.25,.192,.283,-.089],
    [-.224,.194,.284,-.088],[-.206,.181,.268,-.088],[-.105,.18,.265,-.088]];
  const n=48,rings=[],skin=[];
  for(let j=0;j<sections.length;j++){const [x,ry,rz,cy]=sections[j],u=(x+1.42)/1.315,ring=[];
    for(let k=0;k<n;k++){const a=angle(k/n),lap=gaussian(angular(a,.36-.66*(1-u))/.49),fold=foldField(a,u);
      const gather=.64+.43*sin(PI*Math.min(1,u+.09));
      const r=1+2.10*gather*fold-.035+lap*.071,z=.014+rz*r*sin(a),y=cy+ry*r*cos(a);
      let xp=x+.064*sin(a+.45)*(1-u)+.163*lap*(1-u);
      const edgeX=breakup(y,z,-1);
      if(x>-.56)xp+=(edgeX+.105)*T.MathUtils.clamp((x+.56)/.455,0,1);
      if(x>=-.273&&x<=-.206)xp+=.016*sin(a-.42);
      if(j===sections.length-1)xp=edgeX;
      ring.push(v3(xp,y,z));}rings.push(ring);
  }
  const steps=rings.slice(1).flatMap((ring,j)=>ring.map((p,k)=>p.x-rings[j][k].x));
  const ringAudit={sections:rings.length,samplesPerRing:n,stepCount:steps.length,minForwardM:Math.min(...steps),maxForwardM:Math.max(...steps)};
  assert(ringAudit.minForwardM>0,'An axial robe ring turns back: '+JSON.stringify(ringAudit));
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){
    const l=(k+1)%n,a=rings[j][k],b=rings[j][l],c=rings[j+1][l],d=rings[j+1][k],t=angle((k+.5)/n);
    const f=foldField(t,(sections[j][0]+1.42)/1.315),sx=sections[j][0],band=j===1||sx===-.25,shadow=j===2||sx===-.273;
    const patina=.035*sin(t*2.1+j*.31)+.020*cos(3*t-j*.17);
    const color=shade(band?[.45,.292,.121]:shadow?[.265,.184,.097]:[.355,.246,.132],.93+.97*f+patina);
    const to=v3(0,cos(t),sin(t));makeFace(skin,a,b,c,color,band?0:3,to);makeFace(skin,a,c,d,color,band?0:3,to);
  }
  soften(skin,.83);arr.push(...skin);
  const first=rings[0];for(let k=0;k<n;k++)makeFace(arr,first[k],first[(k+1)%n],v3(-1.392,-.096,.014),inner,1,v3(-1,0,0));
  rockFace(arr,rings.at(-1),-1);
  return ringAudit;
}
function carvedChest(out){
  // A closed waist, breast, shoulders and neck in one surface. The broad collar
  // is relief in that same mesh, including its recessed blue-green inlay.
  const slices=[[-.11,.168,.248,-.091],[.09,.176,.268,-.07],[.23,.19,.30,-.064],
    [.39,.203,.342,-.055],[.52,.222,.375,-.051],[.555,.226,.381,-.05],
    [.573,.218,.374,-.049],[.602,.219,.376,-.047],[.625,.235,.384,-.045],
    [.65,.232,.375,-.042],[.76,.203,.343,-.032],[.85,.152,.236,-.02],[.965,.11,.117,0]];
  const count=40,rings=[],skin=[];
  for(let j=0;j<slices.length;j++){const [x,ry,rz,cy]=slices[j],ring=[];
    for(let i=0;i<count;i++){const a=angle(i/count),co=cos(a),si=sin(a),front=Math.max(0,co);
      const z=.014+rz*Math.sign(si)*Math.abs(si)**.90;
      const chest=gaussian((x-.48)/.25)*front*(.020*gaussian((Math.abs(z)-.156)/.085)-.014*gaussian(z/.045));
      const y=cy+ry*co+chest,drop=gaussian((x-.59)/.225)*(.103*front**1.85);
      ring.push(v3(j?x-drop:breakup(y,z,1),y,z));}rings.push(ring);}
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<count;i++){
    const k=(i+1)%count,a=angle((i+.5)/count),to=v3(0,cos(a),sin(a));
    const col=j===6?[.066,.108,.096]:[4,7,8].includes(j)?[.44,.285,.108]:[.34,.225,.124];
    const age=.96+.045*cos(2*a+.13*j)+.024*sin(a-.33*j);
    const A=rings[j],B=rings[j+1],kind=j===6?2:[4,7,8].includes(j)?0:3;
    makeFace(skin,A[i],A[k],B[k],shade(col,age),kind,to);makeFace(skin,A[i],B[k],B[i],shade(col,age),kind,to);}
  soften(skin,.70);out.push(...skin);rockFace(out,rings[0],1);
  const back=rings.at(-1);for(let i=0;i<count;i++)makeFace(out,back[i],back[(i+1)%count],v3(.96,0,.014),inner,1,v3(1,0,0));
}
async function main(){
  await S.ready;const src=asGLB(path.join(pub,model+'.glb')),prim=src.j.meshes[0].primitives[0];
  const pos=attr(src,prim.attributes.POSITION),nor=attr(src,prim.attributes.NORMAL),uv=attr(src,prim.attributes.TEXCOORD_0),idx=Uint32Array.from(attr(src,prim.indices));
  const albedo=PNG.sync.read(fs.readFileSync(path.join(pub,model+'_albedo.png'))),a=src.j.accessors[prim.attributes.POSITION];
  const extent=a.max.map((x,i)=>x-a.min[i]),ctr=a.max.map((x,i)=>(x+a.min[i])/2),attrs=new Float32Array(a.count*6),vtx=[];
  const [length,depth,width]=anchor.size,scale=[(depth-.025)/extent[0],(length-.235)/extent[1],(width-.10)/extent[2]];
  for(let i=0;i<a.count;i++){const ix=Math.min(albedo.width-1,Math.floor(T.MathUtils.clamp(uv[2*i],0,1)*albedo.width));
    const iy=Math.min(albedo.height-1,Math.floor(T.MathUtils.clamp(uv[2*i+1],0,1)*albedo.height));
    const c=[0,1,2].map(k=>colSRGB(albedo.data[4*(iy*albedo.width+ix)+k]/255));
    const p=v3((pos[i*3+1]-ctr[1])*scale[1],-(pos[i*3]-ctr[0])*scale[0],(pos[i*3+2]-ctr[2])*scale[2]);
    const n=v3(nor[3*i+1]/scale[1],-nor[3*i]/scale[0],nor[3*i+2]/scale[2]).normalize();
    attrs.set([...n.toArray(),...c],6*i);vtx.push({p,n,c});}
  const groups=pieces(idx,pos),parts=[{name:'Lower half',tris:[]},{name:'Upper half',tris:[]}],kept=[];
  assert.equal(groups.length,549,'Changed standing sculpture: review component mapping');
  // These are the large recognizable forms. Small pectoral ornaments and the old
  // chest are omitted before any reduction; they cannot collapse into streaks.
  const roles=[[0,'face and headdress',1140],[1,'crossed arm',290],[2,'crossed arm',290],[3,'neck and beard',176],
    [4,'foot',136],[5,'foot',136],[6,'crown wing',112],[7,'crown wing',112],[9,'crown',116],
    [13,'brow',34],[14,'brow',34],[17,'eye',28],[18,'eye',28]];
  assert.deepEqual(roles.map(([i])=>groups[i].ids.length/3),[10572,4000,4000,2442,2264,2248,2080,2080,880,306,306,140,140]);
  for(const [id,role,target] of roles){const ids=Uint32Array.from(groups[id].ids);
    const [reduced,error]=S.simplifyWithAttributes(ids,pos,3,attrs,6,[.19,.19,.19,.18,.18,.18],null,target*3,1,['Permissive']);
    const dest=parts[role==='foot'?0:1].tris;
    for(let t=0;t<reduced.length;t+=3)dest.push([0,1,2].map(k=>{
      const {p,n,c}=vtx[reduced[t+k]],l=.2126*c[0]+.7152*c[1]+.0722*c[2];
      // The large forms keep their shaping and draughtsmanship. Local patina
      // replaces broad triangles interpolating unrelated parts of the UV atlas.
      const isFace=id===0||role==='eye'||role==='brow',h=role==='eye'?.45:isFace?.77+.43*Math.sqrt(l):.92+.135*sin(4*p.x+2*p.z)+.045*cos(11*p.z);
      const base=role==='eye'?[.084,.071,.049]:role==='brow'?[.165,.111,.063]:[.391,.26,.127];
      return {p:p.clone(),n:n.clone(),c:shade(base,h),kind:role==='eye'?2:0};}));
    kept.push({id,role,original:ids.length/3,retained:reduced.length/3,error});}
  const ringAudit=carvedRobe(parts[0].tris);
  carvedChest(parts[1].tris);
  parts.forEach((part,j)=>{const s=j?1:-1,rot=new T.Quaternion().setFromEuler(new T.Euler(j?.20:0,j?-.105:.035,j?.035:0,'YXZ'));
    part.tris=part.tris.map(tri=>tri.map(v=>({p:v.p.clone().sub(v3(-.105,0,0)).applyQuaternion(rot).add(v3(-.105+s*.115,0,s*.035)),
      n:v.n.clone().applyQuaternion(rot),c:v.c,kind:v.kind})));});
  // Bevelled flakes occupy the neighbourhood of BOTH actual (hidden) procedural chips.
  const chips=[[-.12,.46,.115,.083,.061,.4],[.25,-.44,.095,.075,.051,-.6],[.11,.61,.054,.032,.034,.65],[-.32,-.37,.062,.047,.034,1.1]];
  chips.forEach(([x,z,rx,rz,h,yaw],i)=>{const q={name:'Spall '+(i+1),tris:[]},bottom=[],mid=[],top=[];
    for(let k=0;k<6;k++){const a=(k+.17*i)*Math.PI/3,r=1+.22*Math.sin(3*k+2*i);
      const tip=v3(r*rx*Math.cos(a),0,r*rz*Math.sin(a)).applyAxisAngle(up,yaw);
      bottom.push(v3(x+.88*tip.x,-.32,z+.88*tip.z));mid.push(v3(x+tip.x,-.32+h*.40,z+tip.z));top.push(v3(x+.74*tip.x,-.32+h*(.74+.25*Math.sin(a)),z+.76*tip.z));}
    for(let k=0;k<6;k++){const l=(k+1)%6;for(const [a,b,c,col] of [[bottom[k],mid[l],bottom[l],core],[bottom[k],mid[k],mid[l],core],[mid[k],top[l],mid[l],edge],[mid[k],top[k],top[l],edge]])
      q.tris.push(face(a,b,c,col,col,col,v3(a.x-x,0,a.z-z)));
      q.tris.push(face(top[k],top[l],v3(x,-.32+h*.92,z),i%2?edge:core,i%2?edge:core,edge,up),
        face(bottom[k],bottom[l],v3(x,-.32,z),inner,inner,inner,v3(0,-1,0)));}q.tris.forEach(tri=>tri.forEach(v=>{v.kind=1;}));parts.push(q);});
  // Worn flat on the underside, not a penetration of the room floor.
  const wearPlane=-.260;for(const tri of parts[0].tris)for(const v of tri)v.p.y=Math.max(v.p.y,wearPlane);
  // Settle each shell onto a broad stable support, not just its lowest corner.
  // Maximise the lowest vertical coordinate about the centre of its bounding box;
  // this lowers that centre once the object is translated back to the floor.
  for(const part of parts.slice(1,2)){const f=part.tris.flat(),box=new T.Box3().setFromPoints(f.map(v=>v.p)),centre=box.getCenter(v3());
    const unique=[...new Map(f.map(v=>[v.p.toArray().map(x=>x.toFixed(5)).join(','),v.p.clone().sub(centre)])).values()];
    let best=-Infinity,ax=0,az=0;
    for(const [reach,step] of [[.25,.025],[.025,.0025],[.0025,.00025]]){
      const ox=ax,oz=az;
      for(let x=ox-reach;x<=ox+reach+.00001;x+=step)for(let z=oz-reach;z<=oz+reach+.00001;z+=step){
        const q=new T.Quaternion().setFromEuler(new T.Euler(x,0,z)),direction=up.clone().applyQuaternion(q.clone().invert());
        const support=Math.min(...unique.map(p=>p.dot(direction)));
        if(support>best){best=support;ax=x;az=z;}
      }}
    const q=new T.Quaternion().setFromEuler(new T.Euler(ax,0,az));for(const v of f){v.p.sub(centre).applyQuaternion(q).add(centre);v.n.applyQuaternion(q);}
    part.settleDegrees=[ax,az].map(T.MathUtils.radToDeg);
  }
  assert(parts.reduce((s,p)=>s+p.tris.length,0)<6500,'Candidate exceeds study geometry allocation');
  const previous=asGLB(path.join(__dirname,'../gallery-fracture-status227/fractured-king.glb')).j.meshes[0].extras.parts;
  let first=0;const ranges=parts.map(part=>{const flat=part.tris.flat();
    let gap=Math.min(...flat.map(v=>signedGap(v.p)));
    if(part.name==='Upper half'){
      const desired=-previous.find(p=>p.name===part.name).seatShiftM,delta=desired-gap;
      assert(Math.abs(delta)<.003,'Upper fragment would need repositioning');
      // Seat the newly cut contact lip; do not lower or rotate the whole chest.
      // The correction reaches zero 12 mm from the lowest surface.
      for(const v of flat){const w=1-T.MathUtils.smoothstep(signedGap(v.p)-gap,0,.012);v.p.y+=delta*w;}
      gap=Math.min(...flat.map(v=>signedGap(v.p)));assert(Math.abs(gap-desired)<1e-8);
    }
    flat.forEach(v=>{v.p.y-=gap;});const row={name:part.name,first,count:flat.length,seatShiftM:-gap,settleDegrees:part.settleDegrees||[0,0]};
    first+=flat.length;return row;});
  const info={source:model+'.glb',sourceTriangles:idx.length/3,sourceConnectedPieces:groups.length,
    kept,omittedSourcePieces:groups.length-kept.length,continuousChest:true,foldPaths:5,forkedCrease:true,asymmetricFracture:true,ringAudit,wearPlane,extraTextures:1,parts:ranges};
  writeGLB(parts,info);console.log(JSON.stringify({triangles:first/3,...info}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

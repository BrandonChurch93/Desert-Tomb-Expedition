// Offline art build. Only the derived, downsampled surface is stored in the trial;
// no Blender dependency, original texture, standing king or gameplay code is changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const T=require('three'),{PNG}=require('pngjs'),{MeshoptSimplifier:S}=require('meshoptimizer');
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
const breakup=(y,z)=>-.105+.36*y+.38*z+.041*sin(15*z+3*y)+.027*sin(23*y-4*z)+.011*sin(32*z-21*y);
const makeFace=(arr,a,b,c,col,kind,to)=>arr.push(face(a,b,c,col,col,col,to).map(v=>({...v,kind})));
const shade=(c,f)=>c.map(x=>Math.max(0,Math.min(1,x*f)));
// Join rings of unequal resolution without a starburst of thin triangles.
function bridge(arr,A,B,emit){let i=0,j=0;while(i<A.length||j<B.length){
  const a=A[i%A.length],b=B[j%B.length];
  if((i+1)/A.length<(j+1)/B.length){emit(arr,a,A[(i+1)%A.length],b,i+j);i++;}
  else{emit(arr,a,B[(j+1)%B.length],b,i+j);j++;}}}
function rockFace(arr,rim,side,cy,cz){
  const normal=v3(-side,.35,.3),rimCentre=rim.reduce((p,q)=>p.add(q),v3()).multiplyScalar(1/rim.length);
  const bodyRim=rim.map((p,i)=>{const a=p.clone().lerp(rimCentre,.055+.026*sin(i*.88));a.x+=side*.009;return a;});
  const stone=(out,a,b,c,k)=>{const l=1+.09*sin(k*2.39)+.065*cos(k*.73);makeFace(out,a,b,c,shade(core,l),1,normal);};
  bridge(arr,rim,bodyRim,(out,a,b,c,k)=>makeFace(out,a,b,c,shade([.32,.219,.12],.9+.08*cos(k)),3,normal));
  const centre=rimCentre.clone();centre.y+=.024;centre.z-=.037;
  const rings=[bodyRim];
  for(const [count,r,phase] of [[17,.76,.14],[9,.43,.32],[4,.20,.21]]){
    const ring=[];for(let i=0;i<count;i++){
      const u=(i+phase)/count,p=rim[Math.floor(u*rim.length)%rim.length].clone();
      p.lerp(centre,1-r*(1+.11*sin(i*3.8+count)));p.x=breakup(p.y,p.z)+side*(.018+.016*sin(i*2.7+count)+.011*cos(i*.8));
      ring.push(p);}rings.push(ring);}
  for(let i=0;i<rings.length-1;i++)bridge(arr,rings[i],rings[i+1],stone);
  const last=rings.at(-1),tip=centre.clone();tip.x=breakup(tip.y,tip.z)+side*.037;
  last.forEach((p,i)=>stone(arr,p,last[(i+1)%last.length],tip,i));
}
function carvedRobe(arr){
  // The straight kilt is replaced, not hidden under a second tube. The feet
  // meet a flared hem; the folds fan away from the hips, with an offset front lap.
  const sections=[[-1.42,.174,.198,-.095],[-1.397,.185,.217,-.095],[-1.36,.196,.231,-.096],
    [-1.322,.18,.218,-.095],[-1.20,.188,.225,-.10],[-.99,.209,.251,-.103],[-.74,.215,.279,-.094],
    [-.50,.205,.294,-.093],[-.34,.182,.276,-.089],[-.273,.181,.268,-.088],[-.25,.192,.283,-.089],
    [-.224,.194,.284,-.088],[-.206,.181,.268,-.088],[-.105,.18,.265,-.088]];
  const n=48,rings=[];
  for(let j=0;j<sections.length;j++){const [x,ry,rz,cy]=sections[j],u=j/(sections.length-1),ring=[];
    for(let k=0;k<n;k++){const a=angle(k/n),phase=8*a+1.6*(1-u)+.7*sin(a),fold=.5+.5*cos(phase);
      const crown=cos(a),lap=Math.exp(-((Math.atan2(sin(a-.46),cos(a-.46))/.50)**2));
      const r=1+(.085+.045*(1-u))*(fold**1.45-.48)+lap*(.045+.08*u),z=.014+rz*r*sin(a),y=cy+ry*r*crown;
      let xp=x+.039*sin(a+.45)*(1-u)+.104*lap*(1-u);
      if(j===sections.length-1)xp=breakup(y,z);
      if(j>=9&&j<=12)xp+=.047*sin(a-.42);
      ring.push(v3(xp,y,z));}rings.push(ring);
  }
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){
    const l=(k+1)%n,a=rings[j][k],b=rings[j][l],c=rings[j+1][l],d=rings[j+1][k],t=angle((k+.5)/n);
    const valley=.5+.5*cos(8*t+1.6*(1-j/13)+.7*sin(t)),band=j===1||j===10,shadow=j===2||j===9;
    const patina=.045*sin(3.1*k+.9*j)+.033*sin(t*3-j*.17);
    const color=shade(band?[.50,.317,.104]:shadow?[.22,.144,.069]:[.394,.252,.106],.82+.24*valley+patina);
    const to=v3(0,cos(t),sin(t));makeFace(arr,a,b,c,color,band?0:3,to);makeFace(arr,a,c,d,color,band?0:3,to);
  }
  const first=rings[0];for(let k=0;k<n;k++)makeFace(arr,first[k],first[(k+1)%n],v3(-1.392,-.096,.014),inner,1,v3(-1,0,0));
  rockFace(arr,rings.at(-1),-1,-.088,.014);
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
  // Weld only spatial topology; the optimizer may cross atlas seams while weighting
  // shape, direction and colour. Kept corners still refer to original vertex data.
  let [simp,err]=S.simplifyWithAttributes(idx,pos,3,attrs,6,[.14,.14,.14,.48,.48,.48],null,5200*3,1,['Permissive','Prune']);
  const simplified=simp.length/3;assert(simplified<6500&&simplified>1000,'Unexpected simplification '+simplified);
  const parts=[{name:'Lower half',tris:[]},{name:'Upper half',tris:[]}],edges=[[],[]];
  for(let i=0;i<simp.length;i+=3){const t=[vtx[simp[i]],vtx[simp[i+1]],vtx[simp[i+2]]];
    for(let j=0;j<2;j++){const side=j?1:-1,poly=[],cut=[],ds=t.map(v=>j?v.p.x-breakup(v.p.y,v.p.z):v.p.x+1.328);
      for(let k=0;k<3;k++){const l=(k+1)%3;if(ds[k]*side>=0)poly.push(t[k]);
        if((ds[k]<0)!==(ds[l]<0)){const v=mix(t[k],t[l],ds[k]/(ds[k]-ds[l]));poly.push(v);cut.push(v.p);}}
      for(let k=1;k+1<poly.length;k++)parts[j].tris.push([poly[0],poly[k],poly[k+1]]);
      if(cut.length===2)edges[j].push(cut);}}
  const loops=parts.map((p,j)=>capBoundary(edges[j],j?1:-1,p.tris));
  carvedRobe(parts[0].tris);
  // A solid limestone interior behind the torso's separately clipped ornaments.
  const solid=[];for(let i=0;i<36;i++){const a=angle(i/36),r=1+.046*sin(5*a+.4)+.025*cos(9*a);
    const y=-.097+.161*r*cos(a),z=.015+.253*r*sin(a);solid.push(v3(breakup(y,z)-.003,y,z));}
  rockFace(parts[1].tris,solid,1,-.097,.015);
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
  // Preserve the carved silhouette exactly. Optimise only the inherited torso.
  const precollapse=parts.map(q=>q.tris.length);
  for(const [j,target] of [[1,2100]]){
    const q=parts[j],f=q.tris.flat(),ps=new Float32Array(f.length*3),at=new Float32Array(f.length*6);
    f.forEach((v,i)=>{v.p.toArray(ps,3*i);at.set([...v.n.toArray(),...v.c],6*i);});
    const [ids]=S.simplifyWithAttributes(Uint32Array.from(f,(_,i)=>i),ps,3,at,6,[.12,.12,.12,.45,.45,.45],null,3*target,1,['Permissive','Prune']);
    q.tris=[];for(let i=0;i<ids.length;i+=3)q.tris.push([...ids.slice(i,i+3)].map(k=>({p:f[k].p.clone(),n:f[k].n.clone(),c:f[k].c,kind:f[k].kind})));
  }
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
  let first=0;const ranges=parts.map(part=>{const flat=part.tris.flat(),gap=Math.min(...flat.map(v=>signedGap(v.p)));
    flat.forEach(v=>{v.p.y-=gap;});const row={name:part.name,first,count:flat.length,seatShiftM:-gap,settleDegrees:part.settleDegrees||[0,0]};
    first+=flat.length;return row;});
  const info={source:model+'.glb',sourceTriangles:idx.length/3,simplifiedBeforeCut:simplified,simplificationError:err,
    preReductionTriangles:precollapse,fractureComponents:loops,cutEdges:edges.map(e=>e.length),wearPlane,extraTextures:1,parts:ranges};
  writeGLB(parts,info);console.log(JSON.stringify({triangles:first/3,...info}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

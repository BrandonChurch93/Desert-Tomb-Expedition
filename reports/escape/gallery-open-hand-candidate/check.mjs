// Geometry checks of the arm on the aisle side, before (the repaired mesh with the raised fist) and after (the open
// hand candidate), by code only. No picture is made or opened. The counts at the two cameras are made by projecting
// the model's triangles with the camera, projection and world matrices recorded in Status 243; they are counts of
// picture cells, not a render, and they say nothing of light, texture or how the shape reads to a person.
// None of this is a walk: the game's collider is not in these files.
// Run: node check.mjs [candidate.glb] [shape-check.json] [result.json]
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const here=p=>new URL(p,import.meta.url).pathname,sha=b=>createHash('sha256').update(b).digest('hex');
const LO=10410,HI=11280,OVER=[9540,10410],W=960,H=540,FLOOR=-.35,SOLID_HALF=[1.75,.35,.5];
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function load(file){const b=fs.readFileSync(file),at=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,at)),bin=b.subarray(at+8);
  const base=i=>j.bufferViews[j.accessors[i].bufferView].byteOffset||0,n=j.accessors[0].count,P=new Float32Array(n*3),N=new Float32Array(n*3);
  for(let i=0;i<n*3;i++){P[i]=bin.readFloatLE(base(0)+4*i);N[i]=bin.readFloatLE(base(1)+4*i);}
  return {P,N,n,sha256:sha(b),bytes:b.length,raw:bin,base,json:b.subarray(0,at+8)};}
const before=load(here('../gallery-fist-mesh-repair/fist-repair.glb')),after=load(process.argv[2]||here('open-hand.glb'));
const proof=JSON.parse(fs.readFileSync(process.argv[3]||here('shape-check.json'))),partAfter=t=>proof.partOfEachOldTriangle[t];
const measurements=JSON.parse(fs.readFileSync(here('../gallery-fist-cant-status243/measurements.json')));
const HAND=['wrist to palm','palm','finger','thumb'],FREE=['forearm'].concat(HAND);
function faces(model,part){const {P,N}=model,pt=i=>[P[i*3],P[i*3+1],P[i*3+2]],key=p=>p.map(v=>v.toFixed(6)).join(),out=[];
  for(let t=0;t<model.n;t+=3){const v=[pt(t),pt(t+1),pt(t+2)],k=v.map(key),n=cross(sub(v[1],v[0]),sub(v[2],v[0])),area=Math.hypot(...n)/2;
    out.push({t,v,k,n,area,arm:t>=LO&&t<HI,part:t>=LO&&t<HI?part(t):t>=OVER[0]&&t<OVER[1]?'the other arm':'body, head, robe and spalls',degenerate:area<1e-10||k[0]===k[1]||k[1]===k[2]||k[0]===k[2],
      lo:[0,1,2].map(d=>Math.min(v[0][d],v[1][d],v[2][d])),hi:[0,1,2].map(d=>Math.max(v[0][d],v[1][d],v[2][d])),stored:[0,1,2].map(d=>N[t*3+d]+N[t*3+3+d]+N[t*3+6+d])});}
  return out;}
function topology(all){
  const arm=all.filter(f=>f.arm),live=arm.filter(f=>!f.degenerate),E=new Map();
  for(const f of live)for(let e=0;e<3;e++){const p=f.k[e],q=f.k[(e+1)%3],id=p<q?p+'|'+q:q+'|'+p;if(!E.has(id))E.set(id,[]);E.get(id).push({f,forward:p<q});}
  const tally=pick=>{const r={edges:0,sharedRightly:0,inconsistent:0,open:0,sharedByMoreThanTwo:0};
    for(const u of E.values()){if(!pick(u))continue;r.edges++;if(u.length===1)r.open++;else if(u.length>2)r.sharedByMoreThanTwo++;else if(u[0].forward!==u[1].forward)r.sharedRightly++;else r.inconsistent++;}return r;};
  // Pieces: faces that share corners.
  const parent=new Map(),find=x=>{while(parent.get(x)!==x){parent.set(x,parent.get(parent.get(x)));x=parent.get(x);}return x;};
  for(const f of live)for(const k of f.k){if(!parent.has(k))parent.set(k,k);parent.set(find(k),find(f.k[0]));}
  const groups=new Map();for(const f of live){const g=find(f.k[0]);groups.set(g,(groups.get(g)||[]).concat(f));}
  const pieces=[...groups.values()].map(g=>{const s=new Set(g),t=tally(u=>u.some(x=>s.has(x.f))),closed=t.open===0&&t.inconsistent===0&&t.sharedByMoreThanTwo===0;
    return {faces:g.length,openEdges:t.open,inconsistentEdges:t.inconsistent,closedAndWoundOneWay:closed,volumeCm3:closed?g.reduce((a,f)=>a+dot(f.v[0],cross(f.v[1],f.v[2])),0)/6*1e6:null};}).sort((a,b)=>b.faces-a.faces);
  const mid=f=>f.v.reduce((q,x)=>q.map((y,k)=>y+x[k]/3),[0,0,0]);
  const turns=[...E.values()].filter(u=>u.length===2&&u[0].forward!==u[1].forward).map(u=>({deg:Math.acos(Math.max(-1,Math.min(1,dot(u[0].f.n,u[1].f.n)/(4*u[0].f.area*u[1].f.area))))*180/Math.PI,
    ridge:dot(sub(mid(u[1].f),mid(u[0].f)),u[0].f.n)<0,parts:[...new Set(u.map(x=>x.f.part))].join(' / ')}));
  const sharp=turns.filter(t=>t.deg>120),thin=f=>2*f.area/Math.max(Math.hypot(...sub(f.v[1],f.v[0])),Math.hypot(...sub(f.v[2],f.v[1])),Math.hypot(...sub(f.v[0],f.v[2])));
  const names=[...new Set(live.map(f=>f.part))];
  return {triangles:{withArea:live.length,degenerate:arm.length-live.length},wholeArm:tally(()=>true),
    byPart:Object.fromEntries(names.map(n=>[n,{triangles:live.filter(f=>f.part===n).length,...tally(u=>u.some(x=>x.f.part===n))}])),
    handOnly:tally(u=>u.some(x=>HAND.includes(x.f.part))),forearmOnly:tally(u=>u.some(x=>x.f.part==='forearm')),
    pieces,facesWoundAgainstTheirStoredNormals:live.filter(f=>dot(f.n,f.stored)<=0).length,
    folds:{sharpestTurnDeg:Math.max(...turns.map(t=>t.deg)),edgesTurningMoreThan120Deg:sharp.length,ofThoseRidges:sharp.filter(t=>t.ridge).length,ofThoseValleys:sharp.filter(t=>!t.ridge).length,
      where:[...new Set(sharp.map(t=>t.parts))],thinnestTriangleMm:Math.min(...live.map(thin))*1000}};
}
// Two faces that share no corner and yet pass through one another: an edge of one pierces the inside of the other.
function pierces(a,b){for(let e=0;e<3;e++){const o=a[e],d=sub(a[(e+1)%3],o),e1=sub(b[1],b[0]),e2=sub(b[2],b[0]),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-14)continue;
  const s=sub(o,b[0]),u=dot(s,h)/det;if(u<1e-6||u>1-1e-6)continue;const q=cross(s,e1),v=dot(d,q)/det;if(v<1e-6||u+v>1-1e-6)continue;const t=dot(e2,q)/det;if(t>1e-6&&t<1-1e-6)return true;}return false;}
function crossings(all){
  const arm=all.filter(f=>f.arm&&!f.degenerate),rest=all.filter(f=>!f.arm&&!f.degenerate),within={},withRest={};
  const hit=(a,b)=>!([0,1,2].some(d=>a.lo[d]>b.hi[d]||b.lo[d]>a.hi[d])||a.k.some(k=>b.k.includes(k)))&&(pierces(a.v,b.v)||pierces(b.v,a.v));
  for(let i=0;i<arm.length;i++)for(let j=i+1;j<arm.length;j++)if(hit(arm[i],arm[j])){const n=[arm[i].part,arm[j].part].sort().join(' with ');within[n]=(within[n]||0)+1;}
  for(const a of arm)for(const b of rest)if(hit(a,b)){withRest[a.part]=withRest[a.part]||{};withRest[a.part][b.part]=(withRest[a.part][b.part]||0)+1;}
  const sum=o=>Object.values(o).reduce((s,v)=>s+(typeof v==='number'?v:sum(v)),0);
  return {armWithItself:{pairs:sum(within),byParts:within},armWithTheRestOfTheModel:{pairs:sum(withRest),byPartOfTheArm:withRest},
    forearmAndHandWithTheRestOfTheModel:sum(Object.fromEntries(Object.entries(withRest).filter(([n])=>FREE.includes(n)))),
    note:'Pairs of faces. Pairs that share a corner are left out; faces that only touch are not counted.'};
}
// Least distance from a place to a triangle.
function distance(p,[a,b,c]){const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);let q;
  if(d1<=0&&d2<=0)q=a;else{const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)q=b;else{const vc=d1*d4-d3*d2;
    if(vc<=0&&d1>=0&&d3<=0)q=a.map((x,k)=>x+ab[k]*d1/(d1-d3));else{const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)q=c;else{const vb=d5*d2-d1*d6;
      if(vb<=0&&d2>=0&&d6<=0)q=a.map((x,k)=>x+ac[k]*d2/(d2-d6));else{const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/((d4-d3)+(d5-d6));q=b.map((x,k)=>x+(c[k]-x)*w);}
        else{const den=1/(va+vb+vc),v=vb*den,w=vc*den;q=a.map((x,k)=>x+ab[k]*v+ac[k]*w);}}}}}}
  return Math.hypot(...sub(p,q));}
function contact(all){
  const arm=all.filter(f=>f.arm&&!f.degenerate),rest=all.filter(f=>!f.arm&&!f.degenerate),places=new Map();
  for(const f of arm)f.v.forEach((p,i)=>{if(!places.has(f.k[i]))places.set(f.k[i],{p,parts:new Set()});places.get(f.k[i]).parts.add(f.part);});
  const names=[...new Set(arm.map(f=>f.part))],floor={},gap={};
  for(const n of names){const q=[...places.values()].filter(x=>x.parts.has(n));
    floor[n]={lowestAboveTheFloorMm:+((Math.min(...q.map(x=>x.p[1]))-FLOOR)*1000).toFixed(2),placesWithin5MmOfTheFloor:q.filter(x=>x.p[1]-FLOOR<.005).length,placesUnderTheFloor:q.filter(x=>x.p[1]<FLOOR).length,places:q.length};
    let best=Infinity,to='';for(const x of q)for(const b of rest){if([0,1,2].some(d=>x.p[d]<b.lo[d]-best||x.p[d]>b.hi[d]+best))continue;const d=distance(x.p,b.v);if(d<best){best=d;to=b.part;}}
    gap[n]={leastDistanceFromItsCornersToTheRestOfTheModelMm:+(best*1000).toFixed(1),nearestIs:to};}
  return {floorM:FLOOR,floor,cornersToTheRestOfTheModel:gap,note:'Distances are from the corners of the arm, not from every place on its faces; crossings are counted apart.'};
}
function envelope(model){const {P}=model,ext=(lo,hi)=>{const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(let i=lo;i<hi;i++)for(let d=0;d<3;d++){mn[d]=Math.min(mn[d],P[i*3+d]);mx[d]=Math.max(mx[d],P[i*3+d]);}return {min:mn,max:mx};};
  const past=e=>({low:e.min.map((v,k)=>Math.max(0,-SOLID_HALF[k]-v)),high:e.max.map((v,k)=>Math.max(0,v-SOLID_HALF[k]))}),arm=ext(LO,HI),all=ext(0,model.n),slices=[];
  // How far the model reaches toward the aisle (+z) and how high it stands, in slices along the body, feet to head.
  for(let x=-1.75;x<1.75;x+=.25){let z=-Infinity,za=-Infinity,ya=-Infinity;for(let i=0;i<model.n;i++){const px=P[i*3];if(px<x||px>=x+.25)continue;z=Math.max(z,P[i*3+2]);if(i>=LO&&i<HI){za=Math.max(za,P[i*3+2]);ya=Math.max(ya,P[i*3+1]);}}
    slices.push({xFromM:+x.toFixed(2),xToM:+(x+.25).toFixed(2),wholeModelReachTowardTheAisleM:+z.toFixed(4),armReachTowardTheAisleM:za>-Infinity?+za.toFixed(4):null,armTopAboveTheFloorM:ya>-Infinity?+(ya-FLOOR).toFixed(4):null});}
  return {layoutSolidHalfSizeM:SOLID_HALF,armBoxM:arm,wholeModelBoxM:all,armPastTheLayoutSolidM:past(arm),wholeModelPastTheLayoutSolidM:past(all),armTopAboveTheFloorM:arm.max[1]-FLOOR,slicesAlongTheBody:slices};}
// Picture cells at the two recorded cameras: nearest surface of the whole model, and whether it is seen from outside.
function cells(model,all){const {P}=model,out={};
  for(const fr of measurements.frames){const c=fr.cameraMatrix,p=fr.projection,w=fr.worldMatrix,mul=(a,b)=>{const r=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[j*4+i]+=a[k*4+i]*b[j*4+k];return r;};
    const v=[c[0],c[4],c[8],0,c[1],c[5],c[9],0,c[2],c[6],c[10],0,-(c[0]*c[12]+c[1]*c[13]+c[2]*c[14]),-(c[4]*c[12]+c[5]*c[13]+c[6]*c[14]),-(c[8]*c[12]+c[9]*c[13]+c[10]*c[14]),1];
    const M=mul(p,mul(v,w)),zb=new Float32Array(W*H).fill(Infinity),who=new Int32Array(W*H).fill(-1),facing=new Uint8Array(W*H);
    all.forEach((f,fi)=>{const S=[];for(const q of f.v){const cw=M[3]*q[0]+M[7]*q[1]+M[11]*q[2]+M[15];if(cw<=1e-6)return;S.push((M[0]*q[0]+M[4]*q[1]+M[8]*q[2]+M[12])/cw,(M[1]*q[0]+M[5]*q[1]+M[9]*q[2]+M[13])/cw,(M[2]*q[0]+M[6]*q[1]+M[10]*q[2]+M[14])/cw);}
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=S,A=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(A)<1e-12)return;
      const X=q=>(q+1)*W/2,Y=q=>(1-q)*H/2,x0=Math.max(0,Math.floor(Math.min(X(ax),X(bx),X(cx)))),x1=Math.min(W-1,Math.ceil(Math.max(X(ax),X(bx),X(cx)))),y0=Math.max(0,Math.floor(Math.min(Y(ay),Y(by),Y(cy)))),y1=Math.min(H-1,Math.ceil(Math.max(Y(ay),Y(by),Y(cy))));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=(x+.5)/W*2-1,py=1-(y+.5)/H*2,u=((bx-px)*(cy-py)-(cx-px)*(by-py))/A,q=((cx-px)*(ay-py)-(ax-px)*(cy-py))/A,r=1-u-q;if(u<0||q<0||r<0)continue;
        const z=u*az+q*bz+r*cz,i=y*W+x;if(z<zb[i]){zb[i]=z;who[i]=fi;facing[i]=A>0?1:0;}}});
    const r={modelCells:0,armSeenFromOutside:0,armSeenFromInside:0,handSeenFromOutside:0,restOfModelSeenFromOutside:0,restOfModelSeenFromInside:0};let box=[W,H,-1,-1];
    for(let i=0;i<W*H;i++){if(who[i]<0)continue;r.modelCells++;const f=all[who[i]];r[(f.arm?'arm':'restOfModel')+'SeenFrom'+(facing[i]?'Outside':'Inside')]++;
      if(f.arm&&HAND.includes(f.part)){r.handSeenFromOutside+=facing[i];const x=i%W,y=(i-x)/W;box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)];}}
    r.handBoxCells=box[2]<0?null:{left:box[0],top:box[1],wide:box[2]-box[0]+1,high:box[3]-box[1]+1};out[fr.view]=r;}
  return out;}
const fb=faces(before,()=>'arm with the raised fist'),fa=faces(after,partAfter);
let differing=0,outside=0;const allowed=new Uint8Array(after.raw.length);for(const a of [0,1])allowed.fill(1,after.base(a)+12*LO,after.base(a)+12*HI);
for(let i=0;i<after.raw.length;i++)if(after.raw[i]!==before.raw[i]){differing++;if(!allowed[i])outside++;}
const result={what:'The arm on the aisle side of the fallen figure, corners 10410 to 11279 (290 triangles). Before is the repaired mesh with the raised fist; after is the open hand candidate. Checked by code; no picture was made; not a walk.',
  files:{before:{sha256:before.sha256,bytes:before.bytes},after:{sha256:after.sha256,bytes:after.bytes}},
  betweenTheTwo:{bytesDiffering:differing,bytesDifferingOutsidePositionsAndNormalsOfTheArm:outside,jsonPartIdentical:before.json.equals(after.json)},
  topology:{before:topology(fb),after:topology(fa)},crossings:{before:crossings(fb),after:crossings(fa)},
  floorAndBodyContact:{before:contact(fb),after:contact(fa)},envelope:{before:envelope(before),after:envelope(after)},
  cellsAtTheRecordedCameras:{note:'960 by 540 cells, drawn by code from the model alone with both sides, nearest surface kept. Hands, torch and room are not in this count. Numbers only.',before:cells(before,fb),after:cells(after,fa)}};
fs.writeFileSync(process.argv[4]||here('geometry-check.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
const t=result.topology.after;console.log(JSON.stringify({between:result.betweenTheTwo,whole:t.wholeArm,hand:t.handOnly,forearm:t.forearmOnly,pieces:t.pieces,against:t.facesWoundAgainstTheirStoredNormals,folds:t.folds,degenerate:t.triangles,
  crossBefore:result.crossings.before,crossAfter:result.crossings.after,contact:result.floorAndBodyContact.after,cells:result.cellsAtTheRecordedCameras,
  env:{armPast:[result.envelope.before.armPastTheLayoutSolidM,result.envelope.after.armPastTheLayoutSolidM],top:[result.envelope.before.armTopAboveTheFloorM,result.envelope.after.armTopAboveTheFloorM]}},null,1));

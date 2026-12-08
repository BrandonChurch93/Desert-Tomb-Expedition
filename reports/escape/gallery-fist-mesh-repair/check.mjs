// Geometry checks of the under hand, before (the Status 241 trial) and after (the repair candidate), by code only.
// No picture is made or opened. The counts at the two cameras are made by projecting the model's triangles with the
// camera, projection and world matrices recorded in Status 241; they are counts of picture cells, not a render.
// Run: node check.mjs [candidate.glb] [result.json]
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const here=p=>new URL(p,import.meta.url).pathname,sha=b=>createHash('sha256').update(b).digest('hex');
const LO=10410,HI=11280,W=960,H=540;
const frame={elbow:[.22,.33],along:[.423,-.906],across:[.906,.423]};
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function load(file){const b=fs.readFileSync(file),at=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,at)),bin=b.subarray(at+8);
  const base=i=>j.bufferViews[j.accessors[i].bufferView].byteOffset||0,n=j.accessors[0].count,P=new Float32Array(n*3),N=new Float32Array(n*3);
  for(let i=0;i<n*3;i++){P[i]=bin.readFloatLE(base(0)+4*i);N[i]=bin.readFloatLE(base(1)+4*i);}
  return {P,N,n,sha256:sha(b),bytes:b.length,raw:bin,base};}
const earliest=load(here('../gallery-wrist-status239/wrist-trial.glb')).P;
const inHand=i=>earliest[i*3+2]<.14;                      // as in the recipes: the old wrist and hand corners
const kind=t=>{const n=[0,1,2].filter(k=>inHand(t+k)).length;return n===3?'hand':n?'forearm':'upper';};
const measurements=JSON.parse(fs.readFileSync(here('../gallery-fist-status241/measurements.json')));
function inspect(model){
  const {P,N}=model,pt=i=>[P[i*3],P[i*3+1],P[i*3+2]],key=i=>pt(i).map(v=>v.toFixed(6)).join();
  const local=p=>{const dx=p[0]-frame.elbow[0],dz=p[2]-frame.elbow[1];return [dx*frame.along[0]+dz*frame.along[1],dx*frame.across[0]+dz*frame.across[1],p[1]];};
  const faces=[];
  for(let t=LO;t<HI;t+=3){const v=[pt(t),pt(t+1),pt(t+2)],n=cross(sub(v[1],v[0]),sub(v[2],v[0])),area=Math.hypot(...n)/2,k=[key(t),key(t+1),key(t+2)];
    faces.push({t,kind:kind(t),v,k,n,area,degenerate:area<1e-10||k[0]===k[1]||k[1]===k[2]||k[0]===k[2]});}
  const live=faces.filter(f=>!f.degenerate),hand=live.filter(f=>f.kind==='hand');
  // Edges of the whole under arm. An edge is right when exactly two faces share it and run along it in opposite ways.
  const E=new Map();
  for(const f of live)for(let e=0;e<3;e++){const p=f.k[e],q=f.k[(e+1)%3],id=p<q?p+'|'+q:q+'|'+p;if(!E.has(id))E.set(id,[]);E.get(id).push({f,forward:p<q,ends:[f.v[e],f.v[(e+1)%3]]});}
  const tally=pick=>{const r={edges:0,sharedRightly:0,inconsistent:0,open:0,sharedByMoreThanTwo:0};
    for(const u of E.values()){if(!pick(u))continue;r.edges++;if(u.length===1)r.open++;else if(u.length>2)r.sharedByMoreThanTwo++;else if(u[0].forward!==u[1].forward)r.sharedRightly++;else r.inconsistent++;}return r;};
  const touchesHand=u=>u.some(x=>x.f.kind==='hand');
  // Openings: open edges of the hand, gathered into loops. One that lies wholly at the wrist ring is the wrist.
  const open=[...E.values()].filter(u=>u.length===1&&touchesHand(u)),atWrist=u=>u[0].ends.every(p=>local(p)[0]<.4955);
  const loops=(()=>{const adj=new Map(),seen=new Set(),out=[];
    open.forEach((u,i)=>u[0].ends.forEach(p=>{const k=p.map(v=>v.toFixed(6)).join();adj.set(k,(adj.get(k)||[]).concat(i));}));
    open.forEach((u,i)=>{if(seen.has(i))return;const stack=[i],group=[];seen.add(i);
      while(stack.length){const c=stack.pop();group.push(c);for(const p of open[c][0].ends)for(const o of adj.get(p.map(v=>v.toFixed(6)).join()))if(!seen.has(o)){seen.add(o);stack.push(o);}}
      out.push({edges:group.length,whollyAtTheWristRing:group.every(c=>atWrist(open[c]))});});return out;})();
  // The forearm's eight wrist edges: is each closed by a hand face running the other way?
  const wristEdges=[...E.values()].filter(u=>u.some(x=>x.f.kind==='forearm')&&u[0].ends.every(p=>local(p)[0]<.4955&&local(p)[0]>.4940));
  const wristClosed=wristEdges.filter(u=>u.length===2&&u.some(x=>x.f.kind==='hand')&&u[0].forward!==u[1].forward).length;
  // Bodies: hand faces that share corners. A closed, outward body has no open or inconsistent edge and a positive volume.
  const parent=new Map(),find=x=>{while(parent.get(x)!==x){parent.set(x,parent.get(parent.get(x)));x=parent.get(x);}return x;};
  for(const f of live.filter(f=>f.kind!=='upper'))for(const k of f.k){if(!parent.has(k))parent.set(k,k);parent.set(find(k),find(f.k[0]));}
  const groups=new Map();for(const f of live.filter(f=>f.kind!=='upper')){const g=find(f.k[0]);groups.set(g,(groups.get(g)||[]).concat(f));}
  const bodies=[...groups.values()].map(g=>{const set=new Set(g),own=u=>u.some(x=>set.has(x.f)),t=tally(own),closed=t.open===0&&t.inconsistent===0&&t.sharedByMoreThanTwo===0;
    return {handFaces:g.filter(f=>f.kind==='hand').length,forearmFaces:g.filter(f=>f.kind==='forearm').length,openEdges:t.open,inconsistentEdges:t.inconsistent,
      joinedToTheForearm:g.some(f=>f.kind==='hand')&&g.some(f=>f.kind==='forearm'),closedOnItself:closed&&g.every(f=>f.kind==='hand'),
      volumeCm3:closed&&g.every(f=>f.kind==='hand')?g.reduce((s,f)=>s+dot(f.v[0],cross(f.v[1],f.v[2])),0)/6*1e6:null};}).sort((a,b)=>b.handFaces-a.handFaces);
  // Degenerate triangles: is each one buried inside the hand? Rays to four sides must each cross the hand's faces an odd number of times.
  const crossings=(o,d)=>{let n=0;for(const f of hand){const e1=sub(f.v[1],f.v[0]),e2=sub(f.v[2],f.v[0]),h=cross(d,e2),a=dot(e1,h);if(Math.abs(a)<1e-14)continue;
    const s=sub(o,f.v[0]),u=dot(s,h)/a;if(u<0||u>1)continue;const q=cross(s,e1),v=dot(d,q)/a;if(v<0||u+v>1)continue;if(dot(e2,q)/a>1e-9)n++;}return n;};
  const dirs=[[.31,.93,.19],[-.27,-.95,.14],[.83,.21,.52],[-.88,.17,-.44]];
  const degenerate=faces.filter(f=>f.degenerate&&f.kind==='hand'),buried=degenerate.filter(f=>dirs.every(d=>crossings(f.v[0],d)%2===1)).length;
  // Folds: the angle between the two faces at each rightly shared hand edge. A face folded back on its neighbour (near 180) would be a stray sliver.
  const turns=[...E.values()].filter(u=>u.length===2&&touchesHand(u)&&u[0].forward!==u[1].forward).map(u=>Math.acos(Math.max(-1,Math.min(1,dot(u[0].f.n,u[1].f.n)/(2*u[0].f.area*2*u[1].f.area))))*180/Math.PI);
  const thinnest=Math.min(...hand.map(f=>2*f.area/Math.max(Math.hypot(...sub(f.v[1],f.v[0])),Math.hypot(...sub(f.v[2],f.v[1])),Math.hypot(...sub(f.v[0],f.v[2])))));
  // Stored normals against the way each face is wound.
  const against=hand.filter(f=>{const m=[0,1,2].map(d=>N[f.t*3+d]+N[f.t*3+3+d]+N[f.t*3+6+d]);return dot(f.n,m)<=0;}).length;
  const q=hand.flatMap(f=>f.v.map(local)),span=d=>[Math.min(...q.map(v=>v[d])),Math.max(...q.map(v=>v[d]))];
  const wristPts=[...new Map(live.filter(f=>f.kind==='forearm').flatMap(f=>[0,1,2].filter(k=>inHand(f.t+k)).map(k=>[f.k[k],local(f.v[k])]))).values()];
  const ext=(lo,hi)=>{const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(let i=lo;i<hi;i++)for(let d=0;d<3;d++){mn[d]=Math.min(mn[d],P[i*3+d]);mx[d]=Math.max(mx[d],P[i*3+d]);}return {min:mn,max:mx};};
  return {sha256:model.sha256,bytes:model.bytes,
    handTriangles:{withArea:hand.length,degenerate:degenerate.length},
    inconsistentEdges:{onTheHand:tally(touchesHand).inconsistent,restOfTheUnderArm:tally(u=>!touchesHand(u)).inconsistent},
    openings:{openEdgesOnTheHand:open.length,loops,atTheWrist:open.filter(atWrist).length,unintendedAwayFromTheWrist:open.filter(u=>!atWrist(u)).length,
      forearmWristEdges:wristEdges.length,forearmWristEdgesClosedByAHandFace:wristClosed},
    degenerateTriangles:{onTheHand:degenerate.length,buriedInsideTheHand:buried,exterior:degenerate.length-buried},
    edgesSharedByMoreThanTwoFaces:tally(touchesHand).sharedByMoreThanTwo,handEdges:tally(touchesHand),
    restOfTheUnderArmEdges:tally(u=>!touchesHand(u)),
    bodies,handFacesWoundAgainstTheirStoredNormals:against,
    folds:{sharpestTurnBetweenNeighbouringFacesDeg:Math.max(...turns),edgesTurningMoreThan120Deg:turns.filter(a=>a>120).length,thinnestHandTriangleMm:thinnest*1000},
    wrist:{points:wristPts.length,middleM:{across:(Math.min(...wristPts.map(p=>p[1]))+Math.max(...wristPts.map(p=>p[1])))/2,height:(Math.min(...wristPts.map(p=>p[2]))+Math.max(...wristPts.map(p=>p[2])))/2},
      sizeM:{across:Math.max(...wristPts.map(p=>p[1]))-Math.min(...wristPts.map(p=>p[1])),height:Math.max(...wristPts.map(p=>p[2]))-Math.min(...wristPts.map(p=>p[2]))},alongM:wristPts[0][0]},
    handSpanM:{along:span(0),across:span(1),height:span(2)},underArmExtentM:ext(LO,HI),wholeModelExtentM:ext(0,model.n)};
}
// Picture cells at the two recorded cameras where the nearest surface of the whole model is a face of the hand seen
// from its inside. Such a face is not drawn (the material has one side), so whatever lies behind shows through.
function cells(model){
  const {P}=model,out={};
  measurements.frames.forEach(fr=>{
    const c=fr.cameraMatrix,p=fr.projection,w=fr.worldMatrix,mul=(a,b)=>{const r=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[j*4+i]+=a[k*4+i]*b[j*4+k];return r;};
    // The camera matrix is a turn and a move; its inverse is the turn back and the move back.
    const v=[c[0],c[4],c[8],0,c[1],c[5],c[9],0,c[2],c[6],c[10],0,-(c[0]*c[12]+c[1]*c[13]+c[2]*c[14]),-(c[4]*c[12]+c[5]*c[13]+c[6]*c[14]),-(c[8]*c[12]+c[9]*c[13]+c[10]*c[14]),1];
    const M=mul(p,mul(v,w)),zb=new Float32Array(W*H).fill(Infinity),who=new Int32Array(W*H).fill(-1),facing=new Uint8Array(W*H);
    for(let t=0;t<model.n;t+=3){const S=[];let ok=true;
      for(let k=0;k<3;k++){const x=P[(t+k)*3],y=P[(t+k)*3+1],z=P[(t+k)*3+2],cw=M[3]*x+M[7]*y+M[11]*z+M[15];if(cw<=1e-6){ok=false;break;}
        S.push((M[0]*x+M[4]*y+M[8]*z+M[12])/cw,(M[1]*x+M[5]*y+M[9]*z+M[13])/cw,(M[2]*x+M[6]*y+M[10]*z+M[14])/cw);}
      if(!ok)continue;const [ax,ay,az,bx,by,bz,cx,cy,cz]=S,A=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(A)<1e-12)continue;
      const X=q=>(q+1)*W/2,Y=q=>(1-q)*H/2,x0=Math.max(0,Math.floor(Math.min(X(ax),X(bx),X(cx)))),x1=Math.min(W-1,Math.ceil(Math.max(X(ax),X(bx),X(cx)))),
        y0=Math.max(0,Math.floor(Math.min(Y(ay),Y(by),Y(cy)))),y1=Math.min(H-1,Math.ceil(Math.max(Y(ay),Y(by),Y(cy))));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=(x+.5)/W*2-1,py=1-(y+.5)/H*2;
        const u=((bx-px)*(cy-py)-(cx-px)*(by-py))/A,q=((cx-px)*(ay-py)-(ax-px)*(cy-py))/A,r=1-u-q;if(u<0||q<0||r<0)continue;
        const z=u*az+q*bz+r*cz,i=y*W+x;if(z<zb[i]){zb[i]=z;who[i]=t;facing[i]=A>0?1:0;}}}
    const r={handSeenFromOutside:0,handSeenFromInside:0,restOfModelSeenFromOutside:0,restOfModelSeenFromInside:0};
    for(let i=0;i<W*H;i++){if(who[i]<0)continue;const h=who[i]>=LO&&who[i]<HI&&kind(who[i])==='hand';r[(h?'hand':'restOfModel')+'SeenFrom'+(facing[i]?'Outside':'Inside')]++;}
    out[fr.view]=r;});
  return out;
}
const before=load(here('../gallery-fist-status241/fist-trial.glb')),after=load(process.argv[2]||here('fist-repair.glb'));
// What may differ between the two: positions and normals of the old hand triangles, and nothing else.
let differing=0,outside=0;const allowed=new Uint8Array(after.raw.length);
for(let t=LO;t<HI;t+=3)if(kind(t)==='hand')for(const a of [0,1])allowed.fill(1,after.base(a)+12*t,after.base(a)+12*t+36);
for(let i=0;i<after.raw.length;i++)if(after.raw[i]!==before.raw[i]){differing++;if(!allowed[i])outside++;}
let forearmSame=0,forearmCorners=0;
for(let t=LO;t<HI;t+=3)if(kind(t)==='forearm')for(let k=0;k<3;k++){forearmCorners++;let same=true;for(let d=0;d<3;d++)if(before.P[(t+k)*3+d]!==after.P[(t+k)*3+d]||before.N[(t+k)*3+d]!==after.N[(t+k)*3+d])same=false;if(same)forearmSame++;}
const result={what:'The old wrist and hand triangles of the under arm (corners 10410 to 11279 whose Status 239 z is under 0.14) and the 16 forearm triangles that end at the wrist. Before is the Status 241 trial; after is the repair candidate. Checked by code; no picture was made.',
  before:inspect(before),after:inspect(after),
  betweenTheTwo:{bytesDiffering:differing,bytesDifferingOutsideTheOldHandTriangles:outside,forearmCorners,forearmCornersWithTheSamePlaceAndNormal:forearmSame},
  cellsAtTheRecordedCameras:{note:'960 by 540 cells. Whole model drawn by code with both sides, nearest surface kept. A hand cell seen from inside marks a gap. Hands, torch and room are not in this count.',before:cells(before),after:cells(after)}};
const target=process.argv[3]||here('geometry-check.json');fs.writeFileSync(target,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
const brief=m=>({inconsistent:m.inconsistentEdges,openings:m.openings,degenerate:m.degenerateTriangles,folds:m.folds,moreThanTwo:m.edgesSharedByMoreThanTwoFaces,bodies:m.bodies,against:m.handFacesWoundAgainstTheirStoredNormals,wrist:m.wrist,span:m.handSpanM});
console.log(JSON.stringify({before:brief(result.before),after:brief(result.after),between:result.betweenTheTwo,cells:result.cellsAtTheRecordedCameras},null,1));

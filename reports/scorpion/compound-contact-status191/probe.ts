// Isolated world-space collision trial. This is not imported by the game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {ScorpionRig} from 'game/creatures/scorpion';
import {resolveScorpionPartName} from 'game/creatures/scorpionLoader';
import {BlockoutScene} from 'game/scenes/blockout';
import {buildLayoutColliders, floorHeightAt} from 'game/scenes/colliders';
import {createInitialMechanismState, resetScorpionAfterSetBack, stepMechanisms} from 'game/scenes/mechanisms';
import config from 'game/../config/showcase.json';

type P=[number,number]; type V=[number,number,number]; type Path=[P,P];
type Bounds=[number,number,number,number]; type Shape={part:string,p:P[],bb:Bounds};
const [fixtureFile,modelFile]=process.argv.slice(2);
const f=JSON.parse(readFileSync(fixtureFile,'utf8')), glb=readFileSync(modelFile);
const hash=(x:any)=>createHash('sha256').update(x).digest('hex');
assert.equal(hash(glb),f.glbSha256); assert.equal(config.seed,f.seed);
const model=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
const geos=new Map<string,THREE.BufferGeometry>();
model.scene.traverse(o=>{if(o instanceof THREE.Mesh) geos.set(o.name,o.geometry);});
const rig=new ScorpionRig(f.seed,f.tickHz),meshes:THREE.Mesh[]=[];
rig.root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const k=resolveScorpionPartName(o.name);if(!k)return;
  assert(geos.has(k),k);o.geometry=geos.get(k)!;meshes.push(o);});
assert.equal(geos.size,20);assert.equal(meshes.length,34);
const radius=config.walk.bodyWidthM/2, height=config.walk.eyeHeightM, floor=floorHeightAt(f.fight[0],f.fight[2]);
assert.equal(radius,f.radius);assert.deepEqual([floor+.15,floor+height],f.heightBand);
const [lo,hi]=f.heightBand, eps=1e-9, r=(x:number)=>Number(x.toFixed(5)), roundP=(p:P)=>p.map(r);
const fixturePaths=f.queries as Record<string,Path>,dc=(v:V):P=>[v[0],v[2]];
const noop=()=>{}, stub=new Proxy({}, {get:()=>noop});
const ctx={refs:{scorpionMesh:rig.bodyGroup},simTimeS:0,rampUnit:stub,pillarsUnit:stub,treasuryUnit:stub,
  bridgeUnit:{breakableDeck:{setDeployed:noop,planks:[]},blades:[],setFiresLit:noop},keyroomUnit:stub,mechanismsSync:noop,
  galleryUnit:stub,burialUnit:stub,escapeUnit:stub,colliders:[],messageSprites:new Map()};
const m=createInitialMechanismState(f.seed);
function sync(){BlockoutScene.prototype.syncFromMechanisms.call(ctx,m,[]);rig.root.updateWorldMatrix(true,true);}

function clip(poly:V[],y:number,above:boolean){const out:V[]=[];if(!poly.length)return out;
  let a=poly.at(-1)!;for(const b of poly){const i=above?a[1]>=y:a[1]<=y,j=above?b[1]>=y:b[1]<=y;
    if(i!==j){const t=(y-a[1])/(b[1]-a[1]);out.push([a[0]+t*(b[0]-a[0]),y,a[2]+t*(b[2]-a[2])]);}
    if(j)out.push(b);a=b;}return out;}
const cross=(a:P,b:P,c:P)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function hull(points:P[]):P[]{const s=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).filter((p,i,a)=>!i||p[0]!==a[i-1][0]||p[1]!==a[i-1][1]);
  if(s.length<3)return s;const half=(a:P[])=>{const h:P[]=[];for(const p of a){while(h.length>1&&cross(h[h.length-2],h.at(-1)!,p)<=0)h.pop();h.push(p);}h.pop();return h;};
  return [...half(s),...half([...s].reverse())];}
function shape(part:string,p:P[]):Shape{let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
  for(const [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z);}return {part,p,bb:[a,b,c,d]};}
function measurePose(){
  const exact:Shape[]=[],compound:Shape[]=[];let total=0;
  for(const o of meshes){const geom=o.geometry,pos=geom.getAttribute('position'),index=geom.getIndex(),vs:V[]=[],all:P[]=[];
    for(let i=0;i<pos.count;i++)vs.push(new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).toArray() as V);
    const vertex=(i:number)=>vs[index?index.getX(i):i],end=index?index.count:pos.count;
    for(let i=0;i<end;i+=3){total++;const clipped=clip(clip([vertex(i),vertex(i+1),vertex(i+2)],lo,true),hi,false);
      if(clipped.length){const p=clipped.map(dc);exact.push(shape(o.name,p));all.push(...p);}}
    if(all.length)compound.push(shape(o.name,hull(all)));}
  return {exact,compound,total};}
function pointSegment(p:P,a:P,b:P){const x=b[0]-a[0],z=b[1]-a[1],s=x*x+z*z;
  const u=s?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/s)):0;return Math.hypot(p[0]-a[0]-u*x,p[1]-a[1]-u*z);}
function inside(p:P,h:P[]){if(h.length<3)return false;let lo=Infinity,hi=-Infinity,area=0;
  for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length],v=cross(a,b,p);lo=Math.min(lo,v);hi=Math.max(hi,v);area+=cross(h[0],a,b);}
  return Math.abs(area)>1e-14&&(hi<=1e-13||lo>=-1e-13);}
function segmentDistance([a,b]:Path,p:P[]){if(inside(a,p)||inside(b,p))return 0;let d=Infinity;
  for(let i=0;i<p.length;i++){const c=p[i],e=p[(i+1)%p.length];
    if(cross(a,b,c)*cross(a,b,e)<0&&cross(c,e,a)*cross(c,e,b)<0)return 0;
    d=Math.min(d,pointSegment(a,c,e),pointSegment(b,c,e),pointSegment(c,a,b),pointSegment(e,a,b));}return d;}
function nearest(path:Path,shapes:Shape[]){const [[x,z],[u,v]]=path, xmin=Math.min(x,u),zmin=Math.min(z,v),xmax=Math.max(x,u),zmax=Math.max(z,v);
  let distance=Infinity,part:string|null=null;for(const s of shapes){const [a,b,c,d]=s.bb;
    if(Math.hypot(Math.max(0,a-xmax,xmin-c),Math.max(0,b-zmax,zmin-d))>=distance)continue;
    const q=segmentDistance(path,s.p);if(q<distance){distance=q;part=s.part;}if(!q)break;}return {gap:distance-radius,part};}
const point=(p:P):Path=>[p,p],mix=(a:P,b:P,t:number):P=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function stop([a,b]:Path,shapes:Shape[]){if(nearest([a,b],shapes).gap>eps)return null;
  if(nearest(point(a),shapes).gap<=eps)return {at:a,travelM:0};
  let l=0,h=1;for(let i=0;i<32;i++){const t=(l+h)/2;if(nearest([a,mix(a,b,t)],shapes).gap<=eps)h=t;else l=t;}
  return {at:mix(a,b,h),travelM:h*Math.hypot(b[0]-a[0],b[1]-a[1])};}
const unit=shape('square',[[-1,-1],[1,-1],[1,1],[-1,1]]);
assert.equal(segmentDistance([[-2,0],[2,0]],unit.p),0);assert.equal(segmentDistance(point([2,0]),unit.p),1);
assert(Math.abs(stop([[-2,0],[2,0]],[unit])!.at[0]+1+radius)<1e-7);
assert.equal(stop([[-2,2],[2,2]],[unit]),null);assert.equal(hull([...unit.p,[0,0],[1,0]]).length,4);
assert.equal(segmentDistance(point([2,0]),[[1,0],[1,0],[1,0]]),1);

// Keep the room in the clear-space check: mirror the production resolver's height, yaw and box extents.
const architecture:Shape[]=[],layout=buildLayoutColliders();
const box=layout.filter(c=>c.areaId==='7'&&c.name==='Giant scorpion');assert.equal(box.length,1);assert.deepEqual(box[0].centre,f.rest);
for(const c of layout){if(c===box[0]||!c.active||!['wall','obstacle'].includes(c.category)||
    c.centre[1]+c.size[1]/2<lo||c.centre[1]-c.size[1]/2>hi)continue;
  const turn=c.canyonDrawnYaw?-c.turnYRad:c.turnYRad,co=Math.cos(turn),si=Math.sin(turn);
  const p:P[]=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const x=i*c.size[0]/2,z=j*c.size[2]/2;
    return [c.centre[0]+co*x-si*z,c.centre[2]+si*x+co*z];});architecture.push(shape(c.name,p));}
function compare(path:Path,data:ReturnType<typeof measurePose>){const q=nearest(path,data.compound),e=nearest(path,data.exact),room=nearest(path,architecture);
  assert(q.gap<=e.gap+1e-7);return {hullGapM:r(q.gap),meshGapM:r(e.gap),hullPart:q.part,meshPart:e.part,
  hullBlocked:q.gap<=eps,meshBlocked:e.gap<=eps,roomGapM:r(room.gap),roomPart:room.part};}
function first(path:Path,data:ReturnType<typeof measurePose>){const h=stop(path,data.compound),e=stop(path,data.exact);
  return {hull:h&&{at:roundP(h.at),travelM:r(h.travelM),part:nearest(point(h.at),data.compound).part},
    mesh:e&&{at:roundP(e.at),travelM:r(e.travelM),part:nearest(point(e.at),data.exact).part},
    hullStopsEarlyM:h&&e?r(e.travelM-h.travelM):null,
    realGapAtHullStopM:h?r(nearest(point(h.at),data.exact).gap):null,
    roomGapToHullStopM:r(nearest([path[0],h?h.at:path[1]],architecture).gap)};}
const centre=dc(f.fight),paths:Record<string,Path>={};
for(const key of ['front','rear','left','right']){
  const p=fixturePaths[key][0], dx=p[0]-centre[0],dz=p[1]-centre[1],scale=(dx?2.45:3.0)/Math.hypot(dx,dz);
  paths[key]=[[centre[0]+scale*dx,centre[1]+scale*dz],centre];}
for(const key of ['leftLane','rightLane']){const [a,b]=fixturePaths[key];paths[key+'In']=[b,a];paths[key+'Out']=[a,b];}
const diagonalIn:Path=[fixturePaths.leftLane[1],fixturePaths.rightLane[0]];
paths.diagonal=diagonalIn;
const fingerprint=(s:Shape[])=>hash(JSON.stringify(s.map(x=>[x.part,x.p])));
const stats=(p:ReturnType<typeof measurePose>)=>({modelTriangles:p.total,trianglesInBand:p.exact.length,shapes:p.compound.length,
  hullVertices:p.compound.reduce((a,b)=>a+b.p.length,0),parts:p.compound.map(s=>({name:s.part,vertices:s.p.length}))});
const stateAreas=(data:ReturnType<typeof measurePose>)=>m.scorpionDefeated?[]:data.compound;
assert.deepEqual(m.scorpionPosition,f.rest);sync();const rest=measurePose(),restHash=fingerprint(rest.compound);
stepMechanisms(m,1/f.tickHz,1/f.tickHz,[0,floor,f.triggerZ],false,false);
assert(m.scorpionEmerged&&!m.scorpionDefeated);assert.deepEqual(m.scorpionPosition,f.fight);sync();
const emerged=measurePose();
const stopAndLane=Object.fromEntries(Object.entries(fixturePaths).map(([k,p])=>[k,compare(p,emerged)]));
for(const [k,q] of Object.entries(stopAndLane))assert(Math.abs(q.meshGapM-f.baselineGaps[k])<.000011,k);
const firstContact=Object.fromEntries(Object.entries(paths).map(([k,p])=>[k,first(p,emerged)]));
for(const key of ['leftLaneIn','leftLaneOut'])assert(!firstContact[key].mesh&&!firstContact[key].hull&&firstContact[key].roomGapToHullStopM>0);
for(const key of ['rightLaneIn','rightLaneOut'])assert(firstContact[key].mesh&&firstContact[key].hull);

const centreLine:Path=[[0,fixturePaths.leftLane[1][1]],[0,fixturePaths.leftLane[0][1]]];
assert(stop(centreLine,stateAreas(emerged)));
// Fixture the defeated state only; no strike simulation, controls, or kill credit claimed.
m.scorpionDefeated=true;m.scorpionHitsTaken=m.scorpionHitsRequired;sync();const defeated=stateAreas(emerged);
const afterDefeat={activeShapes:defeated.length,centreRouteBlocked:!!stop(centreLine,defeated),
  roomGapM:r(nearest(centreLine,architecture).gap),tiltRad:r(rig.bodyGroup.rotation.z)};
assert.equal(defeated.length,0);assert(!afterDefeat.centreRouteBlocked&&afterDefeat.roomGapM>0);
resetScorpionAfterSetBack(m);sync();const reset=measurePose(),resetShapes=stateAreas(reset);
const afterReset={centre:m.scorpionPosition,activeShapes:resetShapes.length,sameShapeCoordinates:fingerprint(resetShapes)===restHash,
  restCentreOccupied:nearest(point(dc(f.rest)),resetShapes).gap<=eps,fightCentreClearanceM:r(nearest(point(centre),resetShapes).gap),
  hits:m.scorpionHitsTaken,emerged:m.scorpionEmerged,defeated:m.scorpionDefeated};
assert(afterReset.sameShapeCoordinates&&afterReset.restCentreOccupied&&afterReset.fightCentreClearanceM>0);
assert(!m.scorpionEmerged&&!m.scorpionDefeated&&m.scorpionHitsTaken===0);
// Two new frozen joint samples, anchored at the fight position by the same scene sync. Not a game walk.
stepMechanisms(m,1/f.tickHz,1/f.tickHz,[0,floor,f.triggerZ],false,false);assert.deepEqual(m.scorpionPosition,f.fight);
rig.setAction({action:'strike',strikeVariant:1});const jointSamples:any[]=[];
for(let tick=1;tick<=24;tick++){rig.step();if(tick!==12&&tick!==24)continue;sync();const data=measurePose();
  jointSamples.push({tick,bodyPosition:rig.bodyGroup.position.toArray().map(r),yawDeg:r(rig.bodyGroup.rotation.y*180/Math.PI),
    shapeFingerprint:fingerprint(data.compound),queries:Object.fromEntries(Object.entries(fixturePaths).map(([k,p])=>[k,compare(p,data)]))});}
assert.notEqual(jointSamples[0].shapeFingerprint,jointSamples[1].shapeFingerprint);
const toleranceM=.02, allQ=[...Object.values(stopAndLane),...jointSamples.flatMap(j=>Object.values(j.queries))] as ReturnType<typeof compare>[];
const sampledMismatches=allQ.filter(x=>x.hullBlocked!==x.meshBlocked).length;
const fullRouteDisagreements=Object.values(firstContact).filter(x=>!!x.hull!==!!x.mesh).length;
const maxEarlyM=Math.max(...Object.values(firstContact).map(x=>x.hullStopsEarlyM??0));
const maxStopSurfaceGapM=Math.max(...Object.values(firstContact).map(x=>x.realGapAtHullStopM??0));
console.log(JSON.stringify({version:1,gameplayVerified:false,seed:f.seed,glbSha256:f.glbSha256,canonicalMeshes:geos.size,
  placedMeshes:meshes.length,floor,radius,height,band:[lo,hi],emergedStats:stats(emerged),paths,stopAndLane,firstContact,
  lifecycle:{restShapes:rest.compound.length,restFingerprint:restHash,afterDefeat,afterReset},jointSamples,
  evaluation:{toleranceM,sampledComparisons:allQ.length,sampledMismatches,fullRouteDisagreements,maxEarlyM,maxStopSurfaceGapM,
  passed:sampledMismatches===0&&fullRouteDisagreements===0&&maxEarlyM<=toleranceM&&maxStopSurfaceGapM<=toleranceM}},null,2));

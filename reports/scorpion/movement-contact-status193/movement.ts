// Fixed-pose movement experiment. Imported only by run.mjs, never by the game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {f,m,sync,measurePose,nearest,radius,height,floor,segmentDistance} from 'measured-geometry';
import {WalkSimulation} from 'game/walk/simulation';
import {liveNumbers,stepLiveTicks} from 'game/walk/live-step';
import {areaIdAtPosition,buildLayoutColliders} from 'game/scenes/colliders';
import {stepMechanisms} from 'game/scenes/mechanisms';
import config from 'game/../config/showcase.json';

type P=[number,number]; type S={part:string,p:P[],bb:number[]};
type Hit={t:number,n:P,part:string};
const old=JSON.parse(readFileSync(process.argv[4],'utf8')), numbers=liveNumbers(config);
assert(old.evaluation.passed && !old.gameplayVerified && f.glbSha256===old.glbSha256);
const round=(x:number)=>Number(x.toFixed(7)), pp=(a:P)=>a.map(round), len=(p:P)=>Math.hypot(...p);
const sub=(a:P,b:P):P=>[a[0]-b[0],a[1]-b[1]], dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1];
const along=(a:P,d:P,t:number):P=>[a[0]+d[0]*t,a[1]+d[1]*t];
const distance=(a:P,b:P)=>len(sub(a,b));
stepMechanisms(m,1/f.tickHz,1/f.tickHz,[0,floor,f.triggerZ],false,false);
assert(m.scorpionEmerged && !m.scorpionDefeated);assert.deepEqual(m.scorpionPosition,f.fight);
sync();const pose=measurePose(), shapes:S[]=pose.compound;
assert.equal(shapes.length,old.emergedStats.shapes);
assert.equal(shapes.reduce((a,s)=>a+s.p.length,0),old.emergedStats.hullVertices);
const layout=buildLayoutColliders(), room=layout.filter(c=>!(c.areaId==='7'&&c.name==='Giant scorpion'));
assert.equal(layout.length-room.length,1);
const tol=0.000002,touchBand=5e-7,backoff=1e-8;
function nearBox(a:P,b:P,bb:number[],r:number){return !(Math.max(a[0],b[0])+r<bb[0]||
  Math.min(a[0],b[0])-r>bb[2]||Math.max(a[1],b[1])+r<bb[1]||Math.min(a[1],b[1])-r>bb[3]);}

// Exact entry of a moving disk into each fixed convex outline expanded by disk radius:
// outward offset edges plus round corners. Ignore a contact when moving away or tangent.
function sweep(a:P,v:P,supported:Set<string>):Hit|null{
  const end=along(a,v,1),vv=dot(v,v);if(vv<1e-22)return null;
  let best:Hit|null=null;
  function offer(t:number,n:P,part:string){if(t < -1e-8 || t>1+1e-10 || dot(n,v)>=-1e-10)return;
    t=Math.min(1,Math.max(0,t));if(!best||t<best.t-1e-12)best={t,n,part};}
  for(const s of shapes){if(supported.has(s.part)||!nearBox(a,end,s.bb,radius+tol))continue;
    for(let i=0;i<s.p.length;i++){
      const b=s.p[i],c=s.p[(i+1)%s.p.length],e=sub(c,b),l=len(e),ab=sub(a,b);
      if(l>1e-12){const n:P=[e[1]/l,-e[0]/l],vel=dot(n,v);
        if(vel < -1e-10){const t=(radius-dot(ab,n))/vel, u=dot(sub(along(a,v,t),b),e)/(l*l);
          if(u>=0&&u<=1)offer(t,n,s.part);}}
      const k=dot(ab,v),disc=k*k-vv*(dot(ab,ab)-radius*radius);
      if(disc>=0){const t=(-k-Math.sqrt(disc))/vv,n=sub(along(a,v,t),b),h=len(n);
        if(h>0)offer(t,[n[0]/h,n[1]/h],s.part);}
    }
  }return best;
}
// Independent check against original triangle fragments near each actual path segment;
// this witness does not call sweep() and is not based on its chosen part or normal.
function meshPen(a:P,b:P){let depth=0;for(const s of pose.exact){if(!nearBox(a,b,s.bb,radius+tol))continue;
  depth=Math.max(depth,radius-segmentDistance([a,b],s.p));}return depth;}
type Support={part:string,n:P};
// Each part is convex; the closest surface point supplies a separating plane for the
// entire part. At a corner between different parts we need *both* planes, not the
// last normal returned by sweep. Solving on hulls never consults the triangle audit.
function supports(p:P):Support[]{
  const out:Support[]=[];
  for(const s of shapes){
    if(!nearBox(p,p,s.bb,radius+touchBand))continue;
    let best=Infinity,normal:P=[0,0],inside=s.p.length>=3;
    for(let i=0;i<s.p.length;i++){
      const a=s.p[i],b=s.p[(i+1)%s.p.length],e=sub(b,a),fromA=sub(p,a);
      if(e[0]*fromA[1]-e[1]*fromA[0]<0)inside=false;
      const e2=dot(e,e),t=e2?Math.min(1,Math.max(0,dot(fromA,e)/e2)):0;
      const delta=sub(p,along(a,e,t)),d=len(delta);
      if(d<best){best=d;if(d)normal=[delta[0]/d,delta[1]/d];}
    }
    assert(!inside && best>=radius-tol,'unexpected initial overlap in '+s.part);
    if(best<=radius+touchBand)out.push({part:s.part,n:normal});
  }
  return out;
}
// In two dimensions the nearest feasible vector is the input, its projection onto
// a single active boundary, or the origin. Check every candidate against every plane.
function feasibleMove(v:P,active:Support[]):P{
  const ok=(u:P)=>active.every(h=>dot(u,h.n)>=-1e-13);
  if(ok(v))return v;
  let best:P=[0,0],error=dot(v,v);
  for(const h of active){
    const u=along(v,h.n,-dot(v,h.n)),diff=sub(v,u),e=dot(diff,diff);
    if(ok(u)&&e<error){best=u;error=e;}
  }
  return best;
}
function slide(start:P,goal:P){let p=start,v=sub(goal,start),peak: string[]=[];
  const points:P[]=[start],hits:{at:P,n:P,part:string}[]=[];
  let limit=false;
  for(let i=0;i<10&&len(v)>1e-10;i++){
    const active=supports(p);
    if(active.length>peak.length)peak=active.map(h=>h.part);
    for(const h of active)if(dot(v,h.n)<-1e-10)hits.push({at:p,...h});
    const u=feasibleMove(v,active);
    if(len(u)<1e-10)break;
    const h=sweep(p,u,new Set(active.map(q=>q.part)));
    if(!h){p=along(p,u,1);points.push(p);break;}
    const contact=along(p,u,h.t);
    hits.push({at:contact,n:h.n,part:h.part});
    // Stop short along the incoming path. A push along one part's normal can put
    // the centre inside another part at a seam, even when that push is very small.
    p=along(p,u,Math.max(0,h.t-backoff/len(u)));points.push(p);
    v=[u[0]*(1-h.t),u[1]*(1-h.t)];
    limit=i===9&&len(v)>1e-10; // discard an unresolved remainder; never accept it
  }
  if(points.length===1)points.push(p); // audit the stationary holds, too
  return {p,points,hits,peak,limit};
}

function run(name:string,path:P[],fast:boolean,mode:'compound'|'room'='compound',release=false){
  const sim=new WalkSimulation(f.seed,f.tickHz),w=sim.state.walker,step=(fast?numbers.runSpeedMps:numbers.walkSpeedMps)/numbers.tickHz;
  Object.assign(w,{x:path[0][0],y:floor,z:path[0][1],eyeY:floor+height,yaw:0});
  Object.assign(sim.state,{areaId:areaIdAtPosition(w.x,w.z),unit:'gallery'});
  Object.assign(sim.state.mechanisms,{scorpionEmerged:true,scorpionPosition:[...f.fight]});
  const origin:P=[w.x,w.z];let ticks=0, contacts=0,roomContacts=0,first:any=null,minHull=Infinity,
    maxMeshPen=0,maxOverspeed=0,postTravel=0,stall=0,maxStall=0,reverseTravel=0,reverseFirst=0,reverseHits=0;
  const areas=new Set<string>(),parts=new Set<string>();
  const trace:any[]=[],traceFront=mode==='compound'&&name==='front';
  let auditedSegments=0,overlapSegments=0,maxActive=0,multiTicks=0,limitTicks=0;
  let peakParts:string[]=[];
  let phase:'hold'|'reverse'='hold';
  let lastCount=0, lastFull=0;
  (globalThis as any).__measureContact=(x0:number,z0:number,x:number,y:number,z:number,r:number,h:number,boxes:any,resolveRoom:any)=>{
    assert.equal(r,radius);assert.equal(h,height);assert.equal(boxes,room);
    const p:P=[x0,z0],goal=resolveRoom(x,y,z,r,h,boxes);roomContacts+=goal.collidedWith.length;
    const a=mode==='compound'?slide(p,[goal.x,goal.z]):{p:[goal.x,goal.z] as P,points:[p,[goal.x,goal.z] as P],hits:[],peak:[],limit:false};
    const b=resolveRoom(a.p[0],y,a.p[1],r,h,boxes),end:P=[b.x,b.z];roomContacts+=b.collidedWith.length;
    if(distance(a.p,end)>1e-12)a.points.push(end);
    if(a.peak.length>maxActive){maxActive=a.peak.length;peakParts=a.peak;}
    if(a.peak.length>=2)multiTicks++;if(a.limit)limitTicks++;
    let tickDepth=0;
    if(mode==='compound')for(let j=1;j<a.points.length;j++){const v=a.points[j-1],u=a.points[j];
      const gap=nearest([v,u],shapes).gap,depth=meshPen(v,u);
      minHull=Math.min(minHull,gap);maxMeshPen=Math.max(maxMeshPen,depth);
      auditedSegments++;if(depth>tol)overlapSegments++;tickDepth=Math.max(tickDepth,depth);
    }
    if(traceFront)trace.push({tick:ticks,input:phase,from:pp(p),to:pp(end),
      activeParts:a.peak,constrainedBy:[...new Set(a.hits.map(h=>h.part))],
      acceptedSegments:a.points.length-1,maxSegmentTriangleOverlapM:round(tickDepth)});
    lastCount=a.hits.length;lastFull=distance(p,end);
    if(a.hits.length){contacts++;for(const h of a.hits)parts.add(h.part);
      if(!first){const h=a.hits[0];first={tick:ticks,part:h.part,at:pp(h.at),fromStartM:round(distance(origin,h.at)),
        meshGapAtTouchM:round(nearest([h.at,h.at],pose.exact).gap)};postTravel-=distance(p,h.at);}}
    if(first)postTravel+=lastFull;
    stall=lastFull<0.001?stall+1:0;maxStall=Math.max(maxStall,stall);
    maxOverspeed=Math.max(maxOverspeed,lastFull-step);
    return b;
  };
  function tick(forward:number,right:number,yaw:number){ticks++;
    const yawDelta=yaw-w.yaw;assert.equal(stepLiveTicks(sim,room,numbers,{forward,right,turn:0,run:fast,yawDelta},1),1);
    assert.equal(sim.state.tick,ticks);areas.add(sim.state.areaId);}
  for(let j=1;j<path.length;j++){const delta=sub(path[j],path[j-1]),dist=len(delta),yaw=Math.atan2(-delta[0],-delta[1]);
    // Same key chord for the whole leg. Do not steer back toward the end if deflected.
    // Cardinal segments use actual forward/back or strafe at yaw zero; diagonals use W with a turned view.
    const cardinal=Math.abs(delta[0])<1e-12||Math.abs(delta[1])<1e-12;
    const forward=cardinal?(delta[0]===0?-Math.sign(delta[1]):0):1;
    const right=cardinal?(delta[1]===0?Math.sign(delta[0]):0):0;
    for(let i=0;i<Math.round(dist/step);i++)tick(forward,right,cardinal?0:yaw);}
  const beforeRelease:P=[w.x,w.z],holdFirst=first,holdContacts=contacts,heldPost=postTravel,heldStall=maxStall;
  if(release){phase='reverse';const delta=sub(path[1],origin),yaw=Math.atan2(-delta[0],-delta[1]);
    for(let i=0;i<Math.round(.65/step);i++){tick(-1,0,yaw);if(!i)reverseFirst=lastFull;if(lastCount)reverseHits++;}
    reverseTravel=distance(beforeRelease,[w.x,w.z]);}
  return {name,speed:fast?'run':'walk',mode,ticks,stepM:round(step),start:pp(origin),endOfHold:pp(beforeRelease),
    target:pp(path.at(-1)!),targetErrorM:round(distance(beforeRelease,path.at(-1)!)),forwardProgressM:round(dot(sub(beforeRelease,origin),sub(path[1],origin))/distance(path[1],origin)),
    first:holdFirst,contactTicks:holdContacts,parts:[...parts],postTouchTravelM:round(Math.max(0,heldPost)),longestSubMillimetreHoldTicks:heldStall,
    roomContacts,minHullGapM:mode==='compound'?round(minHull):null,maxSweptMeshPenetrationM:mode==='compound'?round(maxMeshPen):null,
    auditedSegments,overlapSegments,maxActive,peakParts,multiTicks,limitTicks,
    maxStepExcessM:round(maxOverspeed),release:release?{firstStepM:round(reverseFirst),travelM:round(reverseTravel),contactTicks:reverseHits}:null,
    areas:[...areas],setbacks:sim.state.danger.setBackCount,defeated:sim.state.mechanisms.scorpionDefeated,hitsTaken:sim.state.mechanisms.scorpionHitsTaken,
    ...(traceFront?{trace}: {})};
}
const paths=old.paths, cases:any[]=[];
for(const fast of [false,true]){
  for(const k of ['front','diagonal','leftLaneIn','leftLaneOut','rightLaneIn','rightLaneOut']){
    cases.push(run(k,paths[k],fast,'compound',k==='front'||k==='diagonal'));
  }
  cases.push(run('diagonal-room-control',paths.diagonal,fast,'room'));
}
// Aim at a glancing encounter from the clear side; do not count a near miss as a slide.
for(const fast of [false,true])cases.push(run('glancing-left',[[-2.1,-96.8],[-1.03,-101.25]],fast,'compound',true));
// A connected traversal: first use the open flank, then move toward the layout door's
// centre, cross into burial and come back. No teleports between these segments.
const g=JSON.parse(readFileSync('world/layout.json','utf8')).areas.find((a:any)=>a.id==='7');
const door=g.doors.find((a:any)=>a.leads_to==='8').centre;
const a=paths.leftLaneIn[0], b=paths.leftLaneIn[1], c:P=[door[0],b[1]], e:P=[door[0],door[2]-1.2];
for(const fast of [false,true])cases.push(run('left-to-burial-and-back',[a,b,c,e,c,b,a],fast));
const compound=cases.filter(x=>x.mode==='compound'),open=compound.filter(x=>x.name.startsWith('leftLane'));
const priorChecks=compound.filter(x=>paths[x.name]).map(x=>{
  const ref=old.firstContact[x.name].mesh;
  return {name:x.name,speed:x.speed,match:ref?x.first?.part===ref.part&&Math.abs(x.first.fromStartM-ref.travelM)<.00002:!x.first,
    firstDistanceDeltaM:ref&&x.first?round(x.first.fromStartM-ref.travelM):null};
});
const checks={firstContactMatches:priorChecks.filter(x=>x.match).length,firstContactComparisons:priorChecks.length,
  openLanePasses:open.filter(x=>!x.first&&!x.roomContacts&&x.targetErrorM<.00002).length,openLaneCases:open.length,
  maximumSweptMeshPenetrationM:Math.max(...compound.map(x=>x.maxSweptMeshPenetrationM)),minimumHullGapM:Math.min(...compound.map(x=>x.minHullGapM)),
  maximumStepExcessM:Math.max(...compound.map(x=>x.maxStepExcessM)),burialRoundTrips:compound.filter(x=>x.name==='left-to-burial-and-back'&&x.areas.includes('8')&&x.targetErrorM<.00002&&!x.first&&!x.roomContacts&&!x.defeated).length,
  setbackCount:cases.reduce((a,x)=>a+x.setbacks,0),
  auditedSegments:compound.reduce((s,x)=>s+x.auditedSegments,0),overlapSegments:compound.reduce((s,x)=>s+x.overlapSegments,0),
  iterationLimitTicks:compound.reduce((s,x)=>s+x.limitTicks,0)};
const pair=(n:string,test:(x:any)=>boolean)=>{const a=cases.filter(x=>x.name===n);return a.length===2&&a.every(test);};
const released=(x:any)=>x.release&&Math.abs(x.release.firstStepM-x.stepM)<tol&&Math.abs(x.release.travelM-.65)<tol&&!x.release.contactTicks;
const controls={
  junction:pair('front',x=>x.first&&x.maxActive>=2&&x.multiTicks>0&&x.longestSubMillimetreHoldTicks>0&&released(x)),
  diagonal:pair('diagonal',x=>x.first&&x.postTouchTravelM>.2&&released(x)),
  nearMiss:pair('glancing-left',x=>!x.first&&x.minHullGapM>.018&&released(x)),
  roomOnly:pair('diagonal-room-control',x=>!x.roomContacts&&x.targetErrorM<.02),
  rightClaws:['rightLaneIn','rightLaneOut'].every(n=>pair(n,x=>/claw/i.test(x.first?.part||'')&&x.targetErrorM>1&&!x.roomContacts)),
};
const passedFixedPose=checks.firstContactMatches===12&&checks.firstContactComparisons===12&&checks.openLanePasses===4&&
  checks.burialRoundTrips===2&&!checks.overlapSegments&&checks.minimumHullGapM>=-tol&&checks.maximumStepExcessM<=tol&&
  !checks.setbackCount&&!checks.iterationLimitTicks&&Object.values(controls).every(Boolean);
console.log(JSON.stringify({version:2,gameplayVerified:false,animatedPoseTested:false,installed:false,passedFixedPose,
  method:'Fixed emerged hero geometry; all touching convex parts constrain the remaining displacement at the live moveTo call. Independently audit each accepted subsegment against clipped model triangles. Node only.',
  seed:f.seed,glbSha256:f.glbSha256,tickHz:numbers.tickHz,walkMps:numbers.walkSpeedMps,runMps:numbers.runSpeedMps,
  radiusM:radius,activeParts:shapes.length,retainedLayoutColliders:room.length,toleranceM:tol,touchBandM:touchBand,backoffM:backoff,checks,controls,priorChecks,cases},null,2));

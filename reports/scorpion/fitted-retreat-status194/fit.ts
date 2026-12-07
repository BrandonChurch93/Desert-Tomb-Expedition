// Appended to the Status 193 slide functions in memory; no game source is written.
import {architecture as walls,hull as orderedHull,shape as makeShape,stop as firstTouch} from 'measured-geometry';
const saved=JSON.parse(readFileSync(process.argv[5],'utf8'));
assert.equal(saved.passedFixedPose,false);assert.equal(saved.glbSha256,f.glbSha256);
const diag=saved.cases.filter((q:any)=>q.name==='diagonal'&&q.mode==='compound');
assert.equal(diag.length,2);assert.deepEqual(diag[0].endOfHold,diag[1].endOfHold);
const start:P=diag[0].endOfHold,back=sub(diag[0].start,diag[0].target);
const dir:P=[back[0]/len(back),back[1]/len(back)],length=.65;
const original=shapes.slice(),target='scorpion_leg_L3_femur_mesh';
const local=pose.exact.filter(s=>nearBox(start,start,s.bb,radius+length+.05));
const nearStart=nearest([start,start],pose.exact);
assert(nearStart.gap>tol&&nearStart.gap<.05);
function signed(d:P,dist:number,parts:any[]){const h=nearest([start,along(start,d,dist)],parts);
  return {part:h.part,gapM:round(h.gap)};}
function turn(deg:number):P{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return [dir[0]*c-dir[1]*s,dir[0]*s+dir[1]*c];}
// Choose an alternate straight heading using triangles and building geometry alone.
// The start belongs to every chord. A triangle beyond this conservative local box
// cannot beat the measured start clearance. Recheck the winner against ALL triangles.
const angleStep=.5,minFree=.001,windows:number[][]=[];let span:number[]=[];
for(let i=-179;i<=179;i++){
  const angle=i*angleStep,u=turn(angle),end=along(start,u,length);
  if(i!==0&&nearest([start,end],local).gap>minFree&&nearest([start,end],walls).gap>minFree)span.push(angle);
  else if(span.length){windows.push(span);span=[];}
}
if(span.length)windows.push(span);
windows.sort((a,b)=>b.length-a.length||Math.abs(a[0]+a.at(-1)!)-Math.abs(b[0]+b.at(-1)!));
const angle=windows.length?windows[0][Math.floor((windows[0].length-1)/2)]:null;
const free=angle===null?null:turn(angle);
const alternate=free?{relativeDegrees:angle,directionXZ:pp(free),endXZ:pp(along(start,free,length)),
  mesh:signed(free,length,pose.exact),room:signed(free,length,walls),
  sampledOpenWindowsDeg:windows.map(a=>[a[0],a.at(-1)])}:null;
if(alternate)assert(alternate.mesh.gapM>minFree&&alternate.room.gapM>minFree);
const walk=numbers.walkSpeedMps/numbers.tickHz,runStep=numbers.runSpeedMps/numbers.tickHz;
const firstSteps=[walk,runStep].map(step=>({requestedM:round(step),mesh:signed(dir,step,pose.exact),
  original:signed(dir,step,original)}));
assert(firstSteps.every(t=>t.mesh.gapM>minFree&&t.original.part===target&&t.original.gapM< -tol));
// Replace only the named upper leg. Every clipped face retains its full polygon;
// convex ordering does not discard area. Unique IDs prevent a touching face from
// suppressing sweeps against all other faces of the same leg.
const faces=pose.exact.filter(s=>s.part===target),pieces=faces.map((s,i)=>
  makeShape(target+'#'+i,orderedHull(s.p.slice())));
assert(faces.length>1&&pieces.every(p=>p.p.length));assert.equal(original.filter(s=>s.part===target).length,1);
const fitted=original.flatMap(s=>s.part===target?pieces:[s]);
assert.equal(new Set(fitted.map(s=>s.part)).size,fitted.length);
const fullStraight={mesh:signed(dir,length,pose.exact),room:signed(dir,length,walls),
  original:signed(dir,length,original),fitted:signed(dir,length,fitted),
  firstActualTouchM:round(firstTouch([start,along(start,dir,length)],pose.exact)?.travelM??length)};
assert(fullStraight.mesh.gapM< -tol);assert(fullStraight.room.gapM>tol);
const axis={directionXZ:[0,1],mesh:signed([0,1],length,pose.exact),room:signed([0,1],length,walls)};
function attempt(label:string,d:P,fast:boolean,mode:'original'|'fitted'){
  const activeShapes=mode==='original'?original:fitted;shapes.splice(0,shapes.length,...activeShapes);
  const sim=new WalkSimulation(f.seed,f.tickHz),w=sim.state.walker,step=fast?runStep:walk;
  const yaw=Math.atan2(d[0],d[1]),ticks=Math.round(length/step);
  Object.assign(w,{x:start[0],z:start[1],y:floor,eyeY:floor+height,yaw});
  Object.assign(sim.state,{areaId:areaIdAtPosition(w.x,w.z),unit:'gallery'});
  Object.assign(sim.state.mechanisms,{scorpionEmerged:true,scorpionPosition:[...f.fight]});
  let t=0,calls=0,contacts=0,roomContacts=0,segments=0,overlaps=0,limits=0;
  let deepest=0,roomGap=Infinity,excess=0,firstStep:any=null,firstHit:any=null;
  (globalThis as any).__measureContact=(x0:number,z0:number,x:number,y:number,z:number,r:number,h:number,boxes:any,resolveRoom:any)=>{
    calls++;assert.equal(r,radius);assert.equal(h,height);assert.equal(boxes,room);
    const from:P=[x0,z0],requested:P=[x,z],goal=resolveRoom(x,y,z,r,h,boxes);
    assert(distance(requested,along(from,d,step))<tol,'backwards input did not request the intended step');
    const a=slide(from,[goal.x,goal.z]),b=resolveRoom(a.p[0],y,a.p[1],r,h,boxes),end:P=[b.x,b.z];
    if(distance(a.p,end)>1e-12)a.points.push(end);
    roomContacts+=goal.collidedWith.length+b.collidedWith.length;if(a.limit)limits++;
    for(let i=1;i<a.points.length;i++){const u=a.points[i-1],v=a.points[i],dep=meshPen(u,v);
      deepest=Math.max(deepest,dep);roomGap=Math.min(roomGap,nearest([u,v],walls).gap);segments++;if(dep>tol)overlaps++;}
    const err=distance(requested,end);excess=Math.max(excess,distance(from,end)-step);
    if(t===1)firstStep={requestedM:round(step),actualM:round(distance(from,end)),endpointErrorM:round(err),contacts:a.hits.length};
    if(a.hits.length){contacts++;if(!firstHit){const real=nearest([from,requested],pose.exact);
      firstHit={tick:t,part:a.hits[0].part,at:pp(a.hits[0].at),requestedMeshPart:real.part,requestedMeshGapM:round(real.gap)};}}
    return b;
  };
  for(t=1;t<=ticks;t++)assert.equal(stepLiveTicks(sim,room,numbers,{forward:-1,right:0,turn:0,run:fast,yawDelta:0},1),1);
  assert.equal(calls,ticks);assert.equal(sim.state.tick,ticks);
  const end:P=[w.x,w.z],safety=overlaps===0&&roomGap>=-tol&&limits===0&&excess<=tol&&sim.state.danger.setBackCount===0;
  return {route:label,mode,speed:fast?'run':'walk',ticks,firstStep,endXZ:pp(end),travelM:round(distance(start,end)),
    endpointErrorM:round(distance(along(start,d,length),end)),contactTicks:contacts,firstHit,roomContacts,
    auditedSegments:segments,overlapSegments:overlaps,maxMeshPenetrationM:round(deepest),minRoomGapM:round(roomGap),
    maxStepExcessM:round(excess),limitTicks:limits,setbacks:sim.state.danger.setBackCount,safety};
}
const rows:any[]=[];
for(const fast of [false,true])for(const mode of ['original','fitted'] as const){
  rows.push(attempt('original diagonal',dir,fast,mode));if(free)rows.push(attempt('separate open retreat',free,fast,mode));
}
const selected=rows.filter(q=>q.mode==='fitted'),straight=selected.filter(q=>q.route==='original diagonal'),
  open=selected.filter(q=>q.route==='separate open retreat');
const checks={firstStepRestored:straight.length===2&&straight.every(q=>q.firstStep.endpointErrorM<=tol&&!q.firstStep.contacts),
  blockedControlPreserved:straight.length===2&&straight.every(q=>q.contactTicks>0&&q.endpointErrorM>tol&&q.safety),
  independentOpenChord:!!alternate,fullOpenRetreat:open.length===2&&open.every(q=>q.endpointErrorM<=tol&&!q.contactTicks&&!q.roomContacts&&q.safety),
  allSegmentsSafe:rows.every(q=>q.safety)};
const result={status:194,scope:'Fixed emerged pose only; same saved centre; no game or artwork change.',
  glbSha256:f.glbSha256,startXZ:start,reverseDirectionXZ:pp(dir),tickHz:f.tickHz,radiusM:radius,toleranceM:tol,
  walkMps:numbers.walkSpeedMps,runMps:numbers.runSpeedMps,priorPassedFixedPose:saved.passedFixedPose,
  fit:{part:target,originalShapeCount:original.length,facePieces:pieces.length,untouchedShapes:original.length-1,
    fittedShapeCount:fitted.length,construction:'One convex projection per clipped face of the upper L3 leg; other outlines are unchanged.'},
  firstSteps:firstSteps.map(t=>({...t,fitted:signed(dir,t.requestedM,fitted)})),fullStraight,axis,alternate,
  directionSearch:{angularStepDeg:angleStep,minimumMeshAndRoomGapM:minFree,relativeRangeDeg:[-89.5,89.5],
    criterion:'Midpoint of widest run of clear sampled headings in rear half-plane, without using candidate outlines.'},
  rows,checks,passedTargetedTest:Object.values(checks).every(Boolean),installed:false,animatedPoseTested:false,gameplayVerified:false};
process.stdout.write(JSON.stringify(result,null,2)+'\n');

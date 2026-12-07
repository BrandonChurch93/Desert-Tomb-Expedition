// Read the two existing traces, without running a trial, opening an image or writing to the game.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=process.argv[2]||path.dirname(fileURLToPath(import.meta.url));
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
const old=read('old'),lift=read('lift'),names=['level','aimed','aimedOffset10cm'];
const close=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<=tol,`${a} != ${b} (tolerance ${tol})`);
const byTick=(t,n)=>t.rows.find(r=>r.tick===n);
const byLabel=(t,s)=>{const rows=t.input.filter(r=>r.label===s);assert.equal(rows.length,1);return rows[0]};
const same=assert.deepEqual;
// Reproject from each recorded 3-D intersection, using the live camera's YXZ orientation.
// Compare all three clip coordinates as well as the top-origin screen position.
function project(p,c){
  const [x,y,z]=p.map((v,i)=>v-c.eye[i]);
  const X=Math.cos(c.yaw)*x-Math.sin(c.yaw)*z, zz=Math.sin(c.yaw)*x+Math.cos(c.yaw)*z;
  const Y=Math.cos(c.pitch)*y+Math.sin(c.pitch)*zz,Z=-Math.sin(c.pitch)*y+Math.cos(c.pitch)*zz;
  const d=-Z,f=1/Math.tan(c.vfovDeg*Math.PI/360),n=.05,a=360;
  const ndc=[X*f/(d*16/9),Y*f/d,(a+n)/(a-n)-2*a*n/((a-n)*d)];
  return {ndc,screen:[(1+ndc[0])/2,(1-ndc[1])/2],inside:d>0&&ndc.every(v=>Math.abs(v)<=1)};
}
same(old.sourceSHA256,lift.sourceSHA256);assert.equal(Object.keys(old.sourceSHA256).length,17);
assert.equal(old.candidateSHA256.adapter,lift.candidateSHA256.adapter);
assert.equal(old.candidateSHA256.guard,'25e85cfdccd1cbd829614d8824b0e8472a6ff07c896ab5fc4adf1566c97d3328');
assert.equal(lift.candidateSHA256.guard,'c89ed871a9eb6a7f1c3a66074957c6374147f8c662207054bbfabe878fc8ec5f');
let maxRadiusDelta=0,matchedTicks=0,projectionCount=0;
const table=[];
for(const [j,version] of [[old,'old'],[lift,'lift']]){
  assert.equal(j.complete,true);assert.equal(j.poseVersion,version);same(j.trials.map(t=>t.name),names);
  same(j.calibration,{knownGapM:.25,knownOverlapM:0,knownInFramePoints:15});
  for(const [i,t] of j.trials.entries()){
    const scored=(version==='old'&&i===0)||(version==='lift'&&i===1);
    const expectedGaps=version==='old'?[0,.2527427,.3326426]:[.3391196,0,.0461808];
    same(t.point,{x:i===2?.661:.561,z:-96.765,yaw:.232});assert.equal(t.lookDownPixels,i===0?0:200);
    assert.equal(t.stationaryPitch,i===0?0:-.5);same(t.dragDeltaRad,[.02,i===0?-.015:-.5]);
    assert.equal(t.drawInput,i===2?'clean click':'E');assert.equal(t.swingInput,i===2?'E':'clean click');
    assert.equal(byLabel(t,'draw from belt').tick,300);assert.equal(t.drawAction,'draw_prybar');
    const swing=byLabel(t,'one deliberate strike');assert.equal(swing.tick,312);assert.equal(swing.swingsAdded,1);
    assert.equal(t.swingAction,'swing_prybar');assert.equal(t.input.reduce((n,r)=>n+r.swingsAdded,0),1);
    for(const label of ['drag to look, including trailing click','restore yaw with a second drag','operating-system key repeat']){
      const r=byLabel(t,label);same(r.calls,[]);same(r.after,r.before);assert.equal(r.swingsAdded+r.hitsAdded,0);
    }
    const recoveryClick=byLabel(t,'click during recovery');assert.equal(recoveryClick.calls[0].action,'recovering');
    assert.equal(recoveryClick.swingsAdded+recoveryClick.hitsAdded,0);assert.equal(t.priority.detail,'Picked up disc');
    assert.equal(t.redraw.action,'draw_prybar');assert.equal(t.drop.detail,'Dropped prybar');
    same(t.afterDrop.inventory,{torch:'other_hand',prybar:'ground',key:'rides_at'});
    assert.equal(t.afterDrop.attached,false);assert(t.afterDrop.barVisibleInWorld);
    assert.equal(t.rows.length,39);same(t.damageTicks,scored?[329]:[]);assert.equal(t.totalHits,+scored);
    const drive=t.rows.filter(r=>r.tick>=320&&r.tick<=330);
    assert.equal(drive.length,11);assert(drive.every(r=>Number.isFinite(r.gapM)));
    close(Math.min(...drive.map(r=>r.gapM)),expectedGaps[i]);close(t.minDriveGapM,expectedGaps[i]);
    const touches=drive.filter(r=>r.contacts.length),points=touches.flatMap(r=>r.contacts);
    same(touches.map(r=>[r.tick,r.contacts.length]),scored?[[329,18],[330,33]]:[]);
    if(scored)assert(points.every(p=>p.part==='scorpion_claw_upper_mesh_L'&&p.inFrame===(version==='lift')));
    const rest=t.drawing.at(-1);assert.equal(rest.tick,312);
    for(const [k,r] of t.rows.entries()){
      assert.equal(r.tick,312+k);same(r.camera.eye,[t.point.x,-1.85,t.point.z]);close(r.camera.yaw,t.point.yaw);close(r.camera.pitch,t.stationaryPitch);
      assert.equal(r.hits,+(scored&&r.tick>=329));assert.equal(r.barParent,'explorer_tool_mount_right');
      assert(r.heldBarInScene&&r.handMeshCount===3);assert.equal(r.boneQs.length,17);
      for(const p of r.contacts){const q=project(p.world,r.camera);q.ndc.forEach((v,k)=>close(v,p.ndc[k]));
        q.screen.forEach((v,k)=>close(v,p.screen[k]));assert.equal(q.inside,p.inFrame);projectionCount++}
      if(r.tick>=348){same(r.wristLocal,rest.wristLocal);same(r.wristQ,rest.wristQ);same(r.barMount,rest.barMount)}
    }
    table.push({pose:version,station:t.name,damageTicks:t.damageTicks,minDriveGapM:t.minDriveGapM,
      pointsInDrive:points.length,inFrameInDrive:points.filter(p=>p.inFrame).length,
      driveYFromTop:points.length?[Math.min(...points.map(p=>p.screen[1])),Math.max(...points.map(p=>p.screen[1]))]:null});
  }
}
for(let i=0;i<3;i++){
  const a=old.trials[i],b=lift.trials[i];
  for(const k of ['pre','drawStart','drawing','point','dragDeltaRad','input','beforeDrop','afterDrop'])same(a[k],b[k]);
  for(const [k,r] of a.rows.entries()){
    const s=b.rows[k];
    for(const f of ['tick','camera','bodyPosition','boneQs','barMount','barParent','leftLocal','leftQ'])same(r[f],s[f]);
    const delta=Math.abs(Math.hypot(...r.wristLocal)-Math.hypot(...s.wristLocal));
    maxRadiusDelta=Math.max(maxRadiusDelta,delta);close(delta,0,1e-12);matchedTicks++;
  }
  assert.notDeepEqual(byTick(a,329).wristLocal,byTick(b,329).wristLocal);
}
// Camera-relative motion does not follow the target: pose is identical across all three stations.
for(const j of [old,lift])for(const t of j.trials.slice(1))for(const [i,r] of t.rows.entries()){
  same(r.wristLocal,j.trials[0].rows[i].wristLocal);same(r.wristQ,j.trials[0].rows[i].wristQ);
}
console.log(JSON.stringify({passed:true,matchedTicks,projectionCount,maxRadiusDeltaM:maxRadiusDelta,table},null,2));

// From the repository root: node path/to/verify.mjs [evidence-directory]
// Read saved trials only. Use each station's own camera and pre-swing rest position.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const folder=process.argv[2]??path.dirname(fileURLToPath(import.meta.url));
const read=name=>JSON.parse(fs.readFileSync(path.join(folder,name+'.json'),'utf8'));
const T=createRequire(path.resolve('package.json'))('three');
const stock=read('stock'),candidate=read('candidate'),orders=read('load-order').orders;
assert(stock.complete&&candidate.complete);
assert.equal(stock.mode,'stock');assert.equal(candidate.mode,'candidate');
assert.deepEqual(stock.sourceSHA256,candidate.sourceSHA256);
assert.deepEqual(stock.calibration,{knownGapM:.25,knownOverlapM:0,knownInFramePoints:15});
assert.deepEqual(candidate.calibration,stock.calibration);
const names=['level','offset10cm','lookDown'];
for(const d of [stock,candidate])assert.deepEqual(d.trials.map(t=>t.name),names);
assert.deepEqual(orders.map(o=>o.first),['hand','bar']);
for(const o of orders){
  assert.equal(o.bones,17);assert.equal(o.reappliedGripDelta,0);assert(o.relaxedControlDelta>.3);
  assert(o.rows.every(s=>s.mountDelta===0&&s.rootDelta===0&&s.anchorDelta===0));
  assert.deepEqual(o.rows.filter((_,i)=>i===0||i===2).map(s=>
    [s.visibleFallbackHand,s.visibleSkinnedMeshes,s.visibleFallbackBar,s.visibleHeroBar]),[[13,0,4,0],[0,3,0,1]]);
}
function projection(w,row){
  const k=row.camera,c=new T.PerspectiveCamera(k.vfovDeg,16/9,.05,360);
  c.position.fromArray(k.eye);c.rotation.set(k.pitch,k.yaw,0,'YXZ');c.updateMatrixWorld(true);
  const v=new T.Vector3(...w).project(c);
  return {x:(1+v.x)/2,y:(1-v.y)/2,inside:Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<=1};
}
const act=(t,name)=>{const a=t.input.filter(x=>x.label===name);assert.equal(a.length,1);return a[0]};
const rnd=v=>+v.toFixed(6),extent=vs=>[rnd(Math.min(...vs)),rnd(Math.max(...vs))];
const level=candidate.trials[0],onset=level.rows.find(r=>r.tick===329);
assert.equal(onset.contacts.length,18);
const verdict={scope:'Geometry and event handling at placed stations; no image or route was tested.',trials:[]};
for(const [i,t] of candidate.trials.entries()){
  const s=stock.trials[i];assert.deepEqual(t.point,s.point);assert.deepEqual(t.rows.map(x=>x.camera),s.rows.map(x=>x.camera));
  for(const q of [s,t]){
    assert.equal(q.emerged,true);
    for(const k of ['pickup disc','pickup torch','pickup prybar','pickup key'])assert.equal(act(q,k).calls[0].action,'pickup');
    assert.deepEqual(act(q,'draw from belt').before,{torch:'other_hand',prybar:'rides_at',key:'main_hand'});
    for(const k of ['drag to look, including trailing click','restore yaw with a second drag','operating-system key repeat']){
      const a=act(q,k);assert.equal(a.calls.length,0);assert.equal(a.swingsAdded,0);assert.equal(a.hitsAdded,0);
    }
    assert.deepEqual(q.dragDeltaRad,[.02,i===2?-.5:-.015]);
    assert.equal(act(q,'nearby disc takes priority').calls[0].detail,'Picked up disc');
    assert.equal(act(q,'nearby disc takes priority').swingsAdded,0);
  }
  assert.equal(s.drawAction,'none');assert.equal(s.swingAction,'none');assert.deepEqual(s.damageTicks,[]);
  assert(s.rows.every(r=>!r.heldBarInScene&&r.handMeshCount===0&&r.gapM===null));
  assert.equal(s.drop.detail,'Dropped torch');
  assert.equal(t.drawAction,'draw_prybar');assert.equal(t.swingAction,'swing_prybar');
  assert.equal(act(t,'one deliberate strike').swingsAdded,1);
  assert.equal(act(t,'click during recovery').calls[0].action,'recovering');
  assert.equal(act(t,'click during recovery').swingsAdded,0);
  assert.equal(t.pre.heldBarInScene,false);assert(t.drawStart.heldBarInScene&&t.drawing.every(r=>r.heldBarInScene));
  assert(t.rows.every(r=>r.heldBarInScene&&r.handMeshCount===3));
  assert.equal(t.redraw.action,'draw_prybar');assert.equal(t.drop.detail,'Dropped prybar');
  assert.deepEqual(t.afterDrop.inventory,{torch:'other_hand',prybar:'ground',key:'rides_at'});
  assert(!t.afterDrop.attached&&t.afterDrop.barVisibleInWorld);
  const rows=t.rows,first=rows[0],last=rows.at(-1),at329=rows.find(r=>r.tick===329);
  assert.equal(first.tick,312);assert.equal(last.tick,350);assert.equal(rows.length,39);
  for(const k of ['rightHandPosition','barPosition'])assert.deepEqual(last[k],first[k]);
  assert.notDeepEqual(at329.rightHandPosition,first.rightHandPosition);
  assert.deepEqual(t.damageTicks,i===0?[329]:[]);assert.equal(t.totalHits,i===0?1:0);
  const active=rows.filter(r=>r.tick>=320&&r.tick<=330);
  assert.equal(Math.min(...active.map(r=>r.gapM)),t.minDriveGapM);
  assert.equal(t.minDriveGapM,[0,.0461808,.2527427][i]);
  const touch=rows.filter(r=>r.contacts.length);
  assert.deepEqual(touch.map(r=>r.tick),i===0?[329,330,331,332]:[]);
  const points=touch.flatMap(r=>r.contacts.map(c=>{
    const v=projection(c.world,r);assert.equal(c.part,'scorpion_claw_upper_mesh_L');
    assert(Math.abs(c.screen[0]-v.x)<2e-6&&Math.abs(c.screen[1]-v.y)<2e-6);
    assert.equal(c.inFrame,v.inside);return v;
  }));
  assert.equal(points.filter(p=>p.inside).length,0);
  const witness=onset.contacts.map(p=>projection(p.world,at329));
  const oldInView=witness.filter(p=>p.inside).length;assert.equal(oldInView,i===2?18:0);
  const handRest=projection(first.rightHandPosition,first),handAt329=projection(at329.rightHandPosition,at329);
  assert(handRest.inside&&!handAt329.inside);
  verdict.trials.push({name:t.name,pitchDegrees:rnd(first.camera.pitch*180/Math.PI),draw:t.drawInput,strike:t.swingInput,
    damageTicks:t.damageTicks,minimumDriveGapCm:rnd(t.minDriveGapM*100),
    overlappingTicks:touch.map(r=>r.tick),intersectionMidpoints:points.length,midpointsInFrame:0,
    levelOnsetWitnessesInThisCamera:oldInView,levelOnsetWitnessYPercent:extent(witness.map(p=>p.y*100)),
    rightHandOriginYPercent:{ready:rnd(handRest.y*100),atTick329:rnd(handAt329.y*100)},
    returnsToOwnStartingPositionAtTick:last.tick,pickup:t.priority.detail,drop:t.drop.detail});
}
console.log(JSON.stringify(verdict,null,2));

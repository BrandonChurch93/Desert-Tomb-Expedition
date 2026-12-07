// Reproject the saved contact only. No engine, renderer, or new simulation.
import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const [repo='.', archive=join(repo,'reports/scorpion/desktop-prybar-onset-status198/guard')]=process.argv.slice(2);
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const layout=json(join(repo,'world/layout.json')), cfg=json(join(repo,'config/showcase.json'));
const near=json(join(archive,'near-guard.json')).variants[0];
const offset=json(join(archive,'offset-guard.json')).variants[0];
const sample=near.rows.find(r=>r.tick===329);
assert.equal(sample.closest.part,'scorpion_claw_upper_mesh_L');
assert.deepEqual(sample.closest.bar,sample.closest.body);
assert.deepEqual(near.damageTicks,[329]); assert.deepEqual(offset.damageTicks,[]);
assert.equal(sample.gapM,0); assert.equal(near.station.pitch,0);
const {x,z,yaw,pitch}=near.station;
const floor=layout.areas.find(a=>a.id==='7').solids.find(o=>o.name==='Gallery floor');
const floorY=floor.centre[1]+floor.size[1]/2;
assert.equal(cfg.walk.eyeHeightM,layout.eye_height_m);
const eyeY=floorY+cfg.walk.eyeHeightM, point=sample.closest.bar;
const [dx,dy,dz]=[point[0]-x,point[1]-eyeY,point[2]-z];
// Ordinary camera faces local -Z; yaw is about +Y and saved pitch is zero.
const depth=-Math.sin(yaw)*dx-Math.cos(yaw)*dz;
assert(depth>0);
const aspect=16/9, rad=d=>d*Math.PI/180;
const ordinary=2*Math.atan(Math.tan(rad(cfg.formats.captureFovDegrees)/2)/aspect)*180/Math.PI;
const view=(verticalDegrees)=>{
  const fractionDown=(1-dy/(depth*Math.tan(rad(verticalDegrees)/2)))/2;
  return {verticalDegrees,percentDownFromTop:100*fractionDown,belowBottom:fractionDown>1};
};
const trialView=view(60), ordinaryView=view(ordinary);
assert.equal(trialView.percentDownFromTop.toFixed(2),'109.83'); assert.equal(ordinaryView.percentDownFromTop.toFixed(2),'137.70');
assert.equal((100*(offset.station.x-x)).toFixed(2),'10.00'); assert.equal((offset.minDriveGapM*100).toFixed(2),'4.62');
console.log(JSON.stringify({kind:'projection of one saved point; no new walk or capture',tick:sample.tick,part:sample.closest.part,worldMetres:point,station:{x,z,yaw,pitch},floorY,eyeHeightM:cfg.walk.eyeHeightM,eyeY,forwardDepthM:depth,aspect,trialView,ordinaryHorizontalDegrees:cfg.formats.captureFovDegrees,ordinaryView,nearDamageTicks:near.damageTicks,offsetMetres:offset.station.x-x,offsetDriveGapMetres:offset.minDriveGapM,offsetDamageTicks:offset.damageTicks,visibleHand:null,visiblePryBar:null,visibleCreature:null},null,2));

// Compare the actual oil triangles with the torch tip. The walk event flips a state flag; it
// does not supply a full-film hand pose. A sampled neutral performer and a supplied static
// pose are diagnostics, not rendered proof of the ignition animation.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { WalkSimulation } from '../src/walk/simulation';
import { buildWholeTakeFallback, buildWholeTakeFirstPass, evaluatePerformerTimeline, runWholeTakeWithFallback } from '../src/perform/performer';
import { buildExplorerHandsPair, buildPitchTorch } from '../src/hands/models';
import { buildBurialUnit } from '../src/world/burial';

const seed=config.seed, active=runWholeTakeWithFallback(seed).activePass;
const route=active==='fallback'?buildWholeTakeFallback():buildWholeTakeFirstPass();
const ix=route.findIndex(c=>c.kind==='action' && c.action==='light_burial_oil');
assert.ok(ix>0); const sim=new WalkSimulation(seed);
sim.runScript(route.slice(0,ix)); assert.equal(sim.state.mechanisms.burialOilLit,false);
const w=sim.state.walker, p:[number,number,number]=[w.x,w.y,w.z], yaw=w.yaw, tick=sim.state.tick;
assert.ok(sim.performAction(route[ix])); assert.equal(sim.state.mechanisms.burialOilLit,true);
const unit=buildBurialUnit({seed,tier:'film'}); unit.group.updateMatrixWorld(true);
const oil=unit.group.getObjectByName('burial_oil_basins'); assert.ok(oil instanceof THREE.Mesh);
const g=oil.geometry,pos=g.getAttribute('position'),index=g.index, verts:THREE.Vector3[]=[];
for(let i=0;i<pos.count;i++) verts.push(new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(oil.matrixWorld));
const hands=buildExplorerHandsPair({seed}), torch=buildPitchTorch({seed});
hands.left.setGrip('torch'); hands.left.toolMount.add(torch.root);
// Same local-to-world assembly as Engine.applyPerformerFrame; includes palm and tool-mount bases.
torch.root.position.set(0,-0.02,0);torch.root.rotation.set(-0.2,0,0.08);
const round=(v:THREE.Vector3)=>v.toArray().map(n=>Number(n.toFixed(5)));
function sample(hand: number[],bodyYaw:number) {
  hands.left.root.position.fromArray(hand);hands.left.root.rotation.set(0.14,bodyYaw+0.24,-0.12);
  hands.root.updateMatrixWorld(true); const tip=torch.flameTipAnchor.getWorldPosition(new THREE.Vector3());
  const tri=new THREE.Triangle(),q=new THREE.Vector3(),best=new THREE.Vector3();let d=Infinity;
  for(let i=0;i<(index?.count??pos.count);i+=3) {
    tri.set(verts[index?index.getX(i):i],verts[index?index.getX(i+1):i+1],verts[index?index.getX(i+2):i+2]);
    tri.closestPointToPoint(tip,q);const x=q.distanceTo(tip);if(x<d){d=x;best.copy(q);}
  }
  return {hand,torchTip:round(tip),nearestOil:round(best),gapM:Number(d.toFixed(5))};
}
const neutral=evaluatePerformerTimeline(p,yaw,[{kind:'pause_look',cue:'neutral hand at the ignition location',
  durationSeconds:1,lookAt:[p[0]-Math.sin(yaw)*2,p[1]+config.walk.eyeHeightM,p[2]-Math.cos(yaw)*2]}],seed)[0];
console.log(JSON.stringify({active,tickBeforeAction:tick,tickAfterAction:sim.state.tick,walker:p,yaw,
  triangles:(index?.count??pos.count)/3,suppliedRest:sample([-0.490,-2.260,-105.775],0),
  sampledNeutral:sample(neutral.leftHandWorld,neutral.bodyYawRad),
  scope:'Euclidean distance to triangle surfaces, not just vertices or a floor-plan distance. Neither hand sample is a keyed full-film ignition pose.'},null,2));
torch.dispose();hands.dispose();unit.dispose();

// Diagnostic only. Run in the isolated burial-interaction fixture, never as a game entry point.
import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision } from '../../../src/scenes/colliders';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../../src/walk/live-step';
import { WalkSimulation } from '../../../src/walk/simulation';
import { stageEntrance, walkChamber } from '../../burial/desktop-mask-status204/walk';

const sim = new WalkSimulation(config.seed, config.clock.tickHz), s = sim.state, w = s.walker;
const solids = buildLayoutColliders(), n = liveNumbers(config), m = s.mechanisms;
const synchronize = () => {
  for (const c of solids) if (c.escapeOnly) c.active = m.escapeActive;
};
const snapshot = () => ({tick:s.tick, xyz:[w.x,w.y,w.z], yaw:w.yaw, area:s.areaId, route:s.stateId,
  mask:s.tools.inventory.mask.location, furthestRoom:m.escapeFurthestRoom, setbacks:s.danger.setBackCount,
  kings:m.escapeKingsToppled, scorpionDefeated:m.scorpionDefeated, gallerySandM:m.escapeSandLevelM.gallery});
stageEntrance(sim);
const chamber=walkChamber(sim,{
  step:(forward,ticks,yawDelta=0,pitchDelta=0) => {
    synchronize();
    stepLiveTicks(sim,solids,n,{forward,right:0,turn:0,run:false,yawDelta,pitchDelta},ticks);
  },
  press:key=>{
    const r=key==='E'?interactLive(sim,n):dropHeldLive(sim,solids,n);
    synchronize(); return r.action;
  }
});
const scorpion=solids.find(c=>c.name==='Giant scorpion')!, king=solids.find(c=>c.name.startsWith('Fallen king across'))!;
if(!scorpion.active || !king.active || m.scorpionDefeated || n.bodyWidthM!==0.4) throw Error('Invalid obstacle setup');
const targets: readonly [number,number][]=[
  [-1.30,-108.42],[0,-108.42],[0,-105.39],[0,-104.4],[0.25,-103.65],
  [2.80,-102.75],[2.82,-101.85],[2.78,-101.06],[2.76,-100.82],[2.67,-100.72],
  [2.44,-100.43],[2.1,-100.10],[1.7,-99.85],[0,-98.65],[0,-95.6],[0,-92],
  [-0.85,-91.1],[-0.85,-89.1],[0,-88],[-0.82,-86],[-0.82,-84],[0,-83],[0,-78],[0,-74],[0,-72],[0,-70]
];
const log:unknown[]=[{event:'mask recovered; return begins',...snapshot()}];
const contacts=new Map<string,{firstTick:number,lastTick:number,ticks:number}>();
let distanceM=0,maxStepM=0,ticks=0,outwardTicks=0,registeredOutward=0,stop='reached final marked destination';
let lastState=s.stateId,furthestZ=w.z;
path: for(const target of targets){
  const [x,z]=target, dist=()=>Math.hypot(x-w.x,z-w.z);
  const limit=Math.ceil((dist()+0.8)*n.tickHz/n.walkSpeedMps);
  let stalled=0;
  for(let i=0; i<limit && dist()>0.022;i++){
    const x0=w.x,z0=w.z, before=s.danger.setBackCount, yaw=Math.atan2(x0-x,z0-z);
    const yawDelta=Math.atan2(Math.sin(yaw-w.yaw),Math.cos(yaw-w.yaw));
    const stride=n.walkSpeedMps/n.tickHz;
    const probe=resolveHorizontalCollision(x0-Math.sin(yaw)*stride,w.y,z0-Math.cos(yaw)*stride,
      n.bodyWidthM/2,n.eyeHeightM,solids);
    stepLiveTicks(sim,solids,n,{forward:1,right:0,turn:0,run:false,yawDelta},1);
    ticks++;
    for(const id of new Set(probe.collidedWith)){
      const old=contacts.get(id); if(old){old.lastTick=s.tick;old.ticks++;}
      else {contacts.set(id,{firstTick:s.tick,lastTick:s.tick,ticks:1});log.push({event:'first contact',solid:id,...snapshot()});}
    }
    if (before!==s.danger.setBackCount){stop='setback';log.push({event:stop,target,before,reason:s.danger.lastSetBack,...snapshot()});break path;}
    const step=Math.hypot(w.x-x0,w.z-z0);
    if(step>stride+0.002)throw Error('Non-walking advance: '+step);
    distanceM+=step;maxStepM=Math.max(maxStepM,step);furthestZ=Math.max(furthestZ,w.z);
    if(w.z>z0+1e-7){outwardTicks++;if(w.movingTowardExit)registeredOutward++;}
    if(s.stateId!==lastState){lastState=s.stateId;log.push({event:'milestone',...snapshot()});}
    stalled=step<1e-6?stalled+1:0;
    if(stalled>=4){stop='blocked';log.push({event:stop,target,lastContacts:probe.collidedWith,...snapshot()});break path;}
  }
  if(dist()>0.025){stop='short of target';log.push({event:stop,target,remainingM:dist(),...snapshot()});break;}
  log.push({event:'reached',target,...snapshot()});
}
console.log(JSON.stringify({scope:'one staged entrance and starting tools, then uninterrupted walking, looking, interact and drop; no forced defeat or route event; not a browser run',
  chamber, bodyWidthM:n.bodyWidthM, walkSpeedMps:n.walkSpeedMps, tickHz:n.tickHz, scorpionSolid:scorpion.active,kingSolid:king.active,
  distanceAfterRecoveryM:distanceM,maxStepM,ticks,outwardTicks,registeredOutward,furthestZ,stop,final:snapshot(),
  contacts:Object.fromEntries(contacts),events:s.events.filter(e=>e.type==='state' && e.detail.startsWith('escape_')), log},null,2));

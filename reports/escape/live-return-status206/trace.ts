import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision } from '../../../src/scenes/colliders';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../../src/walk/live-step';
import { WalkSimulation } from '../../../src/walk/simulation';
import { stageEntrance, walkChamber } from '../../burial/desktop-mask-status204/walk';
import { selectGap } from './clearance';

// Follow the normal movement, collision and interaction functions. No scripted move_to,
// fake completed rooms, teleports after the seed, renderer or browser in this check.
const sim = new WalkSimulation(config.seed, config.clock.tickHz);
const n = liveNumbers(config), colliders = buildLayoutColliders(), s = sim.state;
stageEntrance(sim);
walkChamber(sim, {
  step: (forward,ticks,yawDelta=0,pitchDelta=0) => {
    stepLiveTicks(sim,colliders,n,{forward,right:0,turn:0,run:false,yawDelta,pitchDelta},ticks);
  },
  press: key => (key === 'E' ? interactLive(sim,n) : dropHeldLive(sim,colliders,n)).action,
});
// In these two rooms the live scene turns on the layout's escape-only obstacles
// as soon as the mask is lifted. Door changes farther out are not modelled here.
for (const c of colliders) if (c.escapeOnly) c.active = s.mechanisms.escapeActive;
const w=s.walker, m=s.mechanisms;
const snapshot=()=>({tick:s.tick,x:+w.x.toFixed(3),z:+w.z.toFixed(3),area:s.areaId,
  escapeRoom:m.escapeFurthestRoom,routeState:s.stateId,mask:s.tools.inventory.mask.location,
  sandGalleryM:+m.escapeSandLevelM.gallery.toFixed(4),toppledKings:m.escapeKingsToppled,
  setbacks:s.danger.setBackCount});
const log: unknown[]=[{stage:'after live pickup, drop and recovery',...snapshot()}];
const mode=process.argv[2] ?? 'gap';
if (!['same','alternate','gap'].includes(mode)) throw Error('Choose same, alternate or gap');
const pinch=mode==='gap' ? selectGap(colliders,n.bodyWidthM,n.eyeHeightM) : undefined;
const middle: [number,number][]=pinch
  ? [[0,-103.20],pinch.approach,pinch.beyond,[-1.6,-100.8],[-1.85,-99.45]]
  : mode==='same' ? [[0,-102.39],[-0.52,-102.16],[-1.75,-101.8],[-1.90,-99.45]]
  : [[-1.25,-103.15],[-1.275,-102.18],[-1.28,-101.8],[-1.64,-101.45],[-1.85,-99.45]];
const targets: [number,number][]=[[-1.30,-108.42],[0,-108.42],[0,-105.39],[0,-104.4],
  ...middle,[-0.27,-98.62],
  [-0.27,-96],[-0.75,-93],[-0.75,-87],[-0.4,-82],[-0.4,-76], [0,-71]];
let movingTicks=0,registeredOutward=0,outwardTicks=0,furthestZ=w.z;
let distanceM=0,outwardGalleryTicks=0,outwardGallerySandGainM=0,peakGallerySandM=0;
let lastMovingPoint={x:w.x,z:w.z}, stop='reached final gallery target';
const seenContacts=new Set<string>();
let passedThroat=false,passedFirstKing=false;
outer: for(const [x,z] of targets){
  const touches=new Set<string>();
  const distance=Math.hypot(w.x-x,w.z-z), maxTicks=Math.ceil((distance+0.6)*n.tickHz/n.walkSpeedMps);
  for(let i=0;i<maxTicks && Math.hypot(w.x-x,w.z-z)>0.025;i++){
    const x0=w.x,z0=w.z,sand0=m.escapeSandLevelM.gallery;
    const yaw=Math.atan2(x0-x,z0-z),yawDelta=Math.atan2(Math.sin(yaw-w.yaw),Math.cos(yaw-w.yaw));
    const probe=resolveHorizontalCollision(x0-Math.sin(yaw)*n.walkSpeedMps/n.tickHz,w.y,
      z0-Math.cos(yaw)*n.walkSpeedMps/n.tickHz,n.bodyWidthM/2,n.eyeHeightM,colliders);
    for(const hit of probe.collidedWith){touches.add(hit);seenContacts.add(hit);}
    const before=s.danger.setBackCount;
    stepLiveTicks(sim,colliders,n,{forward:1,right:0,turn:0,run:false,yawDelta},1);
    if(s.danger.setBackCount!==before) {
      stop='setback'; log.push({stage:stop,lastMovingPoint,furthestZ:+furthestZ.toFixed(3),beforeTick:{sandGalleryM:+sand0.toFixed(4)},
        reason:s.danger.lastSetBack?.id,...snapshot()});break outer;
    }
    if(Math.hypot(w.x-x0,w.z-z0)>n.walkSpeedMps/n.tickHz+0.002) throw Error('Unexpected position jump');
    if(Math.hypot(w.x-x0,w.z-z0)<0.00001){
      stop='blocked';log.push({stage:stop,target:[x,z],solids:probe.collidedWith,...snapshot()});break outer;
    }
    movingTicks++;distanceM+=Math.hypot(w.x-x0,w.z-z0);
    peakGallerySandM=Math.max(peakGallerySandM,m.escapeSandLevelM.gallery);
    if(w.z>z0+1e-7){
      outwardTicks++;if(w.movingTowardExit)registeredOutward++;
      if(m.escapeSandLevelM.gallery>sand0){outwardGalleryTicks++;outwardGallerySandGainM+=m.escapeSandLevelM.gallery-sand0;}
    }
    lastMovingPoint={x:+w.x.toFixed(3),z:+w.z.toFixed(3)};furthestZ=Math.max(furthestZ,w.z);
  }
  if(Math.hypot(w.x-x,w.z-z)>0.04){stop='short of target';log.push({stage:stop,target:[x,z],touches:[...touches],...snapshot()});break;}
  if (pinch && x===pinch.beyond[0] && z===pinch.beyond[1]) passedThroat=true;
  if (pinch && passedThroat && z>=-99.45) passedFirstKing=true;
  log.push({stage:'reached',target:[x,z],...snapshot()});
}
console.log(JSON.stringify({start:'seeded burial entrance and inventory; no incoming solution or defeat',
 scope:'normal live inputs at walk speed through the gallery; escape debris active; no rendered or camp-to-end proof',
 ...(pinch ? {measuredThroat:pinch.measure,walkSpeedMps:n.walkSpeedMps,tickHz:n.tickHz,
   approach:pinch.approach,beyond:pinch.beyond,passedThroat,passedFirstKing,seenContacts:[...seenContacts]} : {}),
 movingTicks,outwardTicks,registeredOutward,distanceM:+distanceM.toFixed(3),outwardGalleryTicks,
 outwardGallerySandGainM:+outwardGallerySandGainM.toFixed(4),peakGallerySandM:+peakGallerySandM.toFixed(4),
 escapeStarts:s.events.filter(e=>e.type==='state' && e.detail.startsWith('escape_burial_start ')).length,
 furthestZ:+furthestZ.toFixed(3),stop,log},null,2));

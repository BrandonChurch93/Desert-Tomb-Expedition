// The test supplies the clock, not the movement. No setter for player or puzzle state is exposed.
import config from './config/showcase.json';
import {bindDesktopControls} from './src/ui/desktop-controls';
import {buildLayoutColliders} from './src/scenes/colliders';
import {dropHeldLive, interactLive, liveNumbers, stepLiveTicks} from './src/walk/live-step';
import {WalkSimulation} from './src/walk/simulation';
import {BURIAL_FIRE_TROUGHS, BURIAL_MASK, BURIAL_SARCOPHAGUS as box} from './src/world/burial/spec';
import {stageEntrance} from './reports/burial/desktop-mask-status204/walk';
const n=liveNumbers(config), sim=new WalkSimulation(config.seed,n.tickHz), s=sim.state, w=s.walker;
const solids=buildLayoutColliders(), keys=new Set<string>(), actions:string[]=[];
stageEntrance(sim);
let yaw=0,pitch=0,distance=0,maxStep=0,drags=0,trustedKeyDown=0,trustedMouseMoves=0;
const sync=()=>{for(const c of solids)if(c.escapeOnly)c.active=s.mechanisms.escapeActive;};
const canvas=document.querySelector('canvas')!;
window.addEventListener('keydown',e=>{if(e.isTrusted)trustedKeyDown++;});
canvas.addEventListener('mousedown',e=>{if(e.isTrusted)drags++;});
window.addEventListener('mousemove',e=>{if(e.isTrusted)trustedMouseMoves++;});
bindDesktopControls(canvas,window,keys,{
  dismissNote(){}, use(){actions.push(interactLive(sim,n).action);sync();},
  drop(){actions.push(dropHeldLive(sim,solids,n).action);sync();},
  look(dx,dy){yaw-=dx*0.0025;pitch-=dy*0.0025;}
});
function snapshot(){return {tick:s.tick,x:w.x,y:w.y,z:w.z,eye:w.eyeY,yaw:w.yaw,pitch:w.pitch,
  area:s.areaId,mask:s.tools.inventory.mask.location,maskAt:[...s.tools.positions.mask],
  setbacks:s.danger.setBackCount,furthest:s.mechanisms.escapeFurthestRoom,state:s.stateId,
  kings:s.mechanisms.escapeKingsToppled,scorpionDefeated:s.mechanisms.scorpionDefeated,
  scorpionActive:solids.find(c=>c.name==='Giant scorpion')?.active,
  fallenKingActive:solids.find(c=>c.name.startsWith('Fallen king across'))?.active,
  escapeStarts:s.events.filter(e=>e.type==='state'&&e.detail.startsWith('escape_burial_start ')).length,
  distance,maxStep,actions:[...actions],drags,trustedKeyDown,trustedMouseMoves};}
function advance(ticks:number){
  if(!Number.isInteger(ticks)||ticks<0||ticks>n.tickHz*8)throw Error('out of clock range');
  for(let i=0;i<Math.max(1,ticks);i++){
    sync();const x=w.x,z=w.z;
    stepLiveTicks(sim,solids,n,{forward:Number(keys.has('KeyW'))-Number(keys.has('KeyS')),
      right:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),turn:0,run:false,yawDelta:yaw,pitchDelta:pitch},ticks===0?0:1);
    yaw=pitch=0;const delta=Math.hypot(w.x-x,w.z-z);distance+=delta;maxStep=Math.max(maxStep,delta);
  }
  return snapshot();
}
Object.assign(window,{inputCheck:{snapshot,advance,hz:n.tickHz,speed:n.walkSpeedMps,
  points:{fire:BURIAL_FIRE_TROUGHS.leftShort.centre,lock:box.lockCentre,mask:BURIAL_MASK.centre,
    lid:[box.lidRestCentre[0]-box.lidSize[0]/2,box.lidRestCentre[1],box.lidRestCentre[2]]}}});

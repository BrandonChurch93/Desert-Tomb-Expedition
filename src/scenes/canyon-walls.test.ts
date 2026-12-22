import { describe, expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import config from '../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision, type BoxCollider } from './colliders';
import { WalkSimulation } from '../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../walk/live-step';

type Wall = BoxCollider & { drawnYaw?: boolean };
type Point = readonly [number, number];
const walls: Wall[] = buildLayoutColliders();
const former = walls.map(c => (c.unit === 'camp' && c.kind === 'rock' && c.drawnYaw) ? { ...c, drawnYaw: false } : c);
const bent = walls.filter(c => c.unit === 'camp' && c.kind === 'rock' && c.turnYRad !== 0);
const fallenKing = walls.filter(
  c => c.unit === 'escape' && c.kind === 'statue' && c.escapeOnly === true && c.name === 'Fallen king across the aisle (King 2 in P12), broken open at the waist',
);
const live = liveNumbers(config);
const radius = live.bodyWidthM / 2;
const bend: Point = [0,22];
const mouth: Point = [4.589,28.553];
const start: Point = [25.556,55.011];

function drawnDistance(c: Wall, x: number, z: number) {
  const toLocal = new Matrix4().makeRotationY(c.turnYRad).setPosition(...c.centre).invert();
  const v = new Vector3(x,c.centre[1],z).applyMatrix4(toLocal);
  const dx = Math.abs(v.x)-c.size[0]/2, dz = Math.abs(v.z)-c.size[2]/2;
  return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(Math.max(dx,dz),0);
}
function walker([x,z]: Point) {
  const sim = new WalkSimulation(config.seed,config.clock.tickHz);
  Object.assign(sim.state.walker,{x,z,y:-1.2});
  return sim;
}
function step(sim: WalkSimulation, solids: Wall[], dx: number, dz: number, run: boolean) {
  sim.state.walker.yaw=Math.atan2(-dx,-dz);
  stepLiveTicks(sim,solids,live,{forward:1,right:0,turn:0,run},1);
}
function route(solids: Wall[], run: boolean) {
  const span = Math.hypot(start[0]-mouth[0],start[1]-mouth[1]);
  const points: Point[] = [start,[26.3,53],[25.5,50],
    [mouth[0]+10*(start[0]-mouth[0])/span,mouth[1]+10*(start[1]-mouth[1])/span],mouth,bend,[0,12]];
  const sim = walker(start), w = sim.state.walker, frames: Point[] = [];
  const stride = (run ? live.runSpeedMps : live.walkSpeedMps)/live.tickHz;
  for (const [x,z] of [...points.slice(1),...points.slice(0,-1).reverse()]) {
    let remaining = 8000;
    while (Math.hypot(x-w.x,z-w.z)>stride && remaining-- > 0) {
      step(sim,solids,x-w.x,z-w.z,run);
      frames.push([w.x,w.z]);
    }
    expect(Math.hypot(x-w.x,z-w.z)).toBeLessThanOrEqual(stride);
  }
  return frames;
}

describe('drawn canyon and live walking contacts', () => {
  // Commit 148ec8f generalised canyonDrawnYaw to drawnYaw and opted in the escape fallen king (see fallen-king-contact.test.ts).
  it('only the two camp bent rock boxes and the escape fallen king opt into drawnYaw across the whole world', () => {
    expect(bent).toHaveLength(2);
    expect(fallenKing).toHaveLength(1);
    // Rulings 538my, 538nc and 538ne (Dig Camp): seven camp props are turned as drawn too, by name; `former` undoes the rocks only.
    expect(walls.filter(c => c.drawnYaw && c.kind !== 'prop')).toEqual([...bent, ...fallenKing]);
    expect(walls.filter(c => c.drawnYaw && c.kind === 'prop').map(c => `${c.unit}/${c.category}`)).toEqual(Array(7).fill('camp/obstacle'));
    expect(former.filter((c, i) => c !== walls[i])).toHaveLength(2);
  });
  it.each([false,true])('meets both visible faces at one body radius at seven stations, running=%s', run => {
    const now: number[]=[], old: number[]=[];
    for (const c of bent) {
      const {x: ux,z: uz}=new Vector3(1,0,0).applyAxisAngle(new Vector3(0,1,0),c.turnYRad);
      const [vx,vz]=[-uz,ux];
      const side = Math.sign((c.centre[0]-bend[0])*ux+(c.centre[2]-bend[1])*uz);
      for (let m=1;m<=7;m++) {
        for (const [solids,bag] of [[walls,now],[former,old]] as const) {
          const sim=walker([bend[0]+m*vx,bend[1]+m*vz]);
          for(let k=0;k<300;k++) step(sim,solids,side*ux,side*uz,run);
          bag.push(drawnDistance(c,sim.state.walker.x,sim.state.walker.z));
        }
      }
    }
    console.log('Canyon face centre distances (m)',{run,stations:now.length,corrected:[Math.min(...now),Math.max(...now)],oldMin:Math.min(...old)});
    expect(Math.min(...old)).toBeLessThan(-1);
    for (const distance of now) expect(distance).toBeCloseTo(radius,5);
  });
  it.each([false,true])('reaches the court and returns to camp on exactly the old centreline, running=%s',run=>{
    const before=route(former,run), after=route(walls,run);
    expect(after.length).toBeGreaterThan(300);
    expect(after).toEqual(before);
    console.log('Canyon centreline identical ticks',{run,ticks:after.length});
  });
  it('leaves collision answers unchanged away from the rocks, including the camp',()=>{
    let seed=20261206, changed=0, camp=0;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const names=new Set(bent.map(c=>c.name));
    for(let i=0;i<60000;i++){
      const x=-35+rand()*75,z=-2+rand()*62;
      const a=resolveHorizontalCollision(x,-1.2,z,radius,live.eyeHeightM,former);
      const b=resolveHorizontalCollision(x,-1.2,z,radius,live.eyeHeightM,walls);
      const differs=a.x!==b.x||a.z!==b.z||a.collidedWith.join()!==b.collidedWith.join();
      if(differs) {changed++; expect([...a.collidedWith,...b.collidedWith].some(n=>names.has(n))).toBe(true);}
      if(x>12&&z>40) {camp++;if(differs) throw new Error('Unexpected change on camp ground');}
    }
    expect(changed).toBeGreaterThan(0);expect(camp).toBe(7306);
    console.log('Canyon sample field',{tested:60000,changed,unchangedCamp:camp});
  });
});

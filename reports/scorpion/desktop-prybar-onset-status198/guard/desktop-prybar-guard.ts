// Test candidate. The integration patch puts this module in src/walk only when explicitly applied.
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { pickUpTool, stepToolSystem } from '../hands/tools';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import type { BlockoutScene } from '../scenes/blockout';
import type { WalkSimulation } from './simulation';

type Reply = {action:string;detail:string};
const reply = (action:string, detail:string):Reply => ({action,detail});
const smooth = (x:number) => {const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
const mixes = (a:number[],b:number[],u:number) => a.map((v,i)=>v+(b[i]-v)*smooth(u));
// Local to the player's eye; no mesh, aim or target position is used to aim the animation.
const rest=[.22,-.16,-.48,.13,-.24,.08], wind=[.32,-.08,-.37,-.70,-.34,-.41];
const follow=[-.15,-.69,-.94,.95,.30,.34], belt=[.37,-.65,-.26,.65,-.22,.55];
const DRAW=0.20, WIND=0.12, DRIVE=0.30, END=0.60;
const visible=(o:T.Object3D) => {for(let p:T.Object3D|null=o;p;p=p.parent)if(!p.visible)return false;return true};
const copies=new WeakMap<T.BufferGeometry,T.BufferGeometry>();
function collisionCopy(g:T.BufferGeometry){
  let c=copies.get(g);
  if(!c){c=g.clone();c.boundsTree=new MeshBVH(c);copies.set(g,c)}
  return c;
}

export class ContactOnset {
  private lastTick = -Infinity;
  private touching: boolean | null = null;
  private cohort = '';
  reset(){this.lastTick=-Infinity;this.touching=null;this.cohort=''}
  sample(tick:number,drive:boolean,touching:boolean|null,cohort:string){
    if(tick<=this.lastTick)return false;
    const began=drive && touching===true && this.touching===false &&
      this.lastTick===tick-1 && cohort!=='' && this.cohort===cohort;
    this.lastTick=tick;this.touching=touching;this.cohort=cohort;
    return began;
  }
}
export class DesktopPrybar {
  readonly onset=new ContactOnset();
  draw=-Infinity; start=-Infinity; scored=false; swing=0; lastAction=''; lastTick=-1;
  ownsHands=false; sim:WalkSimulation|null=null;
  readonly offset=new T.Matrix4(); readonly world=new T.Matrix4();
  readonly position=new T.Vector3(); readonly quat=new T.Quaternion(); readonly scale=new T.Vector3();
  reset(b?:BlockoutScene|null){
    if(b){if(this.ownsHands)this.release(b);b.desktopScorpionDriven=false}
    this.onset.reset();this.sim=null;this.draw=this.start=-Infinity;this.scored=false;this.swing=0;this.lastAction='';this.lastTick=-1;
  }
  release(b:BlockoutScene){
    if(!this.ownsHands)return;
    for(const id of ['torch','prybar'] as const){
      const o=b.toolMeshes.get(id);
      if(o && (o.parent===b.handsPair.left.toolMount||o.parent===b.handsPair.right.toolMount)){
        b.toolsGroup.add(o);o.rotation.set(0,0,0);
      }
    }
    b.handsPair.root.visible=false;this.ownsHands=false;
  }
  // Only a genuinely held object is attached. Never summon an unowned torch, bar or key.
  place(sim:WalkSimulation,b:BlockoutScene,cam:T.Camera){
    const s=sim.state,inv=s.tools.inventory,h=b.handsPair;
    if(!Number.isFinite(this.draw)||s.areaId!=='7'||inv.prybar.location!=='main_hand'||s.mechanisms.escapeActive){
      if(this.ownsHands){this.release(b);b.syncTools(s.tools)}
      if(inv.prybar.location!=='main_hand')this.draw=this.start=-Infinity;
      return;
    }
    this.ownsHands=true;h.root.visible=true;h.left.root.visible=true;h.right.root.visible=true;
    const bar=b.toolMeshes.get('prybar');if(!bar)return;
    if(bar.parent!==h.right.toolMount){h.right.setGrip('prybar');h.right.toolMount.add(bar);
      bar.position.set(0,-.06,0);bar.rotation.set(-.24,-.35,-.10,'XYZ')}
    bar.visible=true;
    const torch=b.torchAsset.root;
    if(inv.torch.location==='other_hand'){
      if(torch.parent!==h.left.toolMount){h.left.setGrip('torch');h.left.toolMount.add(torch);
        torch.position.set(0,-.08,0);torch.rotation.set(-.20,0,.08,'XYZ')}
      torch.visible=true;b.torchAsset.update(s.elapsedSeconds,inv.torch.lit);
    }else if(torch.parent===h.left.toolMount){b.toolsGroup.add(torch);b.syncTools(s.tools)}
    h.left.root.visible=inv.torch.location==='other_hand';
    h.left.root.position.set(-.22,-.13,-.54);h.left.root.rotation.set(.14,.24,-.12);
    const d=(s.tick-this.draw)/s.tickHz,t=(s.tick-this.start)/s.tickHz;
    const p=d<DRAW?mixes(belt,rest,d/DRAW):t<=WIND?mixes(rest,wind,t/WIND):
      t<=DRIVE?mixes(wind,follow,(t-WIND)/(DRIVE-WIND)):t<END?mixes(follow,rest,(t-DRIVE)/(END-DRIVE)):rest;
    h.right.root.position.set(p[0],p[1],p[2]);h.right.root.rotation.set(p[3],p[4],p[5],'XYZ');
    cam.updateWorldMatrix(true,false);h.root.parent?.updateWorldMatrix(true,false);
    this.world.copy(cam.matrixWorld);
    if(h.root.parent)this.world.premultiply(this.offset.copy(h.root.parent.matrixWorld).invert());
    this.world.decompose(this.position,this.quat,this.scale);
    h.root.position.copy(this.position);h.root.quaternion.copy(this.quat);h.root.scale.copy(this.scale);
    h.root.updateWorldMatrix(true,true);
  }
  use(sim:WalkSimulation):Reply|null{
    const s=sim.state,m=s.mechanisms,i=s.tools.inventory,w=s.walker;
    if(s.areaId!=='7'||!m.scorpionEmerged||m.scorpionDefeated||m.escapeActive)return null;
    if((s.tick-this.draw)/s.tickHz<DRAW)return reply('drawing','Still drawing the pry bar');
    if((s.tick-this.start)/s.tickHz<END)return reply('recovering','Finish this swing first');
    if(i.prybar.location==='rides_at' && i.prybar.everPickedUp){
      const dx=m.scorpionPosition[0]-w.x,dz=m.scorpionPosition[2]-w.z,d=Math.hypot(dx,dz);
      if(d>3.2||(-Math.sin(w.yaw)*dx-Math.cos(w.yaw)*dz)<.5*d)return null;
      if(i.mask.location==='main_hand'||i.torch.location==='main_hand')return reply('blocked','Free the main hand first');
      pickUpTool(s.tools,'prybar','main');stepToolSystem(s.tools,0,[w.x,w.y,w.z],w.eyeY-w.y,false);
    }else if(i.prybar.location!=='main_hand'||!i.prybar.everPickedUp)return null;
    if(!Number.isFinite(this.draw)){this.draw=s.tick;return reply('draw_prybar','Draw the pry bar');}
    this.onset.reset();this.start=s.tick;this.scored=false;this.swing++;return reply('swing_prybar','Swing the pry bar');
  }
  beforePose(sim:WalkSimulation,b:BlockoutScene){
    if(this.sim!==sim){this.reset(b);this.sim=sim}
    const s=sim.state,m=s.mechanisms,r=b.scorpionRig;
    if(s.tick===this.lastTick)return;
    this.lastTick=s.tick;
    if(!m.scorpionEmerged||m.escapeActive||s.areaId!=='7'){
      if(b.desktopScorpionDriven){this.reset(b);r.resetToRest();this.sim=sim}
      return;
    }
    if(m.scorpionDefeated){b.desktopScorpionDriven=false;return}
    const first=!b.desktopScorpionDriven;b.desktopScorpionDriven=true;
    if(first){r.resetToRest();this.lastAction='emerge';r.setAction({action:'emerge',targetXZ:[SCORPION_FIGHT_POS[0],SCORPION_FIGHT_POS[2]]})}
    const settled=Math.hypot(r.bodyGroup.position.x-SCORPION_FIGHT_POS[0],r.bodyGroup.position.z-SCORPION_FIGHT_POS[2])<.10;
    if(settled||this.lastAction!=='emerge'){
      const cycle=s.elapsedSeconds%3;
      const a=m.scorpionTailRaised?'hiss':cycle>=2.4&&cycle<2.77?'strike':'rest';
      if(a!==this.lastAction){r.setAction({action:a});this.lastAction=a}
    }
    r.step();r.root.updateWorldMatrix(true,true);
    r.bodyGroup.getWorldPosition(this.position);m.scorpionPosition=[this.position.x,this.position.y,this.position.z];
  }
  afterPose(sim:WalkSimulation,b:BlockoutScene){
    const s=sim.state,m=s.mechanisms,t=(s.tick-this.start)/s.tickHz;
    const unknown=()=>{this.onset.sample(s.tick,false,null,'')};
    if(!this.ownsHands||!b.desktopScorpionDriven||this.scored||!Number.isFinite(t)||t<0||t>DRIVE||
       !m.scorpionEmerged||m.scorpionDefeated||m.escapeActive||s.tools.inventory.prybar.location!=='main_hand'){unknown();return}
    // Both subsets are actual visible GLB meshes in the pose that remains for drawing.
    const bar=b.toolMeshes.get('prybar');if(!bar||bar.parent!==b.handsPair.right.toolMount){unknown();return}
    bar.updateWorldMatrix(true,true);b.scorpionRig.root.updateWorldMatrix(true,true);
    const bats:T.Mesh[]=[];
    bar.traverse(o=>{if(o instanceof T.Mesh && o.userData.heroTool===true && o.userData.toolId==='prybar' && visible(o))bats.push(o)});
    const parts:T.Mesh[]=[];
    b.scorpionRig.root.traverse(o=>{
      if(o instanceof T.Mesh && o.userData.heroAsset==='blender_scorpion_r1' && visible(o))parts.push(o);
    });
    if(!bats.length||!parts.length){unknown();return}
    const cohort=bats.map(o=>o.id).join(',')+'/'+parts.map(o=>o.id).join(',');
    let part='';
    for(const o of parts){
      for(const bat of bats){
        this.offset.copy(o.matrixWorld).invert().multiply(bat.matrixWorld);
        if(collisionCopy(o.geometry).boundsTree!.intersectsGeometry(collisionCopy(bat.geometry),this.offset)){part=o.name;break}
      }
      if(part)break;
    }
    // Separation must be observed on the previous simulation tick, on this swing and mesh set.
    if(!this.onset.sample(s.tick,t>WIND,part!=='',cohort))return;
    this.scored=true;m.scorpionHitsTaken++;m.scorpionDefeated=m.scorpionHitsTaken>=m.scorpionHitsRequired;
    s.stateId=m.scorpionDefeated?'gallery_scorpion_defeated':'gallery_scorpion_fight';
    s.events.push({tick:s.tick,type:'mechanism',detail:'Desktop pry bar: '+this.swing+' touched '+part});
  }
}

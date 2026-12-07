// Generate scoring-only experimental variants. Revisions must match their retained input exactly.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);
let s=fs.readFileSync(input,'utf8');
function once(a,b){assert.equal(s.split(a).length,2,'missing or ambiguous: '+a);s=s.replace(a,()=>b)}
once('export class DesktopPrybar {',`export class ContactOnset {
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
  readonly onset=new ContactOnset();`);
once('this.sim=null;this.draw=this.start=-Infinity;', 'this.onset.reset();this.sim=null;this.draw=this.start=-Infinity;');
once('this.start=s.tick;this.scored=false;this.swing++;','this.onset.reset();this.start=s.tick;this.scored=false;this.swing++;');
once(`if(!this.ownsHands||!b.desktopScorpionDriven||this.scored||t<=WIND||t>DRIVE||
       !m.scorpionEmerged||m.scorpionDefeated||m.escapeActive||s.tools.inventory.prybar.location!=='main_hand')return;`,
`const unknown=()=>{this.onset.sample(s.tick,false,null,'')};
    if(!this.ownsHands||!b.desktopScorpionDriven||this.scored||!Number.isFinite(t)||t<0||t>DRIVE||
       !m.scorpionEmerged||m.scorpionDefeated||m.escapeActive||s.tools.inventory.prybar.location!=='main_hand'){unknown();return}`);
once("if(!bar||bar.parent!==b.handsPair.right.toolMount)return;", "if(!bar||bar.parent!==b.handsPair.right.toolMount){unknown();return}");
once(`    let part='';
    b.scorpionRig.root.traverse(o=>{
      if(part||!(o instanceof T.Mesh)||o.userData.heroAsset!=='blender_scorpion_r1'||!visible(o))return;
      for(const bat of bats){`,
`    const parts:T.Mesh[]=[];
    b.scorpionRig.root.traverse(o=>{
      if(o instanceof T.Mesh && o.userData.heroAsset==='blender_scorpion_r1' && visible(o))parts.push(o);
    });
    if(!bats.length||!parts.length){unknown();return}
    const cohort=bats.map(o=>o.id).join(',')+'/'+parts.map(o=>o.id).join(',');
    let part='';
    for(const o of parts){
      for(const bat of bats){`);
once(`    });
    if(!part)return;`,`      if(part)break;
    }
    // Separation must be observed on the previous simulation tick, on this swing and mesh set.
    if(!this.onset.sample(s.tick,t>WIND,part!=='',cohort))return;`);
fs.writeFileSync(output,s);

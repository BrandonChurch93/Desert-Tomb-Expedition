// Run from the repository root. Read the stored measurements; do not start a walk or render.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const dir=dirname(resolve(process.argv[1])), base=dirname(dir), req=createRequire(resolve('package.json'));
const bytes=n=>fs.readFileSync(join(base,n)), json=n=>JSON.parse(bytes(n));
const id=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const digest=b=>createHash('sha256').update(b).digest('hex');
function earlier(n,h) {
 const file=join(base,n);
 const local=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0);
 const b=local.length?local:execFileSync('gh',['api','-H','Accept: application/vnd.github.raw+json','repos/BrandonChurch93/Desert-Tomb-Expedition/git/blobs/'+h]);
 assert.equal(id(b),h);return JSON.parse(b);
}
const old=json('as-written.json'), round2=earlier('r2-near.json','93a457653a41e69d8341ca30cc0585ca56780d95'), side2=earlier('r2-offset.json','7a754dac4bc97bde8e7aff7bc502e09d808bac57');
assert.equal(id(bytes('as-written.json')),'bfef0e9c6ee649d16d9c75eef23fa60a4014a9fd');
const orig=json('guard/original-guard.json'), rev=json('guard/near-guard.json'), off=json('guard/offset-guard.json');
const actual=[...orig.variants,...rev.variants,...off.variants];assert.deepEqual([orig,rev,off].map(d=>d.variants.length),[2,2,1]);
const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const positions=rs=>rs.map(({hits,...r})=>r), inputs=rs=>rs.map(({hits,delta,...e})=>e);
const pairs=[
 ['original near',old.variants[0],orig.variants[0]],['original already touching',old.variants[1],orig.variants[1]],
 ['revised near',round2.variants[0],rev.variants[0]],['revised 10 cm to the side',side2.variants[0],off.variants[0]]];
for(const [n,a,b] of pairs){
 assert.deepEqual(a.station,b.station,n);assert.deepEqual(inputs(a.input),inputs(b.input),n);
 for(const key of ['drawRows','rows'])assert.deepEqual(positions(a[key]),positions(b[key]),n+' '+key);
}
for(const d of [old,round2,side2,orig,rev,off]){
 assert.equal(d.settings.seed,1922);assert.equal(d.settings.hz,60);assert.equal(d.settings.warm,300);assert.equal(d.settings.pitch,0);
 assert.deepEqual(d.calibration,[{gapM:.25,intersected:false},{gapM:0,intersected:true}]);
 assert.deepEqual(d.batch.delta,d.batch.target);assert(d.batch.dragDidNotUse);
 for(const [p,h] of Object.entries(d.inputs)){
  const file=fs.existsSync(join(base,p))?join(base,p):p;assert.equal(digest(fs.readFileSync(file)),h,p);
 }
}
for(const v of actual){
 assert.deepEqual(v.drawRows.map(r=>r.tick),seq(300,312));assert.deepEqual(v.rows.map(r=>r.tick),seq(312,351));
 assert.equal(v.input.length,12);assert(v.checks.every(c=>c.pass));assert.deepEqual(v.drawIntersections,[]);assert.equal(v.drawMaxHits,0);
 const ov=v.rows.filter(r=>r.barInDrawTree&&r.parts.length).map(r=>r.tick);
 assert.deepEqual(ov,v.overlapTicks);assert.equal(v.rows.filter((r,i)=>i&&r.hits>v.rows[i-1].hits).length,v.damageTicks.length);
 const newContact=v.rows.filter((r,i)=>i>0&&r.tick-v.swingTick>7.2&&r.tick-v.swingTick<=18&&r.barInDrawTree&&v.rows[i-1].barInDrawTree&&r.parts.length&&!v.rows[i-1].parts.length).map(r=>r.tick).slice(0,1);
 assert.deepEqual(newContact,v.damageTicks);
}
assert.deepEqual(old.variants[1].damageTicks,[320]);
assert.deepEqual(orig.variants[1].overlapTicks,seq(312,335));assert.deepEqual(orig.variants[1].damageTicks,[]);
assert.deepEqual(rev.variants[1].overlapTicks,seq(312,337));assert.deepEqual(rev.variants[1].damageTicks,[]);
const near=rev.variants[0];assert.deepEqual(near.damageTicks,[329]);assert.deepEqual(near.overlapTicks,seq(329,332));
assert.equal(near.rows.find(r=>r.tick===328).gapM,.00251264);
assert(near.rows.filter(r=>near.overlapTicks.includes(r.tick)).every(r=>r.parts.length===1&&r.parts[0]==='scorpion_claw_upper_mesh_L'));
assert.equal(near.rows.find(r=>r.tick===333).gapM,.0052322);
assert.equal(orig.variants[0].minGapM,.26048902);assert.equal(off.variants[0].minGapM,.04618082);
assert.deepEqual([orig.variants[0].damageTicks,off.variants[0].damageTicks],[[],[]]);
const src=bytes('guard/desktop-prybar-guard.ts').toString(),k=src.indexOf('export class ContactOnset {'),end=src.indexOf('export class DesktopPrybar {',k);
assert(k>0&&end>k);const js=req('esbuild').transformSync(src.slice(k,end),{loader:'ts',format:'esm'}).code;
const {ContactOnset}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const A='bar/parts',B='bar/different-parts',e=(t,d,touch,c=A)=>[t,d,touch,c];
const examples=[
 ['no previous observation',[e(10,true,true)],[]],
 ['first drive contact',[e(9,false,false),e(10,true,true),e(11,true,true)],[10]],
 ['already touching',[e(9,false,true),e(10,true,true)],[]],
 ['missing sample',[e(8,false,false),e(9,false,null,''),e(10,true,true)],[]],
 ['skipped simulation tick',[e(8,false,false),e(10,true,true)],[]],
 ['changed mesh set',[e(9,false,false),e(10,true,true,B)],[]],
 ['first contact only in wind-up',[e(8,false,false),e(9,false,true),e(10,true,true)],[]],
 ['duplicate simulation tick',[e(9,false,false),e(9,true,true),e(10,true,true)],[10]],
 ['swing reset',[e(9,false,false),'reset',e(10,true,true)],[]],
 ['genuine re-entry during drive',[e(8,false,true),e(9,true,false),e(10,true,true)],[10]]
];
for(const [n,es,expected] of examples){const g=new ContactOnset(),found=[];for(const z of es){if(z==='reset'){g.reset();continue;}if(g.sample(...z))found.push(z[0]);}assert.deepEqual(found,expected,n);}
const result={method:'Stored integration traces compared per observation; no engine rerun by this checker. State-machine examples exercise the class extracted from the candidate.',freshInvocations:3,freshStations:actual.length,controls:actual.map(v=>({station:v.station,name:v.name,minGapM:v.minGapM,overlap:v.overlapTicks,damage:v.damageTicks,failed:v.checks.filter(c=>!c.pass)})),comparison:pairs.map(([n,a,b])=>({name:n,drawRows:a.drawRows.length,swingRows:a.rows.length,inputEvents:a.input.length,allRecordedGeometryEqual:true,oldDamage:a.damageTicks,newDamage:b.damageTicks})),unitCases:examples.map(([name,_,fired])=>({name,fired,pass:true})),noUnguardedR2AlreadyOverlappingIntegration:true};
fs.writeFileSync(join(dir,'case-results.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({stations:actual.length,pairs:pairs.length,drawAndSwingSamplesPerPair:53,unitExamples:examples.length,failed:actual.flatMap(v=>v.checks.filter(c=>!c.pass))}));

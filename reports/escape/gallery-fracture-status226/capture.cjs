// One local staged comparison. Never runs the fracture generator or the game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),ts=require('typescript');
const {run}=require('../gallery-contact-status216/capture.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
const source=path.resolve(__dirname,'../gallery-return-status208/capture-scene.js');
const sf=ts.createSourceFile(source,fs.readFileSync(source,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const fn=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='mountedCost');
assert(fn,'Missing mounted-group counter');
const plugins=[{name:'fracture-inspection',setup(b){
  b.onResolve({filter:/^fixture:mounted-cost$/},()=>({path:'cost',namespace:'fracture'}));
  b.onLoad({filter:/.*/,namespace:'fracture'},()=>({contents:"import * as T from 'three';\nexport "+fn.getText(sf),resolveDir:root,loader:'js'}));
  b.onLoad({filter:/fractured-king\.glb$/},a=>({contents:fs.readFileSync(a.path),loader:'binary'}));
}}];
const assetPattern=/^\/assets\/(?:escape|gallery\/architecture)\/[\w./-]+$/;
const name=(id,t,size,ext)=>'Desert Tomb Expedition - Work in Progress '+id+' - Gallery - '+t+' - '+size+'.'+ext;
const shots=[
  name(3921,'The Earlier Smooth Robe','960x540','jpg'),
  name(3922,'The Carved Robe across the Aisle','960x540','jpg'),
  name(3923,'Pleats and Exposed Stone at the Break','960x540','jpg'),
  name(3924,'Original and Lighter Rubble','1920x540','jpg'),
  name(3925,'Passing the Two Fallen Kings','1280x360','mp4')
];
const data=url=>{assert(url.startsWith('data:image/jpeg;base64,'));return Buffer.from(url.slice(url.indexOf(',')+1),'base64');};
const sha=b=>createHash('sha256').update(b).digest('hex');
async function capture({page,rig,faults,dest}){
  const media=path.join(dest,'media'),file=i=>path.join(media,shots[i]),result=path.join(dest,'measurements.json');
  assert(!fs.existsSync(result)&&shots.every((_,i)=>!fs.existsSync(file(i))),'Use a fresh destination');
  const id='escape_fallen_king',original=rig.before.rows.find(r=>r.name===id),trial=rig.after.rows.find(r=>r.name===id);
  assert.equal(original.triangles,1046);assert.equal(trial.triangles,4788);
  assert.equal(rig.earlier.rows.find(r=>r.name===id).triangles,873);
  assert.equal(rig.statueOnly.triangles-rig.before.triangles,trial.triangles-original.triangles);
  const debris=['escape_falling_ceiling_chunks','escape_falling_rubble_blocks'];
  for(const [i,n] of debris.entries()){const a=rig.before.rows.find(r=>r.name===n),b=rig.after.rows.find(r=>r.name===n);
    assert.equal(a.instances,[12,24][i]);assert.equal(a.instances,b.instances);assert.equal(a.perInstance,748);assert.equal(b.perInstance,rig.block.trialTriangles);}
  assert.deepEqual(rig.before.rows.filter(r=>r.name!==id&&!debris.includes(r.name)),rig.after.rows.filter(r=>r.name!==id&&!debris.includes(r.name)));
  assert.equal(rig.statueOnly.triangles-rig.geometryOnly.triangles,36*(748-rig.block.trialTriangles));
  assert.equal(rig.geometryOnly.triangles,rig.after.triangles);assert.equal(rig.before.draws,rig.after.draws);
  assert.equal(rig.geometryOnly.decodedBytes-rig.before.decodedBytes,4*1*4);
  assert.equal(rig.after.decodedTextures,rig.geometryOnly.decodedTextures);
  assert.equal(rig.maps.length,7);assert.equal(new Set(rig.maps.map(row=>row.asset)).size,7);
  for(const row of rig.maps)assert.deepEqual(row.maps.map(t=>[t.width,t.height]),[[512,512],[512,512],[256,256]]);
  assert.equal(rig.geometryOnly.decodedBytes-rig.after.decodedBytes,7*4*(3*1024**2-2*512**2-256**2));
  assert.equal(rig.floorTriangles,2);assert(rig.unchangedInstanceTransforms);
  assert.deepEqual(rig.parts.map(p=>p.name),['Lower half','Upper half','Spall 1','Spall 2','Spall 3','Spall 4']);
  assert.deepEqual(rig.placement.find(p=>p.part==='floor').position,[0,-3.5,-87.35]);
  assert.deepEqual(rig.placement.find(p=>p.id==='Plinth, left 8').position,[-3.45,-3.15,-99.9]);
  assert.deepEqual(rig.placement.find(p=>p.id==='Plinth, right 8').position,[3.45,-3.15,-99.9]);
  assert.equal(rig.eyeHeightM,1.65);assert.equal(rig.unchangedTippingGeometryAndPose,true);
  const still=[],controls=[],frames=[],pathSamples=[],fps=24,count=72;
  for(const mode of ['earlier','revised','detail','rubble']){
    const s=await page.evaluate(m=>window.still(m),mode);still.push(data(s.data));controls.push(s.controls);
  }
  assert.deepEqual(controls[0],controls[1]);assert.notDeepEqual(controls[1].eye,controls[2].eye);
  assert.notEqual(sha(still[0]),sha(still[1]));
  for(let i=0;i<count;i++){
    const s=await page.evaluate(([i,n])=>window.motion(i,n),[i,count]);frames.push(data(s.data));pathSamples.push(s.controls);
    if(i===0||i===count-1)console.log('Camera sample',i,JSON.stringify(s.controls));
  }
  for(const c of [...controls,...pathSamples])assert(Math.abs(c.height-1.65)<1e-7);
  assert.deepEqual(faults,[]);assert.equal(new Set(frames.map(sha)).size,count);
  execFileSync('ffmpeg',['-n','-v','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-an','-map_metadata','-1','-c:v','libx264','-preset','fast','-crf','15','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',file(4)],
    {input:Buffer.concat(frames),maxBuffer:1024*1024});
  still.forEach((b,i)=>fs.writeFileSync(file(i),b,{flag:'wx'}));
  const files=shots.map((name,i)=>{const b=fs.readFileSync(file(i));return {name,bytes:b.length,sha256:sha(b)};});
  fs.writeFileSync(result,JSON.stringify({...rig,fps,count,order:['earlier smooth robe','revised carved robe'],controls,pathSamples,files,faults},null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({cost:[rig.before,rig.after].map(x=>[x.triangles,x.draws,x.decodedMiB]),contacts:rig.parts.map(p=>[p.name,p.minGapM,p.contactsWithin1mm,p.supportSpanM]),
    baselineGap:rig.oldContacts.minGapM,frames:count,files:files.map(f=>f.bytes)}));
}
run({entry:path.join(__dirname,'scene.js'),work:path.join(root,'out/work/status226'),dest,assetPattern,plugins},capture).catch(e=>{console.error(e);process.exitCode=1;});

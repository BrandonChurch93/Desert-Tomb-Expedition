// Reuse the saved Status 228 input stream; never synthesize another walk.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),ts=require('typescript');
const {run}=require('../gallery-contact-status216/capture.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
function exact(file,name){
  const f=path.join(root,file),s=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
  const fn=s.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);assert(fn,name);return fn.getText(s);
}
const cost="import * as T from 'three';\nexport "+exact('reports/escape/gallery-return-status208/capture-scene.js','mountedCost');
const fov=exact('src/core/engine.ts','verticalFovFromHorizontal');
const plugins=[{name:'carving-compare',setup(b){
  b.onResolve({filter:/^fixture:(mounted-cost|desktop-fov)$/},a=>({path:a.path,namespace:'art'}));
  b.onLoad({filter:/.*/,namespace:'art'},a=>({contents:a.path.endsWith('cost')?cost:fov,resolveDir:root,loader:'ts'}));
  b.onLoad({filter:/fractured-king\.glb$/},a=>({contents:fs.readFileSync(a.path),loader:'binary'}));
}}];
const name=(id,t,size,ext='jpg')=>'Desert Tomb Expedition - Work in Progress '+id+' - Gallery - '+t+' - '+size+'.'+ext;
const names=[name(3943,'The Broken King across the Aisle','1920x540'),name(3944,'Exposed Stone at the Waist','1920x540'),
  name(3945,'The Fracture in Torchlight','1920x540'),name(3946,'Passing the Broken Waist by Torchlight','1280x360','mp4')];
const bytes=u=>{assert(u.startsWith('data:image/jpeg;base64,'));return Buffer.from(u.slice(u.indexOf(',')+1),'base64');};
const sha=b=>createHash('sha256').update(b).digest('hex');
const summarize=r=>[r.triangles,r.draws,r.decodedBytes];
async function capture({page,rig,faults,dest}){
  const paths=names.map(n=>path.join(dest,'media',n)),record=path.join(dest,'measurements.json');
  const checkpoint=path.join(dest,'inspection.json');
  assert([record,...paths.slice(2)].every(p=>!fs.existsSync(p)),'Refusing to overwrite an existing take');
  const recording='../gallery-belt-status231/measurements.json';
  const former=JSON.parse(fs.readFileSync(path.join(__dirname,recording),'utf8'));
  const audit=JSON.parse(fs.readFileSync(path.join(__dirname,'stone-audit.json'),'utf8'));
  assert.deepEqual(summarize(rig.before),summarize(former.before));assert.deepEqual(summarize(rig.previousFull),summarize(former.after));
  const king='escape_fallen_king',chunks=['escape_falling_ceiling_chunks','escape_falling_rubble_blocks'];
  const other=q=>q.rows.filter(r=>r.name!==king&&!chunks.includes(r.name));
  for(const set of [rig.before,rig.previousFull,rig.after])assert.deepEqual(other(set),other(rig.before));
  const a=rig.previousFull.rows.find(r=>r.name===king),b=rig.after.rows.find(r=>r.name===king);
  assert.equal(b.triangles,rig.info.parts.reduce((n,r)=>n+r.count/3,0));assert.equal(b.triangles-a.triangles,audit.addedTriangles);
  assert.deepEqual(rig.previousFull,former.after);assert.deepEqual(rig.parts.slice(2),former.parts.slice(2));
  for(let i=0;i<2;i++){
    assert.equal(rig.info.parts[i].count-former.info.parts[i].count,3*(audit.edits[i].newTriangles-audit.edits[i].priorTriangles));
    for(const key of ['name','minGapM','verticesBelow10um','contactsWithin1mm','supportSpanM','witness','floorInstances','min','max'])
      assert.deepEqual(rig.parts[i][key],former.parts[i][key],i+':'+key);
  }
  assert.deepEqual(rig.block,former.block);assert.deepEqual(rig.maps,former.maps);
  assert.equal(rig.after.triangles-rig.previousFull.triangles,b.triangles-a.triangles);
  assert.deepEqual(rig.previousFull.rows.filter(r=>r.name!==king),rig.after.rows.filter(r=>r.name!==king));
  assert.deepEqual(rig.info.parts.map(p=>[p.name,p.seatShiftM,p.settleDegrees]),former.info.parts.map(p=>[p.name,p.seatShiftM,p.settleDegrees]));
  chunks.forEach((name,i)=>{const entry=rig.after.rows.find(r=>r.name===name);assert.equal(entry.instances,[12,24][i]);assert.equal(entry.perInstance,rig.block.trialTriangles);});
  assert.equal(rig.after.draws,rig.previousFull.draws);assert.equal(rig.after.decodedBytes,rig.previousFull.decodedBytes);
  assert(rig.block.verifiedExactPatch&&rig.block.protectedFaces>0&&rig.block.components.length===3&&rig.unchangedInstanceTransforms);
  assert.equal(rig.maps.length,7);assert.equal(rig.floorTriangles,2);assert(rig.unchangedTippingGeometryAndPose);
  assert.equal(rig.parts.length,6);assert(rig.parts.every(p=>Math.abs(p.minGapM)<1e-5&&p.contactsWithin1mm>0&&p.verticesBelow10um===0));
  assert(rig.info.continuousChest&&rig.info.foldPaths===5&&rig.info.asymmetricFracture&&rig.info.forkedCrease);
  assert(rig.info.ringAudit.minForwardM>0&&rig.info.ringAudit.stepCount===720);
  const budgetPass=rig.after.triangles<=rig.budget.maxTriangles&&rig.after.draws<=rig.budget.maxDrawCalls&&rig.after.decodedBytes/1e6<=rig.budget.maxTextureMb;
  console.log('Mounted: installed / prior / revised [triangles, draws, bytes]',JSON.stringify([rig.before,rig.previousFull,rig.after].map(summarize)),
    'corner faces',rig.block.protectedFaces,'budget',budgetPass);
  const modes=['wide','detail'],trace=[],{fps,count}=former.walk,saved=former.walk.trace;
  assert.equal(count,72);assert.equal(fps,24);assert.equal(saved.length,count);
  const stills=fs.existsSync(checkpoint)?JSON.parse(fs.readFileSync(checkpoint,'utf8')):[];
  assert(stills.length<=modes.length);
  for(const [i,mode] of modes.entries()){
    if(stills[i]){
      assert.equal(stills[i].mode,mode);assert.equal(sha(fs.readFileSync(paths[i])),stills[i].sha256);
      continue; // Already validated in this take; never render the same still again.
    }
    assert(!fs.existsSync(paths[i]),'Unverified pre-existing still: '+mode);
    const {data,...r}=await page.evaluate(m=>window.still(m),mode);
    r.states.slice(1).forEach(s=>assert.deepEqual(s,r.states[0]));assert(r.changed.every(n=>n>0),'Empty comparison: '+mode);
    if(mode==='wide'){assert.deepEqual(r.states,former.stills[i].states);assert.deepEqual(r.controls,former.stills[i].controls);}
    else {assert.equal(r.controls.fov,20);assert.deepEqual(r.controls.eye,former.stills[i].controls.eye);
      assert.deepEqual(r.states[0].lights,former.stills[i].states[0].lights);assert.deepEqual(r.states[0].environment,former.stills[i].states[0].environment);}
    assert.deepEqual(faults,[]);fs.writeFileSync(paths[i],bytes(data),{flag:'wx'});
    stills.push({mode,...r,sha256:sha(fs.readFileSync(paths[i]))});
    fs.writeFileSync(checkpoint+'.next',JSON.stringify(stills,null,2)+'\n');fs.renameSync(checkpoint+'.next',checkpoint);
    console.log('Saved matched inspection:',mode,r.changed);
  }
  const preflight=await page.evaluate(()=>window.beginWalk());
  assert.deepEqual(preflight,former.preflight);
  assert.equal(preflight.footprint.length,5);assert.equal(preflight.route.length,31);assert.deepEqual(preflight.spawnContacts,[]);
  console.log('Spawn on placed floor:',JSON.stringify(preflight.footprint[0]),'forward clearance',preflight.route.at(-1).distance);
  const frames=[];
  for(let i=0;i<count;i++){
    const ref=saved[i],ticks=ref.tick-(i?saved[i-1].tick:0);
    const {data,...s}=await page.evaluate(o=>window.replayFrame(o),{ticks,input:ref.input});
    for(const key of ['input','eye','height','face','instance','yaw','pitch','torch','candela','lights','fov','matchedPose','fallenColliderActive','area','setbacks','tick','targetNdc'])
      assert.deepEqual(s[key],ref[key],'Saved '+key+' diverged at frame '+i);
    frames.push(bytes(data));trace.push(s);
    if(i===0||i===30||i===71)console.log('Sample',i,s.eye,s.targetNdc,s.tick,s.candela,s.changed);
  }
  const end=trace.at(-1),first=trace[0],events=await page.evaluate(()=>window.walkEvents());
  const moved=trace.slice(1).reduce((n,s,i)=>n+Math.hypot(s.eye[0]-trace[i].eye[0],s.eye[2]-trace[i].eye[2]),0);
  const movingTicks=trace.slice(1).reduce((n,s,i)=>n+(s.input.forward?s.tick-trace[i].tick:0),0);
  assert.deepEqual(events,[],'Replay received a live input event');assert.equal(moved,former.walk.moved);
  assert(trace.every(q=>q.area==='7'&&!q.setbacks&&!q.input.run&&q.matchedPose&&q.fallenColliderActive&&q.lights.length===1&&q.candela>0&&
    Number.isInteger(q.instance)&&Number.isInteger(q.face)&&Math.abs(q.height-rig.eyeHeightM)<1e-5&&q.changed>0));
  assert(moved>1&&Math.abs(moved-movingTicks*rig.walkSeed.walkMps/rig.walkSeed.tickHz)<.02,'Walking distance '+moved+' for '+movingTicks+' ticks');
  assert(Math.abs(end.pitch-first.pitch)>.1&&Math.max(...end.targetNdc.slice(0,2).map(Math.abs))<.55,'Missed the carving');
  assert(trace.every(q=>q.targetNdc[2]>-1&&q.targetNdc[2]<1));assert(new Set(trace.map(q=>q.candela)).size>5);
  const {data,...last}=await page.evaluate(()=>window.walkStill());assert.equal(last.tick,end.tick);assert.deepEqual(last.eye,end.eye);
  assert.deepEqual(last.states[0],last.states[1]);assert.deepEqual(last.states,former.walk.last.states);
  assert(last.changed>0);fs.writeFileSync(paths[2],bytes(data),{flag:'wx'});
  assert.deepEqual(faults,[]);
  execFileSync('ffmpeg',['-n','-v','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-an','-c:v','libx264','-preset','fast','-crf','15','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',paths[3]],
    {input:Buffer.concat(frames),maxBuffer:1048576});
  const files=paths.map((p,i)=>{const b=fs.readFileSync(p);return {name:names[i],bytes:b.length,sha256:sha(b)};});
  assert(budgetPass);fs.writeFileSync(record,JSON.stringify({...rig,budgetPass,order:['Status 231, left','Status 232, right'],
    recording,exactMatchedFrames:trace.length,protectedRubbleSameOnBothSides:true,stills,
    preflight,walk:{fps,count,duration:count/fps,moved,movingTicks,events,trace,last},files,faults},null,2)+'\n',{flag:'wx'});
  console.log('Saved',files.map(f=>f.bytes),'metres',moved,'final NDC',end.targetNdc,'elapsed ticks',end.tick-first.tick);
}
run({entry:path.join(__dirname,'scene.js'),work:path.join(root,'out/work/status232'),dest,
  assetPattern:/^\/assets\/(?:escape|gallery\/architecture)\/[\w./-]+$/,plugins},capture).catch(e=>{console.error(e);process.exitCode=1;});

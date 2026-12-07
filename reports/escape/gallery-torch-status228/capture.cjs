// One gallery start, one input stream. No game installation, recording from camp, or full film.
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
const names=[name(3926,'The Fallen King across the Aisle','1920x540'),name(3927,'Chest and Broken Waist Before and After','1920x540'),
  name(3928,'The Chipped Rubble Edge in Three Versions','1920x360'),name(3929,'The Fallen King in the Players Torchlight','1920x540'),
  name(3930,'Walking up to the Fallen King by Torchlight','1280x360','mp4')];
const bytes=u=>{assert(u.startsWith('data:image/jpeg;base64,'));return Buffer.from(u.slice(u.indexOf(',')+1),'base64');};
const sha=b=>createHash('sha256').update(b).digest('hex');
const summarize=r=>[r.triangles,r.draws,r.decodedBytes];
async function capture({page,rig,faults,dest}){
  const paths=names.map(n=>path.join(dest,'media',n)),record=path.join(dest,'measurements.json');
  const checkpoint=path.join(dest,'inspection.json'),work=path.join(root,'out/work/status228');
  assert([record,...paths.slice(3)].every(p=>!fs.existsSync(p)),'Refusing to overwrite an existing take');
  const former=JSON.parse(fs.readFileSync(path.join(__dirname,'../gallery-fracture-status226/measurements.json'),'utf8'));
  assert.deepEqual(summarize(rig.before),summarize(former.before));assert.deepEqual(summarize(rig.previousFull),summarize(former.after));
  const king='escape_fallen_king',chunks=['escape_falling_ceiling_chunks','escape_falling_rubble_blocks'];
  const other=q=>q.rows.filter(r=>r.name!==king&&!chunks.includes(r.name));
  for(const set of [rig.before,rig.previousFull,rig.after])assert.deepEqual(other(set),other(rig.before));
  const a=rig.previousFull.rows.find(r=>r.name===king),b=rig.after.rows.find(r=>r.name===king);
  assert.equal(b.triangles,rig.info.parts.reduce((n,r)=>n+r.count/3,0));assert(b.triangles>a.triangles);
  assert.equal(rig.after.triangles-rig.previousFull.triangles,b.triangles-a.triangles+36*(rig.block.trialTriangles-rig.previousBlock.trialTriangles));
  chunks.forEach((name,i)=>{const entry=rig.after.rows.find(r=>r.name===name);assert.equal(entry.instances,[12,24][i]);assert.equal(entry.perInstance,rig.block.trialTriangles);});
  assert.equal(rig.after.draws,rig.previousFull.draws);assert.equal(rig.after.decodedBytes,rig.previousFull.decodedBytes);
  assert(rig.block.verifiedExactPatch&&rig.block.protectedFaces>0&&rig.block.components.length===3&&rig.unchangedInstanceTransforms);
  assert.equal(rig.maps.length,7);assert.equal(rig.floorTriangles,2);assert(rig.unchangedTippingGeometryAndPose);
  assert.equal(rig.parts.length,6);assert(rig.parts.every(p=>Math.abs(p.minGapM)<1e-5&&p.contactsWithin1mm>0&&p.verticesBelow10um===0));
  assert(rig.info.continuousChest&&rig.info.foldPaths===5);
  const budgetPass=rig.after.triangles<=rig.budget.maxTriangles&&rig.after.draws<=rig.budget.maxDrawCalls&&rig.after.decodedBytes/1e6<=rig.budget.maxTextureMb;
  console.log('Mounted: installed / prior / revised [triangles, draws, bytes]',JSON.stringify([rig.before,rig.previousFull,rig.after].map(summarize)),
    'corner faces',rig.block.protectedFaces,'budget',budgetPass);
  const modes=['wide','detail','rubble'],trace=[],fps=24,count=72;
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
    assert.deepEqual(faults,[]);fs.writeFileSync(paths[i],bytes(data),{flag:'wx'});
    stills.push({mode,...r,sha256:sha(fs.readFileSync(paths[i]))});
    fs.writeFileSync(checkpoint+'.next',JSON.stringify(stills,null,2)+'\n');fs.renameSync(checkpoint+'.next',checkpoint);
    console.log('Saved matched inspection:',mode,r.changed);
  }
  const preflight=await page.evaluate(()=>window.beginWalk());
  assert.equal(preflight.footprint.length,5);assert.equal(preflight.route.length,31);assert.deepEqual(preflight.spawnContacts,[]);
  console.log('Spawn on placed floor:',JSON.stringify(preflight.footprint[0]),'forward clearance',preflight.route.at(-1).distance);
  await page.mouse.move(350,160);
  const frames=[];
  for(let i=0;i<count;i++){
    if(i===5)await page.keyboard.down('KeyW');
    if(i===31)await page.keyboard.up('KeyW');
    if(i===14)await page.mouse.down();
    if(i>=15&&i<=47){
      const t=(i-14)/33,e=t*t*(3-2*t);
      await page.mouse.move(350+Math.round(42*Math.sin(Math.PI*t)),160+Math.round(71*e));
    }
    if(i===48)await page.mouse.up();
    const ticks=Math.round(i*60/fps)-Math.round(Math.max(0,i-1)*60/fps);
    const {data,...s}=await page.evaluate(n=>window.walkFrame(n),ticks);frames.push(bytes(data));trace.push(s);
    if(i===0)fs.writeFileSync(path.join(work,'first-torch-frame.jpg'),frames[0]);
    if(i===0||i===30||i===71)console.log('Sample',i,s.eye,s.targetNdc,s.tick,s.candela,s.changed);
  }
  const end=trace.at(-1),first=trace[0],events=await page.evaluate(()=>window.walkEvents());
  const moved=trace.slice(1).reduce((n,s,i)=>n+Math.hypot(s.eye[0]-trace[i].eye[0],s.eye[2]-trace[i].eye[2]),0);
  const movingTicks=trace.slice(1).reduce((n,s,i)=>n+(s.input.forward?s.tick-trace[i].tick:0),0);
  assert(events.some(e=>e.type==='keydown'&&e.key==='KeyW'&&e.trusted)&&events.some(e=>e.type==='keyup'&&e.key==='KeyW'&&e.trusted));
  assert(events.some(e=>e.type==='drag')&&!events.some(e=>['use','drop'].includes(e.type)));
  assert(trace.every(q=>q.area==='7'&&!q.setbacks&&!q.input.run&&q.matchedPose&&q.fallenColliderActive&&q.lights.length===1&&q.candela>0&&
    Number.isInteger(q.instance)&&Number.isInteger(q.face)&&Math.abs(q.height-rig.eyeHeightM)<1e-5&&q.changed>0));
  assert(moved>1&&Math.abs(moved-movingTicks*rig.walkSeed.walkMps/rig.walkSeed.tickHz)<.02,'Walking distance '+moved+' for '+movingTicks+' ticks');
  assert(Math.abs(end.pitch-first.pitch)>.1&&Math.max(...end.targetNdc.slice(0,2).map(Math.abs))<.55,'Missed the carving');
  assert(trace.every(q=>q.targetNdc[2]>-1&&q.targetNdc[2]<1));assert(new Set(trace.map(q=>q.candela)).size>5);
  const {data,...last}=await page.evaluate(()=>window.walkStill());assert.equal(last.tick,end.tick);assert.deepEqual(last.eye,end.eye);
  assert.deepEqual(last.states[0],last.states[1]);assert(last.changed>0);fs.writeFileSync(paths[3],bytes(data),{flag:'wx'});
  assert.deepEqual(faults,[]);
  execFileSync('ffmpeg',['-n','-v','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-an','-c:v','libx264','-preset','fast','-crf','15','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',paths[4]],
    {input:Buffer.concat(frames),maxBuffer:1048576});
  const files=paths.map((p,i)=>{const b=fs.readFileSync(p);return {name:names[i],bytes:b.length,sha256:sha(b)};});
  fs.writeFileSync(record,JSON.stringify({...rig,budgetPass,order:['Status 226, left','Status 227, right'],
    rubbleOrder:['installed source geometry','226 reduction','227 protected reduction'],stills,
    preflight,walk:{fps,count,duration:count/fps,moved,movingTicks,events,trace,last},files,faults},null,2)+'\n',{flag:'wx'});
  console.log('Saved',files.map(f=>f.bytes),'metres',moved,'final NDC',end.targetNdc,'elapsed ticks',end.tick-first.tick);
}
run({entry:path.join(__dirname,'scene.js'),work:path.join(root,'out/work/status228'),dest,
  assetPattern:/^\/assets\/(?:escape|gallery\/architecture)\/[\w./-]+$/,plugins},capture).catch(e=>{console.error(e);process.exitCode=1;});

// Load the unchanged cameras, lights, collision checks and replay fixture from
// 232. Redirect only its two model imports (232 on the left, 233 on the right).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),ts=require('typescript');
const {run}=require('../gallery-contact-status216/capture.cjs');
const prior=path.resolve(__dirname,'../gallery-stone-status232'),scene=path.join(prior,'scene.js');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
function exact(file,name){
  const f=path.join(root,file),s=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
  const fn=s.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);assert(fn,name);return fn.getText(s);
}
const cost="import * as T from 'three';\nexport "+exact('reports/escape/gallery-return-status208/capture-scene.js','mountedCost');
const fov=exact('src/core/engine.ts','verticalFovFromHorizontal');
const plugs=[{name:'mineral-comparison',setup(b){
  b.onResolve({filter:/^fixture:(mounted-cost|desktop-fov)$/},a=>({path:a.path,namespace:'art'}));
  b.onLoad({filter:/.*/,namespace:'art'},a=>({contents:a.path.endsWith('cost')?cost:fov,resolveDir:root,loader:'ts'}));
  b.onResolve({filter:/fractured-king\.glb$/},a=>{
    assert.equal(a.importer,scene);
    if(a.path==='../gallery-belt-status231/fractured-king.glb')return {path:path.join(prior,'fractured-king.glb')};
    assert.equal(a.path,'./fractured-king.glb');return {path:path.join(__dirname,'fractured-king.glb')};
  });
  b.onLoad({filter:/fractured-king\.glb$/},a=>({contents:fs.readFileSync(a.path),loader:'binary'}));
}}];
const labels=['The Broken King across the Aisle','Mineral Grain inside the Broken Waist','Exposed Stone in the Player’s Torchlight','Approaching the Broken Stone by Torchlight'];
const names=labels.map((t,i)=>'Desert Tomb Expedition - Work in Progress '+(3947+i)+' - Gallery - '+t+' - '+(i===3?'1280x360.mp4':'1920x540.jpg'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=(dir,f)=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
const jpg=url=>{assert(url.startsWith('data:image/jpeg;base64,'));return Buffer.from(url.slice(url.indexOf(',')+1),'base64');};
const sameTrace=(a,b)=>{const {changed,...x}=a,{changed:old,...y}=b;assert.deepEqual(x,y);};
async function capture({page,rig,faults,dest}){
  const audit=read(__dirname,'grain-audit.json'),recording='../gallery-stone-status232/measurements.json',former=read(__dirname,recording);
  const files=names.map(n=>path.join(dest,'media',n)),record=path.join(dest,'measurements.json'),checkpoint=path.join(dest,'inspection.json');
  assert([record,...files.slice(2)].every(f=>!fs.existsSync(f)),'Existing take: use its saved proof, do not replay');
  assert.deepEqual(rig.before,former.before);assert.deepEqual(rig.previousFull,former.after);
  assert.deepEqual(rig.parts,former.parts);assert.deepEqual(rig.oldContacts,former.oldContacts);
  assert.equal(rig.parts.length,6);assert(rig.parts.every(p=>p.contactsWithin1mm>0&&p.verticesBelow10um===0&&Math.abs(p.minGapM)<1e-5));
  assert.deepEqual(rig.maps,former.maps);assert.deepEqual(rig.block,former.block);
  assert(rig.unchangedTippingGeometryAndPose&&rig.unchangedInstanceTransforms);
  const a=rig.previousFull,b=rig.after;
  assert.deepEqual(b.rows,a.rows);assert.equal(b.triangles,a.triangles);assert.equal(b.draws,a.draws);assert.equal(b.colourPasses,a.colourPasses);
  assert.equal(b.decodedTextures,a.decodedTextures+1);assert.equal(b.decodedBytes,a.decodedBytes+audit.decodedBaseBytes);
  assert.equal(b.rows.find(r=>r.name==='escape_fallen_king').triangles,audit.sculptureTriangles);
  assert(b.textures.some(t=>t.width===audit.atlasWidth&&t.height===audit.atlasHeight));
  const budgetPass=b.triangles<=rig.budget.maxTriangles&&b.draws<=rig.budget.maxDrawCalls&&b.decodedBytes<=rig.budget.maxTextureMb*1e6;
  assert(budgetPass);console.log('Matched contacts, poses and mounted draws. Candidate:',b.triangles,b.draws,b.decodedBytes);
  const stills=fs.existsSync(checkpoint)?read(dest,'inspection.json'):[];
  for(const [i,mode] of ['wide','detail'].entries()){
    if(stills[i]){assert.equal(stills[i].mode,mode);assert.equal(sha(fs.readFileSync(files[i])),stills[i].sha256);continue;}
    assert(!fs.existsSync(files[i]));const {data,...r}=await page.evaluate(m=>window.still(m),mode);
    assert.deepEqual(r.states[0],r.states[1]);assert.deepEqual(r.states,former.stills[i].states);assert.deepEqual(r.controls,former.stills[i].controls);
    assert(r.changed[0]>0);assert.deepEqual(faults,[]);fs.writeFileSync(files[i],jpg(data),{flag:'wx'});
    stills.push({mode,...r,sha256:sha(fs.readFileSync(files[i]))});
    fs.writeFileSync(checkpoint+'.next',JSON.stringify(stills,null,2)+'\n');fs.renameSync(checkpoint+'.next',checkpoint);
    console.log('Saved',mode,r.changed);
  }
  const preflight=await page.evaluate(()=>window.beginWalk());assert.deepEqual(preflight,former.preflight);
  const {fps,count}=former.walk,saved=former.walk.trace;assert.equal(fps,24);assert.equal(count,72);
  const frames=[],trace=[];
  for(let i=0;i<count;i++){
    const ref=saved[i],ticks=ref.tick-(i?saved[i-1].tick:0),{data,...s}=await page.evaluate(o=>window.replayFrame(o),{ticks,input:ref.input});
    sameTrace(s,ref);assert(s.matchedPose&&s.lights.length===1&&s.candela>0&&s.fallenColliderActive);
    trace.push(s);frames.push(jpg(data));if(i===0||i===35||i===71)console.log('Frame',i,'tick',s.tick,'changed pixels',s.changed);
  }
  const events=await page.evaluate(()=>window.walkEvents());assert.deepEqual(events,[]);
  const moved=trace.slice(1).reduce((n,s,i)=>n+Math.hypot(s.eye[0]-trace[i].eye[0],s.eye[2]-trace[i].eye[2]),0);
  assert.equal(moved,former.walk.moved);assert(trace.some(s=>s.changed>0));
  const {data,...last}=await page.evaluate(()=>window.walkStill());assert.deepEqual(last.states[0],last.states[1]);sameTrace(last,former.walk.last);
  fs.writeFileSync(files[2],jpg(data),{flag:'wx'});assert.deepEqual(faults,[]);
  execFileSync('ffmpeg',['-n','-v','error','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','15','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',files[3]],{input:Buffer.concat(frames),maxBuffer:1048576});
  const list=files.map((f,i)=>{const bytes=fs.readFileSync(f);return {name:names[i],bytes:bytes.length,sha256:sha(bytes)};});
  fs.writeFileSync(record,JSON.stringify({...rig,budgetPass,order:['Status 232, left','Status 233, right'],recording,exactMatchedFrames:trace.length,stills,preflight,
    walk:{fps,count,duration:count/fps,moved,movingTicks:former.walk.movingTicks,events,trace,last},files:list,faults},null,2)+'\n',{flag:'wx'});
  console.log('Saved silent replay,',moved,'metres;',list.map(f=>f.bytes));
}
run({entry:scene,work:path.join(root,'out/work/status233'),dest,assetPattern:/^\/assets\/(?:escape|gallery\/architecture)\/[\w./-]+$/,plugins:plugs},capture).catch(e=>{console.error(e);process.exitCode=1;});

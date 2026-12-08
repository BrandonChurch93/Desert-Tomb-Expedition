'use strict';
// Status 239, wrist-only trial. End-bay inspection only. No game-world startup, collision probe, or installation.
// Taken from the Status 238 driver. Left panel: the Status 238 model. Right panel: the wrist trial beside this script.
// Run once: DTE_ROOT=<checkout of main at 27e5bda3> node capture.cjs
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {createHash}=require('node:crypto'),{execFile}=require('node:child_process');
const {promisify}=require('node:util'),assert=require('node:assert/strict');
const {build}=require('esbuild'),{chromium}=require('playwright-core');
const cmd=promisify(execFile), root=path.resolve(process.env.DTE_ROOT||path.join(__dirname,'../../..'));
const entry=path.join(__dirname,'scene.js'),dest=path.resolve(process.argv[2]||__dirname);
const work=path.resolve(process.env.TMPDIR||path.join(root,'out/work/status239'));
const cap=256,base=path.join(root,'public'),mips=path.join(work,'room-mips');
const sha=s=>createHash('sha256').update(s).digest('hex');
const labels=['Under Wrist from the Aisle','Under Wrist at the Turn'];
const basis=path.join(root,'reports/escape/gallery-crossed-arms-status238');
// Largest difference between two records: 0 when equal, Infinity when their form differs.
const gap=(a,b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b):Array.isArray(a)&&Array.isArray(b)&&a.length===b.length?a.reduce((m,v,i)=>Math.max(m,gap(v,b[i])),0):
  a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)&&Object.keys(a).join()===Object.keys(b).join()?Object.keys(a).reduce((m,k)=>Math.max(m,gap(a[k],b[k])),0):a===b?0:Infinity;
const expose=(file,append)=>({contents:fs.readFileSync(file,'utf8')+'\n'+append,loader:'ts',resolveDir:path.dirname(file)});
// Use the checked-out Engine method bodies, not an approximation of its light or wrist transform.
const ts=require('typescript'),engineFile=path.join(root,'src/core/engine.ts');
const engineSource=fs.readFileSync(engineFile,'utf8');
const sf=ts.createSourceFile(engineFile,engineSource,ts.ScriptTarget.Latest,true);
const engineClass=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Engine');
const methodNames=['ensureCarriedTorchLight','mountToolsInHands','applyHandsMotionPose','syncCarriedTorchAndHands'];
const marker=sf.statements.filter(ts.isVariableStatement).flatMap(n=>Array.from(n.declarationList.declarations))
  .find(n=>n.name.getText(sf)==='PHASE3_STILL_TICK');
assert(marker&&engineClass);
const methods=methodNames.map(name=>{const m=engineClass.members.find(n=>ts.isMethodDeclaration(n)&&n.name.getText(sf)===name);
  assert(m,'Missing Engine method: '+name);return m.getText(sf);});
const mountSource=[
  "import * as THREE from 'three';",
  "import {setCarriedFlameBurning} from '../hands/nearLightKnee';",
  "import {evaluateCarriedTorchIntensity,computeStandInTorchPosition,CARRIED_TORCH_COLOR,CARRIED_TORCH_DISTANCE,CARRIED_TORCH_DECAY} from '../scene/carriedTorchByPlace';",
  'export const '+marker.getText(sf)+';', 'export class Mount {',...methods,'}'
].join('\n');
const plugins=[{name:'local-end-bay',setup(b){
  b.onResolve({filter:/^fixture:mount$/},()=>({path:'mount',namespace:'engine-methods'}));
  b.onLoad({filter:/.*/,namespace:'engine-methods'},()=>({contents:mountSource,loader:'ts',resolveDir:path.dirname(engineFile)}));
  b.onLoad({filter:/scene\.js$/},a=>a.path===entry?{contents:fs.readFileSync(a.path,'utf8'),loader:'js',
    resolveDir:path.join(root,'reports/escape/gallery-grain-status233')}:undefined);
  b.onLoad({filter:/world\/gallery\/kings\/loader\.ts$/},a=>expose(a.path,'export {loadSingleKing,buildFarBayKingClone};'));
  b.onLoad({filter:/world\/gallery\/index\.ts$/},a=>expose(a.path,'export {buildScorpionMesh};'));
}}];
async function main(){
  const media=path.join(dest,'media'),measurements=path.join(dest,'measurements.json');
  if(fs.existsSync(measurements))throw Error('Use completed evidence; do not capture again.');
  fs.mkdirSync(media,{recursive:true});fs.mkdirSync(mips,{recursive:true});
  const bundle=await build({entryPoints:[entry],bundle:true,format:'esm',target:'es2022',write:false,plugins,loader:{'.woff2':'dataurl'}});
  const faults=[],reduced=new Map(),assets=new Set(),origins=new Map();
  const baseline=path.join(basis,'crossed-arms.glb');
  const trial=path.join(__dirname,'wrist-trial.glb'),proof=JSON.parse(fs.readFileSync(path.join(__dirname,'shape-check.json')));
  const prior=JSON.parse(fs.readFileSync(path.join(basis,'measurements.json')));
  assert.equal(sha(engineSource),prior.engineSha256,'Engine text differs from the Status 238 capture');
  const endParts=['wall_side','floor','ceiling','beam','end_wall','sand'];
  const repeated=['pillar','plinth','torch','cobweb'];
  let queue=Promise.resolve(),browser;
  const server=http.createServer(async(req,res)=>{try{
    const u=new URL(req.url,'http://localhost').pathname;
    if(u==='/'){res.setHeader('content-type','text/html');return res.end('<!doctype html><meta charset=utf-8><title>End bay inspection</title><script type=module src="/scene.js"></script>');}
    if(u==='/scene.js'){res.setHeader('content-type','text/javascript');return res.end(bundle.outputFiles[0].contents);}
    if(u==='/favicon.ico'){res.writeHead(204);return res.end();}
    if(!['/trial.glb','/before.glb'].includes(u)&&!/^\/assets\/(?:gallery\/(?:architecture|kings\/(?:king3|king4|king8))|escape|tools\/(?:torch|prybar)|hands)\/[a-z\d_.\/-]+$/i.test(u))throw Error('Unexpected request '+u);
    let f=u==='/trial.glb'?trial:u==='/before.glb'?baseline:path.join(base,u);
    if(!fs.existsSync(f)&&process.env.RIG_PUBLIC)f=path.join(process.env.RIG_PUBLIC,u);
    assert(fs.statSync(f).isFile());assets.add(u);
    if(u.endsWith('/architecture/placement.json')){
      const p=JSON.parse(fs.readFileSync(f));
      p.placements=p.placements.filter(v=>endParts.includes(v.part)||(repeated.includes(v.part)&&v.position[2]<=-92));
      res.setHeader('content-type','application/json');return res.end(JSON.stringify(p));
    }
    if(u.endsWith('/architecture/lightmaps/lightmaps.json')){
      const l=JSON.parse(fs.readFileSync(f));l.layers=l.layers.filter(x=>[6,7,14,15].includes(x.torchIndex));
      assert.equal(l.layers.length,4);assert(l.layers.every(x=>x.file==='pack_3.png'));
      res.setHeader('content-type','application/json');return res.end(JSON.stringify(l));
    }
    // Keep packed light channels and the installed/candidate prop materials unchanged.
    // Only the external gallery surface and king bake PNGs get bounded mips.
    if(u.includes('/gallery/')&&u.endsWith('.png')&&!u.includes('/architecture/lightmaps/')){
      const fd=fs.openSync(f,'r'),head=Buffer.alloc(24);
      try{fs.readSync(fd,head,0,24,0);}finally{fs.closeSync(fd);}
      const size=[head.readUInt32BE(16),head.readUInt32BE(20)];
      if(Math.max(...size)>cap){
        const from=f,out=path.join(mips,sha(u)+'.png');
        const next=queue.then(async()=>{if(!fs.existsSync(out))await cmd('vips',['thumbnail',from,out+'[compression=1]',String(cap),'--height',String(cap),'--size','down','--vips-concurrency=1']);});
        queue=next.catch(()=>{});await next;reduced.set(u,size);f=out;
      }
    }
    if(['/trial.glb','/before.glb','/assets/gallery/architecture/lightmaps/pack_3.png'].includes(u)||/^\/assets\/(?:tools\/(?:torch|prybar)|hands)\//.test(u))origins.set(u,sha(fs.readFileSync(f)));
    res.setHeader('content-type',({'.png':'image/png','.glb':'model/gltf-binary','.json':'application/json'})[path.extname(f)]||'application/octet-stream');
    res.setHeader('content-length',fs.statSync(f).size);fs.createReadStream(f).on('error',e=>res.destroy(e)).pipe(res);
  }catch(e){faults.push(e.message);if(!res.headersSent)res.writeHead(500);res.end();console.error(e.message);}});
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  try{
    browser=await chromium.launch({executablePath:process.env.CHROME||'/opt/pplx-chromium/chrome',headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        '--disable-gpu-shader-disk-cache','--disk-cache-size=1048576','--num-raster-threads=1','--renderer-process-limit=1']});
    const page=await browser.newPage({viewport:{width:960,height:540}});
    page.on('console',m=>{if(m.type()==='error')faults.push(m.text());if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,320));});
    page.on('pageerror',e=>{faults.push(e.message);console.error(e.message);});
    await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});
    const rig=await page.evaluate(()=>window.ready);
    assert(rig,'Scene did not load');assert.deepEqual(rig.activeFires,[6,7,14,15]);
    for(const f of ['/assets/tools/torch/torch.glb','/assets/tools/prybar/prybar.glb','/assets/hands/hand_left.glb','/assets/hands/hand_right.glb'])assert(origins.has(f),f);
    assert.equal(rig.carriedLight,true);assert.equal(rig.inspectionLight,false);
    assert.equal(rig.seed,1922);assert.equal(rig.trialTriangles,5802);
    assert.equal(origins.get('/before.glb'),proof.start);assert.equal(origins.get('/trial.glb'),proof.trial);
    assert.equal(proof.start,prior.sourceSha256['/trial.glb'],'Left panel is not the Status 238 trial model');
    assert.equal(origins.get('/assets/gallery/architecture/lightmaps/pack_3.png'),prior.sourceSha256['/assets/gallery/architecture/lightmaps/pack_3.png']);
    assert.equal(rig.tick,prior.tick);assert.equal(rig.trialTriangles,prior.trialTriangles);
    for(const [u,hash] of Object.entries(prior.sourceSha256))if(u.startsWith('/assets/'))assert.equal(origins.get(u),hash,u);
    const toPrior={lights:gap(rig.lights,prior.lights)};assert(toPrior.lights<1e-6,'Wall fires differ from the Status 238 record');assert.equal(rig.exposure,prior.exposure);assert.equal(rig.verticalFov,prior.verticalFov);
    assert.deepEqual([rig.width,rig.height],[960,540]);assert.deepEqual(rig.architecture,prior.architecture);assert.deepEqual(rig.kings,prior.kings);
    const frames=[];
    for(let i=0;i<4;i++){
      const {image,...frame}=await page.evaluate(args=>window.takeFirelight(args),[i>>1,i%2]);
      for(const k of ['eye','target','cameraMatrix','projection','worldMatrix','fire','exposure','floor','held']){
        // Written down, and judged after the pictures are saved, so that a rendered frame is never thrown away unseen.
        toPrior[k]=Math.max(toPrior[k]||0,gap(frame[k],prior.frames[(i>>1)*2+1][k]));
        if(i%2)assert.deepEqual(frame[k],frames[i-1][k],k+' mismatch');
      }
      if(i%2){
        assert.match(image,/^data:image\/jpeg;base64,/);const bytes=Buffer.from(image.split(',')[1],'base64');
        const name='Desert Tomb Expedition - Work in Progress '+(3963+(i>>1))+' - Gallery - '+labels[i>>1]+' - 1920x540.jpg';
        fs.writeFileSync(path.join(media,name),bytes,{flag:'wx'});
        frames.push({...frame,name,bytes:bytes.length});console.log('captured',name,bytes.length,frame.change);
      }else{assert.equal(image,null);frames.push(frame);}
    }
    assert.notDeepEqual(frames[0].held.position,frames[2].held.position);
    fs.writeFileSync(measurements,JSON.stringify({...rig,frames,roomSurfaceMipMax:cap,reducedGalleryMaps:Object.fromEntries(reduced),
      renderedFrames:4,largestDifferenceFromPriorRecord:toPrior,priorRecord:'reports/escape/gallery-crossed-arms-status238/measurements.json',
      comparedToPrior:['eye','target','cameraMatrix','projection','worldMatrix','fire','exposure','floor','held','lights','architecture','kings','engine text','asset hashes'],engineSha256:sha(engineSource),
      engineMethods:methodNames,compiledMethodTextSha256:sha(mountSource),
      sourceSha256:Object.fromEntries(origins),localAssetCount:assets.size,faults},null,2)+'\n',{flag:'wx'});
    assert.deepEqual(faults,[]);
    for(const f of frames)if(f.change)assert(f.change.visible&&f.change.insideTheUnderArm,'Change not visible, or outside the under arm, in '+f.view);
    for(const [k,v] of Object.entries(toPrior))assert(v<1e-6,k+' differs from the Status 238 record by '+v);
  }finally{if(browser)await browser.close();server.closeAllConnections();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

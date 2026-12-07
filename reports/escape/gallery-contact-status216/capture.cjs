// Real desktop input in one staged gallery bay. No autoplay, film hand mount, or full-route capture.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict'), ts = require('typescript');
const {createHash} = require('node:crypto'), {build} = require('esbuild'), {chromium} = require('playwright-core');
const root = path.resolve(__dirname, '../../..');
const publicDir = path.join(root, 'public'), secondary = path.resolve(process.env.RIG_PUBLIC || publicDir);
const dest = path.resolve(process.argv[2] || __dirname), work = path.join(root, 'out/work/status216');
const main = fs.readFileSync(path.join(root,'src/main.ts'),'utf8');
assert.match(main,/if \(mode === 'live'\) engine\.drawDesktopLive\(false\)/);
assert.match(main,/yawDelta -= dx \* 0\.0025/); assert.match(main,/pitchDelta -= dy \* 0\.0025/);

function source(file) {
  return ts.createSourceFile(file, fs.readFileSync(path.join(root,file),'utf8'), ts.ScriptTarget.Latest,true);
}
function methods(file, className, names) {
  const sf = source(file), c = sf.statements.find(n=>ts.isClassDeclaration(n) && n.name?.text === className);
  return names.map(name=>c.members.find(n=>n.name?.getText(sf)===name && (ts.isMethodDeclaration(n)||ts.isGetAccessor(n))).getText(sf)).join('\n');
}
function functions(file,names) {
  const sf=source(file); return names.map(name=>sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===name).getText(sf)).join('\n');
}
const engine='src/core/engine.ts', block='src/scenes/blockout.ts', roomFile='reports/escape/gallery-sand-status212/scene.js';
const sf=source(engine), tick=sf.statements.filter(ts.isVariableStatement).flatMap(s=>Array.from(s.declarationList.declarations))
  .find(n=>n.name.getText(sf)==='PHASE3_STILL_TICK').getText(sf);
const frame = [
  "import * as THREE from 'three';",
  "import {withDesktopPrybar} from '../hands/desktopPrybar';",
  "import {restPrybarOnFloor} from '../hands/restingPrybar'; import {floorHeightAt} from '../scenes/colliders';",
  "import {setCarriedFlameBurning} from '../hands/nearLightKnee';",
  "import {evaluateCarriedTorchIntensity,computeStandInTorchPosition,CARRIED_TORCH_COLOR,CARRIED_TORCH_DISTANCE,CARRIED_TORCH_DECAY} from '../scene/carriedTorchByPlace';",
  "import {liveNumbers, stepLiveTicks, interactLive, dropHeldLive} from '../walk/live-step';",
  "import {ALL_TOOL_IDS, CRATE_TOOL_ROTATIONS} from '../hands/tools';",
  'const '+tick+';',
  'export function heldInput(held){',main.match(/const f = \(held\.has\('KeyW'\)[^\n]+\n\s+const r = [^\n]+\n\s+const t = [^\n]+\n\s+const run = [^\n]+;/)[0],'return {forward:f,right:r,turn:t,run};}',
  'export class Frame {',methods(engine,'Engine',['inSession','ordinaryDesktop','desktopBar','drawDesktopLive','drawLive','placeBlockoutCamera','ensureCarriedTorchLight','syncCarriedTorchAndHands','interactBlockout','dropHeldBlockout','stepBlockoutLive']),'}',
  'export class Tools {',methods(block,'BlockoutScene',['syncTools']),'}'
].join('\n');
const room = [
  "import * as T from 'three'; import * as THREE from 'three'; import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';",
  functions('src/world/gallery/architecture/loader.ts',['placementMatrix']),
  "const gltf=new GLTFLoader(),tex=new T.TextureLoader(),room='/assets/gallery/architecture';",
  'export async function buildTexturedBay(scene,renderer){const floorParts=[];',
  functions(roomFile,['loadMap','mountRoom']).replace('for(const p of poses){let g=geo;', `
    if(name==='floor'){
      const mesh=new T.InstancedMesh(geo,mat,poses.length);mesh.name='arch_floor';
      const off=new Float32Array(poses.length*2);
      poses.forEach((p,i)=>{mesh.setMatrixAt(i,placementMatrix(p));off.set(p.uvOffset||[0,0],i*2);});
      geo.setAttribute('aUvOff',new T.InstancedBufferAttribute(off,2));mesh.instanceMatrix.needsUpdate=true;
      mat.onBeforeCompile=sh=>{sh.vertexShader='attribute vec2 aUvOff;\\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\\n vMapUv += aUvOff; vNormalMapUv += aUvOff; vRoughnessMapUv += aUvOff; vMetalnessMapUv += aUvOff; vAoMapUv += aUvOff;');};
      scene.add(mesh);mesh.receiveShadow=true;floorParts.push(mesh);continue;
    }
    for(const p of poses){let g=geo;`), 'await mountRoom();return floorParts;}',
].join('\n');
async function run(options={}, capture=null) {
  const dest=options.dest || path.resolve(process.argv[2] || __dirname);
  fs.mkdirSync(options.work || work,{recursive:true}); fs.mkdirSync(path.join(dest,'media'),{recursive:true});
  const evidence=path.join(dest,'input-trace.json');
  assert(!fs.existsSync(evidence),'Use a fresh output directory');
  const bundle=await build({entryPoints:[options.entry || path.join(__dirname,'gallery.js')],bundle:true,platform:'browser',format:'esm',target:'es2022',loader:{'.woff2':'dataurl'},write:false,
    plugins:[{name:'exact-production-methods',setup(b){
      b.onResolve({filter:/^fixture:(frame|room)$/},a=>({path:a.path,namespace:'audit'}));
      b.onLoad({filter:/.*/,namespace:'audit'},a=>({contents:a.path==='fixture:frame'?frame:room,loader:'ts',resolveDir:path.join(root,'src/core')}));
    }}]});
  const server=http.createServer((req,res)=>{
    const u=new URL(req.url,'http://localhost').pathname;
    if(u==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#181620}canvas{display:block}</style><script type="module" src="/game.js"></script>');}
    if(u==='/game.js'){res.setHeader('Content-Type','text/javascript');return res.end(bundle.outputFiles[0].contents);}
    if(u==='/favicon.ico'){res.writeHead(204);return res.end();}
    if(!/^\/assets\/(gallery\/architecture|hands|creatures\/scorpion|tools\/prybar)\/[\w./-]+$/.test(u)||u.includes('..')){res.writeHead(404);return res.end();}
    const f=[publicDir,secondary].map(p=>path.join(p,u)).find(p=>fs.existsSync(p));
    if(!f){console.error('Missing asset:',u);res.writeHead(404);return res.end();}
    res.setHeader('Content-Type',({'.png':'image/png','.glb':'model/gltf-binary','.json':'application/json'})[path.extname(f)]||'application/octet-stream');
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROME||'/opt/pplx-chromium/chrome',headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-shader-disk-cache','--disk-cache-size=1048576','--renderer-process-limit=1']});
    const page=await browser.newPage({viewport:{width:960,height:540}}),faults=[];
    page.on('pageerror',e=>{faults.push(e.message);console.error(e);});
    page.on('console',m=>{if(m.type()==='error'){faults.push(m.text());console.error(m.text());}});
    page.on('response',r=>{if(r.status()>=400)faults.push(r.status()+' '+new URL(r.url()).pathname);});
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.waitForFunction(()=>!!window.ready,{},{timeout:20000});
    const rig=await page.evaluate(()=>window.ready);
    if(capture) return await capture({page,rig,faults,dest});
    const pics=[],images=[],pathLog=[],closeSwings=[];
    const tick=n=>page.evaluate(t=>window.tick(t),n);
    async function walk(key,ticks){
      const start=await tick(0);await page.keyboard.down(key);const end=await tick(ticks);await page.keyboard.up(key);
      pathLog.push({key,ticks,start:start.walker,end:end.walker});
      return end;
    }
    async function drag(a,b,c,d){await page.mouse.move(a,b);await page.mouse.down();await page.mouse.move(c,d,{steps:5});await page.mouse.up();return tick(0);}
    async function picture(stage,label,lighting='inspection'){
      const {jpeg,...state}=await page.evaluate(([s,l])=>window.frame(s,true,l),[stage,lighting]);
      const name='Desert Tomb Expedition - Work in Progress '+(3881+pics.length)+' - Gallery - '+label+' - 960x540.jpg';
      const bytes=Buffer.from(jpeg.split(',')[1],'base64');images.push(bytes);pics.push({name,...state});
      return state;
    }
    const initial=await page.evaluate(()=>window.frame('before pickup',false));
    assert.equal(initial.ground.pavingMesh,'arch_floor');assert(Number.isInteger(initial.ground.instance));
    await page.keyboard.press('KeyE');
    const picked=await tick(0);assert.equal(picked.inventory,'main_hand');
    const aim=await drag(420,245,423,261);
    assert.equal(aim.actions,1);assert.equal(aim.hits,0);assert(Math.abs(aim.pitch+.5)<.004);
    // The creature's pincers extend well in front of its centre. Back up by key,
    // rather than assuming its original centre-to-eye range means the tool misses.
    const away=await walk('KeyS',105);
    await page.mouse.click(423,261);
    const farStart=await tick(0),farEnd=await tick(42);
    console.log('distant swing',JSON.stringify({walker:away.walker,creature:farEnd.creature,contacts:farEnd.contacts}));
    assert.equal(farStart.actions,2);assert.equal(farEnd.hits,0);assert.equal(farEnd.defeated,false);
    const returned=await walk('KeyW',105);
    assert(Math.hypot(returned.walker[0]-aim.walker[0],returned.walker[2]-aim.walker[2])<.02,'Did not return to the pickup position');
    await walk('KeyD',58);
    const near=await walk('KeyW',63);
    console.log('approach',JSON.stringify({walker:near.walker,creature:near.creature,yaw:near.yaw,pitch:near.pitch}));
    assert(Math.hypot(near.walker[0]-.561,near.walker[2]+96.765)<.04,'Did not walk to near approach');
    assert.equal(near.tick,694);
    await picture('near approach','Approach by Torchlight','carried');
    const torchDifference=await page.evaluate(()=>window.torchDifference());
    let now=near,firstContact=null;
    for(let attempt=0;attempt<12&&!now.defeated;attempt++){
      const start=await tick(0);await page.mouse.click(423,261);
      let contact=null;
      for(let k=0;k<18;k++){
        now=await tick(1);
        if(now.hits>start.hits&&!contact){
          contact=now;
          if(!firstContact)firstContact=now;
        }
        if(now.tick===710)await picture('matched swing','Pry Bar at Full Reach');
      }
      now=await tick(28);assert(now.hits-start.hits<=1,'One drive scored more than once');
      closeSwings.push({started:start.tick,from:start.hits,to:now.hits,contact:contact?.contacts.at(-1)??null});
      console.log('swing',attempt+1,start.tick,now.hits,now.creature.action);
    }
    assert(firstContact&&now.defeated,'Near swings did not produce the seeded defeat');
    assert.equal(now.hits,now.required);assert.equal(now.contacts.length,now.required);
    const reach=await page.evaluate(times=>times.map(a=>window.measureReach(a)),[.12,firstContact.swingAge,.30,.60]);
    await walk('KeyS',55);const beforeSettle=await tick(0);
    assert(beforeSettle.tick<=1385,'Cannot compare the fall at the previous fixed tick');
    await tick(1385-beforeSettle.tick);
    const fallen=await picture('settled fall','Scorpion Resting on the Stone');
    const prior=JSON.parse(fs.readFileSync(path.join(root,'reports/escape/gallery-contact-status215/input-trace.json'),'utf8'));
    for(const [next,previous] of [[pics[1],prior.pics[1]],[fallen,prior.pics[2]]]){
      assert.equal(next.tick,previous.tick);assert.equal(next.yaw,previous.yaw);assert.equal(next.pitch,previous.pitch);
      assert(next.eye.every((v,i)=>Math.abs(v-previous.eye[i])<1e-8),'Camera moved between comparisons');
      assert(next.cameraLocalBar.every((v,i)=>Math.abs(v-previous.cameraLocalBar[i])<1e-7),'Tool travel changed');
    }
    assert.equal(pics[1].swingAge,16/60);
    assert.equal(fallen.creature.action,'fall');assert.equal(fallen.defeated,true);
    await page.keyboard.press('KeyQ');await tick(1);
    await page.keyboard.down('KeyS');await tick(15);await page.keyboard.up('KeyS');
    // Pointer lock began with the deliberate far click; use real relative mouse motion to look down.
    await page.mouse.move(423,405,{steps:4});await tick(0);
    const ground=await picture('dropped','Dropped Pry Bar after the Encounter');
    const side=await walk('KeyD',54),past=await walk('KeyW',251);
    assert(past.walker[2]<fallen.creature.position[2]-.6,'Walk did not pass the fallen creature');
    assert.equal(past.defeated,true);assert.equal(past.inventory,'ground');assert.equal(past.hits,now.required);
    const trace=await page.evaluate(()=>JSON.parse(window.render_game_to_text()));
    assert.deepEqual(trace.actions.map(a=>a.input),['E','click',...closeSwings.map(()=>'click'),'Q']);
    assert.equal(trace.actions[0].action,'pickup');assert.equal(trace.actions.at(-1).action,'drop');
    assert(trace.actions.slice(1,-1).every(a=>a.action==='swing_prybar'&&a.hitDelta===0),'An input directly wrote a hit');
    assert.deepEqual(faults,[]);
    for(const p of [initial,ground]){assert.equal(p.ground.pavingMesh,'arch_floor');assert(Number.isInteger(p.ground.instance)&&p.ground.instance>=0);assert(Number.isInteger(p.ground.face)&&p.ground.face>=0);}
    console.log('lowest vertex clearance (m):',initial.ground.clearanceM,ground.ground.clearanceM);
    assert(Math.abs(ground.ground.clearanceM)<.001&&Math.abs(initial.ground.clearanceM)<.001,'Detailed bar is not on rendered paving');
    const movingJoints=Object.keys(fallen.jointMatrices).filter(k=>pics[0].jointMatrices[k]?.some((v,i)=>Math.abs(v-fallen.jointMatrices[k][i])>1e-4));
    assert(movingJoints.some(k=>/leg|tibia|femur/i.test(k))&&movingJoints.some(k=>/tail|stinger/i.test(k)),'Appendages did not follow the pose');
    for(let i=0;i<pics.length;i++){
      const file=path.join(dest,'media',pics[i].name);fs.writeFileSync(file,images[i],{flag:'wx'});
      pics[i].sha256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    }
    assert.equal(new Set(pics.map(p=>p.sha256)).size,4);
    fs.writeFileSync(evidence,JSON.stringify({scope:'One seeded desktop gallery bay. The approach isolates the camera-relative production torch light; other frames match the previous fixed inspection lighting. Real input and triangle contact. No full-world walk, physical headset or visual acceptance.',rig,initial,picked,aim,farStart,farEnd,pathLog,closeSwings,firstContact,reach,torchDifference,side,past,pics,trace,movingJoints,faults},null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify({registered:now.hits,target:now.required,nearSwings:closeSwings.length,contacts:now.contacts,end:past.walker,ground:ground.ground,faults}));
  }finally{if(browser)await browser.close();server.close();}
}
module.exports={run};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});

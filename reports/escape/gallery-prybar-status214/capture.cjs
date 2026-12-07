// Real desktop input in one staged gallery bay. No autoplay, film hand mount, or full-route capture.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict'), ts = require('typescript');
const {createHash} = require('node:crypto'), {build} = require('esbuild'), {chromium} = require('playwright-core');
const root = path.resolve(__dirname, '../../..');
const publicDir = path.join(root, 'public'), secondary = path.resolve(process.env.RIG_PUBLIC || publicDir);
const dest = path.resolve(process.argv[2] || __dirname), work = path.join(root, 'out/work/status214');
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
  "import {withDesktopPrybar} from '../hands/desktopPrybar';",
  "import {setCarriedFlameBurning} from '../hands/nearLightKnee';",
  "import {evaluateCarriedTorchIntensity,computeStandInTorchPosition,CARRIED_TORCH_COLOR,CARRIED_TORCH_DISTANCE,CARRIED_TORCH_DECAY} from '../scene/carriedTorchByPlace';",
  "import {liveNumbers, stepLiveTicks, interactLive, dropHeldLive} from '../walk/live-step';",
  "import {ALL_TOOL_IDS, CRATE_TOOL_ROTATIONS} from '../hands/tools';",
  'const '+tick+';',
  'export class Frame {',methods(engine,'Engine',['inSession','drawDesktopLive','drawLive','placeBlockoutCamera','syncCarriedTorchAndHands','interactBlockout','dropHeldBlockout','stepBlockoutLive']),'}',
  'export class Tools {',methods(block,'BlockoutScene',['syncTools']),'}'
].join('\n');
const room = [
  "import * as T from 'three'; import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';",
  "const gltf=new GLTFLoader(),tex=new T.TextureLoader(),room='/assets/gallery/architecture';",
  'export async function buildTexturedBay(scene,renderer){const floorParts=[];',
  functions(roomFile,['loadMap','mountRoom']), 'await mountRoom();return floorParts;}',
].join('\n');
async function run() {
  fs.mkdirSync(work,{recursive:true}); fs.mkdirSync(path.join(dest,'media'),{recursive:true});
  const evidence=path.join(dest,'input-trace.json');
  assert(!fs.existsSync(evidence),'Use a fresh output directory');
  const bundle=await build({entryPoints:[path.join(__dirname,'gallery.js')],bundle:true,platform:'browser',format:'esm',target:'es2022',loader:{'.woff2':'dataurl'},write:false,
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
    const pics=[], labels=['Before Pickup','Pry Bar in Hand','Turning with the Pry Bar','After the Drop'];
    async function picture(stage) {
      const {jpeg,...state}=await page.evaluate(s=>window.frame(s),stage);
      const bytes=Buffer.from(jpeg.split(',')[1],'base64');
      const name='Desert Tomb Expedition - Work in Progress '+(3873+pics.length)+' - Gallery - '+labels[pics.length]+' - 960x540.jpg';
      fs.writeFileSync(path.join(dest,'media',name),bytes,{flag:'wx'});
      pics.push({name,sha256:createHash('sha256').update(bytes).digest('hex'),...state});
    }
    await picture('before');
    await page.keyboard.press('KeyE');
    await picture('held');
    const controls=await page.evaluate(()=>window.boundaries());
    await page.mouse.move(390,270); await page.mouse.down(); await page.mouse.move(530,334,{steps:7}); await page.mouse.up();
    await picture('turned');
    await page.mouse.click(530,334);
    const clicked=await page.evaluate(()=>window.frame('clicked',false));
    await page.keyboard.press('KeyQ'); await picture('released');
    const trace=await page.evaluate(()=>JSON.parse(window.render_game_to_text()));
    assert.deepEqual(trace.actions.map(a=>a.input),['E','click','Q']);
    assert.deepEqual(trace.actions.map(a=>a.action).filter((_,i)=>i!==1),['pickup','drop']);
    assert.equal(trace.actions[0].detail,'Picked up prybar');assert.equal(trace.actions[2].detail,'Dropped prybar');
    assert.deepEqual(pics.map(p=>p.location),['ground','main_hand','main_hand','ground']);
    assert.deepEqual(pics.map(p=>p.actionCount),[0,1,1,3]);assert.equal(clicked.actionCount,2);
    assert.equal(clicked.location,'main_hand');assert.equal(clicked.hitCount-pics[2].hitCount,trace.actions[1].hitDelta);
    assert(Math.abs(pics[2].yaw-pics[1].yaw+140*.0025)<1e-9);
    assert(Math.abs(pics[2].pitch-pics[1].pitch+64*.0025)<1e-9);
    assert(pics[1].cameraLocalBar.every((v,i)=>Math.abs(v-pics[2].cameraLocalBar[i])<1e-9));
    assert.equal(new Set(pics.map(p=>p.sha256)).size,4);assert.deepEqual(faults,[]);
    fs.writeFileSync(evidence,JSON.stringify({scope:'Seeded gallery bay, real browser controls and production handlers; selected room assets and inspection lights. Not the whole app, route or a combat acceptance.',rig,pics,clicked,trace,controls,faults},null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify({inputs:trace.actions,dragYawDeg:(pics[2].yaw-pics[1].yaw)*180/Math.PI,controls,faults}));
  }finally{if(browser)await browser.close();server.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

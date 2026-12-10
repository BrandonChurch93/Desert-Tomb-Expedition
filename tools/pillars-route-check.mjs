// The actual game, all authored rooms loaded. Bundle a test-only hook in memory;
// never change the public frame interface, deploy the hook or duplicate game assets.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { build } from 'esbuild';
import { launch } from './lib/browser.mjs';
import { writePng } from './lib/session.mjs';
import { pickConfig } from '../src/core/config-pick.mjs';

const root=process.cwd(), output=resolve(process.argv[2]||'out/work/pillars-route-check');
assert(relative(root,output).startsWith('out/work/')); await mkdir(output,{recursive:true});
const width=960,height=540, errors=[],misses=[],results={};
const baselineDir=process.argv[3]&&resolve(process.argv[3]);
if(baselineDir)assert(relative(root,baselineDir).startsWith('out/work/'));
const pageSource=(await readFile('index.html','utf8')).replace('./src/main.ts','/inspection.js');
const js=await build({entryPoints:['src/main.ts'],format:'esm',bundle:true,write:false,target:'es2022',
  define:{'import.meta.env.BASE_URL':'"/"','__DTE_BUILD__':'{}','__DTE_VERSIONS__':'{}'},loader:{'.woff2':'dataurl'},logLevel:'silent',plugins:[{
    name:'inspect-the-runtime',setup(b){
    b.onResolve({filter:/^virtual:dte-page-config$/},()=>({path:'config',namespace:'inspection'}));
    b.onLoad({filter:/.*/,namespace:'inspection'},async()=>({contents:'export default '+JSON.stringify(pickConfig(JSON.parse(await readFile('config/showcase.json','utf8'))))}));
    if(baselineDir)b.onLoad({filter:/[/\\]world[/\\]pillars[/\\](geometry|index|materials|spec)\.ts$/},async a=>({
      contents:await readFile(join(baselineDir,relative(root,a.path)),'utf8'),loader:'ts',resolveDir:dirname(a.path)
    }));
    b.onLoad({filter:/[/\\]src[/\\]main\.ts$/},async a=>{
      const source=await readFile(a.path,'utf8'), marker='const api = frameInterface(engine);';
      assert(source.includes(marker));
      return {contents:source.replace(marker,marker+'window.__inspectedHallEngine = engine;'),resolveDir:dirname(a.path),loader:'ts'};
    });}
  }]});
const files=resolve('public'),mime={'.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost'),p=decodeURIComponent(u.pathname);
  if(p==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end(pageSource);
  if(p==='/inspection.js')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(js.outputFiles[0].contents);
  const f=resolve(files,'.'+p);
  if(!f.startsWith(files+'/'))return res.writeHead(403).end();
  try{const info=await stat(f);if(!info.isFile())throw Error();res.writeHead(200,{'Content-Length':info.size,'Content-Type':mime[extname(f)]||'application/octet-stream'});createReadStream(f).pipe(res);}
  catch{misses.push(p);res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
  const b=await launch({width,height});browser=b.browser;const page=b.page;
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:'+server.address().port+'/?mode=capture&scene=blockout&tier=rough&seed=42');
  await page.waitForFunction(()=>window.__DTE__&&window.__inspectedHallEngine,undefined,{timeout:85000});
  await page.evaluate(async({w,h})=>{await window.__DTE__.ready;window.__DTE__.setFormat(w,h);window.__DTE__.still('pillars.s04');},{w:width,h:height});
  const poses=[
    ['fitted',0,false,null,null],['closed',0,false,[0,-1.85,-47.2],[0,-1.2,-52.96]],
    ['half',0.5,false,[0,-1.85,-47.2],[0,-1.2,-52.96]],['open',1,false,[0,-1.85,-47.2],[0,-1.2,-52.96]],
    ['torch-only',0,true,[0,-1.85,-47.2],[0,-1.2,-52.96]],['reverse',1,true,[0,-1.85,-52.4],[0,-1.65,-30]],
    ['near-mirror',0,false,[0.55,-1.85,-30.2],[2,-1.88,-32.337]],['small-mirror',0,false,[0.6,-1.85,-43],[2,-1.9,-44.993]],
    ['reclosed',0,false,[0,-1.85,-47.2],[0,-1.2,-52.96]]
  ];
  for(const [name,p,night,eye,target] of poses){
    const obj=await page.evaluate(({name,p,night,eye,target})=>{
      const e=window.__inspectedHallEngine,a=window.__DTE__,m=e.walkSim.state.mechanisms,w=e.blockout,room=w.pillarsUnit;
      m.pillarsOilLit=!night;m.pillarsOilFireProgress=night?0:1;m.mirrorsAligned=Array(4).fill(!night);m.sunBeamHitsSeal=!night;m.pillarsFarDoorOpenProgress=p;
      e.walkSim.state.phase=night?'escape':'way_in';e.syncBlockoutVisuals();room.setEscapeNight(night);room.setFarDoorOpen(p);room.setTroughsLit(!night);room.setBeamActive(!night);
      w.step(120,1/60);
      if(eye){w.carriedLight.visible=true;w.carriedLight.intensity=3.2;w.carriedLight.position.set(eye[0]-.28,eye[1]-.15,eye[2]-.55);a.setCamera(eye,target,name.includes('mirror')?50:55);}
      else {w.carriedLight.visible=false;w.carriedLight.intensity=0;}
      w.root.updateMatrixWorld(true);const first=a.draw(),steady=a.draw(),px=a.pixels();
      return {first:first.drawCalls,steady:steady.drawCalls,triangles:steady.triangles||null,light:w.carriedLight.visible,px:px.base64};
    },{name,p,night,eye,target});
    const {px,...metrics}=obj,raw=Buffer.from(px,'base64');assert.equal(raw.length,width*height*4);
    const file=writePng(join(output,name+'.png'),{width,height,data:raw});results[name]={...metrics,...file};
    console.log(name,obj.first,obj.steady);
  }
  assert.deepEqual(misses,[]);assert.deepEqual(errors,[]);
  await writeFile(join(output,'records.json'),JSON.stringify({results,misses,errors},null,2)+'\n');
}finally{
  if(errors.length||misses.length)console.error('Load problems',JSON.stringify({errors,misses}));
  if(browser)await browser.close();await new Promise(r=>server.close(r));
}

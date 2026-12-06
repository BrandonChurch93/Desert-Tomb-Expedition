// Isolated player-height fit study, not a full-world lighting proof. No deployment or remote asset requests.
// Run from the repo root: node tools/treasury-exhibit-check.mjs out/work/chest-fit
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { build } from 'esbuild';
import { launch } from './lib/browser.mjs';

const root = process.cwd();
const output = resolve(process.argv[2] || 'out/work/chest-fit');
assert(relative(root,output).startsWith('out/work/'), 'Use an ignored out/work directory.');
await mkdir(output, { recursive: true });
const files = new Map(
  ['treasury.glb','treasury_fallen_figure.glb','treasury_fallen_figure_rough.glb','treasury_albedo.png','treasury_normal.png','treasury_orm.png'].map(n =>
    ['/assets/pillars_treasury/'+n, join(root,'public/assets/pillars_treasury',n)]),
);
const entry = `
import * as THREE from 'three';
import cfg from './config/showcase.json';
import { buildTreasuryUnit } from './src/world/treasury/index';
import { WalkSimulation } from './src/walk/simulation';
import { interactLive, liveNumbers } from './src/walk/live-step';
import { pickUpTool, holsterTool } from './src/hands/tools';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(960,540);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x171415);
const treasury=buildTreasuryUnit({seed:cfg.seed,tier:'rough'});scene.add(treasury.group);
const loaded=await treasury.blenderReady;if(!loaded)throw Error('Missing production treasury shell or maps');
// Fixed fill and a lamp at the player for a repeatable clearance inspection, not a look judgement.
scene.add(new THREE.HemisphereLight(0xffefd7,0x89745e,0.66));
const lamp=new THREE.PointLight(0xffd5a5,8,7,2);lamp.position.set(9.90,-1.62,-40.62);scene.add(lamp);
const sim=new WalkSimulation(cfg.seed),live=liveNumbers(cfg);
Object.assign(sim.state.walker,{x:10,y:-3.5,z:-40.162,eyeY:-3.5+live.eyeHeightM});
sim.state.areaId='4a';pickUpTool(sim.state.tools,'prybar','main');holsterTool(sim.state.tools,'prybar');
const cam=new THREE.PerspectiveCamera(55,960/540,0.02,65);
cam.position.set(sim.state.walker.x,sim.state.walker.eyeY,sim.state.walker.z);
cam.lookAt(10.85,-2.62,-39.962);
// Count the complete visible room, not just meshes inside the current camera.
// The memory figure is reachable unique RGBA8 images at base level, not driver memory.
function roomCost(){
 const images=new Set();let triangles=0,batches=0,baseTextureBytes=0;
 treasury.group.traverseVisible(o=>{
  if(!o.isMesh)return;const geo=o.geometry,mat=Array.isArray(o.material)?o.material:[o.material];
  if(!mat.some(m=>m.visible))return;
  triangles+=((geo.index?.count??geo.getAttribute('position').count)/3)*(o.isInstancedMesh?o.count:1);
  batches+=Array.isArray(o.material)?geo.groups.filter(g=>mat[g.materialIndex]?.visible).length:1;
  for(const m of mat)for(const t of Object.values(m)){
   if(!t?.isTexture||images.has(t.source))continue;
   const img=t.source.data;images.add(t.source);baseTextureBytes+=img.width*img.height*4;
  }
 });
 return {triangles,batches,images:images.size,baseTextureBytes};
}
window.exhibitFrame=press=>{
 const action=press?interactLive(sim,live).action:'none';
 const m=sim.state.mechanisms;
 treasury.setChestOpen(m.treasuryChestOpened?1:0);treasury.setJewelTaken(m.treasuryJewelTaken);
 treasury.update(1);renderer.render(scene,cam);
 return {action,open:m.treasuryChestOpened,taken:m.treasuryJewelTaken,shell:loaded,
   calls:renderer.info.render.calls,room:roomCost(),png:renderer.domElement.toDataURL('image/png').split(',')[1]};
};
// Same production shell, lamp and seed for each comparison. These are inspection views, not the film camera.
window.jarFrame=view=>{
 const shots={walk:[[8,-1.85,-40.3],[9.34,-2.95,-38.22]],close:[[8.82,-2.15,-39.62],[8.894,-2.92,-38.575]],
   base:[[9.45,-3.14,-39.60],[9.40,-3.30,-38.38]]};
 const [eye,target]=shots[view];cam.position.fromArray(eye);cam.lookAt(...target);
 treasury.update(1);renderer.render(scene,cam);
 const parts={};treasury.group.traverseVisible(o=>{if(o.isMesh&&/amphora/.test(o.name))
   parts[o.name]=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;});
 return {view,eye,target,shell:loaded,parts,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
   png:renderer.domElement.toDataURL('image/png').split(',')[1]};
};`;
const {outputFiles} = await build({stdin:{contents:entry,resolveDir:root,loader:'ts'},bundle:true,format:'esm',target:'es2022',loader:{'.woff2':'dataurl'},write:false,logLevel:'silent'});
const misses=[];
const server=createServer(async(req,res)=>{
  try {
    if(req.url==='/') {res.setHeader('content-type','text/html');res.end('<!doctype html><meta charset="utf-8"><script type="module" src="/app.js"></script>');}
    else if(req.url==='/app.js'){res.setHeader('content-type','text/javascript');res.end(outputFiles[0].contents);}
    else if(files.has(req.url)){res.setHeader('content-type',req.url.endsWith('.glb')?'model/gltf-binary':'image/png');res.end(await readFile(files.get(req.url)));}
    else if(req.url==='/favicon.ico')res.writeHead(204).end();
    else {misses.push(req.url);res.writeHead(404).end();}
  } catch(e){misses.push(e.message);res.writeHead(500).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
  const b=await launch({width:960,height:540});browser=b.browser;
  const errors=[];b.page.on('pageerror',e=>errors.push(e.message));
  b.page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await b.page.goto('http://127.0.0.1:'+server.address().port+'/');
  await b.page.waitForFunction(()=>typeof window.exhibitFrame==='function',undefined,{timeout:35000});
  const records=[];
  for(const [stage,open,taken] of [['closed',false,false],['open',true,false],['taken',true,true]]){
    const {png,...state}=await b.page.evaluate(press=>window.exhibitFrame(press),stage!=='closed');
    assert.deepEqual([state.shell,state.open,state.taken],[true,open,taken]);assert(state.calls>1);
    await writeFile(join(output,stage+'.png'),Buffer.from(png,'base64'));
    records.push({stage,...state});
  }
  if(process.argv.includes('--jars')){
    const jars=[];
    for(const view of ['walk','close','base']){
      const {png,...state}=await b.page.evaluate(v=>window.jarFrame(v),view);
      assert(state.shell&&state.parts.treasury_clay_amphorae>0&&state.parts.treasury_amphora_cloths>0);
      await writeFile(join(output,'jars-'+view+'.png'),Buffer.from(png,'base64'));jars.push(state);
    }
    await writeFile(join(output,'jars.json'),JSON.stringify(jars,null,2)+'\n');
    console.log(jars);
  }
  assert.deepEqual(misses,[]);assert.deepEqual(errors,[]);
  await writeFile(join(output,'records.json'),JSON.stringify(records,null,2)+'\n');
  console.log(records);
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}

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
function checkFittedRoom(records) {
  const rough=records.find(r=>r.mode==='installed-rough'),film=records.find(r=>r.mode==='installed-film');
  assert(rough && film,'Both installed detail levels must be present.');
  const visible=rough.poses.walk.room,resident=rough.revisit.residency;
  assert(visible.triangles<=35000 && visible.batches<=35,'Playable room exceeds its geometry or draw budget.');
  assert(visible.mipTextureBytes>visible.baseTextureBytes && visible.mipTextureBytes<=resident.attached);
  assert(resident.attached<=16000000,'Playable room maps, including hidden fallbacks, exceed 16 decimal MB.');
  assert(resident.cold.uploaded>0 && resident.handles>0 && resident.uploaded<=resident.attached,'Missing WebGL residency evidence.');
  for(const rec of [rough,film]) {
    const r=rec.revisit;
    assert(r.out.reached && r.out.area==='4' && r.back.reached && r.back.area==='4a');
    assert(r.back.open && r.back.taken && !r.returned.jewel && !r.restored.jewel);
    assert.equal(r.restored.room.mipTextureBytes,rec.poses.walk.room.mipTextureBytes);
  }
}
if(process.argv.includes('--verify-existing')) {
  checkFittedRoom(JSON.parse(await readFile(join(output,'installed.json'),'utf8')));
  console.log('Verified recorded playable room budget, tier restoration and chest return.');process.exit(0);
}
await mkdir(output, { recursive: true });
const files = new Map(
  ['treasury.glb','treasury_fallen_figure.glb','treasury_fallen_figure_rough.glb','treasury_albedo.png','treasury_normal.png','treasury_orm.png',
    'treasury_rough_albedo.png','treasury_rough_normal.png','treasury_rough_orm.png',
    'hall_pillars.glb','hall_pillars_albedo.png','hall_pillars_normal.png','hall_pillars_orm.png'].map(n =>
    ['/assets/pillars_treasury/'+n, join(root,'public/assets/pillars_treasury',n)]),
);
const entry = `
import * as THREE from 'three';
import cfg from './config/showcase.json';
import look from './config/look.json';
import { PILLARS_TREASURY_STILL_CAMERAS } from './src/world/pillarsTreasury/blenderAssets';
import { buildPillarsUnit } from './src/world/pillars';
import { buildTreasuryUnit } from './src/world/treasury/index';
import { WalkSimulation } from './src/walk/simulation';
import { interactLive, liveNumbers } from './src/walk/live-step';
import { pickUpTool, holsterTool } from './src/hands/tools';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(960,540);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x171415);
const variant=new URLSearchParams(location.search).get('figure');
const detail=variant?.endsWith('film')?'film':'rough';
const treasury=buildTreasuryUnit({seed:cfg.seed,tier:'rough',shellTier:detail,figureTier:variant==='control'?false:detail});scene.add(treasury.group);
// Worst retained fallback: force all in-room backup maps into WebGL before the
// asynchronous shell arrives. This is a stress test, not a whole-game estimate.
function inventory(){
 const all=new Set(),gpu=new Set();let attached=0,uploaded=0;
 treasury.group.traverse(o=>{if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material])for(const t of Object.values(m)){
    if(!t?.isTexture||all.has(t))continue;all.add(t);
    const img=t.source.data;let w=img.width,h=img.height,bytes=0;
    while(true){bytes+=w*h*4;if(!t.generateMipmaps||(w===1&&h===1))break;w=Math.max(1,w>>1);h=Math.max(1,h>>1);}
    attached+=bytes;const handle=renderer.properties.get(t).__webglTexture;
    if(handle && renderer.getContext().isTexture(handle) && !gpu.has(handle)){gpu.add(handle);uploaded+=bytes;}
  }
 });
 return {all,attached,uploaded,images:all.size,handles:gpu.size};
}
const stress=new URLSearchParams(location.search).has('warm');
if(stress)for(const t of inventory().all)renderer.initTexture(t);
const cold=inventory();delete cold.all;
const loaded=await treasury.blenderReady;if(!loaded)throw Error('Missing production treasury shell or maps');
// Recreate the brighter pre-installation material for exactly the original controls.
if(['rough','film','aged','bronze'].includes(variant)){
 const m=treasury.getFallenFigureAsset().material;
 m.onBeforeCompile=THREE.Material.prototype.onBeforeCompile;
 m.customProgramCacheKey=THREE.Material.prototype.customProgramCacheKey;
 m.color.set('#f2ff9e');m.roughness=.48;m.metalness=.56;m.needsUpdate=true;
}
if(variant==='aged'||variant==='bronze'){
 const m=treasury.getFallenFigureAsset().material;
 // Independent surface brackets; no map, geometry, lighting or transform changes.
 if(variant==='aged'){m.roughness=.68;m.metalness=.59;m.color.set('#d7dcaa');}
 else{m.roughness=.76;m.metalness=.68;m.color.set('#c6bc99');}
}
// Fixed fill and a lamp at the player for a repeatable clearance inspection, not a look judgement.
if(!variant)scene.add(new THREE.HemisphereLight(0xffefd7,0x89745e,0.66));
const lamp=variant?new THREE.PointLight('#ffae54',10.5,16,1.65):new THREE.PointLight(0xffd5a5,8,7,2);
lamp.position.set(9.90,-1.62,-40.62);scene.add(lamp);
let hall=null;
if(variant){
 hall=buildPillarsUnit({seed:cfg.seed,tier:'rough'});scene.add(hall.group);
 if(!await hall.blenderReady)throw Error('Missing neighbouring hall');hall.update(1);
 renderer.toneMappingExposure=look.exposure.byArea.treasury;
}
const sim=new WalkSimulation(cfg.seed),live=liveNumbers(cfg);
Object.assign(sim.state.walker,{x:10,y:-3.5,z:-40.162,eyeY:-3.5+live.eyeHeightM});
sim.state.areaId='4a';pickUpTool(sim.state.tools,'prybar','main');holsterTool(sim.state.tools,'prybar');
const cam=new THREE.PerspectiveCamera(55,960/540,0.02,65);
cam.position.set(sim.state.walker.x,sim.state.walker.eyeY,sim.state.walker.z);
cam.lookAt(10.85,-2.62,-39.962);
// Count the complete visible room, not just meshes inside the current camera.
// The memory figure is reachable unique RGBA8 images at base level, not driver memory.
function roomCost(){
 const images=new Set();let triangles=0,batches=0,baseTextureBytes=0,mipTextureBytes=0;
 treasury.group.traverseVisible(o=>{
  if(!o.isMesh)return;const geo=o.geometry,mat=Array.isArray(o.material)?o.material:[o.material];
  if(!mat.some(m=>m.visible))return;
  triangles+=((geo.index?.count??geo.getAttribute('position').count)/3)*(o.isInstancedMesh?o.count:1);
  batches+=Array.isArray(o.material)?geo.groups.filter(g=>mat[g.materialIndex]?.visible).length:1;
  for(const m of mat)for(const t of Object.values(m)){
   if(!t?.isTexture||images.has(t.source))continue;
   const img=t.source.data;images.add(t.source);baseTextureBytes+=img.width*img.height*4;
   let w=img.width,h=img.height;
   while(true){mipTextureBytes+=w*h*4;if(!t.generateMipmaps||(w===1&&h===1))break;
     w=Math.max(1,w>>1);h=Math.max(1,h>>1);}
  }
 });
 return {triangles,batches,images:images.size,baseTextureBytes,mipTextureBytes};
}
// Traverse the scripted doorway in both directions. Keep the same instance and
// mechanism state; reinstate unit visibility as it returns to the drawing set.
window.visitHall=back=>{
 const out=[[5.3,-3.5,-39.75],[2.55,-3.5,-39.75],[0,-3.5,-39.75]];
 const route=back?[[2.55,-3.5,-39.75],[5.3,-3.5,-39.75],[10,-3.5,-40.162]]:out;
 const results=route.map((p,i)=>sim.moveTo(p, i===(back?1:2)?{targetStateId:back?'treasury_entry':'pillars_lit'}:{}));
 treasury.group.visible=back;
 return {area:sim.state.areaId,reached:results.every(r=>r.reached),taken:sim.state.mechanisms.treasuryJewelTaken,
   open:sim.state.mechanisms.treasuryChestOpened,tick:sim.state.tick};
};
window.swapShell=t=>treasury.setShellTier(t);
window.roomResidency=()=>{const r=inventory();delete r.all;return {cold,...r};};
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
 const parts={};let clayJarsTriangles=0;
 treasury.group.traverseVisible(o=>{if(!o.isMesh)return;
   const tris=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;
   if(/amphora/.test(o.name))parts[o.name]=tris;
   if(o.userData?.partId==='treasury.clay-jars-and-vases')clayJarsTriangles+=tris;});
 const j=treasury.getClayJarsAsset?.()??null;
 const jarsAsset=j?{id:j.id,triangles:j.triangles,drawCalls:j.drawCalls}:null;
 return {view,eye,target,shell:loaded,parts,jarsAsset,clayJarsTriangles,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
   png:renderer.domElement.toDataURL('image/png').split(',')[1]};
};
// These compare two loaded production units, not the full film or the animated hand.
// The point source uses the carried torch's base colour, intensity, distance and decay.
// Position is prescribed and identical between variants; there is no ambient fill.
window.figureFrame=view=>{
 const fixed=PILLARS_TREASURY_STILL_CAMERAS['treasury.s05'];
 const camset={fixed:[fixed.p,fixed.lookAt,fixed.vfovDeg],walk:[[8.10,-3.5+live.eyeHeightM,-40.16],[9.51,-2.70,-41.98],53],
  shoulder:[[9.91,-2.03,-40.99],[9.39,-2.41,-42.08],43],
  sole:[[9.98,-3.00,-40.94],[9.63,-3.36,-41.91],42],
  chest:[[10,-3.5+live.eyeHeightM,-40.162],[10.85,-2.62,-39.962],55],
  neighbour:[[0,-3.5+live.eyeHeightM,-36.0],[0,-1.25,-44],53]};
 const [eye,target,fov]=camset[view];cam.position.fromArray(eye);cam.lookAt(...target);
 cam.fov=fov;cam.updateProjectionMatrix();lamp.position.fromArray(view==='neighbour'?eye:view==='chest'?[9.90,-1.62,-40.62]:[8.1,-1.96,-40.24]);
 treasury.update(1);renderer.render(scene,cam);
 const f=treasury.getFallenFigureAsset(),mesh=treasury.group.getObjectByName('treasury_toppled_statue');
 return {view,eye,target,fov,room:roomCost(),figure:f?{url:f.url,triangles:f.triangles}:null,
  standInVisible:mesh.visible,drawn:renderer.info.render.triangles,calls:renderer.info.render.calls,
  jewel:treasury.group.getObjectByName('treasury_gold_scorpion_jewel').visible,
  png:renderer.domElement.toDataURL('image/png').split(',')[1]};
};
window.figureContact=()=>{
 const f=treasury.getFallenFigureAsset();if(!f)return null;
 const shell=treasury.getBlenderAsset().object;treasury.group.updateMatrixWorld(true);
 const v=new THREE.Vector3(),low=new THREE.Vector3(0,Infinity,0),back=new THREE.Vector3(0,0,Infinity);
 const pts=[];let top=-Infinity,nearestWheelVertex=Infinity;
 f.object.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);pts.push(v.toArray());top=Math.max(top,v.y);
   if(v.y<low.y)low.copy(v);if(v.z<back.z)back.copy(v);
   const w=v.clone().sub(new THREE.Vector3(8.832,-3,-41.95)).applyAxisAngle(new THREE.Vector3(1,0,0),0.18);
   nearestWheelVertex=Math.min(nearestWheelVertex,Math.hypot(Math.hypot(w.x,w.y)-.455,w.z)-.045);
  }});
 const ray=(from,dir)=>new THREE.Raycaster(from,dir).intersectObject(shell,true)[0]?.point.toArray();
 const floor=ray(low.clone().add(new THREE.Vector3(0,.15,0)),new THREE.Vector3(0,-1,0));
 const wall=ray(back.clone().add(new THREE.Vector3(0,0,.15)),new THREE.Vector3(0,0,-1));
 const soles=pts.filter(p=>p[1]-low.y<.002),xs=soles.map(p=>p[0]);
 return {low:low.toArray(),back:back.toArray(),floor,wall,soleGap:floor?low.y-floor[1]:null,
  backGap:wall?back.z-wall[2]:null,soleContactXSpan:Math.max(...xs)-Math.min(...xs),
  crownClearance:wall?Math.min(...pts.filter(p=>p[1]>top-.10).map(p=>p[2]))-wall[2]:null,nearestWheelVertex};
};`;
const {outputFiles} = await build({stdin:{contents:entry,resolveDir:root,loader:'ts'},bundle:true,format:'esm',target:'es2022',loader:{'.woff2':'dataurl'},write:false,logLevel:'silent'});
const misses=[];
const server=createServer(async(req,res)=>{
  try {
    if(req.url==='/'||req.url.startsWith('/?figure=')) {res.setHeader('content-type','text/html');res.end('<!doctype html><meta charset="utf-8"><script type="module" src="/app.js"></script>');}
    else if(req.url==='/app.js'){res.setHeader('content-type','text/javascript');res.end(outputFiles[0].contents);}
    else if(files.has(req.url)){res.setHeader('content-type',req.url.endsWith('.glb')?'model/gltf-binary':'image/png');res.end(await readFile(files.get(req.url)));}
    else if(/^\/assets\/treasury\/[a-z0-9_.-]+\.(glb|png)$/i.test(req.url)){res.setHeader('content-type',req.url.endsWith('.glb')?'model/gltf-binary':'image/png');res.end(await readFile(join(root,'public',req.url)));}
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
  const uri='http://127.0.0.1:'+server.address().port+'/';
  if(['--figures','--finishes','--patina','--installed'].some(flag=>process.argv.includes(flag))){
    const records=[];
    const patina=process.argv.includes('--patina'), finishes=process.argv.includes('--finishes')||patina;
    const installed=process.argv.includes('--installed');
    for(const mode of installed?['installed-rough','installed-film']:patina?['patina']:finishes?['aged','bronze']:['control','rough','film']){
      await b.page.goto(uri+'?figure='+mode+(process.argv.includes('--warm-fallback')?'&warm=1':''));
      await b.page.waitForFunction(()=>typeof window.figureFrame==='function',undefined,{timeout:60000});
      const snap=async (view,suffix=view)=>{
        const {png,...data}=await b.page.evaluate(v=>window.figureFrame(v),view);
        assert.equal(data.standInVisible,mode==='control');assert.equal(!!data.figure,mode!=='control');
        await writeFile(join(output,mode+'-'+suffix+'.png'),Buffer.from(png,'base64'));
        return data;
      };
      const poses={};for(const v of ['fixed','walk','shoulder','sole','neighbour'])poses[v]=await snap(v);
      const contact=await b.page.evaluate(()=>window.figureContact());const actions=[];
      if(finishes){records.push({mode,poses,contact}); continue;}
      for(const [name,act] of [['closed','none'],['open','pry_treasury_chest'],['taken','take_treasury_jewel']]){
        const state=await b.page.evaluate(press=>{const {png,...s}=window.exhibitFrame(press);return s},name!=='closed');
        assert.equal(state.action,act);assert.equal(state.open,name!=='closed');assert.equal(state.taken,name==='taken');
        const frame=await snap('chest','chest-'+name);assert.equal(frame.jewel,name!=='taken');actions.push({name,state,frame});
      }
      let revisit=null;
      if(installed && process.argv.includes('--revisit')){
        const out=await b.page.evaluate(()=>window.visitHall(false));
        assert(out.reached && out.area==='4' && out.taken && out.open);
        const away=await snap('neighbour','away');
        const back=await b.page.evaluate(()=>window.visitHall(true));
        assert(back.reached && back.area==='4a' && back.taken && back.open);
        const returned=await snap('chest','returned');assert.equal(returned.jewel,false);
        const startTier=mode.endsWith('film')?'film':'rough',other=startTier==='film'?'rough':'film';
        assert(await b.page.evaluate(t=>window.swapShell(t),other));
        const switched=await snap('walk','switched');
        assert(await b.page.evaluate(t=>window.swapShell(t),startTier));
        const restored=await snap('chest','restored');assert.equal(restored.jewel,false);
        revisit={out,away,back,returned,switched,restored,residency:await b.page.evaluate(()=>window.roomResidency())};
      }
      records.push({mode,poses,contact,actions,revisit});console.log(mode,poses.walk.room,contact);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(misses,[]);
    await writeFile(join(output,installed?'installed.json':patina?'patina.json':finishes?'finishes.json':'figures.json'),JSON.stringify(records,null,2)+'\n');
    if(installed && process.argv.includes('--revisit') && process.argv.includes('--warm-fallback'))checkFittedRoom(records);
  } else {
  await b.page.goto(uri);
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
      assert(state.shell&&(state.jarsAsset?state.jarsAsset.triangles>0&&state.clayJarsTriangles>0:state.parts.treasury_clay_amphorae>0&&state.parts.treasury_amphora_cloths>0));
      await writeFile(join(output,'jars-'+view+'.png'),Buffer.from(png,'base64'));jars.push(state);
    }
    await writeFile(join(output,'jars.json'),JSON.stringify(jars,null,2)+'\n');
    console.log(jars);
  }
  assert.deepEqual(misses,[]);assert.deepEqual(errors,[]);
  await writeFile(join(output,'records.json'),JSON.stringify(records,null,2)+'\n');
  console.log(records);
  }
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}

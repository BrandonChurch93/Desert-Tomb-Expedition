// Repeatable local inspection of the production pillar hall, not a whole-world capture.
// Run with an ignored out/work directory and 'previous' (regression) or 'installed'.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { build } from 'esbuild';
import { launch } from './lib/browser.mjs';
const root=process.cwd(), output=resolve(process.argv[2]||'out/work/pillars-sun-check'), mode=process.argv[3]||'installed';
assert(relative(root,output).startsWith('out/work/')&&['previous','installed','trial'].includes(mode));
await mkdir(output,{recursive:true});
const files=new Map();
for(const folder of ['pillars_treasury','mechanisms']){
  for(const name of await readdir(join(root,'public/assets',folder))){
    if(/\.(json|png|glb)$/.test(name)) files.set('/assets/'+folder+'/'+name,join(root,'public/assets',folder,name));
  }
}
const pocketRun=process.argv.includes('--pockets');
const entry=`
import * as T from 'three';
import cfg from './config/showcase.json';
import { buildPillarsUnit } from './src/world/pillars';
import { PILLARS_TREASURY_STILL_CAMERAS } from './src/world/pillarsTreasury/blenderAssets';
import { loadAndAttachHeroMechanisms } from './src/world/mechanisms/mechanismLoader';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(960,540);renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;document.body.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x161310);
const room=buildPillarsUnit({seed:cfg.seed,tier:'rough'});scene.add(room.group);
const shell=await room.blenderReady;
const mounted=await loadAndAttachHeroMechanisms({pillarsRoot:room.group});
if(!shell||mounted.failed.length)throw Error('Missing production hall or mechanism');
// Only the lights in the authored room: in particular, no fill in the unlit state.
const cam=new T.PerspectiveCamera(54,960/540,0.04,65);
const get=n=>room.group.getObjectByName(n);
const halves=['left','right'].map(s=>get('pillars_sun_seal_'+s));
const leaves=['left','right'].map(s=>get('hero_gilded_tomb_door_pillars_'+s));
if([...halves,...leaves].some(o=>!o)) throw Error('Missing leaf or medallion half');
window.sunPose=({p,solved,night,view})=>{
  room.setFarDoorOpen(p);room.setBeamActive(solved);room.setEscapeNight(night);room.setTroughsLit(!night&&solved);room.update(1);mounted.sync();
  const fitted=PILLARS_TREASURY_STILL_CAMERAS['pillars.s04'];
  if(view==='fit'){cam.position.fromArray(fitted.p);cam.lookAt(...fitted.lookAt);cam.fov=fitted.vfovDeg;}
  else{cam.position.set(0.17,-3.5+cfg.walk.eyeHeightM,view==='near'?-48.8:-44.0);cam.lookAt(0,-1.65,view==='control'?-28:-52.96);cam.fov=54;}
  cam.updateProjectionMatrix();scene.updateMatrixWorld(true);renderer.render(scene,cam);
  const phys=halves.map((o,i)=>{
    const b=new T.Box3().setFromObject(o);const target=o.getWorldPosition(new T.Vector3());
    // From in front of this half, check if a relief on the loaded gilt leaf covers it.
    const ray=new T.Raycaster(new T.Vector3(target.x+(i?0.065:-0.065),target.y,-50),new T.Vector3(0,0,-1));
    const hits=ray.intersectObjects([o,leaves[i]],true).filter(h=>h.object.visible);
    return {visible:o.visible,pivot:o.parent.name,pivotX:o.parent.position.x,centreX:o.getWorldPosition(new T.Vector3()).x,
      box:[...b.min.toArray(),...b.max.toArray()],front:hits[0]?.object===o,shadow:[o.castShadow,o.receiveShadow],
      gold:o.material.emissiveIntensity,heroVisible:leaves[i].visible};
  });
  // What can actually be seen from in front of the open doorway? Collect the
  // nearest rendered surface, not a hidden fallback mesh or a bounding box.
  const visible=o=>o.visible&&(!o.parent||visible(o.parent));
  const surface=(x,y)=>{
    const ray=new T.Raycaster(new T.Vector3(x,y,-49.75),new T.Vector3(0,0,-1),0,3.8);
    const hit=ray.intersectObject(room.group,true).find(h=>h.object.isMesh&&visible(h.object)&&!h.object.material.transparent);
    return hit?{name:hit.object.name,z:hit.point.z}:null;
  };
  const pockets=[-2.53,-2.16,-1.78,1.78,2.16,2.53].map(x=>({x,hit:surface(x,-1.74)}));
  const passage=[-0.8,0,0.8].map(x=>({x,hit:surface(x,-1.74)}));
  const glow=get('pillars_seal_hit_glow'), beam=get('pillars_mirror_beam')||room.meshes.find(m=>m.name.includes('mirror_beam'));
  const mirrors=room.meshes.filter(m=>m.name.includes('face')&&m.name.includes('mirror')).map(m=>({name:m.name,emit:m.material.emissiveIntensity}));
  return {shell,phys,mirrors,pockets,passage,glow:glow?.visible??false,beam:beam?.visible??null,calls:renderer.info.render.calls,
    triangles:renderer.info.render.triangles,lights:room.lights.length,frame:renderer.domElement.toDataURL('image/png').split(',')[1]};
};`;
// A trial can read verified copies of these four modules without changing the
// worktree. Resolve imports against their real location in the production tree.
const trial=process.argv[4]?.startsWith('--')?null:process.argv[4], plugins=[];
if(trial){
  assert.equal(mode,'trial');
  const allowed=new Set(['src/world/pillars/geometry.ts','src/world/pillars/materials.ts','src/world/pillars/index.ts','src/world/pillars/spec.ts','src/world/pillars/textures.ts','src/world/mechanisms/mechanismLoader.ts']);
  plugins.push({name:'hall-trial',setup(b){
    b.onLoad({filter:/\.ts$/},async a=>{
      const rel=relative(root,a.path);if(!allowed.has(rel)||!existsSync(join(trial,rel)))return;
      return {contents:await readFile(join(trial,rel),'utf8'),loader:'ts',resolveDir:dirname(a.path)};
    });
  }});
}
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:root,loader:'ts'},plugins,bundle:true,format:'esm',target:'es2022',write:false,logLevel:'silent'});
const misses=[],errors=[],records=[];
const server=createServer(async(req,res)=>{
  try{
    if(req.url==='/'){res.setHeader('content-type','text/html');res.end('<!doctype html><meta charset="utf-8"><script type="module" src="/app.js"></script>');}
    else if(req.url==='/app.js'){res.setHeader('content-type','text/javascript');res.end(outputFiles[0].contents);}
    else if(files.has(req.url)){res.setHeader('content-type',req.url.endsWith('.glb')?'model/gltf-binary':req.url.endsWith('.png')?'image/png':'application/json');res.end(await readFile(files.get(req.url)));}
    else if(req.url==='/favicon.ico')res.writeHead(204).end();
    else{misses.push(req.url);res.writeHead(404).end();}
  }catch(e){misses.push(e.message);res.writeHead(500).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
  const b=await launch({width:960,height:540});browser=b.browser;
  b.page.on('pageerror',e=>errors.push(e.message));
  b.page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await b.page.goto('http://127.0.0.1:'+server.address().port+'/');
  await b.page.waitForFunction(()=>typeof window.sunPose==='function',undefined,{timeout:45000});
  for(const [name,p,solved,night,view] of [
    ['fitted-solved',0,true,false,'fit'],['walker-unsolved',0,false,false,'walker'],['near-unsolved',0,false,false,'near'],
    ['near-lit',0,true,false,'near'],['near-half',0.5,true,false,'near'],['near-open',1,true,false,'near'],
    ['near-night',0,true,true,'near'],['return-control',1,true,false,'control'],['near-reclosed',0,true,false,'near']]){
    if(pocketRun&&!['fitted-solved','near-lit','near-half','near-open','near-night','near-reclosed','return-control'].includes(name))continue;
    const {frame,...s}=await b.page.evaluate(a=>window.sunPose(a),{p,solved,night,view});
    assert(s.shell&&s.calls>1&&s.phys.length===2&&s.lights===5);
    if(pocketRun&&mode==='installed'){
      assert(s.pockets.length===6&&s.pockets.every(r=>r.hit?.name==='pillars_far_door_surround'),name+': a moving leaf is exposed beside the opening');
      assert.deepEqual(s.passage.map(r=>Boolean(r.hit)),p===1?[false,false,false]:p===0.5?[true,false,true]:[true,true,true],name+': centre clearance');
      if(night)assert(!s.beam&&!s.glow,name+': daylight effect visible at night');
    }
    for(const [i,h] of s.phys.entries()){
      assert(h.heroVisible&&h.pivot==='pillars_far_door_'+(i?'right':'left')+'_pivot'&&Math.abs(h.centreX-(i?1:-1)*1.4*p)<1e-6);
      if(mode!=='trial')assert.equal(h.visible,mode==='installed',name);
      if(mode==='installed'){
        assert(h.front&&h.shadow.every(Boolean),name+': actual seal must sit in front of the loaded leaf');
        if(p>=0.5)assert.equal(h.gold,0,name+': no illuminated gold outside the beam');
      }
      if(!solved||night)assert.equal(h.gold,0);
    }
    if(!solved||night||p>0.05)assert(!s.glow);
    await writeFile(join(output,name+'.png'),Buffer.from(frame,'base64'));
    records.push({name,p,solved,night,view,...s});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(misses,[]);
  await writeFile(join(output,'records.json'),JSON.stringify({mode,records,errors,misses},null,2)+'\n');
  console.log(mode+': production shell, two gilt leaves, '+records.length+' poses; no missing assets or browser errors.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}

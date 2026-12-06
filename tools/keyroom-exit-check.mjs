// Player-height comparison, with the production shell, mechanisms and two room torches.
// This isolates the authored room: it does not claim to render the neighboring gallery.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { build } from 'esbuild';
import { launch } from './lib/browser.mjs';

const root=process.cwd(), output=resolve(process.argv[2] || 'out/work/keyroom-exit-fit');
assert(relative(root,output).startsWith('out/work/')); await mkdir(output,{recursive:true});
const files=new Map();
for(const folder of ['bridge_keyroom','mechanisms']){
  for(const name of await readdir(join(root,'public/assets',folder))){
    if(/\.(json|png|glb)$/.test(name)) files.set('/assets/'+folder+'/'+name,join(root,'public/assets',folder,name));
  }
}
const entry=`
import * as THREE from 'three';
import cfg from './config/showcase.json';
import {buildKeyroomUnit} from './src/world/keyroom';
import {loadAndAttachHeroMechanisms} from './src/world/mechanisms/mechanismLoader';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(960,540);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x151210);
const room=buildKeyroomUnit({seed:cfg.seed,tier:'rough',torchesLit:true});
scene.add(room.group);
const shell=await room.blenderReady;
const mounted=await loadAndAttachHeroMechanisms({keyroomRoot:room.group});
if(!shell||mounted.failed.length)throw Error('Missing production shell or mechanism');
room.setCeilingHeight(-1.2);room.update(1);mounted.sync();
const cam=new THREE.PerspectiveCamera(54,960/540,0.02,40);
const leaf=room.group.getObjectByName('hero_door_keyroom_exit');
const ent=room.group.getObjectByName('hero_door_keyroom_entry');
window.doorPose=({p,entryView})=>{
  room.setDoorDrop(1,p);room.group.updateMatrixWorld(true);
  cam.position.set(0.35,-3.5+cfg.walk.eyeHeightM,-68.35);
  cam.lookAt(0,-2.40,entryView?-65.85:-70.15);
  renderer.render(scene,cam);
  const box=new THREE.Box3().setFromObject(leaf);
  return {shell,calls:renderer.info.render.calls,y:leaf.parent.position.y,entryY:ent.parent.position.y,
    maxZ:box.max.z,minX:box.min.x,maxX:box.max.x,bottom:box.min.y,
    png:renderer.domElement.toDataURL('image/png').split(',')[1]};
};`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:root,loader:'ts'},bundle:true,format:'esm',target:'es2022',write:false,logLevel:'silent'});
const misses=[], errors=[], records=[];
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
  b.page.on('pageerror',e=>errors.push(e.message));b.page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await b.page.goto('http://127.0.0.1:'+server.address().port+'/');
  await b.page.waitForFunction(()=>typeof window.doorPose==='function',undefined,{timeout:45000});
  for(const [name,p,entryView] of [['open',0,false],['half',0.5167,false],['shut',1,false],['half-reopen',0.5167,false],['reopened',0,false],['entry-control',1,true]]){
    const {png,...s}=await b.page.evaluate(a=>window.doorPose(a),{p,entryView});
    assert(s.shell&&s.calls>1&&s.minX<=-0.5&&s.maxX>=0.5&&s.maxZ < -70.05);
    assert(Math.abs(s.y-(-0.5-2*p))<1e-8 && Math.abs(s.entryY+2.4)<1e-6);
    await writeFile(join(output,name+'.png'),Buffer.from(png,'base64'));
    records.push({name,p,entryView,...s});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(misses,[]);
  await writeFile(join(output,'records.json'),JSON.stringify({records,errors,misses},null,2)+'\n');
  console.log('Six player-height draws: shell loaded, all seals and poses passed, no missing assets or browser errors.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}

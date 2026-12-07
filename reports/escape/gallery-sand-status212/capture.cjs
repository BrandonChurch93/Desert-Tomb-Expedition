// Captures only the revised shelf and near-torch frame. Both controls are saved images.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process'), {createHash} = require('node:crypto');
const {chromium} = require('playwright-core'), {build} = require('esbuild');
const root=process.cwd(), dest=path.resolve(process.argv[2] || path.join(__dirname,'media'));
const assetPublic=path.resolve(process.env.RIG_PUBLIC || path.join(root,'public'));
const base='d37fa072b904d16ddbe22fdfc5e6f8acee3094ca', file='src/world/escape/galleryDrifts.ts';
const control=execFileSync('git',['show',base+':'+file],{cwd:root});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(sha(control),'b559554989f14d3ade735a7e9e0dbb6f59442de316a71cdbe3ea2f3f3d3553d4');
const prev=path.resolve(__dirname,'../gallery-sand-status211'), out=path.dirname(dest);
const names=['Desert Tomb Expedition - Work in Progress 3869 - Gallery - Tapered Sand Shelf - 2560x720.png',
  'Desert Tomb Expedition - Work in Progress 3870 - Gallery - Sand Grain beside the Carried Torch - 1920x540.png'];
const leftShelf=path.join(prev,'media','shelf-status211.png');
assert.equal(sha(fs.readFileSync(leftShelf)),'95665537ef885dff3f0c64f4632dea1d125fc2029dcac866f7e5789d1c3fa4cd');
const torchSource=path.join(root,'out/work/status211/torch-samples/s059.jpg');
const rgbArgs=fs.existsSync(torchSource)?[torchSource]:[path.join(__dirname,'media',names[1]),'-crop','960x540+0+0','+repage'];
if(fs.existsSync(torchSource))assert.equal(sha(fs.readFileSync(torchSource)),'0a4b3e3e28b0e4183ea1ff45f3f09a1be13aaf312ccba5bf8342a5a8a25b0261');
const torchRGB=execFileSync('convert',[...rgbArgs,'-depth','8','RGB:-'],{maxBuffer:4e6});
assert.equal(sha(torchRGB),'df46fd562e841cff0fd34e00eed15fbc5cb8adb716f0297c27d44fe63382790a');
const priorShelf=JSON.parse(fs.readFileSync(path.join(prev,'comparison.json'))).frames[3];
const priorMotion=JSON.parse(fs.readFileSync(path.join(prev,'motion.json')));
const priorTorch=priorMotion.poses[59];
// Reuse the actual engine methods without starting a second game or rebuilding
// its entire world. Fail if the methods can't be found in this source tree.
function carriedRig(){
  const ts=require('typescript'),name=path.join(root,'src/core/engine.ts');
  const sf=ts.createSourceFile(name,fs.readFileSync(name,'utf8'),ts.ScriptTarget.Latest,true);
  const engine=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Engine');
  const tick=sf.statements.filter(ts.isVariableStatement).flatMap(s=>Array.from(s.declarationList.declarations))
    .find(n=>n.name.getText(sf)==='PHASE3_STILL_TICK').getText(sf);
  const methods=['mountToolsInHands','applyHandsMotionPose','syncCarriedTorchAndHands','setHandsMotion']
    .map(id=>engine.members.find(n=>ts.isMethodDeclaration(n)&&n.name.getText(sf)===id).getText(sf)).join('\n');
  return `import {setCarriedFlameBurning} from '../hands/nearLightKnee';
    import {evaluateCarriedTorchIntensity,computeStandInTorchPosition,CARRIED_TORCH_COLOR,CARRIED_TORCH_DISTANCE,CARRIED_TORCH_DECAY} from '../scene/carriedTorchByPlace';
    const ${tick};
    export class CarriedRig {
      constructor(camera,blockout,config){Object.assign(this,{camera,blockout,config,carriedTorchActive:true,handsMotionPhaseS:0});}
      ${methods}
    }`;
}
async function main() {
  fs.mkdirSync(dest,{recursive:true});
  if(names.some(n=>fs.existsSync(path.join(dest,n)))||fs.existsSync(path.join(out,'comparison.json')))throw Error('Use an empty output directory');
  const script = await build({entryPoints:[path.join(__dirname,'scene.js')],bundle:true,platform:'browser',
    format:'iife',write:false,logLevel:'silent',plugins:[{name:'frozen-control',setup(b){
      b.onResolve({filter:/^drift-control$/},()=>({path:'original',namespace:'control'}));
      b.onLoad({filter:/.*/,namespace:'control'},()=>({contents:control.toString(),loader:'ts',resolveDir:path.join(root,'src/world/escape')}));
      b.onResolve({filter:/^carried-rig$/},()=>({path:'capture-rig',namespace:'rig'}));
      b.onLoad({filter:/.*/,namespace:'rig'},()=>({contents:carriedRig(),loader:'ts',resolveDir:path.join(root,'src/core')}));
    }}]});
  const server = http.createServer((req,res)=>{
    const url = new URL(req.url,'http://localhost').pathname;
    if(url==='/') {res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{display:block}</style><script defer src="/capture.js"></script>');}
    if(url==='/capture.js'){res.setHeader('Content-Type','text/javascript');return res.end(script.outputFiles[0].contents);}
    if(url==='/favicon.ico'){res.writeHead(204);return res.end();}
    if(!/^\/assets\/(escape|gallery\/architecture|hands|tools\/(?:torch|prybar))\/[\w./-]+$/.test(url) || url.includes('..')){res.writeHead(404);return res.end();}
    const f=path.join(/^\/assets\/(hands|tools)\//.test(url)?assetPublic:path.join(root,'public'),url);
    if(!fs.existsSync(f)){res.writeHead(404);return res.end();}
    res.setHeader('Content-Type',({'.png':'image/png','.glb':'model/gltf-binary','.json':'application/json'})[path.extname(f)]||'application/octet-stream');
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok)); let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROME||'/opt/pplx-chromium/chrome',headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=1048576','--disable-gpu-shader-disk-cache','--renderer-process-limit=1']});
    const page=await browser.newPage({viewport:{width:1280,height:720}}), faults=[];
    page.on('pageerror',e=>{faults.push(e.message); console.error(e.message);});
    page.on('console',m=>{if(m.type()==='error'){faults.push(m.text());console.error(m.text());}});
    page.on('response',r=>{if(r.status()>=400)faults.push(r.status()+' '+new URL(r.url()).pathname);});
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    const metrics=await page.evaluate(()=>window.ready);
    for(const f of metrics.protectedFoot){assert.equal(f.vertices,198);assert.equal(f.changed,0);}
    const {png,shader:shelfProgram,...shelf}=await page.evaluate(()=>window.captureDrift('shelf','after'));
    const {name:shelfFile,view,version,...expectedShelf}=priorShelf;
    assert.equal(view,'shelf');assert.equal(version,'after');
    assert.deepEqual(shelf,expectedShelf,'Shelf camera or lights differ');
    const rig=await page.evaluate(()=>window.mountRig());
    assert.deepEqual(rig,priorMotion.rig,'Hand / tool rig differs');
    const {jpeg,shader:torchProgram,...torch}=await page.evaluate(()=>window.captureTorch());
    assert.deepEqual(torch,priorTorch,'Torch pose or light differs');
    for(const p of [shelfProgram,torchProgram]){
      assert.equal(p.linked,true);assert.ok(p.driftAttribute>=0);assert.equal(p.cacheKey,'escape-interior-drift-v4');
    }
    assert.deepEqual(faults,[]);
    const pngBytes=Buffer.from(png.split(',')[1],'base64'),jpegBytes=Buffer.from(jpeg.split(',')[1],'base64');
    assert.equal(pngBytes.readUInt32BE(16),1280);assert.equal(pngBytes.readUInt32BE(20),720);
    // Retain the two camera outputs under ignored work before any external image
    // decoding. Use ordinary input files, not ImageMagick's stdin pseudo-files.
    const checkRoot=path.join(root,'out/work/status212');fs.mkdirSync(checkRoot,{recursive:true});
    const checkpoint=fs.mkdtempSync(path.join(checkRoot,'camera-'));
    const rhsShelf=path.join(checkpoint,'shelf.png'),rhsTorch=path.join(checkpoint,'torch.jpg');
    fs.writeFileSync(rhsShelf,pngBytes,{flag:'wx'});fs.writeFileSync(rhsTorch,jpegBytes,{flag:'wx'});
    const profiles=metrics.profiles;const shelfRings=Object.fromEntries(['before','after'].map(k=>[k,profiles[k][2].pictured]));
    const records={
      controlCommit:base,controlModuleSHA256:sha(control),revisedModuleSHA256:sha(fs.readFileSync(path.join(root,file))),
      scope:'Revised views only. Prior pixels at left. Staged partial gallery, not play. One sampled torch pose, not motion verification.',
      comparisons:names,metrics,shelfRings,shelf,torch,rig,programs:{shelf:shelfProgram,torch:torchProgram},faults,
      controls:{shelfOriginalSHA256:sha(fs.readFileSync(leftShelf)),torchSample:59,torchOriginalRGB8SHA256:sha(torchRGB)}
    };
    const receipt=JSON.stringify(records,null,2)+'\n';
    fs.writeFileSync(path.join(checkpoint,'match.json'),receipt,{flag:'wx'});
    assert.equal(execFileSync('identify',['-format','%wx%h',rhsTorch]).toString(),'960x540');
    const frames=[
      [names[0],[leftShelf,rhsShelf],'2560x720'],
      [names[1],[...rgbArgs,rhsTorch],'1920x540']
    ];
    for(const [name,args,dims] of frames){
      const final=path.join(dest,name);
      if(fs.existsSync(final))throw Error('Refusing to overwrite '+name);
      execFileSync('convert',[...args,'+append','PNG24:'+final]);
      assert.equal(execFileSync('identify',['-format','%wx%h',final]).toString(),dims);
    }
    fs.writeFileSync(path.join(out,'comparison.json'),receipt,{flag:'wx'});
    console.log('Saved two matched comparisons.',JSON.stringify({shelfRings,foot:metrics.protectedFoot,torchCd:torch.candela}));
  } finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

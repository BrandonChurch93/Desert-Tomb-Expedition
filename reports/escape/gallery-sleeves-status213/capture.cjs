// Single-frame audit of both explorer sleeves. Reuse the earlier gallery scene, never render a control.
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
const prev=path.resolve(__dirname,'../gallery-sand-status212');
const earlier=JSON.parse(fs.readFileSync(path.join(prev,'comparison.json'),'utf8'));
const work=path.join(root,'out/work/status213');
const outputRecord=path.join(path.dirname(dest),'comparison.json');
const names=[
  'Desert Tomb Expedition - Work in Progress 3871 - Gallery - Explorer Sleeves in Torchlight - 1920x540.png',
  'Desert Tomb Expedition - Work in Progress 3872 - Gallery - Torch Sleeve Detail - 1440x404.png'
];
const original=process.env.TORCH_CONTROL || path.join(root,'out/work/status212/camera-pVDduH/torch.jpg');
const originalHash='135f05488e94f517c51513c6ad762bff93f3580749933479554c6c102f93ca1f';
const paired=path.join(prev,'media',earlier.comparisons[1]);
const dims=f=>execFileSync('identify',['-format','%wx%h',f]).toString();
const rgb=f=>execFileSync('convert',[f,'-depth','8','RGB:-'],{maxBuffer:4e6});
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
async function main(){
  fs.mkdirSync(dest,{recursive:true});fs.mkdirSync(work,{recursive:true});
  const finals=names.map(n=>path.join(dest,n));
  if([...finals,outputRecord].some(f=>fs.existsSync(f)))throw Error('Use an empty output directory');
  const checkpoint=fs.mkdtempSync(path.join(work,'camera-'));
  const lhs=path.join(checkpoint,'earlier.png'),rhs=path.join(checkpoint,'revised.jpg');
  // The prior side-by-side contains the exact decoded pixels of the previous camera JPEG.
  execFileSync('convert',[paired,'-crop','960x540+960+0','+repage','PNG24:'+lhs]);
  if(fs.existsSync(original)){
    assert.equal(sha(fs.readFileSync(original)),originalHash);
    assert.equal(sha(rgb(original)),sha(rgb(lhs)),'Prior plate does not match the original camera JPEG');
  }
  const script = await build({entryPoints:[path.join(prev,'scene.js')],bundle:true,platform:'browser',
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
    assert.deepEqual(metrics,earlier.metrics,'The gallery geometry or materials changed');
    const rig=await page.evaluate(()=>window.mountRig());
    assert.deepEqual(rig,earlier.rig,'Hand or tool rig differs');
    const {jpeg,shader,...torch}=await page.evaluate(()=>window.captureTorch());
    const bytes=Buffer.from(jpeg.split(',')[1],'base64');
    fs.writeFileSync(rhs,bytes,{flag:'wx'});assert.equal(dims(rhs),'960x540');
    fs.writeFileSync(path.join(checkpoint,'camera.json'),JSON.stringify({torch,shader,rig,faults},null,2)+'\n',{flag:'wx'});
    assert.deepEqual(torch,earlier.torch,'Camera, pose tick or light differs');
    assert.deepEqual(shader,earlier.programs.torch,'Rendered sand shader differs');assert.deepEqual(faults,[]);
    const a=rgb(lhs),b=rgb(rhs),stats={top:{pixels:960*320,changed:0},left:{pixels:480*220,changed:0},right:{pixels:480*220,changed:0}};
    for(let y=0;y<540;y++)for(let x=0;x<960;x++){
      const i=(y*960+x)*3, region=y<320?'top':x<480?'left':'right';
      if(Math.max(...[0,1,2].map(c=>Math.abs(a[i+c]-b[i+c])))>8)stats[region].changed++;
    }
    const crop='360x202+0+338';
    const measured={scope:'Same staged gallery and pose. One new camera frame, not a playthrough.',
      comparisons:names, torch,rig,shader,faults,comparisonOrder:['earlier','revised'],crop,
      protectedScene:metrics.protectedFoot,sourceSHA256:{geometry:sha(fs.readFileSync(path.join(root,'src/hands/sleeve.ts'))),
      originalJPEG:originalHash,originalRGB8:sha(a),revisedJPEG:sha(bytes),revisedRGB8:sha(b)},
      rgbChangeOverEight:stats};
    fs.writeFileSync(path.join(checkpoint,'match.json'),JSON.stringify(measured,null,2)+'\n',{flag:'wx'});
    execFileSync('convert',[lhs,rhs,'+append','PNG24:'+finals[0]]);
    execFileSync('convert',['(',lhs,'-crop',crop,'+repage',')','(',rhs,'-crop',crop,'+repage',')','+append','-filter','point','-resize','200%','PNG24:'+finals[1]]);
    assert.deepEqual(finals.map(dims),['1920x540','1440x404']);
    const evidence={...measured,pictureSHA256:Object.fromEntries(finals.map(f=>[path.basename(f),sha(fs.readFileSync(f))]))};
    fs.writeFileSync(outputRecord,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
    console.log('Matched torch capture, both sleeves:',JSON.stringify({pose:torch.poseTick,torchCd:torch.candela,stats}));
  }finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

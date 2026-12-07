// From the project root: node reports/escape/gallery-sand-status211/capture.cjs [report-media folder]
// No full-game input or camera replay: a matched geometry inspection and a staged torch pass.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const {execFileSync} = require('node:child_process'), {createHash} = require('node:crypto');
const {chromium} = require('playwright-core'), {build} = require('esbuild');
const root = process.cwd(), dest = path.resolve(process.argv[2] || path.join(__dirname,'media'));
const work=path.join(root,'out/work/status211'), samples=path.join(work,'torch-samples');
const assetPublic=path.resolve(process.env.RIG_PUBLIC || path.join(root,'public'));
const mode=process.env.DRIFT_MODE || 'both';
if(!['both','stills','motion'].includes(mode))throw Error('Use both, stills or motion');
const base = '437c65c2d305a12b63007c9ed5b8302d3e2de598', file = 'src/world/escape/galleryDrifts.ts';
const revBytes = execFileSync('git',['show',base+':'+file],{cwd:root});
const control = process.env.DRIFT_CONTROL ? fs.readFileSync(process.env.DRIFT_CONTROL) : revBytes;
if (!control.equals(revBytes)) throw Error('Control does not match the saved build');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
if(sha(control)!=='47e516a24d77ca8e9f7fb6de86f2b4c6f13109baeeae3bad43aa1b885d87c1e4')throw Error('Wrong control');
const pairs = [[3866,'Ridge Shoulder Before and After','ridge'],[3867,'Low Shelf Crest Before and After','shelf']];
const prefix='Desert Tomb Expedition - Work in Progress ';
const fps=24,count=72,clip=prefix+'3868 - Gallery - Passing the Ridge with the Hand-Held Torch - 960x540.mp4';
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
  fs.mkdirSync(samples,{recursive:true});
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
    const metrics=await page.evaluate(async()=>await window.ready), frames=[], passes=[], comparisons=[], programs=[];
    const out=path.dirname(dest);
    for(const [id,label,view] of mode==='motion'?[]:pairs){
      const names=[], match=[];
      for(const [version,status] of [['before',210],['after',211]]){
        const name=view+'-status'+status+'.png';
        const {png,shader,...info}=await page.evaluate(([v,k])=>window.captureDrift(v,k),[view,version]);
        programs.push({view,version,...shader});
        const bytes=Buffer.from(png.split(',')[1],'base64');
        if(bytes.readUInt32BE(16)!==1280||bytes.readUInt32BE(20)!==720)throw Error('Wrong dimensions');
        fs.writeFileSync(path.join(dest,name),bytes,{flag:'wx'});
        names.push(name);match.push(info);frames.push({name,view,version,...info});
      }
      if(JSON.stringify(match[0])!==JSON.stringify(match[1]))throw Error('Camera, lighting or triangle count differs in '+view);
      const name=prefix+id+' - Gallery - '+label+' - 2560x720.png';
      execFileSync('convert',[...names.map(n=>path.join(dest,n)),'+append',path.join(dest,name)]);
      comparisons.push({id,name,left:names[0],right:names[1]});console.log(id,label,JSON.stringify(match[0].camera));
    }
    if(faults.length)throw Error(faults.join('\n'));
    if(mode!=='motion')fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify({
      controlCommit:base,controlModuleSHA256:sha(control),revisedModuleSHA256:sha(fs.readFileSync(path.join(root,file))),
      scope:'Architectural pieces and the native escape sand under matched fixed inspection lights. No flood, falling streams, statues, hands or player input in the stills.',
      metrics,frames,comparisons,programs,faults},null,2)+'\n',{flag:'wx'});
    if(mode==='stills')return;
    const rig=await page.evaluate(async()=>await window.mountRig());
    for(let i=0;i<count;i++){
      const {jpeg,...info}=await page.evaluate(([i,n,f])=>window.sampleTorch(i,n,f),[i,count,fps]);
      fs.writeFileSync(path.join(samples,'s'+String(i).padStart(3,'0')+'.jpg'),Buffer.from(jpeg.split(',')[1],'base64'),{flag:'wx'});
      passes.push(info);
    }
    if(faults.length)throw Error(faults.join('\n'));
    execFileSync(process.env.FFMPEG||'/usr/bin/ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-n','-framerate',String(fps),
      '-i',path.join(samples,'s%03d.jpg'),'-frames:v',String(count),'-vf','scale=in_range=full:out_range=tv',
      '-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','medium','-threads','2','-movflags','+faststart',path.join(dest,clip)]);
    fs.writeFileSync(path.join(out,'motion.json'),JSON.stringify({name:clip,fps,samples:count,pavingRaycast:true,
      scope:'Staged eye-height camera in a partial scene. Two loaded hands and hero tools, actual flame point light and production mount, sway and light-sync methods. Not player input or final game lighting.',
      rig,poses:passes,faults},null,2)+'\n',{flag:'wx'});
    console.log('saved',count,'torch samples and',clip);
  } finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

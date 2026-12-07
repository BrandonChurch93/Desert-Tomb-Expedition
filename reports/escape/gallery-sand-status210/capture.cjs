// From the project root: node reports/escape/gallery-sand-status210/capture.cjs [empty report-media folder]
// No full-game input or camera replay: a matched geometry inspection and a staged torch pass.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const {execFileSync} = require('node:child_process'), {createHash} = require('node:crypto');
const {chromium} = require('playwright-core'), {build} = require('esbuild');
const root = process.cwd(), dest = path.resolve(process.argv[2] || path.join(__dirname,'media'));
const work=path.join(root,'out/work/status210'), samples=path.join(work,'torch-samples');
const base = '6bee9cabfd5ae3c2313f49af4bd69f6114269510', file = 'src/world/escape/galleryDrifts.ts';
const revBytes = execFileSync('git',['show',base+':'+file],{cwd:root});
const control = process.env.DRIFT_CONTROL ? fs.readFileSync(process.env.DRIFT_CONTROL) : revBytes;
if (!control.equals(revBytes)) throw Error('Control does not match the saved build');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pairs = [[3863,'Ridge Before and After','ridge'],[3864,'Low Shelf Before and After','shelf']];
const prefix='Desert Tomb Expedition - Work in Progress ';
const fps=24,count=72,clip=prefix+'3865 - Gallery - Passing the Sand Ridge by Torchlight - 960x540.mp4';
async function main() {
  fs.mkdirSync(dest,{recursive:true});
  fs.mkdirSync(samples,{recursive:true});
  const script = await build({entryPoints:[path.join(__dirname,'scene.js')],bundle:true,platform:'browser',
    format:'iife',write:false,logLevel:'silent',plugins:[{name:'frozen-control',setup(b){
      b.onResolve({filter:/^drift-control$/},()=>({path:'original',namespace:'control'}));
      b.onLoad({filter:/.*/,namespace:'control'},()=>({contents:control.toString(),loader:'ts',resolveDir:path.join(root,'src/world/escape')}));
    }}]});
  const server = http.createServer((req,res)=>{
    const url = new URL(req.url,'http://localhost').pathname;
    if(url==='/') {res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{display:block}</style><script defer src="/capture.js"></script>');}
    if(url==='/capture.js'){res.setHeader('Content-Type','text/javascript');return res.end(script.outputFiles[0].contents);}
    if(url==='/favicon.ico'){res.writeHead(204);return res.end();}
    if(!/^\/assets\/(escape|gallery\/architecture)\/[\w./-]+$/.test(url) || url.includes('..')){res.writeHead(404);return res.end();}
    const f=path.join(root,'public',url);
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
    const metrics=await page.evaluate(async()=>await window.ready), frames=[], passes=[], comparisons=[];
    for(const [id,label,view] of pairs){
      const names=[], match=[];
      for(const [version,status] of [['before',209],['after',210]]){
        const name=view+'-status'+status+'.png';
        const {png,...info}=await page.evaluate(([v,k])=>window.captureDrift(v,k),[view,version]);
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
    for(let i=0;i<count;i++){
      const {jpeg,...info}=await page.evaluate(([i,n,f])=>window.sampleTorch(i,n,f),[i,count,fps]);
      fs.writeFileSync(path.join(samples,'s'+String(i).padStart(3,'0')+'.jpg'),Buffer.from(jpeg.split(',')[1],'base64'),{flag:'wx'});
      passes.push(info);
    }
    if(faults.length)throw Error(faults.join('\n'));
    const out=path.dirname(dest);
    execFileSync(process.env.FFMPEG||'/usr/bin/ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-n','-framerate',String(fps),
      '-i',path.join(samples,'s%03d.jpg'),'-frames:v',String(count),'-vf','scale=in_range=full:out_range=tv',
      '-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','medium','-threads','2','-movflags','+faststart',path.join(dest,clip)]);
    fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify({
      controlCommit:base,controlModuleSHA256:sha(control),revisedModuleSHA256:sha(fs.readFileSync(path.join(root,file))),
      scope:'Shipped sand and architectural pieces, fixed inspection lamps in pairs. No flood sheet drawn, statue, hand mesh, game input or performance measurement.',
      metrics,frames,comparisons,clip:{name:clip,fps,samples:count,pavingRaycast:true,
        scope:'Staged camera path using the production stand-in flame placement and intensity, not an ordinary walk or a flicker test.',
        poses:passes},faults},null,2)+'\n',{flag:'wx'});
    console.log('saved',count,'torch samples and',clip);
  } finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

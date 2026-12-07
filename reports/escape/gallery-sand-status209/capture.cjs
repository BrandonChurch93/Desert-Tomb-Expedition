// From the project root: node reports/escape/gallery-sand-status209/capture.cjs [empty destination]
// Optional DRIFT_CONTROL is a local copy of the exact control module (verified below).
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const {execFileSync} = require('node:child_process'), {createHash} = require('node:crypto');
const {chromium} = require('playwright-core'), {build} = require('esbuild');
const root = process.cwd(), dest = path.resolve(process.argv[2] || path.join(__dirname,'stills'));
const base = 'cf3ed23e8cadebb7f51cd5cab3403d707ce1f1c7', file = 'src/world/escape/galleryDrifts.ts';
const revBytes = execFileSync('git',['show',base+':'+file],{cwd:root});
const control = process.env.DRIFT_CONTROL ? fs.readFileSync(process.env.DRIFT_CONTROL) : revBytes;
if (!control.equals(revBytes)) throw Error('Control does not match the saved build');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const shots = [
  [3859,'Near Drift Before','near','before'], [3860,'Near Drift After','near','after'],
  [3861,'Return Aisle Before','aisle','before'], [3862,'Return Aisle After','aisle','after'],
];
async function main() {
  fs.mkdirSync(dest,{recursive:true});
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
    const metrics=await page.evaluate(async()=>await window.ready), frames=[];
    for(const [id,label,view,version] of shots){
      const name='Desert Tomb Expedition - Work in Progress '+id+' - Gallery - '+label+' - 1280x720.png';
      // The first control was written successfully before the revised shader failed.
      // Resume only that known control. Default runs still require an empty destination.
      if(id===3859&&process.env.RESUME_NEAR_CONTROL==='1'){
        const kept=fs.readFileSync(path.join(dest,name));
        if(kept.toString('hex',0,8)!=='89504e470d0a1a0a'||kept.readUInt32BE(16)!==1280||kept.readUInt32BE(20)!==720)throw Error('Bad saved control');
        const info=await page.evaluate(v=>window.describeDrift(v),view);
        frames.push({id,name,view,version,...info,captureNote:'Original control retained from the first pass; camera and static lamps remeasured without redrawing.'});
        console.log(id,'retained control',JSON.stringify(info.camera));continue;
      }
      const {png,...info}=await page.evaluate(([v,k])=>window.captureDrift(v,k),[view,version]);
      const bytes=Buffer.from(png.split(',')[1],'base64');
      if(bytes.readUInt32BE(16)!==1280||bytes.readUInt32BE(20)!==720)throw Error('Wrong dimensions');
      fs.writeFileSync(path.join(dest,name),bytes,{flag:'wx'});
      frames.push({id,name,view,version,...info});console.log(id,label,JSON.stringify(info.camera));
    }
    if(faults.length)throw Error(faults.join('\n'));
    fs.writeFileSync(path.join(path.dirname(dest),'comparison.json'),JSON.stringify({
      controlCommit:base,controlModuleSHA256:sha(control),revisedModuleSHA256:sha(fs.readFileSync(path.join(root,file))),
      scope:'Mounted gallery architecture, shipped escape sand and frozen inspection lighting. No simulated walk, sculpture swap or production lighting claim.',
      metrics,frames,faults},null,2)+'\n',{flag:'wx'});
  } finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

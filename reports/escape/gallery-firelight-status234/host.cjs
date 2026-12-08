'use strict';
// Local, one-page proof; no world deployment. The same 256-pixel room maps
// are served to both obstacles. Neither obstacle's geometry or maps are resized.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {createHash}=require('node:crypto'),{execFile}=require('node:child_process');
const {promisify}=require('node:util'),assert=require('node:assert/strict');
const {build}=require('esbuild'),{chromium}=require('playwright-core');
const cmd=promisify(execFile),root=path.resolve(process.env.DTE_ROOT||path.join(__dirname,'../../..'));
exports.run=async function run({entry,dest,work,plugins,assetPattern},capture){
  fs.mkdirSync(path.join(dest,'media'),{recursive:true});
  assert(!fs.existsSync(path.join(dest,'measurements.json')),'Use completed evidence');
  const proxies=path.join(work,'room-mips');fs.mkdirSync(proxies,{recursive:true});
  const bundle=await build({entryPoints:[entry],bundle:true,format:'esm',target:'es2022',write:false,plugins,loader:{'.woff2':'dataurl'}});
  const bases=[path.join(root,'public'),process.env.RIG_PUBLIC].filter(Boolean);
  const files=new Map(),resized=new Map(),bad=[],cap=256;let queue=Promise.resolve(),browser;
  const server=http.createServer(async(req,res)=>{try{
    const u=new URL(req.url,'http://localhost').pathname;
    if(u==='/'){res.setHeader('content-type','text/html');return res.end('<!doctype html><meta charset=utf-8><title>Gallery comparison</title><script type=module src="/scene.js"></script>');}
    if(u==='/scene.js'){res.setHeader('content-type','text/javascript');return res.end(bundle.outputFiles[0].contents);}
    if(u==='/favicon.ico'){res.writeHead(204);return res.end();}
    if(u.includes('..')||!assetPattern.test(u)){bad.push(u);res.writeHead(404);return res.end();}
    let f=bases.map(p=>path.join(p,u)).find(p=>fs.existsSync(p));
    if(!f){bad.push(u);res.writeHead(404);console.error('missing',u);return res.end();}
    if(!files.has(u))files.set(u,fs.statSync(f).size);
    if(u.startsWith('/assets/gallery/')&&f.endsWith('.png')){
      const fd=fs.openSync(f,'r'),header=Buffer.alloc(24);
      try{fs.readSync(fd,header,0,24,0);}finally{fs.closeSync(fd);}
      const w=header.readUInt32BE(16),h=header.readUInt32BE(20);
      if(Math.max(w,h)>cap){
        const from=f,out=path.join(proxies,createHash('sha256').update(u).digest('hex')+'.png');
        const next=queue.then(async()=>{if(!fs.existsSync(out))await cmd('vips',['thumbnail',from,out+'[compression=1]',String(cap),'--height',String(cap),'--size','down','--vips-concurrency=1']);});
        queue=next.catch(()=>{});await next;resized.set(u,[w,h]);f=out;
      }
    }
    res.setHeader('content-type',({'.png':'image/png','.glb':'model/gltf-binary','.json':'application/json'})[path.extname(f)]||'application/octet-stream');
    res.setHeader('content-length',fs.statSync(f).size);fs.createReadStream(f).on('error',e=>res.destroy(e)).pipe(res);
  }catch(e){bad.push(String(e));console.error(e.message);if(!res.headersSent)res.writeHead(500);res.end();}});
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  try{
    browser=await chromium.launch({executablePath:process.env.CHROME||'/opt/pplx-chromium/chrome',headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        '--disable-gpu-shader-disk-cache','--disk-cache-size=1048576','--num-raster-threads=1','--renderer-process-limit=1']});
    const page=await browser.newPage({viewport:{width:960,height:540}}),faults=[];
    page.on('console',m=>{if(m.type()==='error')faults.push(m.text());if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,320));});
    page.on('pageerror',e=>{faults.push(e.message);console.error(e.message);});
    page.on('crash',()=>console.error('page crashed; unique room requests',files.size,'reduced maps',resized.size));
    await page.exposeFunction('saveRoute',r=>{
      const f=path.join(dest,'route.json');if(fs.existsSync(f))assert.deepEqual(JSON.parse(fs.readFileSync(f)),r);
      else fs.writeFileSync(f,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
      console.log('collision probe',r.direct.contacts,r.inactive.contacts,r.around.contacts,r.around.lengthMetres);
    });
    await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit',timeout:45000});
    await page.waitForFunction(()=>!!window.ready,null,{timeout:150000});
    const rig=await page.evaluate(()=>window.ready);
    rig.roomMaps={maximumPixelsOnLongestEdge:cap,reducedMaps:resized.size,uniqueRequestedLocalAssets:files.size,
      appliedTo:'External gallery PNGs only; embedded obstacle maps and every GLB untouched. Rough silhouette check, not a full-resolution material assessment.'};
    assert.deepEqual(bad,[]);await capture({page,rig,faults,dest});
  }finally{if(browser)await browser.close();server.closeAllConnections();server.close();}
};

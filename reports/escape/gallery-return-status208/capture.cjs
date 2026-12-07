// Run from a full project tree: node path/to/capture.cjs PROJECT ORIGINALS [CHROME].
// TMPDIR and browser scratch must point to a writable area. One still per requested view.
const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const root=path.resolve(process.argv[2]||'.'), dest=path.resolve(process.argv[3]), exe=process.argv[4]||'/opt/pplx-chromium/chrome';
const fromRoot = id=>require(require.resolve(id,{paths:[root]}));
const esbuild=fromRoot('esbuild'),{chromium}=fromRoot('playwright-core');
const pub=path.join(root,'public'), mime={'.png':'image/png','.glb':'model/gltf-binary','.json':'application/json'};
const src=fs.readFileSync(path.join(__dirname,'capture-scene.js'),'utf8');
function named(value,pred){if(!value||typeof value!=='object')return null;if(pred(value))return value;
  for(const child of Object.values(value)){const match=named(child,pred);if(match)return match;}return null;}
async function main(){
  const layout=JSON.parse(fs.readFileSync(path.join(root,'world/layout.json'))),
    king=named(layout,o=>o.name?.startsWith?.('Fallen king across')),sand=named(layout,o=>o.name==='Sand cone on the gallery floor, 2');
  if(!king||!sand)throw Error('Missing world obstacle');
  const bundle=await esbuild.build({stdin:{contents:src,resolveDir:root,loader:'js'},nodePaths:[path.join(root,'node_modules')],bundle:true,platform:'browser',format:'iife',write:false,logLevel:'silent'});
  const server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost').pathname;
    if(url==='/'){res.setHeader('content-type','text/html');return res.end('<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{display:block}</style><script defer src="/capture.js"></script>');}
    if(url==='/locations.json'){res.setHeader('content-type','application/json');return res.end(JSON.stringify({king,sand}));}
    if(url==='/capture.js'){res.setHeader('content-type','text/javascript');return res.end(bundle.outputFiles[0].contents);}
    if(url==='/favicon.ico'){res.writeHead(204);return res.end();}
    if(!/^\/assets\/(?:escape|gallery\/architecture|gallery\/kings\/king2)\/[\w./-]+$/.test(url)||url.includes('..')){res.writeHead(404);return res.end();}
    const filename=path.join(pub,url);if(!fs.existsSync(filename)){res.writeHead(404);return res.end();}
    res.setHeader('content-type',mime[path.extname(filename)]||'application/octet-stream');fs.createReadStream(filename).pipe(res);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
  try{
    browser=await chromium.launch({executablePath:exe,headless:true,timeout:20000,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=1048576','--disable-gpu-shader-disk-cache','--renderer-process-limit=1']});
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const faults=[], shots=[];
    page.on('pageerror',e=>{faults.push(e.message);console.error('page:',e.message);});
    page.on('console',m=>{if(m.type()==='error'){faults.push(m.text());console.error('console:',m.text());}});
    page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),new URL(r.url()).pathname);});
    await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load',timeout:30000});
    const report=await page.evaluate(async()=>{await window.ready;return window.fitReport;});
    fs.writeFileSync(path.join(path.dirname(dest),'fit.json'),JSON.stringify(report,null,2)+'\n');
    console.log('Mounted fit:',JSON.stringify([report.before,report.after].map(({triangles,draws,decodedMiB})=>({triangles,draws,decodedMiB}))));
    for(const [id,label] of [[3856,'Fallen King Sculpture Trial'],[3857,'Falling King at Half Tilt'],[3858,'Wind-Shaped Sand in the Return Aisle']]){
      const {png,...metadata}=await page.evaluate(id=>window.captureStill(id),id);
      const name='Desert Tomb Expedition - Work in Progress '+id+' - Gallery - '+label+' - 1280x720.png';
      const bytes=Buffer.from(png.slice(png.indexOf(',')+1),'base64');
      if(bytes.readUInt32BE(16)!==1280||bytes.readUInt32BE(20)!==720)throw Error('Bad frame');
      fs.writeFileSync(path.join(dest,name),bytes,{flag:'wx'});shots.push({...metadata,bytes:bytes.length,name});console.log(JSON.stringify(shots.at(-1)));
    }
    fs.writeFileSync(path.join(path.dirname(dest),'captures.json'),JSON.stringify({size:[1280,720],faults,shots},null,2)+'\n');
    if(faults.length)throw Error('Capture errors: '+faults.join('; '));
  }finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

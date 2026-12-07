// Run from a full project tree: node path/to/capture.cjs PROJECT ORIGINALS [CHROME].
// TMPDIR and browser scratch must point to a writable area. Only two requested views draw.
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
    if(!/^\/assets\/(?:escape|gallery\/architecture)\/[\w./-]+$/.test(url)||url.includes('..')){res.writeHead(404);return res.end();}
    const filename=path.join(pub,url);if(!fs.existsSync(filename)){res.writeHead(404);return res.end();}
    res.setHeader('content-type',mime[path.extname(filename)]||'application/octet-stream');fs.createReadStream(filename).pipe(res);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
  try{
    browser=await chromium.launch({executablePath:exe,headless:true,timeout:20000,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=1048576','--disable-gpu-shader-disk-cache','--renderer-process-limit=1']});
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on('pageerror',e=>console.error('page:',e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load',timeout:30000});
    for(const [id,label] of [[3854,'Fallen King at the Eighth Plinth'],[3855,'Sand Pile in the Return Aisle']]){
      const {png,...metadata}=await page.evaluate(id=>window.captureStill(id),id);
      const name='Desert Tomb Expedition - Work in Progress '+id+' - Gallery - '+label+' - 1280x720.png';
      const bytes=Buffer.from(png.slice(png.indexOf(',')+1),'base64');
      if(bytes.readUInt32BE(16)!==1280||bytes.readUInt32BE(20)!==720)throw Error('Bad frame');
      fs.writeFileSync(path.join(dest,name),bytes,{flag:'wx'});console.log(JSON.stringify({...metadata,bytes:bytes.length,name}));
    }
  }finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

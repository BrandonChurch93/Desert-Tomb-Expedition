'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.DTE_ROOT||path.join(__dirname,'../../..'));
const {run}=require('./host.cjs');
const dest=path.resolve(process.argv[2]||__dirname), entry=path.join(__dirname,'scene.js');
const plugins=[{name:'firelight-source',setup(b){
  b.onLoad({filter:/scene\.js$/},a=>a.path===entry?{contents:fs.readFileSync(entry,'utf8'),loader:'js',
    resolveDir:path.join(root,'reports/escape/gallery-grain-status233')}:undefined);
  b.onLoad({filter:/fractured-king\.glb$/},a=>({contents:fs.readFileSync(a.path),loader:'binary'}));
}}];
const labels=['Installed Column from the Aisle','Fallen King from the Aisle','Installed Column beside the Open Route','Fallen King beside the Open Route'];
run({entry,work:process.env.TMPDIR||path.join(root,'out/work/status234'),dest,plugins,
  assetPattern:/^\/assets\/(?:gallery\/(?:architecture|bay1|kings)|escape)\/[\w./-]+$/},
  async({page,rig,faults})=>{
  const frames=[],file=path.join(dest,'measurements.json');
  assert(!fs.existsSync(file),'Use saved evidence; no repeat capture');
  for(let i=0;i<4;i++){
    const name='Desert Tomb Expedition - Work in Progress '+(3951+i)+' - Gallery - '+labels[i]+' - 960x540.jpg';
    const {image,...frame}=await page.evaluate(args=>window.takeFirelight(args),[i>>1,i%2]);
    if(i%2){for(const k of ['eye','target','matrix','fire'])assert.deepEqual(frame[k],frames[i-1][k]);}
    assert.match(image,/^data:image\/jpeg;base64,/);const bytes=Buffer.from(image.split(',')[1],'base64');
    fs.writeFileSync(path.join(dest,'media',name),bytes,{flag:'wx'});
    frames.push({...frame,name,bytes:bytes.length});console.log('captured',name,bytes.length);
  }
  assert.deepEqual(faults,[]);fs.writeFileSync(file,JSON.stringify({...rig,frames,faults},null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({detour:rig.route.around,direct:rig.route.direct,anchor:rig.anchor,lights:rig.lights}));
}).catch(e=>{console.error(e);process.exitCode=1;});

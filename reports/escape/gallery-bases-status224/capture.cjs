// Local WebGL inspection, not gameplay. Run from a full checkout with the
// normal project dependencies and CHROME pointing to a Chromium executable.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),ts=require('typescript');
const {run}=require('../gallery-contact-status216/capture.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
const src=fs.readFileSync(path.join(root,'src/world/gallery/architecture/loader.ts'),'utf8'),sf=ts.createSourceFile('loader.ts',src,ts.ScriptTarget.Latest,true);
const fn=n=>{const f=sf.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===n);assert(f,n);return f.getText(sf);};
const shim="import * as THREE from 'three';\n"+fn('placementMatrix')+'\n'+fn('applySandEdgeFeather')+'\nexport {applySandEdgeFeather as installedFeather};';
const plugins=[{name:'read-exact-bank-methods',setup(b){
  b.onResolve({filter:/^fixture:bank$/},()=>({path:'bank',namespace:'entrance'}));
  b.onLoad({filter:/.*/,namespace:'entrance'},()=>({contents:shim,loader:'ts',resolveDir:root}));
}}];
const assetPattern=/^\/assets\/gallery\/(?:architecture|bay1|kings\/king7)\/[\w./-]+$/;
const data=url=>Buffer.from(url.slice(url.indexOf(',')+1),'base64');
const title=(i,label,size,ext)=>'Desert Tomb Expedition - Work in Progress '+i+' - Gallery - '+label+' - '+size+'.'+ext;
const names=[title(3913,'Sand at the First Left Base','1620x246','png'),title(3914,'Sand at the First Right Base','1620x246','png'),
  title(3915,'The Two Entrance Bases by Torchlight','864x486','jpg'),title(3916,'Moving Torch at Both Entrance Bases','1440x270','mp4')];
async function capture({page,rig,faults,dest}){
  const media=path.join(dest,'media'),file=i=>path.join(media,names[i]);
  assert(!fs.existsSync(path.join(dest,'measurements.json'))&&names.every((_,i)=>!fs.existsSync(file(i))),'Output exists; use a fresh destination.');
  for(let j=0;j<2;j++){
    const v=rig.views[j],p=rig.specs.find(x=>x.id===v.plinth),side=j?-1:1;
    assert.deepEqual(p.position,[-3.45*side,-3.15,-75.4]);assert.equal(p.turnYDeg,j*180);
    assert(v.provedLocal>60&&v.repeatChanged===0&&v.plinthVisible>400);
  }
  assert.deepEqual(rig.specs.find(p=>p.part==='sand').position,[0,-3.5,-87.35]);
  const files=[],still=[];
  for(const [i,side] of ['left','right','both'].entries()){
    const s=await page.evaluate(z=>window.still(z),side);assert.deepEqual(s.size,i<2?[1620,246]:[864,486]);still.push(data(s.data));
  }
  const fps=24,perSide=48,samples=[],frames=[];
  for(const sign of [-1,1]){
    let start=null;
    for(let i=0;i<perSide;i++){
      const {data:jpeg,controls,diff}=await page.evaluate(z=>window.sweep(z),{sign,frame:i,count:perSide});
      if(!start)start=controls;assert.deepEqual(controls.camera,start.camera);
      if(diff)assert(diff.over2>5,'Invisible revised edge in motion');
      frames.push(data(jpeg));samples.push({side:sign===-1?'left':'right',frame:i,torch:controls.torch,candela:controls.intensity,diff});
      if(i===perSide-1)assert(Math.hypot(...controls.torch.map((v,k)=>v-start.torch[k]))>1.3,'Light did not move');
    }
  }
  assert.deepEqual(faults,[]);
  execFileSync('ffmpeg',['-n','-v','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-map_metadata','-1','-c:v','libx264','-preset','fast','-crf','15','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',file(3)],{input:Buffer.concat(frames),maxBuffer:1024*1024});
  still.forEach((buf,i)=>fs.writeFileSync(file(i),buf,{flag:'wx'}));
  for(let i=0;i<names.length;i++){const buf=fs.readFileSync(file(i));files.push({name:names[i],bytes:buf.length,sha256:createHash('sha256').update(buf).digest('hex')});}
  assert.equal(new Set(files.map(x=>x.sha256)).size,4);
  const results={scope:'Staged material study at the first two plinths; camera fixed at each base. No gameplay, new deployment, sound or headset capture.',
    order:['installed bank feather','Status 223 clustered threshold adapted to bank coverage','smaller uneven patches and sparse loose grains'],fps,perSide,files,...rig,samples,faults};
  fs.writeFileSync(path.join(dest,'measurements.json'),JSON.stringify(results,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({views:rig.views.map(({controls,...x})=>x),frames:frames.length,files},null,2));
}
run({entry:path.join(__dirname,'scene.js'),work:path.join(root,'out/work/status224'),dest,plugins,assetPattern},capture).catch(e=>{console.error(e);process.exitCode=1;});

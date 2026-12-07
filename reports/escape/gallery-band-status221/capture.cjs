// One saved pose. This does not replay the walk or change any shipped material.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {run}=require('../gallery-contact-status216/capture.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
const trace=require('../gallery-ridge-status219/input-trace.json');
const pose=trace.samples[115];assert.equal(pose.tick,288);
const kingDir=path.join(root,'src/world/gallery/kings');
const king=fs.readFileSync(path.join(kingDir,'loader.ts'),'utf8')+`
export const pose=${JSON.stringify(pose)};
export async function loadEighthLeft(){
  const spec=IN_WORK_KINGS.find(q=>q.id==='king4')!,slot=FAR_BAY_KING_CLONES.find(q=>q.id==='king4_left8')!;
  const primary=await loadSingleKing(spec,KINGS_BASE_URL,new GLTFLoader(),new THREE.TextureLoader());
  return buildFarBayKingClone(slot,primary);
}`;
const plugins=[{name:'installed-eighth-king-and-recorded-view',setup(b){
  b.onResolve({filter:/^fixture:king-and-pose$/},a=>({path:a.path,namespace:'column221'}));
  b.onLoad({filter:/.*/,namespace:'column221'},()=>({contents:king,loader:'ts',resolveDir:kingDir}));
}}];
const assetPattern=/^\/assets\/(?:gallery\/(?:architecture|kings\/king4)\/[\w./-]+|escape\/(?:sand_mounds\.glb|maps\/sand_mounds_(?:albedo|normal|orm)\.png))$/;
async function capture({page,rig,faults,dest}){
  assert.equal(rig.poseTick,288);assert.equal(rig.king,'king4_left8');assert.equal(rig.growth,.48);
  const scenarios=rig.controls.map(({mode,...locked})=>locked);
  scenarios.forEach(q=>assert.deepEqual(q,scenarios[0]));
  assert.deepEqual(rig.eye,pose.eye);assert.deepEqual(scenarios[0].torch,pose.torch);assert.equal(scenarios[0].candela,pose.candela);
  assert.equal(scenarios[0].torchRange,pose.torchRange);assert.match(scenarios[0].geometrySha256,/^[a-f0-9]{64}$/);
  assert.equal(rig.baselineRepeatChangedPixels,0,'Returning to the original finish changed the baseline frame');
  assert.deepEqual(rig.changedOnKing,[0,0,0]);assert.equal(faults.length,0,faults.join('\n'));
  assert.deepEqual(rig.scopeChecks,{upperPixelsChangedByFoot:0,footPixelsChangedByBand:0});
  assert(rig.differences.footAgainstCurrent.pixels>0 && rig.differences.bandAgainstFoot.pixels>0,'No before/after difference');
  const views=[
    ['Approach with the Current Gilding',[0],null],
    ['Approach with Weathered Carving',[1],null],
    ['Approach with a Satin Gold Band',[2],null],
    ['The Carving and Band beside the King',[0,1,2],[140,42,350,362]]
  ];
  const files=[];
  for(const [i,[label,choices,rect]] of views.entries()){
    const url=await page.evaluate(([c,r])=>window.picture(c,r),[choices,rect]);
    const size=rect?[rect[2]*choices.length,rect[3]]:rig.size;
    const name='Desert Tomb Expedition - Work in Progress '+(3901+i)+' - Gallery - '+label+' - '+size.join('x')+'.jpg';
    const file=path.join(dest,'media',name);
    fs.writeFileSync(file,Buffer.from(url.split(',')[1],'base64'),{flag:'wx'});
    const original=fs.readFileSync(file);
    files.push({name,size,choices,crop:rect,bytes:original.length,sha256:createHash('sha256').update(original).digest('hex')});
  }
  const data={basis:'Status 219, sample 115 / tick 288; stationary staged bay from the recorded player camera, not another walk.',
    lighting:'Saved carried torch only. No hand prop, extra light, or reflection capture.',...rig,
    groups:'Fully covered visible surfaces before JPEG encoding. Foot: local height <=1.08 m. Band core: 1.55–2.65 m. Red/blue/green numerical coverage pass; not saved as an image.',
    luma:'0.2126 R + 0.7152 G + 0.0722 B from display RGB (0–255); brightness comparison, not physical luminance.',
    files};
  fs.writeFileSync(path.join(dest,'measurements.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({foot:rig.footLuma,band:rig.bandLuma,kingPixels:rig.kingPixels,changedOnKing:rig.changedOnKing,scopeChecks:rig.scopeChecks,files}));
}
run({entry:path.join(__dirname,'scene.js'),dest,work:path.join(root,'out/work/status221'),plugins,assetPattern},capture)
.catch(e=>{console.error(e);process.exitCode=1;});

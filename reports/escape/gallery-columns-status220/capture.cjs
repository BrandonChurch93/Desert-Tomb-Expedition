// One saved pose. This does not replay the walk or change any shipped material.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {run}=require('../gallery-contact-status216/capture.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
const trace=require('../gallery-ridge-status219/input-trace.json');
const pose=trace.samples[142];assert.equal(pose.tick,355);
const kingDir=path.join(root,'src/world/gallery/kings');
const king=fs.readFileSync(path.join(kingDir,'loader.ts'),'utf8')+`
export const pose=${JSON.stringify(pose)};
export async function loadEighthLeft(){
  const spec=IN_WORK_KINGS.find(q=>q.id==='king4')!,slot=FAR_BAY_KING_CLONES.find(q=>q.id==='king4_left8')!;
  const primary=await loadSingleKing(spec,KINGS_BASE_URL,new GLTFLoader(),new THREE.TextureLoader());
  return buildFarBayKingClone(slot,primary);
}`;
const plugins=[{name:'installed-eighth-king-and-recorded-view',setup(b){
  b.onResolve({filter:/^fixture:king-and-pose$/},a=>({path:a.path,namespace:'column220'}));
  b.onLoad({filter:/.*/,namespace:'column220'},()=>({contents:king,loader:'ts',resolveDir:kingDir}));
}}];
const assetPattern=/^\/assets\/(?:gallery\/(?:architecture|kings\/king4)\/[\w./-]+|escape\/(?:sand_mounds\.glb|maps\/sand_mounds_(?:albedo|normal|orm)\.png))$/;
async function capture({page,rig,faults,dest}){
  assert.equal(rig.poseTick,355);assert.equal(rig.king,'king4_left8');assert.equal(rig.growth,.48);
  const scenarios=rig.controls.map(({mode,...locked})=>locked);
  scenarios.forEach(q=>assert.deepEqual(q,scenarios[0]));
  assert.deepEqual(rig.eye,pose.eye);assert.deepEqual(scenarios[0].torch,pose.torch);assert.equal(scenarios[0].candela,pose.candela);
  assert.deepEqual(rig.changedOnKing,[0,0,0]);assert.equal(faults.length,0,faults.join('\n'));
  const views=[
    ['Current Column Finish',[0],null],['Rougher Column Finish',[1],null],['Weathered Column Finish',[2],null],
    ['Three Finishes beside the Eighth King',[0,1,2],[175,68,522,472]]
  ];
  const names=[];
  for(const [i,[label,choices,rect]] of views.entries()){
    const url=await page.evaluate(([c,r])=>window.picture(c,r),[choices,rect]);
    const name='Desert Tomb Expedition - Work in Progress '+(3897+i)+' - Gallery - '+label+' - '+(rect?rect[2]*choices.length+'x'+rect[3]:'960x540')+'.jpg';
    fs.writeFileSync(path.join(dest,'media',name),Buffer.from(url.split(',')[1],'base64'),{flag:'wx'});names.push(name);
  }
  fs.writeFileSync(path.join(dest,'measurements.json'),JSON.stringify({basis:'Status 219, sample 142; 960x540 stationary reconstruction',...rig,
    lighting:'Only the saved carried torch. No additional lights, reflection capture, or visible hand prop.',files:names},null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({footLuma:rig.footLuma,kingPixels:rig.kingPixels,changedOnKing:rig.changedOnKing,differences:rig.differences,files:names}));
}
run({entry:path.join(__dirname,'scene.js'),dest,work:path.join(root,'out/work/status220'),plugins,assetPattern},capture)
.catch(e=>{console.error(e);process.exitCode=1;});

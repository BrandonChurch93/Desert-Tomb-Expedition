// Three saved player poses. No walk, animation, installation or relighting.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),ts=require('typescript');
const {run}=require('../gallery-contact-status216/capture.cjs');
const trace=require('../gallery-ridge-status219/input-trace.json'),prior=require('../gallery-band-status221/measurements.json');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
const indices=[115,122,142],saved=indices.map(sample=>({sample,pose:trace.samples[sample]}));
assert.deepEqual(saved.map(s=>s.pose.tick),[288,305,355]);
assert.equal(new Set(saved.map(s=>s.pose.yaw.toFixed(3))).size,3);
const prevPath=path.resolve(__dirname,'../gallery-band-status221/scene.js');
const previous=ts.createSourceFile(prevPath,fs.readFileSync(prevPath,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
function declared(name){
  const f=previous.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name.text===name);if(f)return f.getText(previous);
  for(const s of previous.statements)if(ts.isVariableStatement(s)){
    const v=s.declarationList.declarations.find(d=>d.name.getText(previous)===name);if(v)return 'const '+v.getText(previous)+';';
  }
  throw new Error('Missing Status 221 control '+name);
}
const reusable=['ok','canvas','ctx','sha','weatheredFoot','satinBand','coverage','stats','geometryState'];
const controls='export function previousStudy(T,scene,camera,renderer,W,H){\n'+reusable.map(declared).join('\n')+'\nreturn {'+reusable.filter(n=>n!=='sha').join(',')+'};}';
const kingDir=path.join(root,'src/world/gallery/kings');
const king=fs.readFileSync(path.join(kingDir,'loader.ts'),'utf8')+`
export const saved=${JSON.stringify(saved)};
export async function loadEighthLeft(){
  const spec=IN_WORK_KINGS.find(q=>q.id==='king4')!,slot=FAR_BAY_KING_CLONES.find(q=>q.id==='king4_left8')!;
  const primary=await loadSingleKing(spec,KINGS_BASE_URL,new GLTFLoader(),new THREE.TextureLoader());
  return buildFarBayKingClone(slot,primary);
}`;
const plugins=[{name:'controlled-stationary-bay',setup(b){
  b.onResolve({filter:/^fixture:(saved|controls)$/},a=>({path:a.path,namespace:'study222'}));
  b.onLoad({filter:/.*/,namespace:'study222'},a=>a.path==='fixture:saved'?{contents:king,loader:'ts',resolveDir:kingDir}:{contents:controls,loader:'js',resolveDir:__dirname});
}}];
const assetPattern=/^\/assets\/(?:gallery\/(?:architecture|kings\/king4)\/[\w./-]+|escape\/(?:sand_mounds\.glb|maps\/sand_mounds_(?:albedo|normal|orm)\.png))$/;
async function capture({page,rig,faults,dest}){
  assert.deepEqual(faults,[]);assert.equal(rig.statueId,'king4_left8');assert.deepEqual(rig.results.map(z=>z.sample),indices);
  for(const [i,z] of rig.results.entries()){
    const {pose}=saved[i],scenarios=z.controls.map(({mode,...rest})=>rest);
    scenarios.forEach(q=>assert.deepEqual(q,scenarios[0]));
    assert.deepEqual(z.eye,pose.eye);assert.deepEqual(scenarios[0].torch,pose.torch);assert.equal(scenarios[0].candela,pose.candela);
    assert.equal(scenarios[0].torchRange,pose.torchRange);assert.match(scenarios[0].geometrySha256,/^[a-f0-9]{64}$/);
    assert.equal(z.repeatChanged,0,'Baseline failed to repeat');
    for(const [mode,m] of Object.entries(z.modes)){assert.equal(m.footChanged,0);assert.equal(m.statueChanged,0);if(mode!=='original')assert(m.bandChanged>100);}
  }
  // Reconstruct two previously measured materials exactly, rather than relabel
  // old pictures or use the new result to redefine the reference.
  for(const [m,k] of [['original','weatheredFoot'],['satin','weatheredFootAndSatinBand']]){
    const z=rig.results[0].modes[m];for(const [name,v] of Object.entries(prior.bandLuma[k]))assert.equal(z.band[name],v);
    assert.deepEqual(z.foot,prior.footLuma[k]);
  }
  const labels=['Gold as the King Comes into View','Gold Midway through the Turn','Gold Facing the Eighth King','The Eighth King and the Tempered Gold'];
  const views=rig.results.map(z=>({sample:z.sample,choices:[0,1,2],crop:z.crop}));views.push({sample:142,choices:[2],crop:null});
  const files=[];
  for(const [i,view] of views.entries()){
    const {sample,choices,crop}=view;const size=crop?[crop[2]*choices.length,crop[3]]:rig.size;
    const url=await page.evaluate(a=>window.picture(a.sample,a.choices,a.crop),view);
    const name='Desert Tomb Expedition - Work in Progress '+(3905+i)+' - Gallery - '+labels[i]+' - '+size.join('x')+'.jpg';
    const file=path.join(dest,'media',name);const bytes=Buffer.from(url.split(',')[1],'base64');
    fs.writeFileSync(file,bytes,{flag:'wx'});const original=fs.readFileSync(file);
    files.push({name,...view,size,bytes:original.length,sha256:createHash('sha256').update(original).digest('hex')});
  }
  const result={basis:'One staged gallery bay reconstructed at three distinct saved poses from Status 219. Each pose retains its recorded torch position, power, range, camera and projection; never compare raw counts across different poses.',
    finishes:'From left: original band, satin band (roughness floor .57, leaf multiplier .75), tempered band (.41, .46). Exactly the same weathered carving spans all three.',
    measurement:'Fully covered band pixels from local heights 1.55–2.65 m; base <=1.08 m; separate statue mask. Display RGB brightness = .2126R+.7152G+.0722B, 0–255, before JPEG. Counts above 32 and 50 cover the wash and its brighter area; counts above 100 check hard glints. These are not physical dimensions.',
    ...rig,files,faults};
  fs.writeFileSync(path.join(dest,'measurements.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(rig.results.map(z=>({sample:z.sample,tick:z.tick,foot:z.feet,king:z.statue,crop:z.crop,band:Object.fromEntries(Object.entries(z.modes).map(([k,m])=>[k,m.band]))}))));
}
run({entry:path.join(__dirname,'scene.js'),dest,work:path.join(root,'out/work/status222'),plugins,assetPattern},capture).catch(e=>{console.error(e);process.exitCode=1;});

// Reconstruct two previously recorded viewpoints; this driver sends no controls.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{run}=require('../gallery-contact-status216/capture.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
const previous=path.resolve(__dirname,'../gallery-ridge-status219'),trace=require(path.join(previous,'input-trace.json'));
const scene219=fs.readFileSync(path.join(previous,'scene.js'),'utf8'),capture219=fs.readFileSync(path.join(previous,'capture.cjs'),'utf8');
const lamps=scene219.match(/const key=new T\.SpotLight[\s\S]*?scene\.add\(key,key\.target,back,fill,sky\);/)[0];
const king219=capture219.match(/export async function loadEighthLeft\(\)\{[\s\S]*?\n\}/)[0];
const kingDir=path.join(root,'src/world/gallery/kings');
const record={inspection:trace.pair.records[1],pose:trace.samples[19]};
assert.equal(record.pose.tick,48);assert.equal(record.inspection.fov,36);
const station=[fs.readFileSync(path.join(kingDir,'loader.ts'),'utf8'),"import * as T from 'three';",
  king219,'export const record='+JSON.stringify(record)+';',
  'export function inspectionLights(scene,floor){',lamps,'return inspection;}'].join('\n');
const plugins=[{name:'status219-station',setup(b){
  b.onResolve({filter:/^fixture:station$/},a=>({path:a.path,namespace:'study223'}));
  b.onLoad({filter:/.*/,namespace:'study223'},()=>({contents:station,loader:'ts',resolveDir:kingDir}));
}}];
const assetPattern=/^\/assets\/(?:gallery\/(?:architecture|kings\/king4)\/[\w./-]+|escape\/(?:sand_mounds\.glb|maps\/sand_mounds_(?:albedo|normal|orm)\.png))$/;
const looks=[
  {label:'Sand Ridge under the Inspection Lamps',setup:'inspection',indices:[0,1,2],crop:'body'},
  {label:'Sand Meeting the Paving',setup:'inspection',indices:[0,1,2],crop:'foot'},
  {label:'Sand Ridge in the Players Torchlight',setup:'torch',indices:[0,1,2],crop:'body'},
  {label:'Passing the Trial Ridge',setup:'torch',indices:[2],crop:null}
];
async function capture({page,rig,faults,dest}){
  assert.deepEqual(faults,[]);assert.equal(rig.kingId,'king4_left8');assert.equal(rig.geometry.checks.length,5);
  const p=rig.geometry.profiles;
  assert.deepEqual(p.original.map(z=>z.vertices),[1,22,22,22,22,22,22,22]);
  assert(Math.abs(p.original[0].height-trace.rig.profiles.after.apexM)<1e-9);
  assert(p.slope.every((r,i)=>Math.abs(r.radius-p.original[i].radius)<1e-9));
  for(const z of rig.views){
    z.controls.forEach(c=>assert.deepEqual(c,z.controls[0]));assert.equal(z.repeatChanged,0);
    const c=z.controls[0];assert.equal(c.growth,.48);
    if(z.setup==='inspection')assert.deepEqual(c.lights.map(({type,position,intensity})=>({type,position,intensity})),trace.pair.lights);
    else{
      assert.equal(c.lights.length,1);assert.deepEqual(c.lights[0].position,record.pose.torch);
      assert.equal(c.lights[0].intensity,record.pose.candela);assert.equal(c.lights[0].distance,record.pose.torchRange);
    }
    assert(z.edgeAdded+z.edgeRemoved>20);
  }
  const files=[];
  for(const [i,v] of looks.entries()){
    const {size,jpeg}=await page.evaluate(a=>window.picture(a),v);
    const name='Desert Tomb Expedition - Work in Progress '+(3909+i)+' - Gallery - '+v.label+' - '+size.join('x')+'.jpg';
    const f=path.join(dest,'media',name);fs.writeFileSync(f,Buffer.from(jpeg.split(',')[1],'base64'),{flag:'wx'});
    const original=fs.readFileSync(f);files.push({name,...v,size,bytes:original.length,sha256:createHash('sha256').update(original).digest('hex')});
  }
  const result={scope:'One staged bay. Fixed inspection and recorded player-torch pose. No fresh walk, installation or acceptance.',
    order:['original','slope only','slope plus clustered edge'],record,...rig,files,faults};
  fs.writeFileSync(path.join(dest,'measurements.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({profiles:p,checks:rig.geometry.checks,views:rig.views.map(({controls,...z})=>z),files:files.map(x=>x.name)}));
}
run({entry:path.join(__dirname,'scene.js'),work:path.join(root,'out/work/status223'),dest,plugins,assetPattern},capture).catch(e=>{console.error(e);process.exitCode=1;});

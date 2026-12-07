// Bundle only the shared geometry and slide routines. No previous test suite is executed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const here=dirname(fileURLToPath(import.meta.url)), root=resolve(process.argv[2]||'.');
const prior=resolve(here,'../compound-contact-status191'), last=resolve(here,'../movement-contact-status193');
const read=p=>readFileSync(p,'utf8'), probe=read(prior+'/probe.ts'), movement=read(last+'/movement.ts');
const pe=probe.indexOf('const unit=shape('), ab=probe.indexOf('const architecture:Shape[]='), ae=probe.indexOf('function compare('), me=movement.indexOf('function run(');
assert(pe>probe.indexOf('function nearest(')&&ab>pe&&ae>ab&&me>movement.indexOf('function slide('));
const geo=probe.slice(0,pe)+probe.slice(ab,ae)+'\nexport {f,m,sync,measurePose,nearest,radius,height,floor,segmentDistance,shape,hull,architecture,stop};';
const call='resolveHorizontalCollision(x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders)';
const wrapped='globalThis.__measureContact(w.x,w.z,x,w.y,z,n.bodyWidthM*0.5,n.eyeHeightM,colliders,resolveHorizontalCollision)';
const esbuild=createRequire(root+'/package.json')('esbuild');
const b=await esbuild.build({stdin:{contents:movement.slice(0,me)+read(here+'/fit.ts'),loader:'ts',resolveDir:root},
  write:false,bundle:true,platform:'node',format:'esm',absWorkingDir:root,alias:{game:root+'/src',three:root+'/node_modules/three'},
  loader:{'.woff2':'text'},logLevel:'error',plugins:[{name:'fixture-only',setup(build){
    build.onResolve({filter:/^measured-geometry$/},()=>({path:'geo',namespace:'measure'}));
    build.onLoad({filter:/.*/,namespace:'measure'},()=>({contents:geo,loader:'ts',resolveDir:root}));
    build.onLoad({filter:/live-step\.ts$/},({path})=>{assert.equal(path,root+'/src/walk/live-step.ts');const s=read(path);
      assert.equal(s.split(call).length,2);return {contents:s.replace(call,wrapped),loader:'ts',resolveDir:dirname(path)};});
  }}]});
const child=spawnSync(process.execPath,['--input-type=module','-',prior+'/fixture.json',root+'/public/assets/creatures/scorpion/scorpion.glb',
  prior+'/results.json',last+'/results.json'],{cwd:root,input:b.outputFiles[0].contents,stdio:['pipe','inherit','inherit']});
if(child.error)throw child.error;process.exitCode=child.status??1;

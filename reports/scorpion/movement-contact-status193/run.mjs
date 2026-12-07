// Bundle the isolated measurement in memory. Do not edit the game or run the old static suite.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)), root=resolve(process.argv[2]||'.');
const prior=resolve(here,'../compound-contact-status191');
const esbuild=createRequire(root+'/package.json')('esbuild');
const live=resolve(root,'src/walk/live-step.ts');
const input=readFileSync(prior+'/probe.ts','utf8');
const end=input.indexOf('const unit=shape(');
assert(end>0 && input.indexOf('function measurePose()')<end && input.indexOf('const rest=measurePose()')>end);
const original='resolveHorizontalCollision(x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders)';
const wrapped='globalThis.__measureContact(w.x, w.z, x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders, resolveHorizontalCollision)';
const b=await esbuild.build({
  entryPoints:[resolve(here,'movement.ts')], bundle:true, write:false, platform:'node', format:'esm',
  absWorkingDir:root, alias:{game:root+'/src',three:root+'/node_modules/three'}, loader:{'.woff2':'text'}, logLevel:'error',
  plugins:[{name:'measurement-only',setup(build){
    build.onResolve({filter:/^measured-geometry$/},()=>({path:'geometry.ts',namespace:'prior'}));
    build.onLoad({filter:/.*/,namespace:'prior'},()=>({contents:input.slice(0,end)
      +'\nexport { f, rig, m, sync, measurePose, nearest, shape, radius, height, floor, hash, segmentDistance };',
      loader:'ts',resolveDir:root}));
    build.onLoad({filter:/[\\/]live-step\.ts$/},args=>{
      assert.equal(args.path,live); const code=readFileSync(live,'utf8');
      assert.equal(code.split(original).length,2,'only intercept the live moveTo collision call');
      return {contents:code.replace(original,wrapped),loader:'ts',resolveDir:dirname(live)};
    });
  }}],
});
const child=spawnSync(process.execPath,['--input-type=module','-',prior+'/fixture.json',
  root+'/public/assets/creatures/scorpion/scorpion.glb',prior+'/results.json',...process.argv.slice(3)],{
  cwd:root,input:b.outputFiles[0].contents,stdio:['pipe','inherit','inherit'],
});
if(child.error)throw child.error;
process.exitCode=child.status??1;

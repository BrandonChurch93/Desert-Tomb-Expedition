// Static distance queries from the saved endpoints. No movement simulation or renderer.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(process.argv[2] || '.');
const prior = resolve(here, '../compound-contact-status191');
const probe = readFileSync(resolve(prior, 'probe.ts'), 'utf8');
const end = probe.indexOf('const unit=shape(');
assert(end > probe.indexOf('function nearest(') && end < probe.indexOf('const rest=measurePose()'));
const query = `
stepMechanisms(m,1/f.tickHz,1/f.tickHz,[0,floor,f.triggerZ],false,false);
assert(m.scorpionEmerged && !m.scorpionDefeated); assert.deepEqual(m.scorpionPosition,f.fight);
sync(); const fixed=measurePose();
const saved=JSON.parse(readFileSync(process.argv[4],'utf8'));
assert.equal(saved.glbSha256,hash(glb)); assert.equal(saved.installed,false);
const samples=[];
for(const c of saved.cases.filter(c=>c.name==='front'||c.name==='diagonal')){
  const a=c.endOfHold as P,dx=c.start[0]-c.target[0],dz=c.start[1]-c.target[1],l=Math.hypot(dx,dz);
  const measure=(s:string,x:number,z:number,length:number)=>{
    const b:P=[a[0]+x*length,a[1]+z*length];
    const mesh=nearest([a,b],fixed.exact),hull=nearest([a,b],fixed.compound);
    return {direction:s,lengthM:length,end:b,meshPart:mesh.part,meshGapM:mesh.gap,
      hullPart:hull.part,hullGapM:hull.gap,overlapBeyondTolerance:mesh.gap < -saved.toleranceM};
  };
  samples.push({route:c.name,speed:c.speed,from:a,
    chords:[measure('stationary',0,0,0),measure('requested reverse first step',dx/l,dz/l,c.stepM),
    measure('requested reverse full distance',dx/l,dz/l,.65),measure('back along gallery axis',0,1,.65)]});
}
console.log(JSON.stringify({method:'Signed minimum clearance of the player disk along straight chords, against clipped model triangles and per-part hulls. From saved endpoints rounded to 0.1 micrometre; negative is overlap. No walker stepped.',toleranceM:saved.toleranceM,samples},null,2));
`;
const esbuild = createRequire(root + '/package.json')('esbuild');
const bundle = await esbuild.build({
  stdin: { contents: probe.slice(0, end) + query, loader: 'ts', resolveDir: root },
  write: false, bundle: true, platform: 'node', format: 'esm', absWorkingDir: root,
  alias: { game: root+'/src', three: root+'/node_modules/three' }, loader: { '.woff2':'text' }, logLevel: 'error',
});
const child = spawnSync(process.execPath, ['--input-type=module','-',prior+'/fixture.json',
  root+'/public/assets/creatures/scorpion/scorpion.glb',here+'/results.json'], {
  cwd:root, input:bundle.outputFiles[0].contents, stdio:['pipe','inherit','inherit'],
});
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;

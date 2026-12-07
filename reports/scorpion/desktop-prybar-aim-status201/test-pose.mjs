// Run at the repository root: node reports/scorpion/desktop-prybar-aim-status201/test-pose.mjs old|lift <output folder>
// This builds a test-only module in a temporary folder. It never writes to src/, uses a renderer or installs the trial.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.cwd();
const [mode,outDir]=process.argv.slice(2);
assert(['old','lift'].includes(mode)&&outDir,'use old|lift and an output folder');
const read=f=>fs.readFileSync(f,'utf8');
const sha=b=>createHash('sha256').update(b).digest('hex');
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'non-unique fixture anchor');return s.replace(a,()=>b)};
const prior=process.env.BASE200||path.resolve(root,'reports/scorpion/desktop-prybar-controls-status200');
const base=process.env.BASE198||path.resolve(root,'reports/scorpion/desktop-prybar-onset-status198');
const out=path.resolve(outDir);fs.mkdirSync(out,{recursive:true});
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tomb-swing201-'));
const guardDir=path.join(temp,'overlay');fs.mkdirSync(path.join(guardDir,'guard'),{recursive:true});
const capturesPrevious=JSON.parse(read(path.join(prior,'candidate.json')));
assert.equal(capturesPrevious.complete,true);
for(const [file,digest] of Object.entries(capturesPrevious.sourceSHA256))assert.equal(sha(fs.readFileSync(file)),digest,file);
const guardName='guard/desktop-prybar-guard.ts',guardBase=read(path.join(base,guardName));
assert.equal(sha(guardBase),'25e85cfdccd1cbd829614d8824b0e8472a6ff07c896ab5fc4adf1566c97d3328');
const guardPath=path.join(guardDir,guardName);
fs.writeFileSync(guardPath,guardBase);
if(mode==='lift')execFileSync('patch',['--batch','--forward',guardPath,path.join(here,'right-wrist.patch')],{stdio:'inherit'});
assert.equal(sha(read(guardPath)),mode==='lift'?'c89ed871a9eb6a7f1c3a66074957c6374147f8c662207054bbfabe878fc8ec5f':sha(guardBase));
assert.equal(sha(read(path.join(base,'integration.mjs'))),'371a8f4fb2393c95af21459d3680d82a044da8e3a8983756828ef6dd0416d462');
fs.copyFileSync(path.join(base,'integration.mjs'),path.join(guardDir,'integration.mjs'));
const fixture=fs.readFileSync(path.join(prior,'controls.mjs'),'utf8');
assert.equal(sha(fixture),'53c86af873e028b7431177c954d4fcb138ad2fb4bb4751e66f80728e05208b89');
const unchanged={'world-contact.mjs':'5d4c292438ae876bc3e5b53416210cb8334a358225a7b3e363d9ba57f987173a','asset-transport.mjs':'53d419cfc7e0df05f28dea8e9fe33dd07a41bf24b976d6318eccd07bf4703185'};
for(const [file,digest] of Object.entries(unchanged)){assert.equal(sha(read(path.join(prior,file))),digest);fs.copyFileSync(path.join(prior,file),path.join(temp,file))}
// Same pickups, same controls, same positions and same elapsed time. The two aimed stations both receive the same downward drag.
const controls=once(fixture,
  "[['level',near,0,false],['offset10cm',offset,0,true],['lookDown',near,200,false]]",
  "[['level',near,0,false],['aimed',near,200,false],['aimedOffset10cm',offset,200,true]]");
// Observations only: intact local hold, left hand, grip bones, scales, and eye-space radial reach. No pose or collision is injected.
const instrument=once(controls,' if(measure&&actuallyUsed){',
  " Object.assign(row,{wristLocal:hands.right.root.position.toArray(),wristQ:hands.right.root.quaternion.toArray(),leftLocal:hands.left.root.position.toArray(),leftQ:hands.left.root.quaternion.toArray(),barMount:bar.matrix.toArray(),boneQs:skins[0].skeleton.bones.map(x=>x.quaternion.toArray())});\n if(measure&&actuallyUsed){");
fs.writeFileSync(path.join(temp,'controls.mjs'),instrument);
const stock=fs.readFileSync(path.join(prior,'stock.json'));assert.equal(sha(stock),'62d1d8cb7a3905446f6421466ae078c620a0ed25d596bf4f903c2ae07f35aedc');
fs.writeFileSync(path.join(temp,'stock.json'),stock);
const trace=path.join(temp,'trace.json');
execFileSync(process.execPath,[path.join(temp,'controls.mjs'),'candidate',trace],{cwd:root,stdio:'inherit',env:{...process.env,PRYBAR_PROOF_198:guardDir}});
const result=JSON.parse(read(trace));result.poseVersion=mode;result.baseCommit='c3e32a24528ad87aa51f7bb5238fdc892b10f965';
fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(result)+'\n');

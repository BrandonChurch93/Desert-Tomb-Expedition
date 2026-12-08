'use strict';
// Status 245. Numbers only; no picture is made or marked.
// 1. Cells that differ between the two new frames and the Status 243 frames at the same cameras, and the box they lie in.
// 2. Skin area of the arm of the open hand candidate, of the arm it replaced and of the figure's other arm.
// Run: node compare.cjs   (needs vips; writes compare.json once)
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex'),W=960,H=540,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'s245-'));
const raw=f=>{const o=path.join(tmp,createHash('sha256').update(f).digest('hex')+'.raw');execFileSync('vips',['rawsave',f,o]);const b=fs.readFileSync(o);fs.unlinkSync(o);return b;};
const here=path.join(__dirname,'media'),earlier=path.join(__dirname,'../gallery-fist-cant-status243/media'),pre='Desert Tomb Expedition - Status ';
const pairs=[['aisle approach',pre+'243 - Gallery - Canted Fist from the Aisle - New Frame - 960x540.png',pre+'245 - Gallery - Open Hand from the Aisle - 960x540.png'],
  ['side route',pre+'243 - Gallery - Canted Fist at the Turn - New Frame - 960x540.png',pre+'245 - Gallery - Open Hand at the Turn - 960x540.png']];
const frames=pairs.map(([view,a,b])=>{const A=raw(path.join(earlier,a)),B=raw(path.join(here,b)),c=A.length/(W*H);if(A.length!==B.length||c%1)throw Error('size');
  let n=0,box=[W,H,-1,-1];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*c;if(A[i]!==B[i]||A[i+1]!==B[i+1]||A[i+2]!==B[i+2]){n++;box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)];}}
  return {view,earlier:a,earlierSha256:sha(path.join(earlier,a)),now:b,nowSha256:sha(path.join(here,b)),cellsDiffering:n,cellsEqual:W*H-n,boxOfDifferingCells:{left:box[0],top:box[1],right:box[2],bottom:box[3]}};});
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const area=(f,lo,hi)=>{const b=fs.readFileSync(f),at=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,at)),o=at+8+(j.bufferViews[j.accessors[0].bufferView].byteOffset||0),pt=i=>[0,1,2].map(d=>b.readFloatLE(o+12*i+4*d));
  let s=0;for(let t=lo;t<hi;t+=3)s+=Math.hypot(...cross(sub(pt(t+1),pt(t)),sub(pt(t+2),pt(t))))/2;return +s.toFixed(4);};
const cand=path.join(__dirname,'../gallery-open-hand-candidate/open-hand.glb'),start=path.join(__dirname,'../gallery-fist-mesh-repair/fist-repair.glb');
const skin={armOfTheOpenHandCandidateM2:area(cand,10410,11280),armItReplacedM2:area(start,10410,11280),otherArmOfTheFigureM2:area(cand,9540,10410)};
skin.candidateAgainstTheOtherArm=+(skin.armOfTheOpenHandCandidateM2/skin.otherArmOfTheFigureM2).toFixed(3);
skin.note='Area of the triangles, each arm 290 triangles. The lengths of the arms were not measured; with like lengths the ratio is roughly the ratio of girth.';
fs.rmdirSync(tmp);
fs.writeFileSync(path.join(__dirname,'compare.json'),JSON.stringify({frames,skin},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({frames:frames.map(f=>[f.view,f.cellsDiffering,f.boxOfDifferingCells]),skin}));

// Status 241. Counts, by code, the faces of the new hand that are turned inside out. No picture is made.
import fs from 'fs';
const R=new URL('../',import.meta.url).pathname;const out={};
function load(file){const b=fs.readFileSync(file);const at=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,at));const bin=b.subarray(at+8);
  const base=i=>j.bufferViews[j.accessors[i].bufferView].byteOffset||0;const n=j.accessors[0].count;const P=new Float32Array(n*3),N=new Float32Array(n*3);for(let i=0;i<n*3;i++){P[i]=bin.readFloatLE(base(0)+4*i);N[i]=bin.readFloatLE(base(1)+4*i);}return {P,N};}
const old=load(R+'gallery-wrist-status239/wrist-trial.glb').P;
for(const f of ['gallery-forearm-status240/forearm-trial.glb','gallery-fist-status241/fist-trial.glb']){const {P,N}=load(R+f);
  const key=i=>[0,1,2].map(d=>Math.round(P[i*3+d]*1e5)).join(',');const E=new Map();let tris=0,degenerate=0,against=0,thin=0;
  for(let i=10410;i<11280;i+=3){if(!(old[i*3+2]<.14&&old[i*3+5]<.14&&old[i*3+8]<.14))continue;const k=[key(i),key(i+1),key(i+2)];
    const a=[0,1,2].map(d=>P[i*3+d]),b=[0,1,2].map(d=>P[i*3+3+d]),c=[0,1,2].map(d=>P[i*3+6+d]);const u=b.map((v,q)=>v-a[q]),w=c.map((v,q)=>v-a[q]);const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const ar=Math.hypot(...n)/2;
    if(k[0]===k[1]||k[1]===k[2]||k[0]===k[2]||ar<1e-10){degenerate++;continue;}tris++;
    const lens=[Math.hypot(...u),Math.hypot(...w),Math.hypot(...b.map((v,q)=>v-c[q]))];if(2*ar/Math.max(...lens)<.002)thin++;
    const m=[0,1,2].map(q=>N[i*3+q]+N[i*3+3+q]+N[i*3+6+q]);if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<=0)against++;
    for(let e=0;e<3;e++){const p=k[e],q=k[(e+1)%3];const id=p<q?p+'|'+q:q+'|'+p;const r=E.get(id)||[0,0];r[p<q?0:1]++;E.set(id,r);}}
  let open=0,same=0,many=0,good=0;for(const [f,b] of E.values()){if(f+b===1)open++;else if(f+b>2)many++;else if(f===b)good++;else same++;}
  out[f]={triangles:tris,degenerate,thinnerThan2mm:thin,facesAgainstStoredNormal:against,edges:E.size,sharedCorrectly:good,openEdges:open,sharedByTwoFacingOppositeWays:same,sharedByMoreThanTwo:many};}
fs.writeFileSync(new URL('faces-check.json',import.meta.url),JSON.stringify({what:'Old wrist and hand triangles of the under arm (corners 10410 to 11279 whose Status 239 z is under 0.14). An edge shared by two faces that face opposite ways means one of them is inside out; the material draws one side only, so that face is not drawn from outside.',...out},null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(out));

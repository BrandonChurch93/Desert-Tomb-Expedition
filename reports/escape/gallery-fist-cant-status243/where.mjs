// Status 243. Where, in the two new frames, do the candidate's two sharp edges (faces turning by more than 120
// degrees; the geometry round called them valley edges without checking which way they fold) and its crossings with the rest
// of the model lie, and are those places the nearest surface there (so that they could be seen at all)?
// By code from the model and the recorded cameras only. No picture is made, opened or marked. This says where to
// look; it does not say that anything is seen. Hands, torch and room are not in this count, so a place counted as
// nearest here may still be hidden by them in the frame.
// Run: node where.mjs
import fs from 'node:fs';
const here=p=>new URL(p,import.meta.url).pathname,LO=10410,HI=11280,W=960,H=540;
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const read=f=>{const b=fs.readFileSync(f),at=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,at)),bin=b.subarray(at+8),o=j.bufferViews[j.accessors[0].bufferView].byteOffset||0,n=j.accessors[0].count,P=new Float32Array(n*3);
  for(let i=0;i<n*3;i++)P[i]=bin.readFloatLE(o+4*i);return {P,n};};
const earliest=read(here('../gallery-wrist-status239/wrist-trial.glb')).P,model=read(here('../gallery-fist-cant-candidate/fist-cant.glb')),{P}=model;
const isHand=t=>t>=LO&&t<HI&&[0,1,2].every(k=>earliest[(t+k)*3+2]<.14);
const pt=i=>[P[i*3],P[i*3+1],P[i*3+2]],key=p=>p.map(v=>v.toFixed(6)).join(),faces=[];
for(let t=0;t<model.n;t+=3){const v=[pt(t),pt(t+1),pt(t+2)],k=v.map(key);if(k[0]===k[1]||k[1]===k[2]||k[0]===k[2])continue;const n=cross(sub(v[1],v[0]),sub(v[2],v[0]));
  faces.push({t,v,k,n,len:Math.hypot(...n),hand:isHand(t),lo:[0,1,2].map(d=>Math.min(v[0][d],v[1][d],v[2][d])),hi:[0,1,2].map(d=>Math.max(v[0][d],v[1][d],v[2][d]))});}
const hand=faces.filter(f=>f.hand);
// Places where an edge of one face pierces the inside of another.
const pierce=(a,b)=>{const out=[];for(let e=0;e<3;e++){const o=a[e],d=sub(a[(e+1)%3],o),e1=sub(b[1],b[0]),e2=sub(b[2],b[0]),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-14)continue;
  const s=sub(o,b[0]),u=dot(s,h)/det;if(u<1e-6||u>1-1e-6)continue;const q=cross(s,e1),v=dot(d,q)/det;if(v<1e-6||u+v>1-1e-6)continue;const t=dot(e2,q)/det;if(t>1e-6&&t<1-1e-6)out.push(o.map((x,k)=>x+d[k]*t));}return out;};
const crossings=[];
for(const a of hand)for(const b of faces){if(b.hand||[0,1,2].some(d=>a.lo[d]>b.hi[d]||b.lo[d]>a.hi[d])||a.k.some(k=>b.k.includes(k)))continue;const at=pierce(a.v,b.v).concat(pierce(b.v,a.v));if(at.length)crossings.push(at);}
// The hand edges whose two faces turn by more than 120 degrees.
const E=new Map();for(const f of hand)for(let e=0;e<3;e++){const p=f.k[e],q=f.k[(e+1)%3],id=p<q?p+'|'+q:q+'|'+p;E.set(id,(E.get(id)||[]).concat({f,ends:[f.v[e],f.v[(e+1)%3]]}));}
const sharp=[...E.values()].filter(u=>u.length===2&&Math.acos(Math.max(-1,Math.min(1,dot(u[0].f.n,u[1].f.n)/(u[0].f.len*u[1].f.len))))*180/Math.PI>120);
const m=JSON.parse(fs.readFileSync(here('measurements.json'))),result={candidate:'../gallery-fist-cant-candidate/fist-cant.glb',crossingPairsOfHandWithTheRestOfTheModel:crossings.length,sharpEdges:sharp.length,views:{}};
for(const fr of m.frames){
  const c=fr.cameraMatrix,p=fr.projection,w=fr.worldMatrix,mul=(a,b)=>{const r=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[j*4+i]+=a[k*4+i]*b[j*4+k];return r;};
  const v=[c[0],c[4],c[8],0,c[1],c[5],c[9],0,c[2],c[6],c[10],0,-(c[0]*c[12]+c[1]*c[13]+c[2]*c[14]),-(c[4]*c[12]+c[5]*c[13]+c[6]*c[14]),-(c[8]*c[12]+c[9]*c[13]+c[10]*c[14]),1];
  const M=mul(p,mul(v,w)),zb=new Float32Array(W*H).fill(Infinity);
  const proj=q=>{const cw=M[3]*q[0]+M[7]*q[1]+M[11]*q[2]+M[15];return [(M[0]*q[0]+M[4]*q[1]+M[8]*q[2]+M[12])/cw,(M[1]*q[0]+M[5]*q[1]+M[9]*q[2]+M[13])/cw,(M[2]*q[0]+M[6]*q[1]+M[10]*q[2]+M[14])/cw,cw];};
  for(const f of faces){const S=f.v.map(proj);if(S.some(s=>s[3]<=1e-6))continue;const [[ax,ay,az],[bx,by,bz],[cx,cy,cz]]=S,A=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(A)<1e-12)continue;
    const X=q=>(q+1)*W/2,Y=q=>(1-q)*H/2,x0=Math.max(0,Math.floor(Math.min(X(ax),X(bx),X(cx)))),x1=Math.min(W-1,Math.ceil(Math.max(X(ax),X(bx),X(cx)))),y0=Math.max(0,Math.floor(Math.min(Y(ay),Y(by),Y(cy)))),y1=Math.min(H-1,Math.ceil(Math.max(Y(ay),Y(by),Y(cy))));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=(x+.5)/W*2-1,py=1-(y+.5)/H*2,u=((bx-px)*(cy-py)-(cx-px)*(by-py))/A,q=((cx-px)*(ay-py)-(ax-px)*(cy-py))/A,r=1-u-q;if(u<0||q<0||r<0)continue;const z=u*az+q*bz+r*cz;if(z<zb[y*W+x])zb[y*W+x]=z;}}
  // A place is nearest when no surface of the model lies more than 5 mm before it in its picture cell.
  const depth=z=>p[14]/(z+p[10]),nearest=q=>{const s=proj(q),x=Math.floor((s[0]+1)*W/2),y=Math.floor((1-s[1])*H/2);if(x<0||y<0||x>=W||y>=H)return null;return s[3]-depth(zb[y*W+x])<.005?[x,y]:null;};
  const box=cells=>cells.length?{left:Math.min(...cells.map(c=>c[0])),top:Math.min(...cells.map(c=>c[1])),right:Math.max(...cells.map(c=>c[0])),bottom:Math.max(...cells.map(c=>c[1]))}:null;
  const shownCross=crossings.map(at=>at.map(nearest).filter(Boolean)).filter(a=>a.length);
  const edges=sharp.map(u=>{const [a,b]=u[0].ends,s=[];for(let i=1;i<10;i++){const n=nearest(a.map((x,k)=>x+(b[k]-a[k])*i/10));if(n)s.push(n);}const mid=f=>f.v.reduce((q,x)=>q.map((y,k)=>y+x[k]/3),[0,0,0]),out=dot(sub(mid(u[1].f),mid(u[0].f)),u[0].f.n)<0;
    return {fold:out?'outward, a ridge':'inward, a valley',turnDeg:+(Math.acos(Math.max(-1,Math.min(1,dot(u[0].f.n,u[1].f.n)/(u[0].f.len*u[1].f.len))))*180/Math.PI).toFixed(1),heightOfItsEndsM:[a[1],b[1]].map(x=>+x.toFixed(4)),placesTried:9,placesNearest:s.length,cells:box(s)};});
  result.views[fr.view]={crossingPairsWithAPlaceThatIsNearest:shownCross.length,cellsOfThosePlaces:box(shownCross.flat()),sharpEdges:edges,
    handAreaInThisFrame:{left:Math.min(...hand.flatMap(f=>f.v.map(q=>(proj(q)[0]+1)*W/2)))|0,top:Math.min(...hand.flatMap(f=>f.v.map(q=>(1-proj(q)[1])*H/2)))|0,right:Math.max(...hand.flatMap(f=>f.v.map(q=>(proj(q)[0]+1)*W/2)))|0,bottom:Math.max(...hand.flatMap(f=>f.v.map(q=>(1-proj(q)[1])*H/2)))|0}};
}
fs.writeFileSync(here('where.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result,null,1));

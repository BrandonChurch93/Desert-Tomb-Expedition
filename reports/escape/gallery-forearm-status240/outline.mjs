// Status 240. Measures the projected outline by code: the triangles of two models are projected into the two matched
// cameras (960x540, 70 degrees) with a depth test, and each pixel is named by the part it shows. No picture is drawn.
// Only the model is projected: the walls, the floor and the explorer's hands and tools are not in this count.
// Run: DTE_ROOT=<checkout with node_modules> node outline.mjs   (writes outline.json beside this script, once)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(process.env.DTE_ROOT||path.join(here,'../../..'));
const T=await import(pathToFileURL(path.join(root,'node_modules/three/build/three.module.js')).href);
const LO=10410,HI=11280,OLO=9540,W=960,H=540;
function load(file){const b=fs.readFileSync(file);const at=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,at));const bin=b.subarray(at+8);
  const base=j.bufferViews[j.accessors[0].bufferView].byteOffset||0,n=j.accessors[0].count,P=new Float32Array(n*3);
  for(let i=0;i<n*3;i++)P[i]=bin.readFloatLE(base+4*i);return P;}
const prop=new T.Object3D();prop.position.set(0.677,-3.15,-101.137);prop.rotation.order='YXZ';prop.rotation.y=-155.5*Math.PI/180;prop.updateMatrixWorld(true);
const views=[{name:'aisle approach',eye:[.30,-1.85,-104.10],target:[.25,-2.99,-100.45]},{name:'side route',eye:[-1.60,-1.85,-102.30],target:[.09,-2.94,-100.25]}];
const names=['body','over arm','under upper arm and elbow','under forearm','under wrist and hand'];
// Parts are named from the starting model, so a triangle keeps its name when it moves.
function labels(P0){const n=P0.length/9,L=new Int8Array(n);for(let t=0;t<n;t++){const i=t*3;if(i>=OLO&&i<LO)L[t]=1;else if(i>=LO&&i<HI){const cz=(P0[i*3+2]+P0[i*3+5]+P0[i*3+8])/3;L[t]=cz>=.26?2:cz>=.10?3:4;}}return L;}
function raster(P,L,v){const cam=new T.PerspectiveCamera(70,W/H,.05,160);cam.position.fromArray(v.eye);cam.lookAt(...v.target);cam.updateMatrixWorld(true);
  const M=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(prop.matrixWorld);
  const zb=new Float32Array(W*H).fill(Infinity),lab=new Int8Array(W*H).fill(-1);const n=P.length/9;const S=new Float32Array(9);const vv=new T.Vector3();
  for(let t=0;t<n;t++){for(let k=0;k<3;k++){vv.set(P[t*9+k*3],P[t*9+k*3+1],P[t*9+k*3+2]).applyMatrix4(M);S[k*3]=(vv.x+1)*W/2;S[k*3+1]=(1-vv.y)*H/2;S[k*3+2]=vv.z;}
    const [ax,ay,az,bx,by,bz,cx,cy,cz]=S;const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-9)continue;
    const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5;const u=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/d,w=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/d,q=1-u-w;if(u<0||w<0||q<0)continue;
      const z=u*az+w*bz+q*cz;const k=y*W+x;if(z<zb[k]){zb[k]=z;lab[k]=L[t];}}}
  return {lab,W,H};}
function stats({lab}){const out=names.map(name=>({part:name,visiblePx:0,pxOnTheOutline:0,boundsInclusive:null}));
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const l=lab[y*W+x];if(l<0)continue;const o=out[l];o.visiblePx++;
    const b=o.boundsInclusive||(o.boundsInclusive=[x,y,x,y]);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);
    if(lab[y*W+x+1]<0||lab[y*W+x-1]<0||lab[(y+1)*W+x]<0||lab[(y-1)*W+x]<0)o.pxOnTheOutline++;}
  return out;}
const before=load(path.join(here,'../gallery-wrist-status239/wrist-trial.glb')),after=load(path.join(here,'forearm-trial.glb')),L=labels(before);
const result={what:'Projected outline of the model alone, by code. pxOnTheOutline: pixels of the part that touch a pixel showing no part of the model.',
  width:W,height:H,views:views.map(v=>({view:v.name,status239:stats(raster(before,L,v)),status240:stats(raster(after,L,v))}))};
fs.writeFileSync(path.join(here,'outline.json'),JSON.stringify(result,null,1)+'\n',{flag:'wx'});
for(const v of result.views)for(const k of ['status239','status240'])console.log(v.view,k,JSON.stringify(v[k].slice(1)));

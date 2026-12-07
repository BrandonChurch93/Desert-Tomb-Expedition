// Re-cut the cloth relief between hem and belt on the exported, seated sculpture.
// Movement is perpendicular to the long axis. All incident triangle corners
// receive the same position; no subdivisions, extra materials or normal map.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {Vector3,Quaternion}=require('three'),{createHash}=require('node:crypto');
const previous=path.join(__dirname,'../gallery-robe-status230/fractured-king.glb');
const hash=b=>createHash('sha256').update(b).digest('hex');
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),bell=x=>Math.exp(-x*x);
function generate(input){
  assert.equal(hash(input),'9e8cd22465340c8f24dae4c9bd15c1b1d9e021906d98696fdc5e4ac1a275d0cc');
  const out=Buffer.from(input),end=20+out.readUInt32LE(12),j=JSON.parse(out.subarray(20,end)),bin=end+8;
  const mesh=j.meshes[0],prim=mesh.primitives[0],info=mesh.extras;
  const attr=name=>{const a=j.accessors[prim.attributes[name]],v=j.bufferViews[a.bufferView];assert(!v.byteStride&&!a.sparse);return bin+(v.byteOffset||0)+(a.byteOffset||0);};
  const po=attr('POSITION'),no=attr('NORMAL'),co=attr('COLOR_0'),n=info.ringAudit.samplesPerRing;
  const get=(b,o,i)=>new Vector3(b.readFloatLE(o+12*i),b.readFloatLE(o+12*i+4),b.readFloatLE(o+12*i+8));
  const put=(o,i,v)=>v.toArray().forEach((z,k)=>out.writeFloatLE(z,o+12*i+4*k));
  const first=3*info.kept.filter(p=>p.role==='foot').reduce((s,p)=>s+p.retained,0);
  assert.deepEqual([n,info.ringAudit.sections,info.parts[0].name],[48,16,'Lower half']);
  const cell=(s,k)=>first+6*(s*n+(k+n)%n),key=p=>p.toArray().join('/');
  const rowX=[-1.42,-1.397,-1.36,-1.322,-1.20,-.99,-.74,-.61,-.50,-.41,-.34,-.273,-.25,-.224,-.206];
  const old=[],shaped=[],map=new Map(),vertices=new Map(),allowed=Buffer.alloc(out.length);
  const clipped=info.wearPlane+info.parts[0].seatShiftM,sy=Math.sin(.035),cy=Math.cos(.035);
  for(let s=0;s<15;s++){old[s]=[];shaped[s]=[];for(let k=0;k<n;k++){
    const p=get(input,po,cell(s,k));old[s][k]=p;map.set(key(p),[s,k]);
    const a=2*Math.PI*k/n,u=(rowX[s]+1.322)/1.049;
    // A broad lap sweeps outward from a tight gather at the belt. The
    // shorter return pleat crosses the crown of the previously flat panel.
    // The asymmetric shoulders roll into a hollow rather than two rails.
    const active=s>=4&&s<=10;
    const w=active?smooth(u/.27)*smooth((1-u)/.12)*smooth((p.y-clipped-.035)/.075):0;
    const long=.59+.91*(1-Math.max(0,Math.min(1,u)))**1.25-.10*Math.sin(Math.PI*u);
    const short=.24-.94*(1-u)+.16*Math.sin(Math.PI*u),wa=.23+.17*(1-u);
    const l=wrap(a-long),h=wrap(a-short);
    const ld=.044*bell(l/(l<0?wa*1.52:wa*.8))-.029*bell((l-.32)/(.17+.05*(1-u)));
    const sd=.027*bell(h/.31)-.021*bell((h+.29)/.19);
    const d=w*(ld+sd*smooth((u-.14)/.32)*smooth((.99-u)/.20));
    const q=p.clone().add(new Vector3(sy*Math.sin(a),Math.cos(a),cy*Math.sin(a)).multiplyScalar(d));
    q.set(Math.fround(q.x),Math.fround(q.y),Math.fround(q.z));shaped[s][k]=q;
    if(active)vertices.set(s+':'+k,{p,q,w,idx:[],s,k});
  }}
  // Cache all incident corners, including the ring on each side of the edit.
  for(let s=3;s<=10;s++)for(let k=0;k<n;k++)for(let c=0;c<6;c++){
    const i=cell(s,k)+c,r=map.get(key(get(input,po,i)));assert(r);
    const v=vertices.get(r.join(':'));if(v)v.idx.push(i);
  }
  const pos=(rr,s,k)=>rr[s][(k+n)%n].clone();
  const surfaceNormal=(rr,s,k)=>{
    const a=pos(rr,s,k+1).sub(pos(rr,s,k-1)).multiplyScalar(8).sub(pos(rr,s,k+2).sub(pos(rr,s,k-2)));
    const b=pos(rr,s,k).sub(pos(rr,s-1,k)),c=pos(rr,s+1,k).sub(pos(rr,s,k)),lb=b.length(),lc=c.length();
    return a.cross(b.normalize().multiplyScalar(lc).add(c.normalize().multiplyScalar(lb))).normalize();
  };
  let maxOut=0,maxIn=0,changed=0,corners=0,blended=0,minAngleDot=1,maxMove=0;
  for(const {p,q,w,idx,s,k} of vertices.values()){
    assert.equal(idx.length,6);if(w===0)continue;
    const dist=q.distanceTo(p);if(dist<.0000001)continue;
    const a=2*Math.PI*k/n,rad=new Vector3(sy*Math.sin(a),Math.cos(a),cy*Math.sin(a));
    const disp=q.clone().sub(p).dot(rad);maxOut=Math.max(maxOut,disp);maxIn=Math.min(maxIn,disp);maxMove=Math.max(maxMove,dist);
    assert(q.y>clipped+.025);changed++;corners+=idx.length;
    const na=surfaceNormal(old,s,k),nb=surfaceNormal(shaped,s,k),turn=new Quaternion().setFromUnitVectors(na,nb);
    // Keep the original gold hues. Blend per-quad paint samples at shared
    // corners of this patch only, rather than painting a new shadow or stripe.
    const rgb=[0,1,2].map(c=>idx.reduce((sum,i)=>sum+input[co+4*i+c],0)/idx.length);
    for(const i of idx){
      put(po,i,q);put(no,i,get(input,no,i).applyQuaternion(turn).normalize());
      allowed.fill(1,po+12*i,po+12*i+12);allowed.fill(1,no+12*i,no+12*i+12);
      for(let c=0;c<3;c++){const o=co+4*i+c;out[o]=Math.round(input[o]+(rgb[c]-input[o])*w);
        if(out[o]!==input[o])blended++;allowed[o]=1;}
    }
  }
  for(let i=cell(3,0);i<cell(11,0);i+=3){
    const norm=b=>{const a=get(b,po,i);return get(b,po,i+1).sub(a).cross(get(b,po,i+2).sub(a));};
    const a=norm(input),b=norm(out);if(a.lengthSq()<1e-18){assert(a.equals(b));continue;}
    const dot=a.normalize().dot(b.normalize());assert(dot>.2,'Fold turned inside out at '+i);minAngleDot=Math.min(minAngleDot,dot);
  }
  for(let i=0;i<out.length;i++)if(out[i]!==input[i])assert(allowed[i],'Edit outside the cloth patch: '+i);
  assert(changed>45&&maxOut>.03&&maxIn<-.012&&maxMove<.065);
  const stats={baselineSha256:hash(input),outputSha256:hash(out),bytes:out.length,clothPositionsMoved:changed,triangleCornersMoved:corners,
    outwardM:maxOut,inwardM:-maxIn,maximumTravelM:maxMove,minimumFaceNormalDot:minAngleDot,changedColourChannels:blended,
    fullMeshTriangles:j.accessors[prim.attributes.POSITION].count/3,eligibleRings:[4,10],
    protected:'All non-patch bytes intact, including feet, contact band, gilt belt, fractured rim, upper half, spalls, texture coordinates and embedded palette.'};
  return {out,stats};
}
module.exports={generate,previous};
if(require.main===module){
  const d=path.resolve(process.argv[2]||__dirname),{out,stats}=generate(fs.readFileSync(previous));
  fs.writeFileSync(path.join(d,'fractured-king.glb'),out,{flag:'wx'});
  fs.writeFileSync(path.join(d,'relief-audit.json'),JSON.stringify(stats,null,2)+'\n',{flag:'wx'});console.log(stats);
}

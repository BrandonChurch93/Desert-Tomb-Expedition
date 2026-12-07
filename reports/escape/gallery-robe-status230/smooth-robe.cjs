// Smooth the highlight, not the sculpture. Work on the exact packed baseline so
// that every byte outside of selected cloth corner normals is a control.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{Vector3}=require('three');
const previous=path.join(__dirname,'../gallery-carving-status229/fractured-king.glb');
const hash=b=>createHash('sha256').update(b).digest('hex');
function generate(input){
  assert.equal(hash(input),'8ddab9153847cb9a0b5b30e435ad214bbee3ff6589cc790a1431272eddf4cd05');
  const out=Buffer.from(input),end=20+out.readUInt32LE(12),j=JSON.parse(out.subarray(20,end)),bin=end+8;
  const mesh=j.meshes[0],p=mesh.primitives[0],info=mesh.extras;
  const offset=a=>{const x=j.accessors[a],v=j.bufferViews[x.bufferView];assert.equal(x.componentType,5126);
    assert.equal(x.type,'VEC3');assert(!v.byteStride&&!x.sparse);return bin+(v.byteOffset||0)+(x.byteOffset||0);};
  const po=offset(p.attributes.POSITION),no=offset(p.attributes.NORMAL);
  const get=(b,o,i)=>new Vector3(b.readFloatLE(o+12*i),b.readFloatLE(o+12*i+4),b.readFloatLE(o+12*i+8));
  const at=i=>get(input,po,i),old=i=>get(input,no,i),key=v=>v.toArray().join('/');
  const n=info.ringAudit.samplesPerRing,sections=info.ringAudit.sections;
  assert.deepEqual([n,sections,info.parts[0].name],[48,16,'Lower half']);
  const first=3*info.kept.filter(p=>p.role==='foot').reduce((s,p)=>s+p.retained,0);
  const firstCell=(s,k)=>first+6*(s*n+(k+n)%n);
  const point=(s,k)=>at(firstCell(s,k)); // corner A comes first regardless of winding
  const rings=new Map();
  for(let s=2;s<=12;s++)for(let k=0;k<n;k++){
    const pointKey=key(point(s,k));assert(!rings.has(pointKey));rings.set(pointKey,[s,k]);
  }
  // Both diagonals of each quad must see a common highlight, not two
  // independent face highlights. Take the tangents in the two directions of
  // the cloth itself. The centred angular derivative is insensitive to the
  // triangle split. Normalised axial secants cope with the unequal ring gaps.
  const target=(s,k)=>{
    const p0=point(s,k),a=point(s,k-1),b=point(s,k+1);
    const angular=b.clone().sub(a).multiplyScalar(8).sub(point(s,k+2).sub(point(s,k-2)));
    const back=p0.clone().sub(point(s-1,k)),fwd=point(s+1,k).sub(p0);
    const lenA=back.length(),lenB=fwd.length();assert(lenA>0&&lenB>0);
    const axial=back.normalize().multiplyScalar(lenB).add(fwd.normalize().multiplyScalar(lenA));
    const normal=angular.cross(axial);return normal.lengthSq()>1e-14?normal.normalize():null;
  };
  const wear=info.wearPlane+info.parts[0].seatShiftM;
  const samples=new Map(),edges=new Map(),angles=[],editIds=[];
  // The endpoints (the hem / belt), underside flattened against the floor,
  // feet, belt trim, fracture faces, chest and detached chips are forbidden.
  for(let s=3;s<=10;s++)for(let k=0;k<n;k++)for(let corner=0;corner<6;corner++){
    const i=firstCell(s,k)+corner,pt=at(i),record=rings.get(key(pt));assert(record);
    const [j,u]=record;if(j<4||j>10||pt.y<=wear+.025)continue;
    const id=j+':'+u,prior=old(i);
    if(!samples.has(id))samples.set(id,target(j,u));
    const wanted=samples.get(id);if(!wanted)continue;
    assert(wanted.dot(prior)>0,'Reversed visible cloth normal '+id);
    for(let c=0;c<3;c++)out.writeFloatLE(wanted.getComponent(c),no+12*i+4*c);
    const changed=!input.subarray(no+12*i,no+12*i+12).equals(out.subarray(no+12*i,no+12*i+12));
    if(changed)editIds.push(i);
    angles.push(prior.angleTo(wanted)*180/Math.PI);
    if(!edges.has(id))edges.set(id,[]);edges.get(id).push(i);
  }
  assert(editIds.length>500);
  const allowed=new Set(editIds);
  for(let i=0;i<out.length;i++)if(out[i]!==input[i])assert(i>=no&&allowed.has(Math.floor((i-no)/12)),'Unexpected byte '+i);
  let maxBefore=0,maxAfter=0,sq=0,pairs=0;
  for(const indices of edges.values())for(let x=0;x<indices.length;x++)for(let y=0;y<x;y++){
    const a=indices[x],b=indices[y],before=old(a).angleTo(old(b))*180/Math.PI;
    const left=get(out,no,a),right=get(out,no,b);assert(left.equals(right));assert(Math.abs(left.length()-1)<1e-6);
    maxBefore=Math.max(maxBefore,before);maxAfter=Math.max(maxAfter,left.distanceTo(right));sq+=before*before;pairs++;
  }
  const stats={baselineSha256:hash(input),outputSha256:hash(out),bytes:out.length,clothCornerNormalsChanged:editIds.length,
    clothPositionsWeldedForShading:edges.size,sharedCornerPairs:pairs,previousSeamRmsDeg:Math.sqrt(sq/pairs),
    previousSeamMaximumDeg:maxBefore,revisedSeamMaximumVectorDifference:maxAfter,maxNormalTurnDeg:Math.max(...angles),
    eligibleRings:[4,10],hemBeltWaistFractureAndAllOtherBytesIdentical:true};
  return {out,stats};
}
module.exports={generate,previous};
if(require.main===module){
  const d=path.resolve(process.argv[2]||__dirname),{out,stats}=generate(fs.readFileSync(previous));
  fs.writeFileSync(path.join(d,'fractured-king.glb'),out,{flag:'wx'});
  fs.writeFileSync(path.join(d,'surface-audit.json'),JSON.stringify(stats,null,2)+'\n',{flag:'wx'});console.log(stats);
}

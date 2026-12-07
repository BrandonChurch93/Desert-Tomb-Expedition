// Verify the saved export, recording and encoded movie without starting a scene.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const local=p=>path.join(__dirname,p),read=p=>fs.readFileSync(local(p)),report=JSON.parse(read('measurements.json'));
const saved=JSON.parse(read(report.recording)),b=read('fractured-king.glb');
const {generate,previous}=require('./shape-stone.cjs'),{out,stats}=generate(fs.readFileSync(previous));
assert(out.equals(b));assert.deepEqual(stats,JSON.parse(read('stone-audit.json')));
assert.deepEqual(report.previousFull,saved.after);assert.deepEqual(report.parts.slice(2),saved.parts.slice(2));
const expectedCost=structuredClone(report.previousFull),king=expectedCost.rows.find(r=>r.name==='escape_fallen_king');
assert.equal(king.instances,1);king.perInstance+=stats.addedTriangles;king.triangles+=stats.addedTriangles;
expectedCost.triangles+=stats.addedTriangles;assert.deepEqual(report.after,expectedCost);
for(let i=0;i<2;i++){
  assert.equal(report.info.parts[i].count-saved.info.parts[i].count,3*(stats.edits[i].newTriangles-stats.edits[i].priorTriangles));
  for(const key of ['name','minGapM','verticesBelow10um','contactsWithin1mm','supportSpanM','witness','floorInstances','min','max'])
    assert.deepEqual(report.parts[i][key],saved.parts[i][key],i+':'+key);
}
assert.deepEqual(report.stills[0].states,saved.stills[0].states);
assert.deepEqual(report.stills[1].states[0],report.stills[1].states[1]);
assert.deepEqual(report.stills[1].states[0].lights,saved.stills[1].states[0].lights);
const detail=report.stills[1],ctrl=detail.controls,prior=saved.stills[1].controls;
assert.deepEqual(ctrl.eye,prior.eye);assert.deepEqual(ctrl.lamp,prior.lamp);
assert.equal(ctrl.fov,20);assert.equal(prior.fov,30);
// Independently rotate the upper waist centre into gallery coordinates.
const [cx,cy,cz]=report.layout.centre, yaw=report.layout.yaw*Math.PI/180;
const [x,y,z]=[.025,-.065,.025],expectedAim=[cx+x*Math.cos(yaw)+z*Math.sin(yaw),cy+y,cz-x*Math.sin(yaw)+z*Math.cos(yaw)];
assert(Array.isArray(ctrl.aim)&&ctrl.aim.length===3&&ctrl.aim.every((v,k)=>Number.isFinite(v)&&Math.abs(v-expectedAim[k])<1e-8),'Inspection did not target the waist');
const direction=ctrl.aim.map((v,k)=>v-ctrl.eye[k]),dist=Math.hypot(...direction),cameraState=detail.states[0];
assert(direction.every((v,k)=>Math.abs(v/dist+cameraState.matrix[8+k])<1e-8),'Inspection camera did not look at the recorded aim');
assert(Math.abs(cameraState.projection[5]-1/Math.tan(ctrl.fov*Math.PI/360))<1e-8,'Recorded lens does not match projection');
assert.deepEqual(report.stills[0].controls,saved.stills[0].controls);
assert.deepEqual(detail.states[0].environment,saved.stills[1].states[0].environment);
assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
const jsonEnd=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,jsonEnd)),start=jsonEnd+8;
assert.equal(start+b.readUInt32LE(jsonEnd),b.length);
const mesh=j.meshes[0],prim=mesh.primitives[0],info=mesh.extras;
assert.deepEqual(info,report.info);assert.equal(prim.indices,undefined);
function values(ai){
  const a=j.accessors[ai],v=j.bufferViews[a.bufferView],n={VEC2:2,VEC3:3,VEC4:4}[a.type],sz={5126:4,5121:1}[a.componentType];
  assert(n&&sz&&!v.byteStride&&!a.sparse);assert((a.byteOffset||0)+a.count*n*sz<=v.byteLength);
  const base=start+(v.byteOffset||0)+(a.byteOffset||0);
  return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>{
    const offset=base+(i*n+k)*sz,s=sz===4?b.readFloatLE(offset):b[offset];assert(Number.isFinite(s));return s;
  }));
}
const attributes=Object.fromEntries(Object.entries(prim.attributes).map(([k,i])=>[k,values(i)])),pos=attributes.POSITION;
assert(Object.values(attributes).every(a=>a.length===pos.length));
assert(attributes.NORMAL.every(v=>Math.abs(Math.hypot(...v)-1)<1e-5),'A shading normal is not unit length');
for(let k=0;k<3;k++){
  const axis=pos.map(v=>v[k]),a=j.accessors[prim.attributes.POSITION];
  assert.equal(Math.min(...axis),Math.fround(a.min[k]));assert.equal(Math.max(...axis),Math.fround(a.max[k]));
}
assert.equal(pos.length,info.parts.reduce((n,p)=>n+p.count,0));assert.equal(pos.length%3,0);
// The two retained feet precede the ring faces. Each quad's second triangle
// contains exactly one point absent from its first triangle: the next ring
// at the same angle. Invert the lower half's yaw to measure its original axis.
const a=info.ringAudit,n=a.samplesPerRing,footVerts=3*info.kept.filter(p=>p.role==='foot').reduce((s,p)=>s+p.retained,0);
assert.equal(n,48);assert.equal(a.sections,16);assert.equal(info.parts[0].name,'Lower half');
const axis=p=>p[0]*Math.cos(.035)-p[2]*Math.sin(.035),equal=(p,q)=>p.every((v,k)=>v===q[k]),steps=[];
for(let s=0;s<a.sections-1;s++)for(let k=0;k<n;k++){
  const i=footVerts+6*(s*n+k),first=pos.slice(i,i+3),next=pos.slice(i+3,i+6).filter(p=>!first.some(q=>equal(p,q)));
  assert.equal(next.length,1);if(s<a.sections-2)assert.deepEqual(next[0],pos[i+6*n]);
  const delta=axis(next[0])-axis(first[0]);assert(delta>0,'Reversed ring at '+s+':'+k);steps.push(delta);
}
assert.equal(steps.length,a.stepCount);assert(Math.abs(Math.min(...steps)-a.minForwardM)<3e-7);
assert(Math.abs(Math.max(...steps)-a.maxForwardM)<3e-7);
assert.equal(report.parts.length,6);assert(report.parts.every(p=>Math.abs(p.minGapM)<1e-5&&p.verticesBelow10um===0&&p.contactsWithin1mm>0));
const keys=['input','tick','eye','yaw','pitch','torch','candela','fov','targetNdc','lights','area','setbacks'];
assert.equal(report.walk.trace.length,72);assert.equal(saved.walk.trace.length,72);
report.walk.trace.forEach((f,i)=>keys.forEach(k=>assert.deepEqual(f[k],saved.walk.trace[i][k])));
assert.deepEqual(report.walk.events,[]);assert.deepEqual(report.walk.last.states,saved.walk.last.states);
assert(report.budgetPass&&report.after.triangles<=report.budget.maxTriangles&&report.after.draws<=report.budget.maxDrawCalls&&report.after.decodedBytes<=1e6*report.budget.maxTextureMb);
assert.equal(report.files.length,4);for(const f of report.files){
  const raw=read('media/'+f.name);assert.equal(raw.length,f.bytes);assert.equal(createHash('sha256').update(raw).digest('hex'),f.sha256);
}
const vid=report.files.find(f=>f.name.endsWith('.mp4'));
const decoded=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_type,codec_name,width,height,avg_frame_rate,nb_read_frames:format=duration','-of','json',local('media/'+vid.name)]));
assert.equal(decoded.streams.length,1);const v=decoded.streams[0];assert.deepEqual([v.codec_name,v.width,v.height,v.avg_frame_rate,Number(v.nb_read_frames),Number(decoded.format.duration)],['h264',1280,360,'24/1',72,3]);
console.log(JSON.stringify({sculptureTriangles:pos.length/3,finiteAttributes:Object.keys(attributes),packedRingSteps:steps.length,minForwardM:Math.min(...steps),maxForwardM:Math.max(...steps),grounded:report.parts.length,exactFrames:72,freshInputEvents:0,mounted:[report.after.triangles,report.after.draws,report.after.decodedBytes],decodedFrames:v.nb_read_frames,seconds:decoded.format.duration}));

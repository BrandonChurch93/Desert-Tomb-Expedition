// Check the saved model, recording and encoded movie. This never runs the scene.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {PNG} = require('pngjs');
const {parse, previous} = require('./mineral.cjs');
const here = f => path.resolve(__dirname, f);
const read = f => fs.readFileSync(here(f));
const json = f => JSON.parse(read(f));
const hash = b => createHash('sha256').update(b).digest('hex');
const raw = read('fractured-king.glb'), oldRaw = fs.readFileSync(previous);
const next = parse(raw), old = parse(oldRaw), audit = json('grain-audit.json');
const report = json('measurements.json'), prior = json('../gallery-stone-status232/measurements.json');
assert.equal(hash(oldRaw), '0ef4895b3100d9397cfbf48033940ea1ac435cda5dfc763cef4be6ac9e6b72fd');
assert.equal(hash(oldRaw), audit.baselineSha256);
assert.equal(hash(raw), audit.outputSha256);
assert.equal(raw.length, audit.packedBytes);
assert.equal(old.views.length, 5);
assert.equal(next.views.length, 7);
old.views.forEach((v, i) => {
  assert(next.views[i].equals(v), 'Original buffer changed: '+i);
  assert.deepEqual(next.j.bufferViews[i], old.j.bufferViews[i]);
});
assert.deepEqual(next.j.accessors.slice(0, 4), old.j.accessors);
const mesh = next.j.meshes[0], prim = mesh.primitives[0], pbr = next.j.materials[0].pbrMetallicRoughness;
assert.equal(next.j.meshes.length, 1);
assert.equal(mesh.primitives.length, 1);
assert.equal(prim.indices, undefined);
assert.deepEqual(prim.attributes, {...old.j.meshes[0].primitives[0].attributes, TEXCOORD_1:4});
assert.deepEqual(pbr, {...old.j.materials[0].pbrMetallicRoughness,baseColorTexture:{index:1,texCoord:1}});
assert.deepEqual(next.j.textures[0], old.j.textures[0]);
assert.deepEqual(next.j.images[0], old.j.images[0]);
assert.deepEqual(next.j.samplers[0], old.j.samplers[0]);
assert.deepEqual(mesh.extras, {...old.j.meshes[0].extras, extraTextures:2});
assert.deepEqual(mesh.extras, report.info);
const count = next.j.accessors[prim.attributes.POSITION].count;
assert.equal(count, 17406);
assert.equal(count/3, audit.sculptureTriangles);
assert.deepEqual(next.j.accessors[4], {bufferView:5,componentType:5126,count,type:'VEC2'});

// Inspect the exported UVs, not just the generator's summary. Even a misplaced
// UV on one side of one triangle must fail the white-patch or tile-bounds check.
const atlasImage = next.j.images[next.j.textures[pbr.baseColorTexture.index].source];
const atlas = PNG.sync.read(next.views[atlasImage.bufferView]);
const W = atlas.width, H = atlas.height, uv = next.views[5], pos = next.views[0];
assert.deepEqual([W,H,atlas.data.length],[512,256,524288]);
assert.equal(uv.length, count*8);
const at = (x,y) => Array.from(atlas.data.subarray(4*(y*W+x),4*(y*W+x)+4));
for(let y=2;y<=7;y++) for(let x=2;x<=7;x++) assert.deepEqual(at(x,y),[255,255,255,255]);
const ranges = [[5493,6123],[16272,16854]], tiles = [[16,9,248,247],[272,9,504,247]];
const sizes = [0,0], minSample=[255,255], maxSample=[0,0], distinct=[new Set(),new Set()];
for(let i=0;i<count;i++){
  const u=uv.readFloatLE(i*8),v=uv.readFloatLE(i*8+4);
  const side=ranges.findIndex(([a,b]) => a<=i && i<b);
  if(side<0){assert.equal(u,4.5/W);assert.equal(v,4.5/H);continue;}
  const [l,t,r,b]=tiles[side], x=u*W-.5,y=v*H-.5;
  assert(x>=l-1e-4&&x<=r+1e-4&&y>=t-1e-4&&y<=b+1e-4);
  assert.equal(next.views[3].readFloatLE(8*i),.375);
  assert.equal(next.views[3].readFloatLE(8*i+4),.5);
  sizes[side]++;
  if(i%3===2){
    // Sample a point actually inside each triangle, not a random atlas texel.
    const xy=[0,1].map(k=>[i-2,i-1,i].reduce((s,n)=>s+uv.readFloatLE(n*8+k*4),0)/3);
    const [red,green,blue,alpha]=at(Math.floor(xy[0]*W),Math.floor(xy[1]*H));
    assert.equal(alpha,255);distinct[side].add(red+','+green+','+blue);
    minSample[side]=Math.min(minSample[side],green);maxSample[side]=Math.max(maxSample[side],green);
  }
}
assert.deepEqual(sizes,[630,582]);
assert.equal(sizes[0]+sizes[1],audit.grainUvVertices);
assert.equal(count-sizes[0]-sizes[1],16194);
for(let s=0;s<2;s++){
  assert.deepEqual([audit.edits[s].start,audit.edits[s].end],ranges[s]);
  assert.deepEqual(audit.edits[s].tile,tiles[s]);
  assert(distinct[s].size>15 && maxSample[s]-minSample[s]>20,'Atlas has no visible variation on fracture '+s);
}
for(let i=0;i<count*3;i++) assert(Number.isFinite(pos.readFloatLE(i*4)));
assert.equal(report.parts.length,6);
assert.deepEqual(report.parts,prior.parts);
assert(report.parts.every(p=>Math.abs(p.minGapM)<1e-5 && p.contactsWithin1mm>0 && p.verticesBelow10um===0));
for(const k of ['layout','placement','mountedIds','block','maps','preflight','walkSeed','before','budget'])
  assert.deepEqual(report[k],prior[k],k);
assert(report.unchangedTippingGeometryAndPose && report.unchangedInstanceTransforms);
assert.deepEqual(report.faults,[]);
assert.deepEqual(report.previousFull,prior.after);
const a=report.previousFull,b=report.after;
assert.deepEqual(b.rows,a.rows);
assert.deepEqual([b.triangles,b.draws,b.colourPasses],[a.triangles,a.draws,a.colourPasses]);
const added=b.textures.filter(t=>t.name===atlasImage.name);
assert.deepEqual(added,[{name:atlasImage.name,width:W,height:H,rgba8Bytes:atlas.data.length}]);
assert.deepEqual(b.textures.filter(t=>t.name!==atlasImage.name),a.textures);
assert.equal(b.decodedTextures-a.decodedTextures,1);
assert.equal(b.decodedBytes-a.decodedBytes,atlas.data.length);
assert.deepEqual([b.triangles,b.draws,b.decodedBytes],[29919,16,18612240]);
assert(report.budgetPass&&b.triangles<=report.budget.maxTriangles&&b.draws<=report.budget.maxDrawCalls&&b.decodedBytes<=1e6*report.budget.maxTextureMb);

for(const [i,s] of report.stills.entries()){
  assert.deepEqual(s.states[0],s.states[1]);assert.deepEqual(s.states,prior.stills[i].states);
  assert.deepEqual(s.controls,prior.stills[i].controls);assert(s.changed[0]>0);
}
const {walk}=report, omitPixels=({changed,...rest})=>rest;
assert.deepEqual([walk.count,walk.fps,walk.duration,walk.trace.length,prior.walk.trace.length],[72,24,3,72,72]);
walk.trace.forEach((f,i)=>{
  assert.deepEqual(omitPixels(f),omitPixels(prior.walk.trace[i]),'Recorded state '+i);
  assert(f.matchedPose && f.candela>0 && f.fallenColliderActive && f.changed>0);
  assert.deepEqual(f.lights,['phase3_carried_torch_light']);
});
assert.deepEqual(walk.events,[]);
assert.deepEqual(omitPixels(walk.last),omitPixels(prior.walk.last));
assert.deepEqual(walk.last.states[0],walk.last.states[1]);
assert(walk.last.changed>0);
const walked=walk.trace.slice(1).reduce((d,f,i)=>d+Math.hypot(f.eye[0]-walk.trace[i].eye[0],f.eye[2]-walk.trace[i].eye[2]),0);
assert.equal(walked,walk.moved);assert.equal(walked,prior.walk.moved);

assert.equal(report.files.length,4);
for(const f of report.files){
  const bytes=read('media/'+f.name);
  assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);
}
const movie=here('media/'+report.files.find(f=>f.name.endsWith('.mp4')).name);
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_type,codec_name,width,height,avg_frame_rate,nb_read_frames:format=duration','-of','json',movie]));
assert.equal(probe.streams.length,1);
const v=probe.streams[0];assert.deepEqual([v.codec_type,v.codec_name,v.width,v.height,v.avg_frame_rate,Number(v.nb_read_frames),Number(probe.format.duration)],['video','h264',1280,360,'24/1',72,3]);
execFileSync('ffmpeg',['-v','error','-xerror','-threads','1','-i',movie,'-map','0:v:0','-f','null','-']);
console.log(JSON.stringify({unchangedSourceViews:old.views.length,positions:count,sculptureTriangles:count/3,grainVertices:sizes,whitePatchVertices:count-sizes[0]-sizes[1],sampledGreenRange:minSample.map((n,s)=>[n,maxSample[s]]),grounded:report.parts.length,matchedFrames:walk.trace.length,distanceM:walked,decodedAtlasDelta:atlas.data.length,mounted:[b.triangles,b.draws,b.decodedBytes],decodedFrames:Number(v.nb_read_frames),seconds:Number(probe.format.duration),audioStreams:0}));

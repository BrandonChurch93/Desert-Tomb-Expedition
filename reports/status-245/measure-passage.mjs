// Isolated gallery audit: use the bundled production collider module; no game run or mesh installation.
// Arguments: colliders.cjs showcase.json scene-input.json palm-up.glb [earlier-fist.glb]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [modulePath,configPath,scenePath,modelPath,earlierPath] = process.argv.slice(2);
const {buildLayoutColliders, floorHeightAt, resolveHorizontalCollision} =
  (await import(pathToFileURL(resolve(modulePath)))).default;
const {walk} = JSON.parse(readFileSync(configPath));
const scene = JSON.parse(readFileSync(scenePath));
const {points,worldMatrix:m} = scene;
const r = walk.bodyWidthM / 2, h = walk.eyeHeightM, floor = floorHeightAt(...points[0]);
const all = buildLayoutColliders(), king = all.find(c => /Fallen king across the aisle/.test(c.name));
assert(king?.drawnYaw && king.escapeOnly && !king.active);
assert.deepEqual(king.centre, m.slice(12,15));
assert(Math.abs(Math.cos(king.turnYRad)-m[0])<1e-10 && Math.abs(Math.sin(king.turnYRad)-m[8])<1e-10);
assert.deepEqual([r,h],[.2,1.65]);
for (const p of points) assert.equal(floorHeightAt(...p),floor);
const low = floor + .15, high = floor + h; // resolveHorizontalCollision's exact height window
const round = v => typeof v==='number' ? Math.round(v*1e7)/1e7 : v;
const centreLine = points.slice(1).map((b,i) => [points[i],b]);
const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const sub = (a,b) => [a[0]-b[0],a[1]-b[1]];
const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
const lerp = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
const witness = (a,b) => ({distance:dist(a,b),a,b});
function nearestOnSegment(p,a,b) {
  const u = sub(b,a), den = dot(u,u);
  return den ? lerp(a,b,Math.max(0,Math.min(1,dot(sub(p,a),u)/den))) : a;
}
function segmentDistance(a,b,c,d) {
  const u=sub(b,a),v=sub(d,c),w=sub(c,a),den=cross(u,v);
  if (Math.abs(den)>1e-14) {
    const t=cross(w,v)/den,s=cross(w,u)/den;
    if(t>=-1e-11&&t<=1+1e-11&&s>=-1e-11&&s<=1+1e-11) {
      const p=lerp(a,b,Math.max(0,Math.min(1,t))); return witness(p,p);
    }
  }
  return [witness(a,nearestOnSegment(a,c,d)),witness(b,nearestOnSegment(b,c,d)),
    witness(nearestOnSegment(c,a,b),c),witness(nearestOnSegment(d,a,b),d)]
    .reduce((x,y)=>x.distance<=y.distance?x:y);
}
const edges = p => p.length===2 ? [[p[0],p[1]]] : p.map((a,i)=>[a,p[(i+1)%p.length]]);
function inside(p,poly) {
  if(poly.length<3) return false;
  let result=false;
  for(const [a,b] of edges(poly)) if((a[1]>p[1])!==(b[1]>p[1]) &&
    p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) result=!result;
  return result;
}
function polygonDistance(a,b) {
  if (inside(a[0],b)) return witness(a[0],a[0]);
  if (inside(b[0],a)) return witness(b[0],b[0]);
  let best={distance:Infinity};
  for(const [p,q] of edges(a)) for(const [s,t] of edges(b)) {
    const v=segmentDistance(p,q,s,t); if(v.distance<best.distance) best=v;
  }
  return best;
}
assert.equal(polygonDistance([[0,0],[1,0]],[[.5,-1],[.5,1]]).distance,0);
assert.equal(polygonDistance([[0,1],[1,1]],[[0,0],[1,0]]).distance,1);
assert.equal(polygonDistance([[.5,.5],[.6,.6]],[[0,0],[1,0],[1,1],[0,1]]).distance,0);
function rectangle(c) { // world orientation used by the game for each particular box
  const a=c.drawnYaw?-c.turnYRad:c.turnYRad, s=Math.sin(a),k=Math.cos(a);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
    const x=u*c.size[0]/2,z=v*c.size[2]/2;
    return [c.centre[0]+k*x-s*z,c.centre[2]+s*x+k*z];
  });
}
function trace(p) {
  let samples=1, hits=0, maximumPush=0, length=0;
  const names=new Set();
  function probe(q) {
    const res=resolveHorizontalCollision(q[0],floorHeightAt(...q),q[1],r,h,all);
    if(res.collidedWith.length) { hits++; res.collidedWith.forEach(n=>names.add(n)); }
    maximumPush=Math.max(maximumPush,dist(q,[res.x,res.z]));
  }
  probe(p[0]);
  for(let i=1;i<p.length;i++) {
    const a=p[i-1],b=p[i],d=dist(a,b),steps=Math.ceil(d/.005);
    length+=d;
    for(let j=1;j<=steps;j++){ probe(lerp(a,b,j/steps)); samples++; }
  }
  return {length,samples,hits,maximumPush,names:[...names]};
}
const straight=[points[0],points.at(-1)], approach=trace(straight);
for(const c of all) if(c.escapeOnly) c.active=true; // blockout.ts: escape-active path
const active=trace(straight), detour=trace(points);
assert.equal(approach.hits,0); assert(active.names.includes(king.name)); assert.equal(detour.hits,0);
const blocking=all.filter(c=>c.active&&['wall','obstacle'].includes(c.category) &&
  c.centre[1]+c.size[1]/2>=low && c.centre[1]-c.size[1]/2<=high);
function nearestRoute(polys) {
  let best={distance:Infinity};
  for (const {poly,name} of polys) for(const [i,edge] of centreLine.entries()) {
    const w=polygonDistance(edge,poly);
    if(w.distance<best.distance) best={...w, name, segment:i+1};
  }
  return {...best,edgeClearance:best.distance-r};
}
const boxes=blocking.map(c=>({name:c.name,poly:rectangle(c)}));
const kingBox=boxes.find(c=>c.name===king.name);
const nearestGame=nearestRoute(boxes), nearestKingBox=nearestRoute([kingBox]);
function validateRadius(w,colliders) {
  const [x,z]=w.a;
  const probe=r2=>resolveHorizontalCollision(x,floor,z,r2,h,colliders).collidedWith;
  assert.equal(probe(w.distance-1e-6).length,0);
  assert(probe(w.distance+1e-6).includes(w.name));
}
validateRadius(nearestGame,all); validateRadius(nearestKingBox,[king]);
// A polygon here is a physical rectangle or a surface triangle clipped to the same body band;
// route distances and widths use full edges/face interiors rather than sampled mesh vertices.
function clipHeight(poly,y,above) {
  const out=[], keep=p=>above?p[1]>=y:p[1]<=y;
  for(let i=0;i<poly.length;i++) {
    const a=poly[i],b=poly[(i+1)%poly.length],ka=keep(a),kb=keep(b);
    if(ka) out.push(a);
    if(ka!==kb) out.push(lerp(a,b,(y-a[1])/(b[1]-a[1])));
  }
  return out;
}
function readModel(path) {
  const b=readFileSync(path),end=20+b.readUInt32LE(12);
  assert.equal(b.toString('ascii',0,4),'glTF'); assert.equal(b.readUInt32LE(4),2);
  const doc=JSON.parse(b.toString('utf8',20,end));
  assert.equal(doc.nodes.length,1); assert.equal(doc.nodes[0].mesh,0);
  assert.deepEqual(doc.scenes[doc.scene??0].nodes,[0]);
  for(const k of ['matrix','translation','rotation','scale','skin']) assert.equal(doc.nodes[0][k],undefined);
  assert.equal(doc.meshes.length,1); assert.equal(doc.meshes[0].primitives.length,1);
  const prim=doc.meshes[0].primitives[0],a=doc.accessors[prim.attributes.POSITION],v=doc.bufferViews[a.bufferView];
  assert.equal(prim.indices,undefined); assert.equal(prim.mode??4,4);
  assert.equal(a.type,'VEC3'); assert.equal(a.componentType,5126);
  assert.equal(a.sparse,undefined); assert.equal(a.count%3,0);
  const tri=[];
  for(let i=0;i<a.count;i+=3) tri.push([0,1,2].map(j=>{
    const off=end+8+(v.byteOffset??0)+(a.byteOffset??0)+(i+j)*(v.byteStride??12);
    const [x,y,z]=[0,4,8].map(n=>b.readFloatLE(off+n));
    return [0,1,2].map(k=>m[k]*x+m[4+k]*y+m[8+k]*z+m[12+k]);
  }));
  return {tri,sha256:createHash('sha256').update(b).digest('hex')};
}
const nearBoxes=boxes.filter(b=>b!==kingBox && polygonDistance(b.poly,kingBox.poly).distance<3);
function throat(shapes) {
  // Two opposing boundaries are relevant only when the line joining their closest points
  // crosses the saved detour. The shortest such gap is not a width inferred from a mesh AABB.
  const candidates=[];
  for(const b of nearBoxes) {
    let best={distance:Infinity};
    for(const shape of shapes) {
      const w=polygonDistance(shape.poly,b.poly);
      if(w.distance<best.distance) best={...w,name:shape.name,opposite:b.name};
    }
    if(centreLine.some(([p,q])=>segmentDistance(best.a,best.b,p,q).distance<1e-7))
      candidates.push({...best,afterPlayerDiameter:best.distance-2*r});
  }
  assert(candidates.length);
  return candidates.sort((a,b)=>a.distance-b.distance)[0];
}
const gameThroat=throat([kingBox]);
// Confirm the halfway point of the limiting cross-section accepts the real player and
// that each boundary starts to push a larger probe at the geometrically predicted radius.
const mid=lerp(gameThroat.a,gameThroat.b,.5), half=gameThroat.distance/2;
assert.equal(resolveHorizontalCollision(mid[0],floor,mid[1],r,h,all).collidedWith.length,0);
for(const name of [gameThroat.name,gameThroat.opposite]) validateRadius({a:mid,distance:half,name},blocking.filter(c=>c.name===name));
function modelResults(path) {
  const {tri,sha256}=readModel(path);
  function inBand(lo) {
    const polys=tri.flatMap((triangle,i)=>{
      const poly=clipHeight(clipHeight(triangle,lo,true),high,false);
      return poly.length>=3 ? [{name:'triangle '+i,poly:poly.map(p=>[p[0],p[2]])}] : [];
    });
    return {faces:polys.length,nearestRoute:nearestRoute(polys),throat:throat(polys)};
  }
  return {sha256,faces:tri.length,gameBodyBand:inBand(low),includingFeet:inBand(floor)};
}
const palm=modelResults(modelPath);
assert.equal(palm.sha256,'eb3119e9f3309fc797ac37b647b13201058c981239f2e2c38e78f0e91cdf9298');
const earlier=earlierPath ? modelResults(earlierPath) : null;
if(earlier) assert.equal(earlier.sha256,'0a531701deb19221540ac4d67c750093f8c4e9b91ee71a5bbba17d9fcde3b50e');
console.log(JSON.stringify({units:'metres',points,worldMatrix:m,radius:r,diameter:2*r,height:h,
  floor,collisionVerticalRange:[low,high],escapeObstaclesActivated:all.filter(c=>c.escapeOnly&&c.active).length,
  straightBeforeEscape:approach,straightInEscape:active,detourInEscape:detour,
  nearestGame,nearestKingBox,gameThroat,palm,earlierTurnedFist:earlier},(_,v)=>round(v),2));

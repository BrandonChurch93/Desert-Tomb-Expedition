// Cut one shallow, tapering flake bed inside each waist fracture. No runtime
// displacement or new material. All distances are sculpture-local metres.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const previous=path.join(__dirname,'../gallery-belt-status231/fractured-king.glb');
const ranges=[[5493,5787],[15936,16218]],widths=[12,12,4,8];
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const sub=(a,b)=>a.map((v,k)=>v-b[k]),dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const h=Math.hypot(...a);assert(h>1e-14);return a.map(v=>v/h);};
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),key=p=>p.join(',');
const ekey=(a,b)=>[a,b].sort().join(';');
function parse(b){
  assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
  const end=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,end)),base=end+8;
  assert.deepEqual(j.meshes[0].primitives[0].attributes,{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3});
  const views=j.bufferViews.map(v=>b.subarray(base+(v.byteOffset||0),base+(v.byteOffset||0)+v.byteLength));
  return {j,views};
}
function surface(views,start,end,side){
  const nodes=new Map(),edges=new Map(),original=[];
  for(let i=start;i<end;i+=3){
    const tri=[];
    for(let k=i;k<i+3;k++){
      assert.equal(views[3].readFloatLE(8*k),.375);assert.equal(views[3].readFloatLE(8*k+4),.5);
      const p=[0,1,2].map(c=>views[0].readFloatLE(k*12+c*4)),id=key(p);
      if(!nodes.has(id))nodes.set(id,{p,id,near:new Set()});tri.push(nodes.get(id));
    }
    original.push(tri);
    for(let k=0;k<3;k++){
      const a=tri[k],b=tri[(k+1)%3],id=ekey(a.id,b.id);a.near.add(b);b.near.add(a);
      if(!edges.has(id))edges.set(id,{a,b,n:0});edges.get(id).n++;
    }
  }
  const border=[...edges.values()].filter(e=>e.n===1);assert.equal(border.length,24);
  const rim=new Set(border.flatMap(({a,b})=>[a,b])),all=[...nodes.values()];
  const range=k=>{const a=all.map(v=>v.p[k]);return (Math.max(...a)+Math.min(...a))*.5;};
  const yc=range(1),zc=range(2);
  const edgeDistance=(p,{a,b})=>{
    const dy=b.p[1]-a.p[1],dz=b.p[2]-a.p[2],y=p[1]-a.p[1],z=p[2]-a.p[2];
    const t=clamp((y*dy+z*dz)/(dy*dy+dz*dz||1));return Math.hypot(y-t*dy,z-t*dz);
  };
  for(const a of all){
    const [x,y,z]=a.p,h=y-yc,w=z-zc;
    const fade=rim.has(a)?0:ease(Math.min(...border.map(e=>edgeDistance(a.p,e)))/.065)*ease((y+.34)/.047);
    // At the outer skin the field is negative, so neither of the new edges
    // can intersect it. On the lower half the layer thins toward the feet.
    const plane=h+(side===1?.36:.28)*w+.013*Math.sin(16*w+side*.65)-.008;
    a.q=-.085+(plane+.085)*fade;
    const neighbours=[...a.near],avg=neighbours.reduce((n,v)=>n+v.p[0],0)/neighbours.length;
    a.base=x+fade*(Math.max(-.012,Math.min(.012,(avg-x)*.30))
      +side*.006*Math.tanh((h-.42*w+.067)/.022));
    a.fade=fade;
  }
  const band=.030,pointCache=new Map(),triangles=[];
  // Canonical endpoint order produces bit-identical intersections in both
  // incident triangles. Clip at both edges of an actual sloped riser.
  function intersection(a,b,q){
    if(q===a.q)return a;if(q===b.q)return b;if(a.id>b.id)[a,b]=[b,a];
    const id=ekey(a.id,b.id)+'@'+q;if(pointCache.has(id))return pointCache.get(id);
    const t=(q-a.q)/(b.q-a.q);assert(t>=0&&t<=1);
    const o={p:mix(a.p,b.p,t),id,q,base:a.base+(b.base-a.base)*t,fade:a.fade+(b.fade-a.fade)*t};
    pointCache.set(id,o);return o;
  }
  // Clip reference triangles directly at each level, not edges introduced
  // by a preceding clip. That keeps common vertices exactly welded.
  function polygon(tri,lo,hi){
    const points=[];
    for(let i=0;i<3;i++){
      const a=tri[i],b=tri[(i+1)%3];if(a.q>=lo&&a.q<=hi)points.push(a);
      for(const q of (a.q<b.q?[lo,hi]:[hi,lo]))
        if(q>Math.min(a.q,b.q)&&q<Math.max(a.q,b.q))points.push(intersection(a,b,q));
    }return points;
  }
  const normalSums=new Map(),geometry=new Map();let minDot=1,maxTravel=0;
  function carved(v){
    if(!geometry.has(v.id)){
      const h=clamp((v.q+band*.5)/band),z=v.p[2]-zc;
      const depth=(side===1?.021:.018)+.0045*Math.sin(14*z);
      const p=[v.base+side*depth*h*v.fade,v.p[1],v.p[2]].map(Math.fround);
      if(rim.has(v))assert.deepEqual(p,v.p);maxTravel=Math.max(maxTravel,Math.abs(p[0]-v.p[0]));
      geometry.set(v.id,p);
    }return geometry.get(v.id);
  }
  for(const tri of original){
    const old=cross(sub(tri[1].p,tri[0].p),sub(tri[2].p,tri[0].p));
    for(const [region,lo,hi] of [[0,-Infinity,-band*.5],[1,-band*.5,band*.5],[2,band*.5,Infinity]]){
      const poly=polygon(tri,lo,hi);
      for(let k=1;k+1<poly.length;k++){
        const vs=[poly[0],poly[k],poly[k+1]],p=vs.map(carved),n=cross(sub(p[1],p[0]),sub(p[2],p[0]));
        assert(Math.hypot(...n)>1e-12,'Degenerate new triangle');
        const d=dot(unit(old),unit(n));minDot=Math.min(minDot,d);
        assert(n[0]*old[0]>=0,'Cross-section winding changed');
        for(const v of vs){
          const id=region+'|'+v.id,a=normalSums.get(id)||[0,0,0];normalSums.set(id,a.map((x,k)=>x+n[k]));
        }
        triangles.push({vs,region,n:unit(n)});
      }
    }
  }
  const data=widths.map(w=>Buffer.alloc(w*triangles.length*3));let i=0;
  for(const {vs,region,n} of triangles)for(const v of vs){
    const p=carved(v),avg=unit(normalSums.get(region+'|'+v.id));
    // Keep the ledge sharp across the riser but blend the original triangles
    // across each broad stone plane. Mineral colour follows position, not faces.
    const sn=unit(mix(n,avg,dot(n,avg)>.40?.79:.24)),w=v.p[2]-zc,h=v.p[1]-yc;
    const grain=.026*Math.sin(24*w+9*h)+.019*Math.cos(32*h-13*w);
    const level=.96+grain+([.00,-.17,.085][region])*v.fade+.035*Math.tanh((h-.42*w+.067)/.022);
    for(let k=0;k<3;k++){data[0].writeFloatLE(p[k],i*12+4*k);data[1].writeFloatLE(sn[k],i*12+4*k);
      data[2][4*i+k]=Math.round([78,65,50][k]*level);}
    data[2][4*i+3]=255;data[3].writeFloatLE(.375,8*i);data[3].writeFloatLE(.5,8*i+4);i++;
  }
  assert(minDot>.05,'Layer overturned an original face: '+minDot);
  const rimPoints=[...rim].map(v=>key(carved(v))),reloadedEdges=new Map();
  for(let q=0;q<i;q+=3){const p=[0,1,2].map(o=>key([0,1,2].map(k=>data[0].readFloatLE(12*(q+o)+4*k))));
    for(let k=0;k<3;k++){const s=ekey(p[k],p[(k+1)%3]);reloadedEdges.set(s,(reloadedEdges.get(s)||0)+1);}}
  assert([...reloadedEdges.values()].every(n=>n===1||n===2));
  assert.deepEqual([...reloadedEdges].filter(([,n])=>n===1).map(([s])=>s).sort(),border.map(e=>ekey(e.a.id,e.b.id)).sort());
  return {data,count:i,stats:{rawVertices:[start,end],priorTriangles:original.length,newTriangles:triangles.length,
    riserTriangles:triangles.filter(t=>t.region===1).length,boundaryPositions:rimPoints.length,additionalPositions:pointCache.size,
    minimumNormalDot:minDot,maximumLocalTravelM:maxTravel}};
}
function generate(input){
  const baselineSha256=sha(input);assert.equal(baselineSha256,'f6a1d1dd5636f8b09d39c119179e396980dc43ca9ffb67c2fc7449519bdd534e');
  const {j,views}=parse(input),patches=ranges.map(([a,b],k)=>surface(views,a,b,k===0?-1:1)),count=j.accessors[0].count;
  const newViews=widths.map((w,k)=>Buffer.concat([views[k].subarray(0,ranges[0][0]*w),patches[0].data[k],
    views[k].subarray(ranges[0][1]*w,ranges[1][0]*w),patches[1].data[k],views[k].subarray(ranges[1][1]*w)]));
  const extra=patches.map((p,i)=>p.count-(ranges[i][1]-ranges[i][0])),added=extra.reduce((a,b)=>a+b)/3;
  assert(added>0&&added<=293,'Not enough triangle headroom');newViews.push(views[4]);
  const parts=j.meshes[0].extras.parts;parts[0].count+=extra[0];parts[1].first+=extra[0];parts[1].count+=extra[1];
  for(const p of parts.slice(2))p.first+=3*added;
  for(const a of j.accessors)a.count=count+3*added;
  let length=0;const chunks=[];newViews.forEach((v,k)=>{j.bufferViews[k].byteOffset=length;j.bufferViews[k].byteLength=v.length;
    chunks.push(v,Buffer.alloc((4-v.length%4)%4));length+=(v.length+3)&~3;});j.buffers[0].byteLength=length;
  const js=Buffer.from(JSON.stringify(j)),padded=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]),h=Buffer.alloc(20),bh=Buffer.alloc(8);
  h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+padded.length+length,8);h.writeUInt32LE(padded.length,12);h.write('JSON',16);
  bh.writeUInt32LE(length);bh.write('BIN\0',4);const out=Buffer.concat([h,padded,bh,...chunks]),reloaded=parse(out);
  // Verify original bytes in all four packed streams outside the edited
  // surfaces, even though a longer cap shifts the remaining offsets.
  for(let k=0;k<4;k++){const w=widths[k];for(const [a,b,shift] of [[0,ranges[0][0],0],
    [ranges[0][1],ranges[1][0],extra[0]],[ranges[1][1],count,3*added]])
      assert(views[k].subarray(a*w,b*w).equals(reloaded.views[k].subarray((a+shift)*w,(b+shift)*w)));}
  assert(views[4].equals(reloaded.views[4]));
  return {out,stats:{baselineSha256,outputSha256:sha(out),bytes:out.length,sculptureTriangles:count/3+added,addedTriangles:added,
    edits:patches.map(p=>p.stats),protected:'Original attribute bytes outside both waist caps; exact welded perimeter edges; neck closure, loose spalls, cloth, gold rim and embedded texture.'}};
}
module.exports={generate,previous};
if(require.main===module){
  const {out,stats}=generate(fs.readFileSync(previous)),write=(f,b)=>fs.writeFileSync(path.join(__dirname,f),b,{flag:'wx'});
  write('fractured-king.glb',out);write('stone-audit.json',JSON.stringify(stats,null,2)+'\n');console.log(JSON.stringify(stats));
}

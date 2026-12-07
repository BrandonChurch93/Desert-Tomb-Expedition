// Map grain onto the two broken waist faces of the actual Status 232 GLB.
// The original four attribute streams and the original PBR swatch are never rewritten.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{PNG}=require('pngjs');
const previous=path.join(__dirname,'../gallery-stone-status232/fractured-king.glb');
const ranges=[[5493,6123],[16272,16854]],W=512,H=256,white=[4.5/W,4.5/H];
const sha=b=>createHash('sha256').update(b).digest('hex');
const clip=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>(t=clip(t),t*t*(3-2*t));
function parse(b){
  assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
  const end=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,end)),base=end+8;
  assert.equal(b.toString('ascii',end+4,base),'BIN\0');return {j,views:j.bufferViews.map(v=>b.subarray(base+(v.byteOffset||0),base+(v.byteOffset||0)+v.byteLength))};
}
function hash(x,y,k){
  let a=Math.imul(x^k,0x27d4eb2d)^Math.imul(y,0x165667b1);a=Math.imul(a^(a>>>15),0x85ebca6b);return ((a^(a>>>13))>>>0)/4294967296;
}
function field(x,y,k){
  const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);
  return mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v)*2-1;
}
// Sparse irregular elongated inclusions. Their dimensions are physical, not screen pixels.
function inclusions(z,h,scale,k){
  const u=z*scale,v=h*scale,ix=Math.floor(u),iy=Math.floor(v);let value=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const a=ix+dx,b=iy+dy,kind=hash(a,b,k);if(kind<.53)continue;
    const x=u-a-hash(a,b,k+1),y=v-b-hash(a,b,k+2),angle=(hash(a,b,k+3)-.5)*2.1-.26;
    const ca=Math.cos(angle),sa=Math.sin(angle),t=x*ca+y*sa,s=-x*sa+y*ca;
    const size=.07+.17*hash(a,b,k+4);
    const distance=Math.abs(t)/size+Math.abs(s)/(size*(.35+.46*hash(a,b,k+5)));
    value+=(kind>.815?1:-1)*ease((1.1-distance)/.60);
  }return value;
}
function stone(z,h,k){
  const warp=.019*field(z*6,h*8,k)+.007*field(z*19,h*14,k+6);
  const bed=h+.23*z+warp,coarse=field(z*13,bed*21,k+1),beds=field(z*12,bed*81,k+2);
  const gravel=field(z*96,bed*122,k+3),fines=field(z*288,bed*362,k+4);
  const seam=ease((.22-Math.abs(field(z*8,bed*51,k+5)))/.21)*ease((field(z*12,h*9,k+7)+.42)/.74);
  const fleck=inclusions(z,h,46,k+21)+.53*inclusions(z,h,106,k+37);
  const light=clip(.847+.075*coarse+.069*beds+.065*gravel+.039*fines-.077*seam+.145*fleck,.53,1);
  return [light-.018-.015*seam,light-.004,light+.014+.016*coarse].map(q=>Math.round(255*clip(q)));
}
function generate(input){
  assert.equal(sha(input),'0ef4895b3100d9397cfbf48033940ea1ac435cda5dfc763cef4be6ac9e6b72fd');
  const {j,views}=parse(input),pr=j.meshes[0].primitives[0],count=j.accessors[0].count;
  assert.deepEqual(pr.attributes,{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3});assert.equal(count,5802*3);
  const uv=Buffer.alloc(count*8),png=new PNG({width:W,height:H});png.data.fill(255);
  const put=(i,u,v)=>{uv.writeFloatLE(u,8*i);uv.writeFloatLE(v,8*i+4);};
  for(let i=0;i<count;i++)put(i,...white);
  const edits=ranges.map(([start,end],side)=>{
    const points=[],key=p=>p.join(','),edges=new Map();
    for(let i=start;i<end;i++){
      assert.equal(views[3].readFloatLE(8*i),.375);assert.equal(views[3].readFloatLE(8*i+4),.5);
      points.push([0,1,2].map(c=>views[0].readFloatLE(12*i+4*c)));
    }
    for(let i=0;i<points.length;i+=3)for(let k=0;k<3;k++){
      const a=points[i+k],b=points[i+(k+1)%3],id=[key(a),key(b)].sort().join(';');
      if(edges.has(id))edges.get(id).n++;else edges.set(id,{a,b,n:1});
    }
    const border=[...edges.values()].filter(e=>e.n===1);assert.equal(border.length,24);
    const zs=points.map(p=>p[2]),hs=points.map(p=>p[1]),z0=Math.min(...zs),z1=Math.max(...zs),h0=Math.min(...hs),h1=Math.max(...hs);
    const L=side*256+16,R=side*256+248,T=9,B=247;
    const edgeDistance=(z,h,{a,b})=>{
      const dz=b[2]-a[2],dh=b[1]-a[1],t=clip(((z-a[2])*dz+(h-a[1])*dh)/(dz*dz+dh*dh||1));
      return Math.hypot(z-a[2]-t*dz,h-a[1]-t*dh);
    };
    for(let y=T-3;y<=B+3;y++)for(let x=L-3;x<=R+3;x++){
      const z=mix(z0,z1,(x-L)/(R-L)),h=mix(h1,h0,(y-T)/(B-T));
      const fade=ease(Math.min(...border.map(e=>edgeDistance(z,h,e)))/.009);
      const rgb=stone(z,h,101+side*219),off=(y*W+x)*4;
      for(let c=0;c<3;c++)png.data[off+c]=Math.round(mix(255,rgb[c],fade));
    }
    points.forEach((p,k)=>put(start+k,(L+.5+(R-L)*(p[2]-z0)/(z1-z0))/W,(T+.5+(B-T)*(h1-p[1])/(h1-h0))/H));
    return {start,end,triangles:(end-start)/3,perimeterVertices:border.length,localBoundsYZ:[[h0,h1],[z0,z1]],tile:[L,T,R,B]};
  });
  const atlas=PNG.sync.write(png,{colorType:2,inputColorType:6}),uvView=views.length;
  views.push(uv,atlas);j.bufferViews.push({buffer:0,target:34962},{buffer:0});
  const ai=j.accessors.length;j.accessors.push({bufferView:uvView,componentType:5126,count,type:'VEC2'});pr.attributes.TEXCOORD_1=ai;
  const ii=j.images.length,si=j.samplers.length,ti=j.textures.length;
  j.images.push({name:'Waist fracture mineral grain',bufferView:uvView+1,mimeType:'image/png'});
  j.samplers.push({magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071});
  j.textures.push({name:'Waist fracture mineral grain',source:ii,sampler:si});
  j.materials[0].pbrMetallicRoughness.baseColorTexture={index:ti,texCoord:1};j.meshes[0].extras.extraTextures=j.textures.length;
  const chunks=[];let total=0;views.forEach((v,i)=>{j.bufferViews[i].byteOffset=total;j.bufferViews[i].byteLength=v.length;
    const pad=(4-v.length%4)%4;chunks.push(v,Buffer.alloc(pad));total+=v.length+pad;});j.buffers[0].byteLength=total;
  const s=Buffer.from(JSON.stringify(j)),json=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]),h=Buffer.alloc(20),bh=Buffer.alloc(8);
  h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+total,8);h.writeUInt32LE(json.length,12);h.write('JSON',16);
  bh.writeUInt32LE(total);bh.write('BIN\0',4);const out=Buffer.concat([h,json,bh,...chunks]);
  return {out,stats:{baselineSha256:sha(input),outputSha256:sha(out),packedBytes:out.length,sculptureTriangles:count/3,edits,unchangedOriginalStreams:5,
    whiteTexel:[4,4],atlasWidth:W,atlasHeight:H,decodedBaseBytes:W*H*4,unchangedDraws:true,grainUvVertices:edits.reduce((n,r)=>n+r.end-r.start,0)}};
}
module.exports={generate,parse,previous,ranges,white};
if(require.main===module){
  const {out,stats}=generate(fs.readFileSync(previous)),write=(f,b)=>fs.writeFileSync(path.join(__dirname,f),b,{flag:'wx'});
  write('fractured-king.glb',out);write('grain-audit.json',JSON.stringify(stats,null,2)+'\n');console.log(JSON.stringify(stats));
}

'use strict';
// Status 243. Puts each new frame beside the Status 242 frame: repaired left, cant candidate right. Nothing is drawn across them.
// The left half is the Status 242 frame as it lies (lossless), not rendered again.
// Also one native cut of the aisle view, hand and neighbourhood only, from the same two frames, not enlarged.
// Run once, after capture.cjs: node compose.cjs
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const sha=b=>createHash('sha256').update(b).digest('hex'),vips=(...a)=>execFileSync('vips',a);
const media=path.join(__dirname,'media'),basis=path.join(__dirname,'../gallery-fist-repair-status242');
const record=path.join(__dirname,'comparisons.json');
if(fs.existsSync(record))throw Error('Use the comparisons that exist.');
const m=JSON.parse(fs.readFileSync(path.join(__dirname,'measurements.json'))),prior=JSON.parse(fs.readFileSync(path.join(basis,'measurements.json')));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'status243-'));
const save=(left,right,name)=>{vips('join',left,right,path.join(media,name)+'[Q=94,strip]','horizontal');const b=fs.readFileSync(path.join(media,name));return {name,bytes:b.length,sha256:sha(b)};};
const out=m.frames.map((f,i)=>{
  const earlier=path.join(basis,'media',f.earlierPicture),fresh=path.join(media,f.name);
  assert.equal(sha(fs.readFileSync(fresh)),f.sha256);assert.equal(sha(fs.readFileSync(earlier)),f.earlierPictureSha256);
  const left=path.join(tmp,'left-'+i+'.png'),right=path.join(tmp,'right-'+i+'.png');
  vips('extract_band',earlier,left,'0','--n','3');vips('extract_band',fresh,right,'0','--n','3');
  const label=f.name.split(' - ')[3];
  const full=save(left,right,'Desert Tomb Expedition - Status 243 - Gallery - '+label+' - 1920x540.jpg');
  // Both frames are lossless, so every cell can be compared exactly. The area the under arm covers in either frame is set apart.
  const raw=k=>{const p=path.join(tmp,k+i+'.raw');vips('rawsave',k==='a'?left:right,p);const b=fs.readFileSync(p);assert.equal(b.length,960*540*3);return b;};
  const a=raw('a'),b=raw('b'),p0=prior.frames[i].underArmProjectedBounds,p1=f.underArmProjectedBounds;
  const box=[Math.floor(Math.min(p0[0],p1[0]))-2,Math.floor(Math.min(p0[1],p1[1]))-2,Math.ceil(Math.max(p0[2],p1[2]))+2,Math.ceil(Math.max(p0[3],p1[3]))+2];
  const inside={cells:0,differing:0,by8OrMore:0},outside={cells:0,differing:0,by8OrMore:0,largest:0};let span=[960,540,-1,-1];
  for(let y=0;y<540;y++)for(let x=0;x<960;x++){const k=(y*960+x)*3,d=Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]));
    const g=x>=box[0]&&x<=box[2]&&y>=box[1]&&y<=box[3]?inside:outside;g.cells++;if(d){g.differing++;span=[Math.min(span[0],x),Math.min(span[1],y),Math.max(span[2],x),Math.max(span[3],y)];}if(d>=8)g.by8OrMore++;if(g===outside)g.largest=Math.max(g.largest,d);}
  const r={full,left:{from:'reports/escape/gallery-fist-repair-status242/media/'+f.earlierPicture,sha256:f.earlierPictureSha256,bytes:fs.statSync(earlier).size,renderedAgain:false},
    right:{from:'media/'+f.name,sha256:f.sha256,bytes:f.bytes},underArmAreaInEitherFrame:box,
    cantAgainstRepair:{insideUnderArmArea:inside,outsideUnderArmArea:outside,differingCellsSpanInclusive:span[2]<0?null:span}};
  if(i===0){ // the aisle: hand and neighbourhood, native cells, not enlarged
    const cut=[356,180,240,180],cl=path.join(tmp,'cl.png'),cr=path.join(tmp,'cr.png');
    vips('extract_area',left,cl,...cut.map(String));vips('extract_area',right,cr,...cut.map(String));
    r.nativeCut={...save(cl,cr,'Desert Tomb Expedition - Status 243 - Gallery - '+label+' - Hand Detail - 480x180.jpg'),areaInEachFrame:cut,enlarged:false};
  }
  return r;
});
fs.rmSync(tmp,{recursive:true});
fs.writeFileSync(record,JSON.stringify({comparisons:out,marks:'none: no caption, line, grid or number is drawn on any picture',jpegQuality:94},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(out.map(o=>[o.full,o.nativeCut||null,o.cantAgainstRepair]),null,1));

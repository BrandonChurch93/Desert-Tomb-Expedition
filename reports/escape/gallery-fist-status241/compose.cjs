'use strict';
// Status 241. Puts each new frame beside the Status 240 picture: earlier left, new right. Nothing is drawn across them.
// The left half is the right half of the Status 240 comparison as it lies (a JPEG), cut out and not rendered again.
// Run once, after capture.cjs: node compose.cjs
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const sha=b=>createHash('sha256').update(b).digest('hex'),vips=(...a)=>execFileSync('vips',a);
const media=path.join(__dirname,'media'),basis=path.join(__dirname,'../gallery-forearm-status240/media');
const record=path.join(__dirname,'comparisons.json');
if(fs.existsSync(record))throw Error('Use the comparisons that exist.');
const m=JSON.parse(fs.readFileSync(path.join(__dirname,'measurements.json')));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'status241-'));
const out=m.frames.map((f,i)=>{
  const earlier=path.join(basis,f.earlierPicture),fresh=path.join(media,f.name);
  assert.equal(sha(fs.readFileSync(fresh)),f.sha256);
  const left=path.join(tmp,'left-'+i+'.png'),right=path.join(tmp,'right-'+i+'.png');
  vips('extract_area',earlier,left,'960','0','960','540');vips('extract_band',fresh,right,'0','--n','3');
  const name='Desert Tomb Expedition - Work in Progress '+(3967+i)+' - Gallery - '+f.name.split(' - ')[3]+' - 1920x540.jpg';
  vips('join',left,right,path.join(media,name)+'[Q=94,strip]','horizontal');
  // How far the new frame is from the earlier picture, inside and outside the part of the picture the under arm covers.
  // The earlier picture is a JPEG, so a small difference everywhere is expected and says nothing.
  const raw=k=>{const p=path.join(tmp,k+i+'.raw');vips('rawsave',k==='a'?left:right,p);const b=fs.readFileSync(p);assert.equal(b.length,960*540*3);return b;};
  const a=raw('a'),b=raw('b'),box=f.underArmProjectedBounds.map((v,k)=>k<2?Math.floor(v)-2:Math.ceil(v)+2);
  let inside={pixels:0,sum:0,atLeast24:0},outside={pixels:0,sum:0,atLeast24:0,most:0};
  for(let y=0;y<540;y++)for(let x=0;x<960;x++){const k=(y*960+x)*3;const d=Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]));
    const g=x>=box[0]&&x<=box[2]&&y>=box[1]&&y<=box[3]?inside:outside;g.pixels++;g.sum+=d;if(d>=24)g.atLeast24++;if(g===outside)g.most=Math.max(g.most,d);}
  const mean=g=>({pixels:g.pixels,meanMaximumChannelDifference:g.sum/g.pixels,differingBy24OrMore:g.atLeast24,...(g.most===undefined?{}:{largest:g.most})});
  const bytes=fs.readFileSync(path.join(media,name));
  return {name,bytes:bytes.length,sha256:sha(bytes),left:{from:'reports/escape/gallery-forearm-status240/media/'+f.earlierPicture,sha256:sha(fs.readFileSync(earlier)),
    bytes:fs.statSync(earlier).size,area:[960,0,960,540],renderedAgain:false},right:{from:'media/'+f.name,sha256:f.sha256,bytes:f.bytes},
    underArmAreaInPicture:box,newAgainstEarlier:{insideUnderArmArea:mean(inside),outsideUnderArmArea:mean(outside)}};
});
fs.rmSync(tmp,{recursive:true});
fs.writeFileSync(record,JSON.stringify({comparisons:out,marks:'none: no caption, line, grid or number is drawn on any picture',jpegQuality:94},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(out.map(o=>[o.name,o.bytes,o.sha256,o.newAgainstEarlier])));

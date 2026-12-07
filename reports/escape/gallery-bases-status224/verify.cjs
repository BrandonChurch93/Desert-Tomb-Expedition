// Verify the files a viewer actually receives. Does not launch a renderer,
// fetch assets or write anything. Usage: node verify.cjs [report-directory].
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]||__dirname);
const m=JSON.parse(fs.readFileSync(path.join(root,'measurements.json'),'utf8'));
const expected=[[1620,246],[1620,246],[864,486],[1440,270]];
assert.equal(m.files.length,4);assert.deepEqual(m.faults,[]);assert.equal(m.samples.length,96);
const changed=(a,b)=>{assert.equal(a.length,b.length);let over2=0,peak=0;for(let i=0;i<a.length;i+=3){
  const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
  if(d>2)over2++;peak=Math.max(peak,d);}return {over2,peak};};
const raw=(file,filter)=>execFileSync('ffmpeg',['-v','error','-threads','1','-i',file,...(filter?['-vf',filter]:[]),'-fps_mode','passthrough','-threads','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:24*1024*1024});
const panels=(buf,w,h)=>Array.from({length:3},(_,j)=>{const a=Buffer.alloc(w*h);for(let y=0;y<h;y++)
  buf.copy(a,y*w,(3*y+j)*w,(3*y+j+1)*w);return a;}); // w = bytes per panel row
let first;
for(const [i,entry] of m.files.entries()){
  const file=path.join(root,'media',entry.name),bytes=fs.readFileSync(file);
  assert.equal(bytes.length,entry.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_type,codec_name,width,height,nb_read_frames,avg_frame_rate,duration','-of','json',file],{encoding:'utf8'}));
  assert.equal(probe.streams.length,1);const s=probe.streams[0];assert.equal(s.codec_type,'video');
  assert.deepEqual([s.width,s.height],expected[i]);assert.equal(s.codec_name,['png','png','mjpeg','h264'][i]);
  if(i<2){
    const b=raw(file);assert.equal(b.length,s.width*s.height*3);const p=panels(b,540*3,246);
    const a=changed(p[0],p[2]),c=changed(p[1],p[2]);
    assert(a.over2>20&&c.over2>20,'Panels visually identical');const v=m.views[i];
    assert.equal(v.side,['left','right'][i]);assert.equal(v.repeatChanged,0);
    assert(v.provedLocal>60&&v.offBand<10&&v.plinthVisible>400,'Missing bank or stone');
    if(first)assert(changed(first,p[0]).over2>10000,'Duplicate side');else first=p[0];
    console.log(v.side+': delivered crop, changed pixels: installed to fine '+a.over2+', coarse to fine '+c.over2);
  }else if(i===3){
    assert.equal(Number(s.nb_read_frames),96);assert.equal(s.avg_frame_rate,'24/1');assert.equal(Number(s.duration),4);
    const b=raw(file,"select='eq(n,0)+eq(n,47)+eq(n,48)+eq(n,95)'"),stride=s.width*s.height*3;
    assert.equal(b.length,4*stride);
    for(let k=0;k<2;k++){
      const start=b.subarray(2*k*stride,(2*k+1)*stride),end=b.subarray((2*k+1)*stride,(2*k+2)*stride);
      const p=panels(start,480*3,270),q=panels(end,480*3,270),moves=p.map((x,j)=>changed(x,q[j]).over2);
      assert(moves.every(n=>n>500));const seg=m.samples.slice(k*48,k*48+48);
      assert(seg.every((f,j)=>f.frame===j&&f.side===['left','right'][k]));
      assert(seg.filter(f=>f.diff).every(f=>f.diff.over2>5));
      console.log(seg[0].side+': motion, changed pixels from first to last frame: '+moves.join(', '));
    }
    console.log('MP4: 1440 × 270, 96 decoded frames, 24 fps, 4.00 s, no audio.');
  }else console.log('Overview: JPEG, '+s.width+' × '+s.height+'.');
}

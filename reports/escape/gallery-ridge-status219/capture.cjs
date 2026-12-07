// Local, isolated visual check. Nothing here is used in the public game bundle.
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto'), assert=require('node:assert/strict');
const {run}=require('../gallery-contact-status216/capture.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.resolve(process.argv[2]||__dirname);
const work=path.join(root,'out/work/status219'),base='15d71c040e9d823976a384616fd6f2331eef6bfd';
const expected='4adf8ea3bfc6ecd05e334006baf4b40530cfb3a3b1eb8344fc63fea4f780395d';
const previous=execFileSync('git',['show',base+':src/world/escape/galleryDrifts.ts'],{cwd:root});
assert.equal(createHash('sha256').update(previous).digest('hex'),expected);
const kingDir=path.join(root,'src/world/gallery/kings');
const king=fs.readFileSync(path.join(kingDir,'loader.ts'),'utf8')+`
export async function loadEighthLeft(){
  const spec=IN_WORK_KINGS.find(s=>s.id==='king4')!, slot=FAR_BAY_KING_CLONES.find(s=>s.id==='king4_left8')!;
  const primary=await loadSingleKing(spec,KINGS_BASE_URL,new GLTFLoader(),new THREE.TextureLoader());
  return buildFarBayKingClone(slot,primary);
}`;
const plugins=[{name:'matched-shaping-control-and-one-installed-statue',setup(b){
  b.onResolve({filter:/^fixture:(eighth-left|previous-ridge)$/},a=>({path:a.path,namespace:'ridge'}));
  b.onLoad({filter:/.*/,namespace:'ridge'},a=>a.path.endsWith('left')?{contents:king,loader:'ts',resolveDir:kingDir}:
    {contents:previous.toString(),loader:'ts',resolveDir:path.join(root,'src/world/escape')});
}}];
const assetPattern=/^\/assets\/(?:gallery\/(?:architecture|kings\/king4)\/[\w./-]+|escape\/(?:sand_mounds\.glb|maps\/sand_mounds_(?:albedo|normal|orm)\.png))$/;
const title=(i,what,size,ext)=>'Desert Tomb Expedition - Work in Progress '+i+' - Gallery - '+what+' - '+size+'.'+ext;
const names=[title(3893,'Sand Crest Before and After','1920x540','jpg'),title(3894,'Passing the Ridge on Foot','768x432','jpg'),
  title(3895,'Eighth King in the Players Torchlight','768x432','jpg'),title(3896,'Walking from the Ridge to the Eighth King','768x432','mp4')];
const bytes=url=>Buffer.from(url.slice(url.indexOf(',')+1),'base64');
async function capture({page,rig,faults,dest}){
  assert.equal(rig.kingId,'king4_left8');assert.equal(rig.eyeHeightM,1.65);assert.equal(rig.walkMps,1.3);
  const media=path.join(dest,'media'),pair=await page.evaluate(()=>window.pair());
  const {jpeg,...pairState}=pair;
  assert.deepEqual(pairState.records[0].matrix,pairState.records[1].matrix);
  fs.writeFileSync(path.join(media,names[0]),bytes(jpeg));
  const fps=24,count=157,trace=[],images=[];let mx=770,my=372,turnX=0,turnY=0;
  await page.mouse.move(mx,my);await page.keyboard.down('KeyW');
  for(let i=0;i<count;i++){
    // Advance a whole number of the game's 60 Hz ticks per sample (alternating 2/3).
    // Four seconds straight; then a left/up mouse drag during the last stride. Hold to see the face.
    if(i===96)await page.mouse.down();
    if(i>=96&&i<=131){
      const t=(i-95)/36, ease=t*t*(3-2*t),x=Math.round(467*ease),y=Math.round(227*ease);
      mx-=x-turnX;my-=y-turnY;turnX=x;turnY=y;
      await page.mouse.move(mx,my);
    }
    if(i===119)await page.keyboard.up('KeyW');
    if(i===132)await page.mouse.up();
    const ticks=Math.round(i*60/fps)-Math.round(Math.max(0,i-1)*60/fps);
    const {jpeg,...sample}=await page.evaluate(n=>window.walkFrame(n),ticks);
    const data=bytes(jpeg);images.push(data);trace.push(sample);
    if(i===19)fs.writeFileSync(path.join(media,names[1]),data);
    if(i===142)fs.writeFileSync(path.join(media,names[2]),data);
  }
  const events=await page.evaluate(()=>window.walkEvents()),last=trace.at(-1);
  assert(events.some(e=>e.key==='KeyW'&&e.trusted)&&events.some(e=>e.type==='drag'));
  assert(!events.some(e=>['use','drop'].includes(e.type)));
  const pathM=trace.slice(1).reduce((sum,q,i)=>sum+Math.hypot(q.eye[0]-trace[i].eye[0],q.eye[2]-trace[i].eye[2]),0);
  const movingTicks=trace.slice(1).reduce((s,q,i)=>s+(q.input.forward?q.tick-trace[i].tick:0),0);
  assert(trace.every(q=>q.area==='7'&&q.setbacks===0&&!q.input.run&&Number.isInteger(q.ground.instance)));
  assert(Math.abs(pathM-movingTicks*1.3/60)<.015,'Walk did not cover the full regular-speed distance: '+pathM);
  assert(last.yaw>.9&&last.pitch>.13&&Math.max(...last.kingNdc.slice(0,2).map(Math.abs))<.65,'Not looking toward the target king');
  assert.equal(faults.length,0,faults.join('\n'));
  execFileSync('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-an','-c:v','libx264','-preset','fast','-crf','18','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',path.join(media,names[3])],
    {input:Buffer.concat(images),maxBuffer:1024*1024});
  fs.writeFileSync(path.join(dest,'input-trace.json'),JSON.stringify({base,previousSha256:expected,rig,pair:pairState,fps,count,pathM,movingTicks,
    images:names,lighting:{pair:'fixed inspection lamps',walk:'only the production camera-relative torch; no room fire sheets lit, reflection capture or visible hand prop'},
    limits:'Seeded gallery bay, fixed sand growth, other kings, scorpion, roof and effects omitted; no claim about complete route or headset rate.',
    events,samples:trace},null,2)+'\n');
  console.log(JSON.stringify({frames:count,pathM,movingTicks,kingNdc:last.kingNdc,profiles:rig.profiles,changed:pairState.changed,over2:pairState.deltaOver2,names}));
}
run({entry:path.join(__dirname,'scene.js'),dest,work,assetPattern,plugins},capture).catch(e=>{console.error(e);process.exitCode=1;});

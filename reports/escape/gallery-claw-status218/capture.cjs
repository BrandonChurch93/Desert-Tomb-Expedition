// A continuous, fixed-time desktop mouse turn. Frames come from the advancing
// simulation, not interpolated screenshots. Stills are sampled from the same run.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {createHash} = require('node:crypto'), {execFileSync} = require('node:child_process');
const {run} = require('../gallery-contact-status216/capture.cjs');
const dest = path.resolve(process.argv[2] || __dirname);
const work = path.resolve(process.env.CAPTURE_WORK || path.join(__dirname,'../../../out/work/status218'));
const jpg = s => Buffer.from(s.split(',')[1], 'base64');
const hashFile = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const prefix = 'Desert Tomb Expedition - Work in Progress ';
const hz = 60, fps = 30, stride = hz/fps;

run({dest,work,entry:path.join(__dirname,'gallery.js')}, async ({page,rig,faults}) => {
  const out = path.join(dest,'media'), frames = fs.mkdtempSync(path.join(work,'frames-'));
  const tick = n => page.evaluate(n=>window.tick(n),n), pics=[], motion=[], inputs=[], swings=[];
  const pair = (s,f) => page.evaluate(([s,f])=>window.clawPair(s,f),[s,f]);
  async function still(id,title) {
    const result = await pair(title,true);
    const name = prefix+id+' - Gallery - '+title+' - 1920x540.jpg';
    const file = path.join(out,name);
    fs.writeFileSync(file,jpg(result.jpeg),{flag:'wx'});
    pics.push({name,state:result.state,pixels:result.pixels,claws:result.claws,sha256:hashFile(file)});
    console.log('still',id,'tick',result.state.tick,'changed pixels',result.pixels.changed);
    return result.state;
  }
  async function sample() {
    const result = await pair('normal-speed mouse turn',false), s = result.state;
    if (motion.length) assert.equal(s.tick-motion.at(-1).tick,stride,'Discontinuous movie');
    const file=path.join(frames,String(motion.length).padStart(4,'0')+'.jpg');
    fs.writeFileSync(file,jpg(result.jpeg),{flag:'wx'});
    motion.push({tick:s.tick,eye:s.eye,yaw:s.yaw,pitch:s.pitch,torch:s.torchPosition,light:s.torchIntensity,
      bar:s.cameraLocalBar,drawParent:s.drawParent,rightGrip:s.rightGrip,restored:s.restored,
      hits:s.hits,creatureAction:s.creature.action,matched:true});
  }
  async function walk(key,n){
    const before=await tick(0); await page.keyboard.down(key);
    const after=await tick(n); await page.keyboard.up(key);
    inputs.push({key,n,from:before.walker,to:after.walker,start:before.tick,end:after.tick}); return after;
  }
  async function drag(dx,dy,n=0){
    const before=await tick(0);
    await page.evaluate(async()=>{if(document.pointerLockElement) await new Promise(ok=>{
      document.addEventListener('pointerlockchange',ok,{once:true});document.exitPointerLock();
    });});
    const x=dx<0?850:150,y=260;
    await page.mouse.move(x,y); await page.mouse.down();
    const steps=n||6;
    for(let i=1;i<=steps;i++){
      const a=i/steps, eased=n?a*a*(3-2*a):a;
      await page.mouse.move(x+Math.round(dx*eased), y+Math.round(dy*eased));
      if(n){await tick(stride);await sample();}
    }
    await page.mouse.up();const after=await tick(0);
    assert.equal(after.actions,before.actions,'Mouse look used the tool');
    inputs.push({drag:[dx,dy],start:before.tick,end:after.tick,startYaw:before.yaw,endYaw:after.yaw});return after;
  }
  const click=async()=>{await page.mouse.down();await page.mouse.up();};
  async function strike(film=false,front=false){
    const before=await tick(0);await click();const started=await tick(0);
    assert.equal(started.actions,before.actions+1);assert.equal(started.hits,before.hits);
    const step=film?stride:(front?16:46);
    let now=started;
    for(let n=0;n<46;n+=step){
      now=await tick(Math.min(step,46-n));if(film)await sample();
      if(front&&n===0)await still(3889,'Claws at First Contact');
    }
    assert(now.hits-before.hits<=1);
    swings.push({start:before.tick,end:now.tick,from:before.hits,to:now.hits,
      contact:now.hits>before.hits?now.contacts.at(-1):null});
    console.log('swing',before.tick,now.tick,now.hits,now.creature.action);return now;
  }
  await page.keyboard.press('KeyE');assert.equal((await tick(0)).inventory,'main_hand');
  await drag(3,16);await walk('KeyS',105);await click();
  const distant=await tick(42);assert.equal(distant.hits,0);
  await walk('KeyW',105);await walk('KeyD',58);await walk('KeyW',63);
  const front=await strike(false,true);assert.equal(front.hits,1);
  await walk('KeyD',82);await walk('KeyW',46);
  await sample();const oblique=await drag(-406,-1,24);
  assert(Math.abs(oblique.yaw-motion[0].yaw)>.95);
  await still(3890,'Claw Beside the Pry Bar');
  let now=oblique;
  for(let i=0;i<3 && !now.defeated;i++)now=await strike(true);
  // If advancing during the turn changed the contact outcome, use ordinary
  // controls to reacquire the creature; never assign a hit or a pose.
  if(!now.defeated){
    await walk('KeyW',12);
    for(let i=0;i<8 && !now.defeated;i++)now=await strike();
  }
  assert(now.defeated && now.contacts.length===now.required,'No ordinary-input fall');
  await walk('KeyS',55);await drag(0,-43);await tick(240);
  const fallen=await still(3891,'Claws and Rear Legs after the Fall');
  assert.equal(fallen.creature.action,'fall');
  const reach=await page.evaluate(()=>[0.12,0.26,0.60].map(t=>window.measureReach(t)));
  assert(reach.every(r=>r.originalRigRestored && r.barDelta<1e-9));
  const trace=await page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  assert.equal(trace.actions[0].action,'pickup');assert.deepEqual(faults,[]);
  const name=prefix+'3892 - Gallery - Turning Past the Claw in Torchlight - 1280x360.mp4';
  const movie=path.join(out,name);
  execFileSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-n','-framerate',String(fps),
    '-i',path.join(frames,'%04d.jpg'),'-an','-c:v','libx264','-preset','veryfast','-crf','18',
    '-pix_fmt','yuv420p','-threads','2','-movflags','+faststart',movie]);
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',movie],{encoding:'utf8'}));
  assert.equal(probe.streams.length,1); const video=probe.streams[0];
  assert.equal(Number(video.nb_frames),motion.length);assert.equal(video.avg_frame_rate,fps+'/1');
  fs.writeFileSync(path.join(dest,'input-trace.json'),JSON.stringify({scope:'One staged bay; carried light is enabled for the draw, not ignited at camp. Actual E, WASD, mouse drag and deliberate swings. No film hand mount or headset.',
    layout:'Earlier claw finish at left, revised at right. Draws match on all non-image frame fields, including every detailed joint, the held bar and hand, and the one light. Stills use 960 by 540 per eye view; clip uses 640 by 360 per view.',
    pixels:'Statistics over changed pre-JPEG framebuffer pixels only. Hot = red channel at least 245; mean = weighted display luma on the 0–255 scale.',
    rig,distantHits:distant.hits,inputs,swings,contacts:now.contacts,pics,reach,trace,faults,
    movie:{name,sha256:hashFile(movie),fps,hz,stride,frames:motion.length,seconds:Number(video.duration),samples:motion}
  },null,2)+'\n',{flag:'wx'});
  console.log('movie',motion.length,video.duration,'contacts',now.contacts,'faults',faults);
}).catch(e=>{console.error(e);process.exitCode=1;});

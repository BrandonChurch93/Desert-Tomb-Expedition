// A single seeded bay; player input is real. Only the material is switched and restored per tick.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {run} = require('../gallery-contact-status216/capture.cjs');
const dest=path.resolve(process.argv[2] || __dirname);
const work=path.resolve(__dirname,'../../../out/work/status217');
const hash=b=>createHash('sha256').update(b).digest('hex');
const decode=s=>Buffer.from(s.split(',')[1],'base64');
const xz=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const oldTrace=JSON.parse(fs.readFileSync(path.join(__dirname,'../gallery-contact-status216/input-trace.json')));

run({dest,work,entry:path.join(__dirname,'gallery.js')},async({page,rig,faults})=>{
  const inputs=[],pics=[],images=[],swings=[];
  const tick=n=>page.evaluate(n=>window.tick(n),n);
  async function walk(key,n) {
    const before=await tick(0);await page.keyboard.down(key);
    const after=await tick(n);await page.keyboard.up(key);
    inputs.push({key,n,start:before.tick,end:after.tick,from:before.walker,to:after.walker});return after;
  }
  async function drag(x,y,toX,toY){
    const before=await tick(0);
    // Return to drag-to-look if a prior intentional click took pointer lock.
    await page.evaluate(async()=>{if(document.pointerLockElement){await new Promise(resolve=>{
      document.addEventListener('pointerlockchange',resolve,{once:true});document.exitPointerLock();});}});
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(toX,toY,{steps:6});await page.mouse.up();
    const after=await tick(0);assert.equal(after.actions,before.actions,'A look drag became a use');
    inputs.push({input:'drag',dx:toX-x,dy:toY-y,tick:before.tick,yaw:after.yaw,pitch:after.pitch});
    return after;
  }
  async function face(yaw,pitch){
    let s=await tick(0);
    for(let i=0;i<4;i++){
      const dx=Math.round((s.yaw-yaw)/.0025),dy=Math.round((s.pitch-pitch)/.0025);
      if(Math.abs(dx)<=1 && Math.abs(dy)<=1)break;
      const x=dx>0?85:875, y=dy>0?80:460;
      s=await drag(x,y,x+Math.max(-760,Math.min(760,dx)),y+Math.max(-340,Math.min(340,dy)));
    }
    assert(Math.abs(s.yaw-yaw)<.007 && Math.abs(s.pitch-pitch)<.007,'Mouse did not reach the requested view');
    return s;
  }
  async function faceShell(height=.4) {
    const s=await tick(0),c=s.creature.position;
    return face(Math.atan2(s.walker[0]-c[0],s.walker[2]-c[2]),
      Math.atan2(c[1]+height-s.walker[1]-rig.eyeHeightM,xz(s.walker,c)));
  }
  async function capture(stage,label) {
    const {left,right,plate,width,height,pixelCheck}=await page.evaluate(v=>window.shellPair(v),stage);
    const {jpeg:oldJ,...oldState}=left,{jpeg:newJ,...newState}=right;
    assert.deepEqual(oldState,newState,'Anything other than finish changed: '+stage);
    assert.deepEqual(right.lights,['phase3_carried_torch_light']);
    assert.equal(right.inventory,'main_hand');assert(right.restored);assert(right.torchIntensity>0);
    assert.equal(Object.keys(right.jointMatrices).length,rig.creatureMeshes);
    const oldHash=hash(decode(oldJ)),newHash=hash(decode(newJ));assert.notEqual(oldHash,newHash);
    const name='Desert Tomb Expedition - Work in Progress '+(3885+pics.length)+' - Gallery - '+label+' - '+width+'x'+height+'.jpg';
    pics.push({name,width,height,state:newState,oldHash,newHash,pixelCheck});images.push(decode(plate));
    console.log('matched',stage,newState.tick,newState.eye,newState.yaw,pixelCheck);
    return right;
  }
  // mouse.down/up at the current position does not introduce unrequested camera motion under lock.
  async function click(){await page.mouse.down();await page.mouse.up();}
  async function strike(captureDrive=false){
    const before=await tick(0);await click();const at=await tick(0);
    assert.equal(at.actions,before.actions+1);assert.equal(at.hits,before.hits);
    const reach=await tick(16);
    if(captureDrive) {assert.equal(reach.hits,before.hits+1);await capture('front contact','Pry Bar at First Contact');}
    const after=await tick(30);assert(after.hits-before.hits<=1);
    swings.push({start:before.tick,end:after.tick,walker:before.walker,yaw:before.yaw,pitch:before.pitch,
      hitsBefore:before.hits,hitsAfter:after.hits,contact:after.hits>before.hits?after.contacts.at(-1):null});
    return after;
  }
  await page.keyboard.press('KeyE');assert.equal((await tick(0)).inventory,'main_hand');
  await drag(420,245,423,261);await walk('KeyS',105);await click();assert.equal((await tick(42)).hits,0);
  await walk('KeyW',105);await walk('KeyD',58);await walk('KeyW',63);
  const front=await capture('front approach','Facing the Scorpion');
  const previous=oldTrace.pics[0];for(const k of ['tick','eye','yaw','pitch','torchPosition','torchIntensity','jointMatrices','cameraLocalBar'])
    assert.deepEqual(front[k],previous[k],'Not the previous front position: '+k);
  await strike(true);
  await walk('KeyD',82);await walk('KeyW',46);await faceShell(.46);
  const side=await capture('oblique approach','Approaching from the Side');
  assert(xz(side.eye,front.eye)>1.5 && Math.abs(side.yaw-front.yaw)>.65 && !side.defeated);
  let s=side;
  // Approach and aim from the side to find real surface contact. Never set the creature state.
  for(let group=0;group<3 && !s.defeated;group++){
    if(group){await walk('KeyW',group===1?17:10);await faceShell(group===1?.33:.22);}
    for(let attempt=0;attempt<4 && !s.defeated;attempt++)s=await strike();
  }
  if(!s.defeated){
    // Reacquire the proven front angle by walking to it, not by assigning the walker coordinates.
    const target=front.eye;
    await face(Math.atan2(s.walker[0]-target[0],s.walker[2]-target[2]),front.pitch);
    await walk('KeyW',Math.round(xz(s.walker,target)*60/1.3));await face(front.yaw,front.pitch);
    for(let i=0;i<16&&!s.defeated;i++)s=await strike();
  }
  assert(s.defeated && s.hits===s.required && s.contacts.length===s.required,'No input-driven fall');
  await walk('KeyS',55);await faceShell(.26);await tick(240);
  const fall=await capture('settled fall','Fallen Shell in Torchlight');
  assert.equal(fall.creature.action,'fall');assert(fall.tick-s.contacts.at(-1).tick>=240);
  const trace=await page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  assert(trace.scorpionDefeated && trace.actions[0].action==='pickup');
  assert(trace.actions.slice(1).every(a=>a.action==='swing_prybar' && a.hitDelta===0));
  assert.deepEqual(faults,[]);
  for(let i=0;i<pics.length;i++){const f=path.join(dest,'media',pics[i].name);fs.writeFileSync(f,images[i],{flag:'wx'});
    pics[i].sha256=hash(fs.readFileSync(f));}
  fs.writeFileSync(path.join(dest,'input-trace.json'),JSON.stringify({
    scope:'One staged bay, real desktop inputs and geometry contact. Carried light isolated and enabled for the draw; no camp ignition, left-hand carry, whole-route or headset claim.',
    arrangement:'Unmarked render pairs: previous material at left, current at right. Same tick, eye, joints, hit state, bar and sole light. Bright and dark counts apply only to pixels changed between linear reads of the displayed 8-bit framebuffer (red >=245; weighted display luma <18).',
    rig,frontOldJpegMatches216:pics[0].oldHash===previous.sha256,inputs,swings,trace,pics,faults
  },null,2)+'\n',{flag:'wx'});
  console.log('defeat',JSON.stringify({contacts:s.contacts,swings:swings.length,sideDistance:xz(side.eye,front.eye),faults}));
}).catch(e=>{console.error(e);process.exitCode=1;});

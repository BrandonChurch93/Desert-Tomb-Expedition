// node desktop.cjs PROJECT_OR_FIXTURE OUTPUT.json; the report's saved waypoints supply steering targets only.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]),output=process.argv[3],fromRoot=k=>require(require.resolve(k,{paths:[root]}));
async function main(){
  const bundle=await fromRoot('esbuild').build({stdin:{contents:fs.readFileSync(path.join(__dirname,'desktop-entry.ts'),'utf8'),resolveDir:root,loader:'ts'},bundle:true,platform:'browser',format:'esm',loader:{'.woff2':'dataurl'},write:false});
  const b=await fromRoot('playwright-core').chromium.launch({headless:true,executablePath:process.env.CHROME||'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disk-cache-size=1048576']});
  const log=[],errors=[],route=JSON.parse(fs.readFileSync(path.join(__dirname,'route.json'))).log.filter(row=>row.event==='reached').map(row=>row.target);
  let s,start,stopped;
  try{
    const page=await b.newPage({viewport:{width:2800,height:1600}});page.on('pageerror',e=>errors.push(e.message));
    await page.setContent('<!doctype html><title>Isolated input check</title><style>*{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>');
    await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});await page.waitForFunction(()=>!!window.inputCheck,null,{timeout:12000});const points=await page.evaluate(()=>window.inputCheck.points);
    const {hz,speed}=await page.evaluate(()=>({hz:window.inputCheck.hz,speed:window.inputCheck.speed}));
    const advance=async n=>s=await page.evaluate(t=>window.inputCheck.advance(t),n);
    const snapshot=async()=>s=await page.evaluate(()=>window.inputCheck.snapshot());
    await snapshot();
    const look=async(yaw,pitch=0)=>{
      const dx=Math.round(-Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw))/.0025),dy=Math.round(-(pitch-s.pitch)/.0025);
      if(!dx&&!dy)return; const cx=1400,cy=800,count=s.actions.length;
      await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+12,cy);
      await page.mouse.move(cx+dx,cy+dy);await page.mouse.up();await advance(0);
      if(s.actions.length!==count)throw Error('Mouse drag triggered an interaction');
    };
    const go=async(x,z,key='w')=>{
      // Translate actual keyboard intent to its heading. No click, teleport, or direct pose write.
      for(let j=0;j<8;j++){const a=s.x-x,c=s.z-z,dist=Math.hypot(a,c);if(dist<.023)break;
        const heading=Math.atan2(a,c)+({w:0,s:Math.PI,a:-Math.PI/2,d:Math.PI/2}[key]||0);
        await look(heading);const before=[s.x,s.z];
        await page.keyboard.down(key);await advance(Math.min(hz*8,Math.max(1,Math.round(dist*hz/speed))));await page.keyboard.up(key);
        if(s.setbacks||Math.hypot(before[0]-s.x,before[1]-s.z)<.001)break;
      }
      if(Math.hypot(x-s.x,z-s.z)>.028||s.setbacks)throw Error('Stopped short of '+JSON.stringify([x,z]));
    };
    const aim=async p=>look(Math.atan2(s.x-p[0],s.z-p[2]),Math.atan2(p[1]-s.eye,Math.hypot(p[0]-s.x,p[2]-s.z)));
    const use=async(expected,key='e')=>{const count=s.actions.length;await page.keyboard.press(key);await snapshot();
      if(s.actions.length!==count+1||s.actions.at(-1)!==expected)throw Error('Expected '+expected+', got '+s.actions.at(-1));
      log.push({action:expected,tick:s.tick,x:s.x,z:s.z,mask:s.mask});};
    await go(0,-105.39);await aim(points.fire);await use('light_burial_oil');
    await go(0,-108.42);await aim(points.lock);await use('unlock_sarcophagus');
    await go(-1.30,-108.42,'a');await go(-1.30,-110.25);await aim(points.lid);await use('free_burial_hands');await use('push_sarcophagus_lid');
    await go(-1.30,-111.15);await aim(points.mask);await use('burial_blocked');await advance(hz*6);await use('lift_mask');
    await go(-1.30,-109.90,'s');await look(Math.PI*.97,-.16);await use('drop','q');await aim(s.maskAt);await use('pickup');
    start=s.distance;
    for(const [i,[x,z]] of route.entries()){await go(x,z,i===1?'d':'w');log.push({target:[x,z],tick:s.tick,x:s.x,z:s.z,area:s.area,mask:s.mask});}
    if(s.area!=='6'||s.mask!=='main_hand'||s.setbacks||s.escapeStarts!==1||s.scorpionDefeated||!s.scorpionActive||!s.fallenKingActive||errors.length)throw Error('Final state mismatch');
  }catch(e){stopped=e.message;}finally{await b.close();}
  const result={scope:'Trusted Chromium keyboard and mouse events bound to production desktop controls. Isolated interaction fixture, fixed ticks. One staged burial entry: holstered key, lit torch and pry bar. No renderer, real-time loop, camp or full escape.',outcome:stopped||'reached the key room',distanceAfterRecoveryM:start===undefined?null:s.distance-start,final:s,errors,log};
  fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(result.outcome,JSON.stringify(s),result.distanceAfterRecoveryM);if(stopped)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});

// Round 19, git-ignored. The key room through the gameplay mechanism: the engine's own autopilot walks the full
// route (buildFullRouteScript) tick by tick; nothing is set by hand. At named moments the standing cameras
// (keyroom.fit, keyroom.test) are put in place by the page's setCamera and the state is drawn as it stands.
// usage: node play.mjs --tier preview|film --size 1360x765 --poses rest,shut,jam0,open --cams fit,test --tag r19p
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { openSession, writePng, args, parseSize, nowS } from '../../../tools/lib/session.mjs';
import { OUT } from '../../../tools/lib/record.mjs';
const a = args();
const tier = a.tier || 'preview';
const want = new Set(String(a.poses || 'rest,shut,jam0,open').split(','));
const cams = String(a.cams || 'fit,test').split(',');
const tag = a.tag || 'r19p';
const CAM = {
  fit: { p: [0.307, -1.85, -65.683], lookAt: [-0.824, -1.85, -69.52], vfovDeg: 71.06 },
  test: { p: [-0.081, -1.973, -65.749], lookAt: [-2.651, -2.565, -75.395], vfovDeg: 48.59 },
};
const s = await openSession({ tier, scene: 'blockout', quiet: true });
const log = [];
const say = (t) => { console.log(t); log.push(t); };
try {
  const size = parseSize(a.size, { width: 1360, height: 765 });
  await s.call('setFormat', size.width, size.height);
  const st = async () => { const x = await s.call('state'); return x; };
  const shot = async (pose) => {
    const x = await st(); const m = x.mechanisms;
    say(`POSE ${pose} tick ${x.tick} area ${x.areaId} walker ${[x.walker.x, x.walker.y, x.walker.z].map((v) => v.toFixed(3)).join(', ')} keyTaken ${m.keyTaken} trap ${m.keyRoomTrapActive} jammed ${m.keyRoomGearsJammed} lockedOpen ${m.keyRoomDoorsLockedOpen} doorProgress ${m.keyRoomDoorDropProgress.toFixed(4)} ceilingDrop ${m.keyRoomCeilingDropM.toFixed(4)} torches ${m.keyRoomWallTorchesLit}`);
    if (!want.has(pose)) return;
    for (const c of cams) {
      await s.call('setCamera', CAM[c].p, CAM[c].lookAt, CAM[c].vfovDeg);
      const t0 = nowS(); const r = await s.call('draw'); const px = await s.pixels();
      const file = join(OUT, 'stills', `keyroom_${tag}_${pose}_${c}.png`);
      const png = writePng(file, px);
      say(`  STILL ${file} ${px.width}x${px.height} ${tier} samples ${r.samples} ${(nowS() - t0).toFixed(1)} s sha256 ${png.fileSha256}`);
    }
  };
  let x = await st();
  say(`start tick ${x.tick} area ${x.areaId} code ${s.code}`);
  // walk until the key room's torches are lit
  let guard = 0;
  while (!(x.mechanisms.keyRoomWallTorchesLit[0] && x.mechanisms.keyRoomWallTorchesLit[1])) {
    await s.call('step', x.areaId === '6' || x.walker.z < -63 ? 1 : 30); x = await st();
    if (++guard > 200000) throw new Error('never reached the key room');
  }
  await shot('rest');
  while (!x.mechanisms.keyTaken) { await s.call('step', 1); x = await st(); }
  const takeTick = x.tick; say(`key taken at tick ${takeTick}`);
  let half = false; let halfAt = 0.5;
  while (x.mechanisms.keyRoomDoorDropProgress < 1) {
    await s.call('step', 1); x = await st();
    if (!half && x.mechanisms.keyRoomDoorDropProgress >= 0.5) { half = true; halfAt = x.mechanisms.keyRoomDoorDropProgress; await shot('half'); }
  }
  await shot('shut');
  let prev = x;
  while (!x.mechanisms.keyRoomGearsJammed) {
    prev = x; await s.call('step', 1); x = await st();
    if (x.tick - takeTick > 4000) throw new Error('never jammed');
    if (x.danger && x.setBack) say(`setback ${JSON.stringify(x.setBack)}`);
  }
  say(`jam at tick ${x.tick}, ${(x.tick - takeTick)} ticks after the key`);
  await shot('jam0');
  let flip = false; let reopen = false;
  while (x.mechanisms.keyRoomDoorDropProgress > 0) {
    await s.call('step', 1); x = await st();
    // the matched moment on the way up: the first tick at or under the travel the mid-close still was taken at
    if (!reopen && x.mechanisms.keyRoomDoorDropProgress <= halfAt) { reopen = true; await shot('reopen'); }
    if (!flip && x.mechanisms.keyRoomDoorDropProgress <= 0.35) { flip = true; await shot('flip'); }
  }
  await shot('open');
  say(`events tail: ${JSON.stringify((x.events || []).slice(-6))}`);
} finally { writeFileSync(join(OUT, 'keyroom_r19', `play_${tag}.log`), log.join('\n') + '\n'); await s.close(); }

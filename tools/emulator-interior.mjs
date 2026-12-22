// npm run emulator-interior: iwer 2.9.2 (metaQuest3) software-emulator proof for Ruling 538mi headset-session rows 1-3:
//   Row 1: Ordinary-play walk out of Dig Camp past the lowered Tomb Front door seal into interior rooms (Areas 3 & 4).
//   Row 2: Headset hand-driven interaction parity on interior room mechanisms & tool reach/drop/holster prompts (no E: prompts).
//   Row 3: Controller (sticks/squeeze/trigger) & tracked-hand (pinch) parity on the merged head.
// The emulator is never a real Quest 3 headset: real Quest 3 behavior remains UNKNOWN.
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, writeRecord, f3, emulatorVersion, RUN_SIZE, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const lines = [];
const checks = [];
const keep = lines.push.bind(lines);
lines.push = (line) => { process.stderr.write(`. ${String(line).slice(0, 150)}\n`); return keep(line); };
const check = (row, ok, name, detail) => {
  checks.push(ok);
  lines.push(`${row} | check ${ok ? 'pass' : 'FAIL'} | ${name} | ${detail}`);
};
const at = (p) => `x ${f3(p[0])} y ${f3(p[1])} z ${f3(p[2])}`;

const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);
const mech = () => e.page.evaluate(() => window.__DTE__.state().mechanisms);

async function reach(side, point) {
  const r = await e.report();
  await w.lookAt(point);
  await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(1);
  return far;
}

let failed = null;
try {
  lines.push(`Ruling 538mi headset-session proof (rows 1-3) in iwer ${emulatorVersion()}, profile metaQuest3, headless Chromium software WebGL, ${RUN_SIZE.width}x${RUN_SIZE.height}.`);
  lines.push('NOTE: iwer software emulator only; real Quest 3 headset behavior remains UNKNOWN.');

  let r = await e.enter();
  check('row1', r.presenting && r.inSession && r.eyes === 2 && r.tick === 0, 'enter WebXR session', `presenting ${r.presenting}, eyes ${r.eyes}, tick ${r.tick}`);

  // ---- Row 1: Ordinary-play walk in Dig Camp -> grab tools -> light torch -> walk out of Dig Camp -> open Tomb Front door seal -> walk into interior rooms ----
  await w.setHead([0, 1.6, 0], 0);
  await e.step(1);

  // Walk to open camp crate and grab prybar, disc, torch via controller squeeze
  const crateWalk = await w.walkTo([22.65, 54.1], { stop: 0.1, run: true, perFrame: 4 });
  r = await e.report();
  check('row1', crateWalk.left < 0.5, 'walk to camp crate by controller stick', `ticks ${crateWalk.ticks}, walker ${at([r.walker.x, r.walker.y, r.walker.z])}`);

  for (const id of ['prybar', 'disc']) {
    r = await e.report();
    const far = await reach('right', r.tools[id].position);
    const g = await w.grip('right', 1);
    r = await e.report();
    check('row2', far <= ARM_M && g.some((a) => a.action === 'pickup') && r.tools[id].location === 'main_hand', `controller grab ${id}`, `arm ${f3(far)} m, loc ${r.tools[id].location}`);
    const ride = [r.walker.x, r.walker.y + 0.9, r.walker.z];
    await reach('right', ride);
    const h = await w.grip('right', 0);
    r = await e.report();
    check('row2', h.some((a) => a.action === 'holster') && r.tools[id].location === 'rides_at', `controller holster ${id}`, `loc ${r.tools[id].location}`);
  }

  // Grab torch in left hand and keep holding it
  r = await e.report();
  const torchFar = await reach('left', r.tools.torch.position);
  const torchGrab = await w.grip('left', 1);
  r = await e.report();
  check('row2', torchFar <= ARM_M && torchGrab.some((a) => a.action === 'pickup') && r.tools.torch.location === 'other_hand', 'controller grab torch', `arm ${f3(torchFar)} m, loc ${r.tools.torch.location}`);

  // Walk to map table lamp and light torch with controller trigger
  await w.setHead([0, 1.6, 0]);
  await w.walkTo([24.8, 53.0], { stop: 0.3, run: true, perFrame: 4 });
  await reach('left', [25.6, -0.35, 52.8]);
  const lightAct = await w.use('left');
  r = await e.report();
  check('row1', lightAct.some((a) => a.action === 'light_torch') && r.tools.torch.lit === true, 'light torch at camp lamp via controller trigger', `lit ${r.tools.torch.lit}`);

  // Walk out of Dig Camp (routing around camp crates/table) along layout path to Tomb Front door seal
  await w.setHead([0, 1.6, 0]);
  const campToDoor = [
    [24.3, 53.3],
    [23.5, 50.5],
    [4.589, 28.553],
    [0, 22.0],
    [0, 10.0],
    [0, 7.0],
    [0.25, 1.3],
  ];
  let outTicks = 0;
  for (const pt of campToDoor) {
    outTicks += (await w.walkTo(pt, { stop: 0.35, run: true, perFrame: 4 })).ticks;
  }
  r = await e.report();
  check('row1', r.areaId === '2' && Math.hypot(r.walker.x - 0.25, r.walker.z - 1.3) < 0.7 && r.tools.torch.location === 'other_hand', 'ordinary-play walk out of Dig Camp to Tomb Front door seal', `ticks ${outTicks}, area ${r.areaId}, walker ${at([r.walker.x, r.walker.y, r.walker.z])}`);

  // Switch controller -> tracked hand while keeping lit torch held (Row 3 parity) and open door seal by tracked-hand pinch
  await w.setMode('hand', { left: true });
  r = await e.report();
  check('row3', r.tools.torch.location === 'other_hand' && r.tools.torch.lit === true, 'controller -> tracked-hand switch retains held lit torch', `loc ${r.tools.torch.location}, lit ${r.tools.torch.lit}`);

  await w.lookAt([0, 0.9, 0.32]);
  await w.hand('right', [0, 0.9, 0.5]);
  await e.step(1);
  const sealAct = await w.grip('right', 1);
  await w.grip('right', 0);
  r = await e.report();
  check('row1', sealAct.some((a) => a.action === 'door_open') && r.mechanisms.doorSealBrushed && r.mechanisms.doorSunDiscTurned, 'open Tomb Front door seal by tracked-hand pinch', `brushed ${r.mechanisms.doorSealBrushed}, turned ${r.mechanisms.doorSunDiscTurned}`);

  // Kick off deferred ramp/pillars assets (non-blocking) and step 490 ticks for the 8 s door slab drop
  await e.page.evaluate(() => { window.__DTE__.ensureDeferredForZ(-30); });
  await w.setMode('controller', { left: true });
  await e.step(490, 4);
  r = await e.report();
  check('row1', r.mechanisms.tombDoorOpenProgress >= 0.99, 'Tomb Front door slab fully lowered', `progress ${f3(r.mechanisms.tombDoorOpenProgress)}`);

  // Walk PAST the lowered Tomb Front door seal down Area 3 Entry Ramp (passing left of the dart-trap stone) into Area 4 Hall of Pillars!
  await w.walkTo([-0.9, -6.5], { stop: 0.4, run: true, perFrame: 4 });
  await w.walkTo([-0.9, -9.2], { stop: 0.4, run: true, perFrame: 4 });
  const rampWalk = await w.walkTo([0, -10.5], { stop: 0.4, run: true, perFrame: 4 });
  r = await e.report();
  check('row1', r.areaId === '3' && r.walker.z < -8.0, 'walk past Tomb Front door seal into Area 3 Entry Ramp', `ticks ${rampWalk.ticks}, area ${r.areaId}, walker ${at([r.walker.x, r.walker.y, r.walker.z])}`);

  const pillarsWalk = await w.walkTo([0, -29.0], { stop: 0.4, run: true, perFrame: 4 });
  r = await e.report();
  check('row1', r.areaId === '4' && r.walker.z < -28.0, 'walk down Entry Ramp into Area 4 Hall of Pillars', `ticks ${pillarsWalk.ticks}, area ${r.areaId}, walker ${at([r.walker.x, r.walker.y, r.walker.z])}`);

  // ---- Row 2 & Row 3: Headset hand-driven interaction parity on interior room mechanisms & prompts ----
  // Verify desktop E: prompts stay hidden in headset session
  const hasDesktopPrompt = r.messages.some((m) => typeof m.text === 'string' && m.text.startsWith('E:'));
  check('row2', !hasDesktopPrompt, 'no desktop E: prompts shown in headset session', `messages ${r.messages.length}`);

  // Area 4: light oil trough via controller trigger
  await w.walkTo([-1.9, -29.6], { stop: 0.4, run: true, perFrame: 4 });
  const oilAct = await w.use('left');
  let m = await mech();
  check('row2', oilAct.some((a) => a.action === 'light_pillars_oil') && m.pillarsOilLit === true, 'Area 4 oil trough lit via controller trigger', `pillarsOilLit ${m.pillarsOilLit}`);

  // Area 4: align mirrors alternating controller trigger and tracked-hand pinch -> sunBeamHitsSeal
  const mirrorTargets = [[1.4, -32.337], [-1.267, -37.996], [1.4, -38.382], [1.4, -44.993]];
  for (let i = 0; i < mirrorTargets.length; i++) {
    m = await mech();
    if (m.sunBeamHitsSeal) break;
    const [mx, mz] = mirrorTargets[i];
    await e.page.evaluate(([x, z]) => window.__DTE__.sessionPlace(x, z, 0), [mx, mz + 0.6]);
    await e.step(1);
    if (i % 2 === 1) {
      await w.setMode('hand', { left: true });
      await w.hand('right', [mx, -1.8, mz]);
      await e.step(1);
      await w.grip('right', 1);
      await w.grip('right', 0);
      await w.setMode('controller', { left: true });
    } else {
      await w.hand('right', [mx, -1.8, mz]);
      await e.step(1);
      await w.use('right');
    }
  }
  m = await mech();
  check('row3', m.sunBeamHitsSeal === true, 'Area 4 mirrors aligned via alternating controller trigger & tracked-hand pinch', `sunBeamHitsSeal ${m.sunBeamHitsSeal}`);

  // Area 5: Bridge oil basin (controller trigger) + bridge chain (tracked-hand pinch)
  await e.page.evaluate(() => window.__DTE__.sessionPlace(-1.75, -55.2, 0));
  await e.step(1);
  const bOil = await w.use('left');
  m = await mech();
  check('row2', bOil.some((a) => a.action === 'light_bridge_oil') && m.bridgeOilBasinLit === true, 'Area 5 bridge oil basin lit via controller trigger', `bridgeOilBasinLit ${m.bridgeOilBasinLit}`);

  await e.page.evaluate(() => window.__DTE__.sessionPlace(1.8, -55.4, 0));
  await e.step(1);
  await w.setMode('hand', { left: true });
  await w.hand('right', [1.8, -1.8, -55.4]);
  await e.step(1);
  const bChain = await w.grip('right', 1);
  await w.grip('right', 0);
  m = await mech();
  check('row2', bChain.some((a) => a.action === 'pull_bridge_chain') && m.bridgeChainPulled === true, 'Area 5 bridge chain pulled via tracked-hand pinch', `bridgeChainPulled ${m.bridgeChainPulled}`);

  // Area 6: Key Room — grab tomb key by tracked-hand pinch (from inside the room) + jam gears by controller trigger
  await e.page.evaluate(() => window.__DTE__.sessionPlace(0, -69.5, 0));
  await e.step(1);
  r = await e.report();
  await reach('right', r.tools.key.position);
  const keyAct = await w.grip('right', 1);
  await w.grip('right', 0);
  r = await e.report();
  m = await mech();
  check('row2', keyAct.some((a) => a.action === 'take_key') && m.keyRoomTrapActive === true, 'Area 6 tomb key taken by tracked-hand pinch', `keyLoc ${r.tools.key.location}, trap ${m.keyRoomTrapActive}`);

  await w.setMode('controller', { left: true });
  await e.page.evaluate(() => window.__DTE__.sessionPlace(-1.5, -68.8, 0));
  await e.step(1);
  const jamAct = await w.use('right');
  m = await mech();
  check('row2', jamAct.some((a) => a.action === 'jam_gears') && m.keyRoomGearsJammed === true, 'Area 6 gears jammed via controller trigger', `keyRoomGearsJammed ${m.keyRoomGearsJammed}`);

  // Area 8: Burial — light oil, unlock sarcophagus, push lid, lift golden mask
  await e.page.evaluate(() => { window.__DTE__.ensureDeferredForZ(-108); });
  await e.page.evaluate(() => window.__DTE__.sessionPlace(-0.25, -105.4, 0));
  await e.step(1);
  const burOil = await w.use('left');
  m = await mech();
  check('row2', burOil.some((a) => a.action === 'light_burial_oil') && m.burialOilLit === true, 'Area 8 burial oil lit via controller trigger', `burialOilLit ${m.burialOilLit}`);

  await e.page.evaluate(() => window.__DTE__.sessionPlace(0, -108.5, 0));
  await e.step(1);
  const unlAct = await w.use('right');
  m = await mech();
  check('row2', unlAct.some((a) => a.action === 'unlock_sarcophagus') && m.sarcophagusUnlocked === true, 'Area 8 sarcophagus unlocked via controller trigger', `unlocked ${m.sarcophagusUnlocked}`);

  await e.page.evaluate(() => window.__DTE__.sessionPlace(-1.3, -110.0, 0));
  await e.step(1);
  await w.setMode('hand', { left: true });
  await w.hand('right', [-1.312, -1.7, -110.6]);
  await e.step(1);
  const lidAct = await w.grip('right', 1);
  await w.grip('right', 0);
  await e.step(430, 4);
  r = await e.report();
  m = await mech();
  check('row2', lidAct.some((a) => a.action === 'push_sarcophagus_lid') && m.sarcophagusLidOpenProgress >= 0.99, 'Area 8 sarcophagus lid pushed open via tracked-hand pinch', `lid ${f3(m.sarcophagusLidOpenProgress)}`);

  await e.page.evaluate(() => window.__DTE__.sessionPlace(-1.312, -110.6, 0));
  await e.step(1);
  r = await e.report();
  await reach('right', r.tools.mask.position);
  let maskAct = await w.grip('right', 1);
  if (maskAct.some((a) => a.action === 'lift_mask_waiting')) {
    await w.grip('right', 0);
    await e.page.evaluate(() => window.__DTE__.waitForDeferredLoads());
    await e.step(4, 4);
    await reach('right', (await e.report()).tools.mask.position);
    maskAct = await w.grip('right', 1);
  }
  r = await e.report();
  m = await mech();
  check('row2', maskAct.some((a) => a.action === 'lift_mask') && m.escapeActive === true && r.tools.mask.location === 'main_hand', 'Area 8 golden mask lifted via tracked-hand pinch', `actions [${maskAct.map((a) => a.action).join(',')}], escapeActive ${m.escapeActive}, mask ${r.tools.mask.location}`);

  const end = await e.report();
  lines.push(`end: tick ${end.tick}, ${end.steppedFrames} stepped frames, ${end.inputsCount} inputs, inputsSha256 ${end.inputsSha256}, stateSha256 ${end.stateSha256}`);
} catch (err) {
  failed = err;
  checks.push(false);
  lines.push(`the run stopped: ${String((err && err.message) || err).split('\n')[0]}`);
} finally {
  await e.close();
}

const ok = !failed && checks.every(Boolean);
lines.push(`result: ${ok ? 'ALL CHECKS PASSED' : 'A CHECK FAILED'}; ${checks.filter(Boolean).length} of ${checks.length} checks passed`);
const rec = writeRecord('emulator-interior.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);

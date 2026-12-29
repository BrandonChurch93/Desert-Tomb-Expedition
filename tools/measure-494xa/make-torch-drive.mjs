#!/usr/bin/env node
// Job 494xa (measure only): writes tools/emulator-full-playthrough-494tc-walltorches.generated.mjs, which is the
// repository's headset drive (tools/emulator-full-playthrough-494tc.mjs, unchanged) with ONE block added: in the
// Gallery the wearer walks to each of the 16 wall torches and presses with the free hand at it, so the carried torch
// lights it (before the scorpion comes out, and the rest after the fight). The generated file is not committed.
// Usage: node tools/measure-494xa/make-torch-drive.mjs   (then run the generated file as the 494tc drive is run)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..');
let src = readFileSync(join(TOOLS, 'emulator-full-playthrough-494tc.mjs'), 'utf8');
// ---- Second file (Lead order of Dec 28, 9:08 PM, orders file 93): the same drive with ONE other block added, written to
// tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs. In the Gallery the wearer walks beside each
// wall torch and holds the hand that carries the lit torch up to the torch's fire point, within arm's length of the
// head: the game lights a wall torch when that hand comes within its touch radius (src/walk/session-input.ts, SP18),
// with no press. Pillars 2 to 6 before the scorpion's line, the rest after the fight. Up to 3 tries a torch: try 2
// stands nearer, try 3 also presses the trigger of the torch hand (controllers only). A torch that is not lit after
// 3 tries stops the walk. No state is patched and the walker is not placed.
{
  let t = src;
  const putT = (find, add, before) => { if (!t.includes(find)) throw new Error('marker not found: ' + find); t = t.replace(find, before ? add + find : find + add); };
  const TOUCH = `
    // ---- 494xa: wall torches lit by touch with the carried lit torch (added by tools/measure-494xa/make-torch-drive.mjs) ----
    const TZ494 = [-77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85];
    const touchLog494 = [];
    const mk494 = (l) => e.page.evaluate((x) => window.__P494__ && window.__P494__.mark(x), l);
    const holdWall494 = async (ms) => { const t0 = await e.page.evaluate(() => performance.now()); while ((await e.page.evaluate(() => performance.now())) - t0 < ms) await e.step(8, 4); };
    const touchTorches494 = async (from, to) => {
      for (let i = from; i <= to; i++) for (const side of [-1, 1]) {
        const idx = (side < 0 ? 0 : 8) + i;
        let q = await state();
        if (q.m.galleryTorchesLit[idx]) continue;
        const fire = [side * 3.4, -1.0, TZ494[i]];
        const row = { idx, side: side < 0 ? 'left' : 'right', pillar: i + 2, tries: 0, lit: false, by: null };
        for (let n = 1; n <= 3 && !row.lit; n++) {
          row.tries = n;
          await go([side * (n === 1 ? 2.6 : 2.8), TZ494[i] + (i === 7 ? 0.3 : 0)], { stop: n === 1 ? 0.2 : 0.1, maxS: 15 });
          await w.lookAt(fire);
          await w.setHead([0, 1.6, 0]);
          const rr = await e.report();
          const head = [rr.rig.x, rr.rig.y + 1.6, rr.rig.z];
          const d = [fire[0] - head[0], fire[1] - head[1], fire[2] - head[2]];
          const len = Math.hypot(d[0], d[1], d[2]);
          const k = Math.min(1, (ARM_M - 0.03) / len);
          const pt = [head[0] + d[0] * k, head[1] + d[1] * k, head[2] + d[2] * k];
          await mk494('torch_try:' + idx + ':' + n);
          const a0 = rr.actions.length;
          const far = await w.hand('left', pt);
          await e.step(6, 2);
          q = await state();
          let by = 'touch';
          if (!q.m.galleryTorchesLit[idx] && n === 3 && kind !== 'hand') { await w.use('left'); await e.step(2, 2); q = await state(); by = 'touch+trigger'; }
          row.far = f3(far); row.gap = f3(len * (1 - k)); row.pos = [f3(rr.walker.x), f3(rr.walker.z)];
          row.acts = (await e.report()).actions.slice(a0).map((a) => a.action).join('+');
          row.torch = q.inv.torch.location + (q.inv.torch.lit ? ' lit' : ' unlit'); row.area = q.areaId; row.state = q.stateId;
          if (q.m.galleryTorchesLit[idx]) { row.lit = true; row.by = by; row.tick = q.tick; await mk494('torch_lit:' + idx + ':' + n); }
          // The wearer looks straight at the first torch that caught for 2.2 s (the still is taken 1.5 s after it lights).
          if (row.lit && touchLog494.length === 0) { await w.lookAt(fire, true); await holdWall494(2200); }
          await upright();
        }
        row.litCount = q.m.galleryTorchesLit.filter(Boolean).length;
        touchLog494.push(row);
        console.log('494XA | torch ' + JSON.stringify(row));
        if (!row.lit) {
          logStep('7', 'wall_torch_touch_494xa', false, 'torch ' + idx + ' not lit in 3 tries: ' + JSON.stringify(row), { walker: q.walker });
          throw new Error('STOP at Area 7 wall_torch_touch_494xa: torch ' + idx + ' not lit in 3 tries');
        }
      }
    };
    await touchTorches494(0, 4);
    s = await state();
    logStep('7', 'wall_torches_first_494xa', true, 'lit=' + s.m.galleryTorchesLit.filter(Boolean).length + ' of ' + s.m.galleryTorchesLit.length + ' tries=' + touchLog494.map((x) => x.tries).join(',') + ' by=' + [...new Set(touchLog494.map((x) => x.by))].join('/'), { walker: s.walker });
`;
  putT("    await go([-1.2, -85.0], { stop: 0.35, run: true });\n    await go([0, -95.2], { stop: 0.35, run: true });\n    s = await state();\n    let strikes = 0;", TOUCH, true);
  putT("    if (!s.m.scorpionDefeated) throw new Error('STOP at Area 7 scorpion_defeated');\n", `    await touchTorches494(0, 7);
    s = await state();
    logStep('7', 'wall_torches_all_494xa', s.m.galleryTorchesLit.every(Boolean), 'lit=' + s.m.galleryTorchesLit.filter(Boolean).length + ' of ' + s.m.galleryTorchesLit.length + ' tries=' + touchLog494.map((x) => x.tries).join(',') + ' by=' + [...new Set(touchLog494.map((x) => x.by))].join('/') + ' far=' + touchLog494.map((x) => x.far).join(',') + ' gap=' + touchLog494.map((x) => x.gap).join(','), { walker: s.walker });
    // After the last torch the wearer turns and looks back up the Gallery for 2.5 s (the still is taken 1.5 s after it lights).
    await w.lookAt([-1.5, -1.9, -80.0]);
    await holdWall494(2500);
    // Lead order file 101 (Dec 28, 10:50 PM): the hand that carries the lit torch is held 0.45 m before the face for 1.8 s,
    // the wearer still looking up the lit Gallery; the probe is asked for one still of it (mark still:torchclose).
    {
      const rc = await e.report();
      const dx = -1.5 - rc.walker.x; const dz = -80.0 - rc.walker.z; const dl = Math.hypot(dx, dz) || 1;
      const farC = await w.hand('left', [rc.rig.x + (dx / dl) * 0.45, rc.rig.y + 1.6 - 0.22, rc.rig.z + (dz / dl) * 0.45]);
      await e.step(6, 2);
      await mk494('still:torchclose');
      await holdWall494(1800);
      const qc = await state();
      console.log('494XA | torch close hold far=' + f3(farC) + ' torch=' + qc.inv.torch.location + (qc.inv.torch.lit ? ' lit' : ' unlit') + ' state=' + qc.stateId);
    }
    await upright();
`, false);
  // Lead order file 103 (Order 209, Dec 29, 12:15 AM): one still of the Burial lid from close, taken while the lid is
  // still shut: after the reach to the lid the wearer looks down at it, the probe is asked for the still (mark still:lid),
  // and the reach is then made again, so the push that follows starts from the pose the repository's drive has.
  // If the drive of a commit has no such reach line, nothing is added and the walk goes on without that still.
  {
    const LID = "    await reach('right', [-0.75, -2.1, -110.25]);\n";
    if (t.split(LID).length === 2) {
      t = t.replace(LID, LID + `    {
      await w.lookAt([-0.35, -2.1, -110.25], true);
      await e.step(12, 4);
      await e.page.evaluate(() => window.__P494__ && window.__P494__.mark('still:lid'));
      await e.step(36, 4);
      await reach('right', [-0.75, -2.1, -110.25]);
    }
`);
      console.log('494XA | lid still added');
    } else console.log('494XA | lid still NOT added (reach line not found once)');
  }
  const touchPath = join(TOOLS, 'emulator-full-playthrough-494tc-touch-walltorches.generated.mjs');
  writeFileSync(touchPath, t);
  console.log('494XA | wrote ' + touchPath);
}
const put = (find, add, before) => { if (!src.includes(find)) throw new Error('marker not found: ' + find); src = src.replace(find, before ? add + find : find + add); };
const HELPER = `
    // ---- 494xa: the wall-torch pass (added by tools/measure-494xa/make-torch-drive.mjs) ----
    const TORCH_Z_494XA = [-77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85];
    const torchLog494xa = [];
    const lightWallTorches494xa = async () => {
      for (let i = 0; i < TORCH_Z_494XA.length; i++) for (const side of [-1, 1]) {
        let q = await state();
        if (q.m.scorpionEmerged && !q.m.scorpionDefeated) return;
        const idx = (side < 0 ? 0 : 8) + i;
        if (q.m.galleryTorchesLit[idx]) continue;
        await go([side * 2.5, TORCH_Z_494XA[i]], { stop: 0.3, maxS: 15 });
        q = await state();
        if (q.m.scorpionEmerged && !q.m.scorpionDefeated) return;
        const x = await reach('right', [side * 3.4, -1.5, TORCH_Z_494XA[i]]);
        const act = await emptyHandUse('right');
        await upright();
        await e.step(30, 4);
        q = await state();
        torchLog494xa.push({ idx, lit: q.m.galleryTorchesLit[idx] === true, far: f3(x.far), act: act.map((a) => a.action).join('+'), litCount: q.m.galleryTorchesLit.filter(Boolean).length });
      }
    };
    await lightWallTorches494xa();
`;
put("    await go([-1.2, -85.0], { stop: 0.35, run: true });\n    await go([0, -95.2], { stop: 0.35, run: true });\n    s = await state();\n    let strikes = 0;", HELPER, true);
put("    if (!s.m.scorpionDefeated) throw new Error('STOP at Area 7 scorpion_defeated');\n", `    await lightWallTorches494xa();
    s = await state();
    logStep('7', 'wall_torches_494xa', true, 'lit=' + s.m.galleryTorchesLit.filter(Boolean).length + ' of ' + s.m.galleryTorchesLit.length + ' presses=' + JSON.stringify(torchLog494xa).slice(0, 1500), { walker: s.walker });
`, false);
// Two more blocks, both OFF unless a switch is set, so the drive is the same walk as before without them:
//   DTE_DRIVE_TREASURY=1  after the far door of the Hall of Pillars opens, the wearer walks the path of area 4a in
//                         world/layout.json (aisle, trough gap, door, chest, carved wall, door, aisle), looks round the
//                         room for 8 s and goes on.
//                         Marks tr:start, tr:aisle, tr:gap, tr:door, tr:chest, tr:looked, tr:wall, tr:out_door,
//                         tr:out_aisle are set as each point of that path is reached (job 494ye).
//   DTE_DRIVE_JEWEL=1     in the Treasury the wearer also stands west of the lower chest, reaches to the rim of the
//                         chest with the gold piece and closes the hand twice: the first pries the chest open, the
//                         second takes the gold scorpion jewel (marks tr:pried, tr:jewel).
//   DTE_DRIVE_TREASURY_HOLD=<s>  at the carved wall the wearer stands still for <s> seconds, looking level towards
//                         the chest stack (marks hold_start:treasury_lit, hold_end:treasury_lit, tr:held).
//   DTE_DRIVE_END_AFTER_TREASURY=1  the drive ends when the wearer is back in the aisle of the Hall of Pillars
//                         (mark tr:end). For runs in software drawing, where a whole play takes about an hour.
//   DTE_DRIVE_SETBACK=1   on the Blade Bridge the wearer first stands in the swing of blade 1 until the game sets him
//                         back to the near ledge (one set-back), then crosses as before.
put("  await go([0, -44.69], { stop: 0.25 });\n  await goThroughDoor([0, -52.0], { stop: 0.25 });", `  if (process.env.DTE_DRIVE_TREASURY === '1') {
    const A4A_494XA = JSON.parse(readFileSync(join(ROOT, 'world', 'layout.json'), 'utf8')).areas.find((a) => String(a.id) === '4a');
    const P4A_494XA = A4A_494XA.path.map((p) => [p.p[0], p.p[2]]);
    const mk494xa = (l) => e.page.evaluate((x) => window.__P494__ && window.__P494__.mark(x), 'tr:' + l);
    await go([0, -44.69], { stop: 0.25 });
    await mk494xa('start');
    for (const [i, n] of ['aisle', 'gap', 'door', 'chest'].entries()) { await go(P4A_494XA[i], { stop: 0.4, maxS: 30 }); await mk494xa(n); }
    for (let i = 0; i < 30; i++) { await w.setHead([0, 1.6, 0], (i / 30) * 2 * Math.PI, 0); await e.step(16, 4); }
    await upright();
    await mk494xa('looked');
    s = await state();
    const in4a494xa = s.areaId === '4a';
    logStep('4a', 'treasury_visit_494xa', in4a494xa, 'pos=[' + f3(s.walker.x) + ', ' + f3(s.walker.z) + '] area=' + s.areaId + ' state=' + s.stateId, { walker: s.walker });
    if (process.env.DTE_DRIVE_JEWEL === '1') {
      // The chest with the gold piece and the chest in front of it, both from world/layout.json. The wearer stands
      // west of the lower chest on the hero chest's centre line and reaches east to the rim, as a player would.
      const CH = A4A_494XA.solids.find((q) => /gold piece/.test(q.name));
      const LOW = A4A_494XA.solids.find((q) => /lower left/.test(q.name));
      const rimY = CH.centre[1] + CH.size[1] / 2;
      await go([LOW.centre[0] - LOW.size[0] / 2 - 0.22, CH.centre[2]], { stop: 0.08, maxS: 20 });
      s = await state();
      const pt = [Math.min(CH.centre[0] - CH.size[0] / 2, s.walker.x + 0.85), rimY, CH.centre[2]];
      const x1 = await reach('right', pt);
      const a1 = one(await gripOrUse('right'));
      s = await state();
      const opened494xa = s.m.treasuryChestOpened === true;
      await mk494xa('pried');
      await e.step(60, 4);
      const x2 = await reach('right', pt);
      const a2 = one(await gripOrUse('right'));
      await mk494xa('jewel');
      await e.step(120, 4);
      s = await state();
      await upright();
      logStep('4a', 'treasury_jewel_494xa', opened494xa && s.m.treasuryJewelTaken === true && x1.far <= ARM_M && x2.far <= ARM_M, 'acts=' + a1 + ' / ' + a2 + ' opened=' + s.m.treasuryChestOpened + ' taken=' + s.m.treasuryJewelTaken + ' far=' + f3(x1.far) + ' / ' + f3(x2.far) + ' bent=' + x1.bent + ' hand=[' + pt.map(f3).join(', ') + '] pos=[' + f3(s.walker.x) + ', ' + f3(s.walker.z) + '] state=' + s.stateId, { walker: s.walker });
    }
    const TRH_494XA = Number(process.env.DTE_DRIVE_TREASURY_HOLD || 0);
    for (const [i, n] of ['wall', 'out_door', 'out_aisle'].entries()) {
      await go(P4A_494XA[4 + i], { stop: 0.4, maxS: 30 });
      await mk494xa(n);
      if (i === 0 && TRH_494XA > 0) { const CH2 = A4A_494XA.solids.find((q) => /gold piece/.test(q.name)); await hold494xa('treasury_lit', [CH2.centre[0], CH2.centre[2]], TRH_494XA); await mk494xa('held'); }
    }
    if (process.env.DTE_DRIVE_END_AFTER_TREASURY === '1') {
      await e.step(120, 4);
      await mk494xa('end');
      s = await state();
      logStep('4a', 'end_after_treasury_494xa', true, 'the drive ends here by its own switch; pos=[' + f3(s.walker.x) + ', ' + f3(s.walker.z) + '] area=' + s.areaId + ' state=' + s.stateId, { walker: s.walker });
      throw new Error('END after the Treasury crossing (switch DTE_DRIVE_END_AFTER_TREASURY of job 494xa; not a fault)');
    }
  }
`, true);
put("    const sb0 = (await state()).d.setBackCount;\n    await go(SPAN_START, { stop: 0.1 });\n    for (let i = 0; i < 4; i++) {", `    if (process.env.DTE_DRIVE_SETBACK === '1') {
      const c0494xa = (await state()).d.setBackCount;
      await go(SPAN_START, { stop: 0.1 });
      await go([0, BLADES[0].centre[2]], { stop: 0.08, maxS: 20 });
      let waited494xa = 0;
      while ((await state()).d.setBackCount === c0494xa && waited494xa < 900) { await e.step(4, 4); waited494xa += 4; }
      await e.step(120, 4);
      s = await state();
      logStep('5', 'set_back_494xa', s.d.setBackCount > c0494xa, 'setBacks=' + s.d.setBackCount + ' last=' + (s.d.lastSetBack && s.d.lastSetBack.id) + ' waitedTicks=' + waited494xa + ' pos=[' + f3(s.walker.x) + ', ' + f3(s.walker.z) + '] state=' + s.stateId, { walker: s.walker });
    }
`, true);
// A third block, also OFF unless set (Orders No. 3 job 9, the steady frame at three places):
//   DTE_DRIVE_HOLDS=<s>   the wearer stands still for <s> seconds and looks level at a fixed point, four times: at the
//                         camp lamp before the torch is lit (camp_unlit) and after (camp_lit), at the tomb front 7 m
//                         before the door (tombfront_lit) and 1.2 m inside the door at the top of the Entry Ramp
//                         (ramptop_lit). Each hold stands between the probe's marks hold_start:<name> and
//                         hold_end:<name>; run-with-probe.mjs prints the split of the steady frames per hold
//                         (summary.holds). Before a hold the drive waits (at most 60 s) until no deferred load is going.
put("try {\n  // Wait for initial loading overlay to clear naturally", `const HOLD_S_494XA = Number(process.env.DTE_DRIVE_HOLDS || 0);
const hold494xa = async (name, to, secs = HOLD_S_494XA) => {
  if (!(secs > 0)) return;
  const pg = e.page; const nowP = () => pg.evaluate(() => performance.now());
  const pend = () => pg.evaluate(() => (window.__DTE__.deferredLoadStatus() || []).filter((d) => d.triggered && !d.ready).length);
  await upright();
  await w.lookAt([to[0], 0, to[1]]);
  await e.step(1);
  const t0 = await nowP();
  while ((await pend()) > 0 && (await nowP()) - t0 < 60000) await e.step(60, 4);
  for (let i = 0; i < 4; i++) await e.step(120, 4);
  await pg.evaluate((l) => window.__P494__ && window.__P494__.mark(l), 'hold_start:' + name);
  const h0 = await nowP();
  while ((await nowP()) - h0 < secs * 1000) await e.step(120, 4);
  await pg.evaluate((l) => window.__P494__ && window.__P494__.mark(l), 'hold_end:' + name);
  const q = await state();
  logStep(String(q.areaId), 'hold_494xa_' + name, true, 'held=' + f3(((await nowP()) - h0) / 1000) + ' s waitLoads=' + f3((h0 - t0) / 1000) + ' s pos=[' + f3(q.walker.x) + ', ' + f3(q.walker.z) + '] state=' + q.stateId + ' torchLit=' + (await e.report()).tools.torch.lit, { walker: q.walker });
  await upright();
};
`, true);
put("    logStep('1', 'light_torch', ok, `lit=${r.tools.torch.lit} far=${f3(x.far)}`, { walker: r.walker });\n    if (!ok) throw new Error('STOP at Area 1 light_torch');\n  }\n", `  await hold494xa('camp_lit', [4.589, 28.553]);
`, false);
put("  // Light torch at camp lamp\n  {\n    await go([24.795, 52.949], { stop: kind === 'hand' ? 0.25 : 0.1 });\n", `    await hold494xa('camp_unlit', [4.589, 28.553]);
`, false);
put("  for (const p of [[4.589, 28.553], [0, 22], [0, 10], [0, 7], [0, 1.1]]) {\n    await go(p, { stop: 0.3, run: true });\n", `    if (p[1] === 7) await hold494xa('tombfront_lit', [0, 0]);
`, false);
put("  await goThroughDoor(STONE_EDGE, { stop: 0.3 });\n  s = await state();\n  await w.look(0);", `  if (HOLD_S_494XA > 0) { await goThroughDoor([0, -1.2], { stop: 0.3 }); await hold494xa('ramptop_lit', [0, -28]); }
`, true);
const outPath = join(TOOLS, 'emulator-full-playthrough-494tc-walltorches.generated.mjs');
writeFileSync(outPath, src);
console.log('494XA | wrote ' + outPath);

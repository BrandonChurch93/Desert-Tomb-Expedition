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
//   DTE_DRIVE_SETBACK=1   on the Blade Bridge the wearer first stands in the swing of blade 1 until the game sets him
//                         back to the near ledge (one set-back), then crosses as before.
put("  await go([0, -44.69], { stop: 0.25 });\n  await goThroughDoor([0, -52.0], { stop: 0.25 });", `  if (process.env.DTE_DRIVE_TREASURY === '1') {
    const P4A_494XA = JSON.parse(readFileSync(join(ROOT, 'world', 'layout.json'), 'utf8')).areas.find((a) => String(a.id) === '4a').path.map((p) => [p.p[0], p.p[2]]);
    await go([0, -44.69], { stop: 0.25 });
    for (const pt of P4A_494XA.slice(0, 4)) await go(pt, { stop: 0.4, maxS: 30 });
    for (let i = 0; i < 30; i++) { await w.setHead([0, 1.6, 0], (i / 30) * 2 * Math.PI, 0); await e.step(16, 4); }
    await upright();
    s = await state();
    const in4a494xa = s.areaId === '4a';
    logStep('4a', 'treasury_visit_494xa', in4a494xa, 'pos=[' + f3(s.walker.x) + ', ' + f3(s.walker.z) + '] area=' + s.areaId + ' state=' + s.stateId, { walker: s.walker });
    for (const pt of P4A_494XA.slice(4)) await go(pt, { stop: 0.4, maxS: 30 });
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
const hold494xa = async (name, to) => {
  if (!(HOLD_S_494XA > 0)) return;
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
  while ((await nowP()) - h0 < HOLD_S_494XA * 1000) await e.step(120, 4);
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

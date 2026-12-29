#!/usr/bin/env node
// Job 494xa (measure only), Lead Order 284 (Dec 29, orders file 124): rewrites, for ONE run, the generated headset drive
// tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs (made by make-torch-drive.mjs from the
// repository's own drive) so that the wearer stands at two new places:
//   1. Hall of Pillars: by the far end of the RIGHT oil trough (the drive normally lights the LEFT trough from the
//      doorway end) and lights the oil there. Try 1 is a standing press with the torch hand kept out of the trough's
//      touch radius, so it asks the new reach alone. If nothing lights it there, the drive's usual way follows.
//   2. Burial Chamber: at the centre front of the dais, [0, -108.67], and from there unlock, lid and mask by a
//      standing press. Whatever cannot be done from there is then done the drive's usual way.
// What is read at each place comes from the game's own session report (its messages) and state: no probe.
// One still of the page is taken only if a try at a new place fails (the first failure only).
// No state is patched and the walker is not placed. Every marker must be found exactly once, or this stops.
// Usage: node tools/measure-494xa/make-torch-drive.mjs && node tools/measure-494xa/make-places-284.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..');
const path = join(TOOLS, 'emulator-full-playthrough-494tc-touch-walltorches.generated.mjs');
let t = readFileSync(path, 'utf8');
const swap = (find, to) => { if (t.split(find).length !== 2) throw new Error('marker not found exactly once: ' + find.slice(0, 90)); t = t.replace(find, () => to); };

// ---- shared: the record, and what the game says stands in the scene ----
swap("const w = wearer(e, config);\n", `const w = wearer(e, config);
// ---- 494xa Order 284 (added by tools/measure-494xa/make-places-284.mjs) ----
const N284 = {
  order: 284,
  pillars: { stand: [1.6, -51.3], usualStand: [-1.6, -29.6], tries: [], worked: false, by: null },
  burial: { stand: [0, -108.67], unlock: { tries: [], worked: false }, lid: { tries: [], worked: false }, mask: { tries: [], worked: false } },
  still: null,
};
out.order284 = N284;
const r3 = (v) => Math.round(v * 1000) / 1000;
const words284 = async () => ((await e.report()).messages || []).map((m) => ({ text: m.text, thing: m.thing, opacity: r3(m.opacity ?? 1), reading: !!m.atReadingDistance, at: (m.worldPosition || []).map(r3) }));
const still284 = async (name) => {
  if (N284.still || !process.env.DTE_OUT) return;
  try {
    const { readdirSync } = await import('node:fs');
    const d = readdirSync(process.env.DTE_OUT)[0];
    await e.page.screenshot({ path: join(process.env.DTE_OUT, d, 'still-fail-284-' + name + '.png'), timeout: 15000 });
    N284.still = 'still-fail-284-' + name + '.png';
  } catch (x) { N284.stillError = String(x?.message ?? x).slice(0, 200); }
};
// The pressing hand held before the chest toward a point: 0.45 m ahead of the head, 0.3 m under it (not at the belt).
const point284 = async (side, target) => {
  const r = await e.report();
  const dx = target[0] - r.rig.x; const dz = target[2] - r.rig.z; const dl = Math.hypot(dx, dz) || 1;
  return w.hand(side, [r.rig.x + (dx / dl) * 0.45, r.rig.y + 1.6 - 0.3, r.rig.z + (dz / dl) * 0.45]);
};
`);

// ---- place 1: Hall of Pillars, far end of the right trough ----
swap("    await go(PILLARS_TROUGH_STAND, { stop: 0.15 });\n    await reach('left', PILLARS_TROUGH_POS);\n    s = await state();\n", `    {
      const P = N284.pillars;
      await go([0, -30.5], { stop: 0.3 });
      await go([0, -49.0], { stop: 0.3 });
      await go(P.stand, { stop: 0.08 });
      let q = await state();
      P.pos = [r3(q.walker.x), r3(q.walker.z)]; P.area = q.areaId; P.stateAtArrival = q.stateId;
      P.fromUsualStandM = r3(Math.hypot(q.walker.x - P.usualStand[0], q.walker.z - P.usualStand[1]));
      P.toRightTroughCentreLineM = r3(Math.abs(2.55 - q.walker.x));
      P.fromTroughFarEndM = r3(Math.abs(-52.0 - q.walker.z));
      P.torch = q.inv.torch.location + (q.inv.torch.lit ? ' lit' : ' unlit');
      P.litOnArrival = q.m.pillarsOilLit === true;
      // head turned to the trough beside him; the hands stay where they hang
      await w.lookAt([2.55, -3.15, q.walker.z], true);
      await e.step(6, 2);
      q = await state();
      const r0 = await e.report();
      const tp = r0.tools.torch.position || [];
      P.torchToTroughM = tp.length === 3 ? r3(Math.hypot(Math.max(0, Math.abs(tp[0] - 2.55) - 0.3), Math.max(0, Math.abs(tp[1] + 3.15) - 0.35), Math.max(0, Math.abs(tp[2] + 46.225) - 5.775))) : null;
      P.wordsBefore = await words284();
      P.litBeforePress = q.m.pillarsOilLit === true;
      const try284 = async (way, fn) => {
        if (q.m.pillarsOilLit) return;
        const a = await fn();
        await e.step(2, 2);
        q = await state();
        P.tries.push({ way, acts: Array.isArray(a) ? one(a) : String(a), lit: q.m.pillarsOilLit === true });
        if (q.m.pillarsOilLit && !P.by) P.by = way;
      };
      if (P.litOnArrival || P.litBeforePress) P.by = 'lit with no press as he came to stand there (torch touch)';
      await try284('standing press: trigger of the hand that carries the torch, hands hanging, torch out of touch reach', () => w.use('left'));
      await try284('standing press: trigger of the empty hand held before the chest', async () => { await point284('right', [2.55, -3.15, q.walker.z]); await e.step(1); return emptyHandUse('right'); });
      await try284('touch: the torch hand held down to the trough, no press', async () => { const x = await reach('left', [2.25, -2.6, q.walker.z]); await e.step(6, 2); return 'far=' + r3(x.far) + (x.bent ? ' bent' : ''); });
      await try284('touch and press: the torch hand at the trough, its trigger pressed', () => w.use('left'));
      P.worked = q.m.pillarsOilLit === true;
      if (!P.worked) { P.wordsAfterFail = await words284(); await still284('pillars'); }
      await upright();
      console.log('494XA284 | pillars ' + JSON.stringify(P));
      await go([0, -51.3], { stop: 0.3 });
    }
    s = await state();
    if (!s.m.pillarsOilLit) {
      await go([0, -30.5], { stop: 0.3 });
      await go(PILLARS_TROUGH_STAND, { stop: 0.15 });
      await reach('left', PILLARS_TROUGH_POS);
      s = await state();
    }
`);

// ---- place 2: Burial Chamber, centre front of the dais ----
const TRY2 = `      const try284b = async (X, way, fn, done) => {
        const a = await fn();
        await e.step(2, 2);
        q = await state();
        X.tries.push({ way, acts: Array.isArray(a) ? one(a) : String(a), done: done(q) });
        if (Array.isArray(a) && a.length) X.rawActs = a;
        return done(q);
      };
`;
swap("    await go([0, -108.5], { stop: 0.15 });\n    await reach('right', [0, -2.0, -109.2]);\n    let act = await emptyHandUse('right');\n    s = await state();\n    if (!s.m.sarcophagusUnlocked) {\n", `    {
      const B = N284.burial; const X = B.unlock;
      await go(B.stand, { stop: 0.05 });
      let q = await state();
      B.pos = [r3(q.walker.x), r3(q.walker.z)]; B.walkerY = r3(q.walker.y); B.area = q.areaId; B.stateAtArrival = q.stateId;
      X.pos = B.pos; X.fromUsualStandM = r3(Math.hypot(q.walker.x - 0, q.walker.z + 108.5));
      await w.lookAt([0, -2.125, -110.25], true);
      await point284('right', [0, -2.125, -110.25]);
      await e.step(6, 2);
      X.wordsBefore = await words284();
${TRY2}      const ok = (z) => z.m.sarcophagusUnlocked === true;
      X.worked = ok(q) || await try284b(X, 'standing press: trigger of the empty hand held before the chest', () => w.use('right'), ok);
      if (!X.worked) X.worked = await try284b(X, 'standing press: grip of the empty hand, then its trigger', () => gripOrUse('right'), ok);
      if (!X.worked) { X.wordsAfterFail = await words284(); await still284('unlock'); }
      await upright();
      console.log('494XA284 | burial unlock ' + JSON.stringify(X));
    }
    let act = N284.burial.unlock.rawActs || [];
    s = await state();
    if (!s.m.sarcophagusUnlocked) {
      await go([0, -108.5], { stop: 0.15 });
      await reach('right', [0, -2.0, -109.2]);
      act = await emptyHandUse('right');
      s = await state();
    }
    if (!s.m.sarcophagusUnlocked) {
`);

swap("    await go([-1.312, -110.25], { stop: 0.15 });\n    await reach('right', [-0.75, -2.1, -110.25]);\n", `    {
      const B = N284.burial; const X = B.lid;
      let q = await state();
      if (Math.abs(q.walker.x) > 0.3 || q.walker.z < -108.8) await go([-1.3, -108.55], { stop: 0.15 });
      await go(B.stand, { stop: 0.05 });
      await e.step(90, 6); // a breath between the unlock and the next press
      q = await state();
      X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.fromUsualStandM = r3(Math.hypot(q.walker.x + 1.312, q.walker.z + 110.25));
      await w.lookAt([0, -2.125, -110.25], true);
      await point284('right', [0, -2.125, -110.25]);
      await e.step(6, 2);
      X.wordsBefore = await words284();
${TRY2}      const ok = (z) => z.m.sarcophagusLidOpenProgress > 0;
      X.worked = ok(q) || await try284b(X, 'standing press: trigger of the empty hand held before the chest', () => w.use('right'), ok);
      if (!X.worked) X.worked = await try284b(X, 'standing press: grip of the empty hand, then its trigger', () => gripOrUse('right'), ok);
      if (!X.worked) { X.wordsAfterFail = await words284(); await still284('lid'); }
      await upright();
      console.log('494XA284 | burial lid ' + JSON.stringify(X));
    }
    let act = N284.burial.lid.rawActs || [];
    s = await state();
    if (s.m.sarcophagusLidOpenProgress === 0) {
    await go([-1.312, -110.25], { stop: 0.15 });
    await reach('right', [-0.75, -2.1, -110.25]);
`);
swap("    let act = await emptyHandUse('right');\n    s = await state();\n    if (s.m.sarcophagusLidOpenProgress === 0) {\n      act = await gripOrUse('right');\n      s = await state();\n    }\n", "    act = await emptyHandUse('right');\n    s = await state();\n    if (s.m.sarcophagusLidOpenProgress === 0) {\n      act = await gripOrUse('right');\n      s = await state();\n    }\n    }\n");

swap("    await go([-1.312, -111.0], { stop: 0.2 });\n    let lifted = false;\n    let lastAct = 'none';\n", `    {
      const B = N284.burial; const X = B.mask;
      let q = await state();
      if (Math.abs(q.walker.x) > 0.3 || q.walker.z < -108.8) await go([-1.3, -108.55], { stop: 0.15 });
      await go(B.stand, { stop: 0.05 });
      q = await state();
      X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.fromUsualStandM = r3(Math.hypot(q.walker.x + 1.312, q.walker.z + 111.0)); X.lidOpen = r3(q.m.sarcophagusLidOpenProgress);
      const mp = (await e.report()).tools.mask.position;
      X.maskAt = mp.map(r3); X.fromMaskM = r3(Math.hypot(q.walker.x - mp[0], q.walker.z - mp[2]));
      await w.lookAt([mp[0], mp[1], mp[2]], true);
      await point284('right', [mp[0], mp[1], mp[2]]);
      await e.step(6, 2);
      X.wordsBefore = await words284();
      let waits = 0; let nones = 0;
      for (let n = 0; n < 80 && !X.worked && nones < 3; n++) {
        const a = await w.use('right');
        await e.step(2, 2);
        q = await state();
        X.lastAct = one(a);
        if (q.m.escapeActive === true) { X.worked = true; break; }
        if (X.lastAct.includes('lift_mask_waiting')) { waits++; await sleep(500); await e.step(30, 4); } else { nones++; await e.step(30, 4); }
      }
      X.tries.push({ way: 'standing press: head turned to the mask, trigger of the empty hand held before the chest', acts: X.lastAct, waitsForEscapeRoute: waits, pressesWithNoAnswer: nones, done: X.worked });
      if (!X.worked) { X.wordsAfterFail = await words284(); await still284('mask'); await upright(); }
      console.log('494XA284 | burial mask ' + JSON.stringify(X));
    }
    let lifted = N284.burial.mask.worked === true;
    let lastAct = N284.burial.mask.lastAct || 'none';
    if (!lifted) await go([-1.312, -111.0], { stop: 0.2 });
`);

writeFileSync(path, t);
console.log('494XA284 | places of Order 284 written into ' + path);

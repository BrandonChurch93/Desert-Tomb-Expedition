#!/usr/bin/env node
// Job 494xa (measure only), Lead Order 287 (Dec 29, orders file 126): make-places-285.mjs again for the tip that
// moved the Burial words (Order 286), TRACKED HANDS walk. Rewrites, for ONE run, the generated headset drive
// tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs:
//   1. Hall of Pillars: as Order 285 (far end of the right trough, [1.6, -51.3], standing pinch out of touch reach,
//      then touch, then touch and pinch, then the drive's usual way). One still.
//   2. Burial Chamber: he stands at the centre front of the dais, [0, -108.67]. For the unlock, the lid and the mask:
//      hands hanging, the head turned to the word line that stands in the scene, the game's session report read
//      (where the line stands, whether all of it falls inside each eye's picture), one still of the page (both
//      eyes), then one standing pinch of the empty hand held before the chest; the drive's usual way if it fails.
// No probe: the report is the game's own (sessionReport=1). The words themselves are read by eye from the stills.
// No state is patched and the walker is not placed. Every marker must be found exactly once, or this stops.
// Usage: node tools/measure-494xa/make-torch-drive.mjs && node tools/measure-494xa/make-places-287.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..');
const path = join(TOOLS, 'emulator-full-playthrough-494tc-touch-walltorches.generated.mjs');
let t = readFileSync(path, 'utf8');
const swap = (find, to) => { if (t.split(find).length !== 2) throw new Error('marker not found exactly once: ' + find.slice(0, 90)); t = t.replace(find, () => to); };

// ---- shared ----
swap("const w = wearer(e, config);\n", `const w = wearer(e, config);
// ---- 494xa Order 287 (added by tools/measure-494xa/make-places-287.mjs) ----
const N287 = {
  order: 287, kind,
  pillars: { stand: [1.6, -51.3], usualStand: [-1.6, -29.6], tries: [], worked: false, by: null },
  burial: { stand: [0, -108.67], unlock: { tries: [], worked: false }, lid: { tries: [], worked: false }, mask: { tries: [], worked: false } },
  stills: [],
};
out.order287 = N287;
const r3 = (v) => Math.round(v * 1000) / 1000;
const ans287 = (a) => (Array.isArray(a) ? a.map((x) => x.action + ': ' + x.detail) : [String(a)]);
// what the game's own session report says stands in the scene: its messages, and its word sprites (no text in the report)
const seen287 = async () => {
  const r = await e.report();
  const inView = (v) => !!v && Array.isArray(v.rect) && v.depth > -1 && v.depth < 1 && v.rect[2] > -1 && v.rect[0] < 1 && v.rect[3] > -1 && v.rect[1] < 1;
  const whole = (v) => !!v && Array.isArray(v.rect) && v.depth > -1 && v.depth < 1 && v.rect[0] >= -1 && v.rect[2] <= 1 && v.rect[1] >= -1 && v.rect[3] <= 1;
  return {
    messages: (r.messages || []).map((m) => ({ text: m.text, thing: m.thing, opacity: r3(m.opacity ?? 1), at: (m.worldPosition || []).map(r3) })),
    sprites: (r.words || []).filter((x) => x.visible && x.opacity > 0.02).map((x) => ({
      at: x.position.map(r3), size: x.size.map(r3), opacity: r3(x.opacity),
      fromWalkerM: r3(Math.hypot(x.position[0] - r.walker.x, x.position[2] - r.walker.z)),
      inViewLeftRight: (x.inEyes || []).map(inView), wholeInViewLeftRight: (x.inEyes || []).map(whole),
      heightDeg: (x.inEyes || []).map((v) => r3(v.heightDeg)), heightPx: (x.inEyes || []).map((v) => Math.round(v.heightPx)),
    })),
  };
};
// turns the head to the word sprite nearest to a point (or to the point, when no sprite stands), and says which
const lookWord287 = async (near) => {
  const r = await e.report();
  const list = (r.words || []).filter((x) => x.visible && x.opacity > 0.02);
  let best = null; let bd = Infinity;
  for (const x of list) { const d = Math.hypot(x.position[0] - near[0], x.position[1] - near[1], x.position[2] - near[2]); if (d < bd) { bd = d; best = x; } }
  if (bd > 3) best = null; // a word far from the place is not this place's prompt
  const p = best ? best.position : near;
  await w.lookAt(p, true);
  return { lookedAt: p.map(r3), sprite: !!best, spriteFromExpectedM: best ? r3(bd) : null };
};
const still287 = async (name) => {
  if (!process.env.DTE_OUT || N287.stills.some((x) => x.name === name)) return;
  const rec = { name };
  try {
    const { readdirSync } = await import('node:fs');
    const d = readdirSync(process.env.DTE_OUT)[0];
    rec.file = 'still-287-' + name + '.png';
    await e.page.screenshot({ path: join(process.env.DTE_OUT, d, rec.file), timeout: 15000 });
  } catch (x) { rec.error = String(x?.message ?? x).slice(0, 200); }
  N287.stills.push(rec);
};
// The pressing hand held before the chest toward a point: 0.45 m ahead of the head, 0.3 m under it (not at the belt).
const point287 = async (side, target) => {
  const r = await e.report();
  const dx = target[0] - r.rig.x; const dz = target[2] - r.rig.z; const dl = Math.hypot(dx, dz) || 1;
  const pt = [r.rig.x + (dx / dl) * 0.45, r.rig.y + 1.6 - 0.3, r.rig.z + (dz / dl) * 0.45];
  await w.hand(side, pt);
  return pt;
};
// one press of an empty hand: a pinch closed and let go (tracked hands), a trigger pressed and let go (controllers)
const press287 = (side) => emptyHandUse(side);
const boxFar287 = (p, c, h) => Math.hypot(Math.max(0, Math.abs(p[0] - c[0]) - h[0]), Math.max(0, Math.abs(p[1] - c[1]) - h[1]), Math.max(0, Math.abs(p[2] - c[2]) - h[2]));
`);

// ---- place 1: Hall of Pillars, far end of the right trough ----
swap("    await go(PILLARS_TROUGH_STAND, { stop: 0.15 });\n    await reach('left', PILLARS_TROUGH_POS);\n    s = await state();\n", `    {
      const P = N287.pillars;
      const TC = [2.55, -3.15, -46.225]; const TH = [0.3, 0.35, 5.775]; // the right far trough: centre and half sizes
      await go([0, -30.5], { stop: 0.3 });
      await go([0, -44.0], { stop: 0.3 });
      await go([1.25, -47.5], { stop: 0.2 });
      await go(P.stand, { stop: 0.1 });
      let q = await state();
      P.pos = [r3(q.walker.x), r3(q.walker.z)]; P.area = q.areaId; P.stateAtArrival = q.stateId;
      P.fromUsualStandM = r3(Math.hypot(q.walker.x - P.usualStand[0], q.walker.z - P.usualStand[1]));
      P.toRightTroughCentreLineM = r3(Math.abs(2.55 - q.walker.x));
      P.fromTroughFarEndM = r3(Math.abs(-52.0 - q.walker.z));
      P.torch = q.inv.torch.location + (q.inv.torch.lit ? ' lit' : ' unlit');
      P.litOnArrival = q.m.pillarsOilLit === true;
      // body still facing down the hall, hands hanging; only the head turns to the words by the trough
      await e.step(30, 6);
      P.look = await lookWord287([2.55, -2.5, q.walker.z]);
      await e.step(12, 4);
      q = await state();
      const r0 = await e.report();
      const tp = r0.tools.torch.position || [];
      P.torchToTroughM = tp.length === 3 ? r3(boxFar287(tp, TC, TH)) : null;
      P.seenBefore = await seen287();
      if (!q.m.pillarsOilLit) await still287('pillars');
      P.litBeforePress = q.m.pillarsOilLit === true;
      const try287 = async (way, fn) => {
        if (q.m.pillarsOilLit) return;
        const a = await fn();
        await e.step(2, 2);
        q = await state();
        P.tries.push({ way, answers: ans287(a), lit: q.m.pillarsOilLit === true });
        if (q.m.pillarsOilLit && !P.by) P.by = way;
      };
      if (P.litOnArrival || P.litBeforePress) P.by = 'lit with no press as he came to stand there (torch touch)';
      await try287('standing press: the empty hand held before the chest down the hall, pressed once; the torch hand hanging', async () => {
        const pt = await point287('right', [q.walker.x, 0, q.walker.z - 1]);
        P.pressHandToTroughM = r3(boxFar287(pt, TC, TH));
        await e.step(1);
        return press287('right');
      });
      await try287('touch: the torch hand held down to the trough, no press', async () => { const x = await reach('left', [2.25, -2.6, q.walker.z]); await e.step(6, 2); return 'far=' + r3(x.far) + (x.bent ? ' bent' : ''); });
      await try287('touch and press: the torch hand at the trough, the empty hand pressed once', () => press287('right'));
      P.worked = q.m.pillarsOilLit === true;
      if (!P.worked) P.seenAfterFail = await seen287();
      await upright();
      console.log('494XA287 | pillars ' + JSON.stringify(P));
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
const TRY2 = `      const try287b = async (X, way, fn, done) => {
        const a = await fn();
        await e.step(2, 2);
        q = await state();
        X.tries.push({ way, answers: ans287(a), done: done(q) });
        if (Array.isArray(a) && a.length) X.rawActs = a;
        return done(q);
      };
`;
const PRESS1 = "'standing press: the empty hand held before the chest, pressed once'";
const PRESS2 = "'standing press again, one second later'";
swap("    await go([0, -108.5], { stop: 0.15 });\n    await reach('right', [0, -2.0, -109.2]);\n    let act = await emptyHandUse('right');\n    s = await state();\n    if (!s.m.sarcophagusUnlocked) {\n", `    {
      const B = N287.burial; const X = B.unlock;
      await go(B.stand, { stop: 0.08 });
      let q = await state();
      B.pos = [r3(q.walker.x), r3(q.walker.z)]; B.walkerY = r3(q.walker.y); B.area = q.areaId; B.stateAtArrival = q.stateId;
      X.pos = B.pos; X.fromUsualStandM = r3(Math.hypot(q.walker.x - 0, q.walker.z + 108.5));
      await w.lookAt([0, -2.125, -110.25], true);
      await e.step(30, 6);
      X.seenLookingAtSarcophagus = await seen287();
      X.look = await lookWord287([0, -1.75, -109.88]);
      await e.step(12, 4);
      X.seenBefore = await seen287();
      if (!q.m.sarcophagusUnlocked) await still287('burial-unlock');
      await point287('right', [0, -2.125, -110.25]);
      await e.step(2, 2);
${TRY2}      const ok = (z) => z.m.sarcophagusUnlocked === true;
      X.worked = ok(q) || await try287b(X, ${PRESS1}, () => press287('right'), ok);
      if (!X.worked) { await e.step(60, 6); X.worked = await try287b(X, ${PRESS2}, () => press287('right'), ok); }
      if (!X.worked) X.seenAfterFail = await seen287();
      await upright();
      console.log('494XA287 | burial unlock ' + JSON.stringify(X));
    }
    let act = N287.burial.unlock.rawActs || [];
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
      const B = N287.burial; const X = B.lid;
      let q = await state();
      if (Math.abs(q.walker.x) > 0.3 || q.walker.z < -108.8) await go([-1.3, -108.55], { stop: 0.15 });
      await go(B.stand, { stop: 0.08 });
      await e.step(90, 6); // a breath between the unlock and the next press
      q = await state();
      X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.fromUsualStandM = r3(Math.hypot(q.walker.x + 1.312, q.walker.z + 110.25));
      await w.lookAt([0, -2.125, -110.25], true);
      await e.step(12, 4);
      X.seenLookingAtSarcophagus = await seen287();
      X.look = await lookWord287([0, -1.75, -110.0]);
      await e.step(12, 4);
      X.seenBefore = await seen287();
      if (!(q.m.sarcophagusLidOpenProgress > 0)) await still287('burial-lid');
      await point287('right', [0, -2.125, -110.25]);
      await e.step(2, 2);
${TRY2}      const ok = (z) => z.m.sarcophagusLidOpenProgress > 0;
      X.worked = ok(q) || await try287b(X, ${PRESS1}, () => press287('right'), ok);
      if (!X.worked) { await e.step(60, 6); X.worked = await try287b(X, ${PRESS2}, () => press287('right'), ok); }
      if (!X.worked) X.seenAfterFail = await seen287();
      await upright();
      console.log('494XA287 | burial lid ' + JSON.stringify(X));
    }
    let act = N287.burial.lid.rawActs || [];
    s = await state();
    if (s.m.sarcophagusLidOpenProgress === 0) {
    await go([-1.312, -110.25], { stop: 0.15 });
    await reach('right', [-0.75, -2.1, -110.25]);
`);
swap("    let act = await emptyHandUse('right');\n    s = await state();\n    if (s.m.sarcophagusLidOpenProgress === 0) {\n      act = await gripOrUse('right');\n      s = await state();\n    }\n", "    act = await emptyHandUse('right');\n    s = await state();\n    if (s.m.sarcophagusLidOpenProgress === 0) {\n      act = await gripOrUse('right');\n      s = await state();\n    }\n    }\n");

swap("    await go([-1.312, -111.0], { stop: 0.2 });\n    let lifted = false;\n    let lastAct = 'none';\n", `    {
      const B = N287.burial; const X = B.mask;
      let q = await state();
      if (Math.abs(q.walker.x) > 0.3 || q.walker.z < -108.8) await go([-1.3, -108.55], { stop: 0.15 });
      await go(B.stand, { stop: 0.08 });
      q = await state();
      X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.fromUsualStandM = r3(Math.hypot(q.walker.x + 1.312, q.walker.z + 111.0)); X.lidOpen = r3(q.m.sarcophagusLidOpenProgress);
      const mp = (await e.report()).tools.mask.position;
      X.maskAt = mp.map(r3); X.fromMaskM = r3(Math.hypot(q.walker.x - mp[0], q.walker.z - mp[2]));
      await w.lookAt([0, -2.125, -110.25], true);
      // the mask's words come when the lid stands open: up to 4 s for them
      X.waitedTicksForWords = 0;
      for (let n = 0; n < 20; n++) { if ((await seen287()).sprites.length) break; await e.step(12, 4); X.waitedTicksForWords += 12; }
      X.seenLookingAtSarcophagus = await seen287();
      X.look = await lookWord287([0, -1.75, -110.15]);
      await e.step(12, 4);
      X.seenBefore = await seen287();
      if (q.m.escapeActive !== true) await still287('burial-mask');
      await w.lookAt([mp[0], mp[1], mp[2]], true);
      await point287('right', [mp[0], mp[1], mp[2]]);
      await e.step(12, 4);
      let waits = 0; let nones = 0; const answers = [];
      for (let n = 0; n < 80 && !X.worked && nones < 3; n++) {
        // tracked hands: the pinch is closed and kept closed if the mask comes; controllers: the trigger
        const a = kind === 'hand' ? await w.grip('right', 1) : await w.use('right');
        await e.step(2, 2);
        q = await state();
        X.lastAct = one(a);
        if (answers.length < 6) answers.push(...ans287(a));
        if (q.m.escapeActive === true) { X.worked = true; break; }
        if (kind === 'hand') await w.grip('right', 0);
        if (X.lastAct.includes('lift_mask_waiting')) { waits++; await sleep(500); await e.step(30, 4); } else { nones++; await e.step(30, 4); }
      }
      X.tries.push({ way: 'standing press: head turned to the mask, the empty hand held before the chest, ' + (kind === 'hand' ? 'pinch closed and kept' : 'trigger'), answers, waitsForEscapeRoute: waits, pressesWithNoAnswer: nones, done: X.worked });
      if (!X.worked) { X.seenAfterFail = await seen287(); await upright(); }
      console.log('494XA287 | burial mask ' + JSON.stringify(X));
    }
    let lifted = N287.burial.mask.worked === true;
    let lastAct = N287.burial.mask.lastAct || 'none';
    if (!lifted) await go([-1.312, -111.0], { stop: 0.2 });
`);

writeFileSync(path, t);
console.log('494XA287 | places of Order 287 written into ' + path);

#!/usr/bin/env node
// Job 494xa (measure only), Lead Order 296 (Dec 29, orders file 128): the four spots where the first-visit desktop
// pass got stuck, looked at in the software headset. Rewrites, for ONE run, the generated headset drive
// tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs. Mode is the first argument:
//   main  : the whole walk, camp to the canyon mouth, with
//           1. Hall of Pillars, RIGHT trough: a stand by the near part ([1.6, -35.5]) and, tracked hands only, by the far
//              end ([1.6, -51.3]); at each the word line is looked at and one still taken. Controllers press at the near
//              stand, tracked hands at the far end (one standing press, then the fall-backs of Order 287).
//           2. Gallery: as the scorpion comes out he stands 3.8 m from it (still), then 3.2 m (still), then the drive's
//              usual fight.
//           3. Burial: the unlock from the centre front of the dais, as Order 287 (still, one standing press).
//   bar   : SIDE TEST. The pry bar is left in the Key Room gears; the same two stands before the scorpion with a still
//           each, one standing press, the drive's usual strike once, then the run ENDS (planned).
//   nokey : SIDE TEST. The tomb key is never taken; the walk goes on to the Burial Chamber, the sarcophagus line is
//           looked at from the dais front (still), one standing press and the drive's usual press, then the run ENDS.
//   close : SIDE TEST. The pry bar carried (on the belt), the lit torch in the other hand: after the two stands he walks
//           at the scorpion (it backs away from the torch) until he is within 3.5 m of it, a quick still each time (up to
//           four), then the drive's usual fight, and the run ENDS when the scorpion is beaten (planned).
//   dropkey : SIDE TEST (the one retry of "nokey", which stopped at the Key Room's far door: that door stays shut until
//           the gears are jammed, and the trap starts only when the key is taken). The tomb key is taken, then let go
//           with the hand held out to the side, away from the belt, so it lies on the Key Room floor and stays there;
//           everything else as usual up to the sarcophagus, where the run ENDS as in "nokey".
//   main301 : Lead Order 301: the whole walk exactly as "main", plus three stills that add no walking (the head turns
//           only): the Hall of Pillars just after the oil lights (still pillars-oil-lit), and the Gallery of Kings with
//           all wall torches lit, from where the last torch was lit: looking back up the hall (the drive's own look,
//           still gallery-torches-lit) and across to the kings of the other wall (still gallery-kings-across).
//   pill310 : Pillars builder's Order 310 request (short walk): exactly as "main301" from the Dig Camp up to the step
//           enter_bridge (through the open far door of the Hall of Pillars, to z -55), then 2 s more of frames there,
//           and the run ENDS (planned). Nothing after the Hall of Pillars is walked.
//   main325 : Lead Order 325: the whole walk as "main301", with two word lines looked at more closely. The exact text of
//           each line is read by the probe (DTE_PROMPTS=1, promptsNow) as well as by eye from the stills.
//           1. Hall of Pillars, RIGHT trough: no press at the near stand; then, controllers too, three stands level with
//              the far end (z -51.3; the trough ends at z -52.0): 2.05 m, 1.70 m and 0.95 m from the trough's centre
//              line, the words read at each, a still at each, and the one standing press at the last.
//           2. Gallery: after the two stands the pry bar is drawn from the belt into the right hand (guarded: if it
//              does not come, the walk goes on), then he walks at the scorpion in steps of 0.3 m (it backs away from
//              the lit torch) and the words are read at each step until the in-reach line stands (or 3.3 m), one quick
//              still there; the bar goes back to the belt and the drive's usual fight follows.
//           The other modes' generated drives are unchanged by this mode (every addition is written for main325 only).
//   main329 : Lead Order 329: the whole walk of "main325", unchanged, plus the Hall of Pillars mirror-count line: after each
//           of the first three mirrors is turned the wearer stands where the turn was made, the head turns to the word line
//           that stands ahead (or straight ahead when none stands), and the words in view are read; after the third turn
//           ("Mirrors turned: 3 of 4. One is still dark." is the line looked for) one still is taken (mirror-count).
//           Nothing is pressed and no step is added elsewhere. Kept in order296.mirrors.
//   main333 : Lead Order 333: the whole walk of "main329", unchanged, plus the words beside the Gallery wall torches: at each
//           of the 16 wall torches the words standing in view are read where the wearer has stopped beside it, before the
//           carried torch is held up (before), right after the torch is seen lit (after) and once more as he straightens
//           up (after2). No step is added for these reads. At the FIRST torch only, before it is lit, the head turns to
//           the word line and one still is taken (gallery-torch-line). Nothing is pressed. Kept in order296.torches333.
// No probe: the report is the game's own (sessionReport=1). The words themselves are read by eye from the stills.
// No state is patched and the walker is not placed. Every marker must be found exactly once, or this stops.
// Usage: node tools/measure-494xa/make-torch-drive.mjs && node tools/measure-494xa/make-places-296.mjs <main|main301|bar|nokey|close|dropkey|pill310>
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const MODE = process.argv[2];
if (!['main', 'main301', 'bar', 'nokey', 'close', 'dropkey', 'pill310', 'main325', 'main329', 'main333'].includes(MODE)) { console.error('mode must be main, main301, bar, nokey, close, dropkey, pill310, main325, main329 or main333'); process.exit(2); }
const M333 = MODE === 'main333';
const M329 = MODE === 'main329' || M333;
const M325 = MODE === 'main325' || M329;
const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..');
const path = join(TOOLS, 'emulator-full-playthrough-494tc-touch-walltorches.generated.mjs');
let t = readFileSync(path, 'utf8');
const swap = (find, to) => { if (t.split(find).length !== 2) throw new Error('marker not found exactly once: ' + find.slice(0, 90)); t = t.replace(find, () => to); };
// replaces everything from the marker `from` up to (not including) the marker `upTo`
const cut = (from, upTo, to) => {
  if (t.split(from).length !== 2 || t.split(upTo).length !== 2) throw new Error('range marker not found exactly once: ' + from.slice(0, 60) + ' .. ' + upTo.slice(0, 60));
  const a = t.indexOf(from); const b = t.indexOf(upTo);
  if (b <= a) throw new Error('range markers in the wrong order');
  t = t.slice(0, a) + to + t.slice(b);
};

// ---- shared ----
swap("const w = wearer(e, config);\n", `const w = wearer(e, config);
// ---- 494xa Order 296 (added by tools/measure-494xa/make-places-296.mjs, mode ${MODE}) ----
const MODE296 = '${MODE}';
const N296 = {
  order: 296, mode: MODE296, kind,
  pillars: { near: { stand: [1.6, -35.5], tries: [], worked: false, by: null }, far: { stand: [1.6, -51.3], tries: [], worked: false, by: null } },
  scorpion: { mid: {}, near: {}, acts: [] },
  bar: { close: {} },
  burial: { stand: [0, -108.67], unlock: { tries: [], worked: false } },
  stills: [],
};
out.order296 = N296;
const r3 = (v) => Math.round(v * 1000) / 1000;
const ans296 = (a) => (Array.isArray(a) ? a.map((x) => x.action + ': ' + x.detail) : [String(a)]);
// what the game's own session report says stands in the scene: its messages, and its word sprites (no text in the report)
const seen296 = async () => {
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
const lookWord296 = async (near) => {
  const r = await e.report();
  const list = (r.words || []).filter((x) => x.visible && x.opacity > 0.02);
  let best = null; let bd = Infinity;
  for (const x of list) { const d = Math.hypot(x.position[0] - near[0], x.position[1] - near[1], x.position[2] - near[2]); if (d < bd) { bd = d; best = x; } }
  if (bd > 3) best = null; // a word far from the place is not this place's prompt
  const p = best ? best.position : near;
  await w.lookAt(p, true);
  return { lookedAt: p.map(r3), sprite: !!best, spriteFromExpectedM: best ? r3(bd) : null };
};
const still296 = async (name) => {
  if (!process.env.DTE_OUT || N296.stills.some((x) => x.name === name)) return;
  const rec = { name };
  try {
    const { readdirSync } = await import('node:fs');
    const d = readdirSync(process.env.DTE_OUT)[0];
    rec.file = 'still-296-' + name + '.png';
    await e.page.screenshot({ path: join(process.env.DTE_OUT, d, rec.file), timeout: 15000 });
  } catch (x) { rec.error = String(x?.message ?? x).slice(0, 200); }
  N296.stills.push(rec);
};
// The pressing hand held before the chest toward a point: 0.45 m ahead of the head, 0.3 m under it (not at the belt).
const point296 = async (side, target) => {
  const r = await e.report();
  const dx = target[0] - r.rig.x; const dz = target[2] - r.rig.z; const dl = Math.hypot(dx, dz) || 1;
  const pt = [r.rig.x + (dx / dl) * 0.45, r.rig.y + 1.6 - 0.3, r.rig.z + (dz / dl) * 0.45];
  await w.hand(side, pt);
  return pt;
};
// one press of an empty hand: a pinch closed and let go (tracked hands), a trigger pressed and let go (controllers)
const press296 = (side) => emptyHandUse(side);
const boxFar296 = (p, c, h) => Math.hypot(Math.max(0, Math.abs(p[0] - c[0]) - h[0]), Math.max(0, Math.abs(p[1] - c[1]) - h[1]), Math.max(0, Math.abs(p[2] - c[2]) - h[2]));
// a stand before the scorpion: hands hanging, the head turned to the word line that stands 1.25 m ahead, one still
const readScorpion296 = async (X, name) => {
  await upright();
  let q = await state();
  const sp = q.m.scorpionPosition ?? [0, -2.9, -98.8];
  X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.emerged = q.m.scorpionEmerged === true; X.state = q.stateId;
  X.scorpionAt = sp.map(r3); X.toScorpionM = r3(Math.hypot(sp[0] - q.walker.x, sp[2] - q.walker.z));
  X.prybar = q.inv.prybar.location; X.torch = q.inv.torch.location + (q.inv.torch.lit ? ' lit' : ' unlit');
  await e.step(20, 4);
  X.look = await lookWord296([q.walker.x, q.walker.y + 1.56, q.walker.z - 1.25]);
  await e.step(12, 4);
  X.seen = await seen296();
  q = await state();
  const sp2 = q.m.scorpionPosition ?? sp;
  X.toScorpionAtStillM = r3(Math.hypot(sp2[0] - q.walker.x, sp2[2] - q.walker.z)); X.setBacksAtStill = q.d.setBackCount; X.defeated = q.m.scorpionDefeated === true;
  await still296(name);
};
// the same, quickly (the scorpion backs away from the lit torch): no wait before the look, 3 ticks before the still
const quickScorpion296 = async (X, name) => {
  await upright();
  let q = await state();
  const sp = q.m.scorpionPosition ?? [0, -2.9, -98.8];
  X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.state = q.stateId;
  X.scorpionAt = sp.map(r3); X.toScorpionM = r3(Math.hypot(sp[0] - q.walker.x, sp[2] - q.walker.z));
  X.prybar = q.inv.prybar.location; X.torch = q.inv.torch.location + (q.inv.torch.lit ? ' lit' : ' unlit');
  X.look = await lookWord296([q.walker.x, q.walker.y + 1.56, q.walker.z - 1.25]);
  await e.step(3, 3);
  X.seen = await seen296();
  q = await state();
  const sp2 = q.m.scorpionPosition ?? sp;
  X.toScorpionAtStillM = r3(Math.hypot(sp2[0] - q.walker.x, sp2[2] - q.walker.z)); X.setBacksAtStill = q.d.setBackCount; X.defeated = q.m.scorpionDefeated === true;
  await still296(name);
  q = await state();
  const sp3 = q.m.scorpionPosition ?? sp2;
  X.toScorpionAfterStillM = r3(Math.hypot(sp3[0] - q.walker.x, sp3[2] - q.walker.z));
};
`);

// ---- Order 325 (main325 only): the exact text of the world messages that stand visible right now ----
if (M325) {
  swap("const r3 = (v) => Math.round(v * 1000) / 1000;\n", `const r3 = (v) => Math.round(v * 1000) / 1000;
const words325 = async () => { try { return await e.page.evaluate(() => (window.__P494__ && window.__P494__.promptsNow ? window.__P494__.promptsNow() : null)); } catch (x) { return { err: String(x?.message ?? x).slice(0, 120) }; } };
`);
  const a325 = "  X.seen = await seen296();\n  q = await state();\n  const sp2 = q.m.scorpionPosition ?? sp;\n";
  if (t.split(a325).length !== 3) throw new Error('marker of the two scorpion readers not found exactly twice');
  t = t.split(a325).join("  X.seen = await seen296();\n  X.words = await words325();\n  q = await state();\n  const sp2 = q.m.scorpionPosition ?? sp;\n");
}

// ---- Order 329 (main329 only): the mirror-count line after each of the first three mirror turns ----
if (M329) {
  swap("      mActs.push(one(a));\n      await upright();\n      await e.step(2, 2);\n    }\n", `      mActs.push(one(a));
      await upright();
      await e.step(2, 2);
      if (i < 3) {
        const X = { turn: i + 1 };
        try {
          let q = await state();
          const al = Array.isArray(q.m.mirrorsAligned) ? q.m.mirrorsAligned : [];
          X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.state = q.stateId; X.turned = al.filter(Boolean).length; X.aligned = al.slice();
          X.toNearestDarkMirrorM = r3(Math.min(...PILLARS_MIRRORS.map((mm, j) => (al[j] ? Infinity : Math.hypot(mm[0] - q.walker.x, mm[1] - q.walker.z)))));
          const yaw = typeof q.walker.yaw === 'number' ? q.walker.yaw : 0; X.walkerYaw = r3(yaw);
          await e.step(i === 2 ? 30 : 12, 6);
          X.look = await lookWord296([q.walker.x - Math.sin(yaw) * 1.25, q.walker.y + 1.56, q.walker.z - Math.cos(yaw) * 1.25]);
          await e.step(i === 2 ? 12 : 6, 4);
          X.seen = await seen296();
          X.words = await words325();
          if (i === 2) await still296('mirror-count');
        } catch (x) { X.error = String(x?.message ?? x).slice(0, 200); }
        (N296.mirrors ||= []).push(X);
        await upright();
      }
    }
`);
}

// ---- Order 333 (main333 only): the words beside the Gallery wall torches, before and after each is lit ----
if (M333) {
  swap("    const touchTorches494 = async (from, to) => {\n", `    const torchRead333 = async (fire, stillName) => {
      const X = {};
      try {
        const q = await state();
        X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.state = q.stateId; X.litCount = q.m.galleryTorchesLit.filter(Boolean).length;
        X.toFireM = r3(Math.hypot(fire[0] - q.walker.x, fire[2] - q.walker.z));
        X.torch = q.inv.torch.location + (q.inv.torch.lit ? ' lit' : ' unlit'); X.prybar = q.inv.prybar ? q.inv.prybar.location : null;
        if (stillName) { X.look = await lookWord296(fire); await e.step(12, 4); }
        X.seen = await seen296();
        X.words = await words325();
        if (stillName) await still296(stillName);
      } catch (x) { X.error = String(x?.message ?? x).slice(0, 200); }
      return X;
    };
    const touchTorches494 = async (from, to) => {
`);
  swap("          await go([side * (n === 1 ? 2.6 : 2.8), TZ494[i] + (i === 7 ? 0.3 : 0)], { stop: n === 1 ? 0.2 : 0.1, maxS: 15 });\n          await w.lookAt(fire);\n", `          await go([side * (n === 1 ? 2.6 : 2.8), TZ494[i] + (i === 7 ? 0.3 : 0)], { stop: n === 1 ? 0.2 : 0.1, maxS: 15 });
          if (n === 1) row.before = await torchRead333(fire, touchLog494.length === 0 ? 'gallery-torch-line' : null);
          await w.lookAt(fire);
`);
  swap("          if (q.m.galleryTorchesLit[idx]) { row.lit = true; row.by = by; row.tick = q.tick; await mk494('torch_lit:' + idx + ':' + n); }\n", `          if (q.m.galleryTorchesLit[idx]) { row.lit = true; row.by = by; row.tick = q.tick; await mk494('torch_lit:' + idx + ':' + n); }
          if (row.lit) row.after = await torchRead333(fire, null);
`);
  swap("        row.litCount = q.m.galleryTorchesLit.filter(Boolean).length;\n        touchLog494.push(row);\n", `        row.litCount = q.m.galleryTorchesLit.filter(Boolean).length;
        if (row.lit) row.after2 = await torchRead333(fire, null);
        (N296.torches333 ||= []).push({ idx: row.idx, side: row.side, pillar: row.pillar, tries: row.tries, lit: row.lit, before: row.before, after: row.after, after2: row.after2 });
        touchLog494.push(row);
`);
}

// ---- spot 1: Hall of Pillars, the right trough (whole walks only) ----
if (MODE === 'main' || MODE === 'main301' || MODE === 'pill310' || M325) {
  swap("    await go(PILLARS_TROUGH_STAND, { stop: 0.15 });\n    await reach('left', PILLARS_TROUGH_POS);\n    s = await state();\n", `    {
      const P = N296.pillars;
      const TN = { c: [2.55, -3.15, -34.025], h: [0.3, 0.35, 5.025] }; // the right trough, near part: centre and half sizes
      const TF = { c: [2.55, -3.15, -46.225], h: [0.3, 0.35, 5.775] }; // the right trough, far part
      // body still facing down the hall, hands hanging; only the head turns to the words by the trough
      const read = async (X, T, name) => {
        let q = await state();
        X.pos = [r3(q.walker.x), r3(q.walker.z)]; X.area = q.areaId; X.stateAtArrival = q.stateId;
        X.toRightTroughCentreLineM = r3(Math.abs(2.55 - q.walker.x));
        X.torch = q.inv.torch.location + (q.inv.torch.lit ? ' lit' : ' unlit');
        X.litOnArrival = q.m.pillarsOilLit === true;
        await e.step(30, 6);
        X.look = await lookWord296([2.55, -2.5, q.walker.z]);
        await e.step(12, 4);
        q = await state();
        const r0 = await e.report();
        const tp = r0.tools.torch.position || [];
        X.torchToTroughM = tp.length === 3 ? r3(boxFar296(tp, T.c, T.h)) : null;
        X.seenBefore = await seen296();
${M325 ? "        X.words = await words325();\n        X.fromTroughFarEndM = r3(Math.abs(-52.0 - q.walker.z));\n" : ''}        X.litBeforePress = q.m.pillarsOilLit === true;
        if (!q.m.pillarsOilLit) await still296(name);
      };
      const press = async (X, T) => {
        let q = await state();
        const tryIt = async (way, fn) => {
          if (q.m.pillarsOilLit) return;
          const a = await fn();
          await e.step(2, 2);
          q = await state();
          X.tries.push({ way, answers: ans296(a), lit: q.m.pillarsOilLit === true });
          if (q.m.pillarsOilLit && !X.by) X.by = way;
        };
        if (X.litOnArrival || X.litBeforePress) X.by = 'lit with no press as he came to stand there (torch touch)';
        await tryIt('standing press: the empty hand held before the chest down the hall, pressed once; the torch hand hanging', async () => {
          const pt = await point296('right', [q.walker.x, 0, q.walker.z - 1]);
          X.pressHandToTroughM = r3(boxFar296(pt, T.c, T.h));
          await e.step(1);
          return press296('right');
        });
        await tryIt('touch: the torch hand held down to the trough, no press', async () => { const x = await reach('left', [2.25, -2.6, q.walker.z]); await e.step(6, 2); return 'far=' + r3(x.far) + (x.bent ? ' bent' : ''); });
        await tryIt('touch and press: the torch hand at the trough, the empty hand pressed once', () => press296('right'));
        X.worked = q.m.pillarsOilLit === true;
        if (!X.worked) X.seenAfterFail = await seen296();
      };
      await go([0, -30.5], { stop: 0.3 });
      await go([0.6, -35.5], { stop: 0.3 });
      await go(P.near.stand, { stop: 0.1 });
      await read(P.near, TN, 'pillars-near');
      ${M325 ? 'P.near.pressedHere = false;' : "if (kind !== 'hand') { P.near.pressedHere = true; await press(P.near, TN); } else P.near.pressedHere = false;"}
      await upright();
      console.log('494XA296 | pillars near ' + JSON.stringify(P.near));
      await go([0, -37.0], { stop: 0.3 });
      if (${M325 ? 'true' : "kind === 'hand'"}) {
        await go([0, -44.0], { stop: 0.3 });
${M325 ? `        P.farOut = { stand: [0.5, -51.3] }; P.farEdge = { stand: [0.85, -51.3] };
        await go([0.3, -50.0], { stop: 0.2 });
        await go(P.farOut.stand, { stop: 0.08 });
        await read(P.farOut, TF, 'pillars-far-out');
        await upright();
        console.log('494XA296 | pillars far out ' + JSON.stringify(P.farOut));
        await go(P.farEdge.stand, { stop: 0.08 });
        await read(P.farEdge, TF, 'pillars-far-edge');
        await upright();
        console.log('494XA296 | pillars far edge ' + JSON.stringify(P.farEdge));
` : '        await go([1.25, -47.5], { stop: 0.2 });\n'}        await go(P.far.stand, { stop: 0.1 });
        await read(P.far, TF, 'pillars-far');
        P.far.fromTroughFarEndM = r3(Math.abs(-52.0 - P.far.pos[1]));
        P.far.pressedHere = true;
        await press(P.far, TF);
        await upright();
        console.log('494XA296 | pillars far ' + JSON.stringify(P.far));
        await go([0, -51.3], { stop: 0.3 });
      }
    }
    s = await state();
    if (!s.m.pillarsOilLit) {
      await go([0, -30.5], { stop: 0.3 });
      await go(PILLARS_TROUGH_STAND, { stop: 0.15 });
      await reach('left', PILLARS_TROUGH_POS);
      s = await state();
    }
`);
}

// ---- side test "nokey": the tomb key is never taken (so no trap, no gears, the pry bar stays on the belt) ----
if (MODE === 'nokey') {
  cut("    await go([0, -67.5], { stop: 0.2 });\n    let r = await e.report();\n    const kp = r.tools.key.position;\n", "    // Walk into Gallery (Door 4 hold may wait for Gallery/Scorpion/Kings)\n", `    await go([0, -67.5], { stop: 0.2 });
    s = await state();
    N296.keyAtKeyRoom = s.inv.key.location; N296.trapAtKeyRoom = s.m.keyRoomTrapActive === true;
    logStep('6', 'key_left_296', s.inv.key.location !== 'rides_at' && s.inv.key.location !== 'main_hand' && s.inv.key.location !== 'other_hand',
      'SIDE TEST 296: the tomb key is not taken. keyLoc=' + s.inv.key.location + ' trap=' + s.m.keyRoomTrapActive, { walker: s.walker });

`);
}

// ---- Order 301: three stills, head turns only ----
if (MODE === 'main301' || MODE === 'pill310' || M325) {
  swap("    if (!ok) throw new Error('STOP at Area 4 pillars_oil_lit');\n", `    if (!ok) throw new Error('STOP at Area 4 pillars_oil_lit');
    {
      await upright();
      const q = await state();
      const to = [0, -2.6, q.walker.z > -45 ? q.walker.z - 9 : q.walker.z + 9];
      await w.lookAt(to, true);
      await e.step(6, 3);
      const q2 = await state();
      N296.pillarsLit = { pos: [r3(q2.walker.x), r3(q2.walker.z)], lookedAt: to.map(r3), lit: q2.m.pillarsOilLit === true, fire: r3(q2.m.pillarsOilFireProgress ?? -1), tick: q2.tick };
      await still296('pillars-oil-lit');
      await upright();
      console.log('494XA296 | pillars lit still ' + JSON.stringify(N296.pillarsLit));
    }
`);
  swap("    await w.lookAt([-1.5, -1.9, -80.0]);\n    await holdWall494(2500);\n", `    await w.lookAt([-1.5, -1.9, -80.0]);
    await holdWall494(2500);
    {
      let q = await state();
      N296.galleryLit = { pos: [r3(q.walker.x), r3(q.walker.z)], lookedAt: [-1.5, -1.9, -80], torchesLit: q.m.galleryTorchesLit.filter(Boolean).length, of: q.m.galleryTorchesLit.length, scorpionDefeated: q.m.scorpionDefeated === true, tick: q.tick };
      await still296('gallery-torches-lit');
      const to = [q.walker.x > 0 ? -3.4 : 3.4, q.walker.y + 1.9, q.walker.z + 3.5];
      await w.lookAt(to, true);
      await e.step(6, 3);
      N296.galleryLit.across = to.map(r3);
      await still296('gallery-kings-across');
      await w.lookAt([-1.5, -1.9, -80.0]);
      await e.step(2, 2);
      console.log('494XA296 | gallery lit stills ' + JSON.stringify(N296.galleryLit));
    }
`);
}

// ---- side test "dropkey": the tomb key is taken and then let go away from the belt (it lies on the Key Room floor) ----
if (MODE === 'dropkey') {
  cut("    // Release right hand at waist so key rides in satchel\n", "    logStep('6', 'take_key', keyOk,", `    // 494xa Order 296 side test: the hand held out to the right at chest height, away from the belt, and opened there
    await w.setHead([0, 1.6, 0]);
    await w.hand('right', [r.walker.x + 0.6, r.walker.y + 1.25, r.walker.z + 0.1]);
    await e.step(2, 2);
    const let296 = await w.grip('right', 0);
    await e.step(6, 6);
    await upright();
    s = await state();
    r = await e.report();
    N296.keyDropped = { answers: ans296(let296), keyLoc: s.inv.key.location, keyAt: (r.tools.key.position || []).map(r3), walker: [r3(s.walker.x), r3(s.walker.z)], trap: s.m.keyRoomTrapActive === true };
    console.log('494XA296 | key let go ' + JSON.stringify(N296.keyDropped));
    const keyOk = s.m.keyRoomTrapActive === true && s.inv.key.location === 'ground';
`);
}

// ---- short walk "pill310": the run ends past the open far door of the Hall of Pillars ----
if (MODE === 'pill310') {
  swap("  if (s.areaId !== '5') throw new Error('STOP at Area 4 enter_bridge');\n", `  if (s.areaId !== '5') throw new Error('STOP at Area 4 enter_bridge');
  await e.step(120, 15);
  s = await state();
  out.sideTest296 = 'ended as planned: short walk 310, through the open far door of the Hall of Pillars';
  console.log('494XA296 | short walk 310 ended at ' + JSON.stringify([r3(s.walker.x), r3(s.walker.z)]) + ' area=' + s.areaId + ' setBacks=' + s.d.setBackCount);
  throw new Error('END of side test 296 (planned): short walk 310, through the open far door of the Hall of Pillars');
`);
}

// ---- side test "bar": the pry bar is left in the gears ----
if (MODE === 'bar') {
  cut("    // Job 494tv (Ruling 538sf Condition g): wait until both Key Room slabs finish lifting\n", "    // Walk into Gallery (Door 4 hold may wait for Gallery/Scorpion/Kings)\n", `    {
      let waitTicks = 0;
      s = await state();
      while (s.m.keyRoomDoorDropProgress > 0 && waitTicks < 360) { await e.step(15, 15); waitTicks += 15; s = await state(); }
      await w.grip('right', 0);
      await e.step(1);
      await upright();
      const r = await e.report();
      N296.bar.leftAt = r.tools.prybar.location; N296.bar.doorsLockedOpen = s.m.keyRoomDoorsLockedOpen === true;
      logStep('6', 'prybar_left_in_gears_296', r.tools.prybar.location === 'gear_recess',
        'SIDE TEST 296: the pry bar is left where it is. loc=' + r.tools.prybar.location + ' waitTicks=' + waitTicks + ' doorsLockedOpen=' + s.m.keyRoomDoorsLockedOpen, { walker: r.walker });
      if (r.tools.prybar.location !== 'gear_recess') throw new Error('STOP side test 296: the pry bar is not in the gears');
    }

`);
}

// ---- spots 2 and 3: the scorpion; two stands as it comes out (all modes) ----
swap("    await go([0, -95.2], { stop: 0.35, run: true });\n    s = await state();\n    let strikes = 0;\n    let loops = 0;\n", `    {
      const S = N296.scorpion;
      await go([0, -94.3], { stop: 0.12 });
      S.beforeTrigger = { emerged: (await state()).m.scorpionEmerged === true };
      await go([0, -95.0], { stop: 0.08 });
      await readScorpion296(S.mid, 'scorpion-mid');
      await go([0, -95.6], { stop: 0.08 });
      await readScorpion296(S.near, 'scorpion-near');
${M325 ? `      {
        // Order 325: the pry bar drawn from the belt into the right hand (guarded), so that the strike line itself can stand
        const D = (S.draw = {});
        try {
          let r = await e.report();
          D.before = r.tools.prybar.location; D.keyBefore = r.tools.key.location;
          if (r.tools.prybar.location === 'rides_at') {
            // the drive's own draw of the Key Room: the right hand closes at the bar's riding point at the waist
            await w.setHead([0, 1.6, 0]);
            D.handFar = r3(await w.hand('right', [r.walker.x, r.walker.y + 0.9, r.walker.z]));
            await e.step(1);
            D.answers = ans296(await w.grip('right', 1));
            await e.step(2, 2);
            r = await e.report();
            D.after = r.tools.prybar.location; D.keyAfter = r.tools.key.location;
            if (r.tools.prybar.location !== 'main_hand') {
              // not the bar: whatever came into the hand goes back to the waist, as the drive stows the key
              await w.hand('right', [r.walker.x, r.walker.y + 0.9, r.walker.z]);
              await e.step(1);
              await w.grip('right', 0);
              await e.step(1);
              r = await e.report();
              D.afterRelease = { prybar: r.tools.prybar.location, key: r.tools.key.location };
            }
          }
        } catch (x) { D.error = String(x?.message ?? x).slice(0, 200); }
        // he walks at the scorpion in small steps; the words are read at every step
        S.approach = [];
        for (let n = 0; n < 22; n++) {
          const q = await state();
          if (q.m.scorpionDefeated) break;
          const sp = q.m.scorpionPosition ?? [0, -2.9, -98.8];
          const d = Math.hypot(sp[0] - q.walker.x, sp[2] - q.walker.z);
          const wd = await words325();
          const texts = Array.isArray(wd) ? wd.map((x) => String(x.text)) : [];
          S.approach.push({ n, pos: [r3(q.walker.x), r3(q.walker.z)], scorpionAt: sp.map(r3), toScorpionM: r3(d), prybar: q.inv.prybar.location, words: wd, setBacks: q.d.setBackCount, tick: q.tick });
          if (texts.some((x) => /Strike scorpion|belt for pry bar/.test(x)) || d <= 3.3) {
            await quickScorpion296((S.edge = {}), 'scorpion-edge');
            break;
          }
          await go([sp[0], Math.min(-72.5, q.walker.z - 0.3)], { stop: 0.08 });
        }
        // the bar back to the belt, as the drive stows it in the Key Room
        try {
          let r = await e.report();
          if (r.tools.prybar.location === 'main_hand') {
            await w.setHead([0, 1.6, 0]);
            await w.hand('right', [r.walker.x, r.walker.y + 0.9, r.walker.z]);
            await e.step(1);
            await w.grip('right', 0);
            await e.step(1);
            r = await e.report();
          }
          S.stow = { prybar: r.tools.prybar.location, key: r.tools.key.location };
          await upright();
        } catch (x) { S.stowError = String(x?.message ?? x).slice(0, 200); }
      }
` : ''}      if (MODE296 === 'close') {
        for (let n = 1; n <= 4; n++) {
          const q = await state();
          if (q.m.scorpionDefeated) break;
          const sp = q.m.scorpionPosition ?? [0, -2.9, -98.8];
          await go([sp[0], Math.min(-72.5, sp[2] + 2.4)], { stop: 0.15, maxS: 15 });
          const X = (S['close' + n] = {});
          await quickScorpion296(X, 'scorpion-close-' + n);
          if (X.toScorpionAtStillM <= 3.5 && X.toScorpionAfterStillM <= 3.5 && X.seen.sprites.length) break;
        }
      }
      console.log('494XA296 | scorpion ' + JSON.stringify(S));
    }
    s = await state();
    let strikes = 0;
    let loops = 0;
    if (MODE296 === 'bar') {
      const X = N296.bar;
      let q = await state();
      const sp = q.m.scorpionPosition ?? [0, -2.9, -98.8];
      await w.lookAt([sp[0], -2.6, sp[2]], true);
      await point296('right', [sp[0], -2.6, sp[2]]);
      await e.step(2, 2);
      const a1 = await press296('right');
      await e.step(2, 2);
      q = await state();
      X.standingPress = { answers: ans296(a1), defeated: q.m.scorpionDefeated === true, prybar: q.inv.prybar.location, setBacks: q.d.setBackCount };
      await upright();
      // the drive's usual strike, once: 1.5 m from it, the hand reached to it, one press
      await go([sp[0], Math.min(-72.5, sp[2] + 1.5)], { stop: 0.35, run: true, maxS: 15 });
      q = await state();
      const sp2 = q.m.scorpionPosition ?? sp;
      await reach('right', [sp2[0], -2.5, sp2[2]]);
      const a2 = await emptyHandUse('right');
      await upright();
      await e.step(15, 4);
      q = await state();
      X.usualStrike = { answers: ans296(a2), defeated: q.m.scorpionDefeated === true, prybar: q.inv.prybar.location, setBacks: q.d.setBackCount, pos: [r3(q.walker.x), r3(q.walker.z)], state: q.stateId };
      await readScorpion296(X.close, 'scorpion-bar-close');
      q = await state();
      X.setBacksAtEnd = q.d.setBackCount; X.stateAtEnd = q.stateId;
      logStep('7', 'side_test_296_prybar_in_gears', q.m.scorpionDefeated !== true, 'SIDE TEST 296 ended as planned. prybar=' + q.inv.prybar.location + ' defeated=' + q.m.scorpionDefeated + ' setBacks=' + q.d.setBackCount, { walker: q.walker });
      console.log('494XA296 | bar ' + JSON.stringify(X));
      out.sideTest296 = 'ended as planned: pry bar left in the Key Room gears, scorpion met';
      throw new Error('END of side test 296 (planned): pry bar left in the Key Room gears, scorpion met');
    }
`);
swap("      const act = await emptyHandUse('right');\n      if (act.some((a) => a.action === 'strike_scorpion')) strikes += 1;\n", "      const act = await emptyHandUse('right');\n      if (N296.scorpion.acts.length < 12) N296.scorpion.acts.push(one(act));\n      if (act.some((a) => a.action === 'strike_scorpion')) strikes += 1;\n");

if (MODE === 'close') {
  swap("    if (!s.m.scorpionDefeated) throw new Error('STOP at Area 7 scorpion_defeated');\n", `    if (!s.m.scorpionDefeated) throw new Error('STOP at Area 7 scorpion_defeated');
    out.sideTest296 = 'ended as planned: scorpion fought with the pry bar carried';
    throw new Error('END of side test 296 (planned): scorpion fought with the pry bar carried');
`);
}

// ---- spot 4: Burial Chamber, the sarcophagus from the centre front of the dais (whole walks and "nokey") ----
if (MODE !== 'bar') {
  swap("    await go([0, -108.5], { stop: 0.15 });\n    await reach('right', [0, -2.0, -109.2]);\n    let act = await emptyHandUse('right');\n    s = await state();\n    if (!s.m.sarcophagusUnlocked) {\n", `    {
      const B = N296.burial; const X = B.unlock;
      await go(B.stand, { stop: 0.08 });
      let q = await state();
      B.pos = [r3(q.walker.x), r3(q.walker.z)]; B.walkerY = r3(q.walker.y); B.area = q.areaId; B.stateAtArrival = q.stateId;
      X.pos = B.pos; X.keyAt = q.inv.key.location; X.oilLit = q.m.burialOilLit === true;
      await w.lookAt([0, -2.125, -110.25], true);
      await e.step(30, 6);
      X.seenLookingAtSarcophagus = await seen296();
      X.look = await lookWord296([0, -1.75, -109.88]);
      await e.step(12, 4);
      X.seenBefore = await seen296();
      if (!q.m.sarcophagusUnlocked) await still296(MODE296 === 'nokey' || MODE296 === 'dropkey' ? 'burial-nokey' : 'burial-unlock');
      await point296('right', [0, -2.125, -110.25]);
      await e.step(2, 2);
      const tryIt = async (way) => {
        const a = await press296('right');
        await e.step(2, 2);
        q = await state();
        X.tries.push({ way, answers: ans296(a), done: q.m.sarcophagusUnlocked === true });
        if (Array.isArray(a) && a.length) X.rawActs = a;
        return q.m.sarcophagusUnlocked === true;
      };
      X.worked = q.m.sarcophagusUnlocked === true || await tryIt('standing press: the empty hand held before the chest, pressed once');
      if (!X.worked) { await e.step(60, 6); X.worked = await tryIt('standing press again, one second later'); }
      if (!X.worked) X.seenAfterFail = await seen296();
      await upright();
      if (MODE296 === 'nokey' || MODE296 === 'dropkey') {
        // the drive's usual way too, once: the hand reached to the lock, one press
        await go([0, -108.5], { stop: 0.15 });
        await reach('right', [0, -2.0, -109.2]);
        const a2 = await emptyHandUse('right');
        q = await state();
        X.usualPress = { answers: ans296(a2), unlocked: q.m.sarcophagusUnlocked === true, pos: [r3(q.walker.x), r3(q.walker.z)] };
        X.seenAtUsualStand = await seen296();
        await upright();
        logStep('8', 'side_test_296_no_key', q.m.sarcophagusUnlocked !== true, 'SIDE TEST 296 ended as planned. keyLoc=' + q.inv.key.location + ' unlocked=' + q.m.sarcophagusUnlocked + ' setBacks=' + q.d.setBackCount, { walker: q.walker });
        console.log('494XA296 | burial no key ' + JSON.stringify(X));
        out.sideTest296 = 'ended as planned: sarcophagus met without the tomb key';
        throw new Error('END of side test 296 (planned): sarcophagus met without the tomb key');
      }
      console.log('494XA296 | burial unlock ' + JSON.stringify(X));
    }
    let act = N296.burial.unlock.rawActs || [];
    s = await state();
    if (!s.m.sarcophagusUnlocked) {
      await go([0, -108.5], { stop: 0.15 });
      await reach('right', [0, -2.0, -109.2]);
      act = await emptyHandUse('right');
      s = await state();
    }
    if (!s.m.sarcophagusUnlocked) {
`);
}

writeFileSync(path, t);
console.log('494XA296 | places of Order 296 (mode ' + MODE + ') written into ' + path);

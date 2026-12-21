#!/usr/bin/env node
/**
 * Ruling 538ml item 2: a refused `bridge.glb` or `keyroom.glb` in live play, read from the built page.
 *
 * For each of the two files it opens the page as a player has it (`mode=live`) twice, refusing that one file
 * every time the page asks for it, and reads by code:
 *
 * Page 1 (desktop page, no session):
 *   - the loading state of the section `bridge_keyroom` (ready, failed, tries failed),
 *   - the seconds between the page's askings for the refused file (the waits must lengthen),
 *   - the mesh rows of the units `bridge` and `keyroom`: meshes drawn, flagged meshes drawn (both must be 0),
 *   - then the file is let through: the section must turn ready and both rooms must be drawn.
 * Page 2 (emulated headset session, so the walker can be placed; skipped with `--no-door`):
 *   - the far door of the Hall of Pillars: with the door asked to open, the walker runs at it from 0.6 m and
 *     must be stopped at the leaves; the door's hold time must have counted; both rooms still not drawn.
 *
 * No picture is saved or opened. Exit 1 if any check fails.
 *
 *   node tools/bridge-keyroom-refused.mjs [--file bridge.glb,keyroom.glb] [--no-door]
 */
import { args } from './lib/session.mjs';
import { openEmulator, wearer } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const a = args();
const FILES = String(a.file || 'bridge.glb,keyroom.glb').split(',').filter(Boolean);
const config = loadConfig({ quiet: true });
let bad = 0;
const check = (label, ok, shown) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`);
  if (!ok) bad += 1;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One page with `file` refused while `gate.refusing`. Returns the page's handles. */
async function openRefusing(file, gate) {
  const e = await openEmulator({
    tier: 'rough',
    onPage: (page) => {
      void page.route(new RegExp(`/assets/bridge_keyroom/${file.replace('.', '\\.')}`), (route) => {
        if (gate.refusing) { gate.askedAt.push(Date.now()); void route.abort(); } else void route.continue();
      });
    },
  });
  const call = (name, ...aa) => e.page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
  const group = async () => (await call('deferredLoadStatus')).find((g) => g.id === 'bridge_keyroom');
  const rooms = async () => {
    const rows = (await call('meshInventory')).filter((r) => r.unit === 'bridge' || r.unit === 'keyroom');
    return {
      meshes: rows.reduce((n, r) => n + r.meshCount, 0),
      drawn: rows.reduce((n, r) => n + r.visibleCount, 0),
      flaggedDrawn: rows.filter((r) => r.isStandIn).reduce((n, r) => n + r.visibleCount, 0),
      flaggedRows: rows.filter((r) => r.isStandIn && r.visibleCount > 0).map((r) => `${r.unit}:${r.rawLabel} x${r.visibleCount}`),
    };
  };
  const waitFor = async (what, test, seconds) => {
    const t0 = Date.now();
    for (;;) {
      if (await test()) return true;
      if (Date.now() - t0 > seconds * 1000) { console.log(`${file} | gave up after ${seconds} s waiting for ${what}`); return false; }
      await sleep(500);
    }
  };
  /** The loading a walk down to the far door of the hall sets off, in its order; then `n` refused askings. */
  const untilRefused = async (n) => {
    await waitFor('bridge_keyroom set off', async () => { await call('ensureDeferredForZ', -52); return (await group())?.triggered === true; }, 400);
    await waitFor(`${n} refused askings for ${file}`, async () => gate.askedAt.length >= n, 240);
  };
  return { e, call, group, rooms, waitFor, untilRefused };
}

for (const file of FILES) {
  // Page 1: refused, then let through.
  {
    const gate = { refusing: true, askedAt: [] };
    const { e, group, rooms, waitFor, untilRefused } = await openRefusing(file, gate);
    try {
      await untilRefused(4);
      const gaps = gate.askedAt.slice(1).map((t, i) => Math.round((t - gate.askedAt[i]) / 100) / 10);
      const g1 = await group();
      check(`${file} refused | section bridge_keyroom`, g1?.ready === false && g1?.failed === true && (g1?.failedTries ?? 0) >= 3, `ready ${g1?.ready}, failed ${g1?.failed === true}, tries failed ${g1?.failedTries ?? 'none'}`);
      check(`${file} refused | waits between askings lengthen`, gaps.length >= 3 && gaps.every((g, i) => i === 0 || g > gaps[i - 1]), `askings ${gate.askedAt.length}, seconds between them ${gaps.join(', ')}`);
      const r1 = await rooms();
      check(`${file} refused | units bridge + keyroom`, r1.meshes > 0 && r1.drawn === 0 && r1.flaggedDrawn === 0, `meshes ${r1.meshes}, drawn ${r1.drawn}, flagged and drawn ${r1.flaggedDrawn}`);

      gate.refusing = false;
      const tLet = Date.now();
      const ok = await waitFor('bridge_keyroom ready', async () => (await group())?.ready === true, 300);
      const g2 = await group();
      check(`${file} let through | section bridge_keyroom`, ok && g2?.failed !== true, `ready ${g2?.ready}, failed ${g2?.failed === true}, ${Math.round((Date.now() - tLet) / 100) / 10} s after it was let through, tries failed before it ${g2?.failedTries ?? 'none'}`);
      const r2 = await rooms();
      check(`${file} let through | units bridge + keyroom`, r2.drawn > 0, `meshes ${r2.meshes}, drawn ${r2.drawn}, flagged and drawn ${r2.flaggedDrawn}${r2.flaggedRows.length ? ` (${r2.flaggedRows.join(', ')})` : ''}`);
    } finally {
      await e.close();
    }
  }
  if (a['no-door']) continue;
  // Page 2: the far door, asked to open, with the section not ready.
  {
    const gate = { refusing: true, askedAt: [] };
    const { e, call, group, rooms, untilRefused } = await openRefusing(file, gate);
    try {
      await untilRefused(2);
      await e.enter();
      const w = wearer(e, config);
      await e.mech({ pillarsFarDoorOpenProgress: 1, sunBeamHitsSeal: true });
      await e.place(0, -52.2, 0);
      const held = await w.walkTo([0, -55], { run: true });
      const hold = (await call('doorHoldStats')).find((d) => d.id === 'door3_bridge_keyroom');
      const g = await group();
      check(`${file} refused | far door`, held.walker.z > -53.0 && (hold?.holdMs ?? 0) > 0 && g?.ready === false, `walker ran at it from z -52.20 and stands at z ${held.walker.z.toFixed(2)} (leaves at -52.8); hold counted ${hold?.holdMs ?? 0} ms; section ready ${g?.ready}`);
      const r = await rooms();
      check(`${file} refused | at the door, units bridge + keyroom`, r.drawn === 0 && r.flaggedDrawn === 0, `drawn ${r.drawn}, flagged and drawn ${r.flaggedDrawn}`);
    } finally {
      await e.close();
    }
  }
}
console.log(bad === 0 ? 'bridge-keyroom-refused: all checks hold' : `bridge-keyroom-refused: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);

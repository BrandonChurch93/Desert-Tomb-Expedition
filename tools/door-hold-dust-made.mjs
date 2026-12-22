#!/usr/bin/env node
/**
 * The door-hold cue's dust as a made card and a baked map (part `pillars.door-hold-dust`), read from the built page
 * at the far door of the Hall of Pillars, in live play in the emulated Quest 3 session (iwer; never a headset).
 *
 * The bridge's file `bridge.glb` is refused so that the section behind the door is not ready and the door holds.
 * The far door is asked open by the test (turning the mirrors is not this candidate's), the walker runs at it and
 * is held; then the rows of the cue's dust are read from `meshInventory()`:
 *
 *   served:  the two dust files load. The made grains must be drawn (1 mesh, not flagged) and the points made in
 *            code hidden. Then `bridge.glb` is let through: the cue must go, neither kind of grain drawn.
 *   refused: live play under Ruling 538pa — the two dust files are refused as well. 0 code-made dust points are
 *            drawn, the door holds shut and solid, and the ask is repeated. Then the dust files are served: the
 *            made grains appear. Finally `bridge.glb` is let through: the door opens and the cue goes.
 *            (Capture, film and test fallback arms live in unit tests and are unchanged.)
 *
 * The page's askings for the two dust files are counted. No picture is saved or opened. Exit 1 if a check fails.
 *
 *   node tools/door-hold-dust-made.mjs [--arm served,refused]
 */
import { args } from './lib/session.mjs';
import { openEmulator, wearer } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const a = args();
const ARMS = String(a.arm || 'served,refused').split(',').filter(Boolean);
const config = loadConfig({ quiet: true });
const ROW = 'pillars.door-hold-dust';
const DUST_FILES = /\/assets\/shared\/door_hold\/door_hold_dust(_card\.glb|\.png)/;
let bad = 0;
const check = (label, ok, shown) => { console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`); if (!ok) bad += 1; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function arm(name) {
  const gate = { bridgeRefused: true, dustRefused: name === 'refused', bridgeAsks: 0, dust: { refused: 0, served: 0 } };
  const e = await openEmulator({
    tier: 'rough',
    onPage: (page) => {
      void page.route(/\/assets\/bridge_keyroom\/bridge\.glb/, (route) => {
        if (gate.bridgeRefused) { gate.bridgeAsks += 1; void route.abort(); } else void route.continue();
      });
      void page.route(DUST_FILES, (route) => {
        if (gate.dustRefused) { gate.dust.refused += 1; void route.abort(); } else { gate.dust.served += 1; void route.continue(); }
      });
    },
  });
  const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
  const group = async () => (await call('deferredLoadStatus')).find((g) => g.id === 'bridge_keyroom');
  const waitFor = async (what, test, seconds) => {
    const t0 = Date.now();
    for (;;) {
      if (await test()) return (Date.now() - t0) / 1000;
      if (Date.now() - t0 > seconds * 1000) { console.log(`${name} | gave up after ${seconds} s waiting for ${what}`); return null; }
      await sleep(500);
    }
  };
  const dust = async () => {
    const inv = await call('meshInventory');
    const made = inv.find((r) => r.resolvedPartId === ROW);
    const code = inv.find((r) => r.rawLabel === 'door_hold_lintel_dust');
    const cell = (r) => (r ? `unit ${r.unit}, meshes ${r.meshCount}, drawn ${r.visibleCount}, flagged ${r.standInCount}, flagged and drawn ${r.visibleStandInCount}` : 'no row');
    const all = inv.filter((r) => r.unit === 'pillars' || r.unit === 'world').reduce((n, r) => n + (r.visibleStandInCount ?? 0), 0);
    return { made, code, all, shown: `made grains: ${cell(made)} | points made in code: ${cell(code)} | flagged and drawn in the units pillars and world: ${all}` };
  };
  const asks = () => `askings for the two dust files: ${gate.dust.refused} refused, ${gate.dust.served} served`;
  try {
    await e.enter();
    if (name === 'served') {
      await waitFor('bridge_keyroom set off', async () => { await call('ensureDeferredForZ', -52); return (await group())?.triggered === true; }, 400);
      await waitFor('2 refused askings for bridge.glb', async () => gate.bridgeAsks >= 2, 240);
    } else {
      await waitFor('2 refused askings for the dust files', async () => { await call('ensureDeferredForZ', -52); return gate.dust.refused >= 2; }, 60);
    }
    const w = wearer(e, config);
    await e.mech({ pillarsFarDoorOpenProgress: 1, sunBeamHitsSeal: true });
    await e.place(0, -52.2, 0);
    const held = await w.walkTo([0, -55], { run: true });
    await e.step(40, 4);
    const hold = (await call('doorHoldStats')).find((d) => d.id === 'door3_bridge_keyroom');
    const g = await group();
    check(`${name} | the far door holds`, held.walker.z > -53.0 && (hold?.holdMs ?? 0) >= 300 && g?.ready === false, `walker at z ${held.walker.z.toFixed(2)} (leaves at -52.8); hold counted ${Math.round(hold?.holdMs ?? 0)} ms; section ready ${g?.ready}`);
    const d1 = await dust();
    if (name === 'served') {
      check(`${name} | the cue's dust while the door holds`, d1.made?.visibleCount === 1 && d1.made?.visibleStandInCount === 0 && d1.made?.standInCount === 0 && (d1.code?.visibleCount ?? 0) === 0 && d1.all === 0, `${d1.shown} | ${asks()}`);
      check(`${name} | the two dust files are asked for once each`, gate.dust.served === 2 && gate.dust.refused === 0, asks());
      // 5 s more of the hold: the made grains stay
      await e.step(300, 4);
      const d2 = await dust();
      check(`${name} | 5 s on, still held`, d2.made?.visibleCount === 1 && d2.all === 0 && gate.dust.served === 2, `${d2.shown} | ${asks()}`);
      gate.bridgeRefused = false;
      const t = await waitFor('bridge_keyroom ready', async () => { await e.step(4, 2); return (await group())?.ready === true; }, 300);
      await e.step(30, 4);
      const d3 = await dust();
      check(`${name} | bridge.glb let through: the cue goes`, t !== null && (d3.made?.visibleCount ?? 0) === 0 && (d3.code?.visibleCount ?? 0) === 0, `section ready after ${t === null ? 'never' : t.toFixed(1)} s | ${d3.shown}`);
    } else {
      check(`${name} | while refused: 0 code-made dust points drawn`, d1.made === undefined && (d1.code?.visibleCount ?? 0) === 0 && (d1.code?.visibleStandInCount ?? 0) === 0 && d1.all === 0 && gate.dust.refused >= 2, `${d1.shown} | ${asks()}`);
      const before = gate.dust.refused;
      await waitFor('the dust files asked for again', async () => { await e.step(4, 2); return gate.dust.refused > before; }, 60);
      const at2 = (await e.report()).walker;
      const d2 = await dust();
      check(`${name} | still refused: asked for again, 0 code-made dust, door still holds`, gate.dust.refused > before && d2.made === undefined && (d2.code?.visibleCount ?? 0) === 0 && (d2.code?.visibleStandInCount ?? 0) === 0 && d2.all === 0 && at2.z > -53.0, `walker at z ${at2.z.toFixed(2)} | ${d2.shown} | ${asks()}`);
      gate.dustRefused = false;
      let d3 = d2;
      const t = await waitFor('the made grains', async () => { await e.step(4, 2); d3 = await dust(); return d3.made?.visibleCount === 1; }, 120);
      check(`${name} | dust files served again: the made grains appear`, t !== null && d3.made?.visibleStandInCount === 0 && (d3.code?.visibleCount ?? 0) === 0 && d3.all === 0, `after ${t === null ? 'never' : t.toFixed(1)} s | ${d3.shown} | ${asks()}`);
      const settled = JSON.stringify(gate.dust);
      await e.step(300, 4);
      const d4 = await dust();
      check(`${name} | 5 s on, nothing more is asked`, JSON.stringify(gate.dust) === settled && d4.made?.visibleCount === 1, `${d4.shown} | ${asks()}`);
      gate.bridgeRefused = false;
      const tOpen = await waitFor('bridge_keyroom ready', async () => { await call('ensureDeferredForZ', -52); await e.step(4, 2); return (await group())?.ready === true; }, 400);
      await e.step(30, 4);
      const through = await w.walkTo([0, -55], { run: true });
      const d5 = await dust();
      check(`${name} | bridge.glb let through: the door opens and the cue goes`, tOpen !== null && through.walker.z < -53.3 && (d5.made?.visibleCount ?? 0) === 0 && (d5.code?.visibleCount ?? 0) === 0, `section ready after ${tOpen === null ? 'never' : tOpen.toFixed(1)} s; walker at z ${through.walker.z.toFixed(2)} | ${d5.shown}`);
    }
  } finally {
    await e.close();
  }
}

for (const name of ARMS) await arm(name);
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);

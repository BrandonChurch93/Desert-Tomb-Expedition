#!/usr/bin/env node
/**
 * Ruling 538ok item 4: the door-hold cue's made dust (part `pillars.door-hold-dust`) at the other four doors, read
 * from the built page in live play at playable detail (rough), in the emulated Quest 3 session (iwer; never a headset).
 * The far door of the Hall of Pillars (door 3) is read by `tools/door-hold-dust-made.mjs`.
 *
 * At each door the code file of a room behind it is kept back (the request is held, not refused: a slow download),
 * so that the section is not ready and the door holds. The doors that open by a mechanism are set open by the test.
 * The walker is put 0.15 m before the door and pushes at it; at these four doors the cue shows only while the
 * walker pushes. Then the rows of the cue's dust are read from `meshInventory()`, the same 11 checks as at door 3:
 *
 *   served:  the two dust files load. The made grains must be drawn (1 mesh, not flagged), the points made in code
 *            hidden. Then the room's file is let through: the cue must go, neither kind of grain drawn.
 *   refused: live play under Ruling 538pa — the two dust files are refused as well. 0 code-made dust points are
 *            drawn, the door holds shut and solid, and the ask is repeated. Then the dust files are served: the
 *            made grains appear. Finally the room's file is let through: the door opens and the cue goes.
 *            (Capture, film and test fallback arms live in unit tests and are unchanged.)
 *
 * No picture is saved or opened. Exit 1 if a check fails.
 *
 *   node tools/door-hold-dust-doors.mjs [--door 1,2,4,5] [--arm served,refused]
 */
import { args } from './lib/session.mjs';
import { openEmulator, wearer } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const a = args();
const ARMS = String(a.arm || 'served,refused').split(',').filter(Boolean);
const WANT = String(a.door || '1,2,4,5').split(',').filter(Boolean);
const config = loadConfig({ quiet: true });
const ROW = 'pillars.door-hold-dust';
const DUST_FILES = /\/assets\/shared\/door_hold\/door_hold_dust(_card\.glb|\.png)/;
/** id and gate as in DOOR_HOLD_SPECS; `chunk` is the code file kept back; `group` the section that then is not ready. */
const DOORS = {
  1: { id: 'door1_tomb_entrance', gateZ: 12.0, chunk: 'ramp', group: 'ramp_corridors' },
  2: { id: 'door2_pillars_arch', gateZ: -18.0, chunk: 'pillars', group: 'pillars_treasury' },
  4: { id: 'door4_gallery_south', gateZ: -69.6, chunk: 'gallery', group: 'gallery_hall' },
  5: { id: 'door5_burial_seal', gateZ: -103.5, chunk: 'burial', group: 'burial' },
};
let bad = 0;
const check = (label, ok, shown) => { console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`); if (!ok) bad += 1; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function arm(n, name) {
  const door = DOORS[n];
  const tag = `door ${n} (${door.id}, z ${door.gateZ}) | ${name}`;
  const gate = { held: [], holding: true, chunkAsks: 0, dustRefused: name === 'refused', dust: { refused: 0, served: 0 } };
  const e = await openEmulator({
    tier: 'rough',
    onPage: (page) => {
      void page.route(new RegExp(`/assets/${door.chunk}-[^/]+\\.js`), (route) => {
        gate.chunkAsks += 1;
        if (gate.holding) gate.held.push(route); else void route.continue();
      });
      void page.route(DUST_FILES, (route) => {
        if (gate.dustRefused) { gate.dust.refused += 1; void route.abort(); } else { gate.dust.served += 1; void route.continue(); }
      });
    },
  });
  const call = (nm, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [nm, aa]);
  const group = async () => (await call('deferredLoadStatus')).find((g) => g.id === door.group);
  const waitFor = async (what, test, seconds) => {
    const t0 = Date.now();
    for (;;) {
      if (await test()) return (Date.now() - t0) / 1000;
      if (Date.now() - t0 > seconds * 1000) { console.log(`${tag} | gave up after ${seconds} s waiting for ${what}`); return null; }
      await sleep(500);
    }
  };
  const dust = async () => {
    const inv = await call('meshInventory');
    const made = inv.find((r) => r.resolvedPartId === ROW);
    const code = inv.find((r) => r.rawLabel === 'door_hold_lintel_dust');
    const cell = (r) => (r ? `unit ${r.unit}, meshes ${r.meshCount}, drawn ${r.visibleCount}, flagged ${r.standInCount}, flagged and drawn ${r.visibleStandInCount}` : 'no row');
    return { made, code, shown: `made grains: ${cell(made)} | points made in code: ${cell(code)}` };
  };
  const asks = () => `askings for the two dust files: ${gate.dust.refused} refused, ${gate.dust.served} served`;
  const push = (ticks) => e.step(ticks, 4);
  try {
    await e.enter();
    const w = wearer(e, config);
    const okMech = await e.mech({ tombDoorOpenProgress: 1, pillarsFarDoorOpenProgress: 1, bridgeSwingProgress: 1, keyRoomDoorDropProgress: 0 });
    if (!okMech) console.log(`${tag} | the mechanisms' patch was refused`);
    await e.place(0, door.gateZ + 0.15, 0);
    await w.look(0);
    await e.set({ left: { stick: [0, -1], click: false } });
    await push(60);
    const at = (await e.report()).walker;
    const hold = (await call('doorHoldStats')).find((d) => d.id === door.id);
    const g = await group();
    check(`${tag} | the door holds`, Math.abs(at.z - door.gateZ) < 1e-6 && (hold?.holdMs ?? 0) >= 300 && g?.ready === false, `walker pushed from z ${(door.gateZ + 0.15).toFixed(2)} and stands at z ${at.z.toFixed(2)}; hold counted ${Math.round(hold?.holdMs ?? 0)} ms; section ${door.group} ready ${g?.ready}; askings for the room's code file kept back: ${gate.chunkAsks}`);
    const d1 = await dust();
    if (name === 'served') {
      check(`${tag} | the cue's dust while the door holds`, d1.made?.visibleCount === 1 && d1.made?.visibleStandInCount === 0 && d1.made?.standInCount === 0 && (d1.code?.visibleCount ?? 0) === 0, `${d1.shown} | ${asks()}`);
      check(`${tag} | the two dust files are asked for once each`, gate.dust.served === 2 && gate.dust.refused === 0, asks());
      await push(300);
      const d2 = await dust();
      check(`${tag} | 5 s on, still held`, d2.made?.visibleCount === 1 && (d2.code?.visibleCount ?? 0) === 0 && gate.dust.served === 2, `${d2.shown} | ${asks()}`);
      gate.holding = false;
      for (const route of gate.held.splice(0)) void route.continue();
      await e.set({ left: { stick: [0, 0], click: false } });
      // Not pushing: the cue goes at once at these doors; then the section is waited for and the door pushed again.
      await push(8);
      const d3 = await dust();
      const t = await waitFor(`${door.group} ready`, async () => { await push(4); return (await group())?.ready === true; }, 400);
      await e.set({ left: { stick: [0, -1], click: false } });
      await push(60);
      const d4 = await dust();
      const after = (await e.report()).walker;
      await e.set({ left: { stick: [0, 0], click: false } });
      check(`${tag} | the room's file let through: the cue goes`, t !== null && (d3.made?.visibleCount ?? 0) === 0 && (d3.code?.visibleCount ?? 0) === 0 && (d4.made?.visibleCount ?? 0) === 0 && (d4.code?.visibleCount ?? 0) === 0 && after.z < door.gateZ - 0.3, `walker let go of the stick: ${d3.shown} | section ready after ${t === null ? 'never' : t.toFixed(1)} s; pushed again, walker at z ${after.z.toFixed(2)}: ${d4.shown}`);
    } else {
      check(`${tag} | while refused: 0 code-made dust points drawn`, d1.made === undefined && (d1.code?.visibleCount ?? 0) === 0 && (d1.code?.visibleStandInCount ?? 0) === 0 && gate.dust.refused >= 2, `${d1.shown} | ${asks()}`);
      const before = gate.dust.refused;
      await waitFor('the dust files asked for again', async () => { await push(4); return gate.dust.refused > before; }, 60);
      const at2 = (await e.report()).walker;
      const d2 = await dust();
      check(`${tag} | still refused: asked for again, 0 code-made dust, door still holds`, gate.dust.refused > before && d2.made === undefined && (d2.code?.visibleCount ?? 0) === 0 && (d2.code?.visibleStandInCount ?? 0) === 0 && Math.abs(at2.z - door.gateZ) < 1e-6, `walker at z ${at2.z.toFixed(2)} | ${d2.shown} | ${asks()}`);
      gate.dustRefused = false;
      let d3 = d2;
      const t = await waitFor('the made grains', async () => { await push(4); d3 = await dust(); return d3.made?.visibleCount === 1; }, 120);
      check(`${tag} | dust files served again: the made grains appear`, t !== null && d3.made?.visibleStandInCount === 0 && (d3.code?.visibleCount ?? 0) === 0, `after ${t === null ? 'never' : t.toFixed(1)} s | ${d3.shown} | ${asks()}`);
      const settled = JSON.stringify(gate.dust);
      await push(300);
      const d4 = await dust();
      check(`${tag} | 5 s on, nothing more is asked`, JSON.stringify(gate.dust) === settled && d4.made?.visibleCount === 1, `${d4.shown} | ${asks()}`);
      gate.holding = false;
      for (const route of gate.held.splice(0)) void route.continue();
      await e.set({ left: { stick: [0, 0], click: false } });
      await push(8);
      const d5 = await dust();
      const tOpen = await waitFor(`${door.group} ready`, async () => { await push(4); return (await group())?.ready === true; }, 400);
      await e.set({ left: { stick: [0, -1], click: false } });
      await push(60);
      const d6 = await dust();
      const after = (await e.report()).walker;
      await e.set({ left: { stick: [0, 0], click: false } });
      check(`${tag} | the room's file let through: the door opens and the cue goes`, tOpen !== null && (d5.made?.visibleCount ?? 0) === 0 && (d5.code?.visibleCount ?? 0) === 0 && (d6.made?.visibleCount ?? 0) === 0 && (d6.code?.visibleCount ?? 0) === 0 && after.z < door.gateZ - 0.3, `walker let go of the stick: ${d5.shown} | section ready after ${tOpen === null ? 'never' : tOpen.toFixed(1)} s; pushed again, walker at z ${after.z.toFixed(2)}: ${d6.shown}`);
    }
  } finally {
    gate.holding = false;
    for (const route of gate.held.splice(0)) void route.continue().catch(() => undefined);
    await e.close();
  }
}

for (const n of WANT) {
  if (!DOORS[n]) { console.log(`no door ${n} here (1, 2, 4, 5)`); bad += 1; continue; }
  for (const name of ARMS) await arm(n, name);
}
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);

#!/usr/bin/env node
/**
 * Blade Bridge: a refused made picture and mote files in live play (Rulings 538pa and 538ph), read from the built
 * page.
 *
 * The page is opened in live mode (rough) with Blade Bridge's own fire-bowl picture (`bridge_fire_bowls_albedo.webp`)
 * and dust-mote files (`bridge_dust_mote_card.glb`, `bridge_dust_mote.png`) refused as a failed download.
 *
 * While refused:
 *   - the bridge's section (`bridge_keyroom`) stays hidden (`ready: false`, 0 meshes of unit `bridge` drawn),
 *   - nothing code-made is drawn (`0` flagged meshes drawn),
 *   - asks repeat on Entry Ramp's central schedule (`src/core/sectionLoadRetry.ts`: 1 s, 2 s, then 4 s ceiling),
 *   - the door before it (`door3_bridge_keyroom`, Hall of Pillars far door at z = -52.8) stays shut and solid when
 *     asked to open and run into from 0.6 m, with hold time counted.
 *
 * Then refusal is lifted WITHOUT a reload in the same page:
 *   - `bridge_keyroom` becomes ready with the made picture and made mote card (bridge meshes drawn, 0 flagged,
 *     neither `braziers-and-fire-bowls` nor `dust-motes` flagged),
 *   - the seconds from lift to ready are recorded,
 *   - 5 s on, nothing more is asked.
 *
 * Nothing is saved and no picture is opened. Exit 1 if any check fails.
 *
 *   node tools/bridge-quiet-reask.mjs
 */
import { openEmulator, wearer } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const FILES = {
  'fire-bowl picture': /\/assets\/bridge_keyroom\/bridge_fire_bowls_albedo\.webp/,
  'mote card': /\/assets\/bridge_keyroom\/bridge_dust_mote_card\.glb/,
  'mote map': /\/assets\/bridge_keyroom\/bridge_dust_mote\.png/,
};
const config = loadConfig({ quiet: true });
let bad = 0;
const check = (label, ok, shown) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`);
  if (!ok) bad += 1;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let refusing = true;
const asks = Object.fromEntries(
  Object.keys(FILES).map((k) => [k, { refused: 0, served: 0, askedAt: [] }]),
);
const shown = () =>
  Object.entries(asks)
    .map(([k, v]) => `${k} ${v.refused} refused, ${v.served} served`)
    .join('; ');

const e = await openEmulator({
  tier: 'rough',
  onPage: (page) => {
    for (const [name, pattern] of Object.entries(FILES)) {
      void page.route(pattern, (route) => {
        if (refusing) {
          asks[name].refused += 1;
          asks[name].askedAt.push(Date.now());
          void route.abort();
        } else {
          asks[name].served += 1;
          void route.continue();
        }
      });
    }
  },
});

const call = (name, ...aa) => e.page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
const group = async () => (await call('deferredLoadStatus')).find((g) => g.id === 'bridge_keyroom');
const bridgeInventory = async () => {
  const rows = (await call('meshInventory')).filter((r) => r.unit === 'bridge');
  const flaggedRows = rows.filter((r) => (r.standInCount ?? 0) > 0);
  return {
    meshes: rows.reduce((n, r) => n + (r.meshCount ?? 0), 0),
    drawn: rows.reduce((n, r) => n + (r.visibleCount ?? 0), 0),
    flagged: flaggedRows.reduce((n, r) => n + (r.standInCount ?? 0), 0),
    flaggedDrawn: rows.reduce((n, r) => n + (r.visibleStandInCount ?? 0), 0),
    motesFlagged: flaggedRows.some((r) => /dust.motes/.test(String(r.resolvedPartId ?? r.rawLabel))),
    fireFlagged: flaggedRows.some((r) => /braziers-and-fire-bowls|flame|fire_bowl/.test(String(r.resolvedPartId ?? r.rawLabel))),
    flaggedNames: flaggedRows.map((r) => `${r.resolvedPartId ?? r.rawLabel} x${r.standInCount} (${r.visibleStandInCount} drawn)`),
  };
};
const waitFor = async (what, test, seconds, tickFn) => {
  const t0 = Date.now();
  for (;;) {
    if (await test()) return true;
    if (Date.now() - t0 > seconds * 1000) {
      console.log(`gave up after ${seconds} s waiting for ${what}`);
      return false;
    }
    if (tickFn) await tickFn();
    await sleep(400);
  }
};

try {
  // Trigger walk-order loading down to the Hall of Pillars far door so bridge_keyroom starts and asks for its files.
  const triggered = await waitFor(
    'bridge_keyroom triggered',
    async () => {
      await call('ensureDeferredForZ', -52);
      return (await group())?.triggered === true;
    },
    300,
  );
  // Wait until every refused file has repeated on Entry Ramp's central schedule (1 s, 2 s, 4 s ceiling in
  // sectionLoadRetry.ts; image downloads may also have brief 0.2 s / 0.4 s initial retries from imageFetchRetry.ts).
  const centralGaps = (askedAt) =>
    askedAt
      .slice(1)
      .map((t, i) => Math.round((t - askedAt[i]) / 100) / 10)
      .filter((g) => g >= 0.8);
  const repeated = await waitFor(
    '2 central-schedule gaps (>= 0.8 s) per file',
    async () => Object.values(asks).every((a) => centralGaps(a.askedAt).length >= 2),
    180,
  );

  const gRef = await group();
  const invRef = await bridgeInventory();
  check(
    'files refused | section bridge_keyroom hidden',
    triggered && gRef?.ready === false && invRef.drawn === 0,
    `triggered ${gRef?.triggered}, ready ${gRef?.ready}, meshes ${invRef.meshes}, drawn ${invRef.drawn}`,
  );
  check(
    'files refused | nothing code-made drawn',
    invRef.flaggedDrawn === 0,
    `flagged ${invRef.flagged}, flagged and drawn ${invRef.flaggedDrawn}`,
  );

  const gapReport = Object.entries(asks).map(([name, a]) => {
    const allGaps = a.askedAt.slice(1).map((t, i) => Math.round((t - a.askedAt[i]) / 100) / 10);
    const cg = centralGaps(a.askedAt);
    const ok = cg.length >= 2 && cg[1] >= cg[0];
    return { name, ok, text: `${name}: [${allGaps.join(', ')} s]` };
  });
  check(
    'files refused | asks repeat on central schedule (1 s, 2 s, 4 s ceiling)',
    repeated && gapReport.every((r) => r.ok),
    `${gapReport.map((r) => r.text).join('; ')} | ${shown()}`,
  );

  // Door before the section (Hall of Pillars far door at z = -52.8) must stay shut and solid while refused.
  await e.enter();
  const w = wearer(e, config);
  await e.mech({ pillarsFarDoorOpenProgress: 1, sunBeamHitsSeal: true });
  await e.place(0, -52.2, 0);
  const held = await w.walkTo([0, -55], { run: true });
  const hold = (await call('doorHoldStats')).find((d) => d.id === 'door3_bridge_keyroom');
  const gDoor = await group();
  const invDoor = await bridgeInventory();
  check(
    'files refused | door before section shut and solid',
    held.walker.z > -53.0 && (hold?.holdMs ?? 0) > 0 && gDoor?.ready === false && invDoor.drawn === 0 && invDoor.flaggedDrawn === 0,
    `walker ran from z -52.20 and stopped at z ${held.walker.z.toFixed(2)} (leaves at -52.8); hold ${hold?.holdMs ?? 0} ms; ready ${gDoor?.ready}; drawn ${invDoor.drawn}; flaggedDrawn ${invDoor.flaggedDrawn}`,
  );

  // Lift refusal WITHOUT a reload in the same page and record seconds from lift to ready.
  refusing = false;
  const tLift = Date.now();
  const readyAfterLift = await waitFor(
    'bridge_keyroom ready after lift',
    async () => (await group())?.ready === true,
    180,
    async () => {
      await e.step(1);
    },
  );
  const liftToReadyS = ((Date.now() - tLift) / 1000).toFixed(1);
  // Step once more so the freshly shown section and door state are synced.
  await e.step(1);
  const gReady = await group();
  const invReady = await bridgeInventory();
  const allServed = Object.values(asks).every((a) => a.served >= 1);
  check(
    'refusal lifted (no reload) | section ready with made picture',
    readyAfterLift &&
      gReady?.ready === true &&
      gReady?.failed !== true &&
      allServed &&
      invReady.drawn > 0 &&
      invReady.flaggedDrawn === 0 &&
      !invReady.motesFlagged &&
      !invReady.fireFlagged,
    `ready ${gReady?.ready}, failed ${gReady?.failed === true}, lift-to-ready ${liftToReadyS} s, drawn ${invReady.drawn}, flaggedDrawn ${invReady.flaggedDrawn}, flaggedRows [${invReady.flaggedNames.join(', ') || 'none'}] | ${shown()}`,
  );

  const settled = JSON.stringify(Object.fromEntries(Object.entries(asks).map(([k, v]) => [k, [v.refused, v.served]])));
  await sleep(5000);
  const after5s = JSON.stringify(Object.fromEntries(Object.entries(asks).map(([k, v]) => [k, [v.refused, v.served]])));
  check(
    '5 s after ready | nothing more is asked',
    settled === after5s,
    `asks: ${shown()}`,
  );
} finally {
  await e.close();
}

console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);

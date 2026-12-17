#!/usr/bin/env node
// Standalone software-headset (emulated Quest 3) guard test for Ruling 538jw / 538jx / 538kj.
//
// Switches off the page animation callback (`window.requestAnimationFrame` branch in frameYield)
// from the very first frame, enters an emulated Quest 3 WebXR session, walks Camp + Doors 1..5,
// verifies far kings (`gallery_kings_far`) load, completes the escape to `escape_canyon_mouth`,
// and exits non-zero unless every check passes with 0 pageErrors.
//
// Not a Vitest test file so `npm test` stays fast. Always closes its browser on every exit path.
import { performance } from 'node:perf_hooks';
import { openEmulator } from './lib/emulator.mjs';

const STAGE_TIMEOUT_MS = 360_000;
const POLL_MS = 1000;

const DOORS = [
  {
    num: 1,
    id: 'door1_tomb_entrance',
    approachZ: 13.0,
    pastZ: 10.0,
    requiredGroups: ['ramp_corridors'],
  },
  {
    num: 2,
    id: 'door2_pillars_arch',
    approachZ: -17.0,
    pastZ: -20.0,
    requiredGroups: ['pillars_treasury'],
  },
  {
    num: 3,
    id: 'door3_bridge_keyroom',
    approachZ: -55.0,
    pastZ: -58.0,
    requiredGroups: ['bridge_keyroom'],
  },
  {
    num: 4,
    id: 'door4_gallery_south',
    approachZ: -68.5,
    pastZ: -72.0,
    requiredGroups: ['gallery_hall', 'gallery_kings_near'],
  },
  {
    num: 5,
    id: 'door5_burial_seal',
    approachZ: -102.5,
    pastZ: -106.0,
    requiredGroups: ['gallery_scorpion', 'burial'],
  },
];

async function waitUntil(e, label, predicate, timeoutMs = STAGE_TIMEOUT_MS) {
  const deadline = performance.now() + timeoutMs;
  while (performance.now() < deadline) {
    const ok = await predicate();
    if (ok) return;
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  const finalOk = await predicate();
  if (finalOk) return;
  throw new Error(`Timed out waiting for ${label} after ${timeoutMs} ms`);
}

async function getDeferredMap(page) {
  const list = await page.evaluate(() => window.__DTE__.deferredLoadStatus());
  return new Map(list.map((g) => [g.id, g]));
}

async function main() {
  const t0 = performance.now();
  const pageErrors = [];
  let e = null;

  const cleanup = async () => {
    if (!e) return;
    const handle = e;
    e = null;
    try {
      await handle.exit().catch(() => {});
    } finally {
      await handle.close().catch(() => {});
    }
  };

  const onSignal = async (sig) => {
    await cleanup();
    process.exit(sig === 'SIGINT' ? 130 : 143);
  };
  process.once('SIGINT', () => { void onSignal('SIGINT'); });
  process.once('SIGTERM', () => { void onSignal('SIGTERM'); });

  let campReady = false;
  let doorsOpen = 0;
  let farKingsReady = false;
  let escapeStateId = 'none';
  let deferredReadyCount = 0;
  let deferredTotalCount = 0;
  let fyStats = {
    resolvedByPageRaf: -1,
    resolvedBySessionFrame: 0,
    resolvedBySafetyTimer: 0,
    sessionFramesNotified: 0,
  };

  try {
    e = await openEmulator({
      tier: 'rough',
      width: 320,
      height: 180,
      onPage(page) {
        page.on('pageerror', (err) => {
          pageErrors.push(err?.message || String(err));
        });
        // Disable page rAF inside frameYield before the very first frame runs.
        page.addInitScript({
          content: `;(() => {
            let fy;
            Object.defineProperty(window, '__DTE_FRAME_YIELD__', {
              configurable: true,
              enumerable: true,
              get() { return fy; },
              set(v) {
                fy = v;
                if (v && typeof v.setPageFrameCallbackDisabled === 'function') {
                  v.setPageFrameCallbackDisabled(true);
                }
              },
            });
          })();`,
        });
      },
    });

    const disabledBeforeEnter = await e.page.evaluate(() =>
      Boolean(window.__DTE_FRAME_YIELD__?.isPageFrameCallbackDisabled?.()),
    );
    if (!disabledBeforeEnter) {
      throw new Error('page animation callback was not disabled from frame 1');
    }

    const enterReport = await e.enter();
    if (!enterReport?.presenting) {
      throw new Error('emulated Quest 3 XR session failed to present');
    }

    // 1. Camp: ensure camp_extras is ready and #loading is dismissed.
    await waitUntil(e, 'camp ready', async () => {
      const m = await getDeferredMap(e.page);
      const camp = m.get('camp_extras');
      if (camp?.failed) throw new Error('camp_extras deferred group failed');
      const loadingDone = await e.page.evaluate(() => {
        const el = document.getElementById('loading');
        if (!el) return true;
        const style = window.getComputedStyle(el);
        return el.hidden || style.display === 'none' || Number(style.opacity) === 0;
      });
      return Boolean(camp?.ready && loadingDone);
    });
    campReady = true;

    // 2. Doors 1 to 5: trigger, wait via XR frames, pass each threshold, confirm open.
    for (const door of DOORS) {
      await e.place(0, door.approachZ, 0);
      await e.page.evaluate((z) => {
        window.__DTE__.ensureDeferredForZ(z);
      }, door.pastZ);

      await waitUntil(e, `door ${door.num} (${door.id})`, async () => {
        await e.page.evaluate((z) => {
          window.__DTE__.ensureDeferredForZ(z);
        }, door.pastZ);
        const m = await getDeferredMap(e.page);
        for (const gid of door.requiredGroups) {
          const g = m.get(gid);
          if (g?.failed) throw new Error(`deferred group ${gid} failed at ${door.id}`);
          if (!g?.ready) return false;
        }
        return true;
      });

      await e.place(0, door.pastZ, 0);
      await e.step(2);
      const after = await e.page.evaluate((doorId) => {
        const st = window.__DTE__.state();
        const holds = window.__DTE__.doorHoldStats();
        const hold = holds.find((h) => h.id === doorId) ?? null;
        return { z: st.walker.z, hold };
      }, door.id);

      if (after.z > door.pastZ + 0.5) {
        throw new Error(`door ${door.num} (${door.id}) did not let walker pass (z=${after.z})`);
      }
      doorsOpen += 1;
    }

    // 3. Far kings (`gallery_kings_far`) + escape deferred group.
    await e.page.evaluate(() => {
      window.__DTE__.ensureDeferredForZ(-106.0);
    });
    await waitUntil(e, 'gallery_kings_far + escape ready', async () => {
      await e.page.evaluate(() => {
        window.__DTE__.ensureDeferredForZ(-106.0);
      });
      const m = await getDeferredMap(e.page);
      const farKings = m.get('gallery_kings_far');
      const esc = m.get('escape');
      if (farKings?.failed) throw new Error('gallery_kings_far deferred group failed');
      if (esc?.failed) throw new Error('escape deferred group failed');
      return Boolean(farKings?.ready && esc?.ready);
    });
    farKingsReady = true;

    // 4. Complete the escape to canyon mouth (`escape_canyon_mouth`).
    await e.mech({ escapeActive: true });
    await e.place(4.589, 28.6, Math.PI);
    await e.set({ left: { stick: [0, -1] } });
    await e.step(4);
    await e.set({ left: { stick: [0, 0] } });
    escapeStateId = await e.page.evaluate(() => window.__DTE__.state().stateId);

    // 5. Final accounting: deferred groups, frameYield stats, and 0 pageErrors.
    const finalStatus = await e.page.evaluate(() => ({
      deferred: window.__DTE__.deferredLoadStatus(),
      fy: window.__DTE_FRAME_YIELD__.getStats(),
      disabled: window.__DTE_FRAME_YIELD__.isPageFrameCallbackDisabled(),
    }));
    deferredTotalCount = finalStatus.deferred.length;
    deferredReadyCount = finalStatus.deferred.filter((g) => g.ready && !g.failed).length;
    fyStats = finalStatus.fy;

    if (escapeStateId !== 'escape_canyon_mouth') {
      throw new Error(`escape did not complete (stateId=${escapeStateId}, expected escape_canyon_mouth)`);
    }

    if (!finalStatus.disabled) {
      throw new Error('page animation callback was re-enabled during session');
    }
    if (fyStats.resolvedByPageRaf !== 0) {
      throw new Error(`expected resolvedByPageRaf=0, got ${fyStats.resolvedByPageRaf}`);
    }
    if (fyStats.sessionFramesNotified <= 0) {
      throw new Error(`expected sessionFramesNotified>0, got ${fyStats.sessionFramesNotified}`);
    }
    if (pageErrors.length > 0) {
      throw new Error(`pageErrors=${pageErrors.length}: ${pageErrors.join(' | ')}`);
    }

    const wallS = ((performance.now() - t0) / 1000).toFixed(2);
    console.log(
      `PASS vr-frame-yield-session: camp=${campReady ? 'ready' : 'not-ready'} doors=${doorsOpen}/${DOORS.length} farKings=${farKingsReady ? 'ready' : 'not-ready'} escape=${escapeStateId} deferred=${deferredReadyCount}/${deferredTotalCount} pageRaf=${fyStats.resolvedByPageRaf} sessionFrames=${fyStats.sessionFramesNotified} resolvedBySession=${fyStats.resolvedBySessionFrame} pageErrors=${pageErrors.length} wall=${wallS}s`,
    );
  } catch (err) {
    const wallS = ((performance.now() - t0) / 1000).toFixed(2);
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      `FAIL vr-frame-yield-session: camp=${campReady ? 'ready' : 'not-ready'} doors=${doorsOpen}/${DOORS.length} farKings=${farKingsReady ? 'ready' : 'not-ready'} escape=${escapeStateId} deferred=${deferredReadyCount}/${deferredTotalCount} pageRaf=${fyStats.resolvedByPageRaf} sessionFrames=${fyStats.sessionFramesNotified} resolvedBySession=${fyStats.resolvedBySessionFrame} pageErrors=${pageErrors.length} wall=${wallS}s error=${msg}`,
    );
    process.exitCode = 1;
  } finally {
    await cleanup();
  }
}

await main();

import { serveDist } from './lib/serve.mjs';
import { launch } from './lib/browser.mjs';
import { writePng } from './lib/session.mjs';
import fs from 'node:fs';
import path from 'node:path';

const distDir = process.argv[2];
const outDir = process.argv[3];
fs.mkdirSync(outDir, { recursive: true });

const SPAWN_Z = 55.0;
const BURIAL_ENTRY_Z = -105.38;
const SARC_Z = -110.25;
const WALK_SPEED_MPS = 3.5;

async function dumpPng(page, pngPath) {
  const chunk = 6 * 1024 * 1024;
  let from = 0, length = Infinity, w_ = 0, h_ = 0;
  const parts = [];
  while (from < length) {
    const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]);
    length = r.length; w_ = r.width; h_ = r.height;
    parts.push(Buffer.from(r.base64, 'base64'));
    from = r.to;
  }
  return writePng(pngPath, { width: w_, height: h_, data: Buffer.concat(parts) });
}

const server = await serveDist({ dir: distDir, ensureFresh: false });
const b = await launch({ width: 1280, height: 720 });

try {
  const page = b.page;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 20,
    downloadThroughput: 1250000,
    uploadThroughput: 1250000,
  });

  const origin = new URL(server.url).origin;
  const navStart = Date.now();
  const escapeResponses = [];
  page.on('response', (resp) => {
    const u = resp.url();
    if (!u.startsWith(origin)) return;
    const rel = u.slice(origin.length);
    if (rel.includes('/assets/escape/')) {
      escapeResponses.push({ url: rel, status: resp.status(), atMs: Date.now() - navStart });
    }
  });

  await page.goto(`${server.url}?mode=live&tier=rough&scene=blockout&seed=1`, {
    waitUntil: 'domcontentloaded',
    timeout: 180000,
  });
  await page.waitForFunction(() => Boolean(window.__DTE__ && window.__DTE__.ready), { timeout: 180000 });
  await page.evaluate(() => window.__DTE__.ready);
  await page.waitForFunction(() => !document.getElementById('loading'), { timeout: 180000 });
  const spawnWallMs = Date.now() - navStart;

  // Walk at 3.5 m/s to burial & sarcophagus respecting real door holds
  const walkPhase = await page.evaluate(
    async ({ SPAWN_Z, BURIAL_ENTRY_Z, SARC_Z, WALK_SPEED_MPS }) => {
      const dte = window.__DTE__;
      const toMap = (arr) => { const m = {}; for (const e of arr || []) if (e?.id) m[e.id] = e; return m; };
      const doors = (dte.doorHoldStats?.() || []).map((d) => ({ name: d.id, gateZ: d.gateZ, required: [...d.requiredGroups] }));
      const doorHoldMs = {}; const doorHoldStart = {};
      for (const d of doors) doorHoldMs[d.name] = 0;
      const walkStart = performance.now();
      let prevPerf = walkStart; let z = SPAWN_Z; let burialArrivalMs = null;
      const isReady = (st, g) => Boolean(st[g]?.ready === true);
      return await new Promise((resolve) => {
        function step() {
          const now = performance.now();
          const elapsed = now - walkStart;
          const dtMs = now - prevPerf; prevPerf = now;
          const st = toMap(dte.deferredLoadStatus());
          if (burialArrivalMs === null && z <= BURIAL_ENTRY_Z) burialArrivalMs = Math.round(elapsed);
          let blocked = null;
          for (const d of doors) {
            if (z <= d.gateZ + 0.5 && z >= d.gateZ - 0.5 && d.required.some((g) => !isReady(st, g))) { blocked = d; break; }
          }
          if (blocked) {
            if (doorHoldStart[blocked.name] === undefined) doorHoldStart[blocked.name] = now;
            doorHoldMs[blocked.name] = Math.round(now - doorHoldStart[blocked.name]);
          } else {
            const nextZ = Math.max(SARC_Z, z - (WALK_SPEED_MPS * dtMs) / 1000);
            let clampedZ = nextZ;
            for (const d of doors) {
              if (z > d.gateZ && nextZ < d.gateZ && d.required.some((g) => !isReady(st, g))) {
                clampedZ = d.gateZ;
                if (doorHoldStart[d.name] === undefined) doorHoldStart[d.name] = now;
                break;
              }
            }
            z = clampedZ;
          }
          dte.ensureDeferredForZ(z);
          if (z <= SARC_Z + 0.01 || elapsed >= 600_000) {
            resolve({ sarcArrivalMs: Math.round(elapsed), burialArrivalMs, doorHoldMs });
            return;
          }
          requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    },
    { SPAWN_Z, BURIAL_ENTRY_Z, SARC_Z, WALK_SPEED_MPS }
  );

  const sarcWallMs = Date.now() - navStart;
  const burialArrivalWallMs = sarcWallMs - (walkPhase.sarcArrivalMs - walkPhase.burialArrivalMs);

  // Advance autopilotQueue to burial_lid_open with lid fully slid (lidOpen >= 0.85) in async chunks so network never stalls
  const lidOpenState = await page.evaluate(async () => {
    let st = window.__DTE__.state();
    let safety = 0;
    while (safety < 120 && st && !(st.mechanisms?.sarcophagusLidOpenProgress >= 0.85)) {
      window.__DTE__.step(200);
      st = window.__DTE__.state();
      safety++;
      if (safety % 10 === 0) await new Promise((r) => setTimeout(r, 10));
    }
    return {
      steps: safety * 200,
      stateId: st?.stateId,
      lidOpen: st?.mechanisms?.sarcophagusLidOpenProgress,
      maskLifted: st?.mechanisms?.maskLifted,
      walker: st?.walker,
    };
  });

  // Track escape & gallery_kings_far readiness
  let escapeReadyWallMs = null;
  let gkfReadyWallMs = null;
  const pollReady = async () => {
    const st = await page.evaluate(() => window.__DTE__.deferredLoadStatus());
    const now = Date.now() - navStart;
    for (const g of st) {
      if (g.id === 'escape' && g.ready && escapeReadyWallMs === null) escapeReadyWallMs = now;
      if (g.id === 'gallery_kings_far' && g.ready && gkfReadyWallMs === null) gkfReadyWallMs = now;
    }
    return st;
  };

  // Wait remaining real-play lid-slide time (7.0 s from sarcophagus arrival)
  const lidWaitEnd = navStart + sarcWallMs + 7000;
  while (Date.now() < lidWaitEnd) {
    await pollReady();
    await new Promise((r) => setTimeout(r, 150));
  }

  // Attempt lift_mask at earliest real-play moment (after lid unlock + 7.0 s slide)
  const firstAttemptWallMs = Date.now() - navStart;
  const firstAttempt = await page.evaluate(() => {
    const res = window.__DTE__.interact();
    const msgs = window.__DTE__.messageMetrics();
    const st = window.__DTE__.state();
    return { res, msgs, stateId: st?.stateId, maskLifted: st?.mechanisms?.maskLifted };
  });

  let refusedPng = null;
  let acceptedWallMs = firstAttempt.res?.action === 'lift_mask' ? firstAttemptWallMs : null;

  if (firstAttempt.res?.action === 'lift_mask_waiting') {
    await page.evaluate(() => {
      window.__DTE__.setHandsMounted(false);
      window.__DTE__.draw();
    });
    refusedPng = path.join(outDir, 'mask_lift_refused_1280x720.png');
    await dumpPng(page, refusedPng);

    // Retry every 200 ms until escape becomes ready and lift_mask is accepted
    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
      await pollReady();
      const attempt = await page.evaluate(() => {
        const res = window.__DTE__.interact();
        const st = window.__DTE__.state();
        return { res, stateId: st?.stateId, maskLifted: st?.mechanisms?.maskLifted };
      });
      if (attempt.res?.action === 'lift_mask' || attempt.maskLifted) {
        acceptedWallMs = Date.now() - navStart;
        break;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  // First escape tick: step 1 tick, draw unmarked 1280x720 frame, inspect all escape pieces
  await pollReady();
  const escapeTickInfo = await page.evaluate(() => {
    window.__DTE__.step(1);
    window.__DTE__.setHandsMounted(false);
    window.__DTE__.draw();
    const st = window.__DTE__.state();
    const inv = window.__DTE__.meshInventory();
    const escapeUnitItems = inv.filter((m) => m.unit === 'escape');
    return {
      stateId: st?.stateId,
      tick: st?.tick,
      maskLifted: st?.mechanisms?.maskLifted,
      walker: st?.walker,
      escapeUnitItems,
      deferred: window.__DTE__.deferredLoadStatus(),
    };
  });

  const escapePng = path.join(outDir, 'first_escape_tick_1280x720.png');
  await dumpPng(page, escapePng);

  // Wait for gallery_kings_far ready too if not ready yet
  const gkfDeadline = Date.now() + 180_000;
  while ((escapeReadyWallMs === null || gkfReadyWallMs === null) && Date.now() < gkfDeadline) {
    await pollReady();
    await new Promise((r) => setTimeout(r, 200));
  }

  const out = {
    spawnWallMs,
    burialArrivalWallMs,
    sarcWallMs,
    lidOpenState,
    firstAttemptWallMs,
    firstAttemptAfterBurialSec: Number(((firstAttemptWallMs - burialArrivalWallMs) / 1000).toFixed(2)),
    firstAttempt,
    acceptedWallMs,
    acceptedAfterBurialSec: acceptedWallMs !== null ? Number(((acceptedWallMs - burialArrivalWallMs) / 1000).toFixed(2)) : null,
    escapeReadyWallMs,
    burialToEscapeReadySec: escapeReadyWallMs !== null ? Number(((escapeReadyWallMs - burialArrivalWallMs) / 1000).toFixed(2)) : null,
    gkfReadyWallMs,
    burialToGkfReadySec: gkfReadyWallMs !== null ? Number(((gkfReadyWallMs - burialArrivalWallMs) / 1000).toFixed(2)) : null,
    doorHoldMs: walkPhase.doorHoldMs,
    refusedPng,
    escapePng,
    escapeTickInfo,
    escapeResponses,
  };
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
} finally {
  await b.browser.close();
  await server.close();
}

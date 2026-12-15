import { serveDist } from './lib/serve.mjs';
import { launch } from './lib/browser.mjs';
import fs from 'node:fs';
import path from 'node:path';

const distDir = process.argv[2];
const mode = process.argv[3]; // 'firstload' | 'walk'
const runs = Number(process.argv[4] || 3);
const outJson = process.argv[5];
const mbps = Number(process.argv[6] || 10);

if (!distDir || !mode || !outJson) {
  console.error('Usage: node measure_10mbps_496h.mjs <distDir> <firstload|walk> <runs> <outJson> [mbps=10]');
  process.exit(1);
}

const THROUGHPUT = mbps === 25 ? 3125000 : 1250000;
const SPAWN_Z = 55.0;
const END_Z = -112.5;
const WALK_SPEED_MPS = 3.5;
const WALK_CAP_MS = 600_000;

const AREA_ENTRY_Z = {
  camp_extras: 55.0,
  ramp_corridors: -1.76,
  pillars_treasury: -28.32,
  bridge_keyroom: -55.09,
  gallery_hall: -71.03,
  gallery_kings_near: -76.0,
  gallery_kings_far: -86.0,
  gallery_scorpion: -92.0,
  burial_escape: -105.38,
  burial_chamber: -105.38,
  escape: -105.38,
};

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

async function runOnce(srvUrl, runIdx) {
  const b = await launch({ width: 1280, height: 720 });
  try {
    const page = b.page;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 20,
      downloadThroughput: THROUGHPUT,
      uploadThroughput: THROUGHPUT,
    });

    const origin = new URL(srvUrl).origin;
    const preSpawnReqs = new WeakSet();
    let spawnDone = false;
    const pendingBodies = [];
    const responses = [];
    const non200 = [];
    const failedRequests = [];
    let firstRespMs = null;
    let lastRespMs = null;

    page.on('request', (req) => {
      const u = req.url();
      if (u.startsWith(origin) && !spawnDone) preSpawnReqs.add(req);
    });

    page.on('requestfailed', (req) => {
      const u = req.url();
      if (!u.startsWith(origin)) return;
      failedRequests.push({
        url: u.slice(origin.length),
        errorText: req.failure()?.errorText || 'unknown',
        atSpawnDone: spawnDone,
      });
    });

    page.on('response', (resp) => {
      const u = resp.url();
      if (!u.startsWith(origin)) return;
      const now = Date.now();
      if (firstRespMs === null) firstRespMs = now;
      lastRespMs = now;
      const status = resp.status();
      const finishedBeforeSpawn = !spawnDone;
      const initiatedBeforeSpawn = preSpawnReqs.has(resp.request());
      const p = (async () => {
        let bytes = 0;
        try {
          const buf = await resp.body();
          bytes = buf.length;
        } catch {
          bytes = Number(resp.headers()['content-length'] || 0);
        }
        const entry = {
          url: u.slice(origin.length),
          status,
          bytes,
          finishedBeforeSpawn,
          initiatedBeforeSpawn,
        };
        if (status === 200) responses.push(entry);
        else non200.push(entry);
      })();
      pendingBodies.push(p);
    });

    const navStart = Date.now();
    await page.goto(`${srvUrl}?mode=live&tier=rough&scene=blockout&seed=1`, {
      waitUntil: 'domcontentloaded',
      timeout: 180000,
    });
    await page.waitForFunction(() => Boolean(window.__DTE__ && window.__DTE__.ready), { timeout: 180000 });
    await page.evaluate(() => window.__DTE__.ready);
    await page.waitForFunction(() => !document.getElementById('loading'), { timeout: 180000 });
    const spawnWallMs = Date.now() - navStart;
    spawnDone = true;

    // Wait up to 3s for already-received pendingBodies to finish resp.body()
    await Promise.race([
      Promise.allSettled(pendingBodies),
      new Promise((r) => setTimeout(r, 3000)),
    ]);

    const beforeSpawn200 = responses.filter((r) => r.finishedBeforeSpawn);
    const initiatedBeforeSpawn200 = responses.filter((r) => r.initiatedBeforeSpawn);

    const firstLoadSummary = {
      run: runIdx,
      spawnWallMs,
      beforeSpawn: {
        bytes: beforeSpawn200.reduce((a, r) => a + r.bytes, 0),
        files: beforeSpawn200.length,
      },
      initiatedBeforeSpawn: {
        bytes: initiatedBeforeSpawn200.reduce((a, r) => a + r.bytes, 0),
        files: initiatedBeforeSpawn200.length,
      },
      non200Count: non200.length,
      non200Bytes: non200.reduce((a, r) => a + r.bytes, 0),
      non200Sample: non200.slice(0, 10),
      failedRequestsCount: failedRequests.length,
      failedRequests: failedRequests.slice(0, 20),
    };

    if (mode === 'firstload') {
      return firstLoadSummary;
    }

    // Full-route throttled walk (Burial exact spec + reading exact DeferredLoadGroupStatus[] & doorHoldStats())
    const walkResult = await page.evaluate(
      async ({ SPAWN_Z, END_Z, WALK_SPEED_MPS, WALK_CAP_MS, AREA_ENTRY_Z }) => {
        const dte = window.__DTE__;
        const toMap = (arr) => {
          const m = {};
          if (Array.isArray(arr)) {
            for (const e of arr) if (e && e.id) m[e.id] = e;
          }
          return m;
        };

        const rawDoors = dte.doorHoldStats ? dte.doorHoldStats() : [];
        const doors = rawDoors.length
          ? rawDoors.map((d) => ({ name: d.id, gateZ: d.gateZ, required: [...d.requiredGroups] }))
          : [
              { name: 'door1_tomb_entrance', gateZ: 12.0, required: ['ramp_corridors'] },
              { name: 'door2_pillars_arch', gateZ: -18.0, required: ['pillars_treasury'] },
              { name: 'door3_bridge_keyroom', gateZ: -56.0, required: ['bridge_keyroom'] },
              { name: 'door4_gallery_south', gateZ: -71.5, required: ['gallery_hall', 'gallery_kings_near'] },
              { name: 'door5_burial_seal', gateZ: -103.5, required: ['gallery_kings_far', 'gallery_scorpion', 'burial_escape'] },
            ];

        const status0 = toMap(dte.deferredLoadStatus ? dte.deferredLoadStatus() : []);
        const groupNames = Object.keys(status0);

        const doorHoldMs = {};
        const doorHoldStart = {};
        for (const d of doors) doorHoldMs[d.name] = 0;

        const areaArrivalMs = {};
        const groupReadyMs = {};
        const walkStart = performance.now();
        let prevPerf = walkStart;
        let z = SPAWN_Z;
        let maxDeltaMs = 0;
        let over1000ms = 0;
        let frameCount = 0;

        const isReady = (stMap, g) => Boolean(stMap[g] && stMap[g].ready === true);

        return await new Promise((resolve) => {
          function step() {
            const now = performance.now();
            const elapsed = now - walkStart;
            const dtMs = now - prevPerf;
            prevPerf = now;
            frameCount++;
            if (frameCount > 1) {
              if (dtMs > maxDeltaMs) maxDeltaMs = dtMs;
              if (dtMs > 1000) over1000ms++;
            }

            const st = toMap(dte.deferredLoadStatus ? dte.deferredLoadStatus() : []);
            for (const g of Object.keys(st)) {
              if (groupReadyMs[g] === undefined && isReady(st, g)) {
                groupReadyMs[g] = Math.round(elapsed);
              }
            }

            for (const [area, az] of Object.entries(AREA_ENTRY_Z)) {
              if (areaArrivalMs[area] === undefined && z <= az) {
                areaArrivalMs[area] = Math.round(elapsed);
              }
            }

            // Check door blocking
            let blockedDoor = null;
            for (const d of doors) {
              if (z <= d.gateZ + 0.5 && z >= d.gateZ - 0.5) {
                const missing = d.required.filter((g) => !isReady(st, g));
                if (missing.length > 0) {
                  blockedDoor = d;
                  break;
                }
              }
            }

            if (blockedDoor) {
              if (doorHoldStart[blockedDoor.name] === undefined) {
                doorHoldStart[blockedDoor.name] = now;
              }
              doorHoldMs[blockedDoor.name] = Math.round(now - doorHoldStart[blockedDoor.name]);
            } else {
              const nextZ = Math.max(END_Z, z - (WALK_SPEED_MPS * dtMs) / 1000);
              let clampedZ = nextZ;
              for (const d of doors) {
                if (z > d.gateZ && nextZ < d.gateZ) {
                  const missing = d.required.filter((g) => !isReady(st, g));
                  if (missing.length > 0) {
                    clampedZ = d.gateZ;
                    if (doorHoldStart[d.name] === undefined) doorHoldStart[d.name] = now;
                    break;
                  }
                }
              }
              z = clampedZ;
            }

            if (dte.ensureDeferredForZ) dte.ensureDeferredForZ(z);

            if (z <= END_Z + 0.01 || elapsed >= WALK_CAP_MS) {
              const endStatus = dte.deferredLoadStatus ? dte.deferredLoadStatus() : [];
              resolve({
                finished: z <= END_Z + 0.01,
                finalZ: Number(z.toFixed(2)),
                walkWallMs: Math.round(elapsed),
                frameCount,
                maxDeltaMs: Math.round(maxDeltaMs),
                over1000ms,
                groupNames,
                doors,
                doorHoldMs,
                areaArrivalMs,
                groupReadyMs,
                endStatus,
              });
              return;
            }
            requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
      },
      { SPAWN_Z, END_Z, WALK_SPEED_MPS, WALK_CAP_MS, AREA_ENTRY_Z }
    );

    await Promise.race([
      Promise.allSettled(pendingBodies),
      new Promise((r) => setTimeout(r, 3000)),
    ]);

    const totalBytes = responses.reduce((a, r) => a + r.bytes, 0);
    const totalSpanSec = firstRespMs && lastRespMs && lastRespMs > firstRespMs ? (lastRespMs - firstRespMs) / 1000 : 0;
    const measuredAvgMbps = totalSpanSec > 0 ? (totalBytes * 8) / (totalSpanSec * 1e6) : 0;

    return {
      ...firstLoadSummary,
      walk: walkResult,
      total200Bytes: totalBytes,
      total200Files: responses.length,
      measuredAvgMbps: Number(measuredAvgMbps.toFixed(2)),
      non200Count: non200.length,
      non200Bytes: non200.reduce((a, r) => a + r.bytes, 0),
      non200Sample: non200.slice(0, 10),
      failedRequestsCount: failedRequests.length,
      failedRequests: failedRequests.slice(0, 20),
    };
  } finally {
    await b.browser.close();
  }
}

const server = await serveDist({ dir: distDir, ensureFresh: false });
const results = [];
try {
  for (let i = 1; i <= runs; i++) {
    const r = await runOnce(server.url, i);
    results.push(r);
    console.log(`Run ${i}/${runs}:`, JSON.stringify({
      spawnWallMs: r.spawnWallMs,
      beforeSpawn: r.beforeSpawn,
      initiatedBeforeSpawn: r.initiatedBeforeSpawn,
      non200Count: r.non200Count,
      failedRequestsCount: r.failedRequestsCount,
      walk: r.walk ? {
        finished: r.walk.finished,
        walkWallMs: r.walk.walkWallMs,
        maxDeltaMs: r.walk.maxDeltaMs,
        over1000ms: r.walk.over1000ms,
        doorHoldMs: r.walk.doorHoldMs,
        gallery_kings_far_ready: r.walk.groupReadyMs.gallery_kings_far,
        gallery_kings_far_arrival: r.walk.areaArrivalMs.gallery_kings_far,
        escape_ready: r.walk.groupReadyMs.escape ?? r.walk.groupReadyMs.burial_escape,
        burial_arrival: r.walk.areaArrivalMs.burial_escape,
      } : undefined,
    }));
  }
} finally {
  await server.close();
}

const summary = {
  distDir,
  mode,
  mbps,
  runs,
  medianBeforeSpawnBytes: median(results.map((r) => r.beforeSpawn.bytes)),
  medianBeforeSpawnFiles: median(results.map((r) => r.beforeSpawn.files)),
  medianInitiatedBeforeSpawnBytes: median(results.map((r) => r.initiatedBeforeSpawn.bytes)),
  medianInitiatedBeforeSpawnFiles: median(results.map((r) => r.initiatedBeforeSpawn.files)),
  results,
};

fs.mkdirSync(path.dirname(outJson), { recursive: true });
fs.writeFileSync(outJson, JSON.stringify(summary, null, 2));
console.log('=== SUMMARY ===');
console.log(JSON.stringify({
  medianBeforeSpawnBytes: summary.medianBeforeSpawnBytes,
  medianBeforeSpawnFiles: summary.medianBeforeSpawnFiles,
  medianInitiatedBeforeSpawnBytes: summary.medianInitiatedBeforeSpawnBytes,
  medianInitiatedBeforeSpawnFiles: summary.medianInitiatedBeforeSpawnFiles,
}, null, 2));

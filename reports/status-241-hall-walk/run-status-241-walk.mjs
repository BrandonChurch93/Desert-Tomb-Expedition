import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launch } from './walk-241/tools/lib/browser.mjs';

const OUT_DIR = '/home/user/workspace/repo/out/work/status-241';
const URL = 'http://127.0.0.1:5179/?mode=live&tier=rough&start=pillars-entry';

await mkdir(OUT_DIR, { recursive: true });

const { browser, context, page, chromiumInfo, consoleLines } = await launch({ width: 960, height: 540 });
const cdp = await context.newCDPSession(page);

const transcript = [];
const t0 = Date.now();
const ms = () => Date.now() - t0;
const held = new Set();

async function readState() {
  return page.evaluate(() => {
    const dte = window.__DTE__;
    if (!dte || typeof dte.state !== 'function') return null;
    const st = dte.state();
    return {
      tick: st.tick,
      areaId: st.areaId,
      stateId: st.stateId,
      x: Number(st.walker.x.toFixed(4)),
      y: Number(st.walker.y.toFixed(4)),
      z: Number(st.walker.z.toFixed(4)),
      yaw: Number(st.walker.yaw.toFixed(4)),
      pitch: Number(st.walker.pitch.toFixed(4)),
      eyeY: Number(st.walker.eyeY.toFixed(4)),
      mirrorsAligned: [...st.mechanisms.mirrorsAligned],
      sunBeamHitsSeal: Boolean(st.mechanisms.sunBeamHitsSeal),
      pillarsFarDoorOpenProgress: Number((st.mechanisms.pillarsFarDoorOpenProgress ?? 0).toFixed(4)),
      pillarsOilLit: Boolean(st.mechanisms.pillarsOilLit),
      setBackCount: st.danger.setBackCount,
      lastSetBackId: st.danger.lastSetBackId ?? null,
    };
  });
}

async function keyDown(code) {
  if (held.has(code)) return;
  await page.keyboard.down(code);
  held.add(code);
  transcript.push({ ms: ms(), input: 'keyDown', code, state: await readState() });
}

async function keyUp(code) {
  if (!held.has(code)) return;
  await page.keyboard.up(code);
  held.delete(code);
  transcript.push({ ms: ms(), input: 'keyUp', code, state: await readState() });
}

async function releaseAll() {
  for (const code of [...held]) await keyUp(code);
}

async function pressKey(code) {
  await keyDown(code);
  await page.waitForTimeout(80);
  await keyUp(code);
}

async function saveStill(filename) {
  const fullPath = join(OUT_DIR, filename);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const buf = Buffer.from(data, 'base64');
  await writeFile(fullPath, buf);
  const sha256 = createHash('sha256').update(buf).digest('hex');
  return { filename, path: fullPath, bytes: buf.length, sha256 };
}

async function walkTo(label, tx, tz, tol = 0.4, maxMs = 180000, useRun = true) {
  const startMs = Date.now();
  let st = await readState();
  let lastProgressTick = st.tick;
  let lastX = st.x;
  let lastZ = st.z;
  let startedMoving = false;

  if (useRun) await keyDown('ShiftLeft');

  while (Date.now() - startMs < maxMs) {
    st = await readState();
    const dx = tx - st.x;
    const dz = tz - st.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= tol) {
      await releaseAll();
      st = await readState();
      transcript.push({ ms: ms(), event: `reached_${label}`, target: [tx, tz], state: st });
      return { ok: true, state: st };
    }

    const wantW = dz < -0.15;
    const wantS = dz > 0.15;
    const wantD = dx > 0.15;
    const wantA = dx < -0.15;

    if (wantW) await keyDown('KeyW'); else await keyUp('KeyW');
    if (wantS) await keyDown('KeyS'); else await keyUp('KeyS');
    if (wantD) await keyDown('KeyD'); else await keyUp('KeyD');
    if (wantA) await keyDown('KeyA'); else await keyUp('KeyA');

    if (!startedMoving) {
      startedMoving = true;
      lastProgressTick = st.tick;
    }

    await page.waitForTimeout(200);
    st = await readState();

    if (st.setBackCount > 0) {
      await releaseAll();
      transcript.push({ ms: ms(), event: `setback_${label}`, target: [tx, tz], state: st });
      return { ok: false, reason: `setback:${st.lastSetBackId}`, state: st };
    }

    if (Math.hypot(st.x - lastX, st.z - lastZ) > 0.03) {
      lastProgressTick = st.tick;
      lastX = st.x;
      lastZ = st.z;
    } else if (st.tick - lastProgressTick >= 60) {
      await releaseAll();
      st = await readState();
      transcript.push({ ms: ms(), event: `obstructed_${label}`, target: [tx, tz], state: st });
      return { ok: false, reason: 'obstructed_no_progress_60_ticks', state: st };
    }
  }

  await releaseAll();
  st = await readState();
  transcript.push({ ms: ms(), event: `timeout_${label}`, target: [tx, tz], state: st });
  return { ok: false, reason: 'timeout', state: st };
}

let stoppedAt = null;
const stills = [];

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => Boolean(window.__DTE__ && typeof window.__DTE__.state === 'function'), null, { timeout: 60000 });
  // Let initial frames and GLB assets settle before starting ordinary controls
  await page.waitForFunction(() => {
    const st = window.__DTE__?.state?.();
    return Boolean(st && st.tick >= 10);
  }, null, { timeout: 60000 });

  const initialState = await readState();
  transcript.push({ ms: ms(), event: 'initial_setup_complete_controls_start', state: initialState });

  // Mirror 1: near right [2.0, -2.7, -32.337] -> stand at [0.9, -32.3]
  let r = await walkTo('mirror_1', 0.9, -32.3, 0.4, 180000, true);
  if (!r.ok) {
    stoppedAt = { stage: 'mirror_1_approach', ...r };
  } else {
    await pressKey('KeyE');
    await page.waitForTimeout(300);
    const s = await readState();
    transcript.push({ ms: ms(), event: 'after_interact_mirror_1', state: s });
    if (!s.mirrorsAligned[0]) stoppedAt = { stage: 'mirror_1_interact', reason: 'mirror_1_not_aligned', state: s };
  }

  // Mirror 2: left [-1.867, -2.7, -37.996] -> stand at [-0.8, -38.0]
  if (!stoppedAt) {
    r = await walkTo('mirror_2', -0.8, -38.0, 0.4, 180000, true);
    if (!r.ok) {
      stoppedAt = { stage: 'mirror_2_approach', ...r };
    } else {
      await pressKey('KeyE');
      await page.waitForTimeout(300);
      const s = await readState();
      transcript.push({ ms: ms(), event: 'after_interact_mirror_2', state: s });
      if (!s.mirrorsAligned[1]) stoppedAt = { stage: 'mirror_2_interact', reason: 'mirror_2_not_aligned', state: s };
    }
  }

  // Mirror 3: far right [2.0, -2.7, -38.382] -> stand at [0.9, -38.4]
  if (!stoppedAt) {
    r = await walkTo('mirror_3', 0.9, -38.4, 0.4, 180000, true);
    if (!r.ok) {
      stoppedAt = { stage: 'mirror_3_approach', ...r };
    } else {
      await pressKey('KeyE');
      await page.waitForTimeout(300);
      const s = await readState();
      transcript.push({ ms: ms(), event: 'after_interact_mirror_3', state: s });
      if (!s.mirrorsAligned[2]) stoppedAt = { stage: 'mirror_3_interact', reason: 'mirror_3_not_aligned', state: s };
    }
  }

  // Mirror 4: small far [2.0, -2.7, -44.993] -> stand at [0.9, -45.0]
  if (!stoppedAt) {
    r = await walkTo('mirror_4', 0.9, -45.0, 0.4, 180000, true);
    if (!r.ok) {
      stoppedAt = { stage: 'mirror_4_approach', ...r };
    } else {
      await pressKey('KeyE');
      await page.waitForTimeout(300);
      const s = await readState();
      transcript.push({ ms: ms(), event: 'after_interact_mirror_4', state: s });
      if (!s.mirrorsAligned[3] || !s.sunBeamHitsSeal) {
        stoppedAt = { stage: 'mirror_4_interact', reason: 'mirror_4_or_beam_not_active', state: s };
      }
    }
  }

  // Center aisle before far door while it slides open (3.0 s game time = 180 ticks)
  if (!stoppedAt) {
    r = await walkTo('far_door_approach', 0.0, -49.5, 0.35, 180000, true);
    if (!r.ok) {
      stoppedAt = { stage: 'far_door_approach', ...r };
    } else {
      const waitStart = Date.now();
      let s = await readState();
      const startWaitTick = s.tick;
      while (Date.now() - waitStart < 120000) {
        s = await readState();
        if (s.pillarsFarDoorOpenProgress >= 0.999) break;
        if (s.tick - startWaitTick >= 360) break;
        await page.waitForTimeout(250);
      }
      transcript.push({ ms: ms(), event: 'far_door_open_wait_done', state: s });
      stills.push(await saveStill('pillars-far-door-open.png'));
      if (s.pillarsFarDoorOpenProgress < 0.999) {
        stoppedAt = { stage: 'far_door_opening', reason: 'far_door_did_not_reach_open', state: s };
      }
    }
  }

  // Walk through far door (z=-53.0..-54.0) onto near bridge ledge (z=-54.5, Area 5) — walk speed (no run) for precision
  if (!stoppedAt) {
    r = await walkTo('near_bridge_ledge', 0.0, -54.5, 0.25, 180000, false);
    if (!r.ok) {
      stoppedAt = { stage: 'far_door_passage_to_bridge_ledge', ...r };
      stills.push(await saveStill('pillars-walk-first-stop.png'));
    } else {
      const s = await readState();
      stills.push(await saveStill('pillars-near-bridge-ledge.png'));
      if (s.areaId !== '5' || s.z > -54.0 || s.setBackCount > 0) {
        stoppedAt = { stage: 'near_bridge_ledge_verify', reason: 'not_on_near_bridge_ledge', state: s };
      }
    }
  } else {
    stills.push(await saveStill('pillars-walk-first-stop.png'));
  }

  const finalState = await readState();
  const result = {
    mode: 'real-local-browser-chromium',
    url: URL,
    chromium: chromiumInfo,
    disclosedInitialSetup: {
      queryParam: '?start=pillars-entry',
      appliedOnceBeforeControlsStart: true,
      walkerStart: [0.0, -3.5, -29.5],
      yaw: 0,
      areaId: '4',
      stateId: 'pillars_entry',
      stateChangedAfterSetupOtherThanOrdinaryInputs: false,
    },
    completed: !stoppedAt,
    stoppedAt,
    initialState,
    finalState,
    stills,
    transcriptCount: transcript.length,
    transcript,
    consoleLines: consoleLines.slice(-40),
  };

  await writeFile(join(OUT_DIR, 'walk-result.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({
    completed: result.completed,
    stoppedAt: result.stoppedAt,
    initialState: result.initialState,
    finalState: result.finalState,
    stills: result.stills,
    transcriptCount: result.transcriptCount,
  }, null, 2));
} finally {
  await releaseAll().catch(() => {});
  await browser.close();
}

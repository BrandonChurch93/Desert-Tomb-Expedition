// Reusable ordinary-desktop camp pickup / light / drop capture driver (R36).
// Uses ONLY ordinary keyboard/mouse inputs bound in src/main.ts (KeyW, ArrowLeft, ArrowRight, KeyE, KeyQ,
// canvas mousedown + mousemove + mouseup). Never writes state, never calls setCamera/setHandsMounted,
// never relies on wall-clock key holds or filenames as evidence, and gates capture on work.freeDiskGb.
//
// Acceptance boundary (kit/04-LOOK.md):
// - Code assertions here prove ordinary inputs, observed inventory/pose transitions, lamp-facing alignment,
//   look-down pitch, and post-mutation rAF freshness.
// - Accepting the eventual unmarked PNGs still requires human visual inspection of actual rendered pixels:
//   visible licking flame & warm hand lighting (04-LOOK.md §2.6, §3), clean right-hand pry-bar grip with no
//   finger pass-through and empty crate bar slot (§2.12), dropped bar visibly resting on sand without right
//   hand (§2.10, §2.12), and unmarked side-by-side comparison against approved look targets (T-A, T-B, S01).

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './lib/browser.mjs';
import { loadConfig } from './lib/config.mjs';
import { checkDisk } from './lib/record.mjs';
import { serveDist } from './lib/serve.mjs';

export const ORDINARY_DESKTOP_BINDINGS = Object.freeze({
  walkForward: 'KeyW',
  turnLeft: 'ArrowLeft',
  turnRight: 'ArrowRight',
  interact: 'KeyE',
  dropHeld: 'KeyQ',
  lookDownMouseDrag: Object.freeze({
    pressEvent: 'mousedown',
    moveEvent: 'mousemove',
    releaseEvent: 'mouseup',
    // src/main.ts: pitchDelta -= e.movementY * 0.0025 -> positive dy looks down
    pitchSignPerPx: -0.0025,
  }),
});

export const CAMP_TARGETS = Object.freeze({
  prybarCratePos: Object.freeze([21.9998, -0.955, 54.4544]),
  oilLampFirePoint: Object.freeze([24.36, -0.2, 52.154]),
  cratePickupRadiusM: 1.7,
  lampReachRadiusM: 2.8,
  lampFacingToleranceDeg: 5.0,
  dropLookDownPitchMaxRad: -0.75,
  minFreshDrawsAfterMutation: 2,
});

export function wrapPi(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function computeLampYawErrorDeg(walker) {
  const dx = CAMP_TARGETS.oilLampFirePoint[0] - walker.x;
  const dz = CAMP_TARGETS.oilLampFirePoint[2] - walker.z;
  const targetYaw = Math.atan2(-dx, -dz);
  const errRad = wrapPi(targetYaw - walker.yaw);
  return {
    horizDistM: Math.hypot(dx, dz),
    targetYawRad: targetYaw,
    signedYawErrorRad: errRad,
    signedYawErrorDeg: (errRad * 180) / Math.PI,
  };
}

/**
 * src/main.ts:270 + src/walk/live-step.ts:126:
 * ArrowRight -> turn = +1 -> yaw decreases; ArrowLeft -> turn = -1 -> yaw increases.
 */
export function chooseTurnKey(signedYawErrorRad, toleranceRad = (CAMP_TARGETS.lampFacingToleranceDeg * Math.PI) / 180) {
  if (Math.abs(signedYawErrorRad) <= toleranceRad) return null;
  return signedYawErrorRad < 0 ? ORDINARY_DESKTOP_BINDINGS.turnRight : ORDINARY_DESKTOP_BINDINGS.turnLeft;
}

/**
 * Pure state + freshness assertion for the two ordinary desktop capture states.
 * Never reads or trusts filenames.
 */
export function assertDesktopCarryState(target, state, meta = {}) {
  const reasons = [];
  if (!state || !state.walker || !state.tools || !state.tools.inventory) {
    return { ok: false, reasons: ['missing live walkSim state snapshot'] };
  }
  const inv = state.tools.inventory;
  const w = state.walker;
  const freshDraws = Number(meta.freshDrawsAfterMutation ?? 0);
  if (freshDraws < CAMP_TARGETS.minFreshDrawsAfterMutation) {
    reasons.push(`stale_frame: freshDrawsAfterMutation=${freshDraws} < ${CAMP_TARGETS.minFreshDrawsAfterMutation}`);
  }
  if (inv.torch?.location !== 'other_hand') {
    reasons.push(`torch.location=${inv.torch?.location ?? 'missing'} (expected other_hand)`);
  }
  if (inv.torch?.lit !== true) {
    reasons.push(`torch.lit=${String(inv.torch?.lit)} (expected true)`);
  }

  if (target === 'both_lit_carry') {
    if (inv.prybar?.location !== 'main_hand') {
      reasons.push(`prybar.location=${inv.prybar?.location ?? 'missing'} (expected main_hand)`);
    }
    const lamp = computeLampYawErrorDeg(w);
    if (Math.abs(lamp.signedYawErrorDeg) > CAMP_TARGETS.lampFacingToleranceDeg) {
      reasons.push(
        `not_facing_lamp: signedYawErrorDeg=${lamp.signedYawErrorDeg.toFixed(1)} exceeds +/-${CAMP_TARGETS.lampFacingToleranceDeg} deg`,
      );
    }
    if (lamp.horizDistM >= 3.0) {
      reasons.push(`lamp_out_of_reach: horizDistM=${lamp.horizDistM.toFixed(3)} >= 3.0`);
    }
  } else if (target === 'right_dropped_left_lit_lookdown') {
    if (inv.prybar?.location !== 'ground') {
      reasons.push(`prybar.location=${inv.prybar?.location ?? 'missing'} (expected ground, not camp_crate)`);
    }
    if (!(w.pitch <= CAMP_TARGETS.dropLookDownPitchMaxRad)) {
      reasons.push(`not_looking_down: walker.pitch=${Number(w.pitch).toFixed(3)} > ${CAMP_TARGETS.dropLookDownPitchMaxRad}`);
    }
  } else {
    reasons.push(`unknown target: ${String(target)}`);
  }

  return { ok: reasons.length === 0, reasons };
}

async function waitAnimationFrames(page, count) {
  await page.evaluate(
    (n) =>
      new Promise((resolveDone) => {
        let left = n;
        const step = () => {
          if (--left <= 0) resolveDone();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    count,
  );
}

async function readLiveState(page) {
  return page.evaluate(() => window.__DTE__.state());
}

/**
 * Full ordinary-desktop browser capture run (invoked only when run as CLI on a disk-eligible machine).
 */
export async function runDesktopCampPickupCapture({ outDir, distDir = resolve('dist') } = {}) {
  const config = loadConfig();
  const disk = checkDisk(config, config.work.freeDiskGb);
  if (disk.short) {
    throw new Error(`refusing capture: ${disk.line}`);
  }
  if (!existsSync(distDir)) {
    throw new Error(`dist directory missing at ${distDir}; build before running live capture`);
  }
  const destDir = resolve(outDir || 'out/work/r36-desktop-capture');
  mkdirSync(destDir, { recursive: true });

  const server = await serveDist({ dir: distDir, ensureFresh: false });
  const { browser, page } = await launch({ width: 1280, height: 720 });
  const trace = [];

  try {
    await page.goto(`${server.url}/?mode=live&scene=blockout`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.__DTE__.ready);
    await waitAnimationFrames(page, 2);

    // 1. Advance by observed distance to prybar in the open crate using KeyW
    await page.keyboard.down(ORDINARY_DESKTOP_BINDINGS.walkForward);
    try {
      for (let i = 0; i < 400; i++) {
        await waitAnimationFrames(page, 1);
        const s = await readLiveState(page);
        const d = Math.hypot(
          CAMP_TARGETS.prybarCratePos[0] - s.walker.x,
          CAMP_TARGETS.prybarCratePos[2] - s.walker.z,
        );
        if (d < CAMP_TARGETS.cratePickupRadiusM) break;
      }
    } finally {
      await page.keyboard.up(ORDINARY_DESKTOP_BINDINGS.walkForward);
    }

    // 2. Press KeyE until observed inventory has torch in other_hand AND prybar in main_hand
    for (let i = 0; i < 6; i++) {
      const s = await readLiveState(page);
      if (s.tools.inventory.torch.location === 'other_hand' && s.tools.inventory.prybar.location === 'main_hand') {
        break;
      }
      await page.keyboard.press(ORDINARY_DESKTOP_BINDINGS.interact);
      await waitAnimationFrames(page, 1);
    }

    // 3. Turn toward actual camp oil lamp using ArrowLeft / ArrowRight until |signedYawErrorDeg| <= 5 deg
    for (let i = 0; i < 300; i++) {
      const s = await readLiveState(page);
      const lamp = computeLampYawErrorDeg(s.walker);
      const key = chooseTurnKey(lamp.signedYawErrorRad);
      if (!key) break;
      await page.keyboard.down(key);
      await waitAnimationFrames(page, 1);
      await page.keyboard.up(key);
    }

    // 4. Press KeyE to light torch while facing the actual oil lamp
    await page.keyboard.press(ORDINARY_DESKTOP_BINDINGS.interact);
    await waitAnimationFrames(page, CAMP_TARGETS.minFreshDrawsAfterMutation);
    const sBoth = await readLiveState(page);
    const gBoth = assertDesktopCarryState('both_lit_carry', sBoth, {
      freshDrawsAfterMutation: CAMP_TARGETS.minFreshDrawsAfterMutation,
    });
    trace.push({ step: 'both_lit_carry', tick: sBoth.tick, guard: gBoth });
    if (!gBoth.ok) {
      throw new Error(`both_lit_carry assertion failed: ${gBoth.reasons.join('; ')}`);
    }
    const carryPath = join(destDir, 'desktop-both-lit-carry.png');
    await page.screenshot({ path: carryPath });

    // 5. Press KeyQ to drop right pry bar, then ordinary mouse-drag down on canvas until pitch <= -0.75 rad
    await page.keyboard.press(ORDINARY_DESKTOP_BINDINGS.dropHeld);
    await waitAnimationFrames(page, 1);

    const box = await page.locator('canvas').boundingBox();
    if (!box) throw new Error('canvas bounding box unavailable for ordinary mouse-drag look-down');
    const cx = box.x + box.width * 0.5;
    let cy = box.y + box.height * 0.35;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    try {
      for (let i = 0; i < 40; i++) {
        const s = await readLiveState(page);
        if (s.walker.pitch <= CAMP_TARGETS.dropLookDownPitchMaxRad) break;
        cy += 16;
        await page.mouse.move(cx, cy, { steps: 2 });
        await waitAnimationFrames(page, 1);
      }
    } finally {
      await page.mouse.up();
    }

    await waitAnimationFrames(page, CAMP_TARGETS.minFreshDrawsAfterMutation);
    const sDrop = await readLiveState(page);
    const gDrop = assertDesktopCarryState('right_dropped_left_lit_lookdown', sDrop, {
      freshDrawsAfterMutation: CAMP_TARGETS.minFreshDrawsAfterMutation,
    });
    trace.push({ step: 'right_dropped_left_lit_lookdown', tick: sDrop.tick, guard: gDrop });
    if (!gDrop.ok) {
      throw new Error(`right_dropped_left_lit_lookdown assertion failed: ${gDrop.reasons.join('; ')}`);
    }
    const dropPath = join(destDir, 'desktop-right-dropped-left-lit-lookdown.png');
    await page.screenshot({ path: dropPath });

    const receiptPath = join(destDir, 'receipt.json');
    mkdirSync(dirname(receiptPath), { recursive: true });
    writeFileSync(receiptPath, JSON.stringify({ carryPath, dropPath, trace }, null, 2) + '\n');
    return { carryPath, dropPath, receiptPath, trace };
  } finally {
    await browser.close();
    await server.close();
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runDesktopCampPickupCapture().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}

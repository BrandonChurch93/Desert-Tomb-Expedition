#!/usr/bin/env node
// node tools/perform.mjs (Phase 2, step 6: kit/03-METHOD.md "The performer",
// kit/08-BUILD-ORDER.md).
//
// Uses Vite SSR loader (like tools/walk.mjs) so it runs cleanly under Node 20.
// Runs:
//   1. camp_motion_clip (dig camp walk to open crate, look around, take torch/pry bar/sun disc)
//   2. whole_take (Areas 1..9 including Area 4a treasury) through src/walk/simulation.ts,
//      measuring first-pass duration against walk.minPlayMinutes (10 min = 600 s) and applying
//      the named fallback of kit/03-METHOD.md ("The performer") when short.
// Writes out/work/perform/report.json with both durations and all check results.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'out', 'work', 'perform');
const config = JSON.parse(readFileSync(join(ROOT, 'config', 'showcase.json'), 'utf8'));

function fmtMinSec(seconds) {
  const mins = Math.floor(seconds / 60);
  const rem = (seconds - mins * 60).toFixed(1).padStart(4, '0');
  return `${mins}m ${rem}s`;
}

const server = await createServer({
  root: ROOT,
  logLevel: 'silent',
  server: { middlewareMode: true },
  appType: 'custom',
});

let failed = false;
const fail = (msg) => {
  failed = true;
  console.error(`FAIL  ${msg}`);
};
const pass = (msg) => {
  console.log(`PASS  ${msg}`);
};

try {
  const perfMod = await server.ssrLoadModule('/src/perform/performer.ts');
  const { buildCampMotionClip, runWholeTakeWithFallback, MIN_PLAY_SECONDS } = perfMod;

  // 1. camp_motion_clip
  const campClip = buildCampMotionClip(config.seed);
  if (
    campClip.durationSeconds >= 12 &&
    campClip.durationSeconds <= 18 &&
    campClip.walkSummary.endStateId === 'camp_tools_taken' &&
    campClip.checks.passed
  ) {
    pass(
      `camp_motion_clip | duration: ${campClip.durationSeconds.toFixed(2)} s (${campClip.totalTicks} ticks @ ${campClip.tickHz} Hz) | endState: ${campClip.walkSummary.endStateId} | headLeadRatio: ${(campClip.checks.headLeadRatio * 100).toFixed(1)}% | minHeadHand: ${campClip.checks.minHeadHandDistM.toFixed(3)} m | pausesAlive: ${campClip.checks.pauseWindowCount}`,
    );
  } else {
    fail(
      `camp_motion_clip failed checks (duration=${campClip.durationSeconds.toFixed(2)} s, endState=${campClip.walkSummary.endStateId}, checks.passed=${campClip.checks.passed})`,
    );
  }

  // Determinism check on camp_motion_clip
  const campClip2 = buildCampMotionClip(config.seed);
  const detOk =
    campClip.totalTicks === campClip2.totalTicks &&
    campClip.frames.every(
      (f, i) =>
        Object.is(f.headYawRad, campClip2.frames[i].headYawRad) &&
        Object.is(f.bodyYawRad, campClip2.frames[i].bodyYawRad) &&
        Object.is(f.leftHandWorld[0], campClip2.frames[i].leftHandWorld[0]) &&
        Object.is(f.rightHandWorld[1], campClip2.frames[i].rightHandWorld[1]),
    );
  if (detOk) {
    pass(`camp_motion_clip determinism | bit-identical across ${campClip.totalTicks} ticks (seed=${config.seed})`);
  } else {
    fail('camp_motion_clip determinism mismatch');
  }

  // 2. whole_take (first pass + named fallback if short of walk.minPlayMinutes)
  const whole = runWholeTakeWithFallback(config.seed);
  const fp = whole.firstPass.summary;
  if (fp.finished && fp.setBacks.length === 0) {
    pass(
      `whole_take first pass | finished=${fp.finished} (${fp.endStateId}) | ticks: ${fp.totalTicks} | duration: ${fp.durationSeconds.toFixed(2)} s (${fp.durationMinutes.toFixed(2)} min, ${fmtMinSec(fp.durationSeconds)}) vs minPlayMinutes ${whole.minPlayMinutes} min (${MIN_PLAY_SECONDS} s) | areas: [${fp.visitedAreas.join(', ')}]`,
    );
  } else {
    fail(`whole_take first pass did not finish cleanly (endState=${fp.endStateId}, setBacks=${fp.setBacks.length})`);
  }

  if (whole.fallbackApplied && whole.fallback) {
    const fb = whole.fallback.summary;
    console.log(
      `INFO  Named fallback applied (kit/03-METHOD.md, The performer): first pass was ${whole.firstPass.shortfallSeconds.toFixed(2)} s short of ${MIN_PLAY_SECONDS} s.`,
    );
    if (fb.finished && fb.setBacks.length === 0 && whole.fallback.meetsMinPlay) {
      pass(
        `whole_take fallback | finished=${fb.finished} (${fb.endStateId}) | ticks: ${fb.totalTicks} | duration: ${fb.durationSeconds.toFixed(2)} s (${fb.durationMinutes.toFixed(2)} min, ${fmtMinSec(fb.durationSeconds)}) >= ${MIN_PLAY_SECONDS} s | areas: [${fb.visitedAreas.join(', ')}]`,
      );
    } else {
      fail(
        `whole_take fallback failed (finished=${fb.finished}, duration=${fb.durationSeconds.toFixed(2)} s, setBacks=${fb.setBacks.length})`,
      );
    }
  } else if (whole.firstPass.meetsMinPlay) {
    pass(`whole_take first pass met walk.minPlayMinutes (${MIN_PLAY_SECONDS} s) without fallback`);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const report = {
    seed: config.seed,
    tickHz: config.clock.tickHz,
    walkSpeedMps: config.walk.walkSpeedMps,
    runSpeedMps: config.walk.runSpeedMps,
    minPlayMinutes: whole.minPlayMinutes,
    minPlaySeconds: whole.minPlaySeconds,
    campMotionClip: {
      durationSeconds: campClip.durationSeconds,
      totalTicks: campClip.totalTicks,
      walkEndStateId: campClip.walkSummary.endStateId,
      walkDurationSeconds: campClip.walkSummary.durationSeconds,
      deterministic: detOk,
      checks: campClip.checks,
    },
    wholeTake: {
      firstPass: {
        finished: fp.finished,
        endStateId: fp.endStateId,
        totalTicks: fp.totalTicks,
        durationSeconds: fp.durationSeconds,
        durationMinutes: fp.durationMinutes,
        formatted: fmtMinSec(fp.durationSeconds),
        visitedAreas: fp.visitedAreas,
        setBackCount: fp.setBacks.length,
        meetsMinPlay: whole.firstPass.meetsMinPlay,
        shortfallSeconds: whole.firstPass.shortfallSeconds,
      },
      fallbackApplied: whole.fallbackApplied,
      fallbackReason: whole.fallbackReason,
      fallback: whole.fallback
        ? {
            finished: whole.fallback.summary.finished,
            endStateId: whole.fallback.summary.endStateId,
            totalTicks: whole.fallback.summary.totalTicks,
            durationSeconds: whole.fallback.summary.durationSeconds,
            durationMinutes: whole.fallback.summary.durationMinutes,
            formatted: fmtMinSec(whole.fallback.summary.durationSeconds),
            visitedAreas: whole.fallback.summary.visitedAreas,
            setBackCount: whole.fallback.summary.setBacks.length,
            meetsMinPlay: whole.fallback.meetsMinPlay,
            shortfallSeconds: whole.fallback.shortfallSeconds,
          }
        : null,
      activePass: whole.activePass,
      finalDurationSeconds: whole.finalDurationSeconds,
      finalDurationMinutes: whole.finalDurationMinutes,
      finalFormatted: fmtMinSec(whole.finalDurationSeconds),
    },
  };

  const reportPath = join(OUT_DIR, 'report.json');
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  pass(`Wrote ${reportPath}`);
} finally {
  await server.close();
}

process.exit(failed ? 1 : 0);

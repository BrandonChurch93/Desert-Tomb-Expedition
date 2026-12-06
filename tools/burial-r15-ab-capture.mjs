#!/usr/bin/env node
// Burial R15 matched A/B capture recipe for the post-mask wrapped forehead/face (Area 8).
// Uses the real deterministic pickup camera (S11 in src/capture/filmShots.ts), identical torch,
// frame, exposure, and seed, toggling ONLY ?mummyLinenRelief=0 vs ?mummyLinenRelief=1.
// Crops small unmarked pairs (zero grids/lines/overlays) and measures on-wrapping vs off-wrapping
// separately. Enforces >= 600 MiB real writable reserve + expected output before any render.
// Run with --dry-run on low-disk hosts to validate camera, mask state, and unique output paths
// with zero browser launch and zero file writes.

import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, statfsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
export const REPO_ROOT = resolve(__dirname, '..');
export const MIN_RESERVE_MIB = 600;
export const EXPECTED_OUTPUT_MIB = 2;
export const CAPTURE_WIDTH = 640;
export const CAPTURE_HEIGHT = 360;
export const DETERMINISTIC_SEED = 176;
export const TORCH_PHASE_S = 0.0;
export const MUMMY_WORLD_ORIGIN = [0.0, -2.86, -110.25];

/** Parse the real S11 pickup shot directly from src/capture/filmShots.ts so coordinates never drift. */
export function resolveS11PickupCamera(repoRoot = REPO_ROOT) {
  const src = readFileSync(join(repoRoot, 'src/capture/filmShots.ts'), 'utf8');
  const startIdx = src.indexOf("id: 'S11'");
  if (startIdx < 0) throw new Error('S11 shot not found in src/capture/filmShots.ts');
  const block = src.slice(startIdx, src.indexOf("id: 'S12'", startIdx));
  const vec = (name) => {
    const m = block.match(new RegExp(`${name}:\\s*\\[\\s*([^\\]]+)\\s*\\]`));
    if (!m) throw new Error(`Missing ${name} in S11`);
    return m[1].split(',').map((s) => Number(s.trim()));
  };
  const vfovM = block.match(/vfovDeg:\s*([\d.]+)/);
  if (!vfovM) throw new Error('Missing vfovDeg in S11');
  return {
    shotId: 'S11',
    source: 'src/capture/filmShots.ts',
    pos: vec('endPos'),
    lookAt: vec('endLookAt'),
    vfovDeg: Number(vfovM[1]),
  };
}

/** Verify post-mask mechanism keys exist in src/scenes/blockout.ts and return the deterministic patch. */
export function resolvePostMaskMechanisms(repoRoot = REPO_ROOT) {
  const src = readFileSync(join(repoRoot, 'src/scenes/blockout.ts'), 'utf8');
  const required = ['sarcophagusLidOpenProgress', 'maskLifted', 'burialOilLit'];
  for (const key of required) {
    if (!src.includes(`m.${key}`)) {
      throw new Error(`Mechanism key m.${key} not found in src/scenes/blockout.ts`);
    }
  }
  return {
    source: 'src/scenes/blockout.ts',
    patch: {
      sarcophagusLidOpenProgress: 1.0,
      maskLifted: true,
      burialOilLit: true,
    },
  };
}

/** Project a world-space AABB through the S11 perspective camera to obtain a tight unmarked crop rect. */
export function projectWorldBoxToCrop(cameraSpec, worldMin, worldMax, width = CAPTURE_WIDTH, height = CAPTURE_HEIGHT, padPx = 18) {
  const cam = new THREE.PerspectiveCamera(cameraSpec.vfovDeg, width / height, 0.05, 100);
  cam.position.set(...cameraSpec.pos);
  cam.lookAt(...cameraSpec.lookAt);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (const x of [worldMin[0], worldMax[0]]) {
    for (const y of [worldMin[1], worldMax[1]]) {
      for (const z of [worldMin[2], worldMax[2]]) {
        const p = new THREE.Vector3(x, y, z).project(cam);
        const px = (p.x * 0.5 + 0.5) * width;
        const py = (1 - (p.y * 0.5 + 0.5)) * height;
        minX = Math.min(minX, px);
        minY = Math.min(minY, py);
        maxX = Math.max(maxX, px);
        maxY = Math.max(maxY, py);
      }
    }
  }
  const x0 = Math.max(0, Math.floor(minX - padPx));
  const y0 = Math.max(0, Math.floor(minY - padPx));
  const x1 = Math.min(width, Math.ceil(maxX + padPx));
  const y1 = Math.min(height, Math.ceil(maxY + padPx));
  return { x: x0, y: y0, width: Math.max(16, x1 - x0), height: Math.max(16, y1 - y0) };
}

/** Check real writable reserve in MiB without modifying disk state. */
export function checkWritableReserve(targetDir = REPO_ROOT, minReserveMiB = MIN_RESERVE_MIB, expectedOutputMiB = EXPECTED_OUTPUT_MIB) {
  const st = statfsSync(targetDir);
  const freeMiB = Math.floor((Number(st.bavail) * Number(st.bsize)) / (1024 * 1024));
  const requiredMiB = minReserveMiB + expectedOutputMiB;
  return { freeMiB, requiredMiB, ok: freeMiB >= requiredMiB };
}

/** Build unique, non-colliding output paths under git-ignored out/work/burial_r15/. */
export function buildUniqueOutputPaths(repoRoot = REPO_ROOT, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const nonce = randomBytes(4).toString('hex');
  const runId = `${stamp}-${nonce}`;
  const outDir = join(repoRoot, 'out/work/burial_r15');
  return {
    runId,
    outDir,
    shaderOffPng: join(outDir, `r15_s11_postmask_off_${runId}.png`),
    shaderOnPng: join(outDir, `r15_s11_postmask_on_${runId}.png`),
    metricsJson: join(outDir, `r15_s11_ab_metrics_${runId}.json`),
  };
}

/** Assemble the full deterministic A/B capture plan without launching Chromium or writing files. */
export function buildCapturePlan(repoRoot = REPO_ROOT) {
  const camera = resolveS11PickupCamera(repoRoot);
  const mechanisms = resolvePostMaskMechanisms(repoRoot);
  const outputs = buildUniqueOutputPaths(repoRoot);
  const reserve = checkWritableReserve(repoRoot);

  const [ox, oy, oz] = MUMMY_WORLD_ORIGIN;
  // On-wrapping crop: forehead/face region (local z in [-1.00, -0.73], y in [0.31, 0.50], x in [-0.14, 0.14])
  const onWrapCrop = projectWorldBoxToCrop(camera, [ox - 0.14, oy + 0.31, oz - 1.00], [ox + 0.14, oy + 0.50, oz - 0.73]);
  // Off-wrapping control crop: upper torso/chest outside the z <= -0.73 mask (local z in [-0.55, -0.25], y in [0.22, 0.42])
  const offWrapControlCrop = projectWorldBoxToCrop(camera, [ox - 0.20, oy + 0.22, oz - 0.55], [ox + 0.20, oy + 0.42, oz - 0.25]);
  // Combined small unmarked crop covering both wrapping and adjacent control region
  const x0 = Math.min(onWrapCrop.x, offWrapControlCrop.x);
  const y0 = Math.min(onWrapCrop.y, offWrapControlCrop.y);
  const x1 = Math.max(onWrapCrop.x + onWrapCrop.width, offWrapControlCrop.x + offWrapControlCrop.width);
  const y1 = Math.max(onWrapCrop.y + onWrapCrop.height, offWrapControlCrop.y + offWrapControlCrop.height);
  const pairCrop = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };

  const baseQuery = `mode=capture&tier=preview&seed=${DETERMINISTIC_SEED}`;
  return {
    recipe: 'burial-r15-ab-capture',
    appearance: 'UNKNOWN',
    reserve,
    camera,
    mechanisms,
    frame: { width: CAPTURE_WIDTH, height: CAPTURE_HEIGHT, seed: DETERMINISTIC_SEED, torchPhaseS: TORCH_PHASE_S, stepTicks: 0 },
    variants: {
      off: { query: `?${baseQuery}&mummyLinenRelief=0`, shaderEnabled: false, outputPng: outputs.shaderOffPng },
      on: { query: `?${baseQuery}&mummyLinenRelief=1`, shaderEnabled: true, outputPng: outputs.shaderOnPng },
    },
    crops: { pairCrop, onWrapCrop, offWrapControlCrop },
    outputs,
    approvedReferencesOnDisk: ['kit/04-LOOK.md', 'kit/sheets/burial.md'],
  };
}

function cropRgba(rgba, fullW, rect) {
  const out = new Uint8Array(rect.width * rect.height * 4);
  for (let row = 0; row < rect.height; row++) {
    const srcOff = ((rect.y + row) * fullW + rect.x) * 4;
    out.set(rgba.subarray(srcOff, srcOff + rect.width * 4), row * rect.width * 4);
  }
  return out;
}

function regionStats(rgbaOff, rgbaOn, fullW, rect) {
  let sumLumOff = 0;
  let sumLumOn = 0;
  let sumAbsDiff = 0;
  let maxAbsDiff = 0;
  let n = 0;
  for (let y = rect.y; y < rect.y + rect.height; y++) {
    for (let x = rect.x; x < rect.x + rect.width; x++) {
      const i = (y * fullW + x) * 4;
      const lumOff = 0.2126 * rgbaOff[i] + 0.7152 * rgbaOff[i + 1] + 0.0722 * rgbaOff[i + 2];
      const lumOn = 0.2126 * rgbaOn[i] + 0.7152 * rgbaOn[i + 1] + 0.0722 * rgbaOn[i + 2];
      const d = Math.abs(rgbaOn[i] - rgbaOff[i]) + Math.abs(rgbaOn[i + 1] - rgbaOff[i + 1]) + Math.abs(rgbaOn[i + 2] - rgbaOff[i + 2]);
      sumLumOff += lumOff;
      sumLumOn += lumOn;
      sumAbsDiff += d / 3;
      if (d / 3 > maxAbsDiff) maxAbsDiff = d / 3;
      n++;
    }
  }
  return {
    pixels: n,
    meanLumOff: +(sumLumOff / n).toFixed(3),
    meanLumOn: +(sumLumOn / n).toFixed(3),
    meanAbsChannelDiff: +(sumAbsDiff / n).toFixed(3),
    maxAbsChannelDiff: +maxAbsDiff.toFixed(3),
  };
}

async function runCapture(plan) {
  if (!plan.reserve.ok) {
    throw new Error(
      `Refusing to render: writable reserve is ${plan.reserve.freeMiB} MiB (< ${plan.reserve.requiredMiB} MiB required). Re-run with --dry-run or on an eligible host.`,
    );
  }
  const { openSession, writePng } = await import('./lib/session.mjs');
  const { serveDist } = await import('./lib/serve.mjs');
  const { launch } = await import('./lib/browser.mjs');
  const { codeHash } = await import('./lib/record.mjs');
  void openSession; // keeps parity with repo capture helpers

  const server = await serveDist({ ensureFresh: false, code: codeHash() });
  const captureOne = async (query) => {
    const b = await launch({ width: plan.frame.width, height: plan.frame.height });
    try {
      await b.page.goto(`${server.url}${query}`);
      await b.page.evaluate(() => window.__DTE__.ready);
      await b.page.evaluate(
        ([w, h, patch, cam, phaseS]) => {
          window.__DTE__.setFormat(w, h);
          window.__DTE__.sessionTestStart();
          window.__DTE__.sessionMechanisms(patch);
          window.__DTE__.setHandsMounted(true, phaseS);
          window.__DTE__.setCamera(cam.pos, cam.lookAt, cam.vfovDeg);
          window.__DTE__.draw();
        },
        [plan.frame.width, plan.frame.height, plan.mechanisms.patch, plan.camera, plan.frame.torchPhaseS],
      );
      const px = await b.page.evaluate(() => window.__DTE__.pixels());
      return new Uint8Array(Buffer.from(px.base64, 'base64'));
    } finally {
      await b.close();
    }
  };

  try {
    const rgbaOff = await captureOne(plan.variants.off.query);
    const rgbaOn = await captureOne(plan.variants.on.query);
    mkdirSync(plan.outputs.outDir, { recursive: true });
    writePng(plan.outputs.shaderOffPng, plan.crops.pairCrop.width, plan.crops.pairCrop.height, cropRgba(rgbaOff, plan.frame.width, plan.crops.pairCrop));
    writePng(plan.outputs.shaderOnPng, plan.crops.pairCrop.width, plan.crops.pairCrop.height, cropRgba(rgbaOn, plan.frame.width, plan.crops.pairCrop));
    const report = {
      ...plan,
      appearance: 'CAPTURED_NEEDS_VISUAL_REVIEW',
      onWrapping: regionStats(rgbaOff, rgbaOn, plan.frame.width, plan.crops.onWrapCrop),
      offWrappingControl: regionStats(rgbaOff, rgbaOn, plan.frame.width, plan.crops.offWrapControlCrop),
    };
    writeFileSync(plan.outputs.metricsJson, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await server.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dryRun = process.argv.includes('--dry-run');
  const plan = buildCapturePlan(REPO_ROOT);
  if (dryRun) {
    console.log(JSON.stringify({ dryRun: true, ...plan }, null, 2));
  } else {
    runCapture(plan).catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
  }
}

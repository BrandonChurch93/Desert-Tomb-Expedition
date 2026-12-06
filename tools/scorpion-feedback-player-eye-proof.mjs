// Staged replay player-eye proof of the Area 7 scorpion flinch/fall candidate (agent/area7-scorpion-feedback).
// Zero edits to game, camera, sound, configuration, or main.
// Captures 4 plain, unmarked low-cost (960x540, rough tier) player-eye PNGs directly from the production
// WalkSimulation + BlockoutScene + ScorpionRig plus a compact JSON of recorded camera, subject, light poses,
// and action samples:
//   01-before-hit.png          - immediately before pry bar hit 1 (emerged, action = 'hiss', hits = 0/4)
//   02-mid-flinch.png          - 6 ticks into the 24-tick 'flinch' after hit 1 (hits = 1/4)
//   03-after-defeat-settled.png - 100 ticks after final hit 4/4 ('fall' settled on gallery floor)
//   04-on-return.png           - after walking into Area 8 and returning to [0, -96.0] with repeated interact()

import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openEmulator } from './lib/emulator.mjs';
import { writePng } from './lib/session.mjs';
import { ROOT } from './lib/record.mjs';

const WIDTH = 960;
const HEIGHT = 540;
const OUT_NAME = process.argv[2] || 'area7-scorpion-feedback';
const FALL_ONLY = process.argv.includes('--fall-only');
const PROOF_DIR = join(ROOT, 'proofs', OUT_NAME);
const WORK_DIR = join(ROOT, 'out', 'work', OUT_NAME);

const GALLERY_TORCH_Z = [-77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85];

async function enterWithoutReset(page) {
  await page.waitForSelector('#xr-enter', { timeout: 20000 });
  await page.click('#xr-enter');
  await page.waitForFunction(
    () => {
      const r = window.__DTE__.sessionReport();
      return r.presenting && r.frames > 1;
    },
    null,
    { timeout: 30000 },
  );
}

async function readPixels(page) {
  const chunk = 6 * 1024 * 1024;
  let from = 0;
  const parts = [];
  let length = Infinity;
  let width = 0;
  let height = 0;
  while (from < length) {
    const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]);
    length = r.length;
    width = r.width;
    height = r.height;
    parts.push(Buffer.from(r.base64, 'base64'));
    from = r.to;
  }
  return { width, height, data: Buffer.concat(parts) };
}

async function captureDesktopEyeFrame(emu, filename, meta) {
  // Exit XR so camera sits directly on scene at walkSim.state.walker player eye (no XR rig offset)
  await emu.exit();
  await emu.page.evaluate(([w, h]) => window.__DTE__.setFormat(w, h), [WIDTH, HEIGHT]);
  const drawInfo = await emu.page.evaluate(() => window.__DTE__.draw());
  const raw = await readPixels(emu.page);
  const outPath = join(PROOF_DIR, filename);
  const pngMeta = writePng(outPath, raw);
  copyFileSync(outPath, join(WORK_DIR, filename));
  const snap = await emu.page.evaluate(() => window.__DTE__.state());
  const litTorches = [];
  const litArr = snap.mechanisms.galleryTorchesLit;
  for (let i = 0; i < litArr.length; i++) {
    if (!litArr[i]) continue;
    const side = i < 8 ? 'left' : 'right';
    const localIdx = i % 8;
    litTorches.push({
      index: i,
      side,
      pillarNumber: localIdx + 2,
      pos: [side === 'left' ? -3.4 : 3.4, -1.5, GALLERY_TORCH_Z[localIdx]],
    });
  }
  return {
    file: `proofs/${OUT_NAME}/${filename}`,
    width: raw.width,
    height: raw.height,
    bytes: pngMeta.bytes,
    fileSha256: pngMeta.fileSha256,
    pixelsSha256: pngMeta.pixelsSha256,
    drawCalls: drawInfo.drawCalls,
    trianglesASample: drawInfo.trianglesASample,
    camera: {
      pos: [snap.walker.x, snap.walker.eyeY, snap.walker.z],
      floorY: snap.walker.y,
      yawRad: snap.walker.yaw,
      pitchRad: snap.walker.pitch,
      source: 'desktop-player-eye (walkSim.state.walker, no setCamera override)',
    },
    subject: {
      scorpionPosition: snap.mechanisms.scorpionPosition,
      scorpionEmerged: snap.mechanisms.scorpionEmerged,
      scorpionEmergeTicks: snap.mechanisms.scorpionEmergeTicks,
      scorpionHitsTaken: snap.mechanisms.scorpionHitsTaken,
      scorpionHitsRequired: snap.mechanisms.scorpionHitsRequired,
      scorpionDefeated: snap.mechanisms.scorpionDefeated,
      stateId: snap.stateId,
      areaId: snap.areaId,
    },
    lights: {
      carriedTorchLit: snap.tools.inventory.torch.lit,
      carriedTorchLocation: snap.tools.inventory.torch.location,
      litGalleryTorchCount: litTorches.length,
      litGalleryTorches: litTorches,
    },
    tick: snap.tick,
    ...meta,
  };
}

async function main() {
  mkdirSync(PROOF_DIR, { recursive: true });
  mkdirSync(WORK_DIR, { recursive: true });

  const emu = await openEmulator({ tier: 'rough', width: 320, height: 180 });
  try {
    console.log('entering emulator...');
    await emu.enter();

    // Staged replay setup: pick up real camp tools and light carried torch via real interact()
    await emu.place(22.99, 54.95, 0);
    await emu.page.evaluate(() => window.__DTE__.interact());
    await emu.page.evaluate(() => window.__DTE__.interact());
    await emu.page.evaluate(() => window.__DTE__.interact());
    await emu.place(24.36, 53.0, 0);
    await emu.page.evaluate(() => window.__DTE__.interact());

    // Place walker at recorded Area 7 player-eye fight pose [0, -1.85, -96.0], yaw 0 (-Z)
    await emu.place(0, -96.0, 0);
    // Light gallery wall torches along the aisle & end bay (including right pillar 7 index 13 to trigger real emergence)
    const galleryTorchesLit = [
      true, false, true, false, true, true, true, true,
      false, true, false, true, true, true, true, true,
    ];
    await emu.mech({ galleryTorchesLit });

    // Step 250 ticks through production WalkSimulation + BlockoutScene + ScorpionRig -> continuous emergence -> 'hiss'
    console.log('stepping 250 ticks for emergence...');
    await emu.step(250, 250);

    const moments = [];

    if (!FALL_ONLY) {
      // Moment 1: immediately before hit 1
      console.log('capturing 01-before-hit...');
      moments.push(
        await captureDesktopEyeFrame(emu, '01-before-hit.png', {
          id: '01-before-hit',
          expectedRigAction: 'hiss',
          note: 'Immediately before pry bar hit 1; scorpion has completed continuous emergence and stands in hiss.',
        }),
      );

      // Re-enter without reset, register hit 1 via real interact(), step 6 ticks into the 24-tick 'flinch'
      await enterWithoutReset(emu.page);
    }

    const hit1 = await emu.page.evaluate(() => window.__DTE__.interact());
    await emu.step(6, 6);
    if (!FALL_ONLY) {
      console.log('capturing 02-mid-flinch...');
      moments.push(
        await captureDesktopEyeFrame(emu, '02-mid-flinch.png', {
          id: '02-mid-flinch',
          expectedRigAction: 'flinch',
          interactResult: hit1,
          note: '6 ticks into the 24-tick existing ScorpionRig flinch recoil immediately after pry bar hit 1.',
        }),
      );

      // Re-enter without reset, finish cooldown + land remaining hits through defeat, then step 100 ticks for 'fall' to settle
      await enterWithoutReset(emu.page);
    }
    await emu.step(24, 24); // complete flinch + cooldown (total 30 ticks since hit 1)
    const hitLog = [hit1];
    const snapBeforeFinish = await emu.page.evaluate(() => window.__DTE__.state());
    const remaining = snapBeforeFinish.mechanisms.scorpionHitsRequired - snapBeforeFinish.mechanisms.scorpionHitsTaken;
    for (let i = 0; i < remaining; i++) {
      const r = await emu.page.evaluate(() => window.__DTE__.interact());
      hitLog.push(r);
      if (i < remaining - 1) {
        await emu.step(30, 30);
      }
    }
    // Step 100 ticks (1.67 s > 1.4 s fall duration) so 'fall' settles cleanly on gallery floor
    await emu.step(100, 100);
    console.log('capturing 03-after-defeat-settled...');
    moments.push(
      await captureDesktopEyeFrame(emu, '03-after-defeat-settled.png', {
        id: '03-after-defeat-settled',
        expectedRigAction: 'fall',
        hitSequence: hitLog,
        note: '100 ticks after final lethal hit (4/4); ScorpionRig existing fall has settled on the gallery floor.',
      }),
    );

    // Re-enter without reset, visit Area 8 (0, -105.2), step 30 ticks, return to (0, -96.0, yaw=0), press interact() -> 'none'
    await enterWithoutReset(emu.page);
    await emu.place(0, -105.2, 0);
    await emu.step(30, 30);
    await emu.place(0, -96.0, 0);
    const returnInteract = await emu.page.evaluate(() => window.__DTE__.interact());
    await emu.step(10, 10);
    console.log('capturing 04-on-return...');
    moments.push(
      await captureDesktopEyeFrame(emu, '04-on-return.png', {
        id: '04-on-return',
        expectedRigAction: 'fall',
        returnInteractResult: returnInteract,
        note: 'Returned to [0, -96.0] after visiting Area 8 and pressing interact() again; creature stays down with no extra reward.',
      }),
    );

    const record = {
      replayKind: 'staged-replay',
      branch: 'agent/area7-scorpion-feedback-proof',
      candidateCommit: '655f5c37',
      tier: 'rough',
      renderer: 'Chromium Headless WebGL2 (SwiftShader)',
      resolution: { width: WIDTH, height: HEIGHT },
      unmarked: true,
      note: 'Staged replay passing registered-hit desktop interactions through production WalkSimulation + BlockoutScene + ScorpionRig from the desktop player eye (no setCamera override).',
      moments,
    };

    const jsonPath = join(PROOF_DIR, 'recorded-moments.json');
    writeFileSync(jsonPath, JSON.stringify(record, null, 2) + '\n');
    copyFileSync(jsonPath, join(WORK_DIR, 'recorded-moments.json'));
    console.log('CAPTURED_PROOF_OK', jsonPath);
    for (const m of moments) {
      console.log(
        `${m.id}: tick=${m.tick} hits=${m.subject.scorpionHitsTaken}/${m.subject.scorpionHitsRequired} ` +
          `defeated=${m.subject.scorpionDefeated} pos=[${m.subject.scorpionPosition.map((n) => n.toFixed(3)).join(',')}] ` +
          `bytes=${m.bytes} sha=${m.pixelsSha256.slice(0, 12)}`,
      );
    }
  } finally {
    await emu.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

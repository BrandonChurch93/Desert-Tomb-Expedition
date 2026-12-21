#!/usr/bin/env node
/**
 * Task 51: Review Stop 1 `standins` diagnostic audit on a fresh build.
 *
 * Measures:
 *   1. Stills: `gallery.look` and `gallery.test` at their tick (`PHASE3_STILL_TICK = 120`).
 *   2. Performer's path in the gallery before `[2.6, -3.5, -94.85]` at 0.5 s intervals (30 ticks @ 60 Hz):
 *      - looking down the gallery (-Z), looking back (+Z), both with and without first-person hands;
 *      - at `holder_gallery` (`[-3.3, -2.0, -73.0]`), where the torch is taken from its iron holder.
 *
 * For every frame, runs BOTH:
 *   - canonical `setDiagnostic('standins')` magenta pixel share (exact gate threshold), and
 *   - `standinsPixelBreakdown()` (1-sample ungraded 12-bit ID buffer, exact occlusion-accurate per-part pixels).
 *
 * Outputs a JSON report under `out/work/task51-standins-audit.json` (git-ignored) and prints a concise summary.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { openSession } from './lib/session.mjs';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const WIDTH = 640;
const HEIGHT = 360;
const TICK_HZ = 60;
const BASE_TICK = 120; // PHASE3_STILL_TICK
const WALK_SPEED_MPS = 1.3;
const EYE_HEIGHT_M = 1.65;
const FLOOR_Y = -3.5;
const EYE_Y = FLOOR_Y + EYE_HEIGHT_M; // -1.85
const HFOV_DEG = 70;
const VFOV_DEG =
  (2 * Math.atan(Math.tan(((HFOV_DEG * Math.PI) / 180) / 2) / (WIDTH / HEIGHT)) * 180) / Math.PI;

// Area 7 path points from world/layout.json before [2.6, -3.5, -94.85]
const GALLERY_WAYPOINTS = [
  [0.0, FLOOR_Y, -71.0],
  [0.0, FLOOR_Y, -72.5],
  [-2.6, FLOOR_Y, -77.35],
  [2.6, FLOOR_Y, -80.85],
  [-2.6, FLOOR_Y, -84.35],
  [2.6, FLOOR_Y, -87.85],
  [-2.6, FLOOR_Y, -91.35],
  [2.6, FLOOR_Y, -94.85], // excluded endpoint: we stop strictly before this point
];

const HOLDER_GALLERY_POS = [-3.3, -2.0, -73.0];

function countStandInPixels(rgba, w, h) {
  let count = 0;
  const total = w * h;
  for (let i = 0; i < total; i++) {
    const off = i * 4;
    const r = rgba[off];
    const g = rgba[off + 1];
    const b = rgba[off + 2];
    if (r > 120 && g < 80 && b > 60 && r > g + 60) {
      count += 1;
    }
  }
  return count;
}

function samplePolylineBeforeEnd(waypoints, stepM) {
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dz);
    segs.push({ a, b, len, startDist: totalLen, endDist: totalLen + len });
    totalLen += len;
  }
  const samples = [];
  // Stop strictly before the last waypoint [2.6, -3.5, -94.85] (at least 0.5 m before it)
  const maxDist = totalLen - 0.5;
  let idx = 0;
  for (let d = 0; d <= maxDist + 1e-6; d += stepM) {
    const clamped = Math.min(d, maxDist);
    const seg = segs.find((s) => clamped <= s.endDist + 1e-9) ?? segs[segs.length - 1];
    const u = seg.len > 0 ? Math.max(0, Math.min(1, (clamped - seg.startDist) / seg.len)) : 0;
    const x = seg.a[0] + (seg.b[0] - seg.a[0]) * u;
    const z = seg.a[2] + (seg.b[2] - seg.a[2]) * u;
    const tSec = idx * 0.5;
    const tick = BASE_TICK + idx * 30;
    samples.push({ idx, tSec, tick, distM: clamped, pos: [x, EYE_Y, z] });
    idx += 1;
  }
  return { samples, totalLen };
}

async function measureCurrentFrame(session, label, meta) {
  // Ruling 530c(4): query standinsPixelBreakdown before enabling the standins material swap.
  const breakdown = await session.call('standinsPixelBreakdown');
  await session.call('setDiagnostic', 'standins');
  await session.call('draw');
  const px = await session.pixels();
  const magentaPixels = countStandInPixels(px.data, px.width, px.height);
  const totalPixels = px.width * px.height;
  const magentaPct = (magentaPixels / totalPixels) * 100;
  await session.call('setDiagnostic', null);
  return {
    label,
    ...meta,
    width: px.width,
    height: px.height,
    totalPixels,
    magentaPixels,
    magentaPct,
    idFlaggedPixels: breakdown.flaggedPixels,
    idFlaggedPct: (breakdown.flaggedPixels / totalPixels) * 100,
    parts: breakdown.parts,
  };
}

async function main() {
  const partsJson = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
  const partMeta = new Map();
  for (const [unit, u] of Object.entries(partsJson.units)) {
    for (const p of u.parts) {
      partMeta.set(p.id, { unit, id: p.id, state: p.state, name: p.name ?? p.id });
    }
  }

  const stepM = WALK_SPEED_MPS * 0.5; // 0.65 m per 0.5 s
  const { samples, totalLen } = samplePolylineBeforeEnd(GALLERY_WAYPOINTS, stepM);

  const frames = [];
  let meshInventory = [];
  const session = await openSession({ tier: 'rough', scene: 'blockout', quiet: false });
  console.log(`standins-audit: code ${session.code} (rebuilt=${session.rebuilt})`);
  try {
    await session.call('setFormat', WIDTH, HEIGHT, 30);
    meshInventory = await session.call('meshInventory');

    // 1. Stills: gallery.look and gallery.test at their tick (120)
    for (const view of ['gallery.look', 'gallery.test']) {
      await session.call('still', view);
      const f = await measureCurrentFrame(session, `still:${view}`, {
        category: 'still',
        view,
        tick: BASE_TICK,
        tSec: 0,
      });
      frames.push(f);
      console.log(
        `[still] ${view} @ tick ${BASE_TICK}: magenta=${f.magentaPixels}/${f.totalPixels} (${f.magentaPct.toFixed(2)}%), id=${f.idFlaggedPixels} (${f.idFlaggedPct.toFixed(2)}%), parts=${f.parts.length}`,
      );
    }

    // 2. Path frames along Area 7 polyline before [2.6, -3.5, -94.85]
    // Initialize Review Stop 1 gallery lighting & mechanism state once via gallery.look
    await session.call('still', 'gallery.look');

    const lookModes = [
      { name: 'down', hands: false, dz: -10, dy: -0.05 },
      { name: 'back', hands: false, dz: 10, dy: -0.05 },
      { name: 'down_hands', hands: true, dz: -10, dy: -0.05 },
      { name: 'back_hands', hands: true, dz: 10, dy: -0.05 },
    ];

    for (const s of samples) {
      for (const mode of lookModes) {
        await session.call('setHandsMounted', mode.hands, s.tSec);
        const lookAt = [s.pos[0], s.pos[1] + mode.dy, s.pos[2] + mode.dz];
        await session.call('setCamera', s.pos, lookAt, VFOV_DEG);
        const f = await measureCurrentFrame(
          session,
          `path:${mode.name}:t=${s.tSec.toFixed(1)}s:tick=${s.tick}`,
          {
            category: 'path',
            look: mode.name,
            hands: mode.hands,
            tSec: s.tSec,
            tick: s.tick,
            distM: Number(s.distM.toFixed(3)),
            pos: s.pos.map((v) => Number(v.toFixed(3))),
            lookAt: lookAt.map((v) => Number(v.toFixed(3))),
            vfovDeg: Number(VFOV_DEG.toFixed(2)),
          },
        );
        frames.push(f);
      }
    }

    // 3. Iron torch holder frames at holder_gallery ([-3.3, -2.0, -73.0])
    const holderSteps = [
      { tSec: 0.0, tick: BASE_TICK + 0, pos: [0.0, EYE_Y, -72.5], lookAt: HOLDER_GALLERY_POS },
      { tSec: 0.5, tick: BASE_TICK + 30, pos: [-0.73, EYE_Y, -72.67], lookAt: HOLDER_GALLERY_POS },
      { tSec: 1.0, tick: BASE_TICK + 60, pos: [-1.47, EYE_Y, -72.83], lookAt: HOLDER_GALLERY_POS },
      { tSec: 1.5, tick: BASE_TICK + 90, pos: [-2.2, EYE_Y, -73.0], lookAt: HOLDER_GALLERY_POS },
      { tSec: 2.0, tick: BASE_TICK + 120, pos: [-2.2, EYE_Y, -73.0], lookAt: HOLDER_GALLERY_POS },
    ];
    for (const hs of holderSteps) {
      for (const hands of [false, true]) {
        await session.call('setHandsMounted', hands, hs.tSec);
        await session.call('setCamera', hs.pos, hs.lookAt, VFOV_DEG);
        const modeName = hands ? 'holder_hands' : 'holder_nohands';
        const f = await measureCurrentFrame(
          session,
          `path:${modeName}:t=${hs.tSec.toFixed(1)}s:tick=${hs.tick}`,
          {
            category: 'path',
            look: modeName,
            hands,
            tSec: hs.tSec,
            tick: hs.tick,
            pos: hs.pos,
            lookAt: hs.lookAt,
            vfovDeg: Number(VFOV_DEG.toFixed(2)),
          },
        );
        frames.push(f);
      }
    }
  } finally {
    await session.close();
  }

  // Aggregate per raw (unit, part) across all frames
  const byPart = new Map();
  for (const f of frames) {
    for (const p of f.parts) {
      const key = `${p.unit}\0${p.part}`;
      let rec = byPart.get(key);
      if (!rec) {
        const meta = partMeta.get(p.part) ?? null;
        rec = {
          unit: p.unit,
          part: p.part,
          partsJsonMatch: meta ? meta.id : null,
          partsJsonUnit: meta ? meta.unit : null,
          partsJsonState: meta ? meta.state : null,
          maxPixels: 0,
          maxSharePct: 0,
          maxFrame: '',
          inStills: false,
          inPath: false,
          stillMaxPct: 0,
          stillMaxFrame: '',
          pathMaxPct: 0,
          pathMaxFrame: '',
          frameCount: 0,
        };
        byPart.set(key, rec);
      }
      rec.frameCount += 1;
      if (f.category === 'still') {
        rec.inStills = true;
        if (p.sharePct > rec.stillMaxPct) {
          rec.stillMaxPct = p.sharePct;
          rec.stillMaxFrame = f.label;
        }
      } else {
        rec.inPath = true;
        if (p.sharePct > rec.pathMaxPct) {
          rec.pathMaxPct = p.sharePct;
          rec.pathMaxFrame = f.label;
        }
      }
      if (p.pixels > rec.maxPixels) {
        rec.maxPixels = p.pixels;
        rec.maxSharePct = p.sharePct;
        rec.maxFrame = f.label;
      }
    }
  }

  const stills = frames.filter((f) => f.category === 'still');
  const pathFrames = frames.filter((f) => f.category === 'path');
  const maxPathMagenta = pathFrames.reduce((best, f) => (f.magentaPixels > best.magentaPixels ? f : best), pathFrames[0]);
  const maxPathNoHands = pathFrames
    .filter((f) => !f.hands)
    .reduce((best, f) => (f.magentaPixels > best.magentaPixels ? f : best), pathFrames.find((f) => !f.hands));
  const maxPathDownNoHands = pathFrames
    .filter((f) => f.look === 'down')
    .reduce((best, f) => (f.magentaPixels > best.magentaPixels ? f : best), pathFrames.find((f) => f.look === 'down'));
  const maxPathBackNoHands = pathFrames
    .filter((f) => f.look === 'back')
    .reduce((best, f) => (f.magentaPixels > best.magentaPixels ? f : best), pathFrames.find((f) => f.look === 'back'));
  const maxPathHolderHands = pathFrames
    .filter((f) => f.look === 'holder_hands')
    .reduce((best, f) => (f.magentaPixels > best.magentaPixels ? f : best), pathFrames.find((f) => f.look === 'holder_hands'));

  const outDir = resolve(ROOT, 'out/work');
  mkdirSync(outDir, { recursive: true });
  const outArgIdx = process.argv.indexOf('--out');
  const outName = outArgIdx >= 0 && process.argv[outArgIdx + 1] ? process.argv[outArgIdx + 1] : 'task52-standins-audit.json';
  const outPath = resolve(outDir, outName);
  const maxAbsMagentaIdDiff = frames.reduce(
    (best, f) => Math.max(best, Math.abs(f.magentaPixels - f.idFlaggedPixels)),
    0,
  );
  const framesWithDiff = frames.filter((f) => f.magentaPixels !== f.idFlaggedPixels).length;
  const summary = {
    meta: {
      codeHash: session.code,
      rebuilt: session.rebuilt,
      width: WIDTH,
      height: HEIGHT,
      tickHz: TICK_HZ,
      baseTick: BASE_TICK,
      walkSpeedMps: WALK_SPEED_MPS,
      eyeHeightM: EYE_HEIGHT_M,
      hfovDeg: HFOV_DEG,
      vfovDeg: Number(VFOV_DEG.toFixed(4)),
      polylineTotalLenM: Number(totalLen.toFixed(3)),
      pathSamplesCount: samples.length,
      totalFramesMeasured: frames.length,
      maxAbsMagentaIdDiff,
      framesWithDiff,
    },
    meshInventory,
    stills: stills.map((f) => ({
      view: f.view,
      tick: f.tick,
      magentaPixels: f.magentaPixels,
      magentaPct: Number(f.magentaPct.toFixed(4)),
      idFlaggedPixels: f.idFlaggedPixels,
      idFlaggedPct: Number(f.idFlaggedPct.toFixed(4)),
      parts: f.parts,
    })),
    pathPeaks: {
      overall: { label: maxPathMagenta.label, magentaPixels: maxPathMagenta.magentaPixels, magentaPct: Number(maxPathMagenta.magentaPct.toFixed(4)), idFlaggedPixels: maxPathMagenta.idFlaggedPixels, pos: maxPathMagenta.pos, lookAt: maxPathMagenta.lookAt },
      noHandsOverall: { label: maxPathNoHands.label, magentaPixels: maxPathNoHands.magentaPixels, magentaPct: Number(maxPathNoHands.magentaPct.toFixed(4)), idFlaggedPixels: maxPathNoHands.idFlaggedPixels, pos: maxPathNoHands.pos, lookAt: maxPathNoHands.lookAt },
      downNoHands: { label: maxPathDownNoHands.label, magentaPixels: maxPathDownNoHands.magentaPixels, magentaPct: Number(maxPathDownNoHands.magentaPct.toFixed(4)), idFlaggedPixels: maxPathDownNoHands.idFlaggedPixels, pos: maxPathDownNoHands.pos, lookAt: maxPathDownNoHands.lookAt },
      backNoHands: { label: maxPathBackNoHands.label, magentaPixels: maxPathBackNoHands.magentaPixels, magentaPct: Number(maxPathBackNoHands.magentaPct.toFixed(4)), idFlaggedPixels: maxPathBackNoHands.idFlaggedPixels, pos: maxPathBackNoHands.pos, lookAt: maxPathBackNoHands.lookAt },
      holderHands: { label: maxPathHolderHands.label, magentaPixels: maxPathHolderHands.magentaPixels, magentaPct: Number(maxPathHolderHands.magentaPct.toFixed(4)), idFlaggedPixels: maxPathHolderHands.idFlaggedPixels, pos: maxPathHolderHands.pos, lookAt: maxPathHolderHands.lookAt },
    },
    flaggedParts: [...byPart.values()].sort((a, b) => b.maxPixels - a.maxPixels),
    frames,
  };
  writeFileSync(outPath, JSON.stringify(summary, null, 2));

  console.log('\n=== SUMMARY ===');
  console.log(`code ${session.code} (rebuilt=${session.rebuilt})`);
  console.log(`Frames measured: ${frames.length} (${stills.length} stills + ${pathFrames.length} path frames)`);
  console.log('Path peaks:', JSON.stringify(summary.pathPeaks, null, 2));
  console.log('\nFlagged raw (unit, part) entries:', summary.flaggedParts.length);
  for (const r of summary.flaggedParts) {
    const where = r.inStills && r.inPath ? 'both' : r.inStills ? 'stills' : 'path';
    console.log(
      `  [${r.unit}] ${r.part} -> PARTS.json=${r.partsJsonMatch ?? 'UNMATCHED'} (${r.partsJsonState ?? '?'}) | max=${r.maxSharePct.toFixed(4)}% (${r.maxPixels} px) @ ${r.maxFrame} | where=${where} | frames=${r.frameCount}`,
    );
  }
  console.log(`\nWrote ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

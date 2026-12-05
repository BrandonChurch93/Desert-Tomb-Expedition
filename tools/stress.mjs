#!/usr/bin/env node
// npm run stress -- [--tier rough] [--size 1280x720] [--take escape.walk] [--scene blockout]
// Measures frame render time (seconds per frame), draw calls, and triangles at the heaviest
// moments of the escape sequence on ?scene=blockout (kit/08-BUILD-ORDER.md, Phase 4, step 2;
// kit/05-ARCHITECTURE.md, The helper commands).
// Writes out/work/stress/stress.json and PNGs of the measured frames under out/work/stress/.

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { openSession, writePng, args, parseSize, nowS } from './lib/session.mjs';
import { baseRecord, writeJson, OUT, checkDisk } from './lib/record.mjs';
import { loadConfig } from './lib/config.mjs';

const a = args();
const config = loadConfig({ quiet: true });
const TIER = String(a.tier || 'rough');
const TAKE = String(a.take || 'escape.walk');
const SCENE = String(a.scene || 'blockout');
const size = parseSize(a.size, { width: 1280, height: 720 });
const dir = join(OUT, 'stress');
mkdirSync(dir, { recursive: true });

// Escape milestones by walker z coordinate along the way out (world/layout.json)
const MILESTONES = [
  { id: 'burial_sand', label: 'Burial chamber (rising sand + rubble)', targetZ: -108.0 },
  { id: 'gallery_kings', label: 'Gallery (toppling kings + 12 torches + sand)', targetZ: -97.0 },
  { id: 'keyroom_sand', label: 'Key room (rising sand + gears + ceiling)', targetZ: -68.0 },
  { id: 'bridge_collapse', label: 'Bridge span (breaking planks + falling blades + shaft)', targetZ: -59.5 },
  { id: 'pillars_columns', label: 'Hall of pillars (falling columns + oil fires + sand)', targetZ: -38.0 },
  { id: 'ramp_sand', label: 'Entry ramp (pouring sand + daylight)', targetZ: -14.0 },
  { id: 'tomb_front_collapse', label: 'Tomb front (collapsing doorway + canyon rescue daylight)', targetZ: 6.0 },
];

function nearestFrameForZ(take, targetZ, tickHz, fps) {
  const ticksPerFrame = tickHz / fps;
  const maxFrame = Math.floor(take.ticks / ticksPerFrame);
  let bestFrame = 0;
  let bestDist = Infinity;
  for (let f = 0; f <= maxFrame; f++) {
    const tick = Math.min(Math.round(f * ticksPerFrame), take.walker.length - 1);
    const z = take.walker[tick][1];
    const d = Math.abs(z - targetZ);
    if (d < bestDist) {
      bestDist = d;
      bestFrame = f;
    }
  }
  const tick = Math.min(Math.round(bestFrame * ticksPerFrame), take.walker.length - 1);
  return { frame: bestFrame, tick, walker: take.walker[tick] };
}

const session = await openSession({
  tier: TIER,
  scene: SCENE,
  width: size.width,
  height: size.height,
  quiet: true,
});

try {
  const loaded = await session.call('loadTake', TAKE);
  const takeText = await session.call('takeText');
  const take = JSON.parse(takeText);
  const info = await session.call('info');
  const fps = info.frameRate || 30;
  const tickHz = take.tickHz || config.clock.tickHz;

  // Warm up shaders/pipelines (burial + gallery + exterior) before timing steady-state frames
  const warmT0 = nowS();
  await session.call('frame', 0);
  await session.call('frame', nearestFrameForZ(take, -97.0, tickHz, fps).frame);
  const warmupSeconds = Number((nowS() - warmT0).toFixed(3));

  const moments = [];
  for (const m of MILESTONES) {
    const pick = nearestFrameForZ(take, m.targetZ, tickHz, fps);
    const t0 = nowS();
    const res = await session.call('frame', pick.frame);
    const secondsPerFrame = Number((nowS() - t0).toFixed(3));
    const pngPath = join(dir, `${m.id}.${TIER}.${size.width}x${size.height}.png`);
    const written = writePng(pngPath, await session.pixels());
    const row = {
      id: m.id,
      label: m.label,
      frame: pick.frame,
      tick: res.tick,
      walkerPos: [
        Number(pick.walker[0].toFixed(3)),
        Number(pick.walker[2].toFixed(3)),
        Number(pick.walker[1].toFixed(3)),
      ],
      secondsPerFrame,
      samples: res.samples,
      drawCallsASample: res.drawCallsASample ?? null,
      trianglesASample: res.trianglesASample ?? null,
      pixelsSha256: res.sha256,
      file: written.path.slice(OUT.length - 8),
      fileSha256: written.fileSha256,
      bytes: written.bytes,
    };
    moments.push(row);
    console.log(
      `STRESS  ${m.id.padEnd(20)} frame=${String(pick.frame).padStart(4)}  ${secondsPerFrame.toFixed(3)} s/frame  calls=${row.drawCallsASample ?? '?'}  tris=${row.trianglesASample ?? '?'}  sha256=${written.fileSha256.slice(0, 12)}`,
    );
  }

  const sorted = [...moments].sort((x, y) => y.secondsPerFrame - x.secondsPerFrame);
  const heaviest = sorted[0];
  const meanSeconds = Number(
    (moments.reduce((acc, x) => acc + x.secondsPerFrame, 0) / moments.length).toFixed(3),
  );
  const minSeconds = sorted[sorted.length - 1].secondsPerFrame;

  const report = baseRecord({
    what: 'npm run stress',
    codeHash: session.code,
    commandLine:
      'npm run stress' + (process.argv.length > 2 ? ' -- ' + process.argv.slice(2).join(' ') : ''),
    scene: SCENE,
    take: TAKE,
    takeSha256: loaded.sha256,
    seed: loaded.seed,
    tier: TIER,
    format: { width: size.width, height: size.height, fps },
    loadSeconds: Number(session.loadSeconds.toFixed(3)),
    warmupSeconds,
    disk: checkDisk(config, 0),
    heaviest: {
      id: heaviest.id,
      label: heaviest.label,
      frame: heaviest.frame,
      secondsPerFrame: heaviest.secondsPerFrame,
      drawCallsASample: heaviest.drawCallsASample,
      trianglesASample: heaviest.trianglesASample,
    },
    summary: {
      momentsMeasured: moments.length,
      heaviestSecondsPerFrame: heaviest.secondsPerFrame,
      meanSecondsPerFrame: meanSeconds,
      minSecondsPerFrame: minSeconds,
    },
    moments,
  });

  const outPath = join(dir, 'stress.json');
  writeJson(outPath, report);
  console.log(
    `HEAVIEST  ${heaviest.id} (${heaviest.label}): ${heaviest.secondsPerFrame.toFixed(3)} s/frame (mean ${meanSeconds.toFixed(3)} s/frame, min ${minSeconds.toFixed(3)} s/frame) code=${session.code} -> ${outPath}`,
  );
} finally {
  await session.close();
}

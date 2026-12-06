import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { openSession, writePng } from '../../../tools/lib/session.mjs';

const tag = process.argv[2] || 'r11-baseline';
const withPasses = process.argv.includes('--passes');
const outDir = path.resolve('out/work/r12', tag);
fs.mkdirSync(outDir, { recursive: true });

const WIDTH = 1280;
const HEIGHT = 720;

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

async function advanceUntil(session, predicate, maxTicks = 26000, chunk = 30) {
  let st = await session.call('state');
  let stepped = 0;
  while (!predicate(st) && stepped < maxTicks) {
    await session.call('step', chunk);
    stepped += chunk;
    st = await session.call('state');
  }
  return st;
}

function summarizeEquipment(st) {
  const torch = st.tools?.inventory?.torch ?? null;
  const torchPos = st.tools?.positions?.torch ?? null;
  const w = st.walker;
  const torchDistToWalkerM = torchPos
    ? Number(Math.hypot(torchPos[0] - w.x, torchPos[1] - w.eyeY, torchPos[2] - w.z).toFixed(3))
    : null;
  return {
    torchLocation: torch?.location ?? null,
    torchLit: Boolean(torch?.lit),
    torchHolderId: st.tools?.torchHolderId ?? null,
    torchWorldPos: torchPos ? torchPos.map((v) => Number(v.toFixed(3))) : null,
    torchDistToWalkerM,
  };
}

async function captureStill(session, name) {
  const drawRes = await session.call('draw');
  const rgba = await session.pixels();
  const st = await session.call('state');
  const vis = await session.call('roomVisibility');
  const fpath = path.join(outDir, `${tag}-${name}.png`);
  writePng(fpath, rgba);
  const bytes = fs.statSync(fpath).size;
  const sha256 = sha256File(fpath);
  return {
    name,
    file: path.basename(fpath),
    tick: st.tick,
    simTimeS: Number((st.tick / 60).toFixed(4)),
    walkerPos: [
      Number(st.walker.x.toFixed(4)),
      Number(st.walker.y.toFixed(4)),
      Number(st.walker.z.toFixed(4)),
    ],
    eyeY: Number(st.walker.eyeY.toFixed(4)),
    yaw: Number(st.walker.yaw.toFixed(4)),
    areaId: st.areaId,
    escapeActive: Boolean(st.mechanisms?.escapeActive),
    doorOpenProgress: Number((st.mechanisms?.pillarsFarDoorOpenProgress ?? 0).toFixed(4)),
    drawCalls: drawRes?.drawCalls ?? null,
    roomVisibility: vis,
    equipment: summarizeEquipment(st),
    bytes,
    sha256,
  };
}

async function capturePass(session, passName, frameCount, stepTicks) {
  const framesDir = path.join(outDir, `${passName}-frames`);
  fs.mkdirSync(framesDir, { recursive: true });
  const records = [];
  for (let i = 0; i < frameCount; i++) {
    if (i > 0) await session.call('step', stepTicks);
    const drawRes = await session.call('draw');
    const rgba = await session.pixels();
    const st = await session.call('state');
    const fpath = path.join(framesDir, `f${String(i).padStart(3, '0')}.png`);
    writePng(fpath, rgba);
    records.push({
      frame: i,
      tick: st.tick,
      z: Number(st.walker.z.toFixed(3)),
      x: Number(st.walker.x.toFixed(3)),
      eyeY: Number(st.walker.eyeY.toFixed(3)),
      doorOpenProgress: Number((st.mechanisms?.pillarsFarDoorOpenProgress ?? 0).toFixed(3)),
      escapeActive: Boolean(st.mechanisms?.escapeActive),
      drawCalls: drawRes?.drawCalls ?? null,
    });
  }
  const mp4Path = path.join(outDir, `${tag}-${passName}.mp4`);
  execFileSync('ffmpeg', [
    '-y',
    '-framerate', '6',
    '-i', path.join(framesDir, 'f%03d.png'),
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', '20',
    '-movflags', '+faststart',
    mp4Path,
  ], { stdio: 'ignore' });
  // Keep start, mid, end keyframes and remove intermediate PNGs to preserve disk
  const keepIdx = [0, Math.floor(frameCount / 2), frameCount - 1];
  for (let i = 0; i < frameCount; i++) {
    const p = path.join(framesDir, `f${String(i).padStart(3, '0')}.png`);
    if (!keepIdx.includes(i) && fs.existsSync(p)) fs.unlinkSync(p);
  }
  return {
    passName,
    file: path.basename(mp4Path),
    frames: frameCount,
    fps: 6,
    durationS: Number((frameCount / 6).toFixed(2)),
    startZ: records[0].z,
    endZ: records[records.length - 1].z,
    startTick: records[0].tick,
    endTick: records[records.length - 1].tick,
    bytes: fs.statSync(mp4Path).size,
    sha256: sha256File(mp4Path),
  };
}

const views = {};
const passes = {};

// Single render process, actual travelling WalkSimulation camera at normal player height
const session = await openSession({ scene: 'blockout', width: WIDTH, height: HEIGHT, tier: 'rough' });
try {
  await session.call('setHandsMounted', true, 0);

  // 1. Inward entry (normal player height, walking into Area 4)
  await advanceUntil(session, (st) => st.walker.z <= -32.0 && Math.abs(st.walker.x) < 2.0 && !st.mechanisms.escapeActive, 14000, 30);
  if (withPasses) {
    passes['pass-inward'] = await capturePass(session, 'pass-inward', 20, 15);
  }
  await advanceUntil(session, (st) => st.walker.z <= -33.5 && Math.abs(st.walker.x) < 2.0 && !st.mechanisms.escapeActive, 4000, 15);
  views['inward-entry'] = await captureStill(session, 'inward-entry');

  // 2. Inward mid-hall (walking past columns, flame pools, stone floor toward closed far sun-disc door)
  await advanceUntil(session, (st) => st.walker.z <= -40.5 && Math.abs(st.walker.x) < 2.2 && !st.mechanisms.escapeActive, 8000, 20);
  views['inward-mid'] = await captureStill(session, 'inward-mid');

  // 3. Solved route (far sun-disc door opened by mirror beam, walking toward the far opening)
  await advanceUntil(session, (st) => (st.mechanisms?.pillarsFarDoorOpenProgress ?? 0) >= 0.6 && !st.mechanisms.escapeActive && st.walker.z >= -52.5, 10000, 15);
  views['solved-aisle'] = await captureStill(session, 'solved-aisle');
  if (withPasses) {
    passes['pass-solved'] = await capturePass(session, 'pass-solved', 16, 12);
  }

  // 4. Returning route (escape lookback entering Hall of Pillars from Bridge doorway)
  await advanceUntil(session, (st) => st.mechanisms.escapeActive && st.walker.z >= -56.0, 20000, 30);
  views['returning-escape'] = await captureStill(session, 'returning-escape');
  if (withPasses) {
    passes['pass-returning'] = await capturePass(session, 'pass-returning', 20, 15);
  }

  const consoleLines = session.consoleLines || [];
  const errors = consoleLines.filter((l) => /error|exception|uncaught|failed/i.test(String(l)));

  const outJson = { tag, resolution: `${WIDTH}x${HEIGHT}`, tier: 'rough', views, passes, consoleLines, errors };
  fs.writeFileSync(path.join(outDir, `${tag}-metrics.json`), JSON.stringify(outJson, null, 2) + '\n');
  console.log(JSON.stringify({
    tag,
    views: Object.fromEntries(Object.entries(views).map(([k, v]) => [k, {
      tick: v.tick,
      pos: v.walkerPos,
      doorOpen: v.doorOpenProgress,
      drawCalls: v.drawCalls,
      torchLoc: v.equipment.torchLocation,
      torchDistM: v.equipment.torchDistToWalkerM,
      sha256: v.sha256.slice(0, 12),
    }])),
    passes: Object.fromEntries(Object.entries(passes).map(([k, p]) => [k, {
      frames: p.frames,
      zRange: [p.startZ, p.endZ],
      bytes: p.bytes,
      sha256: p.sha256.slice(0, 12),
    }])),
    errors: errors.length,
  }, null, 2));
} finally {
  await session.close();
}

// npm run determinism -- [--tiers rough,preview,film] [--size 640x360] [--frames 0,60,150,277] [--fresh]
// 1. Makes the same take twice, on two fresh loads of the page, writes both files and compares them byte for byte.
// 2. Draws the same frames of that take four ways and compares what comes out:
//      alone        every frame on its own fresh load of the page
//      run          the frames in order on one load; their PNG files are written
//      run-again    the same, on another fresh load; its PNG files are compared with the first run's, byte for byte
//      out-of-order the frames in a seeded shuffled order on one load, each drawn twice in a row
// Frames are picked after the first fire is lit: before it the dark hall is black, which proves little.
// Writes out/work/determinism/determinism.json with the take's sha256 and each frame's sha256.
// Works in chunks that can be picked up again (work.stepMinutes), with a log.
import { join } from 'node:path';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { openSession, writePng, args, parseSize } from './lib/session.mjs';
import { baseRecord, writeJson, OUT, sha256, codeHash, checkDisk } from './lib/record.mjs';
import { loadConfig } from './lib/config.mjs';
import { openJob } from './lib/chunks.mjs';

const a = args();
const config = loadConfig({ quiet: true });
const TAKE = a.take || 'heavy-test.walk';
const SCENE = a.scene || (/^heavy-test\./.test(TAKE) ? 'heavy-test' : 'blockout');
const tiers = String(a.tiers || 'rough,preview,film').split(',');
const size = parseSize(a.size, { width: 640, height: 360 });
const dir = join(OUT, 'determinism');
mkdirSync(dir, { recursive: true });
const sizeName = `${size.width}x${size.height}`;
const frameArg = a.frames ? String(a.frames) : 'auto';
const code = codeHash();
const key = sha256(JSON.stringify({ code, TAKE, tiers, size, frameArg, seed: config.seed }));
const job = openJob({ file: join(dir, 'progress.json'), log: join(dir, 'determinism.log'), key, stepMinutes: config.work.stepMinutes, fresh: !!a.fresh });
const perFrame = { rough: 2, preview: 5, film: 14 }; // a first guess of seconds a frame at 640x360, only to plan a step
const scale = (size.width * size.height) / (640 * 360);

// 1. the take, twice
const takes = [];
for (const n of ['a', 'b']) {
  const u = await job.unit(`take.${n}`, 8, async () => {
    const s = await openSession({ tier: 'rough', scene: SCENE, width: size.width, height: size.height, quiet: true, code });
    try {
      const made = await s.call('loadTake', TAKE); const text = await s.call('takeText');
      const file = join(dir, `take-${n}.json`); writeFileSync(file, text);
      return { file: file.slice(OUT.length - 8), bytes: readFileSync(file).length, sha256: sha256(readFileSync(file)), pageSha256: made.sha256, ticks: made.ticks, frames: made.frames, seed: made.seed, preset: made.preset };
    } finally { await s.close(); }
  });
  if (u) takes.push(u);
}
let frames = [];
if (takes.length === 2) {
  const n = takes[0].frames;
  frames = frameArg === 'auto' ? [Math.round(n * 0.1), Math.round(n * 0.3), Math.round(n * 0.5), Math.round(n * 0.75), n - 1] : frameArg.split(',').map(Number);
}
// a seeded shuffle (a fixed order for a fixed seed; no unseeded random in a tool that proves sameness)
const shuffled = frames.map((f, i) => ({ f, k: parseInt(sha256(`${config.seed}:${f}:${i}`).slice(0, 8), 16) })).sort((x, y) => x.k - y.k).map((x) => x.f);
if (shuffled.length > 1 && shuffled.every((f, i) => f === frames[i])) shuffled.reverse();

const drawOne = async (s, tier, way, index, write) => {
  const r = await s.call('frame', index);
  const out = { index, tick: r.tick, pixelsSha256: r.sha256, samples: r.samples };
  if (write) { const p = writePng(join(dir, way, `${TAKE}.${tier}.${sizeName}.frame${String(index).padStart(5, '0')}.png`), await s.pixels()); out.file = p.path.slice(OUT.length - 8); out.fileSha256 = p.fileSha256; out.bytes = p.bytes; if (p.pixelsSha256 !== r.sha256) out.pngReadBackDiffers = true; }
  return out;
};
if (frames.length) for (const tier of tiers) {
  const cost = (perFrame[tier] || 14) * scale;
  for (const index of frames) {
    await job.unit(`${tier}.alone.${index}`, cost + 6, async () => {
      const s = await openSession({ tier, scene: SCENE, width: size.width, height: size.height, quiet: true, code });
      try { await s.call('loadTake', TAKE); return await drawOne(s, tier, 'alone', index, false); } finally { await s.close(); }
    });
  }
  for (const way of ['run', 'run-again']) {
    let s = null;
    try {
      for (const index of frames) {
        if (job.done(`${tier}.${way}.${index}`)) continue;
        if (!job.timeFor(cost + 6)) { job.stopped = true; break; }
        if (!s) { // a run picked up again draws the frames before it too, so that every frame of a run is drawn after the others
          s = await openSession({ tier, scene: SCENE, width: size.width, height: size.height, quiet: true, code }); await s.call('loadTake', TAKE);
          for (const before of frames) { if (before === index) break; await s.call('frame', before); }
        }
        await job.unit(`${tier}.${way}.${index}`, cost, () => drawOne(s, tier, way, index, true));
      }
    } finally { if (s) await s.close(); }
  }
  await job.unit(`${tier}.out-of-order`, cost * frames.length * 2 + 6, async () => {
    const s = await openSession({ tier, scene: SCENE, width: size.width, height: size.height, quiet: true, code });
    try {
      await s.call('loadTake', TAKE); const got = {}; const again = {};
      for (const index of shuffled) { got[index] = (await s.call('frame', index)).sha256; again[index] = (await s.call('frame', index)).sha256; }
      return { order: shuffled, pixelsSha256: got, drawnTwiceInARow: again };
    } finally { await s.close(); }
  });
}

// the report
const u = job.all();
const report = baseRecord({
  what: 'npm run determinism', codeHash: code, commandLine: 'npm run determinism' + (process.argv.length > 2 ? ' -- ' + process.argv.slice(2).join(' ') : ''),
  take: TAKE, seed: config.seed, format: size, tiers, frames, finished: !job.stopped,
  disk: checkDisk(config, 0),
  takeMadeTwice: takes.length === 2 ? { a: takes[0], b: takes[1], sameFile: takes[0].sha256 === takes[1].sha256 && takes[0].bytes === takes[1].bytes, takeSha256: takes[0].sha256, what: 'sha256 of the take file in its place (out/work/determinism/take-a.json); the page gives the same hash of the same text' } : null,
  byTier: {}, verdict: null,
});
let allSame = takes.length === 2 && report.takeMadeTwice.sameFile; let complete = takes.length === 2;
for (const tier of tiers) {
  const rows = [];
  const ooo = u[`${tier}.out-of-order`];
  for (const index of frames) {
    const alone = u[`${tier}.alone.${index}`], run = u[`${tier}.run.${index}`], run2 = u[`${tier}.run-again.${index}`];
    const hashes = [alone?.pixelsSha256, run?.pixelsSha256, run2?.pixelsSha256, ooo?.pixelsSha256?.[index], ooo?.drawnTwiceInARow?.[index]];
    const have = hashes.every((h) => typeof h === 'string');
    const same = have && hashes.every((h) => h === hashes[0]);
    const filesSame = !!(run && run2) && run.fileSha256 === run2.fileSha256 && run.bytes === run2.bytes;
    if (!have) complete = false; else if (!same || !filesSame) allSame = false;
    rows.push({ frame: index, tick: run?.tick ?? alone?.tick ?? null, pixelsSha256: run?.pixelsSha256 ?? alone?.pixelsSha256 ?? null, file: run?.file ?? null, fileSha256: run?.fileSha256 ?? null,
      alone: alone?.pixelsSha256 ?? null, inARun: run?.pixelsSha256 ?? null, inARunAgain: run2?.pixelsSha256 ?? null, outOfOrder: ooo?.pixelsSha256?.[index] ?? null, twiceInARow: ooo?.drawnTwiceInARow?.[index] ?? null,
      measured: have, samePixelsEveryWay: have ? same : null, sameFileBothRuns: run && run2 ? filesSame : null });
  }
  report.byTier[tier] = { samples: config.tiers[tier].samples, outOfOrderOrder: ooo?.order ?? null, frames: rows };
}
report.verdict = !complete ? 'NOT FINISHED: run the same command again to go on from where it stopped' : allSame ? 'SAME: the take made twice is one file, and every frame is byte-identical alone, in a run, in a run again and out of order' : 'DIFFERENT: see the rows whose samePixelsEveryWay or sameFileBothRuns is false';
writeJson(join(dir, 'determinism.json'), report);
job.say(report.verdict);
console.log(`code ${code}`);
console.log(join(dir, 'determinism.json'));
if (complete && !allSame) process.exitCode = 1;
if (!complete) process.exitCode = 3;

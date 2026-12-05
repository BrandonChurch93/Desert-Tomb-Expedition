// npm run look -- --part <id> [--round N] [--note "what was changed"] [--size 1280x720]
// One tuning look at one part: a low-tier (rough) still in out/work/looks/ and a row in out/work/looks.csv.
// It draws nothing past work.tuningLooksPerPartPerRound looks of one part in one round.
import { join } from 'node:path';
import { existsSync, readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { openSession, writePng, args, parseSize, nowS } from './lib/session.mjs';
import { baseRecord, writeJson, OUT, codeHash, mountainTime } from './lib/record.mjs';
import { loadConfig } from './lib/config.mjs';

const a = args();
const config = loadConfig({ quiet: true });
const limit = config.work.tuningLooksPerPartPerRound;
const csv = join(OUT, 'looks.csv');
const HEADER = 'round,part,look,of,madeAtMountainTime,tier,size,seed,file,fileSha256,pixelsSha256,codeHash,drawSeconds,note';
const part = typeof a.part === 'string' ? a.part : null;
if (!part) { console.error('npm run look -- --part <id>: name the part. `npm run look -- --list` lists the parts of the scene.'); if (!a.list) process.exit(2); }
// The round: named with --round, else the last round written in looks.csv, else 1.
const rows = existsSync(csv) ? readFileSync(csv, 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')) : [];
const round = a.round ? String(a.round) : rows.length ? rows[rows.length - 1][0] : '1';
if (!/^[A-Za-z0-9._-]+$/.test(round)) { console.error(`--round "${round}" must be letters, digits, dot, dash or underscore`); process.exit(2); }
const had = rows.filter((r) => r[0] === round && r[1] === part).length;
if (part && had >= limit) {
  console.error(`No look drawn: part "${part}" has had ${had} looks in round ${round}, and work.tuningLooksPerPartPerRound is ${limit}. Tuning past that is stopped by the kit; start the next round (--round) only when a round has truly begun.`);
  process.exit(4);
}
const s = await openSession({ tier: 'rough', quiet: true });
try {
  const info = await s.call('info');
  const parts = await s.page.evaluate(() => window.__DTE__.parts());
  if (a.list) { console.log(parts.join('\n')); process.exit(0); }
  if (!parts.includes(part)) { console.error(`No look drawn: no part "${part}" in preset ${info.preset}. The parts: ${parts.slice(0, 12).join(', ')}${parts.length > 12 ? `, ... (${parts.length} in all; --list shows them)` : ''}`); process.exitCode = 2; }
  else {
    const size = parseSize(a.size, config.formats.preview);
    await s.call('setFormat', size.width, size.height);
    const t0 = nowS(); const r = await s.call('lookAt', part); const drawSeconds = nowS() - t0;
    const n = had + 1;
    const file = join(OUT, 'looks', `round-${round}`, `${part}.look${String(n).padStart(2, '0')}.rough.${size.width}x${size.height}.png`);
    const png = writePng(file, await s.pixels());
    const note = String(a.note || '').replace(/[,\n\r"]/g, ' ');
    mkdirSync(OUT, { recursive: true });
    if (!existsSync(csv)) appendFileSync(csv, HEADER + '\n');
    appendFileSync(csv, [round, part, n, limit, mountainTime().replace(/,/g, ''), 'rough', `${size.width}x${size.height}`, info.seed, file.slice(OUT.length - 8), png.fileSha256, png.pixelsSha256, s.code, drawSeconds.toFixed(2), note].join(',') + '\n');
    writeJson(file.replace(/\.png$/, '.json'), baseRecord({ what: 'npm run look', codeHash: s.code, commandLine: 'npm run look -- ' + process.argv.slice(2).join(' '), part, round, look: n, of: limit, tier: 'rough', samples: r.samples, seed: info.seed, preset: info.preset, format: size, file: file.slice(OUT.length - 8), fileSha256: png.fileSha256, pixelsSha256: png.pixelsSha256, drawSeconds: Math.round(drawSeconds * 100) / 100, disk: s.disk, eye: r.eye }));
    console.log(`${file}\n  look ${n} of ${limit} of part ${part} in round ${round}; rough tier, ${size.width}x${size.height}, ${drawSeconds.toFixed(2)} s\n  code ${s.code}\n  row added to ${csv}`);
  }
} finally { await s.close(); }

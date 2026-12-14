import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { openSession, writePng } from './lib/session.mjs';

const args = process.argv.slice(2);
function arg(flag, def = null) {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : def;
}

const mode = arg('--mode', 'check'); // 'baseline' | 'check'
const outDir = resolve(arg('--out', '/home/user/workspace/Desert-Tomb-Expedition/out/work/t487-gallery3-final'));
const refDir = arg('--ref', null) ? resolve(arg('--ref')) : null;
mkdirSync(outDir, { recursive: true });

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function measureLuma(px) {
  const { data, width, height } = px;
  const n = width * height;
  let sum = 0;
  let under16 = 0;
  for (let i = 0; i < data.length; i += 4) {
    const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    sum += luma;
    if (luma < 16) under16++;
  }
  return {
    meanLuma255: Number((sum / n).toFixed(2)),
    pctUnder16: Number(((under16 * 100) / n).toFixed(2)),
  };
}

function diffBuffers(a, b, width, height) {
  let changedPixels = 0;
  let maxChannelDiff = 0;
  for (let i = 0; i < a.length; i += 4) {
    const dr = Math.abs(a[i] - b[i]);
    const dg = Math.abs(a[i + 1] - b[i + 1]);
    const db = Math.abs(a[i + 2] - b[i + 2]);
    const da = Math.abs(a[i + 3] - b[i + 3]);
    const m = Math.max(dr, dg, db, da);
    if (m > 0) changedPixels++;
    if (m > maxChannelDiff) maxChannelDiff = m;
  }
  return { changedPixels, maxChannelDiff, totalPixels: width * height };
}

function saveJpg(name, px) {
  const pngPath = join(outDir, `${name}.png`);
  const jpgPath = join(outDir, `${name}.jpg`);
  writePng(pngPath, px);
  execFileSync('python3', [
    '-c',
    `from PIL import Image; Image.open(${JSON.stringify(pngPath)}).convert('RGB').save(${JSON.stringify(jpgPath)}, 'JPEG', quality=88, optimize=True)`,
  ]);
}

const s = await openSession({ tier: 'film', scene: 'blockout', width: 640, height: 360, quiet: true });
const report = { mode, galleryProof: {}, shots: {} };

try {
  for (const view of ['gallery.look', 'gallery.test']) {
    await s.page.evaluate((v) => window.__DTE__.still(v), view);
    const px = await s.pixels();
    const buf = Buffer.from(px.data);
    const hash = sha256(buf);
    if (mode === 'baseline') {
      writeFileSync(join(outDir, `${view}.rgba`), buf);
      report.galleryProof[view] = { width: px.width, height: px.height, sha256: hash };
      console.log(`BASE ${view}: ${px.width}x${px.height} sha256=${hash}`);
    } else {
      const entry = { width: px.width, height: px.height, sha256: hash };
      if (refDir) {
        const refBuf = readFileSync(join(refDir, `${view}.rgba`));
        const d = diffBuffers(refBuf, buf, px.width, px.height);
        entry.refSha256 = sha256(refBuf);
        entry.changedPixels = d.changedPixels;
        entry.totalPixels = d.totalPixels;
        entry.maxChannelDiff = d.maxChannelDiff;
        entry.exactMatch = d.changedPixels === 0 && entry.refSha256 === hash;
        console.log(`PROOF ${view}: changedPixels=${d.changedPixels}/${d.totalPixels}, maxChannelDiff=${d.maxChannelDiff}, exactMatch=${entry.exactMatch}`);
      } else {
        console.log(`CHECK ${view}: ${px.width}x${px.height} sha256=${hash}`);
      }
      report.galleryProof[view] = entry;
    }
  }

  if (mode === 'check') {
    for (const shotId of ['m7-s5', 'm7-s6', 'm7-s7']) {
      await s.page.evaluate((sid) => window.drawn.frame(59, sid), shotId);
      const px = await s.pixels();
      const m = measureLuma(px);
      saveJpg(shotId, px);
      report.shots[shotId] = { ...m, pass20: m.pctUnder16 <= 20 };
      console.log(`SHOT ${shotId}: mean=${m.meanLuma255}, pct<16=${m.pctUnder16}% [${m.pctUnder16 <= 20 ? 'PASS' : 'DARK'}]`);
    }
  }

  writeFileSync(join(outDir, `proof_${mode}.json`), JSON.stringify(report, null, 2));
} finally {
  await s.close();
}

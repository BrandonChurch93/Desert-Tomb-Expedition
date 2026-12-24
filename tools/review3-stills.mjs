// node tools/review3-stills.mjs [--tier film] [--units camp,front] [--first-number 1] [--out out/work/review3] [--seed N]
// Review stop 3 (kit/08-BUILD-ORDER.md, Phase 6): one still of every unit in config.units at its test view,
// beside its picture, or beside its look targets where the view stands at no picture's camera (views.beside "none").
// For each unit it writes, in one folder under out/ (where the read-only Phase 6 gate looks):
//   <unit>.test.<tier>.<W>x<H>.png                                       the still alone, with its record (.json)
//   Desert Tomb Expedition - <Unit> Beside Its Picture <NN> - <Res>.png   the still left, its picture right
//   Desert Tomb Expedition - <Unit> Beside Its Look Targets <NN> - <Res>.png   the still left, its look targets right
// and one record of the run, review3-stills.json, naming the commit the stills were taken on.
// Nothing is drawn on a still or on a picture: the row is the pictures side by side, unmarked.
// The still is drawn by the page's own `still(view)` (the call `npm run still` and tools/phase3-capture.mjs use).
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openSession, writePng, args, nowS } from './lib/session.mjs';
import { OUT, ROOT, baseRecord, writeJson, sha256 } from './lib/record.mjs';
import { buildBesidePng, readPngDimensions } from './phase3-capture.mjs';

export const REVIEW3_OUT = join(OUT, 'review3');

const two = (n) => String(n).padStart(2, '0');
/** "The key room" -> "The Key Room": the unit's name from config.units, each word with a capital, as file names are written. */
export function unitTitle(name) {
  return String(name).trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
function fillName(pattern, unit, nn, res) {
  return pattern.replace('<Unit>', unit).replace('<NN>', two(nn)).replace('<Res>', res);
}

/**
 * The plan for Review stop 3's stills: one row for every unit of config.units, in the config's order.
 * Pure: reads only the config, and the size of a picture through `readDims(path relative to the repo)`.
 * A still beside a picture is made at that picture's size; a still with no picture beside it at formats.sceneStill.
 * <NN> never repeats within one kind of file: the two kinds are counted apart, each from `firstNumber`.
 */
export function planReview3Stills(config, { tier = 'film', firstNumber = 1, units = null, readDims } = {}) {
  if (typeof readDims !== 'function') throw new Error('planReview3Stills needs readDims(path)');
  const all = Object.keys(config?.units ?? {});
  const wanted = units && units.length ? units : all;
  for (const u of wanted) if (!all.includes(u)) throw new Error(`"${u}" is not a unit of config.units (${all.join(', ')})`);
  const names = config?.export?.files ?? {};
  if (!names.unitStill || !names.unitStillLookTargets) throw new Error('config.export.files.unitStill / unitStillLookTargets missing');
  const scene = config?.formats?.sceneStill;
  let nPicture = firstNumber;
  let nTargets = firstNumber;
  const plan = [];
  for (const unit of all) {
    const view = `${unit}.test`;
    const v = config?.views?.[view];
    if (!v) throw new Error(`config.views has no "${view}"`);
    const keyFile = (k) => {
      const f = config?.keys?.[k]?.file;
      if (!f) throw new Error(`config.keys.${k}.file missing (named by views["${view}"])`);
      return f;
    };
    const title = unitTitle(config.units[unit].name ?? unit);
    const hasPicture = Boolean(v.beside && v.beside !== 'none');
    if (!wanted.includes(unit)) {
      // Not asked for in this run: it still keeps its number, so a unit's number is the same in every run.
      if (hasPicture) nPicture += 1; else nTargets += 1;
      continue;
    }
    let row;
    if (hasPicture) {
      const picture = keyFile(v.beside);
      const size = readDims(picture);
      row = {
        unit, view, kind: 'picture', beside: [v.beside], pictures: [picture], size,
        number: nPicture,
        besideFile: fillName(names.unitStill, title, nPicture, `${size.width * 2}x${size.height}`),
        besideSize: { width: size.width * 2, height: size.height },
      };
      nPicture += 1;
    } else {
      const targets = Array.isArray(v.lookTargets) ? v.lookTargets : [];
      if (targets.length === 0) throw new Error(`views["${view}"] stands beside no picture and lists no lookTargets`);
      if (!scene?.width || !scene?.height) throw new Error('config.formats.sceneStill missing');
      const pictures = targets.map(keyFile);
      const size = { width: scene.width, height: scene.height };
      let width = size.width;
      for (const p of pictures) {
        const d = readDims(p);
        if (d.height !== size.height) throw new Error(`look target ${p} is ${d.width}x${d.height}; the still is ${size.width}x${size.height}: heights differ`);
        width += d.width;
      }
      row = {
        unit, view, kind: 'lookTargets', beside: targets, pictures, size,
        number: nTargets,
        besideFile: fillName(names.unitStillLookTargets, title, nTargets, `${width}x${size.height}`),
        besideSize: { width, height: size.height },
      };
      nTargets += 1;
    }
    row.stillFile = `${view}.${tier}.${row.size.width}x${row.size.height}.png`;
    plan.push(row);
  }
  return plan;
}

/** Puts PNGs of one height in one row, left to right, unmarked, nothing scaled. */
export function buildRowPng(paths, outPath) {
  for (const p of paths) if (!existsSync(p)) throw new Error(`picture missing: ${p}`);
  const dims = paths.map(readPngDimensions);
  for (const d of dims) if (d.height !== dims[0].height) throw new Error(`heights differ in the row: ${dims.map((x) => `${x.width}x${x.height}`).join(', ')}`);
  const ffArgs = ['-y', ...paths.flatMap((p) => ['-i', p]), '-filter_complex', `${paths.map((_, i) => `[${i}:v]`).join('')}hstack=inputs=${paths.length}[out]`, '-map', '[out]', '-frames:v', '1', outPath];
  return new Promise((done, reject) => {
    const proc = spawn('ffmpeg', ffArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    proc.stderr.on('data', (c) => { err += c.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => (code === 0 ? done({ width: dims.reduce((s, d) => s + d.width, 0), height: dims[0].height }) : reject(new Error(`ffmpeg exited ${code}: ${err.slice(-600)}`))));
  });
}

function gitHead() {
  try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'UNKNOWN'; }
}
export async function main(argv = process.argv.slice(2)) {
  const a = args(argv);
  const tier = a.tier || 'film';
  const seed = a.seed !== undefined ? Number(a.seed) : null;
  const firstNumber = a['first-number'] !== undefined ? Number(a['first-number']) : 1;
  if (!Number.isInteger(firstNumber) || firstNumber < 1 || firstNumber > 99) throw new Error('--first-number must be a whole number from 1 to 99');
  const units = typeof a.units === 'string' ? a.units.split(',').map((u) => u.trim()).filter(Boolean) : null;
  const outDir = typeof a.out === 'string' ? (isAbsolute(a.out) ? a.out : resolve(ROOT, a.out)) : REVIEW3_OUT;
  mkdirSync(outDir, { recursive: true });

  const config = JSON.parse(readFileSync(join(ROOT, 'config/showcase.json'), 'utf8'));
  const plan = planReview3Stills(config, { tier, firstNumber, units, readDims: (p) => readPngDimensions(join(ROOT, p)) });
  const commit = gitHead();
  const tStart = nowS();
  const session = await openSession({ mode: 'capture', tier, seed, scene: 'blockout', quiet: true });
  const rows = [];
  const failed = [];
  try {
    for (const p of plan) {
      const rel = (f) => relative(ROOT, f).replace(/\\/g, '/');
      try {
        const t0 = nowS();
        await session.call('setFormat', p.size.width, p.size.height);
        const r = await session.call('still', p.view);
        const px = await session.pixels();
        const stillPath = join(outDir, p.stillFile);
        const png = writePng(stillPath, px);
        const drawSeconds = Math.round((nowS() - t0) * 100) / 100;
        if (png.pixelsSha256 !== r.sha256) throw new Error('the pixels read back from the PNG differ from the pixels the page drew');
        const info = await session.call('info');
        writeJson(stillPath.replace(/\.png$/, '.json'), baseRecord({
          what: 'tools/review3-stills.mjs', codeHash: session.code, commit, view: p.view, unit: p.unit, tier, samples: r.samples, seed: info.seed, preset: info.preset,
          format: p.size, file: rel(stillPath), bytes: png.bytes, fileSha256: png.fileSha256, pixelsSha256: png.pixelsSha256, pixelsWhat: png.pixelsWhat, pagePixelsSha256: r.sha256,
          drawSeconds, browser: session.chromium, glRenderer: info.gl.renderer, disk: session.disk,
        }));
        const besidePath = join(outDir, p.besideFile);
        const pictures = p.pictures.map((f) => join(ROOT, f));
        const made = p.kind === 'picture' ? await buildBesidePng(stillPath, pictures[0], besidePath) : await buildRowPng([stillPath, ...pictures], besidePath);
        const stillDims = readPngDimensions(stillPath);
        const besideDims = readPngDimensions(besidePath);
        if (stillDims.width !== p.size.width || stillDims.height !== p.size.height) throw new Error(`still is ${stillDims.width}x${stillDims.height}, planned ${p.size.width}x${p.size.height}`);
        if (besideDims.width !== p.besideSize.width || besideDims.height !== p.besideSize.height || made.width !== besideDims.width) throw new Error(`row is ${besideDims.width}x${besideDims.height}, planned ${p.besideSize.width}x${p.besideSize.height}`);
        rows.push({
          unit: p.unit, view: p.view, kind: p.kind, number: two(p.number), beside: p.beside, pictures: p.pictures, samples: r.samples,
          still: { file: rel(stillPath), width: stillDims.width, height: stillDims.height, bytes: png.bytes, sha256: png.fileSha256, pixelsSha256: png.pixelsSha256 },
          besideStill: { file: rel(besidePath), width: besideDims.width, height: besideDims.height, bytes: statSync(besidePath).size, sha256: sha256(readFileSync(besidePath)) },
          drawSeconds,
        });
        console.log(`${p.unit}: ${rel(stillPath)} ${stillDims.width}x${stillDims.height} ${tier} (${r.samples} samples) in ${drawSeconds} s\n  ${rel(besidePath)} ${besideDims.width}x${besideDims.height}`);
      } catch (e) {
        failed.push({ unit: p.unit, view: p.view, error: String(e?.message ?? e) });
        console.error(`${p.unit}: FAILED: ${e?.message ?? e}`);
      }
    }
  } finally {
    await session.close();
  }
  const record = baseRecord({
    what: 'tools/review3-stills.mjs', commandLine: 'node tools/review3-stills.mjs ' + argv.map((x) => (/\s/.test(x) ? JSON.stringify(x) : x)).join(' '),
    codeHash: session.code, commit, tier, seed, firstNumber, unitsAsked: plan.map((p) => p.unit), made: rows.length, failed,
    stills: rows, elapsedSeconds: Math.round((nowS() - tStart) * 100) / 100,
    marks: 'none: nothing is drawn on a still or on a picture; "look targets: what this was made from" goes in the words of the REVIEW block',
  });
  writeJson(join(outDir, 'review3-stills.json'), record);
  console.log(`Review stop 3 stills: ${rows.length} of ${plan.length} made at the ${tier} tier on commit ${commit} in ${record.elapsedSeconds} s; record ${relative(ROOT, join(outDir, 'review3-stills.json'))}`);
  if (failed.length) process.exitCode = 1;
  return record;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}

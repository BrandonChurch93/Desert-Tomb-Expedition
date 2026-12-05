// npm run still -- [--view heavy-test.fixed] [--tier film] [--size 2720x1530] [--seed N] [--diagnostic name] [--name "file name"]
// Draws one still of a view and writes it as a PNG in out/work/stills/, with its record beside it.
import { join } from 'node:path';
import { openSession, writePng, assertNotBlackFrame, args, parseSize, nowS } from './lib/session.mjs';
import { baseRecord, writeJson, OUT } from './lib/record.mjs';

const a = args();
const view = a.view || 'heavy-test.fixed';
const tier = a.tier || 'film';
const scene = a.scene || (/^heavy-test\./.test(view) ? 'heavy-test' : 'blockout');
const s = await openSession({ tier, seed: a.seed ?? null, scene, quiet: true });
try {
  const size = parseSize(a.size, s.config.formats.sceneStill);
  await s.call('setFormat', size.width, size.height);
  if (a.diagnostic) { const d = await s.call('setDiagnostic', a.diagnostic); console.log(d.message); if (!d.built) process.exitCode = 2; }
  const t0 = nowS();
  const r = await s.call('still', view);
  const drawSeconds = nowS() - t0;
  const px = await s.pixels();
  const glStatus = await s.glStatus();
  assertNotBlackFrame(px, {
    view,
    diagnostic: a.diagnostic || null,
    glStatus,
    consoleLines: s.consoleLines,
  });
  const name = a.name || `${view}.${tier}.${size.width}x${size.height}${a.diagnostic ? '.' + a.diagnostic : ''}`;
  const file = join(OUT, 'stills', name.endsWith('.png') ? name : name + '.png');
  const png = writePng(file, px);
  const info = await s.call('info');
  const record = baseRecord({
    what: 'npm run still', codeHash: s.code, commandLine: 'npm run still -- ' + process.argv.slice(2).map((x) => (/\s/.test(x) ? JSON.stringify(x) : x)).join(' '),
    view, tier, samples: r.samples, seed: info.seed, preset: info.preset, format: { width: size.width, height: size.height }, diagnostic: a.diagnostic || null,
    file: png.path.slice(OUT.length - 8), bytes: png.bytes, fileSha256: png.fileSha256, pixelsSha256: png.pixelsSha256, pixelsWhat: png.pixelsWhat, pagePixelsSha256: r.sha256,
    drawSeconds: Math.round(drawSeconds * 100) / 100, loadSeconds: Math.round(s.loadSeconds * 100) / 100,
    browser: s.chromium, glRenderer: info.gl.renderer, extensionsUsed: info.extensionsUsed, disk: s.disk, standins: 'every part: the heavy test scene is plain test pieces',
  });
  writeJson(file.replace(/\.png$/, '.json'), record);
  console.log(`${file}\n  ${size.width}x${size.height} ${tier} (${r.samples} samples) drawn in ${drawSeconds.toFixed(2)} s; load ${s.loadSeconds.toFixed(2)} s\n  code ${s.code}\n  file sha256 ${png.fileSha256}\n  pixels sha256 ${png.pixelsSha256}`);
  if (png.pixelsSha256 !== r.sha256) { console.error('the pixels read back from the PNG differ from the pixels the page drew'); process.exitCode = 1; }
} finally { await s.close(); }

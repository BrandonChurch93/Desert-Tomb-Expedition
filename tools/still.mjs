// npm run still -- [--view heavy-test.fixed] [--tier film] [--size 2720x1530] [--seed N] [--diagnostic name] [--name "file name"]
// Draws one still of a view and writes it as a PNG in out/work/stills/, with its record beside it.
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openSession, writePng, args, parseSize, nowS } from './lib/session.mjs';
import { baseRecord, writeJson, OUT } from './lib/record.mjs';

export const ALL_BLACK_LUMA_THRESHOLD = 1.0;

/** Mean Rec. 709 luma (0..255) over raw RGBA bytes; returns 0 for an empty buffer. */
export function meanLuma(rgba) {
  const n = Math.floor((rgba?.length ?? 0) / 4);
  if (n <= 0) return 0;
  let sum = 0;
  for (let i = 0; i < n * 4; i += 4) {
    sum += 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
  }
  return sum / n;
}

/** Installs a webglcontextlost listener on page canvases and returns a checker for lost WebGL context. */
export async function installContextLossWatch(page) {
  await page.evaluate(() => {
    window.__DTE_STILL_CTX_LOST__ = false;
    for (const c of document.querySelectorAll('canvas')) {
      c.addEventListener('webglcontextlost', () => { window.__DTE_STILL_CTX_LOST__ = true; }, { passive: true });
    }
  });
  return () => page.evaluate(() => {
    if (window.__DTE_STILL_CTX_LOST__) return true;
    for (const c of document.querySelectorAll('canvas')) {
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (gl && typeof gl.isContextLost === 'function' && gl.isContextLost()) return true;
    }
    return false;
  });
}

function isContextLostError(err) {
  return /context.*lost|lost.*context/i.test(String(err?.message ?? err ?? ''));
}

/**
 * Runs a still draw with one retry when the WebGL context is lost or the readback is all black
 * (mean luma < ALL_BLACK_LUMA_THRESHOLD). Throws a plain Error if the retry also fails.
 */
export async function drawStillWithGuard({ attempt, logWarn = console.warn }) {
  let lastFailureKind = null;
  for (let tryIndex = 0; tryIndex < 2; tryIndex++) {
    let outcome;
    let thrownLost = false;
    try {
      outcome = await attempt(tryIndex, lastFailureKind);
    } catch (err) {
      if (!isContextLostError(err)) throw err;
      thrownLost = true;
    }

    const lost = thrownLost || Boolean(outcome?.contextLost);
    const luma = lost ? 0 : meanLuma(outcome?.px?.data);
    if (!lost && luma >= ALL_BLACK_LUMA_THRESHOLD) {
      return { ...outcome, meanLuma: luma, attempts: tryIndex + 1 };
    }

    const kind = lost ? 'context-lost' : 'all-black';
    const detail = lost
      ? 'WebGL context lost'
      : `readback is all black (mean luma ${luma.toFixed(2)} < ${ALL_BLACK_LUMA_THRESHOLD.toFixed(1)})`;

    if (tryIndex === 0) {
      lastFailureKind = kind;
      logWarn(`still draw failed (${detail}); retrying once`);
      continue;
    }
    throw new Error(`still failed after retry: ${detail}`);
  }
}

async function runCli() {
  const a = args();
  const view = a.view || 'heavy-test.fixed';
  const tier = a.tier || 'film';
  const scene = a.scene || (/^heavy-test\./.test(view) ? 'heavy-test' : 'blockout');

  const openAndPrepare = async () => {
    const sess = await openSession({ tier, seed: a.seed ?? null, scene, quiet: true });
    const checkLost = await installContextLossWatch(sess.page);
    const size = parseSize(a.size, sess.config.formats.sceneStill);
    await sess.call('setFormat', size.width, size.height);
    if (a.diagnostic) {
      const d = await sess.call('setDiagnostic', a.diagnostic);
      console.log(d.message);
      if (!d.built) process.exitCode = 2;
    }
    return { sess, checkLost, size };
  };

  let { sess: s, checkLost, size } = await openAndPrepare();
  try {
    const guarded = await drawStillWithGuard({
      attempt: async (tryIndex, prevFailure) => {
        if (tryIndex === 1 && prevFailure === 'context-lost') {
          await s.close();
          ({ sess: s, checkLost, size } = await openAndPrepare());
        }
        const t0 = nowS();
        const r = await s.call('still', view);
        const drawSeconds = nowS() - t0;
        const contextLost = await checkLost();
        const px = contextLost ? null : await s.pixels();
        return { r, px, drawSeconds, contextLost };
      },
    });
    const { r, px, drawSeconds } = guarded;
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
  } catch (err) {
    console.error(err?.message ?? String(err));
    process.exitCode = 1;
  } finally {
    await s.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await runCli();
}

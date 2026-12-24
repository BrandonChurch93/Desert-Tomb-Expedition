// Job 494xa (measure only): launches the machine's own Chromium with a chosen drawing path.
// Changes nothing in the game and nothing in tools/lib/browser.mjs; it only picks other flags.
//   DTE_DRAW = software (default: the repository's own SwiftShader flags) | gl-egl | vulkan | egl
//   DTE_BROWSER_KIND = shell (default: chrome-headless-shell, as tools/lib/browser.mjs picks) | chrome
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { CHROMIUM_FLAGS, findChromium } from '../lib/browser.mjs';

const COMMON = CHROMIUM_FLAGS.filter((f) => !/^--use-angle|^--use-gl|^--enable-unsafe-swiftshader/.test(f));
export const DRAW_FLAGS = {
  software: [...CHROMIUM_FLAGS],
  'gl-egl': ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu', ...COMMON],
  vulkan: ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-gpu', ...COMMON],
  egl: ['--use-gl=egl', '--enable-gpu', ...COMMON],
};

export function findBrowser(kind = process.env.DTE_BROWSER_KIND || 'shell') {
  if (kind === 'shell') return findChromium();
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, join(homedir(), '.cache', 'ms-playwright')].filter(Boolean);
  for (const root of roots) {
    if (!existsSync(root)) continue;
    const dirs = readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)));
    for (const d of dirs) {
      for (const rel of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
        const p = join(root, d, rel);
        if (existsSync(p)) {
          let version = 'UNKNOWN';
          try { version = execFileSync(p, ['--version'], { encoding: 'utf8' }).trim(); } catch { /* UNKNOWN */ }
          return { executablePath: p, revision: d.slice(9), kind: 'chromium (full, new headless)', version };
        }
      }
    }
  }
  throw new Error('no full Chromium found');
}

export async function launchDraw({ draw = process.env.DTE_DRAW || 'software', kind = process.env.DTE_BROWSER_KIND || 'shell', width = 1280, height = 720, extraArgs = [] } = {}) {
  const info = findBrowser(kind);
  const flags = [...(DRAW_FLAGS[draw] ?? DRAW_FLAGS.software), ...extraArgs];
  const browser = await chromium.launch({ executablePath: info.executablePath, headless: true, args: flags });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleLines = [];
  page.on('console', (m) => consoleLines.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => consoleLines.push(`[pageerror] ${e.message}`));
  return { browser, context, page, consoleLines, chromiumInfo: { ...info, browserVersion: browser.version(), draw, flags } };
}

/** Reads the WebGL renderer string of this browser from a context of its own, draws once and reads a pixel back. */
export async function glProbe(page) {
  return page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { ok: false, why: 'no WebGL context' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const t0 = performance.now();
    gl.clearColor(0.2, 0.6, 0.4, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const px = new Uint8Array(4);
    gl.readPixels(128, 128, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return {
      ok: true,
      unmaskedRenderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'no WEBGL_debug_renderer_info',
      unmaskedVendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : 'no WEBGL_debug_renderer_info',
      version: gl.getParameter(gl.VERSION),
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      readback: Array.from(px),
      readbackOk: px[0] === 51 && px[1] === 153 && px[2] === 102 && px[3] === 255,
      contextLost: gl.isContextLost(),
      drawReadMs: performance.now() - t0,
      // Order 495br item 4: the extension names this browser offers to a WebGL2 context (a read; nothing is switched on).
      extensions: (gl.getSupportedExtensions() || []),
    };
  });
}
export const isSoftware = (s) => /swiftshader|llvmpipe|software|lavapipe|softpipe/i.test(String(s));

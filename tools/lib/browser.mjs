// Finds the machine's own Chromium and launches it with no window. Never downloads a browser.
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';

/** Flags of the one render path in the cloud: ANGLE on SwiftShader (software), fixed colour profile, no vsync wait. */
export const CHROMIUM_FLAGS = [
  '--use-angle=swiftshader',
  '--use-gl=angle',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--force-color-profile=srgb',
  '--force-device-scale-factor=1',
  '--disable-gpu-vsync',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  '--hide-scrollbars',
  '--mute-audio',
];

/** Returns { executablePath, revision, kind, version } of the newest Chromium under the playwright cache (or DTE_CHROMIUM). */
export function findChromium() {
  const forced = process.env.DTE_CHROMIUM;
  const candidates = [];
  if (forced) candidates.push({ executablePath: forced, revision: 'env', kind: 'DTE_CHROMIUM' });
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, join(homedir(), '.cache', 'ms-playwright'), join(process.cwd(), '.tools', 'ms-playwright')].filter(Boolean);
  for (const root of roots) {
    if (!existsSync(root)) continue;
    const dirs = readdirSync(root);
    const pick = (prefix, rel, kind) => {
      const found = dirs
        .filter((d) => d.startsWith(prefix) && /^\d+$/.test(d.slice(prefix.length)))
        .map((d) => ({ d, rev: Number(d.slice(prefix.length)) }))
        .sort((a, b) => b.rev - a.rev);
      for (const f of found) {
        for (const r of rel) {
          const p = join(root, f.d, r);
          if (existsSync(p)) candidates.push({ executablePath: p, revision: String(f.rev), kind });
        }
      }
    };
    // The headless shell first: it never opens a window.
    pick('chromium_headless_shell-', ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell', 'chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-win64/chrome-headless-shell.exe'], 'chromium headless shell');
    pick('chromium-', ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-win64/chrome.exe'], 'chromium');
  }
  if (!candidates.length) {
    throw new Error('No Chromium found under ~/.cache/ms-playwright (nor DTE_CHROMIUM). Installing never downloads a browser: put one in .tools/ms-playwright and record its version (kit/05-ARCHITECTURE.md, Stack).');
  }
  const c = candidates[0];
  let version = 'UNKNOWN';
  try { version = execFileSync(c.executablePath, ['--version'], { encoding: 'utf8' }).trim(); } catch { /* recorded as UNKNOWN */ }
  return { ...c, version };
}

/** Launches the browser with no window. Returns { browser, page, chromiumInfo }. */
export async function launch({ width = 1280, height = 720, extraArgs = [] } = {}) {
  const info = findChromium();
  const browser = await chromium.launch({
    executablePath: info.executablePath,
    headless: true,
    args: [...CHROMIUM_FLAGS, ...extraArgs],
  });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleLines = [];
  page.on('console', (m) => consoleLines.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => consoleLines.push(`[pageerror] ${e.message}`));
  return { browser, context, page, chromiumInfo: { ...info, browserVersion: browser.version(), flags: [...CHROMIUM_FLAGS, ...extraArgs] }, consoleLines };
}

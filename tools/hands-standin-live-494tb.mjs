#!/usr/bin/env node
/**
 * 494tb browser-level check: in live play (`mode=live&tier=rough&seed=7`), zero code-made hand
 * stand-in meshes are drawn both BEFORE hero tool GLBs finish loading (while HandsShaderWarmupSlicer
 * ticks and flushes) and AFTER they finish loading.
 *
 *   node tools/hands-standin-live-494tb.mjs
 */
import { launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { codeHash } from './lib/record.mjs';

const HELD_TOOL_FILES = /\/assets\/(tools|hands\/torch_holder_wall)/;

const code = codeHash();
await ensureBuiltAsync(code, { quiet: true });
const server = await serveDist({ ensureFresh: false, code });
const b = await launch({ width: 640, height: 360 });
const held = [];
let holding = true;

try {
  await b.page.route(HELD_TOOL_FILES, (route) => {
    if (holding) {
      held.push(route);
    } else {
      void route.continue();
    }
  });

  await b.page.goto(`${server.url}?mode=live&tier=rough&seed=7`);
  await b.page.waitForFunction(() => Boolean(window.__DTE__?.meshInventory), { timeout: 30_000 });
  // Wait for several animation frames so HandsShaderWarmupSlicer.stepFrame() / flushAll() run while GLBs are held.
  await b.page.evaluate(
    () =>
      new Promise((resolve) => {
        let n = 0;
        const step = () => {
          n += 1;
          if (n >= 12) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
  );

  const checkRows = async (label) => {
    const all = await b.page.evaluate(() => window.__DTE__.meshInventory());
    const handRows = all.filter((r) => r.unit === 'hands');
    let totalVisSi = 0;
    for (const r of handRows) {
      totalVisSi += r.visibleStandInCount;
      if (r.visibleStandInCount > 0 || /torch|pry-bar|sun-disc|holder/.test(r.resolvedPartId || r.rawLabel)) {
        console.log(
          `${label} | ${r.resolvedPartId || r.rawLabel} | meshes ${r.meshCount} | drawn ${r.visibleCount} | standIn ${r.standInCount} | drawnStandIn ${r.visibleStandInCount}`,
        );
      }
    }
    console.log(`${label} | total hands drawnStandIn = ${totalVisSi} (held requests = ${held.length})`);
    return totalVisSi;
  };

  const beforeCount = await checkRows('live BEFORE tool GLBs load');

  holding = false;
  for (const r of held) await r.continue();
  await b.page.evaluate(() => window.__DTE__.ready);
  await b.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

  const afterCount = await checkRows('live AFTER tool GLBs load');

  if (beforeCount > 0 || afterCount > 0) {
    console.error(`FAIL 494tb: expected 0 drawn hand stand-ins in live play, got before=${beforeCount}, after=${afterCount}`);
    process.exitCode = 1;
  } else {
    console.log('PASS 494tb: 0 drawn hand stand-in meshes in live play before and after tool GLB load.');
  }
} finally {
  await b.browser.close();
  await server.close();
}

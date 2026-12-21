// Job 6 probe: cold load of the built site, real key presses, headless Chromium (as the judge: 640x360).
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist } from '../../../tools/lib/serve.mjs';
const variant = process.argv[2] || 'press';
const s = await serveDist({ ensureFresh: false });
const url = s.url ?? `http://127.0.0.1:${s.port ?? s.server.address().port}/`;
const b = await launch({ width: 640, height: 360 });
const page = b.page;
const log = (...a) => console.log(...a);
try {
  await page.goto(url);
  await page.waitForFunction(() => window.__DTE__ && typeof window.__DTE__.state === 'function' && window.__DTE__.state(), undefined, { timeout: 120000 });
  await page.evaluate(() => { window.__keys = []; window.addEventListener('keydown', (e) => window.__keys.push([e.type, e.code, e.key, e.repeat, e.defaultPrevented, document.activeElement && document.activeElement.tagName])); });
  const tools = () => page.evaluate(() => { const st = window.__DTE__.state(); const inv = st.tools?.inventory ?? st.inventory ?? {}; const o = {}; for (const k of Object.keys(inv)) o[k] = inv[k].location; return { tick: st.tick, w: [st.walker?.x, st.walker?.y, st.walker?.z].map((v) => Math.round(v * 100) / 100), inv: o, msgs: (st.tools?.activeMessages ?? []).map((m) => m.kind + ':' + m.thing) }; });
  log('start', JSON.stringify(await tools()));
  // walk toward the crates: hold W until within reach
  await page.keyboard.down('KeyW');
  for (let i = 0; i < 200; i++) { const t = await tools(); if (t.w[0] < 24.2) break; await page.waitForTimeout(250); }
  await page.keyboard.up('KeyW');
  log('walked', JSON.stringify(await tools()));
  for (let i = 0; i < 3; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(400); log('E', i + 1, JSON.stringify(await tools())); }
  if (variant === 'lamp') {
    await page.keyboard.down('KeyD');
    for (let i = 0; i < 120; i++) { const t = await tools(); if (t.w[2] < 53.0) break; await page.waitForTimeout(200); }
    await page.keyboard.up('KeyD');
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 60; i++) { const t = await tools(); if (t.w[0] < 23.45) break; await page.waitForTimeout(200); }
    await page.keyboard.up('KeyW');
    log('at lamp', JSON.stringify(await tools()));
    await page.keyboard.press('KeyE'); await page.waitForTimeout(300);
    log('lit', JSON.stringify(await page.evaluate(() => window.__DTE__.state().tools.inventory.torch)));
    await page.keyboard.press('KeyQ');
  }
  else if (variant === 'press') await page.keyboard.press('KeyQ');
  else if (variant === 'q') await page.keyboard.press('q');
  else if (variant === 'Q') await page.keyboard.press('Q');
  else if (variant === 'type') await page.keyboard.type('q');
  else if (variant === 'insert') await page.keyboard.insertText('q');
  else if (variant === 'dispatch') await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'q' })));
  else if (variant === 'whileW') { await page.keyboard.down('KeyW'); await page.waitForTimeout(600); await page.keyboard.press('KeyQ'); await page.keyboard.up('KeyW'); }
  log('Q now', JSON.stringify(await tools()));
  for (let i = 0; i < (process.env.NOWAIT ? 0 : 40); i++) { await page.waitForTimeout(1000); const t = await tools(); if (t.msgs.some((m) => m.startsWith('dropped'))) { log('words after real s', i + 1, JSON.stringify(t)); break; } if (i === 39) log('no words in 40 s real', JSON.stringify(t)); }
  log('keys', JSON.stringify(await page.evaluate(() => window.__keys.slice(-6))));
  log('console', b.consoleLines.filter((l) => /error/i.test(l)).slice(0, 5).join('\n'));
} finally { await b.browser.close(); await s.close(); }

// Which hosts the page asks while the gallery of kings loads its model files (follow-up 7, item 1): every request
// of a plain browser run and of an emulator session, counted by host. The emulator is iwer, never a headset:
// nothing here is a number from a headset. Writes tools/reports/phase-2/network-hosts.txt.
import { launch } from './lib/browser.mjs';
import { serveDist } from './lib/serve.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { openEmulator, REPORTS, emulatorVersion } from './lib/emulator.mjs';

const TIER = 'rough';
const PLAIN = 'plain browser (no emulator in the page, no headset)';
const EMU = `emulator (iwer ${emulatorVersion()}, never a headset)`;
const QUIET_MS = 4000;

function listen(page, into) {
  page.on('request', (r) => into.push({ url: r.url(), type: r.resourceType() }));
}
/** Waits until no new request has left for QUIET_MS and at least one model file was asked for. */
async function settle(page, into) {
  let last = -1; let quiet = 0;
  for (let i = 0; i < 240; i++) {
    await page.waitForTimeout(500);
    if (into.length === last) quiet += 500; else { quiet = 0; last = into.length; }
    if (quiet >= QUIET_MS && into.some((r) => r.url.endsWith('.glb'))) return;
  }
  throw new Error('the page never went quiet with a model file asked for');
}
function byHost(requests, siteUrl) {
  const site = new URL(siteUrl).host;
  const hosts = new Map();
  for (const r of requests) {
    let host = 'no host (data: or blob:)';
    if (/^https?:/.test(r.url)) host = new URL(r.url).host;
    const h = hosts.get(host) ?? { n: 0, glb: 0, kinds: new Map() };
    h.n += 1; if (r.url.endsWith('.glb')) h.glb += 1;
    h.kinds.set(r.type, (h.kinds.get(r.type) ?? 0) + 1);
    hosts.set(host, h);
  }
  const lines = [];
  let outside = 0;
  for (const [host, h] of [...hosts].sort()) {
    const where = host === site ? 'the site itself' : host.startsWith('no host') ? 'no request leaves the page' : 'OUTSIDE THE SITE';
    if (where === 'OUTSIDE THE SITE') outside += h.n;
    lines.push(`host ${host === site ? 'the site (' + host.replace(/:\d+$/, ':port') + ')' : host}: ${h.n} requests, ${h.glb} model files (.glb); kinds ${[...h.kinds].sort().map(([k, n]) => `${k} ${n}`).join(', ')}; ${where}`);
  }
  return { lines, outside, total: requests.length, glb: requests.filter((r) => r.url.endsWith('.glb')).length };
}

const out = [];
let failed = 0;
const say = (who, text) => out.push(`${who} | ${text}`);

// (a) A plain browser: no emulator in the page.
{
  const server = await serveDist();
  if (server.code) console.log(`network-hosts: dist/ code ${server.code}${server.rebuilt ? ' (rebuilt)' : ''}`);
  const b = await launch({ width: 320, height: 180 });
  const requests = [];
  listen(b.page, requests);
  await b.page.goto(`${server.url}?mode=live&tier=${TIER}`);
  await b.page.evaluate(() => window.__DTE__.ready);
  await settle(b.page, requests);
  const r = byHost(requests, server.url);
  say(PLAIN, `mode live, tier ${TIER}: ${r.total} requests while the page and the gallery load, ${r.glb} of them model files`);
  for (const l of r.lines) say(PLAIN, l);
  say(PLAIN, `${r.outside === 0 ? 'PASS' : 'FAIL'}: ${r.outside} requests leave the site; unpkg.com asked ${requests.filter((q) => q.url.includes('unpkg')).length} times`);
  if (r.outside !== 0 || r.glb === 0) failed += 1;
  await b.browser.close();
  await server.close();
}

// (b) An emulator session: entered by the page's own button, then walked for 120 ticks.
{
  const requests = [];
  let siteUrl = '';
  const e = await openEmulator({ tier: TIER, onPage: (page, url) => { siteUrl = url; listen(page, requests); } });
  await settle(e.page, requests);
  const before = requests.length;
  await e.enter();
  await e.step(120, 1);
  await e.page.waitForTimeout(QUIET_MS);
  const r = byHost(requests, siteUrl);
  say(EMU, `mode live, tier ${TIER}: ${before} requests before the session, ${requests.length - before} after entering it and 120 ticks; ${r.glb} model files`);
  for (const l of r.lines) say(EMU, l);
  say(EMU, `${r.outside === 0 ? 'PASS' : 'FAIL'}: ${r.outside} requests leave the site; unpkg.com asked ${requests.filter((q) => q.url.includes('unpkg')).length} times`);
  if (r.outside !== 0 || r.glb === 0) failed += 1;
  await e.close();
}

const text = out.join('\n') + '\n';
const path = join(REPORTS, 'network-hosts.txt');
writeFileSync(path, text);
console.log(`sha256 ${createHash('sha256').update(text).digest('hex')}`);
console.log(out.join('\n'));
console.log(`network-hosts: ${failed === 0 ? 'PASS' : 'FAIL'} -> ${path}`);
process.exit(failed === 0 ? 0 : 1);

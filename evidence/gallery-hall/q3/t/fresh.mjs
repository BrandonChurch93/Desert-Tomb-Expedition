// fresh.mjs <outdir> label=dist [label=dist ...]: what tools/still-fresh.test.mjs does, on given builds, ROUNDS times each
// (env ROUNDS, default 3), served from the given folder (never rebuilds anything). Read-only. Prints, per round, how many
// pixels of gallery.look (film tier, 128x72) differ between a fresh page and a page that first drew another view, and
// where. Also fresh against the fresh page of the round before (run noise between two fresh pages).
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
const chrom = () => { try { return execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { return String(e.stdout ?? '0').trim() || '0'; } };
if (chrom() !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, ...legs] = process.argv.slice(2);
const ROUNDS = Number(process.env.ROUNDS || 3);
const W = 128, H = 72;
mkdirSync(dir, { recursive: true });
const diff = (a, b) => { const out = []; for (let i = 0; i < a.length; i += 4) { if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) out.push({ x: (i / 4) % W, y: Math.floor(i / 4 / W), a: [a[i], a[i + 1], a[i + 2]], b: [b[i], b[i + 1], b[i + 2]] }); } return out; };
const open = async (server) => {
  const b = await launch({ width: W, height: H });
  const page = b.page;
  await page.goto(`${server.url}?mode=capture&tier=film&scene=blockout`);
  await page.evaluate(() => window.__DTE__.ready);
  await page.evaluate(([w, h]) => window.__DTE__.setFormat(w, h), [W, H]);
  const call = (name, ...a) => page.evaluate(([n, aa]) => window.__DTE__[n](...aa), [name, a]);
  const pixels = async () => { const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity; while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; } return Buffer.concat(parts); };
  const close = async () => { await b.browser.close(); for (let i = 0; i < 40 && chrom() !== '0'; i++) await new Promise((r) => setTimeout(r, 250)); };
  return { call, pixels, close };
};
for (let round = 1; round <= ROUNDS; round++) {
  for (const leg of legs) {
    const [label, dist] = leg.split('=');
    const server = await serveDist({ dir: dist });
    const row = { round, label, code: String(server.code).slice(0, 12) };
    const fresh = await open(server);
    await fresh.call('still', 'gallery.look'); const freshPx = await fresh.pixels(); await fresh.close();
    const fresh2 = await open(server);
    await fresh2.call('still', 'gallery.look'); const fresh2Px = await fresh2.pixels(); await fresh2.close();
    row.freshVsFresh = diff(fresh2Px, freshPx);
    const reused = await open(server);
    for (const [key, first] of [['afterClay', 'gallery.look.clay'], ['afterCamp', 'camp.test'], ['afterKing5', 'gallery.king5.close']]) {
      await reused.call('still', first); await reused.call('still', 'gallery.look');
      row[key] = diff(await reused.pixels(), freshPx);
    }
    await reused.close(); await server.close();
    appendFileSync(`${dir}/fresh.jsonl`, JSON.stringify(row) + '\n');
    console.log('FRESH', JSON.stringify({ round, label, code: row.code, freshVsFresh: row.freshVsFresh.length, afterClay: row.afterClay.length, afterCamp: row.afterCamp.length, afterKing5: row.afterKing5.length, where: [...row.freshVsFresh, ...row.afterClay, ...row.afterCamp, ...row.afterKing5].slice(0, 6) }));
  }
}
console.log('FRESH_DONE', dir);

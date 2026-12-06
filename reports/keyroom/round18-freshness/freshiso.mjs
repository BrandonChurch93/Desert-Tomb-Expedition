// Round 18, git-ignored helper: the same draws as tools/still-fresh.test.mjs (which is not touched), repeated,
// with every differing pixel's place and values written down. Nothing is asserted more weakly: this only reports.
// usage: node out/work/keyroom_r18/freshiso.mjs <iterations> <tag>
import { openSession, writePng } from '../../../tools/lib/session.mjs';
import { createHash } from 'node:crypto';
const N = Number(process.argv[2] || 2); const tag = process.argv[3] || 'iso';
const W = 128, H = 72;
const sha = (d) => createHash('sha256').update(d).digest('hex').slice(0, 16);
const diff = (p, q, label) => {
  let n = 0; const lines = [];
  for (let i = 0; i < p.length; i += 4) {
    if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2] || p[i + 3] !== q[i + 3]) {
      n++; const k = i / 4;
      if (lines.length < 80) lines.push(`    x ${k % W} y ${Math.floor(k / W)}: ${[...p.slice(i, i + 4)].join(',')} -> ${[...q.slice(i, i + 4)].join(',')}`);
    }
  }
  console.log(`  ${label}: ${n} differing pixels`); for (const l of lines) console.log(l);
  return n;
};
let first = null;
for (let it = 1; it <= N; it++) {
  console.log(`iteration ${it} ${new Date().toISOString()}`);
  const t0 = Date.now();
  const fresh = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
  await fresh.call('setFormat', W, H);
  const rf = await fresh.call('still', 'gallery.look');
  const a = Buffer.from((await fresh.pixels()).data);
  await fresh.close();
  console.log(`  fresh: pixels ${sha(a)} page ${String(rf.sha256).slice(0, 16)} samples ${rf.samples} load+draw ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (!first) { first = a; writePng(`out/work/keyroom_r18/${tag}_fresh_128x72.png`, { width: W, height: H, data: a }); } else diff(first, a, 'fresh of iteration 1 vs this fresh (two new engines)');
  const reused = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
  await reused.call('setFormat', W, H);
  let k = 0;
  for (const before of ['gallery.look.clay', 'camp.test', 'gallery.king5.close']) {
    await reused.call('still', before);
    const r = await reused.call('still', 'gallery.look');
    const b = Buffer.from((await reused.pixels()).data);
    const n = diff(a, b, `fresh vs gallery.look after ${before} (pixels ${sha(b)})`);
    if (n > 0) writePng(`out/work/keyroom_r18/${tag}_it${it}_after_${++k}_128x72.png`, { width: W, height: H, data: b });
  }
  // once more in the same reused engine, nothing in between: is the engine steady with itself?
  await reused.call('still', 'gallery.look');
  const c = Buffer.from((await reused.pixels()).data);
  diff(a, c, 'fresh vs gallery.look drawn again at once');
  await reused.close();
}
console.log('end', new Date().toISOString());

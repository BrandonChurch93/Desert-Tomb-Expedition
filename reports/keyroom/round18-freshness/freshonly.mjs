// Round 18, git-ignored helper: N new engines, each draws gallery.look once at the test's own size and tier
// (tools/still-fresh.test.mjs is not touched). Reports each engine's pixel hash and, against the first, every differing pixel.
// usage: node out/work/keyroom_r18/freshonly.mjs <engines> <tag> [view]
import { openSession, writePng } from '../../../tools/lib/session.mjs';
import { createHash } from 'node:crypto';
const N = Number(process.argv[2] || 6); const tag = process.argv[3] || 'only'; const view = process.argv[4] || 'gallery.look';
const W = 128, H = 72;
const sha = (d) => createHash('sha256').update(d).digest('hex').slice(0, 16);
let first = null; const seen = {};
for (let it = 1; it <= N; it++) {
  const t0 = Date.now();
  const s = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
  await s.call('setFormat', W, H);
  const r = await s.call('still', view);
  const a = Buffer.from((await s.pixels()).data);
  // the same engine, the same view, drawn again at once
  await s.call('still', view);
  const a2 = Buffer.from((await s.pixels()).data);
  await s.close();
  const h = sha(a); seen[h] = (seen[h] || 0) + 1;
  console.log(`engine ${it}: ${view} pixels ${h} drawn again ${sha(a2)} samples ${r.samples} load+draw ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (!first) { first = a; writePng(`out/work/keyroom_r18/${tag}_engine1_128x72.png`, { width: W, height: H, data: a }); }
  else {
    let n = 0; const lines = [];
    for (let i = 0; i < a.length; i += 4) if (first[i] !== a[i] || first[i + 1] !== a[i + 1] || first[i + 2] !== a[i + 2] || first[i + 3] !== a[i + 3]) { n++; const k = i / 4; lines.push(`    x ${k % W} y ${Math.floor(k / W)}: ${[...first.slice(i, i + 4)].join(',')} -> ${[...a.slice(i, i + 4)].join(',')}`); }
    console.log(`  engine 1 vs engine ${it}: ${n} differing pixels`); for (const l of lines.slice(0, 60)) console.log(l);
  }
}
console.log('states seen:', JSON.stringify(seen)); console.log('end', new Date().toISOString());

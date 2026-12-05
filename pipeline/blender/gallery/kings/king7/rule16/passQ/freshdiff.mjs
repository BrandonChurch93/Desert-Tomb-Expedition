// pass Q: where do the pixels lie that differ between gallery.look in a fresh Engine and gallery.look after gallery.look.clay in one Engine
// (the first step of tools/still-fresh.test.mjs, same size 128x72). Prints counts only; draws nothing.
import { openSession } from '../../../tools/lib/session.mjs';
const W = 128, H = 72;
const fresh = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
await fresh.call('setFormat', W, H); await fresh.call('still', 'gallery.look');
const a = (await fresh.pixels()).data; await fresh.close();
const re = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
await re.call('setFormat', W, H); await re.call('still', 'gallery.look.clay'); await re.call('still', 'gallery.look');
const b = (await re.pixels()).data;
await re.call('still', 'gallery.look');
const c = (await re.pixels()).data; await re.close();
function rep(name, p, q) {
  let n = 0, mx = 0, gold = 0, other = 0, inBoxUp = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, inBox = 0; const cols = new Array(8).fill(0);
  const bx = Math.floor(2121 / 2720 * W), by = Math.ceil(1231 / 1530 * H);
  for (let i = 0; i < p.length; i += 4) {
    const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]));
    if (d > 0) { const k = i / 4, x = k % W, y = Math.floor(k / W); n++; mx = Math.max(mx, d); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); cols[Math.floor(x / 16)]++; const top = x >= bx && y <= by, up = x >= bx && y >= H - 1 - by; if (top) inBox++; if (up) inBoxUp++; if (!top && !up) { const r = p[i], g = p[i + 1], bl = p[i + 2]; if (r > g && g > bl && r - bl > 50) gold++; else other++; } }
  }
  console.log(`${name}: differing ${n} of ${W * H}; largest ${mx}/255; columns ${x0}-${x1}, rows ${y0}-${y1} (row order as read back); inside King 7's box (columns >= ${bx}, rows <= ${by} if top-down): ${inBox}; by eighths of the breadth: ${cols.join(',')}; in the box if rows run bottom-up: ${inBoxUp}; outside the box either way: gold-coloured (r>g>b, r-b>50) ${gold}, elsewhere ${other}`);
}
rep('fresh vs after clay', a, b); rep('after clay vs once more', b, c); rep('fresh vs once more', a, c);

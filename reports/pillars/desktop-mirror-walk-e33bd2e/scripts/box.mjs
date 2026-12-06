// Mean luminance and share of near-white pixels inside one box of a still, by numbers only (nothing drawn or written).
import { PNG } from 'pngjs'; import { readFileSync } from 'node:fs';
const [x0, y0, x1, y1] = process.argv[2].split(',').map(Number);
for (const f of process.argv.slice(3)) {
  const p = PNG.sync.read(readFileSync(new URL('./stills/' + f, import.meta.url).pathname)); let s = 0, n = 0, hi = 0, mx = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * p.width + x) * 4; const l = 0.2126 * p.data[i] + 0.7152 * p.data[i + 1] + 0.0722 * p.data[i + 2]; s += l; n++; if (l > 200) hi++; if (l > mx) mx = l; }
  console.log(f, 'box', [x0, y0, x1, y1].join(','), 'meanLum', (s / n).toFixed(2), 'over200Pct', (100 * hi / n).toFixed(2), 'max', mx.toFixed(0));
}

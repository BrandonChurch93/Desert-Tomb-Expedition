// review.mjs: pulls frames out of a finished clip and tiles them into contact sheets for viewing.
//   node review.mjs "<clip.mp4>" <tag> <every> [cols] [tileWidth]   -> out/review/<tag>-<firstFrame>.jpg
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import sharp from 'sharp';
const [clip, tag, everyS, colsS = '4', twS = '480'] = process.argv.slice(2); const every = +everyS, cols = +colsS, tw = +twS, th = Math.round(tw * 9 / 16);
const tmp = `out/review/tmp-${tag}`; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-i', clip, '-vf', `select=not(mod(n\\,${every})),scale=${tw}:${th}`, '-vsync', '0', '-q:v', '2', `${tmp}/%04d.jpg`]);
const files = fs.readdirSync(tmp).sort(); const per = cols * cols;
for (let s = 0; s * per < files.length; s++) { const part = files.slice(s * per, s * per + per), tiles = [];
  for (let i = 0; i < part.length; i++) { const n = (s * per + i) * every;
    const label = Buffer.from(`<svg width="${tw}" height="${th}"><text x="6" y="18" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" fill="#000">${n}  ${(n / 30).toFixed(2)} s</text></svg>`);
    tiles.push({ input: await sharp(path.join(tmp, part[i])).composite([{ input: label }]).toBuffer(), left: (i % cols) * tw, top: Math.floor(i / cols) * th }); }
  const f = `out/review/${tag}-${String(s * per * every).padStart(4, '0')}.jpg`;
  await sharp({ create: { width: tw * cols, height: th * Math.ceil(part.length / cols), channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 88 }).toFile(f); console.log(f); }
fs.rmSync(tmp, { recursive: true, force: true });

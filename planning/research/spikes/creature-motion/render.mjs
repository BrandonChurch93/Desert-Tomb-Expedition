// render.mjs
//   node render.mjs clip  <scorpion|spider> <walker|low|both>     -> one MP4 per camera, stepped frame by frame
//   node render.mjs strip <scorpion|spider> <camera> f1,f2,...,f8 -> one strip picture of 8 frames
//   node render.mjs stills <scorpion|spider> <camera> f1,f2,...   -> out/stills/<creature>-<camera>-<frame>.jpg
//   node render.mjs sheet <scorpion|spider> <camera> <from> <to> <every> -> contact sheets in out/sheets (for review)
//   node render.mjs check <scorpion|spider> <camera> <frame>       -> draws one frame three times in different orders and compares
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { chromium } from 'playwright'; import sharp from 'sharp';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const srv = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
const [mode, creature, camArg, ...rest] = process.argv.slice(2);
const W = 1280, H = 720;
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
page.on('pageerror', e => console.error('[pageerror]', e.message)); page.on('console', m => { if (m.type() === 'error') console.error('[console]', m.text()); });
await page.goto(`${base}/page.html?creature=${creature}&w=${W}&h=${H}`);
await page.waitForFunction('window.drawn && window.drawn.ready === true', null, { timeout: 120000 });
const info = await page.evaluate('window.drawn.info()');
const grab = async (n, cam, q = 0.97) => Buffer.from((await page.evaluate(([n, cam, q]) => window.drawn.grab(n, cam, q), [n, cam, q])).split(',')[1], 'base64');
const camName = (c) => ({ walker: 'Walker View', low: 'Low Side View' }[c] || c);
fs.mkdirSync(path.join(ROOT, 'out/stills'), { recursive: true }); fs.mkdirSync(path.join(ROOT, 'out/sheets'), { recursive: true });

if (mode === 'clip') {
  const cams = camArg === 'both' ? ['walker', 'low'] : [camArg];
  const enc = cams.map(c => { const out = path.join(ROOT, `${info.title} ${camName(c)} - ${W}x${H}.mp4`);
    const ff = spawn('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-color_range', 'tv', '-colorspace', 'bt470bg', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-r', '30', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    return { c, out, ff, done: new Promise(r => ff.on('close', r)) }; });
  const t0 = Date.now();
  for (let n = 0; n < info.frames; n++) {
    for (const e of enc) { const buf = await grab(n, e.c); if (!e.ff.stdin.write(buf)) await new Promise(r => e.ff.stdin.once('drain', r)); }
    if (n % 60 === 0) console.log(`frame ${n}/${info.frames} ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  for (const e of enc) { e.ff.stdin.end(); await e.done; console.log('wrote', e.out); }
  console.log(`seconds per frame (all cameras): ${((Date.now() - t0) / 1000 / info.frames).toFixed(3)}`);
} else if (mode === 'strip') {
  const fr = rest[0].split(',').map(Number), cw = 640, ch = 360;
  const tiles = [];
  for (let i = 0; i < fr.length; i++) { const b = await sharp(await grab(fr[i], camArg, 0.99)).resize(cw, ch).toBuffer();
    const beat = (info.beats.find(x => fr[i] / 30 >= x[1] && fr[i] / 30 < x[2]) || ['between beats'])[0];
    const label = Buffer.from(`<svg width="${cw}" height="${ch}"><rect x="0" y="${ch - 30}" width="${cw}" height="30" fill="rgba(0,0,0,0.55)"/><text x="10" y="${ch - 10}" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" fill="#fff">${(fr[i] / 30).toFixed(2)} s  frame ${fr[i]}  ${beat}</text></svg>`);
    tiles.push({ input: await sharp(b).composite([{ input: label }]).toBuffer(), left: (i % 4) * cw, top: Math.floor(i / 4) * ch }); }
  const sw = cw * 4, sh = ch * Math.ceil(fr.length / 4);
  const out = path.join(ROOT, `${info.title} ${camName(camArg)} Strip - ${sw}x${sh}.jpg`);
  await sharp({ create: { width: sw, height: sh, channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 92 }).toFile(out);
  console.log('wrote', out);
} else if (mode === 'stills') {
  for (const n of rest[0].split(',').map(Number)) { const f = path.join(ROOT, `out/stills/${creature}-${camArg}-${String(n).padStart(4, '0')}.jpg`); fs.writeFileSync(f, await grab(n, camArg, 0.92)); console.log(f); }
} else if (mode === 'check') {
  // determinism: the same frame drawn after different frames must give the same picture, byte for byte
  const crypto = await import('node:crypto'); const h = async (n) => crypto.createHash('md5').update(await grab(n, camArg)).digest('hex');
  const n = +(rest[0] || 400); const a = await h(n); await h(3); const b = await h(n); await h(info.frames - 1); await h(n + 1); const c = await h(n);
  console.log(`frame ${n} ${camArg}: ${a} ${b} ${c} ${a === b && b === c ? 'IDENTICAL' : 'DIFFERENT'}`);
} else if (mode === 'sheet') {
  const [from, to, every] = rest.map(Number); const fr = []; for (let n = from; n <= Math.min(to, info.frames - 1); n += every) fr.push(n);
  const cw = 640, ch = 360, cols = 3, per = 9;
  for (let s = 0; s * per < fr.length; s++) { const part = fr.slice(s * per, s * per + per), tiles = [];
    for (let i = 0; i < part.length; i++) { const b = await sharp(await grab(part[i], camArg, 0.95)).resize(cw, ch).toBuffer();
      const label = Buffer.from(`<svg width="${cw}" height="${ch}"><text x="8" y="22" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" fill="#000">${part[i]}  ${(part[i] / 30).toFixed(2)} s</text></svg>`);
      tiles.push({ input: await sharp(b).composite([{ input: label }]).toBuffer(), left: (i % cols) * cw, top: Math.floor(i / cols) * ch }); }
    const f = path.join(ROOT, `out/sheets/${creature}-${camArg}-${String(part[0]).padStart(4, '0')}.jpg`);
    await sharp({ create: { width: cw * cols, height: ch * Math.ceil(part.length / cols), channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 88 }).toFile(f); console.log(f); }
}
await browser.close(); srv.close();

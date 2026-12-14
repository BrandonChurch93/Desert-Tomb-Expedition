// read_seed_chance.mjs OUT.json : reads the hall air's hash, gHash(p) = fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453), as the
// renderer that draws the judged pictures gives it, on the whole-number points x -128..255, y -64..127 and on the few other points
// make_cobweb_drapes.py asks for. Why: the value of that hash hangs on the graphics chip's own sine (MEASURED Dec 14 2026 on the
// pictures' renderer, SwiftShader: against an ordinary sine 20% of 970 values agree within 0.1, which is chance), so the webs the
// page's formula drew fell where that renderer's sine put them. The made webs are hung in the same places from this table
// (cobweb_drapes_seed_chance.npz, written from OUT.json by make_seed_chance_table.py). Reads only; one browser, no project page.
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { launch } from '../../../tools/lib/browser.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
// (with X0 Y0 W H after OUT.json another stretch of whole-number points is read and no others: make_floor_mist.py's table is
// read with -32 -240 704 736)
const own = process.argv.slice(3, 7).map(Number);
const [X0, Y0, W, H] = own.length === 4 ? own : [-128, -64, 384, 192];
const seeds = own.length === 4 ? [] : [-26, -25, -24, -9, -8, -7];
const pts = []; for (const s of seeds) for (let j = 1; j < 8; j++) pts.push([(j / 8) * 13, s]);
const b = await launch({ width: 640, height: 360 });
const out = await b.page.evaluate(([X0, Y0, W, H, pts]) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const gl = c.getContext('webgl2', { antialias: false, premultipliedAlpha: false });
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
  const pr = gl.createProgram();
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }'));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; uniform vec2 uAt; uniform vec2 uOrigin; uniform float uGrid; out vec4 o;
    float gHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
    void main(){ vec2 p = mix( uAt, floor( gl_FragCoord.xy ) + uOrigin, uGrid ); float k = gHash( p ) * 255.0; o = vec4( floor( k ) / 255.0, fract( k ), 0.0, 1.0 ); }`));
  gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (nm) => gl.getUniformLocation(pr, nm);
  gl.viewport(0, 0, W, H); gl.uniform2f(u('uOrigin'), X0, Y0); gl.uniform1f(u('uGrid'), 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const grid = []; for (let i = 0; i < W * H; i++) grid.push(Math.round(((px[4 * i] + px[4 * i + 1] / 255) / 255) * 65535));
  gl.uniform1f(u('uGrid'), 0); const one = new Uint8Array(4); const at = [];
  for (const [x, y] of pts) { gl.uniform2f(u('uAt'), x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); at.push(Math.round(((one[0] + one[1] / 255) / 255) * 65535)); }
  // a check of the grid against single points asked the other way
  const chk = []; for (const [x, y] of [[0, 0], [-103, -26], [89, 74], [17, -24]]) { gl.uniform2f(u('uAt'), x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); chk.push([x, y, Math.round(((one[0] + one[1] / 255) / 255) * 65535), grid[(y - Y0) * W + (x - X0)]]); }
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  return { x0: X0, y0: Y0, w: W, h: H, grid, points: pts, pointValues: at, check: chk, renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown' };
}, [X0, Y0, W, H, pts]);
await b.browser.close();
writeFileSync(process.argv[2], JSON.stringify(out));
console.log('SEED_CHANCE_READ', out.renderer, out.grid.length, JSON.stringify(out.check));

import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { execFileSync } from 'node:child_process';
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist } from '../../../tools/lib/serve.mjs';
import { writePng, args } from '../../../tools/lib/session.mjs';

const opts = args();
const label = opts.label || 'main_baseline';
const outDir = resolve(opts.out || `out/work/gallery_weathering_r64b/${label}`);
const distDir = resolve(opts.dist || '/dev/shm/dte-dist');
const doFilm = opts.film !== '0';
const doClips = opts.clips === '1';
const width = Number(opts.width || 1280);
const height = Number(opts.height || 720);

mkdirSync(outDir, { recursive: true });

// Eye-height cameras measured from world/layout.json (floor y=-3.5, eyeHeightM=1.67 => eyeY=-1.83)
// Right 1 plinth center: [3.45, -3.15, -75.4], front-aisle corner: (2.65, -74.80)
// Left 1 plinth center: [-3.45, -3.15, -75.4], front-aisle corner: (-2.65, -74.80)
const CAMERAS = {
  keyroom_threshold: { pos: [0.0, -1.83, -68.8], lookAt: [0.0, -2.10, -76.0], fov: 54 },
  right1_eye_approach: { pos: [0.45, -1.83, -72.8], lookAt: [2.70, -3.10, -75.3], fov: 50 },
  right1_eye_side: { pos: [1.05, -1.83, -73.45], lookAt: [3.15, -3.12, -75.25], fov: 48 },
  right1_eye_passing: { pos: [0.45, -1.83, -74.6], lookAt: [2.65, -3.10, -75.65], fov: 54 },
  right1_eye_lookback: { pos: [0.35, -1.83, -77.6], lookAt: [2.55, -3.05, -74.8], fov: 52 },
  left1_eye_side: { pos: [-1.05, -1.83, -73.45], lookAt: [-3.15, -3.12, -75.25], fov: 48 },
  left1_eye_passing: { pos: [-0.45, -1.83, -74.6], lookAt: [-2.65, -3.10, -75.65], fov: 54 },
};

async function openCapture(serverUrl, tier, w, h) {
  const b = await launch({ width: Math.min(w, 1920), height: Math.min(h, 1080) });
  const errors = [];
  b.page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  b.page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  await b.page.goto(`${serverUrl}?mode=capture&tier=${tier}`);
  await b.page.evaluate(() => window.__DTE__.ready);
  await b.page.evaluate(([ww, hh]) => window.__DTE__.setFormat(ww, hh), [w, h]);
  const call = (name, ...a) => b.page.evaluate(([n, aa]) => window.__DTE__[n](...aa), [name, a]);
  const pixels = async () => {
    const chunk = 6 * 1024 * 1024;
    let from = 0;
    const parts = [];
    let length = Infinity, width_ = 0, height_ = 0;
    while (from < length) {
      const r = await b.page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]);
      length = r.length; width_ = r.width; height_ = r.height;
      parts.push(Buffer.from(r.base64, 'base64'));
      from = r.to;
    }
    return { width: width_, height: height_, data: Buffer.concat(parts) };
  };
  return { b, errors, call, pixels, close: () => b.browser.close() };
}

function lerp(a, b, t) { return a + (b - a) * t; }

const server = await serveDist({ dir: distDir, ensureFresh: false });
const manifest = { label, width, height, frames: {}, timingsMs: {}, clips: {}, errors: [] };

try {
  // 1. Rough tier (ordinary play look)
  const tBoot = performance.now();
  const sRough = await openCapture(server.url, 'rough', width, height);
  manifest.timingsMs.rough_boot = +(performance.now() - tBoot).toFixed(1);
  try {
    const t0 = performance.now();
    const rLook = await sRough.call('still', 'gallery.look');
    const drawLookMs = +(performance.now() - t0).toFixed(1);
    const pxLook = await sRough.pixels();
    const hLook = writePng(join(outDir, 'standing_look_rough.png'), pxLook);
    manifest.frames.standing_look_rough = { ...rLook, ...hLook, drawMs: drawLookMs };
    manifest.timingsMs.standing_look_rough = drawLookMs;
    console.log(`[${label}] standing_look_rough: tris=${rLook.trianglesASample} calls=${rLook.drawCallsASample} drawMs=${drawLookMs}`);

    for (const [name, cam] of Object.entries(CAMERAS)) {
      await sRough.call('setCamera', cam.pos, cam.lookAt, cam.fov);
      const td = performance.now();
      const r = await sRough.call('draw');
      const drawMs = +(performance.now() - td).toFixed(1);
      const px = await sRough.pixels();
      const h = writePng(join(outDir, `${name}.png`), px);
      manifest.frames[name] = { ...r, ...h, drawMs, camera: cam };
      manifest.timingsMs[name] = drawMs;
      console.log(`[${label}] ${name}: tris=${r.trianglesASample} calls=${r.drawCallsASample} drawMs=${drawMs}`);
    }
    manifest.errors.push(...sRough.errors);
  } finally {
    await sRough.close();
  }

  // 2. Untouched film control
  if (doFilm) {
    const tfBoot = performance.now();
    const sFilm = await openCapture(server.url, 'film', width, height);
    manifest.timingsMs.film_boot = +(performance.now() - tfBoot).toFixed(1);
    try {
      const t0 = performance.now();
      const rFilm = await sFilm.call('still', 'gallery.look');
      const drawFilmMs = +(performance.now() - t0).toFixed(1);
      const pxFilm = await sFilm.pixels();
      const hFilm = writePng(join(outDir, 'standing_look_film.png'), pxFilm);
      manifest.frames.standing_look_film = { ...rFilm, ...hFilm, drawMs: drawFilmMs };
      manifest.timingsMs.standing_look_film = drawFilmMs;
      console.log(`[${label}] standing_look_film: tris=${rFilm.trianglesASample} calls=${rFilm.drawCallsASample} drawMs=${drawFilmMs}`);
      manifest.errors.push(...sFilm.errors);
    } finally {
      await sFilm.close();
    }
  }

  // 3. Optional eye-height clips next to BOTH bases (960x540, 36 frames @ 18 fps = 2.0 s, silent)
  if (doClips) {
    const clipW = 960;
    const clipH = 540;
    const fps = 18;
    const nFrames = 36;
    const sClip = await openCapture(server.url, 'rough', clipW, clipH);
    try {
      await sClip.call('still', 'gallery.look');
      const clipSpecs = [
        {
          id: 'right1_eye_clip',
          startPos: [0.65, -1.83, -72.6], endPos: [0.45, -1.83, -76.6],
          startLook: [2.75, -3.10, -75.0], endLook: [2.85, -3.08, -75.35],
          fov: 52,
        },
        {
          id: 'left1_eye_clip',
          startPos: [-0.65, -1.83, -72.6], endPos: [-0.45, -1.83, -76.6],
          startLook: [-2.75, -3.10, -75.0], endLook: [-2.85, -3.08, -75.35],
          fov: 52,
        },
      ];
      for (const spec of clipSpecs) {
        const tmpFrames = `/dev/shm/r64b_${label}_${spec.id}`;
        rmSync(tmpFrames, { recursive: true, force: true });
        mkdirSync(tmpFrames, { recursive: true });
        const frameMs = [];
        for (let i = 0; i < nFrames; i++) {
          const t = i / (nFrames - 1);
          const pos = [lerp(spec.startPos[0], spec.endPos[0], t), -1.83, lerp(spec.startPos[2], spec.endPos[2], t)];
          const look = [lerp(spec.startLook[0], spec.endLook[0], t), lerp(spec.startLook[1], spec.endLook[1], t), lerp(spec.startLook[2], spec.endLook[2], t)];
          await sClip.call('setCamera', pos, look, spec.fov);
          const td = performance.now();
          await sClip.call('draw');
          frameMs.push(+(performance.now() - td).toFixed(1));
          const px = await sClip.pixels();
          writePng(join(tmpFrames, `f_${String(i).padStart(3, '0')}.png`), px);
        }
        const mp4Path = join(outDir, `${spec.id}.mp4`);
        execFileSync('ffmpeg', [
          '-y', '-framerate', String(fps),
          '-i', join(tmpFrames, 'f_%03d.png'),
          '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-an',
          mp4Path,
        ], { stdio: 'ignore' });
        rmSync(tmpFrames, { recursive: true, force: true });
        manifest.clips[spec.id] = { width: clipW, height: clipH, fps, frames: nFrames, drawMsMedian: [...frameMs].sort((a,b)=>a-b)[Math.floor(nFrames/2)] };
        console.log(`[${label}] clip ${spec.id}.mp4 done (${nFrames} frames @ ${fps} fps)`);
      }
      manifest.errors.push(...sClip.errors);
    } finally {
      await sClip.close();
    }
  }
} finally {
  await server.close();
}

writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

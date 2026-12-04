// npm run budget -- [--fresh] [--view heavy-test.fixed]
// Measures seconds a frame at each tier at formats.preview, at formats.sceneStill and at 3840x2160, and the load time.
// Works out the whole-film preview and the final render of film.maxSeconds at film.fps from those measures.
// Every number says whether it was MEASURED or WORKED OUT. Works in chunks that can be picked up again, with a log.
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { openSession, args, nowS } from './lib/session.mjs';
import { baseRecord, writeJson, OUT, sha256, codeHash, checkDisk } from './lib/record.mjs';
import { loadConfig } from './lib/config.mjs';
import { openJob } from './lib/chunks.mjs';

const a = args();
const config = loadConfig({ quiet: true });
const view = a.view || 'heavy-test.fixed';
const scene = a.scene || (/^heavy-test\./.test(view) ? 'heavy-test' : 'blockout');
const dir = join(OUT, 'budget'); mkdirSync(dir, { recursive: true });
const FINAL = { width: 3840, height: 2160 }; // film.finalResolution reads "4K only": 3840x2160 (formats.note)
const sizes = [{ name: 'formats.preview', ...config.formats.preview }, { name: 'formats.sceneStill', ...config.formats.sceneStill }, { name: 'final 3840x2160', ...FINAL }];
const tiers = ['rough', 'preview', 'film'];
const LIMIT_S = 600; // a frame worked out to take longer than about 10 minutes is not drawn: it stays worked out
const code = codeHash();
const key = sha256(JSON.stringify({ code, view, sizes, seed: config.seed }));
const job = openJob({ file: join(dir, 'progress.json'), log: join(dir, 'budget.log'), key, stepMinutes: config.work.stepMinutes, fresh: !!a.fresh });
const px = (s) => s.width * s.height;
const r2 = (v) => Math.round(v * 100) / 100;

const measures = {}; // measures[tier][sizeName]
for (const tier of tiers) {
  measures[tier] = {};
  for (const size of sizes) {
    const name = `${tier}.${size.width}x${size.height}`;
    // what the smaller sizes of this tier say this one will take: seconds = fixed + perPixel * pixels
    const got = Object.values(measures[tier]).filter((m) => m.measured);
    let guess = 20;
    if (got.length >= 2) { const [p, q] = got.slice(-2); const per = (q.secondsPerFrame - p.secondsPerFrame) / (q.pixels - p.pixels); guess = q.secondsPerFrame + per * (px(size) - q.pixels); }
    else if (got.length === 1) guess = got[0].secondsPerFrame * (px(size) / got[0].pixels);
    if (guess > LIMIT_S) { measures[tier][size.name] = { tier, size: `${size.width}x${size.height}`, pixels: px(size), measured: false, how: 'WORKED OUT', secondsPerFrame: r2(guess), from: `a straight line through the two measured sizes of the ${tier} tier below it; not drawn, because it is worked out to take longer than ${LIMIT_S} s` }; continue; }
    const once = guess > 60; // a long frame is drawn once; a short one twice, and the second draw is the measure
    const u = await job.unit(name, guess * (once ? 1.1 : 2.2) + 8, async () => {
      const s = await openSession({ tier, scene, width: size.width, height: size.height, quiet: true, code });
      try {
        const t0 = nowS(); const first = await s.call('still', view); const t1 = nowS(); const second = once ? first : await s.call('still', view); const t2 = nowS();
        const info = await s.call('info');
        return { loadSeconds: r2(s.loadSeconds), drawnOnce: once, firstFrameSeconds: r2(t1 - t0), secondFrameSeconds: once ? null : r2(t2 - t1), samples: first.samples, drawCalls: first.drawCalls, drawCallsASample: first.drawCallsASample, trianglesASample: first.trianglesASample, samePixelsBothDraws: first.sha256 === second.sha256, pixelsSha256: first.sha256, offOriginRequests: s.offOriginRequests, glRenderer: info.gl.renderer, extensionsUsed: info.extensionsUsed, sceneStats: info.scene.stats, browser: s.chromium.version };
      } finally { await s.close(); }
    });
    if (!u) continue;
    measures[tier][size.name] = { tier, size: `${size.width}x${size.height}`, pixels: px(size), measured: true, how: 'MEASURED', secondsPerFrame: u.drawnOnce ? u.firstFrameSeconds : u.secondFrameSeconds, firstFrameSeconds: u.firstFrameSeconds, loadSeconds: u.loadSeconds, samples: u.samples, drawCallsWholeFrame: u.drawCalls, drawCallsASample: u.drawCallsASample, trianglesASample: u.trianglesASample, samePixelsBothDraws: u.drawnOnce ? null : u.samePixelsBothDraws, pixelsSha256: u.pixelsSha256, what: u.drawnOnce ? 'one draw of the view on a fresh load (a long frame is drawn once; it includes compiling shaders, reading the pixels back and hashing them in the page)' : 'the second of two draws of the view on one load (the first also compiles shaders); it includes reading the pixels back and hashing them in the page' };
  }
}

const frames = config.film.maxSeconds * config.film.fps;
const n = config.work.renderProcessesPerMachine;
const est = (m, label) => m ? {
  how: m.measured ? 'WORKED OUT from a MEASURED frame time' : 'WORKED OUT from a WORKED OUT frame time',
  what: label, frames, framesFrom: `film.maxSeconds (${config.film.maxSeconds}) x film.fps (${config.film.fps})`, secondsPerFrame: m.secondsPerFrame,
  hoursOneProcess: r2((frames * m.secondsPerFrame) / 3600),
  hoursIfProcessesScaled: r2((frames * m.secondsPerFrame) / 3600 / n),
  processesNote: `work.renderProcessesPerMachine is ${n}. Whether ${n} processes on this machine halve the time is UNKNOWN: software drawing already uses the processors, and it was not measured here.`,
  caution: 'The frame time is the heavy test scene from its one fixed view with all sixteen fires lit. The real film is other scenes; this is a planning number, not a promise.',
} : null;
const u = job.all();
const loads = Object.entries(u).map(([k, v]) => ({ unit: k, loadSeconds: v.loadSeconds }));
const any = Object.values(u)[0];
const report = baseRecord({
  what: 'npm run budget', codeHash: code, commandLine: 'npm run budget' + (process.argv.length > 2 ? ' -- ' + process.argv.slice(2).join(' ') : ''),
  view, seed: config.seed, preset: 'heavy-test', finished: !job.stopped,
  drawing: any ? { glRenderer: any.glRenderer, browser: any.browser, extensionsUsed: any.extensionsUsed, offOriginRequests: any.offOriginRequests } : null,
  disk: checkDisk(config, 0),
  secondsPerFrame: measures,
  loadSeconds: { how: 'MEASURED', what: 'from asking for the page (capture mode, built site, local server) to __DTE__.ready, by tier and size; it includes painting the test textures by code', byUnit: loads },
  estimates: {
    wholeFilmPreview: est(measures.preview?.['formats.preview'], 'the whole film at the preview tier at formats.preview'),
    finalRender: est(measures.film?.['final 3840x2160'], 'the final render at the film tier at 3840x2160'),
  },
  sceneStats: any ? any.sceneStats : null,
  roughBudgets: { from: 'budgets.rough', limits: config.budgets.rough, measuredAtRough: u[`rough.${config.formats.preview.width}x${config.formats.preview.height}`] ? { drawCallsASample: u[`rough.${config.formats.preview.width}x${config.formats.preview.height}`].drawCallsASample, drawCallsWholeFrame: u[`rough.${config.formats.preview.width}x${config.formats.preview.height}`].drawCalls, trianglesASample: u[`rough.${config.formats.preview.width}x${config.formats.preview.height}`].trianglesASample, textureMb: u[`rough.${config.formats.preview.width}x${config.formats.preview.height}`].sceneStats.textureMb } : null, note: 'The heavy test scene is not the world and nothing in it ships; these say how it sits against the live limits of the rough tier.' },
});
writeJson(join(dir, 'budget.json'), report);
for (const t of tiers) for (const s of sizes) { const m = measures[t][s.name]; if (m) console.log(`${t.padEnd(8)} ${m.size.padEnd(10)} ${String(m.secondsPerFrame).padStart(8)} s a frame  ${m.how}`); }
if (report.estimates.wholeFilmPreview) console.log(`whole-film preview: ${report.estimates.wholeFilmPreview.hoursOneProcess} h in one process (WORKED OUT)`);
if (report.estimates.finalRender) console.log(`final render: ${report.estimates.finalRender.hoursOneProcess} h in one process (WORKED OUT)`);
job.say(job.stopped ? 'NOT FINISHED: run the same command again to go on from where it stopped' : 'budget finished');
console.log(`code ${code}`);
console.log(join(dir, 'budget.json'));
if (job.stopped) process.exitCode = 3;

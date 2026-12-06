import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist } from '../../../tools/lib/serve.mjs';
import { loadConfig } from '../../../tools/lib/config.mjs';
import { codeHash } from '../../../tools/lib/record.mjs';
import { writePng } from '../../../tools/lib/session.mjs';

const root = process.cwd();
const outDir = resolve(root, 'out/work/treasury_figure_r16/renders');
mkdirSync(outDir, { recursive: true });

const config = loadConfig({ quiet: true });
const code = codeHash();
const server = await serveDist({ ensureFresh: false, code });

const TICKS = [
  { key: '00_neg_pre',    tick: 9160,  note: 'Negative control: 5 ticks before first visible tick (9165)' },
  { key: '01_doorway',    tick: 9236,  note: 'Normal production doorway frame (peak doorway visibility)' },
  { key: '02_entry',      tick: 9296,  note: 'Uncut eye-level entry frame (absolute peak visibility)' },
  { key: '03_neg_chest',  tick: 9461,  note: 'Negative control: real chest pry (pry_treasury_chest)' },
  { key: '04_neg_return', tick: 10150, note: 'Negative control: return pass toward carved wall' },
];

const GLBS = {
  installed_play: '/tmp/r16_audit/installed_treasury_fallen_figure_rough.glb',
  r14_play:       resolve(root, 'out/work/treasury_figure_r14/trials/treasury_fallen_figure_r14_rough_13k.glb'),
  installed_film: '/tmp/r16_audit/installed_treasury_fallen_figure.glb',
  r14_film:       resolve(root, 'out/work/treasury_figure_r14/trials/treasury_fallen_figure_r14_film.glb'),
};

async function runOne(label, tier, glbPath) {
  const b = await launch({ width: 1280, height: 720 });
  const records = [];
  try {
    const glbBuf = readFileSync(glbPath);
    const routePattern = tier === 'rough'
      ? '**/assets/pillars_treasury/treasury_fallen_figure_rough.glb'
      : '**/assets/pillars_treasury/treasury_fallen_figure.glb';
    await b.page.route(routePattern, async (route) => {
      await route.fulfill({ status: 200, contentType: 'model/gltf-binary', body: glbBuf });
    });

    const url = `${server.url}?mode=capture&tier=${tier}&scene=blockout&seed=${config.seed}`;
    await b.page.goto(url);
    await b.page.evaluate(() => window.__DTE__.ready);
    await b.page.evaluate(() => window.__DTE__.setFormat(1280, 720));
    await b.page.evaluate(() => window.__DTE__.setHandsMounted(true));

    let curTick = 0;
    for (const item of TICKS) {
      const delta = item.tick - curTick;
      if (delta > 0) curTick = await b.page.evaluate((n) => window.__DTE__.step(n), delta);
      const drawRes = await b.page.evaluate(() => window.__DTE__.draw());
      const st = await b.page.evaluate(() => window.__DTE__.state());
      const chunk = 6 * 1024 * 1024;
      let from = 0, length = Infinity, w = 0, h = 0;
      const parts = [];
      while (from < length) {
        const r = await b.page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]);
        length = r.length; w = r.width; h = r.height;
        parts.push(Buffer.from(r.base64, 'base64'));
        from = r.to;
      }
      const pngPath = join(outDir, `${label}-${item.key}.png`);
      const written = writePng(pngPath, { width: w, height: h, data: Buffer.concat(parts) });
      records.push({
        key: item.key,
        note: item.note,
        tier,
        tick: st.tick,
        areaId: st.areaId,
        stateId: st.stateId,
        cameraPos: [st.walker.x, st.walker.eyeY, st.walker.z],
        cameraRotYXZ: [st.walker.pitch, st.walker.yaw, 0],
        chestOpen: st.mechanisms.treasuryChestOpened,
        jewelTaken: st.mechanisms.treasuryJewelTaken,
        wallBrushed: st.mechanisms.treasuryWallBrushed,
        torchLit: st.tools.inventory.torch.lit,
        torchLoc: st.tools.inventory.torch.location,
        drawCalls: drawRes?.calls ?? null,
        drawTris: drawRes?.triangles ?? null,
        file: pngPath,
        bytes: written.bytes,
        fileSha256: written.fileSha256,
        pixelsSha256: written.pixelsSha256,
      });
    }
  } finally {
    await b.browser.close();
  }
  return records;
}

try {
  const manifest = {
    seed: config.seed,
    firstVisibleTick: 9165,
    lastVisibleTick: 9355,
    installed_play: await runOne('installed_play', 'rough', GLBS.installed_play),
    r14_play:       await runOne('r14_play',       'rough', GLBS.r14_play),
    installed_film: await runOne('installed_film', 'film',  GLBS.installed_film),
    r14_film:       await runOne('r14_film',       'film',  GLBS.r14_film),
  };
  writeFileSync(join(outDir, 'r16_prod_walk_manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log('Captured all 4 runs (20 frames at 1280x720).');
} finally {
  await server.close();
}

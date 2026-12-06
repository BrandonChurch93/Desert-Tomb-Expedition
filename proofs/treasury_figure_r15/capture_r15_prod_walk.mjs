import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist, ensureBuilt } from '../../../tools/lib/serve.mjs';
import { loadConfig } from '../../../tools/lib/config.mjs';
import { codeHash } from '../../../tools/lib/record.mjs';
import { writePng } from '../../../tools/lib/session.mjs';

const root = process.cwd();
const outDir = resolve(root, 'out/work/treasury_figure_r15/prod_walk');
mkdirSync(outDir, { recursive: true });

const variantArg = process.argv[2] || 'both';
const customGlb = process.argv[3] || '';
const customName = process.argv[4] || 'r15_hem';

const config = loadConfig({ quiet: true });
const code = codeHash();
ensureBuilt(code, { quiet: true });
const server = await serveDist({ ensureFresh: false, code });

const TICKS = [
  { key: '00_doorway',     tick: 9242,  note: 'Doorway threshold into treasury' },
  { key: '01_just_in',     tick: 9260,  note: 'Just inside doorway, full figure + hem visible' },
  { key: '01_enter',       tick: 9280,  note: 'Entering treasury from doorway' },
  { key: '02_approach',    tick: 9340,  note: 'Walking past figure toward hero chest' },
  { key: '03_chest_pry',   tick: 9461,  note: 'Real chest interaction: pry_treasury_chest' },
  { key: '04_chest_jewel', tick: 9762,  note: 'Real chest interaction: take_treasury_jewel' },
  { key: '05_pass_return', tick: 10150, note: 'Turning NW past figure toward carved wall' },
  { key: '06_pass_close',  tick: 10190, note: 'Passing close to figure toward carved wall' },
  { key: '07_exit',        tick: 10660, note: 'Exiting treasury back toward doorway' },
];

async function runVariant(name, glbOverridePath) {
  const b = await launch({ width: 960, height: 540 });
  const records = [];
  try {
    if (glbOverridePath) {
      const glbBuf = readFileSync(resolve(root, glbOverridePath));
      await b.page.route('**/assets/pillars_treasury/treasury_fallen_figure_rough.glb', async (route) => {
        await route.fulfill({ status: 200, contentType: 'model/gltf-binary', body: glbBuf });
      });
    }
    const url = `${server.url}?mode=capture&tier=rough&scene=blockout&seed=${config.seed}`;
    await b.page.goto(url);
    await b.page.evaluate(() => window.__DTE__.ready);
    await b.page.evaluate(() => window.__DTE__.setFormat(960, 540));
    await b.page.evaluate(() => window.__DTE__.setHandsMounted(true));

    let curTick = 0;
    for (const item of TICKS) {
      const delta = item.tick - curTick;
      if (delta > 0) {
        curTick = await b.page.evaluate((n) => window.__DTE__.step(n), delta);
      }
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
      const pngPath = join(outDir, `${name}-${item.key}.png`);
      const written = writePng(pngPath, { width: w, height: h, data: Buffer.concat(parts) });
      records.push({
        key: item.key,
        note: item.note,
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
  const manifestPath = join(outDir, 'prod_walk_manifest.json');
  let manifest = {};
  try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')); } catch {}
  if (variantArg === 'both' || variantArg === 'installed') {
    manifest.installed = await runVariant('installed', null);
  }
  if (variantArg === 'both' || variantArg === 'r14') {
    manifest.r14 = await runVariant('r14', 'out/work/treasury_figure_r14/trials/treasury_fallen_figure_r14_rough_13k.glb');
  }
  if (variantArg === 'custom' && customGlb) {
    manifest[customName] = await runVariant(customName, customGlb);
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Captured variants:', Object.keys(manifest));
} finally {
  await server.close();
}

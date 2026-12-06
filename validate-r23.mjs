import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://127.0.0.1:4181/?mode=live&tier=high&stats=0';
const outDir = process.argv[3] || '/home/user/workspace/repo/out/work/r23/run_r22';
const iwerPath = '/tmp/iwer-pkg/node_modules/iwer/build/iwer.min.js';

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const iwerSource = fs.readFileSync(iwerPath, 'utf8');

async function launchPage() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await context.newPage();

  // Inject read-only scene-graph observer into interface.ts without touching repo files
  await page.route('**/src/capture/interface.ts*', async (route) => {
    const resp = await route.fetch();
    let body = await resp.text();
    const hook = `
    r23Probe: () => {
      const e = engine;
      const b = e.blockout;
      const hp = b?.handsPair;
      const tm = b?.toolMeshes;
      const tl = b?.torchAsset?.light;
      const sl = e.carriedTorchLight;
      const countLights = () => {
        let total = 0, active = 0;
        e.scene?.traverse((o) => {
          if (o && o.isPointLight) {
            total++;
            if (o.visible && o.intensity > 0) active++;
          }
        });
        return { total, active };
      };
      return {
        mode: e.mode,
        inSession: e.inSession,
        xrPresenting: Boolean(e.renderer?.xr?.isPresenting),
        carriedTorchActive: e.carriedTorchActive,
        mountedToolsInHands: e.mountedToolsInHands,
        hands: hp ? {
          rootVisible: hp.root.visible,
          leftVisible: hp.left.root.visible,
          rightVisible: hp.right.root.visible,
          leftChildren: hp.left.toolMount.children.length,
          rightChildren: hp.right.toolMount.children.length,
        } : null,
        parents: tm ? {
          torch: tm.get('torch')?.parent?.name ?? null,
          torchVisible: tm.get('torch')?.visible ?? null,
          prybar: tm.get('prybar')?.parent?.name ?? null,
          prybarVisible: tm.get('prybar')?.visible ?? null,
        } : null,
        lights: {
          torchAssetLight: tl ? { visible: tl.visible, intensity: Number(tl.intensity.toFixed(3)) } : null,
          standInCarriedLight: sl ? { visible: sl.visible, intensity: Number(sl.intensity.toFixed(3)) } : null,
          scenePointLights: countLights(),
        },
      };
    },`;
    body = body.replace('info: () => engine.info(),', `info: () => engine.info(),\n${hook}`);
    await route.fulfill({ response: resp, body });
  });

  // Inject official iwer 2.9.2 metaQuest3 headset emulator runtime (same as tools/lib/emulator.mjs)
  await page.addInitScript({
    content: `${iwerSource}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); d.installRuntime({ forceInstall: true }); window.__EMU__ = d; })();`,
  });

  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => Boolean(window.__DTE__ && window.__DTE__.ready), null, { timeout: 60000 });
  await page.evaluate(() => window.__DTE__.ready);

  const waitRaf = async (n = 1) => {
    await page.evaluate(async (c) => { for (let i = 0; i < c; i++) await new Promise((r) => requestAnimationFrame(r)); }, n);
  };
  await waitRaf(4);
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('div, p, span')) {
      const t = (el.textContent || '').trim();
      if (t.includes('Desert Tomb Expedition')) el.style.display = 'none';
    }
  });

  const getState = () => page.evaluate(() => window.__DTE__.state());
  const probe = () => page.evaluate(() => window.__DTE__.r23Probe());
  const pressNative = async (code) => {
    await page.keyboard.down(code); await waitRaf(1);
    await page.keyboard.up(code); await waitRaf(1);
  };
  const walkTo = async (tx, tz, stopDist = 1.25, maxSteps = 38) => {
    for (let step = 0; step < maxSteps; step++) {
      const w = (await getState()).walker;
      const dx = tx - w.x, dz = tz - w.z;
      if (Math.hypot(dx, dz) <= stopDist) break;
      const desiredYaw = Math.atan2(-dx, -dz);
      let diff = desiredYaw - w.yaw;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      const turnKey = diff > 0.12 ? 'ArrowLeft' : diff < -0.12 ? 'ArrowRight' : null;
      const moveKey = Math.abs(diff) < 0.65 ? 'KeyW' : null;
      if (turnKey) await page.keyboard.down(turnKey);
      if (moveKey) await page.keyboard.down(moveKey);
      await waitRaf(1);
      if (moveKey) await page.keyboard.up(moveKey);
      if (turnKey) await page.keyboard.up(turnKey);
    }
  };
  const snap = async (name) => {
    await page.screenshot({ path: path.join(outDir, name), type: 'png' });
    const st = await getState();
    const p = await probe();
    return {
      name,
      tick: st.tick,
      inv: {
        torch: { loc: st.tools?.inventory?.torch?.location, lit: st.tools?.inventory?.torch?.lit },
        prybar: { loc: st.tools?.inventory?.prybar?.location },
      },
      probe: p,
    };
  };

  return { browser, page, errors, waitRaf, getState, probe, pressNative, walkTo, snap };
}

const results = { url, transition1: {}, transition2: {}, errors: [] };

// ---- TRANSITION 1: Live single tool (torch only) -> film/capture ----
{
  const ctx = await launchPage();
  await ctx.walkTo(23.05, 54.95, 1.25, 35);
  await ctx.pressNative('KeyE'); // torch only
  await ctx.waitRaf(2);
  results.transition1.live_single_tool = await ctx.snap('t1_01_live_single_tool.png');

  // Film/capture path A: still('hands.test') (calls mountToolsInHands)
  await ctx.page.evaluate(() => window.__DTE__.still('hands.test'));
  await ctx.waitRaf(2);
  results.transition1.film_hands_test = await ctx.snap('t1_02_film_hands_test.png');

  // Film/capture path B: startPerformerClip('human-motion', 42, 4)
  await ctx.page.evaluate(() => {
    window.__DTE__.startPerformerClip('human-motion', 42, 4);
    window.__DTE__.stepPerformerClip(60);
  });
  await ctx.waitRaf(2);
  results.transition1.film_performer_clip = await ctx.snap('t1_03_film_performer_clip.png');

  results.errors.push(...ctx.errors.map((e) => `t1: ${e}`));
  await ctx.browser.close();
}

// ---- TRANSITION 2: Live lit torch -> headset emulator (iwer 2.9.2 metaQuest3) -> back to desktop ----
{
  const ctx = await launchPage();
  await ctx.walkTo(23.05, 54.95, 1.25, 35);
  await ctx.pressNative('KeyE'); // torch
  await ctx.walkTo(24.36, 52.154, 1.9, 40);
  for (let i = 0; i < 4; i++) {
    const inv = (await ctx.getState()).tools?.inventory;
    if (inv?.torch?.lit) break;
    await ctx.pressNative('KeyE');
  }
  await ctx.waitRaf(3);
  results.transition2.live_lit_torch = await ctx.snap('t2_01_live_lit_torch.png');

  // Enter headset emulator via real #xr-enter button (no engine.reset, preserves live lit torch!)
  await ctx.page.waitForSelector('#xr-enter', { timeout: 15000 });
  await ctx.page.click('#xr-enter');
  await ctx.page.waitForFunction(() => {
    const r = window.__DTE__.sessionReport();
    return r && r.presenting && r.frames >= 2;
  }, null, { timeout: 30000 });
  const emuReport = await ctx.page.evaluate(() => window.__DTE__.sessionReport());
  results.transition2.emulator_in_session = {
    ...(await ctx.snap('t2_02_emulator_in_session.png')),
    sessionReport: {
      inSession: emuReport.inSession,
      presenting: emuReport.presenting,
      eyes: emuReport.eyes,
      frames: emuReport.frames,
    },
  };

  // Exit headset emulator back to desktop via #xr-enter
  await ctx.page.evaluate(() => document.getElementById('xr-enter')?.click());
  await ctx.page.waitForFunction(() => !window.__DTE__.sessionReport().presenting, null, { timeout: 30000 });
  await ctx.waitRaf(3);
  results.transition2.back_to_desktop = await ctx.snap('t2_03_back_to_desktop.png');

  results.errors.push(...ctx.errors.map((e) => `t2: ${e}`));
  await ctx.browser.close();
}

fs.writeFileSync(path.join(outDir, 'validation.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify({
  errorsCount: results.errors.length,
  t1: Object.fromEntries(Object.entries(results.transition1).map(([k, v]) => [k, { hands: v.probe?.hands, parents: v.probe?.parents, lights: v.probe?.lights }])),
  t2: Object.fromEntries(Object.entries(results.transition2).map(([k, v]) => [k, { inSession: v.probe?.inSession, carriedActive: v.probe?.carriedTorchActive, hands: v.probe?.hands, parents: v.probe?.parents, lights: v.probe?.lights }])),
}, null, 2));

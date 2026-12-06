import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire('/tmp/plinth-key-wt/package.json');
const { chromium } = require('playwright');

const OUT_DIR = process.argv[2] || '/home/user/workspace/repo/out/work/r24/baseline_r22';
const PORT = Number(process.argv[3] || 5178);
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

function startVite() {
  return new Promise((resolve, reject) => {
    const proc = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
      cwd: '/tmp/plinth-key-wt',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let ready = false;
    const onData = (buf) => {
      const s = buf.toString();
      if (!ready && s.includes(`127.0.0.1:${PORT}`)) {
        ready = true;
        resolve(proc);
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => {
      if (!ready) reject(new Error(`vite exited early with ${code}`));
    });
    setTimeout(() => !ready && reject(new Error('vite timeout')), 25000);
  });
}

const vite = await startVite();
const errors = [];

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
});

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.route('**/src/capture/interface.ts*', async (route) => {
    const resp = await route.fetch();
    let body = await resp.text();
    const hook = `
    r24Probe: () => {
      const e = engine;
      const b = e.blockout;
      const hp = b?.handsPair;
      const prybar = b?.toolMeshes?.get?.('prybar');
      if (!hp || !prybar) return { ready: false };
      hp.root.updateMatrixWorld(true);
      prybar.updateMatrixWorld(true);
      const Vec3 = e.camera.position.constructor;
      const bones = {};
      hp.right.root.traverse((o) => {
        if (o && (o.isBone || o.type === 'Bone')) {
          const p = o.getWorldPosition(new Vec3());
          bones[o.name] = [p.x, p.y, p.z];
        }
      });
      const invPry = prybar.matrixWorld.clone().invert();
      const bonesInPrybarLocalMm = {};
      for (const [k, pt] of Object.entries(bones)) {
        if (/(wrist|hand|index|middle|ring|pinky|thumb)/i.test(k)) {
          const lv = new Vec3(pt[0], pt[1], pt[2]).applyMatrix4(invPry);
          const radial = Math.hypot(lv.x, lv.z);
          bonesInPrybarLocalMm[k] = [
            +(lv.x * 1000).toFixed(1),
            +(lv.y * 1000).toFixed(1),
            +(lv.z * 1000).toFixed(1),
            +(radial * 1000).toFixed(1),
          ];
        }
      }
      const meshes = [];
      prybar.traverse((o) => {
        if (o.isMesh && o.visible && o.geometry?.attributes?.position) {
          const pos = o.geometry.attributes.position;
          let minY = Infinity, maxY = -Infinity, sumR = 0, cntR = 0;
          const v = new Vec3();
          for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 400))) {
            v.fromBufferAttribute(pos, i);
            if (v.y < minY) minY = v.y;
            if (v.y > maxY) maxY = v.y;
            if (v.y > -0.07 && v.y < 0.07) {
              sumR += Math.hypot(v.x, v.z);
              cntR++;
            }
          }
          meshes.push({
            name: o.name,
            localYRangeMm: [+(minY * 1000).toFixed(1), +(maxY * 1000).toFixed(1)],
            meanRadiusAtGripMm: cntR ? +((sumR / cntR) * 1000).toFixed(1) : null,
          });
        }
      });
      return {
        ready: true,
        boneCount: Object.keys(bones).length,
        walkerYawRad: +(e.walkSim?.state?.walker?.yaw ?? 0).toFixed(4),
        prybarParent: prybar.parent?.name ?? null,
        prybarLocalPos: [prybar.position.x, prybar.position.y, prybar.position.z].map((n) => +n.toFixed(4)),
        prybarLocalRot: [prybar.rotation.x, prybar.rotation.y, prybar.rotation.z].map((n) => +n.toFixed(4)),
        meshes,
        bonesInPrybarLocalMm,
      };
    },`;
    body = body.replace('info: () => engine.info(),', `info: () => engine.info(),\n${hook}`);
    await route.fulfill({ response: resp, body });
  });

  await page.goto(`http://127.0.0.1:${PORT}/?mode=live&tier=high&stats=0`, { waitUntil: 'domcontentloaded', timeout: 60000 });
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
  const probe = () => page.evaluate(() => window.__DTE__.r24Probe());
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

  // Exact same genuine camp pickup path as R23
  await walkTo(23.05, 54.95, 1.25, 35);
  await pressNative('KeyE'); // torch
  await walkTo(24.36, 52.154, 1.9, 40);
  for (let i = 0; i < 4; i++) {
    const inv = (await getState()).tools?.inventory;
    if (inv?.torch?.lit && inv?.prybar?.location === 'main_hand') break;
    await pressNative('KeyE');
  }
  await waitRaf(4);

  const rest = await probe();
  await page.screenshot({ path: path.join(OUT_DIR, '01_rest_whole_frame.png') });

  // Genuine turn left via ArrowLeft
  await page.keyboard.down('ArrowLeft');
  await waitRaf(6);
  const midTurn = await probe();
  await page.screenshot({ path: path.join(OUT_DIR, '02_mid_turn_left_whole_frame.png') });
  await waitRaf(6);
  await page.keyboard.up('ArrowLeft');
  await waitRaf(3);
  const afterTurn = await probe();
  await page.screenshot({ path: path.join(OUT_DIR, '03_after_turn_left_whole_frame.png') });

  const out = { errors, rest, midTurn: { walkerYawRad: midTurn.walkerYawRad, prybarParent: midTurn.prybarParent, prybarLocalPos: midTurn.prybarLocalPos, prybarLocalRot: midTurn.prybarLocalRot }, afterTurn: { walkerYawRad: afterTurn.walkerYawRad, prybarParent: afterTurn.prybarParent, prybarLocalPos: afterTurn.prybarLocalPos, prybarLocalRot: afterTurn.prybarLocalRot } };
  fs.writeFileSync(path.join(OUT_DIR, 'measurement.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify(out, null, 2));
} finally {
  await browser.close();
  vite.kill('SIGTERM');
}

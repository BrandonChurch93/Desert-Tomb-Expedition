import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire('/tmp/plinth-key-wt/package.json');
const { chromium } = require('playwright');

const OUT_DIR = process.argv[2] || '/home/user/workspace/repo/out/work/r25/run_r24';
const PORT = Number(process.argv[3] || 5185);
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
    r25SurfaceProbe: () => {
      const e = engine;
      const b = e.blockout;
      const hp = b?.handsPair;
      const prybar = b?.toolMeshes?.get?.('prybar');
      const torch = b?.toolMeshes?.get?.('torch');
      if (!hp || !prybar) return { ready: false };
      hp.root.updateMatrixWorld(true);
      prybar.updateMatrixWorld(true);
      if (torch) torch.updateMatrixWorld(true);

      const Vec3 = e.camera.position.constructor;
      const invPry = prybar.matrixWorld.clone().invert();

      // 1. Sample ACTUAL cord-wrap surface geometry from visible prybar mesh(es) in prybar-local space.
      // Build a polar surface lookup R_cord(yBin, thetaBin) AND keep raw cord vertices for exact nearest-vertex distance.
      const cordVerts = []; // [x, y, z] in prybar-local meters (y in [-0.095, 0.095] covers the cord wrap)
      let cordMinY = Infinity, cordMaxY = -Infinity, cordMinR = Infinity, cordMaxR = -Infinity;
      const tmp = new Vec3();
      prybar.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
        o.updateMatrixWorld(true);
        const toPry = invPry.clone().multiply(o.matrixWorld);
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          tmp.fromBufferAttribute(pos, i).applyMatrix4(toPry);
          if (tmp.y >= -0.095 && tmp.y <= 0.095) {
            const r = Math.hypot(tmp.x, tmp.z);
            if (r > 0.008 && r < 0.024) {
              cordVerts.push(tmp.x, tmp.y, tmp.z);
              if (tmp.y < cordMinY) cordMinY = tmp.y;
              if (tmp.y > cordMaxY) cordMaxY = tmp.y;
              if (r < cordMinR) cordMinR = r;
              if (r > cordMaxR) cordMaxR = r;
            }
          }
        }
      });

      // Build 32 y-bins x 36 theta-bins max-radius map of the actual prybar shaft/cord surface
      const NY = 32, NT = 36;
      const rGrid = new Float32Array(NY * NT);
      for (let i = 0; i < cordVerts.length; i += 3) {
        const vx = cordVerts[i], vy = cordVerts[i + 1], vz = cordVerts[i + 2];
        const r = Math.hypot(vx, vz);
        const yb = Math.max(0, Math.min(NY - 1, Math.floor(((vy + 0.095) / 0.19) * NY)));
        let th = Math.atan2(vz, vx);
        if (th < 0) th += Math.PI * 2;
        const tb = Math.max(0, Math.min(NT - 1, Math.floor((th / (Math.PI * 2)) * NT)));
        const idx = yb * NT + tb;
        if (r > rGrid[idx]) rGrid[idx] = r;
      }
      // Fill any empty bins with nearest populated neighbor in theta
      const meanR = (cordMinR + cordMaxR) * 0.5;
      for (let yb = 0; yb < NY; yb++) {
        for (let tb = 0; tb < NT; tb++) {
          const idx = yb * NT + tb;
          if (rGrid[idx] === 0) {
            let found = 0;
            for (let d = 1; d < NT; d++) {
              const a = rGrid[yb * NT + ((tb + d) % NT)];
              const c = rGrid[yb * NT + ((tb - d + NT) % NT)];
              if (a > 0 || c > 0) { found = Math.max(a, c); break; }
            }
            rGrid[idx] = found || meanR;
          }
        }
      }

      // 2. Deform EVERY vertex of right-hand SkinnedMesh(es) via applyBoneTransform(i, v)
      // Classify each vertex by dominant bone weight into: thumb, index, middle, ring, pinky, palm
      const regions = {};
      const initRegion = () => ({
        vertCount: 0,
        minClearanceMm: Infinity,
        maxPenetrationMm: 0,
        intersectVerts: 0,
        within2mmVerts: 0,
        closestPtPryMm: null,
        deepestPtPryMm: null,
      });
      const classifyBone = (name) => {
        const n = (name || '').toLowerCase();
        if (n.includes('thumb')) return 'thumb';
        if (n.includes('index')) return 'index';
        if (n.includes('middle')) return 'middle';
        if (n.includes('ring')) return 'ring';
        if (n.includes('pinky')) return 'pinky';
        if (n.includes('hand') || n.includes('metacarpal')) return 'palm';
        return 'other';
      };

      const skinnedMeshes = [];
      hp.right.root.traverse((o) => {
        if (!o.isSkinnedMesh || !o.visible || !o.geometry?.attributes?.position) return;
        const nameLower = (o.name || '').toLowerCase();
        if (nameLower.includes('cuff') || nameLower.includes('sleeve')) return;
        o.updateMatrixWorld(true);
        o.skeleton.update();
        const pos = o.geometry.attributes.position;
        const sIdx = o.geometry.attributes.skinIndex;
        const sWgt = o.geometry.attributes.skinWeight;
        const bones = o.skeleton.bones;
        const toPry = invPry.clone().multiply(o.matrixWorld);
        skinnedMeshes.push({ name: o.name, vertCount: pos.count, boneCount: bones.length });

        const v = new Vec3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          if (typeof o.applyBoneTransform === 'function') {
            o.applyBoneTransform(i, v);
          }
          v.applyMatrix4(toPry);

          // Only evaluate vertices in the vertical span around the grip wrap [-0.085, 0.085]
          if (v.y < -0.085 || v.y > 0.085) continue;

          // Dominant bone region
          let bestB = 0, bestW = -1;
          if (sIdx && sWgt) {
            const ws = [sWgt.getX(i), sWgt.getY(i), sWgt.getZ(i), sWgt.getW(i)];
            const is = [sIdx.getX(i), sIdx.getY(i), sIdx.getZ(i), sIdx.getW(i)];
            for (let k = 0; k < 4; k++) {
              if (ws[k] > bestW) { bestW = ws[k]; bestB = is[k]; }
            }
          }
          const regName = classifyBone(bones[bestB]?.name);
          if (regName === 'other') continue;
          if (!regions[regName]) regions[regName] = initRegion();
          const R = regions[regName];
          R.vertCount++;

          const vr = Math.hypot(v.x, v.z);
          const yb = Math.max(0, Math.min(NY - 1, Math.floor(((v.y + 0.095) / 0.19) * NY)));
          let th = Math.atan2(v.z, v.x);
          if (th < 0) th += Math.PI * 2;
          const tb = Math.max(0, Math.min(NT - 1, Math.floor((th / (Math.PI * 2)) * NT)));
          const cordR = rGrid[yb * NT + tb];

          // Signed radial surface-to-surface clearance in mm:
          // > 0 means skin vertex is outside the cord surface (air gap if min > 0)
          // < 0 means skin vertex is inside the cord surface (real intersection!)
          const clearanceMm = (vr - cordR) * 1000;
          if (clearanceMm < R.minClearanceMm) {
            R.minClearanceMm = +clearanceMm.toFixed(2);
            R.closestPtPryMm = [+(v.x * 1000).toFixed(1), +(v.y * 1000).toFixed(1), +(v.z * 1000).toFixed(1)];
          }
          if (clearanceMm < 0) {
            R.intersectVerts++;
            const pen = -clearanceMm;
            if (pen > R.maxPenetrationMm) {
              R.maxPenetrationMm = +pen.toFixed(2);
              R.deepestPtPryMm = [+(v.x * 1000).toFixed(1), +(v.y * 1000).toFixed(1), +(v.z * 1000).toFixed(1)];
            }
          }
          if (clearanceMm >= -1.5 && clearanceMm <= 2.0) {
            R.within2mmVerts++;
          }
        }
      });

      const w = e.walkSim?.state?.walker;
      return {
        ready: true,
        walker: w ? { x: +w.x.toFixed(3), z: +w.z.toFixed(3), yaw: +w.yaw.toFixed(4) } : null,
        torchVisible: Boolean(torch?.visible && hp.left.root.visible && e.blockout?.torchAsset?.light?.visible),
        prybarParent: prybar.parent?.name ?? null,
        prybarLocalPos: [prybar.position.x, prybar.position.y, prybar.position.z].map((n) => +n.toFixed(4)),
        prybarLocalRot: [prybar.rotation.x, prybar.rotation.y, prybar.rotation.z].map((n) => +n.toFixed(4)),
        cordSurface: {
          sampledVerts: cordVerts.length / 3,
          yRangeMm: [+(cordMinY * 1000).toFixed(1), +(cordMaxY * 1000).toFixed(1)],
          radiusRangeMm: [+(cordMinR * 1000).toFixed(2), +(cordMaxR * 1000).toFixed(2)],
        },
        skinnedMeshes,
        regions,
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
  const probe = () => page.evaluate(() => window.__DTE__.r25SurfaceProbe());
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

  // Phase 1: Genuine desktop pickup (torch + prybar + light torch at oil lamp)
  await walkTo(23.05, 54.95, 1.25, 35);
  await pressNative('KeyE');
  await walkTo(24.36, 52.154, 1.9, 40);
  for (let i = 0; i < 4; i++) {
    const inv = (await getState()).tools?.inventory;
    if (inv?.torch?.lit && inv?.prybar?.location === 'main_hand') break;
    await pressNative('KeyE');
  }
  await waitRaf(4);
  const pickup = await probe();
  await page.screenshot({ path: path.join(OUT_DIR, '01_pickup_normal_view.png') });

  // Phase 2: Sustained carry in the expedition (turn slightly toward canyon path and walk forward ~18 frames)
  await page.keyboard.down('ArrowLeft');
  await waitRaf(4);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.down('KeyW');
  await waitRaf(16);
  const carry = await probe();
  await page.screenshot({ path: path.join(OUT_DIR, '02_sustained_carry_normal_view.png') });
  await page.keyboard.up('KeyW');

  // Phase 3: Genuine turn in the expedition (ArrowLeft sustained turn)
  await page.keyboard.down('ArrowLeft');
  await waitRaf(8);
  const turn = await probe();
  await page.screenshot({ path: path.join(OUT_DIR, '03_turn_normal_view.png') });
  await page.keyboard.up('ArrowLeft');

  const out = { errors, pickup, carry, turn };
  fs.writeFileSync(path.join(OUT_DIR, 'surface_contact.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify({
    errorsCount: errors.length,
    cordSurface: pickup.cordSurface,
    skinnedMeshes: pickup.skinnedMeshes,
    pickupRegions: pickup.regions,
    carryWalker: carry.walker,
    carryTorchVisible: carry.torchVisible,
    turnWalker: turn.walker,
    turnRegions: turn.regions,
  }, null, 2));
} finally {
  await browser.close();
  vite.kill('SIGTERM');
  process.exit(0);
}

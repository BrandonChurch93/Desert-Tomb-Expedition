import { createServer } from 'vite';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const label = process.argv[2] || 'r6';
const repoRoot = process.argv[3] || '/tmp/plinth-key-wt';
const outRoot = resolve('/home/user/workspace/repo/out/work/r7', label);
const framesDir = join(outRoot, 'motion_frames');
mkdirSync(framesDir, { recursive: true });
const showcaseConfigJson = readFileSync(resolve(repoRoot, 'config/showcase.json'), 'utf8');

const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><style>html,body,#stage{margin:0;width:960px;height:540px;overflow:hidden;background:#000;}</style></head>
<body><div id="stage"></div>
<script type="module">
import * as THREE from 'three';
import { Engine } from '/src/core/engine.ts';

const stage = document.getElementById('stage');
const config = ${showcaseConfigJson};
const engine = new Engine(config, { seed: 1, preset: 'showcase', mode: 'capture', tier: 'preview', scene: 'blockout' });
await engine.init(stage);
engine.clock.takeOver();
engine.renderer.setSize(960, 540, false);
engine.sampler.setSize(960, 540);

const b = engine.blockout;
if (b?.handsPair?.handsReady) await b.handsPair.handsReady;
if (b?.heroToolsReady) await b.heroToolsReady;
if (b?.keyroomUnit?.blenderReady) await b.keyroomUnit.blenderReady;
if (b?.mechanismsReady) await b.mechanismsReady;
if (b?.burialUnit?.chamberReady) await b.burialUnit.chamberReady;

function snapPng() {
  return engine.renderer.domElement.toDataURL('image/png').split(',')[1];
}

function measureStrawAndRim() {
  let strawTopY = -Infinity;
  let crateRimTopY = -Infinity;
  engine.scene.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const n = (o.name || '').toLowerCase();
    if (n === 'camp_open_crate_straw') {
      o.updateWorldMatrix(true, false);
      const pos = o.geometry.getAttribute('position');
      const m = o.matrixWorld.elements;
      for (let i = 0; i < pos.count; i++) {
        const wy = m[1] * pos.getX(i) + m[5] * pos.getY(i) + m[9] * pos.getZ(i) + m[13];
        if (wy > strawTopY) strawTopY = wy;
      }
    }
    if (n.includes('open crate lined with straw')) {
      o.updateWorldMatrix(true, false);
      const pos = o.geometry.getAttribute('position');
      const m = o.matrixWorld.elements;
      for (let i = 0; i < pos.count; i++) {
        const wy = m[1] * pos.getX(i) + m[5] * pos.getY(i) + m[9] * pos.getZ(i) + m[13];
        if (wy > crateRimTopY) crateRimTopY = wy;
      }
    }
  });
  return { strawTopY: +strawTopY.toFixed(4), crateRimTopY: +crateRimTopY.toFixed(4) };
}

function distPointToSeg(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const abLenSq = abx * abx + aby * aby + abz * abz;
  const t = abLenSq > 1e-8 ? Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / abLenSq)) : 0;
  const cx = ax + abx * t, cy = ay + aby * t, cz = az + abz * t;
  return Math.hypot(px - cx, py - cy, pz - cz);
}

const { strawTopY, crateRimTopY } = measureStrawAndRim();

function getTorchWorldPose() {
  const tr = b.torchAsset.root;
  tr.updateMatrixWorld(true);
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  tr.getWorldPosition(pos);
  tr.getWorldQuaternion(quat);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quat).normalize();
  return { pos, quat, up, visible: tr.visible, parent: tr.parent?.name || null };
}

function measureView(f, mode, plantedPos, plantedQuat) {
  const cam = engine.camera;
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  b.handsPair.root.updateMatrixWorld(true);
  const tp = getTorchWorldPose();
  const projScreen = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);

  const shaftUpDot = tp.up.y;
  const tiltDeg = Math.acos(Math.max(-1, Math.min(1, shaftUpDot))) * 180 / Math.PI;
  const torchDriftFromPlantedM = tp.pos.distanceTo(plantedPos);
  const torchRotFromPlantedDeg = tp.quat.angleTo(plantedQuat) * 180 / Math.PI;

  const leftMount = b.handsPair.left.toolMount;
  const mPos = new THREE.Vector3();
  leftMount.getWorldPosition(mPos);
  const mountToTorchM = mPos.distanceTo(tp.pos);

  // Torch shaft centerline segment (handle base to brass collar)
  const sAx = tp.pos.x - 0.22 * tp.up.x, sAy = tp.pos.y - 0.22 * tp.up.y, sAz = tp.pos.z - 0.22 * tp.up.z;
  const sBx = tp.pos.x + 0.16 * tp.up.x, sBy = tp.pos.y + 0.16 * tp.up.y, sBz = tp.pos.z + 0.16 * tp.up.z;

  let handSkinMinY = Infinity, handSkinVerts = 0, handSkinAboveStraw = 0, handSkinAboveRim = 0;
  let fingerToShaftM = Infinity, capVertsInFrustum = 0;
  const v = new THREE.Vector3();
  const leftRoot = b.handsPair.left.root;
  leftRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    let p = o;
    while (p && p !== leftRoot) {
      if (p === leftMount) return;
      p = p.parent;
    }
    const n = (o.name || '').toLowerCase();
    const pos = o.geometry.getAttribute('position');
    if (!pos) return;
    o.updateWorldMatrix(true, false);
    const m = o.matrixWorld.elements;
    const isSleeve = n.includes('sleeve_ext');
    const isSkin = !n.includes('cuff_canvas') && !isSleeve && !n.includes('cuff_lining');
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
      const wx = m[0] * lx + m[4] * ly + m[8] * lz + m[12];
      const wy = m[1] * lx + m[5] * ly + m[9] * lz + m[13];
      const wz = m[2] * lx + m[6] * ly + m[10] * lz + m[14];
      v.set(wx, wy, wz).applyMatrix4(projScreen);
      const inFrust = v.x >= -1 && v.x <= 1 && v.y >= -1 && v.y <= 1 && v.z >= -1 && v.z <= 1;
      if (isSkin) {
        handSkinVerts++;
        if (wy < handSkinMinY) handSkinMinY = wy;
        if (wy > strawTopY) handSkinAboveStraw++;
        if (wy > crateRimTopY) handSkinAboveRim++;
        if (lz < 0.08) {
          const d = distPointToSeg(wx, wy, wz, sAx, sAy, sAz, sBx, sBy, sBz);
          if (d < fingerToShaftM) fingerToShaftM = d;
        }
      } else if (isSleeve && lz > 0.78 && inFrust) {
        capVertsInFrustum++;
      }
    }
  });

  let shoulderToLeftHandM = null;
  if (f) {
    const shX = f.eyePosition[0] - Math.cos(f.bodyYawRad) * 0.18;
    const shY = f.eyePosition[1] - 0.22;
    const shZ = f.eyePosition[2] + Math.sin(f.bodyYawRad) * 0.18;
    shoulderToLeftHandM = +Math.hypot(shX - f.leftHandWorld[0], shY - f.leftHandWorld[1], shZ - f.leftHandWorld[2]).toFixed(3);
  }

  return {
    mode,
    tick: f ? engine.performerTick : null,
    cue: f ? f.activeCue : null,
    torchVisible: tp.visible,
    torchParent: tp.parent,
    torchWorldPos: [+tp.pos.x.toFixed(4), +tp.pos.y.toFixed(4), +tp.pos.z.toFixed(4)],
    torchDriftFromPlantedM: +torchDriftFromPlantedM.toFixed(4),
    torchRotFromPlantedDeg: +torchRotFromPlantedDeg.toFixed(1),
    torchShaftUpDot: +shaftUpDot.toFixed(4),
    torchTiltFromVerticalDeg: +tiltDeg.toFixed(1),
    mountToTorchM: +mountToTorchM.toFixed(4),
    fingerToShaftM: +fingerToShaftM.toFixed(4),
    handToStrawClearanceM: +(handSkinMinY - strawTopY).toFixed(4),
    handToRimClearanceM: +(handSkinMinY - crateRimTopY).toFixed(4),
    handVisibleAboveStrawRatio: handSkinVerts > 0 ? +(handSkinAboveStraw / handSkinVerts).toFixed(4) : 0,
    shoulderToLeftHandM,
    capVertsInFrustum,
  };
}

window.__r7Run = () => {
  engine.startPerformerClip('human-motion', 1, 8);
  // Record exact planted crate pose at tick 5
  while (engine.performerTick < 5) engine.stepPerformerClip();
  const planted = getTorchWorldPose();
  const plantedPos = planted.pos.clone();
  const plantedQuat = planted.quat.clone();
  const plantedShaftCenter = plantedPos.clone().addScaledVector(planted.up, -0.02);

  const views = {};
  const motionFrames = [];
  let prevPos = null, prevQuat = null;
  let maxPreContactDriftM = 0;
  let maxPreContactRotDeg = 0;
  let firstMotionTick = null;
  let maxStepJumpM = 0, maxStepJumpTick = null;
  let maxStepRotDeg = 0, maxStepRotTick = null;
  let maxTransferStepJumpM = 0, maxTransferStepRotDeg = 0;

  for (let t = 225; t <= 360; t++) {
    while (engine.performerTick < t) engine.stepPerformerClip();
    const f = engine.performerClip.frames[engine.performerTick];
    const tp = getTorchWorldPose();
    const drift = tp.pos.distanceTo(plantedPos);
    const rotDeg = tp.quat.angleTo(plantedQuat) * 180 / Math.PI;
    if (drift > 0.001 && firstMotionTick === null) firstMotionTick = t;
    if (t < 305) {
      if (drift > maxPreContactDriftM) maxPreContactDriftM = drift;
      if (rotDeg > maxPreContactRotDeg) maxPreContactRotDeg = rotDeg;
    }
    if (prevPos && prevQuat) {
      const sj = tp.pos.distanceTo(prevPos);
      const sr = tp.quat.angleTo(prevQuat) * 180 / Math.PI;
      if (sj > maxStepJumpM) { maxStepJumpM = sj; maxStepJumpTick = t; }
      if (sr > maxStepRotDeg) { maxStepRotDeg = sr; maxStepRotTick = t; }
      if (t >= 305 && t <= 345) {
        if (sj > maxTransferStepJumpM) maxTransferStepJumpM = sj;
        if (sr > maxTransferStepRotDeg) maxTransferStepRotDeg = sr;
      }
    }
    prevPos = tp.pos.clone();
    prevQuat = tp.quat.clone();

    if (t >= 228 && t % 2 === 0) {
      engine.drawMoment();
      motionFrames.push(snapPng());
    }

    if (t === 240) { engine.drawMoment(); views['01_fp_before_reach'] = { png: snapPng(), meta: measureView(f, 'normal_eye_fp', plantedPos, plantedQuat) }; }
    if (t === 278) { engine.drawMoment(); views['02_fp_mid_approach'] = { png: snapPng(), meta: measureView(f, 'normal_eye_fp', plantedPos, plantedQuat) }; }
    if (t === 298) { engine.drawMoment(); views['03_fp_just_before_contact'] = { png: snapPng(), meta: measureView(f, 'normal_eye_fp', plantedPos, plantedQuat) }; }
    if (t === 305) { engine.drawMoment(); views['04_fp_on_contact'] = { png: snapPng(), meta: measureView(f, 'normal_eye_fp', plantedPos, plantedQuat) }; }
    if (t === 322) { engine.drawMoment(); views['05_fp_after_contact_lift'] = { png: snapPng(), meta: measureView(f, 'normal_eye_fp', plantedPos, plantedQuat) }; }
    if (t === 358) { engine.drawMoment(); views['06_fp_recovery'] = { png: snapPng(), meta: measureView(f, 'normal_eye_fp', plantedPos, plantedQuat) }; }
  }

  while (engine.performerTick < 396) engine.stepPerformerClip();
  const f396 = engine.performerClip.frames[engine.performerTick];
  engine.drawMoment();
  views['07_fp_prybar_control'] = { png: snapPng(), meta: measureView(f396, 'normal_eye_fp_prybar', plantedPos, plantedQuat) };

  engine.stopPerformerClip?.();
  engine.setHandsMounted(true, 0);
  engine.setCamera([0.0, -1.85, -104.7], [0.0, -2.02, -110.7], 54);
  engine.drawMoment();
  views['08_fp_ordinary_carry'] = { png: snapPng(), meta: measureView(null, 'normal_fp_carry', plantedPos, plantedQuat) };

  return {
    label: '${label}',
    strawTopY,
    crateRimTopY,
    plantedPos: [+plantedPos.x.toFixed(4), +plantedPos.y.toFixed(4), +plantedPos.z.toFixed(4)],
    plantedUp: [+planted.up.x.toFixed(4), +planted.up.y.toFixed(4), +planted.up.z.toFixed(4)],
    plantedShaftCenter: [+plantedShaftCenter.x.toFixed(4), +plantedShaftCenter.y.toFixed(4), +plantedShaftCenter.z.toFixed(4)],
    firstMotionTick,
    maxPreContactDriftM: +maxPreContactDriftM.toFixed(4),
    maxPreContactRotDeg: +maxPreContactRotDeg.toFixed(1),
    maxStepJumpM: +maxStepJumpM.toFixed(4),
    maxStepJumpTick,
    maxStepRotDeg: +maxStepRotDeg.toFixed(1),
    maxStepRotTick,
    maxTransferStepJumpM: +maxTransferStepJumpM.toFixed(4),
    maxTransferStepRotDeg: +maxTransferStepRotDeg.toFixed(1),
    views,
    motionFrames,
  };
};
window.__R7_READY__ = true;
</script>
</body>
</html>`;

const server = await createServer({
  root: repoRoot,
  server: { port: 4195, strictPort: true },
  logLevel: 'silent',
  plugins: [{
    name: 'r7-capture-html',
    configureServer(srv) {
      srv.middlewares.use(async (req, res, next) => {
        if (req.url === '/r7-capture.html') {
          const transformed = await srv.transformIndexHtml(req.url, html);
          res.setHeader('Content-Type', 'text/html');
          res.end(transformed);
          return;
        }
        next();
      });
    },
  }],
});
await server.listen();

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => console.error('PAGEERROR:', e.message));
  await page.goto('http://localhost:4195/r7-capture.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__R7_READY__ === true, { timeout: 60000 });
  const res = await page.evaluate(() => window.__r7Run());

  const { views, motionFrames, ...summary } = res;
  summary.views = {};
  for (const [k, v] of Object.entries(views)) {
    writeFileSync(join(outRoot, `${k}.png`), Buffer.from(v.png, 'base64'));
    summary.views[k] = v.meta;
  }
  for (let i = 0; i < motionFrames.length; i++) {
    writeFileSync(join(framesDir, `frame_${String(i).padStart(4, '0')}.png`), Buffer.from(motionFrames[i], 'base64'));
  }
  const mp4Path = join(outRoot, `${label}_fp_pickup.mp4`);
  execFileSync('ffmpeg', [
    '-y', '-framerate', '15',
    '-i', join(framesDir, 'frame_%04d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-an',
    mp4Path,
  ], { stdio: 'ignore' });
  rmSync(framesDir, { recursive: true, force: true });

  writeFileSync(join(outRoot, 'summary.json'), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
} finally {
  await browser.close();
  await server.close();
}

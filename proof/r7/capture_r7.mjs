import { join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openSession, writePng } from '../../../tools/lib/session.mjs';

const tag = process.argv[2] || 'step0-main';
const tier = process.argv[3] || 'rough';
const w = tier === 'film' ? 2720 : 1280;
const h = tier === 'film' ? 1530 : 720;
const repoDir = '/home/user/workspace/repo';
const outDir = join(repoDir, 'out/work/r7');
mkdirSync(outDir, { recursive: true });
process.chdir(repoDir);

const ifacePath = join(repoDir, 'src/capture/interface.ts');
const origIface = readFileSync(ifacePath, 'utf8');
writeFileSync(
  ifacePath,
  origIface.replace('  return {', '  (window as unknown as { __DTE_ENGINE__?: unknown }).__DTE_ENGINE__ = engine;\n  return {'),
);

let sess;
try {
  sess = await openSession({ tier, scene: 'blockout', seed: 42, width: w, height: h, quiet: true });
  await sess.call('still', 'pillars.s04');

  async function setState({ solved, doorOpen = 0, escapeNight = false, torchEye = null }) {
    await sess.page.evaluate(({ solved, doorOpen, escapeNight, torchEye }) => {
      const eng = window.__DTE_ENGINE__;
      const m = eng.walkSim.state.mechanisms;
      m.pillarsOilLit = solved && !escapeNight;
      m.pillarsOilFireProgress = solved && !escapeNight ? 1 : 0;
      m.mirrorsAligned = solved ? [true, true, true, true] : [false, false, false, false];
      m.sunBeamHitsSeal = solved && !escapeNight;
      m.pillarsFarDoorOpenProgress = doorOpen;
      eng.walkSim.state.phase = escapeNight ? 'escape' : 'way_in';
      eng.syncBlockoutVisuals();
      // Explicitly sync pillars unit escapeNight & farDoorOpen in case syncBlockoutVisuals clamps
      const pu = eng.blockout.pillarsUnit;
      if (pu) {
        pu.setEscapeNight(escapeNight);
        pu.setFarDoorOpen(doorOpen);
        pu.setTroughsLit(solved && !escapeNight);
        pu.setBeamActive(solved && !escapeNight);
      }
      eng.blockout.step(120, 1 / 60);
      if (eng.blockout.carriedLight) {
        if (torchEye) {
          eng.blockout.carriedLight.visible = true;
          eng.blockout.carriedLight.intensity = 3.2;
          eng.blockout.carriedLight.position.set(torchEye[0] - 0.28, torchEye[1] - 0.15, torchEye[2] - 0.55);
        } else {
          eng.blockout.carriedLight.visible = false;
          eng.blockout.carriedLight.intensity = 0;
        }
      }
      eng.blockout.root.updateMatrixWorld(true);
    }, { solved, doorOpen, escapeNight, torchEye });
  }

  const out = {};

  async function snap(name, eye, target, vfov, opts) {
    const { solved, doorOpen = 0, escapeNight = false, useTorch = true } = opts;
    await setState({ solved, doorOpen, escapeNight, torchEye: useTorch ? eye : null });
    await sess.call('setCamera', eye, target, vfov);
    // Measure first frame (captures any probe/envMap rebuild cost) and steady frame
    const t0 = performance.now();
    const first = await sess.call('draw');
    const firstMs = Number((performance.now() - t0).toFixed(2));
    const t1 = performance.now();
    const steady = await sess.call('draw');
    const steadyMs = Number((performance.now() - t1).toFixed(2));
    const px = await sess.pixels();
    out[name] = {
      ...writePng(join(outDir, `${tag}-${name}-${tier}.png`), px),
      firstDrawCalls: first.drawCalls,
      firstTriangles: first.triangles,
      firstMs,
      steadyDrawCalls: steady.drawCalls,
      steadyTriangles: steady.triangles,
      steadyMs,
    };
  }

  // 1-2. Start of walk (entry, solved & dark)
  await snap('walk-start-solved', [-0.003, -1.85, -27.5], [0.0, -1.75, -52.96], 53.27, { solved: true });
  await snap('walk-start-dark', [-0.003, -1.85, -27.5], [0.0, -1.75, -52.96], 53.27, { solved: false });

  // 3-5. Mirror 1 close-up (solved, shifted moveB, dark)
  await snap('walk-mirror1-solved', [0.55, -1.85, -30.2], [2.0, -1.88, -32.337], 50.0, { solved: true });
  await snap('walk-mirror1-moveB-solved', [0.15, -1.85, -31.1], [2.0, -1.88, -32.337], 50.0, { solved: true });
  await snap('walk-mirror1-dark', [0.55, -1.85, -30.2], [2.0, -1.88, -32.337], 50.0, { solved: false });

  // 6. Mid-hall reverse portal check (looking back toward ramp portal)
  await snap('walk-mid-reverse', [0.0, -1.85, -40.5], [0.0, -1.75, -25.0], 55.0, { solved: true });

  // 7-10. Far door + surround + 1m split seal: closed, half, open, reclosed-dark (advancing & rewinding)
  await snap('walk-far-closed-solved', [0.0, -1.85, -47.2], [0.0, -1.2, -52.96], 55.0, { solved: true, doorOpen: 0 });
  await snap('walk-far-half-solved', [0.0, -1.85, -47.2], [0.0, -1.2, -52.96], 55.0, { solved: true, doorOpen: 0.5 });
  await snap('walk-far-open-solved', [0.0, -1.85, -47.2], [0.0, -1.2, -52.96], 55.0, { solved: true, doorOpen: 1.0 });
  await snap('walk-far-reclosed-dark', [0.0, -1.85, -47.2], [0.0, -1.2, -52.96], 55.0, { solved: false, doorOpen: 0 });

  // 11. Reverse escape view from far threshold looking back down hall
  await snap('walk-escape-reverse', [0.0, -1.85, -52.4], [0.0, -1.65, -30.0], 55.0, { solved: false, doorOpen: 1.0, escapeNight: true });

  // 12. Fitted S04 shot
  await setState({ solved: true, doorOpen: 0, escapeNight: false, torchEye: null });
  await sess.call('still', 'pillars.s04');
  const s0 = performance.now();
  const sf = await sess.call('draw');
  const sFirstMs = Number((performance.now() - s0).toFixed(2));
  const s1 = performance.now();
  const ss = await sess.call('draw');
  const sSteadyMs = Number((performance.now() - s1).toFixed(2));
  const spx = await sess.pixels();
  out['pillars.s04'] = {
    ...writePng(join(outDir, `${tag}-pillars.s04-${tier}.png`), spx),
    firstDrawCalls: sf.drawCalls,
    firstTriangles: sf.triangles,
    firstMs: sFirstMs,
    steadyDrawCalls: ss.drawCalls,
    steadyTriangles: ss.triangles,
    steadyMs: sSteadyMs,
  };

  writeFileSync(join(outDir, `${tag}-${tier}-metrics.json`), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(
    Object.fromEntries(Object.entries(out).map(([k, v]) => [k, {
      first: v.firstDrawCalls,
      steady: v.steadyDrawCalls,
      firstMs: v.firstMs,
      steadyMs: v.steadyMs,
      bytes: v.bytes,
      sha256: v.fileSha256,
    }])),
    null,
    2,
  ));
} finally {
  writeFileSync(ifacePath, origIface);
  if (sess) await sess.close();
}

/**
 * Scorpion R27 Independent Exact-Triangle Moving-Foot Fidelity & CPU Audit
 *
 * Benchmarks and audits on the actual shared gallery floor.glb + sand.glb and scorpion.glb:
 *   1. Direct comparison: R26 0.25 m bilinear raycast grid vs R27 0.50 m exact spatial triangle index
 *      (one-time room-load build cost in ms, warmed per-frame query & step CPU cost in us, max error vs raycaster).
 *   2. Primary encounter (seed=1922) AND held-out route/seed (seed=4207, diagonal lateral sand-drift traverse):
 *      - True stance (!inSwing) vs low-lift swing (< 35 mm) isolation
 *      - Real transformed scorpion.glb tibia lowest-vertex penetration, hover, footTip slide, and tip-ring vertex flip
 *      - Step liftoff/touchdown continuity check
 *   3. Room-load-after-rig, async floor->sand, leave, and re-entry lifecycle verification.
 *
 * Usage: npx tsx tools/scorpion-r27-foot-audit.ts [output.json]
 */

import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ScorpionRig } from '../src/creatures/scorpion';
import { ScorpionGroundIndex } from '../src/creatures/scorpionGroundIndex';

if (typeof (globalThis as Record<string, unknown>).self === 'undefined') {
  (globalThis as Record<string, unknown>).self = globalThis;
}

const GALLERY_ORIGIN: readonly [number, number, number] = [0, -3.5, -87.35];

async function loadGlbMeshes(glbPath: string, assignName: string): Promise<THREE.Mesh[]> {
  const buf = fs.readFileSync(glbPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(ab, '', resolve as never, reject);
  });
  const meshes: THREE.Mesh[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.BufferGeometry) {
      const geo = o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      m.name = assignName;
      m.position.set(GALLERY_ORIGIN[0], GALLERY_ORIGIN[1], GALLERY_ORIGIN[2]);
      m.updateMatrixWorld(true);
      meshes.push(m);
    }
  });
  return meshes;
}

async function loadScorpionGlbParts(glbPath: string): Promise<Map<string, THREE.BufferGeometry>> {
  const buf = fs.readFileSync(glbPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(ab, '', resolve as never, reject);
  });
  const map = new Map<string, THREE.BufferGeometry>();
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.BufferGeometry) {
      map.set(o.name, o.geometry.clone());
    }
  });
  return map;
}

const ray = new THREE.Raycaster();
const rayOrigin = new THREE.Vector3();
const rayDown = new THREE.Vector3(0, -1, 0);

function exactRaycastY(meshes: THREE.Mesh[], x: number, z: number): number {
  rayOrigin.set(x, 2.0, z);
  ray.set(rayOrigin, rayDown);
  const hits = ray.intersectObjects(meshes, false);
  let best = -3.5;
  for (const h of hits) {
    if (h.point.y > best) best = h.point.y;
  }
  return best;
}

function buildLegacyR26Grid(groundMeshes: THREE.Mesh[]) {
  const t0 = performance.now();
  const xMin = -3.25;
  const zMin = -106.5;
  const step = 0.25;
  const nx = 27;
  const nz = 49;
  const heights = new Float32Array(nx * nz);
  for (let iz = 0; iz < nz; iz++) {
    const wz = zMin + iz * step;
    for (let ix = 0; ix < nx; ix++) {
      const wx = xMin + ix * step;
      const y = exactRaycastY(groundMeshes, wx, wz);
      heights[iz * nx + ix] = Math.min(-3.5 + 0.26, Math.max(-3.5, y));
    }
  }
  const buildTimeMs = performance.now() - t0;
  const sample = (x: number, z: number): number => {
    const fx = (x - xMin) / step;
    const fz = (z - zMin) / step;
    if (fx < 0 || fz < 0 || fx > nx - 1 || fz > nz - 1) return -3.5;
    const ix0 = Math.min(nx - 2, Math.max(0, Math.floor(fx)));
    const iz0 = Math.min(nz - 2, Math.max(0, Math.floor(fz)));
    const tx = fx - ix0;
    const tz = fz - iz0;
    const h00 = heights[iz0 * nx + ix0];
    const h10 = heights[iz0 * nx + ix0 + 1];
    const h01 = heights[(iz0 + 1) * nx + ix0];
    const h11 = heights[(iz0 + 1) * nx + ix0 + 1];
    return h00 + (h10 - h00) * tx + ((h01 + (h11 - h01) * tx) - (h00 + (h10 - h00) * tx)) * tz;
  };
  return { buildTimeMs: Number(buildTimeMs.toFixed(3)), sample };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx];
}

interface RoutePhase {
  name: string;
  action: 'emerge' | 'hiss' | 'strike' | 'back_away';
  targetXZ?: readonly [number, number];
  strikeVariant?: 0 | 1;
  ticks: number;
}

function auditRoute(
  label: string,
  seed: number,
  phases: RoutePhase[],
  floorMeshes: THREE.Mesh[],
  sandMeshes: THREE.Mesh[],
  tibiaGeo: THREE.BufferGeometry,
  femurGeo: THREE.BufferGeometry,
) {
  const allGround = [...floorMeshes, ...sandMeshes];
  const room = new THREE.Group();
  for (const m of allGround) room.add(m.clone());
  room.updateMatrixWorld(true);

  const rig = new ScorpionRig(seed, 60);
  rig.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.name.includes('_tibia_mesh')) o.geometry = tibiaGeo;
    else if (o.name.includes('_femur_mesh')) o.geometry = femurGeo;
  });
  room.add(rig.root);

  const legIds = ['L0', 'L1', 'L2', 'L3', 'R0', 'R1', 'R2', 'R3'];
  const tibiaMeshes = legIds.map((id) => rig.root.getObjectByName(`scorpion_leg_${id}_tibia_mesh`) as THREE.Mesh);
  const footTips = legIds.map((id) => rig.root.getObjectByName(`scorpion_leg_${id}_foot_tip`) as THREE.Object3D);
  const v = new THREE.Vector3();
  const tipW = new THREE.Vector3();

  let maxSamplerErrMm = 0;
  let trueStanceSamples = 0;
  let swingSamples = 0;
  let trueStanceMaxPenCombinedMm = 0;
  let trueStanceMaxPenStoneMm = 0;
  let trueStancePenOver5Mm = 0;
  let trueStanceMaxHoverMm = 0;
  let trueCurvedSoleMaxPenMm = 0;
  let trueCurvedSoleMaxHoverMm = 0;
  let trueStanceMaxTipSlideMm = 0;
  let trueStanceMaxVertFlipMm = 0;
  let lowLiftSwingMaxTipSlideMm = 0;
  let maxStepTransitionJumpMm = 0;

  let worstPen: Record<string, unknown> | null = null;
  let worstHover: Record<string, unknown> | null = null;
  const byFoot: Record<string, { maxPenMm: number; maxHoverMm: number; maxTipSlideMm: number; maxVertFlipMm: number }> = {};
  for (const id of legIds) byFoot[id] = { maxPenMm: 0, maxHoverMm: 0, maxTipSlideMm: 0, maxVertFlipMm: 0 };

  const prev = new Map<string, { tipX: number; tipY: number; tipZ: number; minX: number; minZ: number; inSwing: boolean }>();
  const stepTimingsUs: number[] = [];

  for (const ph of phases) {
    rig.setAction({ action: ph.action, targetXZ: ph.targetXZ, strikeVariant: ph.strikeVariant });
    for (let t = 0; t < ph.ticks; t++) {
      const t0 = performance.now();
      rig.step();
      const dtUs = (performance.now() - t0) * 1000;
      if (stepTimingsUs.length >= 20 || ph.name !== 'approach') {
        stepTimingsUs.push(dtUs);
      } else {
        stepTimingsUs.push(dtUs);
      }
      room.updateMatrixWorld(true);
      const states = rig.getLegFootStates();

      for (let i = 0; i < legIds.length; i++) {
        const id = legIds[i];
        const st = states[i];
        footTips[i].getWorldPosition(tipW);
        const pos = tibiaMeshes[i].geometry.getAttribute('position');
        let minY = Infinity;
        let minX = 0;
        let minZ = 0;
        let soleMinClearanceMm = Infinity;
        for (let k = 0; k < pos.count; k++) {
          const lx = pos.getX(k);
          v.fromBufferAttribute(pos, k).applyMatrix4(tibiaMeshes[i].matrixWorld);
          if (v.y < minY) {
            minY = v.y;
            minX = v.x;
            minZ = v.z;
          }
          if (!st.inSwing && lx >= 1.862) {
            const cMm = (v.y - exactRaycastY(allGround, v.x, v.z)) * 1000;
            if (cMm < soleMinClearanceMm) soleMinClearanceMm = cMm;
          }
        }

        const exactStoneY = exactRaycastY(floorMeshes, minX, minZ);
        const exactCombY = exactRaycastY(allGround, minX, minZ);
        const runtimeY = rig.sampleRuntimeGroundY(minX, minZ);
        const samplerErrMm = Math.abs((runtimeY - exactCombY) * 1000);
        if (samplerErrMm > maxSamplerErrMm) maxSamplerErrMm = samplerErrMm;

        const deltaCombMm = (minY - exactCombY) * 1000;
        const deltaStoneMm = (minY - exactStoneY) * 1000;
        const p = prev.get(id);

        if (!st.inSwing) {
          trueStanceSamples++;
          if (Number.isFinite(soleMinClearanceMm)) {
            if (soleMinClearanceMm < 0 && -soleMinClearanceMm > trueCurvedSoleMaxPenMm) {
              trueCurvedSoleMaxPenMm = -soleMinClearanceMm;
            } else if (soleMinClearanceMm > 0 && soleMinClearanceMm > trueCurvedSoleMaxHoverMm) {
              trueCurvedSoleMaxHoverMm = soleMinClearanceMm;
            }
          }
          const bf = byFoot[id];
          if (deltaCombMm < 0) {
            const pen = -deltaCombMm;
            if (pen > bf.maxPenMm) bf.maxPenMm = Number(pen.toFixed(2));
            if (pen > 5) trueStancePenOver5Mm++;
            if (pen > trueStanceMaxPenCombinedMm) {
              trueStanceMaxPenCombinedMm = pen;
              worstPen = { phase: ph.name, tick: t, leg: id, penMm: Number(pen.toFixed(2)), x: Number(minX.toFixed(3)), z: Number(minZ.toFixed(3)) };
            }
          } else {
            if (deltaCombMm > bf.maxHoverMm) bf.maxHoverMm = Number(deltaCombMm.toFixed(2));
            if (deltaCombMm > trueStanceMaxHoverMm) {
              trueStanceMaxHoverMm = deltaCombMm;
              worstHover = { phase: ph.name, tick: t, leg: id, hoverMm: Number(deltaCombMm.toFixed(2)), x: Number(minX.toFixed(3)), z: Number(minZ.toFixed(3)) };
            }
          }
          if (deltaStoneMm < 0 && -deltaStoneMm > trueStanceMaxPenStoneMm) {
            trueStanceMaxPenStoneMm = -deltaStoneMm;
          }
          if (p && !p.inSwing) {
            const tipSlide = Math.hypot(tipW.x - p.tipX, tipW.z - p.tipZ) * 1000;
            const vertFlip = Math.hypot(minX - p.minX, minZ - p.minZ) * 1000;
            if (tipSlide > bf.maxTipSlideMm) bf.maxTipSlideMm = Number(tipSlide.toFixed(4));
            if (vertFlip > bf.maxVertFlipMm) bf.maxVertFlipMm = Number(vertFlip.toFixed(2));
            if (tipSlide > trueStanceMaxTipSlideMm) trueStanceMaxTipSlideMm = tipSlide;
            if (vertFlip > trueStanceMaxVertFlipMm) trueStanceMaxVertFlipMm = vertFlip;
          } else if (p && p.inSwing) {
            // Touchdown continuity check (last swing tick -> first stance tick)
            const jump = Math.hypot(tipW.x - p.tipX, tipW.z - p.tipZ) * 1000;
            if (jump > maxStepTransitionJumpMm) maxStepTransitionJumpMm = jump;
          }
        } else {
          swingSamples++;
          if (p) {
            if (!p.inSwing) {
              // Liftoff continuity check (last stance tick -> first swing tick)
              const jump = Math.hypot(tipW.x - p.tipX, tipW.z - p.tipZ) * 1000;
              if (jump > maxStepTransitionJumpMm) maxStepTransitionJumpMm = jump;
            } else if (deltaCombMm < 35) {
              const tipSlide = Math.hypot(tipW.x - p.tipX, tipW.z - p.tipZ) * 1000;
              if (tipSlide > lowLiftSwingMaxTipSlideMm) lowLiftSwingMaxTipSlideMm = tipSlide;
            }
          }
        }
        prev.set(id, { tipX: tipW.x, tipY: tipW.y, tipZ: tipW.z, minX, minZ, inSwing: st.inSwing });
      }
    }
  }

  const warmed = stepTimingsUs.slice(30).sort((a, b) => a - b);
  return {
    label,
    seed,
    trueStanceSamples,
    swingSamples,
    maxSamplerErrMm: Number(maxSamplerErrMm.toFixed(4)),
    trueStanceMaxPenCombinedMm: Number(trueStanceMaxPenCombinedMm.toFixed(2)),
    trueStanceMaxPenStoneMm: Number(trueStanceMaxPenStoneMm.toFixed(2)),
    trueStancePenOver5Mm,
    trueStanceMaxHoverMm: Number(trueStanceMaxHoverMm.toFixed(2)),
    trueCurvedSoleMaxPenMm: Number(trueCurvedSoleMaxPenMm.toFixed(2)),
    trueCurvedSoleMaxHoverMm: Number(trueCurvedSoleMaxHoverMm.toFixed(2)),
    trueStanceMaxTipSlideMm: Number(trueStanceMaxTipSlideMm.toFixed(4)),
    trueStanceMaxVertFlipMm: Number(trueStanceMaxVertFlipMm.toFixed(2)),
    lowLiftSwingMaxTipSlideMm: Number(lowLiftSwingMaxTipSlideMm.toFixed(4)),
    maxStepTransitionJumpMm: Number(maxStepTransitionJumpMm.toFixed(4)),
    worstPen,
    worstHover,
    byFoot,
    warmedRigStepUs: {
      median: Number(percentile(warmed, 0.5).toFixed(1)),
      p95: Number(percentile(warmed, 0.95).toFixed(1)),
      p99: Number(percentile(warmed, 0.99).toFixed(1)),
    },
  };
}

async function main() {
  const outIdx = process.argv.indexOf('--out');
  const outArg = outIdx >= 0 ? (process.argv[outIdx + 1] || '') : (process.argv[2] || '');
  const [floorMeshes, sandMeshes, scorpionParts] = await Promise.all([
    loadGlbMeshes(path.resolve('public/assets/gallery/architecture/floor.glb'), 'arch_floor'),
    loadGlbMeshes(path.resolve('public/assets/gallery/architecture/sand.glb'), 'arch_sand'),
    loadScorpionGlbParts(path.resolve('public/assets/creatures/scorpion/scorpion.glb')),
  ]);
  const tibiaGeo = scorpionParts.get('scorpion_leg_tibia_mesh')!;
  const femurGeo = scorpionParts.get('scorpion_leg_femur_mesh')!;
  const allGround = [...floorMeshes, ...sandMeshes];

  // 1. Direct ground-query benchmark: R26 0.25 m bilinear grid vs R27 0.50 m exact spatial triangle index
  const legacyGrid = buildLegacyR26Grid(allGround);
  const exactIndex = ScorpionGroundIndex.buildFromMeshes(allGround, 0.5)!;

  // Deterministic sample cloud across corridor + sand-drift edges (2,000 points)
  const testPts: Array<[number, number]> = [];
  for (let i = 0; i < 2000; i++) {
    const u = ((i * 7919) % 2000) / 2000;
    const v2 = ((i * 104729) % 2000) / 2000;
    testPts.push([-3.1 + u * 6.2, -106.0 + v2 * 11.0]);
  }
  // Warm up JIT
  let sink = 0;
  for (let r = 0; r < 5; r++) {
    for (const [x, z] of testPts) {
      sink += legacyGrid.sample(x, z);
      sink += exactIndex.sampleY(x, z, -3.5);
    }
  }
  // Time 40-query frames (8 feet + 32 shadow corners) over 200 frames
  const legacyFrameUs: number[] = [];
  const exactFrameUs: number[] = [];
  for (let f = 0; f < 200; f++) {
    const base = (f * 40) % (testPts.length - 40);
    const t0 = performance.now();
    for (let k = 0; k < 40; k++) sink += legacyGrid.sample(testPts[base + k][0], testPts[base + k][1]);
    legacyFrameUs.push((performance.now() - t0) * 1000);

    const t1 = performance.now();
    for (let k = 0; k < 40; k++) sink += exactIndex.sampleY(testPts[base + k][0], testPts[base + k][1], -3.5);
    exactFrameUs.push((performance.now() - t1) * 1000);
  }
  legacyFrameUs.sort((a, b) => a - b);
  exactFrameUs.sort((a, b) => a - b);

  // Accuracy over 200 sand-drift edge points vs exact THREE.Raycaster
  let legacyMaxErrMm = 0;
  let exactMaxErrMm = 0;
  for (let i = 0; i < 200; i++) {
    const [x, z] = testPts[i * 10];
    const refY = Math.min(-3.5 + 0.35, Math.max(-3.5, exactRaycastY(allGround, x, z)));
    const eL = Math.abs(legacyGrid.sample(x, z) - refY) * 1000;
    const eE = Math.abs(exactIndex.sampleY(x, z, -3.5) - refY) * 1000;
    if (eL > legacyMaxErrMm) legacyMaxErrMm = eL;
    if (eE > exactMaxErrMm) exactMaxErrMm = eE;
  }

  // 2. Primary encounter (seed=1922)
  const primary = auditRoute(
    'primary_seed_1922',
    1922,
    [
      { name: 'approach', action: 'emerge', targetXZ: [0, -98.0], ticks: 240 },
      { name: 'hiss', action: 'hiss', ticks: 60 },
      { name: 'strike', action: 'strike', strikeVariant: 0, ticks: 60 },
      { name: 'retreat', action: 'back_away', targetXZ: [0, -102.5], ticks: 180 },
    ],
    floorMeshes,
    sandMeshes,
    tibiaGeo,
    femurGeo,
  );

  // 3. Held-out route & seed (seed=4207, diagonal lateral sand-drift traverse across both sides)
  const heldOut = auditRoute(
    'held_out_seed_4207_lateral_sand_route',
    4207,
    [
      { name: 'approach', action: 'emerge', targetXZ: [0.85, -98.8], ticks: 240 },
      { name: 'hiss', action: 'hiss', ticks: 60 },
      { name: 'strike', action: 'strike', strikeVariant: 1, ticks: 60 },
      { name: 'retreat', action: 'back_away', targetXZ: [-0.85, -102.2], ticks: 180 },
    ],
    floorMeshes,
    sandMeshes,
    tibiaGeo,
    femurGeo,
  );

  // 3b. Second held-out route & seed (seed=7331, opposite-bank steep sand + turn + retreat)
  const heldOut2 = auditRoute(
    'held_out_seed_7331_steep_sand_turn_route',
    7331,
    [
      { name: 'approach', action: 'emerge', targetXZ: [-0.95, -99.2], ticks: 240 },
      { name: 'turn_right', action: 'walk', targetXZ: [0.95, -97.6], ticks: 120 },
      { name: 'hiss', action: 'hiss', ticks: 60 },
      { name: 'strike', action: 'strike', strikeVariant: 0, ticks: 60 },
      { name: 'retreat', action: 'back_away', targetXZ: [0.75, -102.6], ticks: 180 },
    ],
    floorMeshes,
    sandMeshes,
    tibiaGeo,
    femurGeo,
  );

  // 4. Lifecycle & re-entry check
  const lcRig = new ScorpionRig(1922, 60);
  const lcRoom = new THREE.Group();
  const s0 = lcRig.getGroundGridStatus();
  lcRoom.add(lcRig.root);
  const s1 = lcRig.getGroundGridStatus();
  const f1 = floorMeshes.map((m) => m.clone());
  for (const m of f1) lcRoom.add(m);
  const s2 = lcRig.getGroundGridStatus();
  const sa1 = sandMeshes.map((m) => m.clone());
  for (const m of sa1) lcRoom.add(m);
  const s3 = lcRig.getGroundGridStatus();
  const probeY1 = lcRig.sampleRuntimeGroundY(2.45, -100.0);
  lcRoom.remove(lcRig.root);
  const s4 = lcRig.getGroundGridStatus();
  const lcRoom2 = new THREE.Group();
  for (const m of [...floorMeshes.map((x) => x.clone()), ...sandMeshes.map((x) => x.clone())]) lcRoom2.add(m);
  lcRoom2.add(lcRig.root);
  const s5 = lcRig.getGroundGridStatus();
  const probeY2 = lcRig.sampleRuntimeGroundY(2.45, -100.0);
  const exactProbeY = exactRaycastY(allGround, 2.45, -100.0);

  const lifecyclePassed =
    !s0.active &&
    !s1.active &&
    s2.active && s2.buildCount === 1 &&
    s3.active && s3.buildCount === 2 && Math.abs(probeY1 - exactProbeY) < 1e-4 &&
    !s4.active &&
    s5.active && s5.buildCount === 3 && Math.abs(probeY2 - exactProbeY) < 1e-4;

  const report = {
    audit: 'scorpion_r29_curved_sole_fidelity_and_cpu',
    sinkGuard: Number(sink.toFixed(1)),
    groundQueryComparison: {
      r26LegacyGrid025m: {
        oneTimeRoomLoadBuildMs: legacyGrid.buildTimeMs,
        warmed40QueriesPerFrameUs: {
          median: Number(percentile(legacyFrameUs, 0.5).toFixed(2)),
          p99: Number(percentile(legacyFrameUs, 0.99).toFixed(2)),
        },
        maxErrorVsRaycasterMm: Number(legacyMaxErrMm.toFixed(3)),
      },
      r27ExactTriangleIndex050m: {
        stats: exactIndex.stats,
        oneTimeRoomLoadBuildMs: exactIndex.stats.buildTimeMs,
        warmed40QueriesPerFrameUs: {
          median: Number(percentile(exactFrameUs, 0.5).toFixed(2)),
          p99: Number(percentile(exactFrameUs, 0.99).toFixed(2)),
        },
        maxErrorVsRaycasterMm: Number(exactMaxErrMm.toFixed(4)),
      },
    },
    lifecycleReentry: {
      passed: lifecyclePassed,
      buildCounts: [s0.buildCount, s1.buildCount, s2.buildCount, s3.buildCount, s4.buildCount, s5.buildCount],
      probeErrMmAfterLoad: Number((Math.abs(probeY1 - exactProbeY) * 1000).toFixed(4)),
      probeErrMmAfterReentry: Number((Math.abs(probeY2 - exactProbeY) * 1000).toFixed(4)),
    },
    routes: {
      primary,
      heldOut,
      heldOut2,
    },
  };

  const json = JSON.stringify(report, null, 2);
  if (outArg) {
    fs.mkdirSync(path.dirname(path.resolve(outArg)), { recursive: true });
    fs.writeFileSync(path.resolve(outArg), json + '\n');
  }
  console.log(json);
  if (!lifecyclePassed) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

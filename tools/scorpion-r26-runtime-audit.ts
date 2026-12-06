/**
 * Scorpion R26 Runnable Actual Runtime Foot-Sampler & Real-Vertex Audit
 *
 * Audits the ACTUAL runtime ScorpionRig 0.25 m bilinear ground sampler (without
 * injecting an ideal external sampler) over real transformed floor.glb and sand.glb
 * meshes, including:
 *   1. Room loaded AFTER rig creation (async arch_floor -> arch_sand arrival)
 *   2. Leaving and re-entering the gallery room
 *   3. Runtime sampler error vs exact floor.glb + sand.glb raycasted triangles
 *   4. Real transformed scorpion.glb leg-vertex planted penetration & hover
 *   5. Turn rate (dYawDeg) and foot contact-shadow lift/height tracking across
 *      approach (emerge 240) -> hiss (60) -> strike_0 (60) -> retreat (back_away 180)
 *
 * Usage: npx tsx tools/scorpion-r26-runtime-audit.ts [output.json]
 */

import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ScorpionRig } from '../src/creatures/scorpion';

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

async function main() {
  const outArg = process.argv[2] || '';
  const floorMeshes = await loadGlbMeshes(
    path.resolve('public/assets/gallery/architecture/floor.glb'),
    'arch_floor',
  );
  const sandMeshes = await loadGlbMeshes(
    path.resolve('public/assets/gallery/architecture/sand.glb'),
    'arch_sand',
  );
  const scorpionParts = await loadScorpionGlbParts(
    path.resolve('public/assets/creatures/scorpion/scorpion.glb'),
  );
  const tibiaGeo = scorpionParts.get('scorpion_leg_tibia_mesh');
  const femurGeo = scorpionParts.get('scorpion_leg_femur_mesh');
  if (!tibiaGeo || !femurGeo) {
    throw new Error('Missing scorpion_leg_tibia_mesh or scorpion_leg_femur_mesh in scorpion.glb');
  }

  // ── 1. Lifecycle test: room loaded AFTER rig creation, async floor->sand, leave & re-enter ──
  const rig = new ScorpionRig({ seed: 1922 });
  // Swap leg geometries with real scorpion.glb vertices (exact runtime geometry)
  const legTibiaMeshes: THREE.Mesh[] = [];
  rig.root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.name.includes('_tibia_mesh')) {
      obj.geometry = tibiaGeo;
      legTibiaMeshes.push(obj);
    } else if (obj.name.includes('_femur_mesh')) {
      obj.geometry = femurGeo;
    }
  });

  const probeXZ: readonly [number, number] = [2.45, -100.0];
  const exactProbeY = exactRaycastY([...floorMeshes, ...sandMeshes], probeXZ[0], probeXZ[1]);

  // Step A: Unmounted rig
  for (let i = 0; i < 10; i++) rig.step(1 / 60);
  const stageA = {
    label: 'before_mount',
    status: rig.getGroundGridStatus(),
    sampleProbeY: Number(rig.sampleRuntimeGroundY(probeXZ[0], probeXZ[1]).toFixed(4)),
  };

  // Step B: Mounted in empty roomGroup (room GLBs not yet loaded)
  const roomGroup = new THREE.Group();
  roomGroup.name = 'gallery_room_group';
  roomGroup.add(rig.root);
  for (let i = 0; i < 10; i++) rig.step(1 / 60);
  const stageB = {
    label: 'mounted_empty_room',
    status: rig.getGroundGridStatus(),
    sampleProbeY: Number(rig.sampleRuntimeGroundY(probeXZ[0], probeXZ[1]).toFixed(4)),
  };

  // Step C: arch_floor loads first (async before arch_sand)
  for (const m of floorMeshes) roomGroup.add(m);
  for (let i = 0; i < 10; i++) rig.step(1 / 60);
  const stageC = {
    label: 'arch_floor_only_loaded',
    status: rig.getGroundGridStatus(),
    sampleProbeY: Number(rig.sampleRuntimeGroundY(probeXZ[0], probeXZ[1]).toFixed(4)),
  };

  // Step D: arch_sand finishes loading asynchronously after arch_floor
  for (const m of sandMeshes) roomGroup.add(m);
  for (let i = 0; i < 10; i++) rig.step(1 / 60);
  const stageD = {
    label: 'arch_floor_and_sand_loaded',
    status: rig.getGroundGridStatus(),
    sampleProbeY: Number(rig.sampleRuntimeGroundY(probeXZ[0], probeXZ[1]).toFixed(4)),
    exactProbeY: Number(exactProbeY.toFixed(4)),
    probeErrMm: Number(((rig.sampleRuntimeGroundY(probeXZ[0], probeXZ[1]) - exactProbeY) * 1000).toFixed(2)),
  };

  // Step E: Leave room (remove arch_floor and arch_sand)
  for (const m of [...floorMeshes, ...sandMeshes]) roomGroup.remove(m);
  for (let i = 0; i < 10; i++) rig.step(1 / 60);
  const stageE = {
    label: 'left_room_unloaded',
    status: rig.getGroundGridStatus(),
    sampleProbeY: Number(rig.sampleRuntimeGroundY(probeXZ[0], probeXZ[1]).toFixed(4)),
  };

  // Step F: Re-enter room (mount fresh cloned arch_floor and arch_sand with new UUIDs)
  const freshFloor = floorMeshes.map((m) => m.clone());
  const freshSand = sandMeshes.map((m) => m.clone());
  for (const m of [...freshFloor, ...freshSand]) {
    m.updateMatrixWorld(true);
    roomGroup.add(m);
  }
  for (let i = 0; i < 10; i++) rig.step(1 / 60);
  const stageF = {
    label: 'reentered_room_fresh_meshes',
    status: rig.getGroundGridStatus(),
    sampleProbeY: Number(rig.sampleRuntimeGroundY(probeXZ[0], probeXZ[1]).toFixed(4)),
    exactProbeY: Number(exactProbeY.toFixed(4)),
    probeErrMm: Number(((rig.sampleRuntimeGroundY(probeXZ[0], probeXZ[1]) - exactProbeY) * 1000).toFixed(2)),
  };

  const lifecyclePassed =
    !stageA.status.active &&
    !stageB.status.active &&
    stageC.status.active &&
    stageC.status.meshNames.join(',') === 'arch_floor' &&
    stageD.status.active &&
    stageD.status.meshNames.join(',') === 'arch_floor,arch_sand' &&
    stageD.sampleProbeY > -3.45 &&
    !stageE.status.active &&
    stageF.status.active &&
    stageF.status.meshNames.join(',') === 'arch_floor,arch_sand' &&
    stageF.status.buildCount === 3 &&
    Math.abs(stageF.sampleProbeY - stageD.sampleProbeY) < 0.0005;

  // ── 2. Full 540-tick encounter audit using ACTUAL runtime grid sampler + real transformed vertices ──
  const allGround = [...freshFloor, ...freshSand];
  rig.resetToRest();
  rig.setAction({ action: 'emerge', targetXZ: [0, -98.0] });

  const phases = [
    { name: 'approach', ticks: 240, action: 'emerge' as const, targetXZ: [0, -98.0] as [number, number] },
    { name: 'hiss', ticks: 60, action: 'hiss' as const },
    { name: 'strike', ticks: 60, action: 'strike' as const, strikeVariant: 0 as const },
    { name: 'retreat', ticks: 180, action: 'back_away' as const },
  ];

  const v = new THREE.Vector3();
  let prevYaw: number | null = null;
  const prevFootPos = new Map<string, { x: number; z: number; planted: boolean }>();

  let plantedSamples = 0;
  let swingSamples = 0;
  let maxSamplerErrMm = 0;
  let maxFootThroughCombinedMm = 0;
  let maxFootThroughStoneMm = 0;
  let maxHoverPlantedCombinedMm = 0;
  let maxPlantedSlidePerTickMm = 0;
  let plantedPenetrationOver5Mm = 0;
  let plantedHoverOver15Mm = 0;
  let maxYawStepDeg = 0;
  let maxYawStepAt: Record<string, unknown> | null = null;
  let worstPenetration: Record<string, unknown> | null = null;
  let worstHover: Record<string, unknown> | null = null;
  let worstSamplerErr: Record<string, unknown> | null = null;

  // Foot shadow tracking (planted shadow ground alignment & lifted contact-dot attenuation)
  let shadowPlantedBuriedCount = 0;
  let shadowMaxLiftedCoreAlpha = 0;
  let shadowPlantedMinCoreAlpha = 1.0;

  const phaseSummary: Record<string, {
    ticks: number;
    maxYawStepDeg: number;
    maxPenetrationMm: number;
    maxHoverMm: number;
  }> = {};

  for (const ph of phases) {
    rig.setAction({ action: ph.action, targetXZ: ph.targetXZ, strikeVariant: ph.strikeVariant });
    let phMaxYaw = 0;
    let phMaxPen = 0;
    let phMaxHov = 0;

    for (let t = 0; t < ph.ticks; t++) {
      rig.step(1 / 60);
      roomGroup.updateMatrixWorld(true);

      const bodyObj = rig.root.getObjectByName('scorpion_body');
      const yaw = bodyObj ? bodyObj.rotation.y : 0;
      if (prevYaw !== null) {
        let dy = yaw - prevYaw;
        while (dy > Math.PI) dy -= 2 * Math.PI;
        while (dy < -Math.PI) dy += 2 * Math.PI;
        const dDeg = Math.abs((dy * 180) / Math.PI);
        if (dDeg > phMaxYaw) phMaxYaw = dDeg;
        if (dDeg > maxYawStepDeg) {
          maxYawStepDeg = dDeg;
          maxYawStepAt = { phase: ph.name, tick: t, dYawDeg: Number(dDeg.toFixed(3)) };
        }
      }
      prevYaw = yaw;

      // Measure real transformed leg-tibia vertices vs exact floor.glb + sand.glb triangles
      for (const mesh of legTibiaMeshes) {
        const pos = mesh.geometry.getAttribute('position');
        let minY = Infinity;
        let minX = 0;
        let minZ = 0;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
          if (v.y < minY) {
            minY = v.y;
            minX = v.x;
            minZ = v.z;
          }
        }

        const exactStoneY = exactRaycastY(freshFloor, minX, minZ);
        const exactCombY = exactRaycastY(allGround, minX, minZ);
        const runtimeY = rig.sampleRuntimeGroundY(minX, minZ);
        const samplerErrMm = Math.abs((runtimeY - Math.min(exactCombY, -3.5 + 0.26)) * 1000);
        if (samplerErrMm > maxSamplerErrMm) {
          maxSamplerErrMm = samplerErrMm;
          worstSamplerErr = {
            phase: ph.name,
            tick: t,
            leg: mesh.name,
            x: Number(minX.toFixed(3)),
            z: Number(minZ.toFixed(3)),
            runtimeY: Number(runtimeY.toFixed(4)),
            exactCombY: Number(exactCombY.toFixed(4)),
            errMm: Number(samplerErrMm.toFixed(2)),
          };
        }

        const deltaCombMm = (minY - exactCombY) * 1000;
        const deltaStoneMm = (minY - exactStoneY) * 1000;
        const liftM = Math.max(0, minY - runtimeY);
        const isPlanted = deltaCombMm < 35;

        // Shadow lift & height audit matching scorpionLoader.ts updateFootShadows() formula
        const shadowY = runtimeY + 0.008;
        const liftT = Math.max(0, Math.min(1, liftM / 0.12));
        const coreAlpha = 0.94 * (1 - liftT) * (1 - liftT);

        if (isPlanted) {
          plantedSamples++;
          if (shadowY < exactCombY - 0.015) shadowPlantedBuriedCount++;
          if (liftM < 0.005 && coreAlpha < shadowPlantedMinCoreAlpha) shadowPlantedMinCoreAlpha = coreAlpha;

          if (deltaCombMm < 0) {
            const pen = -deltaCombMm;
            if (pen > phMaxPen) phMaxPen = pen;
            if (pen > maxFootThroughCombinedMm) {
              maxFootThroughCombinedMm = pen;
              worstPenetration = {
                phase: ph.name,
                tick: t,
                leg: mesh.name,
                penMm: Number(pen.toFixed(2)),
                footY: Number(minY.toFixed(4)),
                exactCombY: Number(exactCombY.toFixed(4)),
                runtimeY: Number(runtimeY.toFixed(4)),
              };
            }
            if (pen > 5) plantedPenetrationOver5Mm++;
          } else {
            if (deltaCombMm > phMaxHov) phMaxHov = deltaCombMm;
            if (deltaCombMm > maxHoverPlantedCombinedMm) {
              maxHoverPlantedCombinedMm = deltaCombMm;
              worstHover = {
                phase: ph.name,
                tick: t,
                leg: mesh.name,
                hoverMm: Number(deltaCombMm.toFixed(2)),
                footY: Number(minY.toFixed(4)),
                exactCombY: Number(exactCombY.toFixed(4)),
                runtimeY: Number(runtimeY.toFixed(4)),
              };
            }
            if (deltaCombMm > 15) plantedHoverOver15Mm++;
          }
          if (deltaStoneMm < 0 && -deltaStoneMm > maxFootThroughStoneMm) {
            maxFootThroughStoneMm = -deltaStoneMm;
          }

          const prev = prevFootPos.get(mesh.name);
          if (prev && prev.planted) {
            const slideMm = Math.hypot(minX - prev.x, minZ - prev.z) * 1000;
            if (slideMm > maxPlantedSlidePerTickMm) maxPlantedSlidePerTickMm = slideMm;
          }
        } else {
          swingSamples++;
          if (liftM > 0.08 && coreAlpha > shadowMaxLiftedCoreAlpha) {
            shadowMaxLiftedCoreAlpha = coreAlpha;
          }
        }
        prevFootPos.set(mesh.name, { x: minX, z: minZ, planted: isPlanted });
      }
    }

    phaseSummary[ph.name] = {
      ticks: ph.ticks,
      maxYawStepDeg: Number(phMaxYaw.toFixed(3)),
      maxPenetrationMm: Number(phMaxPen.toFixed(2)),
      maxHoverMm: Number(phMaxHov.toFixed(2)),
    };
  }

  const report = {
    audit: 'scorpion_r26_actual_runtime_foot_sampler_and_vertices',
    seed: 1922,
    injectedIdealSamplerUsed: false,
    lifecycleTests: {
      passed: lifecyclePassed,
      stages: [stageA, stageB, stageC, stageD, stageE, stageF],
    },
    encounterMetrics: {
      totalTicks: 540,
      plantedSamples,
      swingSamples,
      runtimeSamplerMaxErrMm: Number(maxSamplerErrMm.toFixed(2)),
      worstSamplerErr,
      maxFootThroughCombinedMm: Number(maxFootThroughCombinedMm.toFixed(2)),
      maxFootThroughStoneMm: Number(maxFootThroughStoneMm.toFixed(2)),
      plantedPenetrationOver5Mm,
      worstPenetration,
      maxHoverPlantedCombinedMm: Number(maxHoverPlantedCombinedMm.toFixed(2)),
      plantedHoverOver15Mm,
      worstHover,
      maxPlantedSlidePerTickMm: Number(maxPlantedSlidePerTickMm.toFixed(2)),
      maxYawStepDeg: Number(maxYawStepDeg.toFixed(3)),
      maxYawStepAt,
      footShadowAudit: {
        shadowPlantedBuriedCount,
        shadowPlantedMinCoreAlpha: Number(shadowPlantedMinCoreAlpha.toFixed(3)),
        shadowMaxLiftedCoreAlphaAbove8cm: Number(shadowMaxLiftedCoreAlpha.toFixed(3)),
      },
      phaseSummary,
    },
  };

  const jsonStr = JSON.stringify(report, null, 2);
  if (outArg) {
    fs.mkdirSync(path.dirname(outArg), { recursive: true });
    fs.writeFileSync(outArg, jsonStr);
  }
  console.log(jsonStr);
  if (!lifecyclePassed) {
    process.exitCode = 1;
  }
  rig.dispose();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

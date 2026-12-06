import * as THREE from 'three';
import fs from 'node:fs';
import {
  ScorpionRig,
  GALLERY_FLOOR_Y,
  createGallerySandSurfaceSampler,
} from '../../../src/creatures/scorpion';
import { buildGalleryLookSample } from '../../../src/world/gallery';
import { WalkSimulation } from '../../../src/walk/simulation';
import { buildWholeTakeFallback } from '../../../src/perform/performer';

interface Solid {
  name: string;
  shape: 'box' | 'cylinder';
  centre: [number, number, number];
  size: [number, number, number];
  turn_y_deg?: number;
}

function loadArea7Solids(): Solid[] {
  const layout = JSON.parse(fs.readFileSync('world/layout.json', 'utf8'));
  const area7 = layout.areas.find((a: any) => String(a.id) === '7');
  return area7.solids.filter((s: Solid) => !/scorpion/i.test(s.name));
}

function rayHitsSolid(o: THREE.Vector3, d: THREE.Vector3, maxT: number, s: Solid): number | null {
  const rad = -((s.turn_y_deg || 0) * Math.PI) / 180;
  const c = Math.cos(rad);
  const sn = Math.sin(rad);
  const ox = o.x - s.centre[0], oy = o.y - s.centre[1], oz = o.z - s.centre[2];
  const lox = ox * c - oz * sn, loz = ox * sn + oz * c;
  const ldx = d.x * c - d.z * sn, ldz = d.x * sn + d.z * c;
  const hx = s.size[0] * 0.5, hy = s.size[1] * 0.5, hz = s.size[2] * 0.5;
  if (s.shape === 'cylinder') {
    const r = Math.min(hx, hz);
    const a = ldx * ldx + ldz * ldz;
    const b = 2 * (lox * ldx + loz * ldz);
    const cc = lox * lox + loz * loz - r * r;
    if (a < 1e-12) return null;
    const disc = b * b - 4 * a * cc;
    if (disc < 0) return null;
    const sq = Math.sqrt(disc);
    for (const t of [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]) {
      if (t > 1e-4 && t < maxT - 1e-4) {
        const y = oy + d.y * t;
        if (y >= -hy && y <= hy) return t;
      }
    }
    return null;
  }
  let tmin = 1e-4, tmax = maxT - 1e-4;
  const lo = [lox, oy, loz], ld = [ldx, d.y, ldz], h = [hx, hy, hz];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(ld[i]) < 1e-9) {
      if (lo[i] < -h[i] || lo[i] > h[i]) return null;
    } else {
      let t1 = (-h[i] - lo[i]) / ld[i];
      let t2 = (h[i] - lo[i]) / ld[i];
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}

function checkVisibility(
  eye: THREE.Vector3,
  yaw: number,
  pitch: number,
  target: THREE.Vector3,
  solids: Solid[],
) {
  const dir = target.clone().sub(eye);
  const dist = dir.length();
  dir.divideScalar(Math.max(dist, 1e-9));
  let hitName: string | null = null;
  let bestT = Infinity;
  for (const s of solids) {
    const t = rayHitsSolid(eye, dir, dist, s);
    if (t !== null && t < bestT) { bestT = t; hitName = s.name; }
  }
  const cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.05, 250);
  cam.position.copy(eye);
  cam.rotation.order = 'YXZ';
  cam.rotation.set(pitch, yaw, 0);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const local = target.clone().applyMatrix4(cam.matrixWorldInverse);
  const inFront = local.z < -0.05;
  const ndc = target.clone().project(cam);
  const inFrustum = inFront && Math.abs(ndc.x) <= 1.0 && Math.abs(ndc.y) <= 1.0;
  return { losClear: hitName === null, occluder: hitName, inFrustum, geomVisible: hitName === null && inFrustum };
}

function captureExpeditionEye() {
  const sim = new WalkSimulation(1);
  let emergedTick = -1;
  let fightStartTick = -1;
  const poseByTick = new Map<number, { tick: number; x: number; eyeY: number; z: number; yaw: number; pitch: number }>();
  const origStep = (sim as any).stepOneTick.bind(sim);
  (sim as any).stepOneTick = function (...args: any[]) {
    const res = origStep(...args);
    const s = sim.state;
    if (s.areaId === '7') {
      if (s.mechanisms.scorpionEmerged && emergedTick === -1) emergedTick = s.tick;
      if (s.stateId === 'gallery_scorpion_fight' && fightStartTick === -1) fightStartTick = s.tick;
      if (emergedTick !== -1 && s.tick >= emergedTick && s.tick <= emergedTick + 420) {
        poseByTick.set(s.tick, { tick: s.tick, x: s.walker.x, eyeY: s.walker.eyeY, z: s.walker.z, yaw: s.walker.yaw, pitch: s.walker.pitch });
      }
    }
    return res;
  };
  sim.runScript(buildWholeTakeFallback());
  return { emergedTick, fightStartTick, poseByTick };
}

function loadGlbMeshByName(glbPath: string, meshName?: string): THREE.BufferGeometry {
  const buf = fs.readFileSync(glbPath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binOff = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binOff);
  const binBuf = buf.subarray(binOff + 8, binOff + 8 + binLen);

  let meshObj = gltf.meshes[0];
  if (meshName) {
    const found = gltf.meshes.find((m: any) => m.name === meshName);
    if (!found) {
      // Also check node name -> mesh index
      const node = (gltf.nodes || []).find((n: any) => n.name === meshName && n.mesh !== undefined);
      if (node) meshObj = gltf.meshes[node.mesh];
      else throw new Error(`Mesh ${meshName} not found in ${glbPath}; available: ${gltf.meshes.map((m: any) => m.name).join(', ')}`);
    } else {
      meshObj = found;
    }
  }
  const prim = meshObj.primitives[0];
  const readAcc = (accIdx: number) => {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const off = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const numComp = acc.type === 'VEC3' ? 3 : acc.type === 'VEC2' ? 2 : 1;
    const total = acc.count * numComp;
    if (acc.componentType === 5126) {
      const a = new Float32Array(total);
      for (let i = 0; i < total; i++) a[i] = binBuf.readFloatLE(off + i * 4);
      return a;
    }
    if (acc.componentType === 5123) {
      const a = new Uint16Array(total);
      for (let i = 0; i < total; i++) a[i] = binBuf.readUInt16LE(off + i * 2);
      return a;
    }
    if (acc.componentType === 5125) {
      const a = new Uint32Array(total);
      for (let i = 0; i < total; i++) a[i] = binBuf.readUInt32LE(off + i * 4);
      return a;
    }
    throw new Error(`Unsupported componentType ${acc.componentType}`);
  };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(readAcc(prim.attributes.POSITION) as Float32Array, 3));
  if (prim.indices !== undefined) {
    geo.setIndex(new THREE.BufferAttribute(readAcc(prim.indices) as Uint16Array | Uint32Array, 1));
  }
  return geo;
}

function attachRealArchSand(galleryGroup: THREE.Object3D) {
  const placementFile = JSON.parse(fs.readFileSync('public/assets/gallery/architecture/placement.json', 'utf8'));
  const sandPlacings = placementFile.placements.filter((p: any) => p.part === 'sand');
  const geom = loadGlbMeshByName('public/assets/gallery/architecture/sand.glb');
  const mesh = new THREE.InstancedMesh(geom, new THREE.MeshBasicMaterial(), sandPlacings.length);
  mesh.name = 'arch_sand';
  sandPlacings.forEach((p: any, i: number) => {
    const m = new THREE.Matrix4().makeRotationY((p.turnYDeg * Math.PI) / 180);
    m.setPosition(p.position[0], p.position[1], p.position[2]);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  galleryGroup.add(mesh);
  galleryGroup.updateMatrixWorld(true);
}

interface SupportEval {
  minVertClrMm: number;
  minVertIdx: number;
  minVertPos: [number, number, number];
  minEdgeClrMm: number;
  minEdgePos: [number, number, number];
  worldLowestYClrMm: number;
  worldLowestYIdx: number;
  worldLowestYPos: [number, number, number];
}

function evalFullSupport(
  geo: THREE.BufferGeometry,
  mat: THREE.Matrix4,
  sandSampler: (x: number, z: number) => number,
): SupportEval {
  const pos = geo.getAttribute('position');
  const idx = geo.getIndex();
  const n = pos.count;
  const wx = new Float64Array(n);
  const wy = new Float64Array(n);
  const wz = new Float64Array(n);
  const me = mat.elements;

  let minVertClrMm = Infinity, minVertIdx = 0;
  let worldLowestY = Infinity, worldLowestYIdx = 0;

  for (let i = 0; i < n; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    const x = me[0] * lx + me[4] * ly + me[8] * lz + me[12];
    const y = me[1] * lx + me[5] * ly + me[9] * lz + me[13];
    const z = me[2] * lx + me[6] * ly + me[10] * lz + me[14];
    wx[i] = x; wy[i] = y; wz[i] = z;
    if (y < worldLowestY) { worldLowestY = y; worldLowestYIdx = i; }
    const clr = (y - sandSampler(x, z)) * 1000;
    if (clr < minVertClrMm) { minVertClrMm = clr; minVertIdx = i; }
  }

  const worldLowestYClrMm = (wy[worldLowestYIdx] - sandSampler(wx[worldLowestYIdx], wz[worldLowestYIdx])) * 1000;

  // Also sample triangle edge midpoints across the whole foot/tibia geometry
  let minEdgeClrMm = minVertClrMm;
  let minEdgePos: [number, number, number] = [wx[minVertIdx], wy[minVertIdx], wz[minVertIdx]];
  const triCount = idx ? idx.count / 3 : Math.floor(n / 3);
  for (let t = 0; t < triCount; t++) {
    const a = idx ? idx.getX(t * 3) : t * 3;
    const b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const pairs: [number, number][] = [[a, b], [b, c], [c, a]];
    for (const [u, v] of pairs) {
      // Only bother sampling edges near the lower half of the tibia
      if (Math.min(wy[u], wy[v]) > GALLERY_FLOOR_Y + 0.55) continue;
      const mx = 0.5 * (wx[u] + wx[v]);
      const my = 0.5 * (wy[u] + wy[v]);
      const mz = 0.5 * (wz[u] + wz[v]);
      const clr = (my - sandSampler(mx, mz)) * 1000;
      if (clr < minEdgeClrMm) {
        minEdgeClrMm = clr;
        minEdgePos = [mx, my, mz];
      }
    }
  }

  return {
    minVertClrMm,
    minVertIdx,
    minVertPos: [wx[minVertIdx], wy[minVertIdx], wz[minVertIdx]],
    minEdgeClrMm,
    minEdgePos,
    worldLowestYClrMm,
    worldLowestYIdx,
    worldLowestYPos: [wx[worldLowestYIdx], wy[worldLowestYIdx], wz[worldLowestYIdx]],
  };
}

function runGeometryMode(label: string, useHeroGlbTibia: boolean) {
  const cfg = JSON.parse(fs.readFileSync('config/showcase.json', 'utf8'));
  const seed = Number(cfg.seed ?? 1);
  const gallery = buildGalleryLookSample({ seed });
  attachRealArchSand(gallery.group);
  const sandSampler = createGallerySandSurfaceSampler(gallery.group, GALLERY_FLOOR_Y);

  const solids = loadArea7Solids();
  const { emergedTick, fightStartTick, poseByTick } = captureExpeditionEye();
  const fightPose = poseByTick.get(fightStartTick)!;

  const rig = new ScorpionRig(seed);
  const heroTibiaGeo = useHeroGlbTibia
    ? loadGlbMeshByName('public/assets/creatures/scorpion/scorpion.glb', 'scorpion_leg_tibia_mesh')
    : null;

  const legIds = ['L0', 'L1', 'L2', 'L3', 'R0', 'R1', 'R2', 'R3'];
  const meshes: Record<string, THREE.Mesh> = {};
  for (const id of legIds) {
    rig.root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.name === `scorpion_leg_${id}_tibia_mesh`) {
        if (heroTibiaGeo) o.geometry = heroTibiaGeo;
        meshes[id] = o;
      }
    });
  }

  // Geometry local bounds summary
  const sampleGeo = meshes['L0'].geometry;
  sampleGeo.computeBoundingBox();
  const geoBbox = sampleGeo.boundingBox!;

  rig.setGroundHeightSampler(sandSampler);
  rig.resetToRest();
  rig.setAction({ action: 'emerge' });

  type TickRec = {
    tick: number;
    stance: boolean;
    eval: SupportEval;
    mat: THREE.Matrix4;
    footTip: [number, number, number];
  };
  const hist: Record<string, TickRec[]> = {};
  for (const id of legIds) hist[id] = [];

  for (let tick = 0; tick <= 300; tick++) {
    if (tick > 0) rig.step();
    const tel = rig.readTelemetry();
    for (const leg of tel.legs) {
      const m = meshes[leg.id];
      hist[leg.id].push({
        tick,
        stance: leg.stance,
        eval: evalFullSupport(m.geometry, m.matrixWorld, sandSampler),
        mat: m.matrixWorld.clone(),
        footTip: leg.actualFootWorld,
      });
    }
  }

  let plantedTicks = 0;
  let minOverallClrMm = Infinity, minOverallInfo = '';
  let maxMinClrMm = -Infinity, maxMinClrInfo = '';
  let maxWorldLowClrMm = -Infinity, maxWorldLowInfo = '';
  let ticksWhereAnotherVertCloserBy1mm = 0;
  let ticksOver5mm = 0;
  let ticksOver10mm = 0;

  type SustainedGap = {
    legId: string;
    tStart: number;
    tEnd: number;
    ticks: number;
    minGapMm: number;
    maxGapMm: number;
    movingEyeVisibleTicks: number;
    fixedAisle0VisibleTicks: number;
  };
  const sustainedOver5mm: SustainedGap[] = [];
  const sustainedOver10mm: SustainedGap[] = [];

  // Fixed material point tracking (locked to min-clearance vertex at tStart of each planted interval)
  let maxFixedHorizMm = -1, maxFixedHorizInfo = '';
  let maxFixedClrMm = -Infinity, minFixedClrMm = Infinity;
  let minClrSwitches = 0, intervalsWithSwitch = 0;
  const vTmp = new THREE.Vector3();

  for (const id of legIds) {
    const arr = hist[id];
    const posAttr = meshes[id].geometry.getAttribute('position');
    let i = 0;
    while (i < arr.length) {
      if (!arr[i].stance) { i++; continue; }
      const s0 = i;
      while (i < arr.length && arr[i].stance) i++;
      const s1 = i - 1;

      const fixedIdx = arr[s0].eval.minVertIdx;
      const fixed0 = vTmp.fromBufferAttribute(posAttr, fixedIdx).applyMatrix4(arr[s0].mat).toArray() as [number, number, number];
      let prevIdx = fixedIdx;
      let switched = false;

      // Track contiguous runs >5mm and >10mm within this planted interval
      const flushRun = (thresh: number, list: SustainedGap[]) => {
        let rStart = -1;
        for (let k = s0; k <= s1 + 1; k++) {
          const ok = k <= s1 && arr[k].eval.minEdgeClrMm > thresh;
          if (ok && rStart < 0) rStart = k;
          if (!ok && rStart >= 0) {
            const len = k - rStart;
            if (len >= 3) {
              let mn = Infinity, mx = -Infinity, visM = 0, visF0 = 0;
              for (let j = rStart; j < k; j++) {
                const c = arr[j].eval.minEdgeClrMm;
                if (c < mn) mn = c;
                if (c > mx) mx = c;
                const pt = new THREE.Vector3(...arr[j].eval.minEdgePos);
                const expFrame = poseByTick.get(emergedTick + arr[j].tick) ?? fightPose;
                if (checkVisibility(new THREE.Vector3(expFrame.x, expFrame.eyeY, expFrame.z), expFrame.yaw, expFrame.pitch, pt, solids).geomVisible) visM++;
                if (checkVisibility(new THREE.Vector3(fightPose.x, fightPose.eyeY, fightPose.z), 0, 0, pt, solids).geomVisible) visF0++;
              }
              list.push({
                legId: id,
                tStart: arr[rStart].tick,
                tEnd: arr[k - 1].tick,
                ticks: len,
                minGapMm: Number(mn.toFixed(2)),
                maxGapMm: Number(mx.toFixed(2)),
                movingEyeVisibleTicks: visM,
                fixedAisle0VisibleTicks: visF0,
              });
            }
            rStart = -1;
          }
        }
      };
      flushRun(5.0, sustainedOver5mm);
      flushRun(10.0, sustainedOver10mm);

      for (let k = s0; k <= s1; k++) {
        const cur = arr[k];
        plantedTicks++;
        const e = cur.eval;
        if (e.minEdgeClrMm < minOverallClrMm) { minOverallClrMm = e.minEdgeClrMm; minOverallInfo = `${id}@t${cur.tick}`; }
        if (e.minEdgeClrMm > maxMinClrMm) { maxMinClrMm = e.minEdgeClrMm; maxMinClrInfo = `${id}@t${cur.tick}`; }
        if (e.worldLowestYClrMm > maxWorldLowClrMm) { maxWorldLowClrMm = e.worldLowestYClrMm; maxWorldLowInfo = `${id}@t${cur.tick}`; }
        if (e.worldLowestYClrMm - e.minEdgeClrMm > 1.0) ticksWhereAnotherVertCloserBy1mm++;
        if (e.minEdgeClrMm > 5.0) ticksOver5mm++;
        if (e.minEdgeClrMm > 10.0) ticksOver10mm++;

        if (e.minVertIdx !== prevIdx) { minClrSwitches++; switched = true; prevIdx = e.minVertIdx; }
        const fPos = vTmp.fromBufferAttribute(posAttr, fixedIdx).applyMatrix4(cur.mat).toArray() as [number, number, number];
        const fHoriz = Math.hypot(fPos[0] - fixed0[0], fPos[2] - fixed0[2]) * 1000;
        const fClr = (fPos[1] - sandSampler(fPos[0], fPos[2])) * 1000;
        if (fHoriz > maxFixedHorizMm) { maxFixedHorizMm = fHoriz; maxFixedHorizInfo = `${id} t${arr[s0].tick}..t${arr[s1].tick} @t${cur.tick} (idx ${fixedIdx})`; }
        if (fClr < minFixedClrMm) minFixedClrMm = fClr;
        if (fClr > maxFixedClrMm) maxFixedClrMm = fClr;
      }
      if (switched) intervalsWithSwitch++;
    }
  }

  // Spot-check R2@t85 and L1@t6
  const spotR2 = hist['R2'][85];
  const spotL1 = hist['L1'][6];

  return {
    label,
    useHeroGlbTibia,
    tibiaLocalYRangeMm: [Number((geoBbox.min.y * 1000).toFixed(2)), Number((geoBbox.max.y * 1000).toFixed(2))],
    plantedTicks,
    fullSupportSignedClearanceMm: {
      min: Number(minOverallClrMm.toFixed(3)), minInfo: minOverallInfo,
      max: Number(maxMinClrMm.toFixed(3)), maxInfo: maxMinClrInfo,
      maxWorldLowestYOnly: Number(maxWorldLowClrMm.toFixed(3)), maxWorldLowInfo,
      ticksWhereOtherVertCloserByGt1mm: ticksWhereAnotherVertCloserBy1mm,
      ticksOver5mm,
      ticksOver10mm,
    },
    sustainedUnsupportedIntervals: {
      over5mmCount: sustainedOver5mm.length,
      over5mmVisibleMovingEye: sustainedOver5mm.filter((x) => x.movingEyeVisibleTicks > 0).length,
      over10mmCount: sustainedOver10mm.length,
      over10mmVisibleMovingEye: sustainedOver10mm.filter((x) => x.movingEyeVisibleTicks > 0).length,
      topOver10mm: sustainedOver10mm.sort((a, b) => b.maxGapMm - a.maxGapMm).slice(0, 5),
      topOver5mm: sustainedOver5mm.sort((a, b) => b.maxGapMm - a.maxGapMm).slice(0, 5),
    },
    fixedMaterialVertexTracking: {
      maxHorizDispMm: Number(maxFixedHorizMm.toFixed(3)),
      maxHorizInfo: maxFixedHorizInfo,
      signedClrRangeMm: [Number(minFixedClrMm.toFixed(3)), Number(maxFixedClrMm.toFixed(3))],
      intervalsWithMinClrVertSwitch: intervalsWithSwitch,
      totalMinClrVertSwitches: minClrSwitches,
    },
    spotChecks: {
      R2_t85: {
        stance: spotR2.stance,
        minEdgeClrMm: Number(spotR2.eval.minEdgeClrMm.toFixed(3)),
        worldLowestYClrMm: Number(spotR2.eval.worldLowestYClrMm.toFixed(3)),
        minVertIdx: spotR2.eval.minVertIdx,
        worldLowestYIdx: spotR2.eval.worldLowestYIdx,
      },
      L1_t6: {
        stance: spotL1.stance,
        minEdgeClrMm: Number(spotL1.eval.minEdgeClrMm.toFixed(3)),
        worldLowestYClrMm: Number(spotL1.eval.worldLowestYClrMm.toFixed(3)),
        minVertIdx: spotL1.eval.minVertIdx,
        worldLowestYIdx: spotL1.eval.worldLowestYIdx,
      },
    },
  };
}

const tag = process.argv[2] || 'r46';
const outFile = process.argv[3] || 'out/work/scorpion_r49/result.json';
const res = {
  proceduralStandInTibia: runGeometryMode(`${tag}_procedural_tibia`, false),
  realHeroGlbTibia: runGeometryMode(`${tag}_hero_glb_tibia`, true),
};
fs.writeFileSync(outFile, JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 2));

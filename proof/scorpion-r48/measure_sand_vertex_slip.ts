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

  let tmin = 1e-4;
  let tmax = maxT - 1e-4;
  const lo = [lox, oy, loz];
  const ld = [ldx, d.y, ldz];
  const h = [hx, hy, hz];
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
): { losClear: boolean; occluder: string | null; inFrustum: boolean; geomVisible: boolean } {
  const dir = target.clone().sub(eye);
  const dist = dir.length();
  dir.divideScalar(Math.max(dist, 1e-9));
  let hitName: string | null = null;
  let bestT = Infinity;
  for (const s of solids) {
    const t = rayHitsSolid(eye, dir, dist, s);
    if (t !== null && t < bestT) {
      bestT = t;
      hitName = s.name;
    }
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
  return {
    losClear: hitName === null,
    occluder: hitName,
    inFrustum,
    geomVisible: hitName === null && inFrustum,
  };
}

function captureExpeditionEye() {
  const sim = new WalkSimulation(1);
  let emergedTick = -1;
  let fightStartTick = -1;
  const poseByTick = new Map<number, { tick: number; x: number; eyeY: number; z: number; yaw: number; pitch: number; stateId: string }>();
  const origStep = (sim as any).stepOneTick.bind(sim);
  (sim as any).stepOneTick = function (...args: any[]) {
    const res = origStep(...args);
    const s = sim.state;
    if (s.areaId === '7') {
      if (s.mechanisms.scorpionEmerged && emergedTick === -1) emergedTick = s.tick;
      if (s.stateId === 'gallery_scorpion_fight' && fightStartTick === -1) fightStartTick = s.tick;
      if (emergedTick !== -1 && s.tick >= emergedTick && s.tick <= emergedTick + 420) {
        poseByTick.set(s.tick, {
          tick: s.tick,
          x: s.walker.x,
          eyeY: s.walker.eyeY,
          z: s.walker.z,
          yaw: s.walker.yaw,
          pitch: s.walker.pitch,
          stateId: s.stateId,
        });
      }
    }
    return res;
  };
  sim.runScript(buildWholeTakeFallback());
  return { emergedTick, fightStartTick, poseByTick };
}

function getTibiaMesh(rig: ScorpionRig, legId: string): THREE.Mesh {
  let found: THREE.Mesh | null = null;
  const name = `scorpion_leg_${legId}_tibia_mesh`;
  rig.root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.name === name) found = o;
  });
  if (!found) throw new Error(`Missing mesh ${name}`);
  return found;
}

function findLowestVertex(mesh: THREE.Mesh): { idx: number; pos: [number, number, number] } {
  const pos = mesh.geometry.getAttribute('position');
  const m = mesh.matrixWorld;
  const v = new THREE.Vector3();
  let bestIdx = 0;
  let minY = Infinity;
  let bx = 0, bz = 0;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m);
    if (v.y < minY) {
      minY = v.y;
      bestIdx = i;
      bx = v.x;
      bz = v.z;
    }
  }
  return { idx: bestIdx, pos: [bx, minY, bz] };
}

function loadGlbGeometry(glbPath: string): THREE.BufferGeometry {
  const buf = fs.readFileSync(glbPath);
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546c67) throw new Error(`Not a GLB file: ${glbPath}`);
  const jsonLen = buf.readUInt32LE(12);
  const jsonStr = buf.subarray(20, 20 + jsonLen).toString('utf8');
  const gltf = JSON.parse(jsonStr);
  const binOff = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binOff);
  const binBuf = buf.subarray(binOff + 8, binOff + 8 + binLen);

  const prim = gltf.meshes[0].primitives[0];
  const readAccessor = (accIdx: number) => {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const byteOff = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const numComp = acc.type === 'VEC3' ? 3 : acc.type === 'VEC2' ? 2 : 1;
    const total = acc.count * numComp;
    if (acc.componentType === 5126) {
      const out = new Float32Array(total);
      for (let i = 0; i < total; i++) out[i] = binBuf.readFloatLE(byteOff + i * 4);
      return out;
    }
    if (acc.componentType === 5123) {
      const out = new Uint16Array(total);
      for (let i = 0; i < total; i++) out[i] = binBuf.readUInt16LE(byteOff + i * 2);
      return out;
    }
    if (acc.componentType === 5125) {
      const out = new Uint32Array(total);
      for (let i = 0; i < total; i++) out[i] = binBuf.readUInt32LE(byteOff + i * 4);
      return out;
    }
    throw new Error(`Unsupported componentType ${acc.componentType}`);
  };

  const geo = new THREE.BufferGeometry();
  const posArr = readAccessor(prim.attributes.POSITION) as Float32Array;
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  if (prim.indices !== undefined) {
    const idxArr = readAccessor(prim.indices) as Uint16Array | Uint32Array;
    geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
  }
  return geo;
}

function attachRealArchSand(galleryGroup: THREE.Object3D): { instances: number; tris: number } {
  const placementFile = JSON.parse(
    fs.readFileSync('public/assets/gallery/architecture/placement.json', 'utf8'),
  );
  const sandPlacings = placementFile.placements.filter((p: any) => p.part === 'sand');
  if (sandPlacings.length === 0) throw new Error('No sand placement in placement.json');
  const geom = loadGlbGeometry('public/assets/gallery/architecture/sand.glb');
  const mat = new THREE.MeshBasicMaterial();
  const mesh = new THREE.InstancedMesh(geom, mat, sandPlacings.length);
  mesh.name = 'arch_sand';
  sandPlacings.forEach((p: any, i: number) => {
    const m = new THREE.Matrix4().makeRotationY((p.turnYDeg * Math.PI) / 180);
    m.setPosition(p.position[0], p.position[1], p.position[2]);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  galleryGroup.add(mesh);
  galleryGroup.updateMatrixWorld(true);
  const idx = geom.getIndex();
  const tris = idx ? idx.count / 3 : geom.getAttribute('position').count / 3;
  return { instances: sandPlacings.length, tris };
}

function runCheck(label: string, outPath: string) {
  const cfg = JSON.parse(fs.readFileSync('config/showcase.json', 'utf8'));
  const seed = Number(cfg.seed ?? 1);
  const gallery = buildGalleryLookSample({ seed });
  const sandMeta = attachRealArchSand(gallery.group);
  const sandObj = gallery.group.getObjectByName('arch_sand');
  if (!sandObj) throw new Error('arch_sand mesh missing after attachRealArchSand');
  const sandSampler = createGallerySandSurfaceSampler(gallery.group, GALLERY_FLOOR_Y);

  const solids = loadArea7Solids();
  const { emergedTick, fightStartTick, poseByTick } = captureExpeditionEye();
  const fightPose = poseByTick.get(fightStartTick)!;

  const rig = new ScorpionRig(seed);
  rig.setGroundHeightSampler(sandSampler);
  rig.resetToRest();
  rig.setAction({ action: 'emerge' });

  const totalTicks = 300;
  const legIds = ['L0', 'L1', 'L2', 'L3', 'R0', 'R1', 'R2', 'R3'];
  const meshes: Record<string, THREE.Mesh> = {};
  for (const id of legIds) meshes[id] = getTibiaMesh(rig, id);

  let minSandDeltaMm = Infinity;
  let maxSandDeltaMm = -Infinity;
  let nonZeroSandSamples = 0;
  let totalFootSamples = 0;

  type TickLeg = {
    tick: number;
    stance: boolean;
    footTip: [number, number, number];
    lowestIdx: number;
    lowestPos: [number, number, number];
    lowestSandY: number;
    bayTuck: number;
    meshWorldMat: THREE.Matrix4;
  };
  const hist: Record<string, TickLeg[]> = {};
  for (const id of legIds) hist[id] = [];

  for (let tick = 0; tick <= totalTicks; tick++) {
    if (tick > 0) rig.step();
    const tel = rig.readTelemetry();
    const bx = tel.bodyWorld[0];
    const bz = tel.bodyWorld[2];
    const xClear = Math.max(0, Math.min(1, (bx - -0.9) / 0.9));
    const zClear = Math.max(0, Math.min(1, (bz - -102.0) / 1.4));
    const bayTuck = 1 - xClear * zClear;

    for (const leg of tel.legs) {
      const mesh = meshes[leg.id];
      const low = findLowestVertex(mesh);
      const sy = sandSampler(low.pos[0], low.pos[2]);
      const deltaMm = (sy - GALLERY_FLOOR_Y) * 1000;
      if (deltaMm < minSandDeltaMm) minSandDeltaMm = deltaMm;
      if (deltaMm > maxSandDeltaMm) maxSandDeltaMm = deltaMm;
      if (deltaMm > 0.01) nonZeroSandSamples++;
      totalFootSamples++;

      hist[leg.id].push({
        tick,
        stance: leg.stance,
        footTip: leg.actualFootWorld,
        lowestIdx: low.idx,
        lowestPos: low.pos,
        lowestSandY: sy,
        bayTuck,
        meshWorldMat: mesh.matrixWorld.clone(),
      });
    }
  }

  let plantedIntervals = 0;
  let plantedTicks = 0;
  let intervalsWithLowestSwitch = 0;
  let totalLowestSwitches = 0;

  type WorstRec = {
    valueMm: number;
    legId: string;
    interval: string;
    tick: number;
    fixedVertexIdx: number;
    instVertexIdx: number;
    worldPos: [number, number, number];
    sandY: number;
    bayTuck: number;
  };
  const emptyRec = (init: number): WorstRec => ({
    valueMm: init,
    legId: '',
    interval: '',
    tick: -1,
    fixedVertexIdx: -1,
    instVertexIdx: -1,
    worldPos: [0, 0, 0],
    sandY: GALLERY_FLOOR_Y,
    bayTuck: 0,
  });

  const worstFixedHoriz = emptyRec(-1);
  const worstFixedOneTickHoriz = emptyRec(-1);
  const worstFixedMinClr = emptyRec(Infinity);
  const worstFixedMaxClr = emptyRec(-Infinity);

  const worstInstHoriz = emptyRec(-1);
  const worstInstMinClr = emptyRec(Infinity);
  const worstInstMaxClr = emptyRec(-Infinity);

  const worstTipHoriz = emptyRec(-1);

  const vTmp = new THREE.Vector3();

  for (const id of legIds) {
    const arr = hist[id];
    const posAttr = meshes[id].geometry.getAttribute('position');
    let i = 0;
    while (i < arr.length) {
      if (!arr[i].stance) { i++; continue; }
      plantedIntervals++;
      const s0 = i;
      while (i < arr.length && arr[i].stance) i++;
      const s1 = i - 1;
      const intervalStr = `t${arr[s0].tick}..t${arr[s1].tick}`;

      const fixedIdx = arr[s0].lowestIdx;
      const fixed0 = vTmp.fromBufferAttribute(posAttr, fixedIdx).applyMatrix4(arr[s0].meshWorldMat).toArray() as [number, number, number];
      let prevFixed = fixed0;

      const inst0 = arr[s0].lowestPos;
      const tip0 = arr[s0].footTip;
      let prevLowestIdx = arr[s0].lowestIdx;
      let switchedHere = false;

      for (let k = s0; k <= s1; k++) {
        const cur = arr[k];
        plantedTicks++;

        // Fixed material vertex
        const fPos = vTmp.fromBufferAttribute(posAttr, fixedIdx).applyMatrix4(cur.meshWorldMat).toArray() as [number, number, number];
        const fSandY = sandSampler(fPos[0], fPos[2]);
        const fHorizMm = Math.hypot(fPos[0] - fixed0[0], fPos[2] - fixed0[2]) * 1000;
        const fStepMm = k > s0 ? Math.hypot(fPos[0] - prevFixed[0], fPos[2] - prevFixed[2]) * 1000 : 0;
        const fClrMm = (fPos[1] - fSandY) * 1000;
        prevFixed = fPos;

        if (fHorizMm > worstFixedHoriz.valueMm) {
          Object.assign(worstFixedHoriz, { valueMm: fHorizMm, legId: id, interval: intervalStr, tick: cur.tick, fixedVertexIdx: fixedIdx, instVertexIdx: cur.lowestIdx, worldPos: fPos, sandY: fSandY, bayTuck: cur.bayTuck });
        }
        if (fStepMm > worstFixedOneTickHoriz.valueMm) {
          Object.assign(worstFixedOneTickHoriz, { valueMm: fStepMm, legId: id, interval: intervalStr, tick: cur.tick, fixedVertexIdx: fixedIdx, instVertexIdx: cur.lowestIdx, worldPos: fPos, sandY: fSandY, bayTuck: cur.bayTuck });
        }
        if (fClrMm < worstFixedMinClr.valueMm) {
          Object.assign(worstFixedMinClr, { valueMm: fClrMm, legId: id, interval: intervalStr, tick: cur.tick, fixedVertexIdx: fixedIdx, instVertexIdx: cur.lowestIdx, worldPos: fPos, sandY: fSandY, bayTuck: cur.bayTuck });
        }
        if (fClrMm > worstFixedMaxClr.valueMm) {
          Object.assign(worstFixedMaxClr, { valueMm: fClrMm, legId: id, interval: intervalStr, tick: cur.tick, fixedVertexIdx: fixedIdx, instVertexIdx: cur.lowestIdx, worldPos: fPos, sandY: fSandY, bayTuck: cur.bayTuck });
        }

        // Instantaneous lowest vertex
        if (cur.lowestIdx !== prevLowestIdx) {
          totalLowestSwitches++;
          switchedHere = true;
          prevLowestIdx = cur.lowestIdx;
        }
        const iHorizMm = Math.hypot(cur.lowestPos[0] - inst0[0], cur.lowestPos[2] - inst0[2]) * 1000;
        const iClrMm = (cur.lowestPos[1] - cur.lowestSandY) * 1000;

        if (iHorizMm > worstInstHoriz.valueMm) {
          Object.assign(worstInstHoriz, { valueMm: iHorizMm, legId: id, interval: intervalStr, tick: cur.tick, fixedVertexIdx: fixedIdx, instVertexIdx: cur.lowestIdx, worldPos: cur.lowestPos, sandY: cur.lowestSandY, bayTuck: cur.bayTuck });
        }
        if (iClrMm < worstInstMinClr.valueMm) {
          Object.assign(worstInstMinClr, { valueMm: iClrMm, legId: id, interval: intervalStr, tick: cur.tick, fixedVertexIdx: fixedIdx, instVertexIdx: cur.lowestIdx, worldPos: cur.lowestPos, sandY: cur.lowestSandY, bayTuck: cur.bayTuck });
        }
        if (iClrMm > worstInstMaxClr.valueMm) {
          Object.assign(worstInstMaxClr, { valueMm: iClrMm, legId: id, interval: intervalStr, tick: cur.tick, fixedVertexIdx: fixedIdx, instVertexIdx: cur.lowestIdx, worldPos: cur.lowestPos, sandY: cur.lowestSandY, bayTuck: cur.bayTuck });
        }

        const tHorizMm = Math.hypot(cur.footTip[0] - tip0[0], cur.footTip[2] - tip0[2]) * 1000;
        if (tHorizMm > worstTipHoriz.valueMm) {
          Object.assign(worstTipHoriz, { valueMm: tHorizMm, legId: id, interval: intervalStr, tick: cur.tick, fixedVertexIdx: fixedIdx, instVertexIdx: cur.lowestIdx, worldPos: cur.footTip, sandY: sandSampler(cur.footTip[0], cur.footTip[2]), bayTuck: cur.bayTuck });
        }
      }
      if (switchedHere) intervalsWithLowestSwitch++;
    }
  }

  const evalEye = (rec: WorstRec) => {
    const pt = new THREE.Vector3(rec.worldPos[0], rec.worldPos[1], rec.worldPos[2]);
    const expTick = emergedTick + rec.tick;
    const expFrame = poseByTick.get(expTick) ?? fightPose;
    return {
      expTick,
      movingExpEye: checkVisibility(
        new THREE.Vector3(expFrame.x, expFrame.eyeY, expFrame.z),
        expFrame.yaw,
        expFrame.pitch,
        pt,
        solids,
      ),
      fixedFightResidualYaw: checkVisibility(
        new THREE.Vector3(fightPose.x, fightPose.eyeY, fightPose.z),
        fightPose.yaw,
        fightPose.pitch,
        pt,
        solids,
      ),
      fixedFightAisleYaw0: checkVisibility(
        new THREE.Vector3(fightPose.x, fightPose.eyeY, fightPose.z),
        0,
        0,
        pt,
        solids,
      ),
    };
  };

  const roundRec = (r: WorstRec) => ({
    ...r,
    valueMm: Number(r.valueMm.toFixed(3)),
    worldPos: r.worldPos.map((x) => Number(x.toFixed(4))),
    sandY: Number(r.sandY.toFixed(4)),
    bayTuck: Number(r.bayTuck.toFixed(3)),
    eyeVisibility: evalEye(r),
  });

  const out = {
    label,
    seed,
    sandVerification: {
      archSandMeshPresent: true,
      sandInstances: sandMeta.instances,
      sandTriangles: sandMeta.tris,
      totalFootSamples,
      nonZeroSandSamples,
      minSandAboveFloorMm: Number(minSandDeltaMm.toFixed(2)),
      maxSandAboveFloorMm: Number(maxSandDeltaMm.toFixed(2)),
    },
    plantedSummary: {
      plantedIntervals,
      plantedTicks,
      intervalsWithLowestSwitch,
      totalLowestSwitches,
    },
    fixedMaterialVertex: {
      worstHorizDisp: roundRec(worstFixedHoriz),
      worstOneTickHorizStep: roundRec(worstFixedOneTickHoriz),
      minSignedClearance: roundRec(worstFixedMinClr),
      maxSignedClearance: roundRec(worstFixedMaxClr),
    },
    instantaneousLowestVertex: {
      worstHorizDisp: roundRec(worstInstHoriz),
      minSignedClearance: roundRec(worstInstMinClr),
      maxSignedClearance: roundRec(worstInstMaxClr),
    },
    footTipRef: {
      worstHorizDisp: roundRec(worstTipHoriz),
    },
  };

  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log(`=== ${label} ===`);
  console.log('sand:', JSON.stringify(out.sandVerification));
  console.log('planted:', JSON.stringify(out.plantedSummary));
  console.log('FIXED worstHoriz:', JSON.stringify(out.fixedMaterialVertex.worstHorizDisp));
  console.log('FIXED worst1Tick:', JSON.stringify(out.fixedMaterialVertex.worstOneTickHorizStep));
  console.log('FIXED minClr:', JSON.stringify(out.fixedMaterialVertex.minSignedClearance));
  console.log('FIXED maxClr:', JSON.stringify(out.fixedMaterialVertex.maxSignedClearance));
  console.log('INST  worstHoriz:', JSON.stringify(out.instantaneousLowestVertex.worstHorizDisp));
  console.log('INST  minClr:', JSON.stringify(out.instantaneousLowestVertex.minSignedClearance));
  console.log('INST  maxClr:', JSON.stringify(out.instantaneousLowestVertex.maxSignedClearance));
  console.log('TIP   worstHoriz:', JSON.stringify(out.footTipRef.worstHorizDisp));
}

runCheck(process.argv[2] || 'r46', process.argv[3] || 'out/work/scorpion_r48/result.json');

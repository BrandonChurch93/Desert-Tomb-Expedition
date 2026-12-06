import * as THREE from 'three';
import fs from 'node:fs';
import {
  ScorpionRig,
  GALLERY_FLOOR_Y,
  createGallerySandSurfaceSampler,
} from '../../../src/creatures/scorpion';
import { buildGalleryLookSample } from '../../../src/world/gallery';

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

function makeCam(pos: [number, number, number], lookAt: [number, number, number]) {
  const cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.05, 250);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.up.set(0, 1, 0);
  cam.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

function projectPx(cam: THREE.PerspectiveCamera, pt: THREE.Vector3) {
  const local = pt.clone().applyMatrix4(cam.matrixWorldInverse);
  const inFront = local.z < -0.05;
  const ndc = pt.clone().project(cam);
  const inFrustum = inFront && Math.abs(ndc.x) <= 1.0 && Math.abs(ndc.y) <= 1.0;
  const pxX = (ndc.x * 0.5 + 0.5) * 1920;
  const pxY = (0.5 - ndc.y * 0.5) * 1080;
  return { inFront, inFrustum, pxX, pxY };
}

function checkPointCam(
  cam: THREE.PerspectiveCamera,
  ptA: THREE.Vector3,
  ptB: THREE.Vector3,
  solids: Solid[],
) {
  const eye = cam.position;
  const dir = ptB.clone().sub(eye);
  const distM = dir.length();
  dir.divideScalar(Math.max(distM, 1e-9));
  let occluder: string | null = null;
  let bestT = Infinity;
  for (const s of solids) {
    const t = rayHitsSolid(eye, dir, distM, s);
    if (t !== null && t < bestT) { bestT = t; occluder = s.name; }
  }
  const pA = projectPx(cam, ptA);
  const pB = projectPx(cam, ptB);
  const dispPx = Math.hypot(pB.pxX - pA.pxX, pB.pxY - pA.pxY);
  return {
    distM: Number(distM.toFixed(3)),
    losClear: occluder === null,
    occluder,
    inFrustum: pB.inFrustum,
    projPx: Number(dispPx.toFixed(2)),
  };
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
    if (found) meshObj = found;
    else {
      const node = (gltf.nodes || []).find((n: any) => n.name === meshName && n.mesh !== undefined);
      if (!node) throw new Error(`Mesh ${meshName} not found in ${glbPath}`);
      meshObj = gltf.meshes[node.mesh];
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
    const a = new Uint32Array(total);
    for (let i = 0; i < total; i++) a[i] = binBuf.readUInt32LE(off + i * 4);
    return a;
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

function findMinClrVert(
  geo: THREE.BufferGeometry,
  mat: THREE.Matrix4,
  sandSampler: (x: number, z: number) => number,
) {
  const pos = geo.getAttribute('position');
  const me = mat.elements;
  let minClrMm = Infinity, bestIdx = 0;
  let bx = 0, by = 0, bz = 0, bSand = GALLERY_FLOOR_Y;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    const x = me[0] * lx + me[4] * ly + me[8] * lz + me[12];
    const y = me[1] * lx + me[5] * ly + me[9] * lz + me[13];
    const z = me[2] * lx + me[6] * ly + me[10] * lz + me[14];
    const sy = sandSampler(x, z);
    const clr = (y - sy) * 1000;
    if (clr < minClrMm) { minClrMm = clr; bestIdx = i; bx = x; by = y; bz = z; bSand = sy; }
  }
  return { idx: bestIdx, pos: new THREE.Vector3(bx, by, bz), sandY: bSand, clrMm: minClrMm };
}

function getVertWorld(geo: THREE.BufferGeometry, mat: THREE.Matrix4, idx: number) {
  const pos = geo.getAttribute('position');
  return new THREE.Vector3().fromBufferAttribute(pos, idx).applyMatrix4(mat);
}

function runR50(label: string, outPath: string) {
  const cfg = JSON.parse(fs.readFileSync('config/showcase.json', 'utf8'));
  const seed = Number(cfg.seed ?? 1);
  const gallery = buildGalleryLookSample({ seed });
  attachRealArchSand(gallery.group);
  const sandSampler = createGallerySandSurfaceSampler(gallery.group, GALLERY_FLOOR_Y);
  const solids = loadArea7Solids();

  const rig = new ScorpionRig(seed);
  const heroTibiaGeo = loadGlbMeshByName('public/assets/creatures/scorpion/scorpion.glb', 'scorpion_leg_tibia_mesh');
  const legIds = ['L0', 'L1', 'L2', 'L3', 'R0', 'R1', 'R2', 'R3'];
  const meshes: Record<string, THREE.Mesh> = {};
  for (const id of legIds) {
    rig.root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.name === `scorpion_leg_${id}_tibia_mesh`) {
        o.geometry = heroTibiaGeo;
        meshes[id] = o;
      }
    });
  }

  rig.setGroundHeightSampler(sandSampler);
  rig.resetToRest();
  rig.setAction({ action: 'emerge' });

  // Ordinary player eye cameras (1920x1080, 62 deg FOV, eyeY = -1.85 m = 1.65 m above floor)
  const cams = {
    approachFront: makeCam([0.0, -1.85, -94.5], [0.0, -3.1, -99.8]),
    approachSide: makeCam([2.8, -1.85, -99.5], [0.0, -3.2, -99.8]),
    hissFront: makeCam([0.0, -1.85, -96.0], [0.0, -3.1, -98.8]),
    hissSide: makeCam([2.8, -1.85, -98.5], [0.0, -3.2, -98.8]),
  };

  type Snap = {
    tick: number;
    stance: boolean;
    mat: THREE.Matrix4;
    minV: ReturnType<typeof findMinClrVert>;
  };

  const runPhase = (ticks: number, startTickOffset: number) => {
    const hist: Record<string, Snap[]> = {};
    for (const id of legIds) hist[id] = [];
    for (let t = 0; t <= ticks; t++) {
      if (t > 0) rig.step();
      const tel = rig.readTelemetry();
      for (const leg of tel.legs) {
        const m = meshes[leg.id];
        hist[leg.id].push({
          tick: startTickOffset + t,
          stance: leg.stance,
          mat: m.matrixWorld.clone(),
          minV: findMinClrVert(m.geometry, m.matrixWorld, sandSampler),
        });
      }
    }
    return hist;
  };

  // Phase 1: emerge (ticks 0..300)
  const emergeHist = runPhase(300, 0);
  // Phase 2: hiss at fight station (ticks h0..h120)
  rig.setAction({ action: 'hiss' });
  const hissHist = runPhase(120, 0);

  const summarizePhase = (
    hist: Record<string, Snap[]>,
    frontCam: THREE.PerspectiveCamera,
    sideCam: THREE.PerspectiveCamera,
  ) => {
    let worstPen = { clrMm: Infinity, legId: '', tick: -1, interval: '', pos: new THREE.Vector3(), sandY: 0, idx: -1 };
    let worstFixedSlip = { mm: -1, legId: '', tick: -1, interval: '', p0: new THREE.Vector3(), p1: new THREE.Vector3(), idx: -1, patchMmAtSameTick: 0, patchIdxAtSameTick: -1 };
    let worstPatchSlip = { mm: -1, legId: '', tick: -1, interval: '', p0: new THREE.Vector3(), p1: new THREE.Vector3(), idx0: -1, idx1: -1, fixedMmAtSameTick: 0 };

    for (const id of legIds) {
      const arr = hist[id];
      let i = 0;
      while (i < arr.length) {
        if (!arr[i].stance) { i++; continue; }
        const s0 = i;
        while (i < arr.length && arr[i].stance) i++;
        const s1 = i - 1;
        const intv = `t${arr[s0].tick}..t${arr[s1].tick}`;
        const fixedIdx = arr[s0].minV.idx;
        const fixedP0 = getVertWorld(heroTibiaGeo, arr[s0].mat, fixedIdx);
        const patchP0 = arr[s0].minV.pos;

        for (let k = s0; k <= s1; k++) {
          const cur = arr[k];
          if (cur.minV.clrMm < worstPen.clrMm) {
            worstPen = { clrMm: cur.minV.clrMm, legId: id, tick: cur.tick, interval: intv, pos: cur.minV.pos, sandY: cur.minV.sandY, idx: cur.minV.idx };
          }
          const fixedP1 = getVertWorld(heroTibiaGeo, cur.mat, fixedIdx);
          const fMm = Math.hypot(fixedP1.x - fixedP0.x, fixedP1.z - fixedP0.z) * 1000;
          const patchMm = Math.hypot(cur.minV.pos.x - patchP0.x, cur.minV.pos.z - patchP0.z) * 1000;

          if (fMm > worstFixedSlip.mm) {
            worstFixedSlip = { mm: fMm, legId: id, tick: cur.tick, interval: intv, p0: fixedP0, p1: fixedP1, idx: fixedIdx, patchMmAtSameTick: patchMm, patchIdxAtSameTick: cur.minV.idx };
          }
          if (patchMm > worstPatchSlip.mm) {
            worstPatchSlip = { mm: patchMm, legId: id, tick: cur.tick, interval: intv, p0: patchP0, p1: cur.minV.pos, idx0: fixedIdx, idx1: cur.minV.idx, fixedMmAtSameTick: fMm };
          }
        }
      }
    }

    const penSurfacePt = new THREE.Vector3(worstPen.pos.x, worstPen.sandY, worstPen.pos.z);
    return {
      worstPenetration: {
        legId: worstPen.legId,
        interval: worstPen.interval,
        tick: worstPen.tick,
        vertIdx: worstPen.idx,
        signedClrMm: Number(worstPen.clrMm.toFixed(3)),
        worldPos: worstPen.pos.toArray().map((x) => Number(x.toFixed(4))),
        frontEye: checkPointCam(frontCam, penSurfacePt, worstPen.pos, solids),
        sideEye: checkPointCam(sideCam, penSurfacePt, worstPen.pos, solids),
      },
      worstSameMaterialPointSlip: {
        legId: worstFixedSlip.legId,
        interval: worstFixedSlip.interval,
        tick: worstFixedSlip.tick,
        fixedVertIdx: worstFixedSlip.idx,
        horizDispMm: Number(worstFixedSlip.mm.toFixed(3)),
        movingContactPatchDispMmAtSameTick: Number(worstFixedSlip.patchMmAtSameTick.toFixed(3)),
        movingContactPatchVertIdx: worstFixedSlip.patchIdxAtSameTick,
        frontEye: checkPointCam(frontCam, worstFixedSlip.p0, worstFixedSlip.p1, solids),
        sideEye: checkPointCam(sideCam, worstFixedSlip.p0, worstFixedSlip.p1, solids),
      },
      worstMovingContactPatchSlip: {
        legId: worstPatchSlip.legId,
        interval: worstPatchSlip.interval,
        tick: worstPatchSlip.tick,
        startVertIdx: worstPatchSlip.idx0,
        endVertIdx: worstPatchSlip.idx1,
        horizDispMm: Number(worstPatchSlip.mm.toFixed(3)),
        sameMaterialPointDispMmAtSameTick: Number(worstPatchSlip.fixedMmAtSameTick.toFixed(3)),
        frontEye: checkPointCam(frontCam, worstPatchSlip.p0, worstPatchSlip.p1, solids),
        sideEye: checkPointCam(sideCam, worstPatchSlip.p0, worstPatchSlip.p1, solids),
      },
    };
  };

  const out = {
    label,
    heroGlb: 'public/assets/creatures/scorpion/scorpion.glb (scorpion_leg_tibia_mesh)',
    sandMesh: 'public/assets/gallery/architecture/sand.glb (1722 tris, placement.json)',
    resolution: '1920x1080, 62 deg vFOV, ordinary player eyeY = -1.85 m',
    approach: summarizePhase(emergeHist, cams.approachFront, cams.approachSide),
    hiss: summarizePhase(hissHist, cams.hissFront, cams.hissSide),
  };

  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log(`=== ${label} ===`);
  console.log(JSON.stringify(out, null, 2));
}

runR50(process.argv[2] || 'r46', process.argv[3] || 'out/work/scorpion_r50/result.json');

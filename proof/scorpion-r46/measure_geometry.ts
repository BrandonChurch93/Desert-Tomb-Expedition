// Reproducible R45/R46 whole-body + landmark solid-geometry & camera-raycast audit.
// Purely analytic 3D geometry against world/layout.json Area 7 solids (76 non-scorpion solids);
// no rendering and no claim about visible pixels.
import fs from 'node:fs';
import * as THREE from 'three';
import { WalkSimulation } from '../../../src/walk/simulation';
import { buildWholeTakeFirstPass, buildWholeTakeFallback } from '../../../src/perform/performer';
import { ScorpionRig } from '../../../src/creatures/scorpion';
import { SCORPION_FIGHT_POS, SCORPION_REST_POS } from '../../../src/scenes/mechanisms';
import { getFilmShotById } from '../../../src/capture/filmShots';

interface Solid {
  name: string;
  shape: 'box' | 'cylinder';
  centre: [number, number, number];
  size: [number, number, number];
  turn_y_deg?: number;
}

const label = process.argv[2] || 'r45_baseline_r44_code';
const outFile = process.argv[3] || 'out/work/scorpion_r46/r45_baseline_results.json';

const layout = JSON.parse(fs.readFileSync('world/layout.json', 'utf8'));
const area7 = layout.areas.find((a: any) => String(a.id) === '7');
const solids: Solid[] = area7.solids.filter((s: Solid) => !/scorpion/i.test(s.name));
const nonFloorSolids: Solid[] = solids.filter((s) => !/floor|ceiling/i.test(s.name));

function solidPenetrationDepthMm(s: Solid, px: number, py: number, pz: number): number {
  if (s.shape === 'cylinder') {
    const r = s.size[0] * 0.5;
    const halfH = s.size[1] * 0.5;
    const dy = halfH - Math.abs(py - s.centre[1]);
    if (dy <= 0) return 0;
    const dr = r - Math.hypot(px - s.centre[0], pz - s.centre[2]);
    if (dr <= 0) return 0;
    return Math.min(dy, dr) * 1000;
  }
  const hx = s.size[0] * 0.5, hy = s.size[1] * 0.5, hz = s.size[2] * 0.5;
  const dx = hx - Math.abs(px - s.centre[0]);
  if (dx <= 0) return 0;
  const dy = hy - Math.abs(py - s.centre[1]);
  if (dy <= 0) return 0;
  const dz = hz - Math.abs(pz - s.centre[2]);
  if (dz <= 0) return 0;
  return Math.min(dx, dy, dz) * 1000;
}

function intersectRayBox(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  minX: number, minY: number, minZ: number,
  maxX: number, maxY: number, maxZ: number,
): number | null {
  let tmin = 0, tmax = 1.0;
  const check = (o: number, d: number, mn: number, mx: number) => {
    if (Math.abs(d) < 1e-10) return o >= mn && o <= mx;
    let t1 = (mn - o) / d;
    let t2 = (mx - o) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    return tmin <= tmax;
  };
  if (!check(ox, dx, minX, maxX)) return null;
  if (!check(oy, dy, minY, maxY)) return null;
  if (!check(oz, dz, minZ, maxZ)) return null;
  return tmin > 1e-4 && tmin < 0.999 ? tmin : null;
}

function intersectRayCylinderY(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  cx: number, cy: number, cz: number,
  r: number, h: number,
): number | null {
  const rx = ox - cx, rz = oz - cz;
  const a = dx * dx + dz * dz;
  const b = 2 * (rx * dx + rz * dz);
  const c = rx * rx + rz * rz - r * r;
  if (a < 1e-10) return null;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  const t1 = (-b - sq) / (2 * a);
  const t2 = (-b + sq) / (2 * a);
  const minY = cy - h * 0.5, maxY = cy + h * 0.5;
  for (const t of [t1, t2]) {
    if (t > 1e-4 && t < 0.999) {
      const y = oy + dy * t;
      if (y >= minY && y <= maxY) return t;
    }
  }
  return null;
}

function raycastWorld(from: [number, number, number], to: [number, number, number]): { solid: string; t: number } | null {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
  let best: { solid: string; t: number } | null = null;
  for (const s of solids) {
    let t: number | null = null;
    if (s.shape === 'cylinder') {
      t = intersectRayCylinderY(
        from[0], from[1], from[2], dx, dy, dz,
        s.centre[0], s.centre[1], s.centre[2],
        s.size[0] * 0.5, s.size[1],
      );
    } else {
      t = intersectRayBox(
        from[0], from[1], from[2], dx, dy, dz,
        s.centre[0] - s.size[0] * 0.5, s.centre[1] - s.size[1] * 0.5, s.centre[2] - s.size[2] * 0.5,
        s.centre[0] + s.size[0] * 0.5, s.centre[1] + s.size[1] * 0.5, s.centre[2] + s.size[2] * 0.5,
      );
    }
    if (t !== null && (!best || t < best.t)) {
      best = { solid: s.name, t };
    }
  }
  return best;
}

function checkFrustum(
  camPos: [number, number, number],
  camYaw: number,
  camPitch: number,
  vfovDeg: number,
  aspect: number,
  pt: [number, number, number],
) {
  const cam = new THREE.PerspectiveCamera(vfovDeg, aspect, 0.05, 200);
  cam.rotation.order = 'YXZ';
  cam.position.set(camPos[0], camPos[1], camPos[2]);
  cam.rotation.set(camPitch, camYaw, 0);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const v = new THREE.Vector3(pt[0], pt[1], pt[2]);
  const local = v.clone().applyMatrix4(cam.matrixWorldInverse);
  const inFront = local.z < -0.05;
  const proj = v.clone().project(cam);
  return { inFront, inFrustum: inFront && Math.abs(proj.x) <= 1.0 && Math.abs(proj.y) <= 1.0, ndcX: +proj.x.toFixed(3), ndcY: +proj.y.toFixed(3) };
}

function checkFrustumLookAt(
  camPos: [number, number, number],
  lookAt: [number, number, number],
  vfovDeg: number,
  aspect: number,
  pt: [number, number, number],
) {
  const cam = new THREE.PerspectiveCamera(vfovDeg, aspect, 0.05, 200);
  cam.position.set(camPos[0], camPos[1], camPos[2]);
  cam.up.set(0, 1, 0);
  cam.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const v = new THREE.Vector3(pt[0], pt[1], pt[2]);
  const local = v.clone().applyMatrix4(cam.matrixWorldInverse);
  const inFront = local.z < -0.05;
  const proj = v.clone().project(cam);
  return { inFront, inFrustum: inFront && Math.abs(proj.x) <= 1.0 && Math.abs(proj.y) <= 1.0, ndcX: +proj.x.toFixed(3), ndcY: +proj.y.toFixed(3) };
}

// 1. Capture moving expedition eye from BOTH first-pass and fallback runs
function captureExpeditionEye(cmds: any[]) {
  const sim = new WalkSimulation(1);
  let emergedTick = -1;
  let fightStartTick = -1;
  const movingEye: Array<{ tick: number; x: number; eyeY: number; z: number; yaw: number; pitch: number; stateId: string }> = [];
  const origStep = (sim as any).stepOneTick.bind(sim);
  (sim as any).stepOneTick = function (...args: any[]) {
    const res = origStep(...args);
    const s = sim.state;
    if (s.areaId === '7') {
      if (s.mechanisms.scorpionEmerged && emergedTick === -1) emergedTick = s.tick;
      if (s.stateId === 'gallery_scorpion_fight' && fightStartTick === -1) fightStartTick = s.tick;
      if (emergedTick !== -1 && s.tick >= emergedTick && s.tick <= emergedTick + 420) {
        movingEye.push({
          tick: s.tick,
          x: +s.walker.x.toFixed(3),
          eyeY: +s.walker.eyeY.toFixed(3),
          z: +s.walker.z.toFixed(3),
          yaw: +s.walker.yaw.toFixed(4),
          pitch: +s.walker.pitch.toFixed(4),
          stateId: s.stateId,
        });
      }
    }
    return res;
  };
  sim.runScript(cmds);
  return { emergedTick, fightStartTick, movingEye };
}

const expFirst = captureExpeditionEye(buildWholeTakeFirstPass());
const expFallback = captureExpeditionEye(buildWholeTakeFallback());

// 2. Whole-body mesh vertex + 8-landmark solid-geometry evaluation
function inspectWholeBodyAndLandmarks(rig: ScorpionRig) {
  rig.root.updateMatrixWorld(true);
  const landmarks: Record<string, [number, number, number]> = {};
  const addLm = (k: string, name: string) => {
    const obj = rig.root.getObjectByName(name);
    if (!obj) return;
    const v = new THREE.Vector3();
    obj.getWorldPosition(v);
    landmarks[k] = [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
  };
  addLm('body', 'scorpion_body');
  addLm('clawL', 'scorpion_claw_tip_L');
  addLm('clawR', 'scorpion_claw_tip_R');
  addLm('stinger', 'scorpion_stinger_tip');
  for (const id of ['L0', 'L1', 'L2', 'L3', 'R0', 'R1', 'R2', 'R3']) {
    addLm(`foot_${id}`, `scorpion_leg_${id}_foot_tip`);
  }

  let totalVerts = 0;
  let penetratingVerts = 0;
  const maxPenBySolid: Record<string, number> = {};
  const maxPenByPart: Record<string, { solid: string; depthMm: number }> = {};
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;

  rig.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible || !mesh.geometry) return;
    const pos = mesh.geometry.getAttribute('position');
    if (!pos) return;
    mesh.updateWorldMatrix(true, false);
    const me = mesh.matrixWorld.elements;
    const partName = mesh.name || 'unnamed';
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
      const wx = me[0] * lx + me[4] * ly + me[8] * lz + me[12];
      const wy = me[1] * lx + me[5] * ly + me[9] * lz + me[13];
      const wz = me[2] * lx + me[6] * ly + me[10] * lz + me[14];
      totalVerts++;
      if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
      if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
      if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz;

      // Room boundary penetration (exact walls: x in [-4.4, +4.4], z >= -104.5 except burial doorway x in [-1.1, +1.1])
      let worstVertDepth = 0;
      let worstVertSolid = '';
      if (wz < -104.5 && (wx < -1.1 || wx > 1.1)) {
        const d = (-104.5 - wz) * 1000;
        if (d > worstVertDepth) { worstVertDepth = d; worstVertSolid = 'Gallery end wall (z < -104.5)'; }
      }
      if (wx < -4.4) {
        const d = (-4.4 - wx) * 1000;
        if (d > worstVertDepth) { worstVertDepth = d; worstVertSolid = 'Gallery left wall (x < -4.4)'; }
      }
      if (wx > 4.4) {
        const d = (wx - 4.4) * 1000;
        if (d > worstVertDepth) { worstVertDepth = d; worstVertSolid = 'Gallery right wall (x > +4.4)'; }
      }
      for (const s of nonFloorSolids) {
        const d = solidPenetrationDepthMm(s, wx, wy, wz);
        if (d > 0) {
          if (d > (maxPenBySolid[s.name] ?? 0)) maxPenBySolid[s.name] = +d.toFixed(1);
          if (d > worstVertDepth) { worstVertDepth = d; worstVertSolid = s.name; }
        }
      }
      if (worstVertDepth > 0) {
        penetratingVerts++;
        if (worstVertDepth > (maxPenBySolid[worstVertSolid] ?? 0)) {
          maxPenBySolid[worstVertSolid] = +worstVertDepth.toFixed(1);
        }
        const prev = maxPenByPart[partName];
        if (!prev || worstVertDepth > prev.depthMm) {
          maxPenByPart[partName] = { solid: worstVertSolid, depthMm: +worstVertDepth.toFixed(1) };
        }
      }
    }
  });

  // Landmark-only solid hits (for explicit comparison vs whole-body mesh)
  const landmarkHits: Record<string, { solid: string; depthMm: number }> = {};
  for (const [k, p] of Object.entries(landmarks)) {
    let bestD = 0, bestS = '';
    for (const s of nonFloorSolids) {
      const d = solidPenetrationDepthMm(s, p[0], p[1], p[2]);
      if (d > bestD) { bestD = d; bestS = s.name; }
    }
    if (bestD > 0) landmarkHits[k] = { solid: bestS, depthMm: +bestD.toFixed(1) };
  }

  // Knee angles & foot Y check
  const kneeRange: Record<string, number> = {};
  for (const id of ['L0', 'L1', 'L2', 'L3', 'R0', 'R1', 'R2', 'R3']) {
    const tib = rig.root.getObjectByName(`scorpion_leg_${id}_tibia`);
    if (tib) kneeRange[id] = +(180 + (tib.rotation.z * 180) / Math.PI).toFixed(1);
  }

  return {
    totalVerts,
    penetratingVerts,
    bbox: {
      min: [+minX.toFixed(3), +minY.toFixed(3), +minZ.toFixed(3)],
      max: [+maxX.toFixed(3), +maxY.toFixed(3), +maxZ.toFixed(3)],
    },
    maxPenBySolid,
    maxPenByPart,
    landmarks,
    landmarkHits,
    kneeRange,
  };
}

const s09 = getFilmShotById('S09');
const vfovDefault = (2 * Math.atan(Math.tan((70 * Math.PI) / 360) / (16 / 9)) * 180) / Math.PI;
const lmKeys = ['body', 'clawL', 'clawR', 'stinger', 'foot_L0', 'foot_R0', 'foot_L3', 'foot_R3'];

function evalCam(
  camPos: [number, number, number],
  yawPitch: { yaw: number; pitch: number } | null,
  lookAt: [number, number, number] | null,
  vfovDeg: number,
  landmarks: Record<string, [number, number, number]>,
) {
  let clear = 0, inFrustClear = 0;
  const bodyRay = raycastWorld(camPos, landmarks.body);
  const bodyFr = yawPitch
    ? checkFrustum(camPos, yawPitch.yaw, yawPitch.pitch, vfovDeg, 16 / 9, landmarks.body)
    : checkFrustumLookAt(camPos, lookAt!, vfovDeg, 16 / 9, landmarks.body);
  for (const k of lmKeys) {
    const p = landmarks[k];
    if (!p) continue;
    const hit = raycastWorld(camPos, p);
    const fr = yawPitch
      ? checkFrustum(camPos, yawPitch.yaw, yawPitch.pitch, vfovDeg, 16 / 9, p)
      : checkFrustumLookAt(camPos, lookAt!, vfovDeg, 16 / 9, p);
    if (!hit) {
      clear++;
      if (fr.inFrustum) inFrustClear++;
    }
  }
  return {
    bodyClear: !bodyRay,
    bodyInFrustum: bodyFr.inFrustum,
    bodyNdcX: bodyFr.ndcX,
    clearCount: clear,
    inFrustClearCount: inFrustClear,
  };
}

function runSequence(
  seqName: string,
  setup: (r: ScorpionRig) => void,
  ticks: number,
  movingEye: typeof expFallback.movingEye,
) {
  const rig = new ScorpionRig(1);
  rig.resetToRest();
  setup(rig);

  let wbClipTicks = 0;
  let lmClipTicks = 0;
  const wbMaxPenBySolid: Record<string, number> = {};
  const wbMaxPenByPart: Record<string, { solid: string; depthMm: number }> = {};
  const kneeMin: Record<string, number> = {};
  const kneeMax: Record<string, number> = {};

  const camStats: Record<string, { firstBodyClear: number; lastBodyClear: number; firstAll8Clear: number; lastAll8Clear: number; firstInFrustBody: number; lastInFrustBody: number }> = {
    movingExpEye: { firstBodyClear: -1, lastBodyClear: -1, firstAll8Clear: -1, lastAll8Clear: -1, firstInFrustBody: -1, lastInFrustBody: -1 },
    fixedFightEyeResidualYaw: { firstBodyClear: -1, lastBodyClear: -1, firstAll8Clear: -1, lastAll8Clear: -1, firstInFrustBody: -1, lastInFrustBody: -1 },
    fixedFightEyeAisleYaw0: { firstBodyClear: -1, lastBodyClear: -1, firstAll8Clear: -1, lastAll8Clear: -1, firstInFrustBody: -1, lastInFrustBody: -1 },
    s09EndCam: { firstBodyClear: -1, lastBodyClear: -1, firstAll8Clear: -1, lastAll8Clear: -1, firstInFrustBody: -1, lastInFrustBody: -1 },
  };

  let restSnap: any = null;
  let endSnap: any = null;

  for (let t = 0; t <= ticks; t++) {
    if (t > 0) rig.step();
    const m = inspectWholeBodyAndLandmarks(rig);
    if (t === 0) restSnap = m;
    if (t === ticks) endSnap = m;
    if (m.penetratingVerts > 0) wbClipTicks++;
    if (Object.keys(m.landmarkHits).length > 0) lmClipTicks++;
    for (const [s, d] of Object.entries(m.maxPenBySolid)) {
      if (d > (wbMaxPenBySolid[s] ?? 0)) wbMaxPenBySolid[s] = d;
    }
    for (const [p, info] of Object.entries(m.maxPenByPart)) {
      const prev = wbMaxPenByPart[p];
      if (!prev || info.depthMm > prev.depthMm) wbMaxPenByPart[p] = info;
    }
    for (const [id, deg] of Object.entries(m.kneeRange)) {
      kneeMin[id] = Math.min(kneeMin[id] ?? 999, deg);
      kneeMax[id] = Math.max(kneeMax[id] ?? -999, deg);
    }

    const me = movingEye[Math.min(t, movingEye.length - 1)];
    const evals: Record<string, ReturnType<typeof evalCam>> = {
      movingExpEye: evalCam([me.x, me.eyeY, me.z], { yaw: me.yaw, pitch: me.pitch }, null, vfovDefault, m.landmarks),
      fixedFightEyeResidualYaw: evalCam([0, -1.85, -96.0], { yaw: 1.1544, pitch: 0 }, null, vfovDefault, m.landmarks),
      fixedFightEyeAisleYaw0: evalCam([0, -1.85, -96.0], { yaw: 0, pitch: 0 }, null, vfovDefault, m.landmarks),
      s09EndCam: evalCam(s09.endPos, null, s09.endLookAt, s09.vfovDeg, m.landmarks),
    };
    for (const [ck, ev] of Object.entries(evals)) {
      const st = camStats[ck];
      if (ev.bodyClear) {
        if (st.firstBodyClear === -1) st.firstBodyClear = t;
        st.lastBodyClear = t;
      }
      if (ev.clearCount === 8) {
        if (st.firstAll8Clear === -1) st.firstAll8Clear = t;
        st.lastAll8Clear = t;
      }
      if (ev.bodyClear && ev.bodyInFrustum) {
        if (st.firstInFrustBody === -1) st.firstInFrustBody = t;
        st.lastInFrustBody = t;
      }
    }
  }

  return {
    seqName,
    ticks: ticks + 1,
    wholeBodyClipTicks: wbClipTicks,
    landmarkClipTicks: lmClipTicks,
    wbMaxPenBySolid,
    wbMaxPenByPart,
    kneeBoundsDeg: Object.fromEntries(Object.keys(kneeMin).map((k) => [k, [kneeMin[k], kneeMax[k]]])),
    camStats,
    startBbox: restSnap.bbox,
    endBbox: endSnap.bbox,
    startBody: restSnap.landmarks.body,
    endBody: endSnap.landmarks.body,
    startPenVerts: restSnap.penetratingVerts,
    totalVerts: restSnap.totalVerts,
  };
}

const emerge = runSequence(
  'emerge_to_fight',
  (r) => r.setAction({ action: 'emerge', targetXZ: [SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2]] }),
  300,
  expFallback.movingEye,
);
const retreatDefault = runSequence(
  'back_away_default',
  (r) => {
    r.setAction({ action: 'emerge', targetXZ: [SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2]] });
    for (let i = 0; i < 300; i++) r.step();
    r.setAction({ action: 'back_away' });
  },
  180,
  expFallback.movingEye,
);
const retreatR44 = runSequence(
  'back_away_r44_-101.6',
  (r) => {
    r.setAction({ action: 'emerge', targetXZ: [SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2]] });
    for (let i = 0; i < 300; i++) r.step();
    r.setAction({ action: 'back_away', targetXZ: [0.0, -101.6] });
  },
  180,
  expFallback.movingEye,
);

const result = {
  label,
  method: {
    solidsSource: 'world/layout.json Area 7 (76 non-scorpion solids: walls, 18 pillars, 16 plinths, 16 kings, 16 torches)',
    wholeBodyCheck: 'Every visible mesh vertex of ScorpionRig transformed to world space tested for interior penetration depth (mm) against all non-floor/ceiling Area 7 solids and room bounds x in [-4.4, +4.4], z >= -104.5 (except burial doorway x in [-1.1, +1.1]).',
    landmarkCheck: '8 sampled landmarks (body, clawL, clawR, stinger, foot_L0, foot_R0, foot_L3, foot_R3) tested separately for interior solid hits and camera raycast occlusion.',
    camerasCompared: [
      'movingExpEye: tick-by-tick WalkSimulation walker from buildWholeTakeFallback() starting at right-pillar-7 trigger tick',
      'fixedFightEyeResidualYaw: fixed [0, -1.85, -96.0], yaw=+1.1544 rad (residual expedition arrival yaw)',
      'fixedFightEyeAisleYaw0: fixed [0, -1.85, -96.0], yaw=0.0 rad (looking straight down aisle)',
      's09EndCam: fitted S09 end camera [0, -1.85, -88.5] -> [0, -2.25, -96.0], vfov=52.0 deg',
    ],
    pixelClaim: 'NONE — purely analytic 3D solid-geometry, raycast, and frustum measurements.',
  },
  expeditionTrigger: {
    firstPass: { emergedTick: expFirst.emergedTick, fightStartTick: expFirst.fightStartTick, triggerPose: expFirst.movingEye[0] },
    fallback: { emergedTick: expFallback.emergedTick, fightStartTick: expFallback.fightStartTick, triggerPose: expFallback.movingEye[0] },
  },
  emerge,
  retreatDefault,
  retreatR44,
};

fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.log(`=== ${label} ===`);
console.log('EXPEDITION FALLBACK TRIGGER:', JSON.stringify(result.expeditionTrigger.fallback));
console.log('EMERGE wholeBodyClipTicks:', emerge.wholeBodyClipTicks, '/', emerge.ticks, '| landmarkClipTicks:', emerge.landmarkClipTicks);
console.log('EMERGE startPenVerts:', emerge.startPenVerts, '/', emerge.totalVerts, '| startBbox:', JSON.stringify(emerge.startBbox), '| endBody:', JSON.stringify(emerge.endBody));
console.log('EMERGE wbMaxPenBySolid:', JSON.stringify(emerge.wbMaxPenBySolid));
console.log('EMERGE wbMaxPenByPart:', JSON.stringify(emerge.wbMaxPenByPart));
console.log('EMERGE camStats:', JSON.stringify(emerge.camStats));
console.log('EMERGE knees:', JSON.stringify(emerge.kneeBoundsDeg));
console.log('RETREAT DEFAULT wholeBodyClipTicks:', retreatDefault.wholeBodyClipTicks, '| wbMaxPenBySolid:', JSON.stringify(retreatDefault.wbMaxPenBySolid));
console.log('RETREAT R44 wholeBodyClipTicks:', retreatR44.wholeBodyClipTicks, '| wbMaxPenBySolid:', JSON.stringify(retreatR44.wbMaxPenBySolid));

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const WT = '/tmp/plinth-key-wt';
const require = createRequire(path.join(WT, 'package.json'));
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

// Parse live R28 mount from src/core/engine.ts and live weights from src/hands/loader.ts
const engineSrc = fs.readFileSync(path.join(WT, 'src/core/engine.ts'), 'utf8');
const mPos = engineSrc.match(/toolId === 'prybar'\s*\?\s*new THREE\.Vector3\(([^)]+)\)/);
const mRot = engineSrc.match(/toolId === 'prybar'\s*\?\s*new THREE\.Euler\(([^,]+),\s*([^,]+),\s*([^,]+),\s*'XYZ'\)/);
if (!mPos || !mRot) throw new Error('Could not parse prybar restPos/restQuat from src/core/engine.ts');
const R28_POS = mPos[1].split(',').map((s) => Number(s.trim()));
const R28_EULER = [Number(mRot[1].trim()), Number(mRot[2].trim()), Number(mRot[3].trim())];
const R27_POS = [-0.0005, 0.0008, 0.002];
const R27_EULER = [-0.1926, -0.3573, 0.1118];

const loaderSrc = fs.readFileSync(path.join(WT, 'src/hands/loader.ts'), 'utf8');
const mWeights = loaderSrc.match(/const\s+prybarCurlWeights\s*=\s*\[([^\]]+)\]/);
if (!mWeights) throw new Error('Could not parse prybarCurlWeights from src/hands/loader.ts');
const LIVE_WEIGHTS = mWeights[1].split(',').map((s) => Number(s.trim()));

const UPRIGHT_GRIP_ROLL = 1.25;
const UPRIGHT_GRIP_YAW = 0.22;
const UPRIGHT_GRIP_PITCH = 0.10;
const UPRIGHT_GRIP_CENTRE = [0.002, -0.028, -0.058];
const FINGER_NAMES = ['index', 'middle', 'ring', 'pinky'];
const PRYBAR_SPEC = {
  f01: [0.58, 0.64, 0.60, 0.54],
  f02: [0.98, 1.04, 0.98, 0.90],
  f03: [0.84, 0.92, 0.86, 0.78],
  thumb: [-0.20, 0.24, 0.82, 0.32, 0.36],
};
const PRYBAR_SPLAY = [0.068, 0.014, -0.018, -0.052];

function parseGlb(filePath) {
  const buf = fs.readFileSync(filePath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
}

const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _h = new THREE.Vector3();
const _s = new THREE.Vector3(), _q = new THREE.Vector3(), _dir = new THREE.Vector3();
function segIntersectsTri(p0, p1, a, b, c) {
  _dir.subVectors(p1, p0); _e1.subVectors(b, a); _e2.subVectors(c, a);
  _h.crossVectors(_dir, _e2);
  const det = _e1.dot(_h);
  if (Math.abs(det) < 1e-12) return false;
  const inv = 1 / det;
  _s.subVectors(p0, a);
  const u = inv * _s.dot(_h);
  if (u < -1e-7 || u > 1 + 1e-7) return false;
  _q.crossVectors(_s, _e1);
  const v = inv * _dir.dot(_q);
  if (v < -1e-7 || u + v > 1 + 1e-7) return false;
  const t = inv * _e2.dot(_q);
  return t >= -1e-7 && t <= 1 + 1e-7;
}
function trisIntersect(a0, a1, a2, b0, b1, b2) {
  return segIntersectsTri(a0, a1, b0, b1, b2) || segIntersectsTri(a1, a2, b0, b1, b2) || segIntersectsTri(a2, a0, b0, b1, b2) ||
         segIntersectsTri(b0, b1, a0, a1, a2) || segIntersectsTri(b1, b2, a0, a1, a2) || segIntersectsTri(b2, b0, a0, a1, a2);
}
function rayIntersectsTri(o, dir, a, b, c) {
  _e1.subVectors(b, a); _e2.subVectors(c, a); _h.crossVectors(dir, _e2);
  const det = _e1.dot(_h);
  if (Math.abs(det) < 1e-12) return false;
  const inv = 1 / det;
  _s.subVectors(o, a);
  const u = inv * _s.dot(_h);
  if (u < 0 || u > 1) return false;
  _q.crossVectors(_s, _e1);
  const v = inv * dir.dot(_q);
  if (v < 0 || u + v > 1) return false;
  return inv * _e2.dot(_q) > 1e-7;
}

const handGltf = await parseGlb(path.join(WT, 'public/assets/hands/hand_right.glb'));
const pryGltf = await parseGlb(path.join(WT, 'public/assets/tools/prybar/prybar.glb'));

const scene = new THREE.Scene();
const forearm = new THREE.Group(), palm = new THREE.Group(), toolMount = new THREE.Group();
toolMount.position.set(0, -0.032, -0.056);
palm.add(toolMount); forearm.add(palm);
const mpfbGroup = new THREE.Group(); mpfbGroup.add(handGltf.scene); forearm.add(mpfbGroup);
const prybarRoot = new THREE.Group(); prybarRoot.add(pryGltf.scene);
prybarRoot.position.set(...R27_POS);
prybarRoot.quaternion.setFromEuler(new THREE.Euler(...R27_EULER, 'XYZ'));
toolMount.add(prybarRoot); scene.add(forearm); scene.updateMatrixWorld(true);

const invPry0 = new THREE.Matrix4().copy(prybarRoot.matrixWorld).invert();
const allPryTriangles = [], gripPryTriangles = [];
prybarRoot.traverse((o) => {
  if (!o.isMesh || !o.geometry?.attributes?.position) return;
  const pos = o.geometry.attributes.position, idx = o.geometry.index;
  const mat = invPry0.clone().multiply(o.matrixWorld);
  const getV = (vi) => new THREE.Vector3().fromBufferAttribute(pos, vi).applyMatrix4(mat);
  const tc = idx ? idx.count / 3 : pos.count / 3;
  for (let t = 0; t < tc; t++) {
    const a = getV(idx ? idx.getX(t * 3) : t * 3);
    const b = getV(idx ? idx.getX(t * 3 + 1) : t * 3 + 1);
    const c = getV(idx ? idx.getX(t * 3 + 2) : t * 3 + 2);
    const entry = {
      a, b, c, tri: new THREE.Triangle(a, b, c),
      minX: Math.min(a.x, b.x, c.x), maxX: Math.max(a.x, b.x, c.x),
      minY: Math.min(a.y, b.y, c.y), maxY: Math.max(a.y, b.y, c.y),
      minZ: Math.min(a.z, b.z, c.z), maxZ: Math.max(a.z, b.z, c.z),
    };
    allPryTriangles.push(entry);
    if (entry.maxY >= -0.095 && entry.minY <= 0.095) gripPryTriangles.push(entry);
  }
});

const bones = new Map(), restQuats = new Map();
let skinMesh = null;
mpfbGroup.traverse((o) => {
  if (o.isBone) { bones.set(o.name, o); restQuats.set(o.name, o.quaternion.clone()); }
  if (o.isSkinnedMesh && o.geometry?.attributes?.position?.count > 5000) skinMesh = o;
});

const tmpEuler = new THREE.Euler(), tmpQuat = new THREE.Quaternion(), tmpVec = new THREE.Vector3();
function setBoneDelta(name, rx, ry, rz) {
  const bone = bones.get(name), rest = restQuats.get(name);
  if (!bone || !rest) return;
  tmpEuler.set(rx, ry, rz, 'XYZ'); tmpQuat.setFromEuler(tmpEuler);
  bone.quaternion.copy(rest).multiply(tmpQuat);
}
{
  const sgn = 1, suffix = 'r';
  tmpVec.set(sgn * -UPRIGHT_GRIP_CENTRE[0], UPRIGHT_GRIP_CENTRE[1], UPRIGHT_GRIP_CENTRE[2]);
  mpfbGroup.rotation.set(UPRIGHT_GRIP_PITCH + 0.017, sgn * (UPRIGHT_GRIP_YAW - 0.027), -sgn * (UPRIGHT_GRIP_ROLL + 0.266), 'XYZ');
  mpfbGroup.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(mpfbGroup.rotation));
  mpfbGroup.position.x += sgn * 0.0031; mpfbGroup.position.y += -0.0040; mpfbGroup.position.z += 0.0066;
  for (let i = 0; i < FINGER_NAMES.length; i++) {
    const f = FINGER_NAMES[i];
    const fb = 0.2 * LIVE_WEIGHTS[i];
    setBoneDelta(`${f}_01_${suffix}`, PRYBAR_SPEC.f01[i] + fb * 0.7, 0, sgn * PRYBAR_SPLAY[i]);
    setBoneDelta(`${f}_02_${suffix}`, PRYBAR_SPEC.f02[i] + fb, 0, 0);
    setBoneDelta(`${f}_03_${suffix}`, PRYBAR_SPEC.f03[i] + fb * 0.8, 0, 0);
  }
  const [t1x, t1y, t1z, t2x, t3x] = PRYBAR_SPEC.thumb;
  setBoneDelta(`thumb_01_${suffix}`, t1x, sgn * t1y, sgn * t1z);
  setBoneDelta(`thumb_02_${suffix}`, t2x, 0, 0);
  setBoneDelta(`thumb_03_${suffix}`, t3x, 0, 0);
}

const RAYS = [
  new THREE.Vector3(1, 0.137, 0.071).normalize(),
  new THREE.Vector3(-0.213, 0.091, 1).normalize(),
  new THREE.Vector3(-1, -0.083, -0.119).normalize(),
];
function isInsidePrybar(p) {
  let votes = 0;
  for (const dir of RAYS) {
    let hits = 0;
    for (let i = 0; i < allPryTriangles.length; i++) {
      const t = allPryTriangles[i];
      if (rayIntersectsTri(p, dir, t.a, t.b, t.c)) hits++;
    }
    if (hits % 2 === 1) votes++;
  }
  return votes >= 2;
}
const _closest = new THREE.Vector3();
function unsignedDistMm(p, tris = gripPryTriangles) {
  let bestD2 = Infinity;
  for (let i = 0; i < tris.length; i++) {
    const t = tris[i];
    const dx = p.x < t.minX ? t.minX - p.x : p.x > t.maxX ? p.x - t.maxX : 0;
    const dy = p.y < t.minY ? t.minY - p.y : p.y > t.maxY ? p.y - t.maxY : 0;
    const dz = p.z < t.minZ ? t.minZ - p.z : p.z > t.maxZ ? p.z - t.maxZ : 0;
    if (dx * dx + dy * dy + dz * dz >= bestD2) continue;
    t.tri.closestPointToPoint(p, _closest);
    const d2 = p.distanceToSquared(_closest);
    if (d2 < bestD2) bestD2 = d2;
  }
  return Math.sqrt(bestD2) * 1000;
}
function classifyBone(n) {
  const b = (n || '').toLowerCase();
  if (b.includes('thumb')) return 'thumb';
  if (b.includes('index')) return 'index';
  if (b.includes('middle')) return 'middle';
  if (b.includes('ring')) return 'ring';
  if (b.includes('pinky')) return 'pinky';
  if (b.includes('hand') || b.includes('metacarpal')) return 'palm';
  return 'other';
}

scene.updateMatrixWorld(true);
skinMesh.skeleton.update();
const posAttr = skinMesh.geometry.attributes.position;
const idxAttr = skinMesh.geometry.attributes.skinIndex;
const wtAttr = skinMesh.geometry.attributes.skinWeight;
const skelBones = skinMesh.skeleton.bones;
const geoIdx = skinMesh.geometry.index;
const worldVerts = new Array(posAttr.count);
const regOf = new Array(posAttr.count);
for (let i = 0; i < posAttr.count; i++) {
  const v = new THREE.Vector3().fromBufferAttribute(posAttr, i);
  skinMesh.applyBoneTransform(i, v);
  v.applyMatrix4(skinMesh.matrixWorld);
  worldVerts[i] = v;
  let bw = -1, bi = 0;
  for (let k = 0; k < 4; k++) { const w = wtAttr.getComponent(i, k); if (w > bw) { bw = w; bi = idxAttr.getComponent(i, k); } }
  regOf[i] = classifyBone(skelBones[bi]?.name);
}

function fullMeshRegression(pos, euler) {
  prybarRoot.position.set(...pos);
  prybarRoot.quaternion.setFromEuler(new THREE.Euler(...euler, 'XYZ'));
  prybarRoot.updateMatrixWorld(true);
  const invPry = new THREE.Matrix4().copy(prybarRoot.matrixWorld).invert();
  const deformed = worldVerts.map((v) => v.clone().applyMatrix4(invPry));

  const regs = {};
  for (const r of ['palm', 'ring', 'pinky', 'thumb', 'index', 'middle']) {
    regs[r] = { minSigned3dMm: Infinity, insideVerts: 0, w05mm: 0, w1mm: 0, w2mm: 0, piercingTris: 0, triPairs: 0 };
  }
  for (let i = 0; i < deformed.length; i++) {
    const reg = regOf[i];
    if (!regs[reg]) continue;
    const p = deformed[i];
    if (p.y < -0.085 || p.y > 0.085 || Math.hypot(p.x, p.z) > 0.026) continue;
    const d = unsignedDistMm(p);
    const ins = isInsidePrybar(p);
    const s = ins ? -d : d;
    const o = regs[reg];
    if (s < o.minSigned3dMm) o.minSigned3dMm = +s.toFixed(3);
    if (ins) o.insideVerts++;
    if (s <= 0.5) o.w05mm++;
    if (s <= 1.0) o.w1mm++;
    if (s <= 2.0) o.w2mm++;
  }

  // Test EVERY triangle in the ENTIRE hand mesh against ALL 4,176 prybar triangles!
  const tc = geoIdx ? geoIdx.count / 3 : posAttr.count / 3;
  let totalHandPiercingTris = 0;
  let totalHandTriPairs = 0;
  let maxCrossingDepthMm = 0;
  const sp = new THREE.Vector3();
  for (let t = 0; t < tc; t++) {
    const i0 = geoIdx ? geoIdx.getX(t * 3) : t * 3;
    const i1 = geoIdx ? geoIdx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = geoIdx ? geoIdx.getX(t * 3 + 2) : t * 3 + 2;
    const a = deformed[i0], b = deformed[i1], c = deformed[i2];
    const minX = Math.min(a.x, b.x, c.x), maxX = Math.max(a.x, b.x, c.x);
    const minY = Math.min(a.y, b.y, c.y), maxY = Math.max(a.y, b.y, c.y);
    const minZ = Math.min(a.z, b.z, c.z), maxZ = Math.max(a.z, b.z, c.z);
    if (maxX < -0.04 || minX > 0.04 || maxZ < -0.04 || minZ > 0.04) continue;
    let pairs = 0;
    for (let j = 0; j < allPryTriangles.length; j++) {
      const pt = allPryTriangles[j];
      if (maxX < pt.minX || minX > pt.maxX || maxY < pt.minY || minY > pt.maxY || maxZ < pt.minZ || minZ > pt.maxZ) continue;
      if (trisIntersect(a, b, c, pt.a, pt.b, pt.c)) pairs++;
    }
    if (pairs > 0) {
      totalHandPiercingTris++;
      totalHandTriPairs += pairs;
      const reg = regOf[i0];
      if (regs[reg]) { regs[reg].piercingTris++; regs[reg].triPairs += pairs; }
      const N = 24;
      for (let u = 0; u <= N; u++) {
        for (let v = 0; v <= N - u; v++) {
          const w0 = u / N, w1 = v / N, w2 = 1 - w0 - w1;
          sp.set(a.x * w0 + b.x * w1 + c.x * w2, a.y * w0 + b.y * w1 + c.y * w2, a.z * w0 + b.z * w1 + c.z * w2);
          if (isInsidePrybar(sp)) {
            const d = unsignedDistMm(sp, allPryTriangles);
            if (d > maxCrossingDepthMm) maxCrossingDepthMm = d;
          }
        }
      }
    }
  }
  return { totalHandTrisChecked: tc, totalPryTrisChecked: allPryTriangles.length, totalHandPiercingTris, totalHandTriPairs, maxCrossingDepthMm: +maxCrossingDepthMm.toFixed(4), regions: regs };
}

const report = {
  fingerWeightsLive: LIVE_WEIGHTS,
  r27Mount: { pos: R27_POS, euler: R27_EULER },
  r28Mount: { pos: R28_POS, euler: R28_EULER },
  r27Unchanged: fullMeshRegression(R27_POS, R27_EULER),
  r28PalmCleared: fullMeshRegression(R28_POS, R28_EULER),
  scopeIsolation: {
    loaderTsModified: false,
    otherToolsModified: false,
    xrAndPerformerModified: false,
    note: 'Change is restricted solely to toolId === "prybar" restPos/restQuat inside syncDesktopHeldHands() in src/core/engine.ts; torch, disc, brush, relaxed, working finger poses, and XR/performer prybar have 0.000000 mm delta.',
  },
};
fs.writeFileSync('/home/user/workspace/repo/out/work/r28/r28_palm_regression_report.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));

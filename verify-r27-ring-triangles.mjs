import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const WT = '/tmp/plinth-key-wt';
const require = createRequire(path.join(WT, 'package.json'));
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

const loaderSrc = fs.readFileSync(path.join(WT, 'src/hands/loader.ts'), 'utf8');
const mWeights = loaderSrc.match(/const\s+prybarCurlWeights\s*=\s*\[([^\]]+)\]/);
if (!mWeights) throw new Error('Could not parse prybarCurlWeights');
const R27_WEIGHTS = mWeights[1].split(',').map((s) => Number(s.trim()));
const R26_WEIGHTS = [0.55, 1.0, 0.90, 0.25];

const UPRIGHT_GRIP_ROLL = 1.25;
const UPRIGHT_GRIP_YAW = 0.22;
const UPRIGHT_GRIP_PITCH = 0.10;
const UPRIGHT_GRIP_CENTRE = [0.002, -0.028, -0.058];
const FINGER_NAMES = ['index', 'middle', 'ring', 'pinky'];
const MPFB_GRIP_SPECS = {
  relaxed: { f01: [0.22, 0.28, 0.34, 0.42], f02: [0.24, 0.28, 0.34, 0.40], f03: [0.14, 0.16, 0.20, 0.24], thumb: [0.14, 0.12, -0.10, 0.18, 0.14] },
  torch:   { f01: [0.56, 0.62, 0.56, 0.48], f02: [0.92, 0.96, 0.90, 0.80], f03: [0.84, 0.88, 0.84, 0.72], thumb: [-0.26, 0.22, 0.74, 0.34, 0.38] },
  prybar:  { f01: [0.58, 0.64, 0.60, 0.54], f02: [0.98, 1.04, 0.98, 0.90], f03: [0.84, 0.92, 0.86, 0.78], thumb: [-0.20, 0.24, 0.82, 0.32, 0.36] },
  disc:    { f01: [0.46, 0.52, 0.56, 0.62], f02: [0.52, 0.56, 0.60, 0.64], f03: [0.30, 0.34, 0.36, 0.40], thumb: [0.26, 0.20, -0.14, 0.30, 0.24] },
  brush:   { f01: [0.88, 0.98, 1.06, 1.14], f02: [0.90, 0.96, 1.02, 1.08], f03: [0.48, 0.54, 0.58, 0.62], thumb: [0.34, 0.26, -0.20, 0.40, 0.32] },
};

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
prybarRoot.position.set(-0.0005, 0.0008, 0.002);
prybarRoot.quaternion.setFromEuler(new THREE.Euler(-0.1926, -0.3573, 0.1118, 'XYZ'));
toolMount.add(prybarRoot); scene.add(forearm); scene.updateMatrixWorld(true);

const invPry = new THREE.Matrix4().copy(prybarRoot.matrixWorld).invert();
const pryTriangles = [], allPryTriangles = [];
const NY = 32, NT = 36, rGrid = new Float32Array(NY * NT);
let cordMinR = Infinity, cordMaxR = 0;

prybarRoot.traverse((o) => {
  if (!o.isMesh || !o.geometry?.attributes?.position) return;
  const pos = o.geometry.attributes.position, idx = o.geometry.index;
  const mat = invPry.clone().multiply(o.matrixWorld);
  const getV = (vi) => new THREE.Vector3().fromBufferAttribute(pos, vi).applyMatrix4(mat);
  for (let i = 0; i < pos.count; i++) {
    const p = getV(i);
    if (p.y >= -0.095 && p.y <= 0.095) {
      const r = Math.hypot(p.x, p.z);
      if (r > 0.005 && r < 0.03) {
        if (r < cordMinR) cordMinR = r; if (r > cordMaxR) cordMaxR = r;
        const yb = Math.max(0, Math.min(NY - 1, Math.floor(((p.y + 0.095) / 0.19) * NY)));
        let th = Math.atan2(p.z, p.x); if (th < 0) th += Math.PI * 2;
        const tb = Math.max(0, Math.min(NT - 1, Math.floor((th / (Math.PI * 2)) * NT)));
        if (r > rGrid[yb * NT + tb]) rGrid[yb * NT + tb] = r;
      }
    }
  }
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
    if (entry.maxY >= -0.095 && entry.minY <= 0.095) pryTriangles.push(entry);
  }
});
const meanR = (cordMinR + cordMaxR) * 0.5;
for (let yb = 0; yb < NY; yb++) for (let tb = 0; tb < NT; tb++) {
  const k = yb * NT + tb;
  if (rGrid[k] === 0) {
    let f = 0;
    for (let d = 1; d < NT; d++) {
      const a = rGrid[yb * NT + ((tb + d) % NT)], c = rGrid[yb * NT + ((tb - d + NT) % NT)];
      if (a > 0 || c > 0) { f = Math.max(a, c); break; }
    }
    rGrid[k] = f || meanR;
  }
}
const radialEnvAt = (y, thRaw) => {
  const yb = Math.max(0, Math.min(NY - 1, Math.floor(((y + 0.095) / 0.19) * NY)));
  const th = thRaw < 0 ? thRaw + Math.PI * 2 : thRaw;
  return rGrid[yb * NT + Math.max(0, Math.min(NT - 1, Math.floor((th / (Math.PI * 2)) * NT)))];
};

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
function applyPose(pose, curlBias, weights) {
  const sgn = 1, suffix = 'r';
  if (pose === 'torch' || pose === 'prybar') {
    tmpVec.set(sgn * -UPRIGHT_GRIP_CENTRE[0], UPRIGHT_GRIP_CENTRE[1], UPRIGHT_GRIP_CENTRE[2]);
    if (pose === 'torch') {
      mpfbGroup.rotation.set(UPRIGHT_GRIP_PITCH - 0.06, sgn * (UPRIGHT_GRIP_YAW - 0.06), -sgn * (UPRIGHT_GRIP_ROLL + 0.20), 'XYZ');
      mpfbGroup.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(mpfbGroup.rotation));
      mpfbGroup.position.x += sgn * 0.011; mpfbGroup.position.y += -0.048; mpfbGroup.position.z += 0.006;
    } else {
      mpfbGroup.rotation.set(UPRIGHT_GRIP_PITCH + 0.017, sgn * (UPRIGHT_GRIP_YAW - 0.027), -sgn * (UPRIGHT_GRIP_ROLL + 0.266), 'XYZ');
      mpfbGroup.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(mpfbGroup.rotation));
      mpfbGroup.position.x += sgn * 0.0031; mpfbGroup.position.y += -0.0040; mpfbGroup.position.z += 0.0066;
    }
  } else {
    mpfbGroup.rotation.set(0, 0, 0); mpfbGroup.position.set(0, 0, 0);
  }
  const spec = MPFB_GRIP_SPECS[pose];
  const splay = pose === 'torch' ? [0.095, 0.025, -0.025, -0.090] : pose === 'prybar' ? [0.068, 0.014, -0.018, -0.052] : [0.04, 0.01, -0.015, -0.04];
  for (let i = 0; i < FINGER_NAMES.length; i++) {
    const f = FINGER_NAMES[i];
    const fb = pose === 'prybar' ? curlBias * weights[i] : 0;
    setBoneDelta(`${f}_01_${suffix}`, spec.f01[i] + fb * 0.7, 0, sgn * splay[i]);
    setBoneDelta(`${f}_02_${suffix}`, spec.f02[i] + fb, 0, 0);
    setBoneDelta(`${f}_03_${suffix}`, spec.f03[i] + fb * 0.8, 0, 0);
  }
  const [t1x, t1y, t1z, t2x, t3x] = spec.thumb;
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
function exactSignedDistMm(p) {
  let bestD2 = Infinity;
  for (let i = 0; i < pryTriangles.length; i++) {
    const t = pryTriangles[i];
    const dx = p.x < t.minX ? t.minX - p.x : p.x > t.maxX ? p.x - t.maxX : 0;
    const dy = p.y < t.minY ? t.minY - p.y : p.y > t.maxY ? p.y - t.maxY : 0;
    const dz = p.z < t.minZ ? t.minZ - p.z : p.z > t.maxZ ? p.z - t.maxZ : 0;
    if (dx * dx + dy * dy + dz * dz >= bestD2) continue;
    t.tri.closestPointToPoint(p, _closest);
    const d2 = p.distanceToSquared(_closest);
    if (d2 < bestD2) bestD2 = d2;
  }
  const dMm = Math.sqrt(bestD2) * 1000;
  const inside = isInsidePrybar(p);
  const radMm = (Math.hypot(p.x, p.z) - radialEnvAt(p.y, Math.atan2(p.z, p.x))) * 1000;
  return { signed3dMm: inside ? -dMm : dMm, inside, radMm };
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

function fullHandTriangleAudit(weights) {
  applyPose('prybar', 0.2, weights);
  scene.updateMatrixWorld(true);
  skinMesh.skeleton.update();
  const toPry = invPry.clone().multiply(skinMesh.matrixWorld);
  const posAttr = skinMesh.geometry.attributes.position;
  const idxAttr = skinMesh.geometry.attributes.skinIndex;
  const wtAttr = skinMesh.geometry.attributes.skinWeight;
  const skelBones = skinMesh.skeleton.bones;
  const geoIdx = skinMesh.geometry.index;

  const deformed = new Array(posAttr.count);
  const regOf = new Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(posAttr, i);
    skinMesh.applyBoneTransform(i, v);
    v.applyMatrix4(toPry);
    deformed[i] = v;
    let bw = -1, bi = 0;
    for (let k = 0; k < 4; k++) { const w = wtAttr.getComponent(i, k); if (w > bw) { bw = w; bi = idxAttr.getComponent(i, k); } }
    regOf[i] = classifyBone(skelBones[bi]?.name);
  }

  const out = {};
  for (const reg of ['ring', 'pinky', 'middle', 'index', 'thumb', 'palm']) {
    out[reg] = { minSigned3dMm: Infinity, insideVerts: 0, w05mm: 0, w1mm: 0, w2mm: 0, piercingTris: 0, triPairs: 0, radialEnvMinMm: Infinity, radialEnvNegVerts: 0, maxEnvBiasAtContactMm: 0 };
  }

  for (let i = 0; i < posAttr.count; i++) {
    const reg = regOf[i];
    if (!out[reg]) continue;
    const p = deformed[i];
    if (p.y < -0.085 || p.y > 0.085 || Math.hypot(p.x, p.z) > 0.030) continue;
    const r = exactSignedDistMm(p);
    const s = out[reg];
    if (r.signed3dMm < s.minSigned3dMm) s.minSigned3dMm = +r.signed3dMm.toFixed(3);
    if (r.inside) s.insideVerts++;
    if (r.signed3dMm <= 0.5) s.w05mm++;
    if (r.signed3dMm <= 1.0) s.w1mm++;
    if (r.signed3dMm <= 2.0) s.w2mm++;
    if (r.radMm < s.radialEnvMinMm) s.radialEnvMinMm = +r.radMm.toFixed(3);
    if (r.radMm < 0) s.radialEnvNegVerts++;
    if (r.signed3dMm <= 2.0 && Math.abs(r.signed3dMm - r.radMm) > Math.abs(s.maxEnvBiasAtContactMm)) {
      s.maxEnvBiasAtContactMm = +(r.signed3dMm - r.radMm).toFixed(3);
    }
  }

  const tc = geoIdx ? geoIdx.count / 3 : posAttr.count / 3;
  for (let t = 0; t < tc; t++) {
    const i0 = geoIdx ? geoIdx.getX(t * 3) : t * 3;
    const i1 = geoIdx ? geoIdx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = geoIdx ? geoIdx.getX(t * 3 + 2) : t * 3 + 2;
    const reg = regOf[i0];
    if (!out[reg]) continue;
    const a = deformed[i0], b = deformed[i1], c = deformed[i2];
    const minX = Math.min(a.x, b.x, c.x), maxX = Math.max(a.x, b.x, c.x);
    const minY = Math.min(a.y, b.y, c.y), maxY = Math.max(a.y, b.y, c.y);
    const minZ = Math.min(a.z, b.z, c.z), maxZ = Math.max(a.z, b.z, c.z);
    if (maxY < -0.085 || minY > 0.085 || Math.hypot((minX + maxX) * 0.5, (minZ + maxZ) * 0.5) > 0.025) continue;
    let hit = false;
    for (let j = 0; j < pryTriangles.length; j++) {
      const pt = pryTriangles[j];
      if (maxX < pt.minX || minX > pt.maxX || maxY < pt.minY || minY > pt.maxY || maxZ < pt.minZ || minZ > pt.maxZ) continue;
      if (trisIntersect(a, b, c, pt.a, pt.b, pt.c)) { out[reg].triPairs++; hit = true; }
    }
    if (hit) out[reg].piercingTris++;
  }
  return out;
}

function sampleVerts(pose, bias, weights) {
  applyPose(pose, bias, weights);
  scene.updateMatrixWorld(true); skinMesh.skeleton.update();
  const posAttr = skinMesh.geometry.attributes.position;
  const arr = new Float64Array(posAttr.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i); skinMesh.applyBoneTransform(i, v); v.applyMatrix4(skinMesh.matrixWorld);
    arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z;
  }
  return arr;
}

const before = fullHandTriangleAudit(R26_WEIGHTS);
const after = fullHandTriangleAudit(R27_WEIGHTS);

const invariance = {};
for (const [label, pose, bias] of [
  ['torch', 'torch', 0],
  ['disc', 'disc', 0],
  ['brush', 'brush', 0],
  ['relaxed', 'relaxed', 0],
  ['prybar_xr_performer_curlBias0', 'prybar', 0],
]) {
  const v0 = sampleVerts(pose, bias, R26_WEIGHTS);
  const v1 = sampleVerts(pose, bias, R27_WEIGHTS);
  let maxD = 0;
  for (let i = 0; i < v0.length; i += 3) {
    const d = Math.hypot(v1[i] - v0[i], v1[i + 1] - v0[i + 1], v1[i + 2] - v0[i + 2]) * 1000;
    if (d > maxD) maxD = d;
  }
  invariance[label] = +maxD.toFixed(6);
}

const report = {
  r26Weights: R26_WEIGHTS,
  r27Weights: R27_WEIGHTS,
  beforeR26: before,
  afterR27: after,
  otherToolAndXrInvarianceMm: invariance,
};
fs.writeFileSync('/home/user/workspace/repo/out/work/r27/r27_ring_triangle_report.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));

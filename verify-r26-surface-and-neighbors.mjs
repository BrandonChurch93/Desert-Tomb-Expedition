import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const WT = '/tmp/plinth-key-wt';
const require = createRequire(path.join(WT, 'package.json'));
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

// Read actual prybarCurlWeights directly from src/hands/loader.ts
const loaderSrc = fs.readFileSync(path.join(WT, 'src/hands/loader.ts'), 'utf8');
const mWeights = loaderSrc.match(/const\s+prybarCurlWeights\s*=\s*\[([^\]]+)\]/);
if (!mWeights) throw new Error('Could not parse prybarCurlWeights from src/hands/loader.ts');
const LIVE_WEIGHTS = mWeights[1].split(',').map((s) => Number(s.trim()));
const R25_WEIGHTS = [0.55, 1.0, 0.90, 0.35];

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
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => loader.parse(ab, '', resolve, reject));
}

function buildR25CordRadiusGrid(prybarRoot) {
  prybarRoot.updateMatrixWorld(true);
  const invPry = new THREE.Matrix4().copy(prybarRoot.matrixWorld).invert();
  const cordVerts = [];
  let cordMinR = Infinity, cordMaxR = 0;
  const tmp = new THREE.Vector3();
  prybarRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      tmp.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(invPry);
      if (tmp.y >= -0.095 && tmp.y <= 0.095) {
        const r = Math.hypot(tmp.x, tmp.z);
        if (r > 0.005 && r < 0.03) {
          cordVerts.push(tmp.x, tmp.y, tmp.z);
          if (r < cordMinR) cordMinR = r;
          if (r > cordMaxR) cordMaxR = r;
        }
      }
    }
  });
  const NY = 32, NT = 36;
  const rGrid = new Float32Array(NY * NT);
  for (let i = 0; i < cordVerts.length; i += 3) {
    const vx = cordVerts[i], vy = cordVerts[i + 1], vz = cordVerts[i + 2];
    const r = Math.hypot(vx, vz);
    const yb = Math.max(0, Math.min(NY - 1, Math.floor(((vy + 0.095) / 0.19) * NY)));
    let th = Math.atan2(vz, vx);
    if (th < 0) th += Math.PI * 2;
    const tb = Math.max(0, Math.min(NT - 1, Math.floor((th / (Math.PI * 2)) * NT)));
    const idx = yb * NT + tb;
    if (r > rGrid[idx]) rGrid[idx] = r;
  }
  const meanR = (cordMinR + cordMaxR) * 0.5;
  for (let yb = 0; yb < NY; yb++) {
    for (let tb = 0; tb < NT; tb++) {
      const idx = yb * NT + tb;
      if (rGrid[idx] === 0) {
        let found = 0;
        for (let d = 1; d < NT; d++) {
          const a = rGrid[yb * NT + ((tb + d) % NT)];
          const c = rGrid[yb * NT + ((tb - d + NT) % NT)];
          if (a > 0 || c > 0) { found = Math.max(a, c); break; }
        }
        rGrid[idx] = found || meanR;
      }
    }
  }
  return (y, thRaw) => {
    const yb = Math.max(0, Math.min(NY - 1, Math.floor(((y + 0.095) / 0.19) * NY)));
    let th = thRaw < 0 ? thRaw + Math.PI * 2 : thRaw;
    const tb = Math.max(0, Math.min(NT - 1, Math.floor((th / (Math.PI * 2)) * NT)));
    return rGrid[yb * NT + tb];
  };
}

function classifyBone(boneName) {
  const n = (boneName || '').toLowerCase();
  if (n.includes('thumb')) return 'thumb';
  if (n.includes('index')) return 'index';
  if (n.includes('middle')) return 'middle';
  if (n.includes('ring')) return 'ring';
  if (n.includes('pinky')) return 'pinky';
  if (n.includes('hand') || n.includes('metacarpal')) return 'palm';
  return 'other';
}

const handGltf = await parseGlb(path.join(WT, 'public/assets/hands/hand_right.glb'));
const pryGltf = await parseGlb(path.join(WT, 'public/assets/tools/prybar/prybar.glb'));

const scene = new THREE.Scene();
const forearm = new THREE.Group();
const palm = new THREE.Group();
const toolMount = new THREE.Group();
toolMount.position.set(0, -0.032, -0.056);
palm.add(toolMount);
forearm.add(palm);

const mpfbGroup = new THREE.Group();
mpfbGroup.add(handGltf.scene);
forearm.add(mpfbGroup);

const prybarRoot = new THREE.Group();
prybarRoot.add(pryGltf.scene);
prybarRoot.position.set(-0.0005, 0.0008, 0.002);
prybarRoot.quaternion.setFromEuler(new THREE.Euler(-0.1926, -0.3573, 0.1118, 'XYZ'));
toolMount.add(prybarRoot);
scene.add(forearm);

const bones = new Map();
const restQuats = new Map();
let skinMesh = null;
mpfbGroup.traverse((o) => {
  if (o.isBone) { bones.set(o.name, o); restQuats.set(o.name, o.quaternion.clone()); }
  if (o.isSkinnedMesh && o.geometry?.attributes?.position?.count > 5000) skinMesh = o;
});

const cordRadiusAt = buildR25CordRadiusGrid(prybarRoot);
const tmpEuler = new THREE.Euler(), tmpQuat = new THREE.Quaternion(), tmpVec = new THREE.Vector3();

function setBoneDelta(name, rx, ry, rz) {
  const bone = bones.get(name), rest = restQuats.get(name);
  if (!bone || !rest) return;
  tmpEuler.set(rx, ry, rz, 'XYZ');
  tmpQuat.setFromEuler(tmpEuler);
  bone.quaternion.copy(rest).multiply(tmpQuat);
}

function applyPose(pose, curlBias, weights) {
  const sgn = 1, suffix = 'r';
  if (pose === 'torch' || pose === 'prybar') {
    mpfbGroup.rotation.set(UPRIGHT_GRIP_PITCH, sgn * UPRIGHT_GRIP_YAW, -sgn * UPRIGHT_GRIP_ROLL, 'XYZ');
    tmpVec.set(sgn * -UPRIGHT_GRIP_CENTRE[0], UPRIGHT_GRIP_CENTRE[1], UPRIGHT_GRIP_CENTRE[2]);
    mpfbGroup.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(mpfbGroup.rotation));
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
    const fingerBias = pose === 'prybar' ? curlBias * weights[i] : 0;
    setBoneDelta(`${f}_01_${suffix}`, spec.f01[i] + fingerBias * 0.7, 0, sgn * splay[i]);
    setBoneDelta(`${f}_02_${suffix}`, spec.f02[i] + fingerBias, 0, 0);
    setBoneDelta(`${f}_03_${suffix}`, spec.f03[i] + fingerBias * 0.8, 0, 0);
  }
  const [t1x, t1y, t1z, t2x, t3x] = spec.thumb;
  setBoneDelta(`thumb_01_${suffix}`, t1x, sgn * t1y, sgn * t1z);
  setBoneDelta(`thumb_02_${suffix}`, t2x, 0, 0);
  setBoneDelta(`thumb_03_${suffix}`, t3x, 0, 0);
}

function sampleAllDeformedVerts() {
  scene.updateMatrixWorld(true);
  skinMesh.skeleton.update();
  const posAttr = skinMesh.geometry.attributes.position;
  const out = new Float64Array(posAttr.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    skinMesh.applyBoneTransform(i, v);
    v.applyMatrix4(skinMesh.matrixWorld);
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  return out;
}

function measurePrybarSurface() {
  scene.updateMatrixWorld(true);
  skinMesh.skeleton.update();
  const invPry = new THREE.Matrix4().copy(prybarRoot.matrixWorld).invert();
  const toPry = invPry.clone().multiply(skinMesh.matrixWorld);
  const posAttr = skinMesh.geometry.attributes.position;
  const idxAttr = skinMesh.geometry.attributes.skinIndex;
  const wtAttr = skinMesh.geometry.attributes.skinWeight;
  const skelBones = skinMesh.skeleton.bones;
  const byRegion = {};
  const byBone = {};
  const v = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    skinMesh.applyBoneTransform(i, v);
    v.applyMatrix4(toPry);
    if (v.y < -0.085 || v.y > 0.085) continue;
    let bestW = -1, bestIdx = 0;
    for (let k = 0; k < 4; k++) {
      const w = wtAttr.getComponent(i, k);
      if (w > bestW) { bestW = w; bestIdx = idxAttr.getComponent(i, k); }
    }
    const bName = skelBones[bestIdx]?.name || 'unknown';
    const reg = classifyBone(bName);
    if (reg === 'other') continue;
    const clMm = (Math.hypot(v.x, v.z) - cordRadiusAt(v.y, Math.atan2(v.z, v.x))) * 1000;
    for (const [map, key] of [[byRegion, reg], [byBone, bName]]) {
      let s = map[key];
      if (!s) s = map[key] = { minClearanceMm: Infinity, intersectVerts: 0, within1mmVerts: 0, within2mmVerts: 0, deepestPtPryMm: null };
      if (clMm < s.minClearanceMm) {
        s.minClearanceMm = +clMm.toFixed(2);
        s.deepestPtPryMm = [+(v.x * 1000).toFixed(1), +(v.y * 1000).toFixed(1), +(v.z * 1000).toFixed(1)];
      }
      if (clMm < 0) s.intersectVerts++;
      if (clMm <= 1.0) s.within1mmVerts++;
      if (clMm <= 2.0) s.within2mmVerts++;
    }
  }
  const totalIntersect = Object.values(byRegion).reduce((a, b) => a + b.intersectVerts, 0);
  return { totalIntersect, byRegion, byBone };
}

applyPose('prybar', 0.2, R25_WEIGHTS);
const before = measurePrybarSurface();
applyPose('prybar', 0.2, LIVE_WEIGHTS);
const after = measurePrybarSurface();

// Check max vertex displacement across neighbouring poses (0.000000 mm expected)
const neighborChecks = {};
for (const [label, pose, bias] of [
  ['torch (neighbouring upright grip)', 'torch', 0],
  ['disc (neighbouring spec pose)', 'disc', 0],
  ['brush (neighbouring tool grip)', 'brush', 0],
  ['relaxed (neighbouring idle pose)', 'relaxed', 0],
  ['prybar_xr_performer (curlBias=0)', 'prybar', 0],
]) {
  applyPose(pose, bias, R25_WEIGHTS);
  const v0 = sampleAllDeformedVerts();
  applyPose(pose, bias, LIVE_WEIGHTS);
  const v1 = sampleAllDeformedVerts();
  let maxDeltaMm = 0;
  for (let i = 0; i < v0.length; i += 3) {
    const d = Math.hypot(v1[i] - v0[i], v1[i + 1] - v0[i + 1], v1[i + 2] - v0[i + 2]) * 1000;
    if (d > maxDeltaMm) maxDeltaMm = d;
  }
  neighborChecks[label] = { maxVertexDeltaMm: +maxDeltaMm.toFixed(6) };
}

const report = {
  r25Weights: R25_WEIGHTS,
  r26Weights: LIVE_WEIGHTS,
  worstR25Fingertip: { bone: 'pinky_03_r', before: before.byBone['pinky_03_r'], after: after.byBone['pinky_03_r'] },
  before: { totalIntersect: before.totalIntersect, byRegion: before.byRegion },
  after: { totalIntersect: after.totalIntersect, byRegion: after.byRegion },
  neighborPoseInvariance: neighborChecks,
  originMainDesktopPathAudit: {
    originMainCommit: 'a1b436a35f793bcec802e45eb71f2e1cb3a56ad8',
    exposesHeldHandRenderingOnOrdinaryDesktopPlay: false,
    evidence: [
      'src/scenes/blockout.ts:685 initializes handsPair.root.visible = false',
      'src/core/engine.ts:480-496 syncBlockoutVisuals() only calls syncFromMechanisms() and syncTools(); syncDesktopHeldHands() does not exist on origin/main',
      'handsPair.root.visible = true on origin/main only occurs in WebXR stepSession (lines 731-768), performer clip applyPerformerFrame (lines 1427-1464), capture API setHandsMounted -> mountToolsInHands (lines 1124-1146, 1289-1296, src/capture/interface.ts:57), and hardcoded look/prop capture views gallery.look (line 1624) and props.brush (lines 2384-2402)',
    ],
  },
};

fs.writeFileSync('/home/user/workspace/repo/out/work/r26/r26_surface_and_main_audit.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));

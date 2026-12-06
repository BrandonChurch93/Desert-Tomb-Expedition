// Geometric regression verifying right-hand MPFB finger/palm/thumb proximity to prybar.glb
// across multiple animation phases with zero penetrating vertices inside the pry bar shaft.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import {
  UPRIGHT_GRIP_CENTRE,
  UPRIGHT_GRIP_PITCH,
  UPRIGHT_GRIP_ROLL,
  UPRIGHT_GRIP_YAW,
} from './loader';

const PRYBAR_LOCAL_POS: readonly [number, number, number] = [0, -0.025, 0];
const PRYBAR_LOCAL_ROT: readonly [number, number, number] = [-0.08, -0.35, -0.04];

function parseGlb(relPath: string): Promise<GLTF> {
  const buf = readFileSync(resolve(process.cwd(), relPath));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
}

function rodRadiusAtY(y: number): number {
  return y >= -0.105 && y <= 0.075 ? 0.0139 : 0.0115;
}

describe('Right-hand MPFB pry bar grip proximity & zero penetration', () => {
  it('wraps palm, all four fingers, and thumb snugly onto the cord grip with zero penetrating vertices across stride animation poses', async () => {
    const [handGltf, pryGltf] = await Promise.all([
      parseGlb('public/assets/hands/hand_right.glb'),
      parseGlb('public/assets/tools/prybar/prybar.glb'),
    ]);

    const handRoot = new THREE.Group();
    const forearm = new THREE.Group();
    handRoot.add(forearm);

    const group = handGltf.scene;
    const bones = new Map<string, THREE.Bone>();
    const restQuats = new Map<string, THREE.Quaternion>();
    let skinned: THREE.SkinnedMesh | null = null;
    group.traverse((o) => {
      if (o instanceof THREE.Bone) {
        bones.set(o.name, o);
        restQuats.set(o.name, o.quaternion.clone());
      }
      if (o instanceof THREE.SkinnedMesh && o.name.includes('hand_skin')) {
        skinned = o;
      }
    });
    expect(skinned).not.toBeNull();
    forearm.add(group);

    // Apply the exact prybar pose from src/hands/loader.ts
    const sgn = 1;
    const tmpEuler = new THREE.Euler();
    const tmpVec = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const setBoneDelta = (name: string, rx: number, ry: number, rz: number): void => {
      const b = bones.get(name);
      const r = restQuats.get(name);
      if (!b || !r) return;
      tmpEuler.set(rx, ry, rz, 'XYZ');
      tmpQuat.setFromEuler(tmpEuler);
      b.quaternion.copy(r).multiply(tmpQuat);
    };

    group.rotation.set(
      UPRIGHT_GRIP_PITCH - 0.04,
      sgn * (UPRIGHT_GRIP_YAW - 0.02),
      -sgn * (UPRIGHT_GRIP_ROLL + 0.24),
      'XYZ',
    );
    tmpVec.set(sgn * -UPRIGHT_GRIP_CENTRE[0], UPRIGHT_GRIP_CENTRE[1], UPRIGHT_GRIP_CENTRE[2]);
    group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
    group.position.x += sgn * 0.012;
    group.position.y += -0.004;
    group.position.z += 0.008;

    const f01 = [0.70, 0.75, 0.65, 0.52];
    const f02 = [1.00, 1.05, 0.90, 0.45];
    const f03 = [0.75, 1.15, 0.75, 0.40];
    const splay = [0.055, 0.012, -0.016, -0.045];
    const fnames = ['index', 'middle', 'ring', 'pinky'] as const;
    for (let i = 0; i < 4; i++) {
      setBoneDelta(`${fnames[i]}_01_r`, f01[i], 0, sgn * splay[i]);
      setBoneDelta(`${fnames[i]}_02_r`, f02[i], 0, 0);
      setBoneDelta(`${fnames[i]}_03_r`, f03[i], 0, 0);
    }
    setBoneDelta('thumb_01_r', -0.02, sgn * 0.28, sgn * 0.78);
    setBoneDelta('thumb_02_r', 0.40, 0, 0);
    setBoneDelta('thumb_03_r', 0.30, 0, 0);

    const toolMount = new THREE.Group();
    toolMount.position.set(0, -0.032, -0.056);
    forearm.add(toolMount);

    const pryMount = new THREE.Group();
    pryMount.position.set(PRYBAR_LOCAL_POS[0], PRYBAR_LOCAL_POS[1], PRYBAR_LOCAL_POS[2]);
    pryMount.rotation.set(PRYBAR_LOCAL_ROT[0], PRYBAR_LOCAL_ROT[1], PRYBAR_LOCAL_ROT[2]);
    toolMount.add(pryMount);
    pryMount.add(pryGltf.scene);

    const skinMesh = skinned!;
    const posAttr = skinMesh.geometry.attributes.position;
    const idxAttr = skinMesh.geometry.attributes.skinIndex;
    const wgtAttr = skinMesh.geometry.attributes.skinWeight;
    const boneList = skinMesh.skeleton.bones;
    const vertBones: string[] = [];
    for (let i = 0; i < posAttr.count; i++) {
      let bestW = -1;
      let bestB = 0;
      for (let k = 0; k < 4; k++) {
        const w = wgtAttr.getComponent(i, k);
        if (w > bestW) {
          bestW = w;
          bestB = idxAttr.getComponent(i, k);
        }
      }
      vertBones.push(boneList[bestB]?.name ?? '');
    }

    // Verify across five stride animation phases from engine.ts applyHandsMotionPose()
    const strideHz = 1.85;
    const phases = [0.0, 0.14, 0.27, 0.41, 0.54];
    const v = new THREE.Vector3();

    for (const phaseS of phases) {
      const w = phaseS * Math.PI * 2 * strideHz;
      const bob = Math.abs(Math.sin(w * 0.5)) * 0.018;
      const swayX = Math.sin(w * 0.5) * 0.012;
      const wristPitchR = Math.sin(w * 0.5 + Math.PI + 0.2) * 0.055;
      const wristRollR = Math.cos(w * 0.5 + Math.PI) * 0.038;

      handRoot.position.set(0.22 + swayX, -0.11 + bob, -0.52);
      handRoot.rotation.set(0.14 + wristPitchR, -0.24, 0.12 + wristRollR);
      handRoot.updateMatrixWorld(true);
      skinMesh.skeleton.update();
      pryGltf.scene.updateMatrixWorld(true);
      const invPry = pryGltf.scene.matrixWorld.clone().invert();

      const minSignedByBone = new Map<string, number>();
      let totalPenetratingVerts = 0;

      for (let i = 0; i < posAttr.count; i++) {
        v.fromBufferAttribute(posAttr, i);
        skinMesh.applyBoneTransform(i, v);
        v.applyMatrix4(skinMesh.matrixWorld).applyMatrix4(invPry);
        const signedMm = (Math.hypot(v.x, v.z) - rodRadiusAtY(v.y)) * 1000;
        const bn = vertBones[i];
        const prev = minSignedByBone.get(bn) ?? 999;
        if (signedMm < prev) minSignedByBone.set(bn, signedMm);
        if (signedMm < -0.1 && v.y >= -0.22 && v.y <= 0.18) {
          totalPenetratingVerts++;
        }
      }

      // Zero penetration anywhere on the hand
      expect(totalPenetratingVerts, `phaseS=${phaseS} should have 0 penetrating verts`).toBe(0);

      // Palm & all distal finger/thumb pads in snug contact (<= 2.5 mm, >= 0.0 mm)
      for (const bn of ['hand_r', 'index_03_r', 'middle_03_r', 'ring_03_r', 'pinky_03_r', 'thumb_03_r']) {
        const d = minSignedByBone.get(bn)!;
        expect(d, `${bn} at phaseS=${phaseS} should not penetrate`).toBeGreaterThanOrEqual(0.0);
        expect(d, `${bn} at phaseS=${phaseS} should be within 2.5 mm of cord grip`).toBeLessThanOrEqual(2.5);
      }
    }
  });
});

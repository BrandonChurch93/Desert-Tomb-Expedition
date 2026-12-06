import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildExplorerHandsPair } from './models';
import {
  applyPrybarRightHandMount,
  computeHandsMotionPose,
  createMpfbHandRig,
} from './loader';
import {
  evaluateExactGripContact,
  extractDeformedSkinnedMesh,
  extractTransformedToolMesh,
} from './exactMeshContact';

function parseGlbFromDisk(relPath: string): Promise<THREE.Group> {
  const absPath = resolve(process.cwd(), relPath);
  const buf = readFileSync(absPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  return new Promise((resolveScene, reject) => {
    loader.parse(ab, '', (gltf) => resolveScene(gltf.scene), reject);
  });
}

describe('right-hand pry bar grip — exact triangle-to-triangle & intentional contact-face verification', () => {
  it('has zero triangle intersections and tight palmar/pad contact across neutral, stride, and pickup poses while catching real penetrations and changing grasps', async () => {
    const [handScene, prybarScene] = await Promise.all([
      parseGlbFromDisk('public/assets/hands/hand_right.glb'),
      parseGlbFromDisk('public/assets/tools/prybar/prybar.glb'),
    ]);

    // Reuse the exact production scene hierarchy, pose function, and mount transform (zero copied angle literals)
    const handsPair = buildExplorerHandsPair();
    const rig = createMpfbHandRig(handScene, 'right', null);
    handsPair.right.forearm.add(rig.group);
    handsPair.right.toolMount.add(prybarScene);
    applyPrybarRightHandMount(prybarScene);

    let skinned: THREE.SkinnedMesh | null = null;
    rig.group.traverse((obj) => {
      if (obj instanceof THREE.SkinnedMesh && obj.name === 'explorer_hand_skin_right') {
        skinned = obj;
      }
    });
    expect(skinned).not.toBeNull();

    const measureCurrent = () => {
      handsPair.root.updateMatrixWorld(true);
      const handMesh = extractDeformedSkinnedMesh(skinned!);
      const barMesh = extractTransformedToolMesh(prybarScene);
      return evaluateExactGripContact(handMesh, barMesh);
    };

    // 1. Neutral hands.test pose (phaseS = 0)
    handsPair.right.setGrip('prybar');
    rig.applyPose('prybar');
    const neutralMotion = computeHandsMotionPose(0);
    handsPair.right.root.position.set(
      neutralMotion.rightPosition[0],
      neutralMotion.rightPosition[1],
      neutralMotion.rightPosition[2],
    );
    handsPair.right.root.rotation.set(
      neutralMotion.rightRotation[0],
      neutralMotion.rightRotation[1],
      neutralMotion.rightRotation[2],
    );
    const neutralReport = measureCurrent();

    expect(neutralReport.handTriCount).toBeGreaterThan(10000);
    expect(neutralReport.barMountedTriCount).toBeGreaterThan(1000);
    expect(neutralReport.intersectingTriPairs).toBe(0);
    expect(neutralReport.thumbSelfIntersections).toBe(0);
    expect(neutralReport.globalMinVertexToBarMm).toBeGreaterThanOrEqual(0.4);

    for (const cf of neutralReport.contactFaces) {
      expect(cf.contactFaceVerts, `${cf.bone} intentional contact face verts`).toBeGreaterThanOrEqual(50);
      expect(cf.meanNormalDot, `${cf.bone} outward normal faces bar`).toBeGreaterThanOrEqual(0.65);
      expect(cf.minDistMm, `${cf.bone} min contact clearance`).toBeGreaterThanOrEqual(0.4);
      expect(cf.minDistMm, `${cf.bone} min contact clearance`).toBeLessThanOrEqual(3.5);
      expect(cf.patchMedianDistMm, `${cf.bone} pad patch median clearance`).toBeLessThanOrEqual(6.0);
      expect(cf.nearestBarLocalY, `${cf.bone} touches cord wrap zone`).toBeGreaterThanOrEqual(-0.105);
      expect(cf.nearestBarLocalY, `${cf.bone} touches cord wrap zone`).toBeLessThanOrEqual(0.080);
    }

    // 2. Shared rigid motion: stride bob/sway phases & arbitrary pickup wrist orientation
    for (const phaseS of [0.14, 0.27, 0.41]) {
      const m = computeHandsMotionPose(phaseS);
      handsPair.right.root.position.set(m.rightPosition[0], m.rightPosition[1], m.rightPosition[2]);
      handsPair.right.root.rotation.set(m.rightRotation[0], m.rightRotation[1], m.rightRotation[2]);
      const rep = measureCurrent();
      expect(rep.intersectingTriPairs, `stride phase ${phaseS}`).toBe(0);
      expect(Math.abs(rep.globalMinVertexToBarMm - neutralReport.globalMinVertexToBarMm)).toBeLessThanOrEqual(0.05);
      for (let i = 0; i < rep.contactFaces.length; i++) {
        expect(
          Math.abs(rep.contactFaces[i].minDistMm - neutralReport.contactFaces[i].minDistMm),
          `rigid invariance ${rep.contactFaces[i].bone} @ ${phaseS}`,
        ).toBeLessThanOrEqual(0.05);
      }
    }

    // Arbitrary pickup wrist pose in world space (VR / performer carry)
    handsPair.right.root.position.set(0.31, -0.28, -0.44);
    handsPair.right.root.quaternion.setFromEuler(new THREE.Euler(-0.42, 0.55, -0.28));
    const pickupRigidReport = measureCurrent();
    expect(pickupRigidReport.intersectingTriPairs).toBe(0);
    expect(Math.abs(pickupRigidReport.globalMinVertexToBarMm - neutralReport.globalMinVertexToBarMm)).toBeLessThanOrEqual(0.05);

    // 3. Changing grasp (distinct from shared rigid motion): opening fingers and relaxed pre-pickup pose
    handsPair.right.root.position.set(
      neutralMotion.rightPosition[0],
      neutralMotion.rightPosition[1],
      neutralMotion.rightPosition[2],
    );
    handsPair.right.root.rotation.set(
      neutralMotion.rightRotation[0],
      neutralMotion.rightRotation[1],
      neutralMotion.rightRotation[2],
    );
    const idxBone = rig.bones.get('index_01_r')!;
    const midBone = rig.bones.get('middle_01_r')!;
    idxBone.rotation.x -= 0.35;
    midBone.rotation.x -= 0.35;
    const partialOpenReport = measureCurrent();
    const neutralIdx = neutralReport.contactFaces.find((c) => c.bone === 'index_03_r')!;
    const openIdx = partialOpenReport.contactFaces.find((c) => c.bone === 'index_03_r')!;
    expect(openIdx.minDistMm).toBeGreaterThan(neutralIdx.minDistMm + 3.0);

    handsPair.right.setGrip('relaxed');
    rig.applyPose('relaxed');
    const relaxedReport = measureCurrent();
    const relaxedIdx = relaxedReport.contactFaces.find((c) => c.bone === 'index_03_r')!;
    expect(relaxedIdx.minDistMm).toBeGreaterThan(40.0);

    // 4. Penetration counterexamples: verify exact triangle-triangle intersector catches real penetrations
    handsPair.right.setGrip('prybar');
    rig.applyPose('prybar');
    applyPrybarRightHandMount(prybarScene);

    // Subtle -4 mm shift toward curled fingers
    prybarScene.position.x -= 0.004;
    const subtlePenReport = measureCurrent();
    expect(subtlePenReport.intersectingTriPairs).toBeGreaterThan(100);

    // Larger +15 mm shift into palm/thumb
    applyPrybarRightHandMount(prybarScene);
    prybarScene.position.x += 0.015;
    const palmPenReport = measureCurrent();
    expect(palmPenReport.intersectingTriPairs).toBeGreaterThan(200);
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { buildExplorerHandsPair } from './models';
import { applyTorchLeftHandMount, createMpfbHandRig } from './loader';
import {
  evaluateExactTorchGripContact,
  extractDeformedSkinnedMesh,
  extractTransformedToolMesh,
} from './exactTorchContact';

function loadGlbScene(relPath: string): Promise<THREE.Group> {
  const bytes = readFileSync(resolve(process.cwd(), relPath));
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Promise((res, rej) => {
    new GLTFLoader().parse(ab, '', (gltf) => res(gltf.scene), rej);
  });
}

async function buildProductionLeftTorchScene() {
  const [handScene, torchScene] = await Promise.all([
    loadGlbScene('public/assets/hands/hand_left.glb'),
    loadGlbScene('public/assets/tools/torch/torch.glb'),
  ]);
  const handsPair = buildExplorerHandsPair();
  const rig = createMpfbHandRig(handScene, 'left', null);
  handsPair.left.forearm.add(rig.group);
  handsPair.left.toolMount.add(torchScene);
  let skinned: THREE.SkinnedMesh | null = null;
  rig.group.traverse((obj) => {
    if (obj instanceof THREE.SkinnedMesh) skinned = obj;
  });
  if (!skinned) throw new Error('Expected SkinnedMesh in hand_left.glb');
  return { handsPair, rig, torchScene, skinned: skinned as THREE.SkinnedMesh };
}

describe('left-hand torch grip exact mesh contact (carried & pickup)', () => {
  it('achieves zero hand-vs-torch intersections, zero thumb self-intersections, and tight intentional contact in carried and pickup poses', async () => {
    const { handsPair, rig, torchScene, skinned } = await buildProductionLeftTorchScene();

    handsPair.left.setGrip('torch');
    rig.applyPose('torch');
    handsPair.left.root.position.set(-0.22, -0.11, -0.54);
    handsPair.left.root.rotation.set(0.14, 0.24, -0.12);

    // 1. Normal carried pose (mountToolsInHands / hands.test)
    applyTorchLeftHandMount(torchScene, 'carried');
    handsPair.root.updateMatrixWorld(true);
    const carried = evaluateExactTorchGripContact(
      extractDeformedSkinnedMesh(skinned),
      extractTransformedToolMesh(torchScene),
    );
    expect(carried.intersectingTriPairs).toBe(0);
    expect(carried.thumbSelfIntersections).toBe(0);
    expect(carried.contactFaces.length).toBe(6);
    for (const face of carried.contactFaces) {
      expect(face.contactFaceVerts).toBeGreaterThan(0);
      expect(face.minDistMm).toBeLessThanOrEqual(4.5);
    }

    // 2. Pickup pose (walk simulation pickup / props.brush)
    applyTorchLeftHandMount(torchScene, 'pickup');
    handsPair.root.updateMatrixWorld(true);
    const pickup = evaluateExactTorchGripContact(
      extractDeformedSkinnedMesh(skinned),
      extractTransformedToolMesh(torchScene),
    );
    expect(pickup.intersectingTriPairs).toBe(0);
    expect(pickup.thumbSelfIntersections).toBe(0);
    expect(pickup.contactFaces.length).toBe(6);
    for (const face of pickup.contactFaces) {
      expect(face.contactFaceVerts).toBeGreaterThan(0);
      expect(face.minDistMm).toBeLessThanOrEqual(4.0);
    }
  });

  it('is invariant under rigid camera/world motion of the forearm root and detects real penetration counterexamples', async () => {
    const { handsPair, rig, torchScene, skinned } = await buildProductionLeftTorchScene();
    handsPair.left.setGrip('torch');
    rig.applyPose('torch');
    applyTorchLeftHandMount(torchScene, 'carried');

    // Rigid world transform of handsPair.root must not alter contact metrics
    handsPair.root.position.set(12.4, -3.2, 41.8);
    handsPair.root.rotation.set(0.42, -1.15, 0.28);
    handsPair.root.updateMatrixWorld(true);
    const rigid = evaluateExactTorchGripContact(
      extractDeformedSkinnedMesh(skinned),
      extractTransformedToolMesh(torchScene),
    );
    expect(rigid.intersectingTriPairs).toBe(0);
    expect(rigid.thumbSelfIntersections).toBe(0);

    // Counterexample: pushing the torch shaft 14 mm into the palm must report clear exact intersections
    torchScene.position.x -= 0.014;
    handsPair.root.updateMatrixWorld(true);
    const penetrated = evaluateExactTorchGripContact(
      extractDeformedSkinnedMesh(skinned),
      extractTransformedToolMesh(torchScene),
    );
    expect(penetrated.intersectingTriPairs).toBeGreaterThan(20);
  });
});

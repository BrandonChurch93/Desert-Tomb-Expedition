import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { buildExplorerHandsPair } from './models';
import {
  applyTorchLeftHandMount,
  createMpfbHandRig,
  TORCH_CARRIED_MOUNT,
  TORCH_PICKUP_MOUNT,
} from './loader';
import {
  evaluateExactTorchGripContact,
  extractDeformedSkinnedMesh,
  extractTransformedToolMesh,
} from './exactTorchContact';

async function loadLeftHandFixture() {
  const glbBuf = readFileSync(resolve(process.cwd(), 'public/assets/hands/hand_left.glb'));
  const loader = new GLTFLoader();
  const gltf = await new Promise<any>((res, rej) =>
    loader.parse(
      glbBuf.buffer.slice(glbBuf.byteOffset, glbBuf.byteOffset + glbBuf.byteLength),
      '',
      res,
      rej,
    ),
  );
  const rig = createMpfbHandRig(gltf.scene, 'left', null);
  let handSkinned: THREE.SkinnedMesh | null = null;
  rig.group.traverse((o) => {
    if (!(o as THREE.SkinnedMesh).isSkinnedMesh) return;
    const name = (o.name || '').toLowerCase();
    if (name.includes('sleeve') || name.includes('cuff')) return;
    handSkinned = o as THREE.SkinnedMesh;
  });
  if (!handSkinned) throw new Error('explorer_hand_skin_left SkinnedMesh not found');
  return { rig, handSkinned: handSkinned as THREE.SkinnedMesh };
}

async function loadHeroTorchRoot(): Promise<THREE.Group> {
  const glbBuf = readFileSync(resolve(process.cwd(), 'public/assets/tools/torch/torch.glb'));
  const loader = new GLTFLoader();
  const gltf = await new Promise<any>((res, rej) =>
    loader.parse(
      glbBuf.buffer.slice(glbBuf.byteOffset, glbBuf.byteOffset + glbBuf.byteLength),
      '',
      res,
      rej,
    ),
  );
  const root = new THREE.Group();
  root.add(gltf.scene);
  return root;
}

function buildLiveHandHierarchy(rigGroup: THREE.Group) {
  const pair = buildExplorerHandsPair();
  pair.left.forearm.add(rigGroup);
  return {
    worldRoot: pair.root,
    leftRoot: pair.left.root,
    forearm: pair.left.forearm,
    toolMount: pair.left.toolMount,
    dispose: () => pair.dispose(),
  };
}

describe('Moving left-hand torch grip (deformed mesh, live paths & fingertip topology)', () => {
  it('maintains zero shaft/self intersections and tight clearances across live normal-carry stride phases', async () => {
    const { rig, handSkinned } = await loadLeftHandFixture();
    const { worldRoot, leftRoot, toolMount, dispose } = buildLiveHandHierarchy(rig.group);
    const torchRoot = await loadHeroTorchRoot();
    rig.applyPose('torch');
    toolMount.add(torchRoot);
    applyTorchLeftHandMount(torchRoot, 'carried');

    const phases = [0, 0.35, 0.7, 1.05, 1.4];
    for (const phaseS of phases) {
      const bobY = Math.sin(phaseS * 4.2) * 0.018;
      const swayX = Math.cos(phaseS * 2.1) * 0.014;
      leftRoot.position.set(-0.26 + swayX, -0.22 + bobY, -0.34);
      leftRoot.rotation.set(0.14 + Math.sin(phaseS * 2.1) * 0.04, 0.24, -0.12);
      worldRoot.updateMatrixWorld(true);

      const rep = evaluateExactTorchGripContact(
        extractDeformedSkinnedMesh(handSkinned),
        extractTransformedToolMesh(torchRoot),
      );
      expect(rep.intersectingTriPairs, `phase ${phaseS}s shaft intersections`).toBe(0);
      expect(rep.thumbSelfIntersections, `phase ${phaseS}s thumb self-hits`).toBe(0);
      for (const cf of rep.contactFaces) {
        expect(cf.minDistMm, `phase ${phaseS}s ${cf.bone} clearance`).toBeLessThan(3.0);
      }
    }
    dispose();
  });

  it('maintains zero shaft/self intersections across live pickup (grab/lift/settle) and burial-dip tilt', async () => {
    const { rig, handSkinned } = await loadLeftHandFixture();
    const { worldRoot, leftRoot, toolMount, dispose } = buildLiveHandHierarchy(rig.group);
    const torchRoot = await loadHeroTorchRoot();
    rig.applyPose('torch');
    toolMount.add(torchRoot);
    applyTorchLeftHandMount(torchRoot, 'pickup');

    const poses = [
      { label: 'pickup-grab', pos: [22.62, -0.78, 54.48], rot: [0.14, 0.24, -0.12] },
      { label: 'pickup-lift', pos: [22.58, -0.42, 54.52], rot: [0.10, 0.24, -0.12] },
      { label: 'pickup-settle', pos: [22.55, -0.18, 54.56], rot: [0.14, 0.24, -0.12] },
      { label: 'burial-dip', pos: [-0.47, -2.26, -105.935], rot: [-0.28, 0.24, -0.18] },
    ] as const;

    for (const p of poses) {
      leftRoot.position.set(p.pos[0], p.pos[1], p.pos[2]);
      leftRoot.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      worldRoot.updateMatrixWorld(true);

      const rep = evaluateExactTorchGripContact(
        extractDeformedSkinnedMesh(handSkinned),
        extractTransformedToolMesh(torchRoot),
      );
      expect(rep.intersectingTriPairs, `${p.label} shaft intersections`).toBe(0);
      expect(rep.thumbSelfIntersections, `${p.label} thumb self-hits`).toBe(0);
      for (const cf of rep.contactFaces) {
        expect(cf.minDistMm, `${p.label} ${cf.bone} clearance`).toBeLessThan(3.0);
      }
    }
    dispose();
  });

  it('does not count a deliberately stowed torch as a failed grip, and restores clean contact on re-take', async () => {
    const { rig, handSkinned } = await loadLeftHandFixture();
    const { worldRoot, toolMount, dispose } = buildLiveHandHierarchy(rig.group);
    const toolsGroup = new THREE.Group();
    worldRoot.add(toolsGroup);
    const torchRoot = await loadHeroTorchRoot();

    // Stow torch in door_seal_holder (parented to toolsGroup, relaxed left hand)
    rig.applyPose('relaxed');
    toolsGroup.add(torchRoot);
    torchRoot.position.set(0.45, 0.1, -0.3);
    worldRoot.updateMatrixWorld(true);

    const isHeldWhenStowed = torchRoot.parent === toolMount;
    expect(isHeldWhenStowed).toBe(false);

    // Re-take torch into left hand
    rig.applyPose('torch');
    toolMount.add(torchRoot);
    applyTorchLeftHandMount(torchRoot, 'pickup');
    worldRoot.updateMatrixWorld(true);

    expect(torchRoot.parent === toolMount).toBe(true);
    const rep = evaluateExactTorchGripContact(
      extractDeformedSkinnedMesh(handSkinned),
      extractTransformedToolMesh(torchRoot),
    );
    expect(rep.intersectingTriPairs).toBe(0);
    expect(rep.thumbSelfIntersections).toBe(0);
    dispose();
  });

  it('verifies loaded left-hand fingertip meshes are closed manifolds with outward normals (no open tubes)', async () => {
    const { handSkinned } = await loadLeftHandFixture();
    const geo = handSkinned.geometry;
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
    const idx = geo.getIndex()!;
    const skinIdx = geo.getAttribute('skinIndex') as THREE.BufferAttribute;
    const skinW = geo.getAttribute('skinWeight') as THREE.BufferAttribute;
    const bones = handSkinned.skeleton.bones;

    const domBone: string[] = new Array(pos.count);
    const posKeyMap = new Map<string, number>();
    const weldedId = new Int32Array(pos.count);
    let nextId = 0;

    for (let i = 0; i < pos.count; i++) {
      let bestW = -1, bestB = 0;
      for (let k = 0; k < 4; k++) {
        const w = k === 0 ? skinW.getX(i) : k === 1 ? skinW.getY(i) : k === 2 ? skinW.getZ(i) : skinW.getW(i);
        if (w > bestW) {
          bestW = w;
          bestB = k === 0 ? skinIdx.getX(i) : k === 1 ? skinIdx.getY(i) : k === 2 ? skinIdx.getZ(i) : skinIdx.getW(i);
        }
      }
      domBone[i] = bones[bestB]?.name ?? 'unknown';
      const key = `${Math.round(pos.getX(i) * 20000)},${Math.round(pos.getY(i) * 20000)},${Math.round(pos.getZ(i) * 20000)}`;
      let id = posKeyMap.get(key);
      if (id === undefined) {
        id = nextId++;
        posKeyMap.set(key, id);
      }
      weldedId[i] = id;
    }

    const edgeCounts = new Map<string, number>();
    const edgeBones = new Map<string, string>();
    const invertedByBone: Record<string, number> = {};
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ab = new THREE.Vector3(), ac = new THREE.Vector3(), faceN = new THREE.Vector3(), avgN = new THREE.Vector3();

    for (let t = 0; t < idx.count / 3; t++) {
      const i0 = idx.getX(t * 3), i1 = idx.getX(t * 3 + 1), i2 = idx.getX(t * 3 + 2);
      const w0 = weldedId[i0], w1 = weldedId[i1], w2 = weldedId[i2];
      const tb = domBone[i0];
      for (const [u, v] of [[w0, w1], [w1, w2], [w2, w0]]) {
        if (u === v) continue;
        const ek = u < v ? `${u}_${v}` : `${v}_${u}`;
        edgeCounts.set(ek, (edgeCounts.get(ek) ?? 0) + 1);
        if (!edgeBones.has(ek)) edgeBones.set(ek, tb);
      }
      a.fromBufferAttribute(pos, i0);
      b.fromBufferAttribute(pos, i1);
      c.fromBufferAttribute(pos, i2);
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      faceN.crossVectors(ab, ac);
      if (faceN.lengthSq() > 1e-14) {
        faceN.normalize();
        avgN.set(
          norm.getX(i0) + norm.getX(i1) + norm.getX(i2),
          norm.getY(i0) + norm.getY(i1) + norm.getY(i2),
          norm.getZ(i0) + norm.getZ(i1) + norm.getZ(i2),
        ).normalize();
        if (faceN.dot(avgN) < 0) invertedByBone[tb] = (invertedByBone[tb] ?? 0) + 1;
      }
    }

    const boundaryByBone: Record<string, number> = {};
    for (const [ek, cnt] of edgeCounts.entries()) {
      if (cnt === 1) {
        const bn = edgeBones.get(ek)!;
        boundaryByBone[bn] = (boundaryByBone[bn] ?? 0) + 1;
      }
    }

    // All 5 fingertips are closed manifold caps (0 boundary edges)
    for (const tip of ['index_03_l', 'middle_03_l', 'ring_03_l', 'pinky_03_l', 'thumb_03_l']) {
      expect(boundaryByBone[tip] ?? 0, `${tip} must have 0 open boundary edges`).toBe(0);
    }
    // All 4 fingers turning across the torch shaft have 0 inverted normals
    for (const finger of ['index_03_l', 'middle_03_l', 'ring_03_l', 'pinky_03_l']) {
      expect(invertedByBone[finger] ?? 0, `${finger} must have 0 inverted normals`).toBe(0);
    }
    // Verify exported mount constants match axis-aligned specification
    expect(TORCH_CARRIED_MOUNT.position).toEqual([0, -0.08, 0]);
    expect(TORCH_PICKUP_MOUNT.position).toEqual([-0.0048, -0.0212, -0.0119]);
  });
});

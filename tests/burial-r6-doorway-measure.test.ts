import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from '../src/scenes/blockout';

const DOOR_OPENING_BOX = new THREE.Box3(
  new THREE.Vector3(-1.1, -3.5, -105.0),
  new THREE.Vector3(1.1, -0.9, -104.5),
);

function measureScorpionDoorwayOverlap(scene: BlockoutScene) {
  scene.root.updateMatrixWorld(true);
  const rootBox = new THREE.Box3().setFromObject(scene.scorpionRig.root);
  const piercingMeshes: Array<{ name: string; min: number[]; max: number[] }> = [];
  scene.scorpionRig.root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh || !obj.visible) return;
    const b = new THREE.Box3().setFromObject(obj);
    if (b.intersectsBox(DOOR_OPENING_BOX)) {
      piercingMeshes.push({
        name: obj.name,
        min: b.min.toArray().map((v) => +v.toFixed(4)),
        max: b.max.toArray().map((v) => +v.toFixed(4)),
      });
    }
  });
  return {
    rootMin: rootBox.min.toArray().map((v) => +v.toFixed(4)),
    rootMax: rootBox.max.toArray().map((v) => +v.toFixed(4)),
    protrusionPastWestJambM: +(rootBox.max.x - -1.1).toFixed(4),
    penetrationIntoBurialM: +(Math.max(0, -105.0 - rootBox.min.z)).toFixed(4),
    piercingMeshes,
  };
}

describe('Burial R6 gallery-to-burial doorway clearance and negative control', () => {
  it('clears the Area 7 -> Area 8 doorway plane and stays inside Area 7 west wall after the local rest-heading fix', () => {
    const scene = new BlockoutScene(1922, 'rough');
    const after = measureScorpionDoorwayOverlap(scene);

    expect(after.piercingMeshes).toEqual([]);
    expect(after.penetrationIntoBurialM).toBe(0);
    expect(after.rootMin[0]).toBeGreaterThanOrEqual(-4.4);
    expect(after.rootMax[0]).toBeLessThanOrEqual(-0.7);
    scene.dispose();
  });

  it('negative control: reproduces the pre-fix (+90 deg) doorway piercing and claw protrusion when unfixed heading is applied', () => {
    const scene = new BlockoutScene(1922, 'rough');
    // Re-apply pre-fix rest heading (+90 deg facing +X across doorway)
    scene.scorpionRig.bodyGroup.rotation.y = Math.PI * 0.5;
    const neg = measureScorpionDoorwayOverlap(scene);

    expect(neg.piercingMeshes.length).toBeGreaterThanOrEqual(4);
    expect(neg.piercingMeshes.map((m) => m.name)).toContain('scorpion_claw_palm_mesh_R');
    expect(neg.protrusionPastWestJambM).toBeGreaterThan(2.0);
    expect(neg.penetrationIntoBurialM).toBeGreaterThan(0.15);
    scene.dispose();
  });
});

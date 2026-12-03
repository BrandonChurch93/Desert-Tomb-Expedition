import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAMP_OPEN_CRATE } from './spec';
import { INITIAL_TOOL_POSITIONS } from '../../hands/tools';
import { buildPitchTorch, buildPryBar, buildSunDisc } from '../../hands/index';

const DEG2RAD = Math.PI / 180;

function makeTransform(tx: number, ty: number, tz: number, rx = 0, ry = 0, rz = 0): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
  m.compose(new THREE.Vector3(tx, ty, tz), q, new THREE.Vector3(1, 1, 1));
  return m;
}

function localBox(parts: Array<{ g: THREE.BufferGeometry; m: THREE.Matrix4 }>): THREE.Box3 {
  const box = new THREE.Box3();
  for (const { g, m } of parts) {
    g.applyMatrix4(m);
    g.computeBoundingBox();
    box.union(g.boundingBox!);
    g.dispose();
  }
  return box;
}

describe('camp foreground open crate tools — zero pairwise intersection', () => {
  it('separates all 3 static resting tools and all 3 interactive pickup tools in crate-local space', () => {
    const [cx, cy, cz] = CAMP_OPEN_CRATE.centre;
    const crateToWorld = makeTransform(cx, cy, cz, 0, CAMP_OPEN_CRATE.turnYDeg * DEG2RAD, 0);
    const worldToCrate = crateToWorld.clone().invert();

    // 3 static resting tools (exact transforms from src/world/camp/geometry.ts)
    const torchLocal = makeTransform(-0.1, 0.11, 0.16, 0.0, 0.0, Math.PI / 2);
    const staticTorch = localBox([
      { g: new THREE.CylinderGeometry(0.02, 0.024, 0.44, 12), m: torchLocal },
      { g: new THREE.CylinderGeometry(0.036, 0.026, 0.06, 12), m: new THREE.Matrix4().multiplyMatrices(torchLocal, makeTransform(0, 0.22, 0)) },
      { g: new THREE.CylinderGeometry(0.052, 0.042, 0.15, 12), m: new THREE.Matrix4().multiplyMatrices(torchLocal, makeTransform(0, 0.31, 0)) },
    ]);

    const pryLocal = makeTransform(-0.16, 0.1, -0.16, 0.0, 0.0, Math.PI / 2);
    const staticPry = localBox([
      { g: new THREE.CylinderGeometry(0.014, 0.014, 0.54, 6), m: pryLocal },
      { g: new THREE.TorusGeometry(0.048, 0.013, 5, 10, Math.PI * 1.1), m: new THREE.Matrix4().multiplyMatrices(pryLocal, makeTransform(0.035, 0.27, 0, 0, 0, Math.PI / 2)) },
    ]);

    const discLocal = makeTransform(0.32, 0.125, 0.0, 0.06, 0.0, -0.05);
    const staticDisc = localBox([
      { g: new THREE.CylinderGeometry(0.18, 0.185, 0.032, 16), m: discLocal },
      { g: new THREE.SphereGeometry(0.055, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), m: new THREE.Matrix4().multiplyMatrices(discLocal, makeTransform(0, 0.014, 0)) },
    ]);

    const iTorch = buildPitchTorch({ seed: 1922 });
    const iPry = buildPryBar({ seed: 1922 });
    const iDisc = buildSunDisc({ seed: 1922 });

    const boxes: Array<[string, THREE.Box3]> = [
      ['static_torch', staticTorch],
      ['static_prybar', staticPry],
      ['static_disc', staticDisc],
    ];

    for (const [name, id, asset] of [
      ['tool_torch', 'torch', iTorch],
      ['tool_prybar', 'prybar', iPry],
      ['tool_disc', 'disc', iDisc],
    ] as const) {
      const p = INITIAL_TOOL_POSITIONS[id];
      asset.root.position.set(p[0], p[1], p[2]);
      asset.root.updateMatrixWorld(true);
      const worldBox = new THREE.Box3().setFromObject(asset.root);
      const crateBox = worldBox.clone().applyMatrix4(worldToCrate);
      boxes.push([name, crateBox]);
      asset.dispose();
    }

    const intersections: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        if (boxes[i][1].intersectsBox(boxes[j][1])) {
          intersections.push(`${boxes[i][0]} <-> ${boxes[j][0]}`);
        }
      }
    }
    expect(intersections).toEqual([]);
  });
});

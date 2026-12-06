import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAMP_OPEN_CRATE } from './spec';
import { buildCratesAndCansGeometry } from './geometry';
import { SeededRandom } from '../../core/random';
import {
  CRATE_TOOL_ROTATIONS,
  INITIAL_TOOL_POSITIONS,
  MESSAGE_VISUAL_STYLE,
  buildPitchTorch,
  buildPryBar,
  buildSunDisc,
  createToolSystemState,
  pickUpTool,
  stepToolSystem,
} from '../../hands/index';
import { BlockoutScene } from '../../scenes/blockout';

const DEG2RAD = Math.PI / 180;

function makeTransform(tx: number, ty: number, tz: number, rx = 0, ry = 0, rz = 0): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
  m.compose(new THREE.Vector3(tx, ty, tz), q, new THREE.Vector3(1, 1, 1));
  return m;
}

/** Exact crate-local AABB computed from every transformed vertex (not a bloated world-AABB re-transform). */
function crateLocalVertexBox(root: THREE.Object3D, worldToCrate: THREE.Matrix4): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const mat = new THREE.Matrix4();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    // Skip unlit flame sub-meshes if hidden
    if (!obj.visible) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;
    mat.multiplyMatrices(worldToCrate, obj.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mat);
      box.expandByPoint(v);
    }
  });
  return box;
}

describe('camp foreground open crate tools — single interactive tool per item, inside footprint, zero crossings', () => {
  const [cx, cy, cz] = CAMP_OPEN_CRATE.centre;
  const [w, h, d] = CAMP_OPEN_CRATE.size; // 1.1, 0.3, 0.6
  const crateToWorld = makeTransform(cx, cy, cz, 0, CAMP_OPEN_CRATE.turnYDeg * DEG2RAD, 0);
  const worldToCrate = crateToWorld.clone().invert();
  const wallT = 0.032;

  it('places each tool pickup inside the crate footprint with zero tool-tool or tool-board crossings', () => {
    const builders = [
      ['torch', buildPitchTorch({ seed: 1922 })],
      ['prybar', buildPryBar({ seed: 1922 })],
      ['disc', buildSunDisc({ seed: 1922 })],
    ] as const;

    // Crate board & corner cleat boxes in crate-local space (matching src/world/camp/geometry.ts)
    const boardBoxes: Array<[string, THREE.Box3]> = [
      ['floor', new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -d / 2), new THREE.Vector3(w / 2, -h / 2 + 0.03, d / 2))],
      ['wall_front', new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, d / 2 - wallT), new THREE.Vector3(w / 2, h / 2, d / 2))],
      ['wall_back', new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -d / 2), new THREE.Vector3(w / 2, h / 2, -d / 2 + wallT))],
      ['wall_right', new THREE.Box3(new THREE.Vector3(w / 2 - wallT, -h / 2, -d / 2), new THREE.Vector3(w / 2, h / 2, d / 2))],
      ['wall_left', new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -d / 2), new THREE.Vector3(-w / 2 + wallT, h / 2, d / 2))],
    ];
    for (const xs of [-1, 1]) {
      for (const zs of [-1, 1]) {
        const cxC = xs * (w * 0.5 - 0.045);
        const czC = zs * (d * 0.5 - 0.045);
        boardBoxes.push([
          `cleat_${xs}_${zs}`,
          new THREE.Box3(
            new THREE.Vector3(cxC - 0.0225, -h / 2, czC - 0.0225),
            new THREE.Vector3(cxC + 0.0225, h / 2, czC + 0.0225),
          ),
        ]);
      }
    }

    const toolBoxes: Array<[string, THREE.Box3]> = [];
    try {
      for (const [id, asset] of builders) {
        const p = INITIAL_TOOL_POSITIONS[id];
        const rot = CRATE_TOOL_ROTATIONS[id];

        // 1. Pickup position lies strictly inside the crate's inner footprint
        const localPos = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(worldToCrate);
        expect(Math.abs(localPos.x), `${id} pickup X must be inside crate`).toBeLessThan(w / 2 - wallT);
        expect(Math.abs(localPos.z), `${id} pickup Z must be inside crate`).toBeLessThan(d / 2 - wallT);

        // 2. Transform interactive tool to its resting pose inside the crate
        asset.root.position.set(p[0], p[1], p[2]);
        asset.root.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
        if (id === 'disc') {
          // Measure the actual face normal after the same YXZ transform as the world.
          const face = new THREE.Vector3(0, 0, 1).applyQuaternion(asset.root.quaternion);
          const crateForward = new THREE.Vector3(0, 0, 1)
            .applyAxisAngle(new THREE.Vector3(0, 1, 0), CAMP_OPEN_CRATE.turnYDeg * DEG2RAD);
          expect(face.angleTo(new THREE.Vector3(0, 1, 0)) / DEG2RAD).toBeCloseTo(12, 6);
          expect(face.dot(crateForward)).toBeGreaterThan(0);
        }
        const box = crateLocalVertexBox(asset.root, worldToCrate);
        toolBoxes.push([id, box]);

        // 3. No crossing with any crate wall, floor plank, or corner cleat
        for (const [bName, bBox] of boardBoxes) {
          expect(box.intersectsBox(bBox), `${id} must not intersect crate ${bName}`).toBe(false);
        }
      }

      // 4. Zero pairwise intersections between tools
      const crossings: string[] = [];
      for (let i = 0; i < toolBoxes.length; i++) {
        for (let j = i + 1; j < toolBoxes.length; j++) {
          if (toolBoxes[i][1].intersectsBox(toolBoxes[j][1])) {
            crossings.push(`${toolBoxes[i][0]} <-> ${toolBoxes[j][0]}`);
          }
        }
      }
      expect(crossings).toEqual([]);
    } finally {
      for (const [, asset] of builders) asset.dispose();
    }
  });

  it('has one shape per tool (no duplicate static tools in camp geometry) and hides each tool when taken', () => {
    // Verify camp props geometry has zero bronze/gold/iron static tool vertices inside the open crate interior
    const props = buildCratesAndCansGeometry('rough', new SeededRandom(1922));
    const v = new THREE.Vector3();
    for (const [key, geo] of Object.entries(props)) {
      if (key === 'crateWood' || key === 'straw') continue;
      const pos = geo?.attributes?.position;
      let insideCount = 0;
      if (pos) {
        for (let i = 0; i < pos.count; i++) {
          v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(worldToCrate);
          if (Math.abs(v.x) < w / 2 - wallT && Math.abs(v.z) < d / 2 - wallT && v.y > -h / 2 + 0.03 && v.y < h / 2 + 0.1) {
            insideCount++;
          }
        }
      }
      expect(insideCount, `camp props '${key}' must have 0 static tool vertices inside the open crate`).toBe(0);
    }
    for (const geo of Object.values(props)) geo.dispose();

    // Verify BlockoutScene shows each tool while in camp_crate and hides it once taken
    const scene = new BlockoutScene(1922);
    try {
      const sys = createToolSystemState();
      scene.syncTools(sys);
      expect(scene.toolMeshes.get('torch')!.visible).toBe(true);
      expect(scene.toolMeshes.get('prybar')!.visible).toBe(true);
      expect(scene.toolMeshes.get('disc')!.visible).toBe(true);

      pickUpTool(sys, 'torch', 'other');
      pickUpTool(sys, 'prybar', 'main');
      pickUpTool(sys, 'disc');
      scene.syncTools(sys);
      expect(scene.toolMeshes.get('torch')!.visible).toBe(false);
      expect(scene.toolMeshes.get('prybar')!.visible).toBe(false);
      expect(scene.toolMeshes.get('disc')!.visible).toBe(false);
    } finally {
      scene.dispose();
    }
  });

  it('keeps pick-up messages from the camp crate stop clear above all three tools (kit/04-LOOK.md rule 13)', () => {
    // Walker stop at the open crate from world/layout.json line 378
    const walkerPos: [number, number, number] = [22.987, -1.2, 54.946];
    const eyeY = walkerPos[1] + 1.65; // +0.45 m
    const sys = createToolSystemState();
    const msgs = stepToolSystem(sys, 0, walkerPos, 1.65, true);
    expect(msgs).toHaveLength(3);

    const halfLine = MESSAGE_VISUAL_STYLE.worldLineHeightM * 0.5;
    const highestToolTopY = CAMP_OPEN_CRATE.centre[1] + 0.19; // -0.86 m
    for (const msg of msgs) {
      const msgBottomY = msg.worldPosition[1] - halfLine;
      // Every pick-up message bottom edge must float well above the top of every crate tool
      expect(msgBottomY, `${msg.text} must float above crate tools`).toBeGreaterThan(highestToolTopY + 0.45);
      // And stay below eye level so sightline to the crate tools below is unobstructed
      const dx = msg.worldPosition[0] - walkerPos[0];
      const dz = msg.worldPosition[2] - walkerPos[2];
      const msgDist = Math.hypot(dx, dz);
      const msgLowAngle = Math.atan2(eyeY - msgBottomY, msgDist);
      for (const id of ['torch', 'prybar', 'disc'] as const) {
        const tp = INITIAL_TOOL_POSITIONS[id];
        const tDist = Math.hypot(tp[0] - walkerPos[0], tp[2] - walkerPos[2]);
        const toolTopAngle = Math.atan2(eyeY - highestToolTopY, tDist);
        // Smaller downward angle = higher in view than the tool's top
        expect(msgLowAngle, `${msg.text} must sit higher in view than ${id}`).toBeLessThan(toolTopAngle);
      }
    }
  });
});

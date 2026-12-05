import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAMP_OPEN_CRATE, CAMP_OPEN_CRATE_DRAWN_FOOT_BELOW_CENTRE_M, CAMP_OPEN_CRATE_DRAWN_SIZE } from './spec';
import { CAMP_LOOK_TOOL_POSE } from './look';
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

  it('lays each tool over the drawn crate as S01 shows it: pick-up place inside the drawn footprint, no tool through a board, no tool through another', () => {
    // Camp look round 12 (the lead's ruling A): the tools lie aslant over the rim, so the check is made on every
    // vertex (a slanted tool's upright box would cross the boards it only rests on). The boards are the DRAWN crate's
    // (1.54 x 0.5 x 0.84, src/world/camp/geometry.ts), in the crate's frame: y from the layout's centre.
    const [dw, dh, dd] = CAMP_OPEN_CRATE_DRAWN_SIZE;
    const bot = -CAMP_OPEN_CRATE_DRAWN_FOOT_BELOW_CENTRE_M;
    const boardTop = bot + dh - 0.011;
    const wall = 0.014 + 0.034;
    const boardBoxes: Array<[string, THREE.Box3]> = [
      ['floor', new THREE.Box3(new THREE.Vector3(-dw / 2, bot, -dd / 2), new THREE.Vector3(dw / 2, bot + 0.03, dd / 2))],
      ['wall_front', new THREE.Box3(new THREE.Vector3(-dw / 2, bot, dd / 2 - wall), new THREE.Vector3(dw / 2, boardTop, dd / 2))],
      ['wall_back', new THREE.Box3(new THREE.Vector3(-dw / 2, bot, -dd / 2), new THREE.Vector3(dw / 2, boardTop, -dd / 2 + wall))],
      ['wall_right', new THREE.Box3(new THREE.Vector3(dw / 2 - wall, bot, -dd / 2), new THREE.Vector3(dw / 2, boardTop, dd / 2))],
      ['wall_left', new THREE.Box3(new THREE.Vector3(-dw / 2, bot, -dd / 2), new THREE.Vector3(-dw / 2 + wall, boardTop, dd / 2))],
    ];
    const ids = ['torch', 'prybar', 'disc'] as const;
    const assets = { torch: buildPitchTorch({ seed: 1922 }), prybar: buildPryBar({ seed: 1922 }), disc: buildSunDisc({ seed: 1922 }) };
    const points: Record<string, THREE.Vector3[]> = {};
    const ownBox: Record<string, THREE.Box3> = {};
    const toOwn: Record<string, THREE.Matrix4> = {};
    try {
      for (const id of ids) {
        const asset = assets[id];
        const p = INITIAL_TOOL_POSITIONS[id];
        const rot = CRATE_TOOL_ROTATIONS[id];

        // 1. The pick-up place lies inside the drawn crate's inner footprint, and is the place named in the crate's frame
        const localPos = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(worldToCrate);
        expect(Math.abs(localPos.x), `${id} pickup X must be inside crate`).toBeLessThan(dw / 2 - wall);
        expect(Math.abs(localPos.z), `${id} pickup Z must be inside crate`).toBeLessThan(dd / 2 - wall);
        const lay = CAMP_LOOK_TOOL_POSE[id];
        expect(localPos.distanceTo(new THREE.Vector3(lay.at[0], lay.at[1], lay.at[2])), `${id}: world place = crate-frame place`).toBeLessThan(0.002);
        expect(rot[0]).toBeCloseTo(lay.turn[0], 3);
        expect(rot[1]).toBeCloseTo(lay.turn[1] + CAMP_OPEN_CRATE.turnYDeg * DEG2RAD, 3);
        expect(rot[2]).toBeCloseTo(lay.turn[2], 3);

        // its own box, unturned (the tools are long along their own axes, so this box is tight)
        asset.root.position.set(0, 0, 0);
        asset.root.rotation.set(0, 0, 0);
        asset.root.updateMatrixWorld(true);
        ownBox[id] = new THREE.Box3().setFromObject(asset.root);

        // 2. the tool in its resting pose: every vertex in the crate's frame
        asset.root.position.set(p[0], p[1], p[2]);
        asset.root.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
        asset.root.updateMatrixWorld(true);
        toOwn[id] = new THREE.Matrix4().multiplyMatrices(asset.root.matrixWorld.clone().invert(), crateToWorld);
        points[id] = [];
        const mat = new THREE.Matrix4();
        asset.root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
          const pos = obj.geometry.attributes.position;
          if (!pos) return;
          mat.multiplyMatrices(worldToCrate, obj.matrixWorld);
          for (let i = 0; i < pos.count; i++) points[id].push(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mat));
        });
        expect(points[id].length).toBeGreaterThan(50);
        // the whole box in the crate's frame (the old check's box), kept for the heights below
        expect(crateLocalVertexBox(asset.root, worldToCrate).max.y).toBeLessThan(bot + dh + 0.2);

        // 3. No vertex inside any board or the floor
        for (const [bName, bBox] of boardBoxes) {
          const inside = points[id].filter((q) => bBox.containsPoint(q)).length;
          expect(inside, `${id} must not pass through crate ${bName}`).toBe(0);
        }
      }

      // 4. No vertex of one tool inside another tool's own box
      const crossings: string[] = [];
      for (const a of ids) {
        for (const b of ids) {
          if (a === b) continue;
          const n = points[a].filter((q) => ownBox[b].containsPoint(q.clone().applyMatrix4(toOwn[b]))).length;
          if (n > 0) crossings.push(`${a} -> ${b}: ${n}`);
        }
      }
      expect(crossings).toEqual([]);

      // 5. over the rim: the torch's head and the pry bar's hook stand out past the left end's boards
      const minX = (id: string) => Math.min(...points[id].map((q) => q.x));
      expect(minX('torch')).toBeLessThan(-dw / 2 - 0.1);
      expect(minX('prybar')).toBeLessThan(-dw / 2 - 0.1);
    } finally {
      for (const id of ids) assets[id].dispose();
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
    // round 12: the tools lie over the rim of the deeper drawn crate; the highest point is the torch's head
    const highestToolTopY = CAMP_OPEN_CRATE.centre[1] + 0.48; // -0.57 m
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

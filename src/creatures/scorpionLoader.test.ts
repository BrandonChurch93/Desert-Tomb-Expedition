import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { GALLERY_FLOOR_Y, ScorpionRig } from './scorpion';
import { normalizeScorpionHeroGeometry, resolveScorpionPartName } from './scorpionLoader';

describe('Hero Giant Scorpion Blender asset contract', () => {
  it('maps every runtime ScorpionRig mesh to a canonical part in scorpion.glb and satisfies budgets', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);
    const manifestPath = path.resolve(
      process.cwd(),
      'public/assets/creatures/scorpion/manifest.json',
    );
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
      asset: string;
      glb: string;
      textures: Record<string, string>;
      textureResolution: number;
      textureDiskMB: number;
      glbDiskMB: number;
      uniqueTriangles: number;
      instancedTriangles: number;
      drawCalls: number;
      emissive: boolean;
      parts: Record<string, { triangles: number; instances: number }>;
    };

    expect(manifest.emissive).toBe(false);
    expect(manifest.instancedTriangles).toBeGreaterThan(2000);
    expect(manifest.instancedTriangles).toBeLessThanOrEqual(25000);
    expect(manifest.drawCalls).toBeLessThanOrEqual(35);
    expect(manifest.textureDiskMB).toBeLessThanOrEqual(4.0);

    // Every runtime mesh in ScorpionRig must resolve to an exported GLB part
    let meshCount = 0;
    rig.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      meshCount += 1;
      const partName = resolveScorpionPartName(obj.name);
      expect(partName, `Unmapped ScorpionRig mesh: ${obj.name}`).not.toBeNull();
      expect(manifest.parts[partName!], `Missing GLB part: ${partName}`).toBeDefined();
    });
    expect(meshCount).toBe(manifest.drawCalls);

    // Verify GLB and all 3 PBR texture files exist on disk
    const baseDir = path.dirname(manifestPath);
    expect(fs.existsSync(path.join(baseDir, manifest.glb))).toBe(true);
    for (const mapFile of Object.values(manifest.textures)) {
      expect(fs.existsSync(path.join(baseDir, mapFile))).toBe(true);
    }

    rig.dispose();
  });

  it('normalizes scorpion.glb to Y-up joint space with continuous tail joints and forward facing across hiss, flinch, and fall', async () => {
    const glbPath = path.resolve(
      process.cwd(),
      'public/assets/creatures/scorpion/scorpion.glb',
    );
    const buf = fs.readFileSync(glbPath);
    const gltf = await new GLTFLoader().parseAsync(
      buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
      '',
    );

    const shapes = new Map<string, THREE.BufferGeometry>();
    gltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
        shapes.set(obj.name, normalizeScorpionHeroGeometry(obj.geometry.clone()));
      }
    });

    // Verify local +Y tail segment spans match ScorpionRig joint offsets [0.46, 0.48, 0.48, 0.46, 0.42]
    const expectedSegLengths = [0.46, 0.48, 0.48, 0.46, 0.42];
    for (let i = 0; i < expectedSegLengths.length; i++) {
      const box = shapes.get(`scorpion_tail_mesh_${i}`)!.boundingBox!;
      expect(box.min.y).toBeLessThanOrEqual(0.01);
      expect(Math.abs(box.max.y - expectedSegLengths[i])).toBeLessThanOrEqual(0.025);
    }

    const rig = new ScorpionRig(showcaseConfig.seed);
    rig.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const key = resolveScorpionPartName(obj.name);
      if (key && shapes.has(key)) {
        obj.geometry = shapes.get(key)!;
      }
    });

    const boxGapM = (a: THREE.Box3, b: THREE.Box3) =>
      Math.hypot(
        Math.max(0, b.min.x - a.max.x, a.min.x - b.max.x),
        Math.max(0, b.min.y - a.max.y, a.min.y - b.max.y),
        Math.max(0, b.min.z - a.max.z, a.min.z - b.max.z),
      );

    const tailChainNames = [
      'scorpion_carapace',
      'scorpion_tail_mesh_0',
      'scorpion_tail_mesh_1',
      'scorpion_tail_mesh_2',
      'scorpion_tail_mesh_3',
      'scorpion_tail_mesh_4',
      'scorpion_telson_mesh',
    ];

    const assertJointContinuityAndFacing = (label: string) => {
      rig.root.updateMatrixWorld(true);
      const boxes = tailChainNames.map((n) =>
        new THREE.Box3().setFromObject(rig.root.getObjectByName(n)!),
      );
      for (let i = 0; i < boxes.length - 1; i++) {
        const g = boxGapM(boxes[i], boxes[i + 1]);
        expect(g, `${label}: gap between ${tailChainNames[i]} and ${tailChainNames[i + 1]}`).toBe(0);
      }

      const eyesBox = new THREE.Box3().setFromObject(rig.root.getObjectByName('scorpion_eyes')!);
      const eyesC = eyesBox.getCenter(new THREE.Vector3());
      const bodyC = boxes[0].getCenter(new THREE.Vector3());
      const tail0C = boxes[1].getCenter(new THREE.Vector3());

      // Eyes must face +Z toward the walker ahead of carapace center, with tail base behind (-Z)
      expect(eyesC.z, `${label}: eyes must be ahead (+Z) of carapace center`).toBeGreaterThan(bodyC.z + 0.5);
      expect(bodyC.z, `${label}: carapace center must be ahead (+Z) of tail base`).toBeGreaterThan(tail0C.z + 0.5);
      // Eyes must sit upright above gallery floor (not buried nose-down)
      expect(eyesC.y, `${label}: eyes must sit above gallery floor`).toBeGreaterThan(GALLERY_FLOOR_Y + 0.3);
    };

    rig.setAction({ action: 'emerge' });
    for (let i = 0; i < 250; i++) rig.step();
    rig.setAction({ action: 'hiss' });
    let hissTel = rig.step();
    for (let i = 1; i < 10; i++) hissTel = rig.step();
    assertJointContinuityAndFacing('hiss');
    expect(hissTel.stingerHeightAboveFloorM).toBeGreaterThan(1.8);

    rig.setAction({ action: 'flinch' });
    let flinchTel = rig.step();
    for (let i = 1; i < 6; i++) flinchTel = rig.step();
    assertJointContinuityAndFacing('flinch+6');
    expect(flinchTel.stingerHeightAboveFloorM).toBeGreaterThan(1.5);

    rig.setAction({ action: 'fall' });
    let fallTel = rig.step();
    let worstTailMinY = Infinity;
    for (let i = 1; i < 100; i++) {
      fallTel = rig.step();
      expect(fallTel.floorPenetrationM).toBeLessThanOrEqual(1e-6);
      for (const n of tailChainNames.slice(1)) {
        const box = new THREE.Box3().setFromObject(rig.root.getObjectByName(n)!);
        if (box.min.y < worstTailMinY) worstTailMinY = box.min.y;
      }
    }
    assertJointContinuityAndFacing('fall+100');
    const settledTailBoxes = tailChainNames
      .slice(1)
      .map((n) => new THREE.Box3().setFromObject(rig.root.getObjectByName(n)!));
    const settledTailMaxY = Math.max(...settledTailBoxes.map((b) => b.max.y));
    const settledTailMinZ = Math.min(...settledTailBoxes.map((b) => b.min.z));
    expect(worstTailMinY).toBeGreaterThanOrEqual(GALLERY_FLOOR_Y);
    expect(fallTel.stingerHeightAboveFloorM).toBeLessThanOrEqual(0.75);
    expect(settledTailMaxY - GALLERY_FLOOR_Y).toBeLessThanOrEqual(0.85);
    expect(settledTailMinZ).toBeGreaterThan(-103.5);

    for (const g of shapes.values()) g.dispose();
    rig.dispose();
  });
});

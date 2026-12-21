import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import {
  computeSmallCreaturePose,
  TREASURY_BOUNDS,
  TREASURY_DOOR,
  TREASURY_SMALL_CREATURES,
} from './spec';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from './smallScorpionsAsset';
import {
  TREASURY_SCARAB_ALBEDO,
  TREASURY_SCARAB_GLB,
  TREASURY_SCARAB_NORMAL,
  TREASURY_SCARAB_ORM,
} from './scarabsAsset';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function makeDummyGlb(name: string): THREE.Object3D {
  const geom = new THREE.BoxGeometry(0.05, 0.02, 0.05);
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  mesh.name = name;
  const root = new THREE.Group();
  root.add(mesh);
  return root;
}

function makeDummyTexture(name: string): THREE.Texture {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.name = name;
  tex.needsUpdate = true;
  return tex;
}

describe('treasury small scorpions & scarabs scatter from light', () => {
  it('routes every creature strictly away from the doorway and inside TREASURY_BOUNDS', () => {
    const [doorX, , doorZ] = TREASURY_DOOR.centre;
    for (const c of TREASURY_SMALL_CREATURES) {
      const homeDist = Math.hypot(c.homePos[0] - doorX, c.homePos[2] - doorZ);
      const hideDist = Math.hypot(c.hidePos[0] - doorX, c.hidePos[2] - doorZ);
      expect(hideDist).toBeGreaterThan(homeDist);
      expect(c.hidePos[0]).toBeGreaterThanOrEqual(c.homePos[0]);
      expect(c.hidePos[0]).toBeGreaterThan(TREASURY_BOUNDS.min[0]);
      expect(c.hidePos[0]).toBeLessThan(TREASURY_BOUNDS.max[0]);
      expect(c.hidePos[2]).toBeGreaterThan(TREASURY_BOUNDS.min[2]);
      expect(c.hidePos[2]).toBeLessThan(TREASURY_BOUNDS.max[2]);
      expect(c.hidePos[1]).toBe(TREASURY_BOUNDS.floorLevel);
    }
  });

  it('drops the chest-top scorpion smoothly from chest top (-3.04) onto the floor (-3.5)', () => {
    const chestScorp = TREASURY_SMALL_CREATURES.find((c) => c.id === 'small_scorpion_chest')!;
    const early = computeSmallCreaturePose(chestScorp, 2, 10.2, 10.0);
    const mid = computeSmallCreaturePose(chestScorp, 2, 10.75, 10.0);
    const done = computeSmallCreaturePose(chestScorp, 2, 12.0, 10.0);

    expect(early.y).toBeCloseTo(-3.04, 4);
    expect(mid.y).toBeLessThan(-3.04);
    expect(mid.y).toBeGreaterThan(-3.5);
    expect(done.y).toBeCloseTo(-3.5, 4);
    expect(done.x).toBeCloseTo(chestScorp.hidePos[0], 4);
    expect(done.z).toBeCloseTo(chestScorp.hidePos[2], 4);
  });

  it('scatters Blender-mounted scorpions and scarabs idempotently and resets cleanly', async () => {
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_SMALL_SCORPION_GLB) return makeDummyGlb('small_scorpion');
        if (url === TREASURY_SCARAB_GLB) return makeDummyGlb('scarab');
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url) => {
        if (
          url === TREASURY_SMALL_SCORPION_ALBEDO ||
          url === TREASURY_SMALL_SCORPION_NORMAL ||
          url === TREASURY_SMALL_SCORPION_ORM ||
          url === TREASURY_SCARAB_ALBEDO ||
          url === TREASURY_SCARAB_NORMAL ||
          url === TREASURY_SCARAB_ORM
        ) {
          return makeDummyTexture(url);
        }
        throw new Error(`skip ${url}`);
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    try {
      await unit.blenderReady;

      const scorpInst = unit.group.getObjectByName('treasury_small_scorpions_instanced') as THREE.InstancedMesh;
      const scarabInst = unit.group.getObjectByName('treasury_scarabs_instanced') as THREE.InstancedMesh;
      expect(scorpInst).toBeInstanceOf(THREE.InstancedMesh);
      expect(scarabInst).toBeInstanceOf(THREE.InstancedMesh);

      const mHome = new THREE.Matrix4();
      const mMid = new THREE.Matrix4();
      const mDone = new THREE.Matrix4();
      const mAfterRepeat = new THREE.Matrix4();
      const mReset = new THREE.Matrix4();

      // Idle at t = 2.0
      unit.update(2.0);
      scorpInst.getMatrixAt(0, mHome);
      const scorp0 = TREASURY_SMALL_CREATURES[0]!;
      expect(mHome.elements[12]).toBeCloseTo(scorp0.homePos[0], 1);

      // Trigger scatter at t = 2.0
      unit.setCreaturesScattered(true);
      unit.update(2.6);
      scorpInst.getMatrixAt(0, mMid);
      expect(mMid.elements[12]).toBeGreaterThan(scorp0.homePos[0]);

      // Repeated setCreaturesScattered(true) must not reset the scatter timer
      unit.setCreaturesScattered(true);
      unit.update(4.0);
      scorpInst.getMatrixAt(0, mDone);
      expect(mDone.elements[12]).toBeCloseTo(scorp0.hidePos[0], 4);
      expect(mDone.elements[14]).toBeCloseTo(scorp0.hidePos[2], 4);

      unit.setCreaturesScattered(true);
      unit.update(4.5);
      scorpInst.getMatrixAt(0, mAfterRepeat);
      expect(mAfterRepeat.elements[12]).toBeCloseTo(scorp0.hidePos[0], 4);

      // Scarabs also reach hidePos
      const scarab0 = TREASURY_SMALL_CREATURES.find((c) => c.kind === 'scarab')!;
      const mScarabDone = new THREE.Matrix4();
      scarabInst.getMatrixAt(0, mScarabDone);
      expect(mScarabDone.elements[12]).toBeCloseTo(scarab0.hidePos[0], 4);
      expect(mScarabDone.elements[14]).toBeCloseTo(scarab0.hidePos[2], 4);

      // Reset returns creatures to homePos
      unit.setCreaturesScattered(false);
      unit.update(2.0);
      scorpInst.getMatrixAt(0, mReset);
      expect(mReset.elements[12]).toBeCloseTo(mHome.elements[12]!, 5);
    } finally {
      unit.dispose();
    }
  });
});

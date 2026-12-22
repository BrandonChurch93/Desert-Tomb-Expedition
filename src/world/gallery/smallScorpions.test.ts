import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import showcaseConfig from '../../../config/showcase.json';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from '../treasury/smallScorpionsAsset';
import { buildGalleryLookSample } from './index';
import { GALLERY_BOUNDS } from './spec';
import {
  computeGallerySmallScorpionPose,
  GALLERY_SMALL_SCORPIONS,
} from './smallScorpions';

function loadGlbMeshFromDisk(relUrl: string): THREE.Object3D {
  const buf = readFileSync(resolve(process.cwd(), 'public', relUrl));
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    meshes?: Array<{ name?: string; primitives?: Array<{ attributes?: Record<string, number> }> }>;
    accessors?: Array<{ count: number }>;
  };
  const prim = gltf.meshes?.[0]?.primitives?.[0];
  expect(prim).toBeDefined();
  const posCount = gltf.accessors?.[prim!.attributes!.POSITION!]?.count ?? 0;
  expect(posCount).toBeGreaterThan(20);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posCount * 3), 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posCount * 2), 2));
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  mesh.name = gltf.meshes?.[0]?.name ?? 'treasury_small_scorpion';
  const root = new THREE.Group();
  root.add(mesh);
  return root;
}

function loadPngTextureFromDisk(relUrl: string): THREE.Texture {
  const buf = readFileSync(resolve(process.cwd(), 'public', relUrl));
  expect(buf.readUInt32BE(0)).toBe(0x89504e47);
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.name = relUrl;
  tex.needsUpdate = true;
  return tex;
}

describe('Area 7 Gallery small scorpions light-scatter', () => {
  it('idles in place before scatter, then scurries outward away from the aisle and Door 4 without touching the walker', () => {
    expect(GALLERY_SMALL_SCORPIONS.length).toBe(5);

    for (let i = 0; i < GALLERY_SMALL_SCORPIONS.length; i++) {
      const spec = GALLERY_SMALL_SCORPIONS[i]!;
      const idle0 = computeGallerySmallScorpionPose(spec, i, 0, null);
      const idle1 = computeGallerySmallScorpionPose(spec, i, 1.5, null);

      expect(idle0.y).toBe(GALLERY_BOUNDS.floorLevel);
      expect(Math.hypot(idle0.x - spec.homePos[0], idle0.z - spec.homePos[2])).toBeLessThan(0.05);
      expect(Math.hypot(idle1.x - spec.homePos[0], idle1.z - spec.homePos[2])).toBeLessThan(0.05);

      const tStart = 10.0;
      const mid = computeGallerySmallScorpionPose(
        spec,
        i,
        tStart + spec.scatterDelayS + spec.scatterDurationS * 0.5,
        tStart,
      );
      const done = computeGallerySmallScorpionPose(
        spec,
        i,
        tStart + spec.scatterDelayS + spec.scatterDurationS + 0.5,
        tStart,
      );

      // Moves strictly outward from central aisle (x = 0) and south away from Door 4 (z = -70.2)
      expect(Math.abs(mid.x)).toBeGreaterThan(Math.abs(spec.homePos[0]));
      expect(Math.abs(done.x)).toBeGreaterThan(Math.abs(mid.x));
      expect(done.z).toBeLessThan(spec.homePos[2]);

      // Settles cleanly at hidePos inside GALLERY_BOUNDS and never enters walker centerline
      expect(done.x).toBeCloseTo(spec.hidePos[0], 5);
      expect(done.y).toBe(GALLERY_BOUNDS.floorLevel);
      expect(done.z).toBeCloseTo(spec.hidePos[2], 5);
      for (const sample of [idle0, idle1, mid, done]) {
        expect(Math.abs(sample.x)).toBeGreaterThanOrEqual(0.8);
        expect(sample.x).toBeGreaterThan(GALLERY_BOUNDS.min[0]);
        expect(sample.x).toBeLessThan(GALLERY_BOUNDS.max[0]);
        expect(sample.z).toBeGreaterThan(GALLERY_BOUNDS.min[2]);
        expect(sample.z).toBeLessThan(GALLERY_BOUNDS.max[2]);
      }
    }
  });

  it('mounts 1 InstancedMesh (5 scorpions) reusing Treasury GLB + 3 PNG maps, animates scatter, and disposes cleanly', async () => {
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_SMALL_SCORPION_GLB) return loadGlbMeshFromDisk(url);
        throw new Error(`unexpected glb ${url}`);
      },
      loadTexture: async (url) => {
        if (
          url === TREASURY_SMALL_SCORPION_ALBEDO ||
          url === TREASURY_SMALL_SCORPION_NORMAL ||
          url === TREASURY_SMALL_SCORPION_ORM
        ) {
          return loadPngTextureFromDisk(url);
        }
        throw new Error(`unexpected texture ${url}`);
      },
    };

    const gallery = buildGalleryLookSample({ seed: 1, io });
    await gallery.bay1Ready;

    const instanced = gallery.group.getObjectByName(
      'gallery_small_scorpions_instanced',
    ) as THREE.InstancedMesh | undefined;
    expect(instanced).toBeInstanceOf(THREE.InstancedMesh);
    expect(instanced!.count).toBe(GALLERY_SMALL_SCORPIONS.length);
    expect(instanced!.userData.isStandIn).toBe(false);
    expect(instanced!.userData.partId).toBe('gallery.small-scorpions');

    const mBefore = new THREE.Matrix4();
    const mAfter = new THREE.Matrix4();
    const posBefore = new THREE.Vector3();
    const posAfter = new THREE.Vector3();

    gallery.setLitTorches(new Array(16).fill(false), 5.0);
    instanced!.getMatrixAt(0, mBefore);
    posBefore.setFromMatrixPosition(mBefore);
    expect(Math.abs(posBefore.x - GALLERY_SMALL_SCORPIONS[0]!.homePos[0])).toBeLessThan(0.05);

    gallery.setSmallScorpionsScattered(true, 5.0);
    gallery.setLitTorches(new Array(16).fill(false), 8.0);
    instanced!.getMatrixAt(0, mAfter);
    posAfter.setFromMatrixPosition(mAfter);
    expect(posAfter.x).toBeCloseTo(GALLERY_SMALL_SCORPIONS[0]!.hidePos[0], 4);
    expect(posAfter.z).toBeCloseTo(GALLERY_SMALL_SCORPIONS[0]!.hidePos[2], 4);

    // Clean reset for stills / replay
    gallery.setSmallScorpionsScattered(false, 0);
    gallery.setLitTorches(new Array(16).fill(false), 0);
    instanced!.getMatrixAt(0, mAfter);
    posAfter.setFromMatrixPosition(mAfter);
    expect(Math.abs(posAfter.x - GALLERY_SMALL_SCORPIONS[0]!.homePos[0])).toBeLessThan(0.05);

    gallery.dispose();
    expect(gallery.group.getObjectByName('gallery_small_scorpions_instanced')).toBeUndefined();
  });

  it('triggers gallerySmallScorpionsScattered in ordinary live play when entering Area 7 with a lit torch', () => {
    const sim = new WalkSimulation(1);
    const live = liveNumbers(showcaseConfig);

    // Place walker in Area 7 with unlit torch and all wall torches unlit
    sim.state.areaId = '7';
    sim.state.walker.x = 0;
    sim.state.walker.y = GALLERY_BOUNDS.floorLevel;
    sim.state.walker.z = -71.5;
    sim.state.tools.inventory.torch.lit = false;
    sim.state.mechanisms.galleryTorchesLit.fill(false);

    stepLiveTicks(sim, [], live, { forward: 0, right: 0, turn: 0, run: false }, 2);
    expect(sim.state.mechanisms.gallerySmallScorpionsScattered).toBe(false);

    // Light the carried torch and step one live tick -> scorpions scatter
    sim.state.tools.inventory.torch.lit = true;
    stepLiveTicks(sim, [], live, { forward: 1, right: 0, turn: 0, run: false }, 2);
    expect(sim.state.mechanisms.gallerySmallScorpionsScattered).toBe(true);
  });

  it('keeps every hide spot at least 0.30 m clear of every plinth box of the hall in world/layout.json', () => {
    interface LayoutSolid {
      readonly name: string;
      readonly kind: string;
      readonly shape: string;
      readonly centre: readonly [number, number, number];
      readonly size: readonly [number, number, number];
      readonly turn_y_deg: number;
    }
    const layout = JSON.parse(readFileSync(resolve(process.cwd(), 'world', 'layout.json'), 'utf8')) as {
      areas: Array<{ id: string; solids: LayoutSolid[] }>;
    };
    const hall = layout.areas.find((area) => area.id === '7');
    expect(hall).toBeDefined();
    const plinths = hall!.solids.filter((solid) => solid.kind === 'plinth');
    // Eight on each side of the hall; the check must never pass because no box was found.
    expect(plinths.length).toBe(16);

    const minClearM = 0.3;
    const tooClose: string[] = [];
    for (const spec of GALLERY_SMALL_SCORPIONS) {
      const x = spec.hidePos[0];
      const z = spec.hidePos[2];
      for (const plinth of plinths) {
        // The distance below is for a box that stands square to the hall.
        expect(plinth.shape).toBe('box');
        expect(plinth.turn_y_deg).toBe(0);
        const outX = Math.max(Math.abs(x - plinth.centre[0]) - plinth.size[0] / 2, 0);
        const outZ = Math.max(Math.abs(z - plinth.centre[2]) - plinth.size[2] / 2, 0);
        // 0 when the spot is inside the box, else the floor distance to its nearest face or corner.
        const clearM = Math.hypot(outX, outZ);
        if (clearM < minClearM - 1e-9) {
          tooClose.push(`${spec.id} hides at (${x}, ${z}), ${clearM.toFixed(3)} m from "${plinth.name}"`);
        }
      }
    }
    expect(tooClose).toEqual([]);
  });
});

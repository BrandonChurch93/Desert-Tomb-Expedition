// Unit tests for src/world/gallery (Phase 3 · The look sample):
// Verifies deterministic build, triangle/draw-call/texture budgets, bounding boxes matching
// world/layout.json Area 7, torch lighting sync, and stand-in flags across gallery.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import { BlockoutScene } from '../../scenes/blockout';
import { createInitialMechanismState } from '../../scenes/mechanisms';
import {
  buildGalleryLookSample,
  GALLERY_AREA_ID,
  GALLERY_BUDGET,
  LOOK_SAMPLE_TORCHES_LIT,
} from './index';
import { GALLERY_KINGS, KING3_LEAN_CONTACT } from './spec';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area7 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === GALLERY_AREA_ID,
)!;

describe('src/world/gallery (Phase 3 look sample)', () => {
  it('builds deterministically for the same seed with identical geometry, textures, and lights', () => {
    const a = buildGalleryLookSample({ seed: 1 });
    const b = buildGalleryLookSample({ seed: 1 });

    expect(a.stats).toEqual(b.stats);
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.lights.length).toBe(16);
    expect(b.lights.length).toBe(16);

    for (let i = 0; i < a.meshes.length; i++) {
      const posA = a.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      const posB = b.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      expect(posA.count).toBe(posB.count);
      // Sample start, middle, end vertices for exact determinism
      for (const idx of [0, Math.floor(posA.count / 2), posA.count - 1]) {
        expect(posA.getX(idx)).toBe(posB.getX(idx));
        expect(posA.getY(idx)).toBe(posB.getY(idx));
        expect(posA.getZ(idx)).toBe(posB.getZ(idx));
      }
    }

    for (let i = 0; i < a.lights.length; i++) {
      expect(a.lights[i].visible).toBe(b.lights[i].visible);
      expect(a.lights[i].intensity).toBe(b.lights[i].intensity);
    }

    a.dispose();
    b.dispose();
  });

  it('stays well within budgets.rough (triangles, draw calls, texture MB) from config/showcase.json', () => {
    const gallery = buildGalleryLookSample({ seed: 1 });
    const rough = showcaseConfig.budgets.rough;

    expect(gallery.stats.triangles).toBeGreaterThan(5_000);
    expect(gallery.stats.triangles).toBeLessThanOrEqual(rough.triangles);
    expect(gallery.stats.triangles).toBeLessThanOrEqual(GALLERY_BUDGET.maxTriangles);

    expect(gallery.stats.drawCalls).toBeGreaterThan(0);
    expect(gallery.stats.drawCalls).toBeLessThanOrEqual(rough.drawCalls);
    expect(gallery.stats.drawCalls).toBeLessThanOrEqual(GALLERY_BUDGET.maxDrawCalls);

    expect(gallery.stats.textureMb).toBeGreaterThan(0);
    expect(gallery.stats.textureMb).toBeLessThanOrEqual(rough.textureMb);
    expect(gallery.stats.textureMb).toBeLessThanOrEqual(GALLERY_BUDGET.maxTextureMb);

    gallery.dispose();
  });

  it('matches world/layout.json Area 7 bounding boxes for floor, ceiling, walls, pillars, and kings', () => {
    const gallery = buildGalleryLookSample({ seed: 1 });
    gallery.group.updateMatrixWorld(true);

    const byName = new Map(gallery.meshes.map((m) => [m.name, m]));

    // Floor slab: x ∈ [-4.4, 4.4], y ∈ [-3.8, -3.5], z ∈ [-104.5, -70.2]
    const floorBox = new THREE.Box3().setFromObject(byName.get('gallery_floor_sandstone')!);
    expect(floorBox.min.x).toBeCloseTo(area7.bounds.min[0], 3);
    expect(floorBox.max.x).toBeCloseTo(area7.bounds.max[0], 3);
    expect(floorBox.max.y).toBeCloseTo(area7.floor_level, 3);
    expect(floorBox.min.z).toBeCloseTo(area7.bounds.min[2], 3);
    expect(floorBox.max.z).toBeCloseTo(area7.bounds.max[2], 3);

    // Star ceiling between beams: x ∈ [-2.0, 2.0], underside y = 3.0, z ∈ [-104.5, -70.2]
    const ceilBox = new THREE.Box3().setFromObject(byName.get('gallery_star_ceiling')!);
    expect(ceilBox.min.x).toBeCloseTo(-2.0, 3);
    expect(ceilBox.max.x).toBeCloseTo(2.0, 3);
    expect(ceilBox.min.y).toBeCloseTo(area7.bounds.max[1], 3);
    expect(ceilBox.min.z).toBeCloseTo(area7.bounds.min[2], 3);
    expect(ceilBox.max.z).toBeCloseTo(area7.bounds.max[2], 3);

    // Painted outer walls span full length and height around Area 7 bounds
    const wallBox = new THREE.Box3().setFromObject(byName.get('gallery_painted_walls')!);
    expect(wallBox.min.x).toBeCloseTo(area7.bounds.min[0] - 0.5, 3);
    expect(wallBox.max.x).toBeCloseTo(area7.bounds.max[0] + 0.5, 3);
    expect(wallBox.min.z).toBeCloseTo(area7.bounds.min[2] - 0.5, 3);
    expect(wallBox.max.z).toBeCloseTo(area7.bounds.max[2], 3);

    // Kings stand inside the hall between floor (-3.5) and ceiling (+3.0) and within Z bays
    const kingsBox = new THREE.Box3().setFromObject(byName.get('gallery_kings_gold')!);
    expect(kingsBox.min.x).toBeGreaterThanOrEqual(area7.bounds.min[0] - 0.25);
    expect(kingsBox.max.x).toBeLessThanOrEqual(area7.bounds.max[0] + 0.25);
    expect(kingsBox.min.y).toBeGreaterThanOrEqual(area7.floor_level);
    expect(kingsBox.max.y).toBeLessThanOrEqual(area7.bounds.max[1]);
    expect(kingsBox.min.z).toBeGreaterThan(area7.bounds.min[2]);
    expect(kingsBox.max.z).toBeLessThan(area7.bounds.max[2]);

    gallery.dispose();
  });

  it('tags all code-staged gallery meshes as stand-ins (both standalone and wired into BlockoutScene)', () => {
    const gallery = buildGalleryLookSample({ seed: 1 });
    for (const mesh of gallery.meshes) {
      expect(mesh.userData.standin).toBe(true);
      expect(mesh.userData.areaId).toBe('7');
      expect(mesh.userData.unit).toBe('gallery');
    }
    gallery.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        expect(obj.userData.areaId).toBe('7');
        expect(obj.userData.unit).toBe('gallery');
      }
    });
    gallery.dispose();

    const blockout = new BlockoutScene();
    const builtGallery = blockout.areas.get('7')!;
    expect(builtGallery).toBeDefined();
    expect(builtGallery.meshes.length).toBeGreaterThan(0);
    for (const mesh of builtGallery.meshes) {
      const expectedStandIn = isPartStandIn(resolveObjectPartId(mesh));
      expect(mesh.userData.standin).toBe(expectedStandIn);
      expect(mesh.userData.isStandIn).toBe(expectedStandIn);
    }

    // Scorpion mechanism ref stays bound and syncs cleanly
    expect(blockout.refs.scorpionMesh).not.toBeNull();
    const mech = createInitialMechanismState(1);
    mech.scorpionPosition = [0, -2.9, -96.0];
    mech.galleryTorchesLit[0] = true;
    blockout.syncFromMechanisms(mech);
    expect(blockout.refs.scorpionMesh!.position.z).toBeCloseTo(-96.0, 4);
    expect(builtGallery.lights[0].visible).toBe(true);
    expect(builtGallery.lights[1].visible).toBe(false);

    blockout.dispose();
  });

  it('defaults to every fire burning (the far end falls to black by distance from the eye) and never places identical kings adjacent or opposite', () => {
    const gallery = buildGalleryLookSample({ seed: 1 });
    const litCount = gallery.lights.filter((l) => l.visible && l.intensity > 0).length;
    expect(litCount).toBe(16);
    expect(LOOK_SAMPLE_TORCHES_LIT.filter(Boolean).length).toBe(16);

    // Switching all torches off leaves zero active lights (SP5/SP14/SP18 dark start)
    gallery.setLitTorches(new Array(16).fill(false), 0);
    expect(gallery.lights.filter((l) => l.visible).length).toBe(0);

    // Nothing twice: no two adjacent kings in a row or directly across the aisle share a designId
    const left = GALLERY_KINGS.filter((k) => k.side === 'left');
    const right = GALLERY_KINGS.filter((k) => k.side === 'right');
    expect(left.length).toBe(8);
    expect(right.length).toBe(8);
    for (let i = 0; i < 8; i++) {
      expect(left[i].designId).not.toBe(right[i].designId);
      if (i > 0) {
        expect(left[i].designId).not.toBe(left[i - 1].designId);
        expect(right[i].designId).not.toBe(right[i - 1].designId);
      }
    }

    gallery.dispose();
  });

  it('fades the fires by their distance from the eye of the frame in hand: six whole from the look standpoint, all sixteen from mid hall, the same rule (round 26A)', () => {
    const gallery = buildGalleryLookSample({ seed: 1 });
    const scene = new THREE.Scene();
    scene.add(gallery.group);
    gallery.setLitTorches(new Array(16).fill(true), 0);
    const burning = (): number => gallery.lights.filter((l) => l.visible && l.intensity > 0).length;
    const frame = (x: number, y: number, z: number): number => {
      const eye = new THREE.PerspectiveCamera();
      eye.position.set(x, y, z);
      eye.updateMatrixWorld(true);
      const hook = scene.onBeforeRender as unknown as (...a: unknown[]) => void;
      hook(null, scene, eye, null);
      const n = burning();
      (scene.onAfterRender as unknown as (...a: unknown[]) => void)(null, scene, eye, null);
      return n;
    };
    expect(frame(0.047, -1.911, -70.048)).toBe(6);
    expect(frame(0, -1.85, -89.6)).toBe(16);
    expect(frame(0, -1.85, -40)).toBe(0);
    gallery.dispose();
  });

  it('records King 3 lean contact ruling in world/layout.json matching KING3_LEAN_CONTACT', () => {
    const rawArea7 = (
      layoutData.areas as unknown as Array<{
        id: string;
        solids: Array<{
          name: string;
          tilt_z_deg?: number;
          lean_offset_m?: number[];
        }>;
      }>
    ).find((a) => String(a.id) === GALLERY_AREA_ID)!;
    const king3 = rawArea7.solids.find((s) => s.name.startsWith('Gold king, left 3: King 3'));
    expect(king3).toBeDefined();
    expect(king3!.tilt_z_deg).toBe(KING3_LEAN_CONTACT.tiltZDeg);
    expect(king3!.lean_offset_m).toEqual([...KING3_LEAN_CONTACT.offsetM]);
  });
});

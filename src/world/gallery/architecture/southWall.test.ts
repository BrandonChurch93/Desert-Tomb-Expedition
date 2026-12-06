import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../../config/showcase.json';
import {
  buildLayoutColliders,
  KEY_ROOM_SLABS,
  keyRoomSlabCentreY,
  keyRoomSlabStopsWalker,
  resolveHorizontalCollision,
} from '../../../scenes/colliders';
import { buildGallerySouthWallGeometry, GALLERY_SOUTH_WALL_SPEC } from './southWall';

const HERE = dirname(fileURLToPath(import.meta.url));
const LAYOUT_PATH = resolve(HERE, '../../../../world/layout.json');

interface LayoutSolid {
  name: string;
  centre: [number, number, number];
  size: [number, number, number];
}
interface LayoutArea {
  id: string;
  bounds: { min: [number, number, number]; max: [number, number, number] };
  solids: LayoutSolid[];
}

describe('Gallery south wall geometry (world/layout.json anchor and doorway clearance)', () => {
  it('matches world/layout.json Area 6 far wall and Area 7 south boundary', () => {
    const layout = JSON.parse(readFileSync(LAYOUT_PATH, 'utf8')) as { areas: LayoutArea[] };
    const area6 = layout.areas.find((a) => a.id === '6')!;
    const area7 = layout.areas.find((a) => a.id === '7')!;
    const leftWall = area6.solids.find((s) => s.name === 'Key room far wall, part left of opening 1')!;
    const overWall = area6.solids.find((s) => s.name === 'Key room far wall, part over opening 1')!;
    const rightWall = area6.solids.find((s) => s.name === 'Key room far wall, part right of the openings')!;

    expect(GALLERY_SOUTH_WALL_SPEC.xMin).toBeCloseTo(area7.bounds.min[0], 4);
    expect(GALLERY_SOUTH_WALL_SPEC.xMax).toBeCloseTo(area7.bounds.max[0], 4);
    expect(GALLERY_SOUTH_WALL_SPEC.yMin).toBeCloseTo(area7.bounds.min[1], 4);
    expect(GALLERY_SOUTH_WALL_SPEC.yMax).toBeCloseTo(area7.bounds.max[1], 4);
    expect(GALLERY_SOUTH_WALL_SPEC.zGalleryFace).toBeCloseTo(area7.bounds.max[2], 4);
    expect(GALLERY_SOUTH_WALL_SPEC.zKeyroomFace).toBeCloseTo(area6.bounds.min[2], 4);

    // Doorway opening x in [-0.5, 0.5], y in [-3.5, -1.5]
    expect(leftWall.centre[0] + leftWall.size[0] / 2).toBeCloseTo(GALLERY_SOUTH_WALL_SPEC.doorXMin, 4);
    expect(rightWall.centre[0] - rightWall.size[0] / 2).toBeCloseTo(GALLERY_SOUTH_WALL_SPEC.doorXMax, 4);
    expect(overWall.centre[1] - overWall.size[1] / 2).toBeCloseTo(GALLERY_SOUTH_WALL_SPEC.doorYMax, 4);
  });

  it('closes the full gallery south face while leaving the playable doorway 100% unobstructed', () => {
    const geom = buildGallerySouthWallGeometry();
    const mat = new THREE.MeshBasicMaterial({ side: THREE.FrontSide });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.updateMatrixWorld(true);

    // 12 quads (3 painted faces + 2 flush jambs + 1 front soffit lip + 6 overhead pocket faces) = 24 triangles = 72 indices
    expect(geom.index!.count).toBe(72);

    const raycaster = new THREE.Raycaster();

    // Rays from inside Gallery (z = -75) looking +Z through the playable doorway must NOT hit the wall or surround
    for (const x of [-0.45, -0.25, 0.0, 0.25, 0.45]) {
      for (const y of [-3.4, -2.5, -1.85, -1.55]) {
        raycaster.set(new THREE.Vector3(x, y, -75), new THREE.Vector3(0, 0, 1));
        const hits = raycaster.intersectObject(mesh, false);
        expect(hits.length, `doorway clear at (${x}, ${y})`).toBe(0);
      }
    }

    // Rays from inside Gallery (z = -75) looking +Z at painted wings, lower shoulders (flush at z = -70.2),
    // and upper wall above the pocket MUST hit at z = -70.2 (exact match to wall collider)
    const paintedTargets: Array<[number, number]> = [
      [-4.2, -3.0],
      [-3.0, 0.0],
      [-1.0, -2.0],
      [-0.65, -2.0],
      [-0.55, -1.85],
      [0.55, -1.85],
      [0.65, -2.0],
      [0.0, 2.5],
      [2.5, 0.0],
      [4.2, 2.5],
    ];
    for (const [x, y] of paintedTargets) {
      raycaster.set(new THREE.Vector3(x, y, -75), new THREE.Vector3(0, 0, 1));
      const hits = raycaster.intersectObject(mesh, false);
      expect(hits.length, `flush wall hit at (${x}, ${y})`).toBe(1);
      expect(hits[0]!.point.z).toBeCloseTo(-70.2, 4);
    }

    // Rays from inside Gallery (z = -75) looking +Z at the overhead portcullis pocket (y in [-1.50, +0.58])
    // MUST hit the stone pocket front at z = -70.34 (hiding the raised canonical 0.30 m slab at z in [-70.30, -70.00])
    const pocketTargets: Array<[number, number]> = [
      [-0.7, -1.0],
      [-0.5, -1.0],
      [0.0, -1.0],
      [0.0, 0.0],
      [0.0, 0.5],
      [0.5, -1.0],
      [0.7, -1.0],
    ];
    for (const [x, y] of pocketTargets) {
      raycaster.set(new THREE.Vector3(x, y, -75), new THREE.Vector3(0, 0, 1));
      const hits = raycaster.intersectObject(mesh, false);
      expect(hits.length, `pocket front hit at (${x}, ${y})`).toBeGreaterThanOrEqual(1);
      expect(hits[0]!.point.z).toBeCloseTo(-70.34, 4);
    }

    // Rays from inside Key Room (z = -68) looking -Z toward Gallery must NOT hit the FrontSide Gallery face
    for (const [x, y] of [
      [-2.0, -2.0],
      [0.0, -1.0],
      [1.0, -2.0],
      [0.0, -2.0],
    ]) {
      raycaster.set(new THREE.Vector3(x, y, -68), new THREE.Vector3(0, 0, -1));
      const hits = raycaster.intersectObject(mesh, false);
      expect(hits.length, `no back-face occlusion from Key Room at (${x}, ${y})`).toBe(0);
    }

    geom.dispose();
    mat.dispose();
  });

  it('preserves traveller clearance when open and blocks cleanly at mid (0.5) and shut (1.0) travel', () => {
    const bodyRadius = showcaseConfig.walk.bodyWidthM / 2; // 0.20 m
    const eyeHeight = showcaseConfig.walk.eyeHeightM; // 1.65 m
    const floorY = GALLERY_SOUTH_WALL_SPEC.yMin; // -3.50 m
    const farSlab = KEY_ROOM_SLABS.find((s) => s.name.test('Far door slab'))!;
    const colliders = buildLayoutColliders();
    const farCollider = colliders.find((c) => c.areaId === '6' && /^Far door slab/i.test(c.name))!;

    // Layout specifies a 0.30 m slab; pocket hides it at z in [-70.40, -70.00]
    expect(farCollider.size[2]).toBeCloseTo(0.3, 4);
    expect(GALLERY_SOUTH_WALL_SPEC.doorXMax - GALLERY_SOUTH_WALL_SPEC.doorXMin).toBeGreaterThan(
      showcaseConfig.walk.bodyWidthM,
    );
    expect(GALLERY_SOUTH_WALL_SPEC.doorYMax - floorY).toBeGreaterThan(eyeHeight);

    // 1. Open (dropProgress = 0): traveller walks cleanly through z = -69.2 .. -72.0
    farCollider.centre[1] = keyRoomSlabCentreY(farSlab, 0);
    expect(keyRoomSlabStopsWalker(farSlab, 0, eyeHeight)).toBe(false);
    for (const z of [-69.2, -69.8, -70.0, -70.15, -70.2, -70.35, -70.6, -71.5]) {
      const res = resolveHorizontalCollision(0, floorY, z, bodyRadius, eyeHeight, colliders);
      expect(res.collidedWith, `open clear at z=${z}`).toEqual([]);
      expect(res.z).toBeCloseTo(z, 6);
    }

    // 2. Mid (dropProgress = 0.5) and Shut (dropProgress = 1.0): traveller is blocked from both sides
    for (const progress of [0.5, 1.0]) {
      farCollider.centre[1] = keyRoomSlabCentreY(farSlab, progress);
      expect(keyRoomSlabStopsWalker(farSlab, progress, eyeHeight)).toBe(true);
      const fromGallery = resolveHorizontalCollision(0, floorY, -70.35, bodyRadius, eyeHeight, colliders);
      expect(fromGallery.collidedWith.some((n) => /^Far door slab/i.test(n))).toBe(true);
      expect(fromGallery.z).toBeLessThanOrEqual(-70.499);
      const fromKeyroom = resolveHorizontalCollision(0, floorY, -69.95, bodyRadius, eyeHeight, colliders);
      expect(fromKeyroom.collidedWith.some((n) => /^Far door slab/i.test(n))).toBe(true);
      expect(fromKeyroom.z).toBeGreaterThanOrEqual(-69.801);
    }
  });
});

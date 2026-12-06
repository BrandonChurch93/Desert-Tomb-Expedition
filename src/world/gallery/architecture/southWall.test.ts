import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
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

    // 6 quads = 12 triangles
    expect(geom.index!.count).toBe(36);

    const raycaster = new THREE.Raycaster();

    // Rays from inside Gallery (z = -75) looking +Z through the playable doorway must NOT hit the wall
    for (const x of [-0.45, -0.25, 0.0, 0.25, 0.45]) {
      for (const y of [-3.4, -2.5, -1.85, -1.55]) {
        raycaster.set(new THREE.Vector3(x, y, -75), new THREE.Vector3(0, 0, 1));
        const hits = raycaster.intersectObject(mesh, false);
        expect(hits.length, `doorway clear at (${x}, ${y})`).toBe(0);
      }
    }

    // Rays from inside Gallery (z = -75) looking +Z at left wing, right wing, and over-opening wall MUST hit at z = -70.2
    const solidTargets: Array<[number, number]> = [
      [-4.2, -3.0],
      [-3.0, 0.0],
      [-1.0, -2.0],
      [-0.6, -2.0],
      [0.0, -1.0],
      [0.0, 2.5],
      [0.6, -2.0],
      [2.5, 0.0],
      [4.2, 2.5],
    ];
    for (const [x, y] of solidTargets) {
      raycaster.set(new THREE.Vector3(x, y, -75), new THREE.Vector3(0, 0, 1));
      const hits = raycaster.intersectObject(mesh, false);
      expect(hits.length, `solid wall hit at (${x}, ${y})`).toBe(1);
      expect(hits[0]!.point.z).toBeCloseTo(-70.2, 4);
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
});

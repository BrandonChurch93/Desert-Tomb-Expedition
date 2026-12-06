// Gallery south (near) wall at z = -70.2..-70.0 closing Area 7 around the Key Room doorway.
// Dimensions match world/layout.json Area 6 ("Key room far wall, part left/over/right of opening 1")
// and Area 7 bounds: x in [-4.4, 4.4], y in [-3.5, 3.0], z in [-70.2, -70.0], with the playable
// doorway opening at x in [-0.5, 0.5], y in [-3.5, -1.5] left completely clear.

import * as THREE from 'three';

export const GALLERY_SOUTH_WALL_SPEC = {
  xMin: -4.4,
  xMax: 4.4,
  yMin: -3.5,
  yMax: 3.0,
  zGalleryFace: -70.2,
  zKeyroomFace: -70.0,
  doorXMin: -0.5,
  doorXMax: 0.5,
  doorYMin: -3.5,
  doorYMax: -1.5,
} as const;

function pushQuad(
  positions: number[],
  normals: number[],
  uvs: number[],
  indices: number[],
  v0: readonly [number, number, number],
  v1: readonly [number, number, number],
  v2: readonly [number, number, number],
  v3: readonly [number, number, number],
  normal: readonly [number, number, number],
  uv0: readonly [number, number],
  uv1: readonly [number, number],
  uv2: readonly [number, number],
  uv3: readonly [number, number],
): void {
  const base = positions.length / 3;
  positions.push(...v0, ...v1, ...v2, ...v3);
  normals.push(...normal, ...normal, ...normal, ...normal);
  uvs.push(...uv0, ...uv1, ...uv2, ...uv3);
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/**
 * Builds the Gallery south wall BufferGeometry (6 FrontSide quads = 12 triangles):
 * - Left wing, right wing, and over-doorway wall at z = -70.2 facing -Z into the Gallery.
 * - Left jamb, right jamb, and lintel soffit spanning z = -70.2..-70.0 into the doorway throat.
 * No geometry crosses the playable doorway (x in (-0.5, 0.5), y in (-3.5, -1.5)), and no face
 * overlaps bk_keyroom_shell at z = -70.0.
 */
export function buildGallerySouthWallGeometry(): THREE.BufferGeometry {
  const s = GALLERY_SOUTH_WALL_SPEC;
  const h = s.yMax - s.yMin;
  const vAtY = (y: number): number => 1.0 - (y - s.yMin) / h;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushGalleryFace = (
    xMin: number,
    xMax: number,
    yMin: number,
    yMax: number,
    uMin: number,
    uMax: number,
  ): void => {
    const z = s.zGalleryFace;
    const vBot = vAtY(yMin);
    const vTop = vAtY(yMax);
    // CCW when viewed from z < -70.2 looking +Z -> outward normal (0, 0, -1)
    pushQuad(
      positions,
      normals,
      uvs,
      indices,
      [xMax, yMin, z],
      [xMin, yMin, z],
      [xMin, yMax, z],
      [xMax, yMax, z],
      [0, 0, -1],
      [uMax, vBot],
      [uMin, vBot],
      [uMin, vTop],
      [uMax, vTop],
    );
  };

  // 1. Left wing (x in [-4.4, -0.5], y in [-3.5, 3.0]): un-framed left mural/dado band of end_wall_albedo
  pushGalleryFace(s.xMin, s.doorXMin, s.yMin, s.yMax, 0.0, 0.34);

  // 2. Right wing (x in [0.5, 4.4], y in [-3.5, 3.0]): un-framed right mural/dado band of end_wall_albedo
  pushGalleryFace(s.doorXMax, s.xMax, s.yMin, s.yMax, 0.66, 1.0);

  // 3. Over-opening wall (x in [-0.5, 0.5], y in [-1.5, 3.0]): clean blue/frieze/ochre band without burial frame
  pushGalleryFace(s.doorXMin, s.doorXMax, s.doorYMax, s.yMax, 0.1, 0.22);

  // 4. Left doorway jamb return (x = -0.5, z in [-70.2, -70.0], normal +X) mapped to warm limestone patch
  pushQuad(
    positions,
    normals,
    uvs,
    indices,
    [s.doorXMin, s.doorYMin, s.zGalleryFace],
    [s.doorXMin, s.doorYMax, s.zGalleryFace],
    [s.doorXMin, s.doorYMax, s.zKeyroomFace],
    [s.doorXMin, s.doorYMin, s.zKeyroomFace],
    [1, 0, 0],
    [0.42, 0.94],
    [0.42, 0.72],
    [0.58, 0.72],
    [0.58, 0.94],
  );

  // 5. Right doorway jamb return (x = 0.5, z in [-70.2, -70.0], normal -X) mapped to warm limestone patch
  pushQuad(
    positions,
    normals,
    uvs,
    indices,
    [s.doorXMax, s.doorYMin, s.zGalleryFace],
    [s.doorXMax, s.doorYMin, s.zKeyroomFace],
    [s.doorXMax, s.doorYMax, s.zKeyroomFace],
    [s.doorXMax, s.doorYMax, s.zGalleryFace],
    [-1, 0, 0],
    [0.42, 0.94],
    [0.58, 0.94],
    [0.58, 0.72],
    [0.42, 0.72],
  );

  // 6. Doorway lintel soffit (y = -1.5, z in [-70.2, -70.0], normal -Y) mapped to warm limestone patch
  pushQuad(
    positions,
    normals,
    uvs,
    indices,
    [s.doorXMin, s.doorYMax, s.zGalleryFace],
    [s.doorXMax, s.doorYMax, s.zGalleryFace],
    [s.doorXMax, s.doorYMax, s.zKeyroomFace],
    [s.doorXMin, s.doorYMax, s.zKeyroomFace],
    [0, -1, 0],
    [0.42, 0.94],
    [0.58, 0.94],
    [0.58, 0.72],
    [0.42, 0.72],
  );

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

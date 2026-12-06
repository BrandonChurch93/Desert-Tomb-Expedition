// Canyon round 8 (staging in code; nothing in the live page calls this yet).
// The shape to draw for an outlined collider in the `colliders` view (kit/04-LOOK.md: "the shapes that stop the
// walker"): an upright prism on the outline, as tall as the collider's box, about the box's own centre, so that it is
// placed exactly as the box's wire shape is placed today (mesh at the collider's centre).
import * as THREE from 'three';
import type { FootprintCollider } from './rockFootprint';

export function footprintPrismGeometry(c: Pick<FootprintCollider, 'centre' | 'size' | 'footprint'>): THREE.BufferGeometry {
  const outline = c.footprint ?? [];
  const n = outline.length;
  const half = c.size[1] / 2;
  const positions: number[] = [];
  for (const y of [-half, half]) for (const [x, z] of outline) positions.push(x - c.centre[0], y, z - c.centre[2]);
  const index: number[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    index.push(i, j, n + j, i, n + j, n + i); // a side
    if (i > 0 && i < n - 1) index.push(0, i, i + 1, n, n + i + 1, n + i); // the two ends
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeBoundingBox();
  return geometry;
}

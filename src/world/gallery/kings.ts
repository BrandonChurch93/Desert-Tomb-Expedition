// Rule 56: all 16 gilded king slots (8 distinct designs) in Area 7 (The gallery of kings)
// are built offline as GLBs and baked texture maps under public/assets/gallery/.
// Procedural code-duplicate king meshes are removed rather than hidden.

import type * as THREE from 'three';
import type { GalleryMaterials } from './materials';

export interface GalleryKingsResult {
  readonly meshes: THREE.Mesh[];
  readonly disposables: Array<{ dispose(): void }>;
}

export function buildGalleryKings(_materials: GalleryMaterials): GalleryKingsResult {
  return { meshes: [], disposables: [] };
}

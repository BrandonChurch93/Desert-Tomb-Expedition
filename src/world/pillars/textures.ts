// Procedural PBR texture atlas for Area 4 (The hall of pillars).
// All Hall of Pillars materials are now vertex-coloured, shader-driven, or backed by
// Blender-baked maps / material-local procedural maps; no shared sandstoneFloor PBR set
// is generated here (Ruling 505q P2A: removes unused ~115 ms CPU / 0.75-12 MiB GPU dead work).

import type { PillarsTier } from './spec';

export interface PillarsTextureAtlas {
  readonly totalBytes: number;
  readonly dispose: () => void;
}

/**
 * Returns the empty Area 4 texture atlas handle.
 * Retained so buildPillarsUnit / createPillarsMaterials keep a stable lifecycle contract
 * while allocating 0 unused PBR textures.
 */
export function createPillarsTextureAtlas(
  _seed: number,
  _tier: PillarsTier = 'rough',
): PillarsTextureAtlas {
  return {
    totalBytes: 0,
    dispose: () => {
      // No atlas-owned textures allocated.
    },
  };
}

/**
 * Order 196: Playable KTX2/Basis pilot manifest.
 * Keys are relative asset stems under `/assets-playable/` (without extension).
 */
export const CORRIDORS_PLAYABLE_KTX2_GLB = '/assets-playable/corridors/corridors_hero.glb' as const;

export const PLAYABLE_KTX2_STEMS: ReadonlySet<string> = new Set([
  // 24 Gallery 1024x1024 maps
  'gallery/architecture/maps/beam_albedo',
  'gallery/architecture/maps/beam_normal',
  'gallery/architecture/maps/ceiling_albedo',
  'gallery/architecture/maps/ceiling_normal',
  'gallery/architecture/maps/plinth_albedo',
  'gallery/architecture/maps/plinth_normal',
  'gallery/architecture/maps/sand_albedo',
  'gallery/architecture/maps/sand_normal',
  'gallery/bay1/maps/king_left1_albedo',
  'gallery/bay1/maps/king_left1_normal',
  'gallery/kings/king2/king2_albedo',
  'gallery/kings/king2/king2_normal',
  'gallery/kings/king3/maps/king3_albedo',
  'gallery/kings/king3/maps/king3_normal',
  'gallery/kings/king4/maps/king4_albedo',
  'gallery/kings/king4/maps/king4_normal',
  'gallery/kings/king5/maps/king5_albedo',
  'gallery/kings/king5/maps/king5_normal',
  'gallery/kings/king6/king6_albedo',
  'gallery/kings/king6/king6_normal',
  'gallery/kings/king7/king7_albedo',
  'gallery/kings/king7/king7_normal',
  'gallery/kings/king8/king8_albedo',
  'gallery/kings/king8/king8_normal',
  // 9 Bridge / Key Room 1024x1024 maps
  'bridge_keyroom/blocks_albedo',
  'bridge_keyroom/blocks_normal',
  'bridge_keyroom/blocks_orm',
  'bridge_keyroom/metal_albedo',
  'bridge_keyroom/metal_normal',
  'bridge_keyroom/metal_orm',
  'bridge_keyroom/slab_albedo',
  'bridge_keyroom/slab_normal',
  'bridge_keyroom/slab_orm',
  // 23 Escape + 3 Exterior maps (Order 218; night_sky_dome kept as WebP: flipY=true, no mips, 3.1 KB)
  'escape/maps/broken_pillar_drums_albedo',
  'escape/maps/broken_pillar_drums_normal',
  'escape/maps/broken_pillar_drums_orm',
  'escape/maps/doorway_frame_albedo',
  'escape/maps/doorway_frame_normal',
  'escape/maps/doorway_frame_orm',
  'escape/maps/doorway_masonry_albedo',
  'escape/maps/doorway_masonry_normal',
  'escape/maps/doorway_masonry_orm',
  'escape/maps/fallen_king_waist_break_normal',
  'escape/maps/fallen_king_waist_break_orm',
  'escape/maps/falling_blocks_albedo',
  'escape/maps/falling_blocks_normal',
  'escape/maps/falling_blocks_orm',
  'escape/maps/fractured_lintels_albedo',
  'escape/maps/fractured_lintels_normal',
  'escape/maps/fractured_lintels_orm',
  'escape/maps/sand_mounds_albedo',
  'escape/maps/sand_mounds_normal',
  'escape/maps/sand_mounds_orm',
  'escape/maps/toppling_column_albedo',
  'escape/maps/toppling_column_normal',
  'escape/maps/toppling_column_orm',
  'exterior/maps/desert_horizon_albedo',
  'exterior/maps/desert_horizon_normal',
  'exterior/maps/desert_horizon_orm',
]);

/**
 * Given any raw or resolved texture URL (`/assets/...`, `/assets-playable/...`, or anchored URL),
 * returns the corresponding `.ktx2` URL if the stem is in the KTX2 pilot manifest, or `null`.
 */
export function resolvePlayableKtx2Url(url: string): string | null {
  if (!url || (!url.endsWith('.png') && !url.endsWith('.webp'))) return null;
  for (const marker of ['/assets-playable/', '/assets/']) {
    const idx = url.indexOf(marker);
    if (idx === -1) continue;
    const rel = url.slice(idx + marker.length);
    const stem = rel.endsWith('.webp') ? rel.slice(0, -5) : rel.slice(0, -4);
    if (PLAYABLE_KTX2_STEMS.has(stem)) {
      return `${url.slice(0, idx)}/assets-playable/${stem}.ktx2`;
    }
    return null;
  }
  return null;
}

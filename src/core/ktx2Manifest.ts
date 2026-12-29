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
  // Order 224 (Gallery Hall): the rest of the Gallery, 30 maps (tools/build-playable-ktx2.mjs --only=224).
  // The hung webs' map is asked for by the Hall's own address (`gallery/architecture/../air/...`), so it is
  // named both ways; both are the one file public/assets-playable/gallery/air/maps/cobweb_drapes_albedo.ktx2.
  'gallery/air/maps/cobweb_drapes_albedo',
  'gallery/architecture/../air/maps/cobweb_drapes_albedo',
  'gallery/architecture/maps/beam_orm',
  'gallery/architecture/maps/ceiling_orm',
  'gallery/architecture/maps/cobweb_albedo',
  'gallery/architecture/maps/end_wall_albedo',
  'gallery/architecture/maps/end_wall_normal',
  'gallery/architecture/maps/end_wall_orm',
  'gallery/architecture/maps/floor_albedo',
  'gallery/architecture/maps/floor_normal',
  'gallery/architecture/maps/floor_orm',
  'gallery/architecture/maps/pillar_albedo',
  'gallery/architecture/maps/pillar_normal',
  'gallery/architecture/maps/pillar_orm',
  'gallery/architecture/maps/plinth_orm',
  'gallery/architecture/maps/sand_orm',
  'gallery/architecture/maps/torch_albedo',
  'gallery/architecture/maps/torch_holder_normal',
  'gallery/architecture/maps/torch_normal',
  'gallery/architecture/maps/torch_orm',
  'gallery/architecture/maps/wall_side_albedo',
  'gallery/architecture/maps/wall_side_normal',
  'gallery/architecture/maps/wall_side_orm',
  'gallery/bay1/maps/king_left1_orm',
  'gallery/kings/king2/king2_orm',
  'gallery/kings/king3/maps/king3_orm',
  'gallery/kings/king4/maps/king4_orm',
  'gallery/kings/king5/maps/king5_orm',
  'gallery/kings/king6/king6_orm',
  'gallery/kings/king7/king7_orm',
  'gallery/kings/king8/king8_orm',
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

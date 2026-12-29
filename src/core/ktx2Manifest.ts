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
  // 28 Burial Chamber maps (25x 1024x1024 + 3x 512x512; Order 221)
  'burial/chamber/burial_bronze_albedo',
  'burial/chamber/burial_bronze_normal',
  'burial/chamber/burial_bronze_orm',
  'burial/chamber/burial_gold_albedo',
  'burial/chamber/burial_gold_normal',
  'burial/chamber/burial_gold_orm',
  'burial/chamber/burial_granite_albedo',
  'burial/chamber/burial_granite_normal',
  'burial/chamber/burial_granite_orm',
  'burial/chamber/burial_light_fires',
  'burial/chamber/burial_star_albedo',
  'burial/chamber/burial_star_normal',
  'burial/chamber/burial_star_orm',
  'burial/chamber/burial_stone_albedo',
  'burial/chamber/burial_stone_normal',
  'burial/chamber/burial_stone_orm',
  'burial/garlands/dried_flower_garlands_albedo',
  'burial/garlands/dried_flower_garlands_normal',
  'burial/garlands/dried_flower_garlands_orm',
  'burial/mask/mask_albedo',
  'burial/mask/mask_normal',
  'burial/mask/mask_orm',
  'burial/mummy/mummy_albedo',
  'burial/mummy/mummy_normal',
  'burial/mummy/mummy_orm',
  'burial/mummy/treasure_piles_albedo',
  'burial/mummy/treasure_piles_normal',
  'burial/mummy/treasure_piles_orm',
  // 13 Dig Camp maps (Order 225: 6x 1024 front/ramp + 7x 512/384 camp albedos)
  'camp/camp_canvas_tent_albedo',
  'camp/camp_closed_crates_albedo',
  'camp/camp_flat_map_albedo',
  'camp/camp_map_table_albedo',
  'camp/camp_open_crate_albedo',
  'camp/camp_red_rock_cliffs_albedo',
  'camp/camp_sand_dunes_albedo',
  'camp/front_albedo',
  'camp/front_normal',
  'camp/front_orm',
  'camp/ramp_albedo',
  'camp/ramp_normal',
  'camp/ramp_orm',
  // 29 Tomb Front, Slot Canyon & Entry Ramp maps (Order 223)
  'front/sand_drifts_albedo',
  'front/sand_drifts_normal',
  'front/sand_drifts_orm',
  'front/seated_colossi_albedo',
  'front/seated_colossi_normal',
  'front/seated_colossi_orm',
  'front/slot_canyon_albedo',
  'front/slot_canyon_normal',
  'front/slot_canyon_orm',
  'front/tomb_door_albedo',
  'front/tomb_door_normal',
  'front/tomb_door_orm',
  'front/tomb_facade_albedo',
  'front/tomb_facade_normal',
  'front/tomb_facade_orm',
  'ramp/lightmaps/pack_0',
  'ramp/lightmaps/pack_1',
  'ramp/ramp_brazier_albedo',
  'ramp/ramp_brazier_emissive',
  'ramp/ramp_brazier_normal',
  'ramp/ramp_brazier_roughness',
  'ramp/ramp_sand_feather',
  'ramp/ramp_wall_torch_albedo',
  'ramp/ramp_wall_torch_emissive',
  'ramp/ramp_wall_torch_normal',
  'ramp/ramp_wall_torch_roughness',
  'ramp/trap_dart_albedo',
  'ramp/trap_dart_normal',
  'ramp/trap_dart_orm',
  // 17 Treasury & props maps (Order 222)
  'props/brush_albedo',
  'props/brush_normal',
  'props/brush_orm',
  'props/canopic_jar_albedo',
  'props/canopic_jar_normal',
  'props/canopic_jar_orm',
  'props/offering_bowl_albedo',
  'props/offering_bowl_normal',
  'props/offering_bowl_orm',
  'props/scarab_relic_albedo',
  'props/scarab_relic_normal',
  'props/scarab_relic_orm',
  'props/urn_terracotta_albedo',
  'props/urn_terracotta_normal',
  'props/urn_terracotta_orm',
  'treasury/clay_jars_albedo',
  'treasury/clay_jars_normal',
  // 21 Hands & Tools playable maps (Order 226)
  'hands/belt_loop_albedo',
  'hands/belt_loop_normal',
  'hands/belt_loop_orm',
  'hands/canvas_satchel_albedo',
  'hands/canvas_satchel_normal',
  'hands/canvas_satchel_orm',
  'hands/hands_albedo',
  'hands/hands_normal',
  'hands/hands_orm',
  'hands/holder_iron_albedo',
  'hands/holder_iron_normal',
  'hands/holder_iron_orm',
  'tools/disc/maps/disc_albedo',
  'tools/disc/maps/disc_normal',
  'tools/disc/maps/disc_orm',
  'tools/prybar/maps/prybar_albedo',
  'tools/prybar/maps/prybar_normal',
  'tools/prybar/maps/prybar_orm',
  'tools/torch/maps/torch_albedo',
  'tools/torch/maps/torch_normal',
  'tools/torch/maps/torch_orm',
  // 3 Creatures (Scorpion) 1024x1024 maps (Order 220)
  'creatures/scorpion/scorpion_albedo',
  'creatures/scorpion/scorpion_normal',
  'creatures/scorpion/scorpion_orm',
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
    const canonical = PLAYABLE_KTX2_STEMS.has(stem)
      ? stem
      : stem.endsWith('_playable') && PLAYABLE_KTX2_STEMS.has(stem.slice(0, -9))
        ? stem.slice(0, -9)
        : null;
    if (canonical) {
      return `${url.slice(0, idx)}/assets-playable/${canonical}.ktx2`;
    }
    return null;
  }
  return null;
}

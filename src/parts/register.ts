/**
 * Single source of truth deriving mesh `isStandIn` / `standin` flags from `parts/PARTS.json`.
 *
 * Rule (Task 52, Ruling 490ad item 4b, Ruling 495a item N):
 *   - `built` or `fallback`       -> `isStandIn = false`
 *   - `class === "light blocker"` -> `isStandIn = false` (counted neither as built art nor as a stand-in)
 *   - `stand-in`                  -> `isStandIn = true`
 *   - no row in PARTS.json        -> `isStandIn = true` (left flagged until ruled on)
 */
import * as THREE from 'three';
import partsDoc from '../../parts/PARTS.json';

export type PartState = 'built' | 'fallback' | 'stand-in';

export const LIGHT_BLOCKER_PART_CLASS = 'light blocker';

export interface PartRegisterEntry {
  readonly id: string;
  readonly unit: string;
  readonly state: PartState;
  readonly name: string;
  readonly method: string;
  readonly partClass?: string;
  readonly codeMethodKind?: string;
  readonly methodSection?: string;
}

const RULE_55_CODE_KINDS: ReadonlySet<string> = new Set([
  'carried-light',
  'creature-gait',
  'broken-piece-fall',
  'performer',
  'words-in-the-world',
]);

const CODE_PLANNED_METHODS: ReadonlySet<string> = new Set([
  'particle-fx',
  'sky-dome',
  'world-text',
]);

const registerMap = new Map<string, PartRegisterEntry>();

for (const [unit, unitData] of Object.entries(partsDoc.units)) {
  for (const part of unitData.parts) {
    const raw = part as Record<string, unknown>;
    registerMap.set(part.id, {
      id: part.id,
      unit,
      state: part.state as PartState,
      name: part.name ?? part.id,
      method: typeof raw.method === 'string' ? raw.method : 'mesh',
      ...(typeof raw.class === 'string' ? { partClass: raw.class } : {}),
      ...(typeof raw.codeMethodKind === 'string' ? { codeMethodKind: raw.codeMethodKind } : {}),
      ...(typeof raw.methodSection === 'string' ? { methodSection: raw.methodSection } : {}),
    });
  }
}

export const PARTS_REGISTER: ReadonlyMap<string, PartRegisterEntry> = registerMap;

/**
 * Derive `isStandIn` strictly from `parts/PARTS.json`.
 * Any part whose row state is `built` or `fallback`, or whose `class` is
 * `"light blocker"` (Ruling 490ad item 4b / Ruling 495a item N), returns `false`;
 * `stand-in` or unmapped (`null` / unknown id) returns `true`.
 */
export function isPartStandIn(partId: string | null | undefined): boolean {
  if (!partId) return true;
  const entry = registerMap.get(partId);
  if (!entry) return true;
  if (entry.partClass === LIGHT_BLOCKER_PART_CLASS) return false;
  return entry.state !== 'built' && entry.state !== 'fallback';
}

/**
 * Plain mappings from code-staged / GLB mesh or group identifiers to their canonical
 * `parts/PARTS.json` row IDs where an existing row plainly covers them.
 */
export const MESH_TO_PART_ID: ReadonlyMap<string, string> = new Map<string, string>([
  // Camp (Area 1)
  ['camp_canyon_cliffs_hero', 'camp.red-rock-cliffs'],
  ['camp_crate_straw_hero', 'camp.open-crate-lined-with-straw'],
  ['camp_crates_hero', 'camp.closed-camp-crates'],
  ['camp_map_table_hero', 'camp.folding-trestle-map-table'],
  ['camp_metal_cans_hero', 'camp.metal-cans'],
  ['camp_oil_lantern_hero', 'camp.oil-lamp-on-the-table'],
  ['camp_parchment_map_hero', 'camp.map-laid-flat-on-the-table'],
  ['camp_sand_terrain_hero', 'camp.dunes-and-sand-ground'],
  ['camp_spade_blade_hero', 'camp.shovel'],
  ['camp_tent_canvas_hero', 'camp.canvas-ridge-tent'],
  ['camp_tent_poles_hero', 'camp.canvas-ridge-tent'],
  ['exterior.desert-horizon', 'exterior.desert-horizon'],
  ['desert_horizon', 'exterior.desert-horizon'],

  // Front (Area 2)
  ['front_canyon_court_ground', 'front.sand-drifts-heaps-and-cones'],
  ['front_sand_drifts', 'front.sand-drifts-heaps-and-cones'],
  ['front_sand_drifts_hero', 'front.sand-drifts-heaps-and-cones'],
  ['front_sand_wisp_1', 'front.sand-drifts-heaps-and-cones'],
  ['front_slot_canyon_walls', 'front.slot-canyon'],
  ['front_cliff_tie_ins', 'front.slot-canyon'],
  ['front_colossi_hero', 'front.seated-stone-figures-at-the-tomb-front'],
  ['front_seated_guardians', 'front.seated-stone-figures-at-the-tomb-front'],
  ['front_door_slab_hero', 'front.tomb-door-slab-with-its-round-socket-ring'],
  ['front_entry_slab', 'front.tomb-door-slab-with-its-round-socket-ring'],
  ['front_seal_socket', 'front.tomb-door-slab-with-its-round-socket-ring'],
  ['front_seal_socket_ray_ring', 'front.tomb-door-slab-with-its-round-socket-ring'],
  ['front_facade_hero', 'front.tomb-front-carved-face-in-the-cliff-with-a-star-'],
  ['front_pylon_facade', 'front.tomb-front-carved-face-in-the-cliff-with-a-star-'],
  ['front_entry_steps', 'front.tomb-front-carved-face-in-the-cliff-with-a-star-'],
  ['front_star_frieze_and_solar_lintel', 'front.tomb-front-carved-face-in-the-cliff-with-a-star-'],
  ['front_loose_rocks', 'front.loose-rocks-and-boulders'],
  ['front_loose_rocks_hero', 'front.loose-rocks-and-boulders'],

  // Ramp (Area 3)
  ['ramp_ceiling_corbelled', 'ramp.flat-stone-ceiling-of-the-ramp'],
  ['ramp_ceiling_corbels', 'ramp.flat-stone-ceiling-of-the-ramp'],
  ['ramp_ceiling_corbels_merged', 'ramp.flat-stone-ceiling-of-the-ramp'],
  ['ramp_clay_jars', 'treasury.clay-jars-and-vases'],
  ['ramp_cobwebs', 'ramp.cobwebs'],
  ['ramp_corner_cobwebs_merged', 'ramp.cobwebs'],
  ['ramp_dart_holes', 'ramp.dart-holes'],
  ['ramp_dart_bezels_mesh', 'ramp.dart-holes'],
  ['ramp_floor_limestone', 'ramp.stone-floor-slabs'],
  ['ramp_gilded_sun_discs', 'ramp.rayed-sun-discs-at-wall-or-door-size'],
  ['ramp_hardware_bronze', 'ramp.braziers-and-fire-bowls'],
  ['ramp_brazier_embers', 'ramp.braziers-and-fire-bowls'],
  ['ramp_hardware_iron', 'ramp.wall-torches-in-holders'],
  ['ramp_flames_core', 'ramp.wall-torches-in-holders'],
  ['ramp_flames_outer', 'ramp.wall-torches-in-holders'],
  ['ramp_hieroglyph_friezes', 'ramp.painted-side-walls-of-the-ramp'],
  ['ramp_walls_painted', 'ramp.painted-side-walls-of-the-ramp'],
  ['ramp_foot_wall', 'ramp.painted-side-walls-of-the-ramp'],
  ['ramp_sand_drifts', 'front.sand-drifts-heaps-and-cones'],
  ['ramp_edge_rubble', 'front.sand-drifts-heaps-and-cones'],
  ['ramp_trap_stone', 'ramp.raised-trap-stone'],

  // Pillars (Area 4)
  ['corridors_portals_major', 'pillars.sandstone-block-walls'],
  ['corridors_portals_minor', 'pillars.sandstone-block-walls'],
  ['hall_pillars', 'pillars.painted-gilded-columns-and-pillars'],
  ['pillars_gilded_columns', 'pillars.painted-gilded-columns-and-pillars'],
  ['gilded_tomb_door', 'pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame'],
  ['pillars_far_door_left_leaf', 'pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame'],
  ['pillars_far_door_right_leaf', 'pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame'],
  ['pillars_sun_seal_left', 'pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame'],
  ['pillars_sun_seal_right', 'pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame'],
  ['pillars_braziers_standin', 'ramp.braziers-and-fire-bowls'],
  ['pillars_bronze_stands_and_braziers', 'ramp.braziers-and-fire-bowls'],
  ['standing_brazier', 'ramp.braziers-and-fire-bowls'],
  ['pillars_flames_core', 'ramp.braziers-and-fire-bowls'],
  ['pillars_flames_outer', 'ramp.braziers-and-fire-bowls'],
  ['pillars_carved_stonework', 'pillars.sandstone-block-walls'],
  ['pillars_walls_relief', 'pillars.sandstone-block-walls'],
  ['pillars_ceiling_stone', 'pillars.sandstone-block-walls'],
  ['pillars_cobwebs', 'ramp.cobwebs'],
  ['pillars_floor_sandstone', 'ramp.stone-floor-slabs'],
  ['pillars_floor_debris', 'front.sand-drifts-heaps-and-cones'],
  ['pillars_sand_drifts', 'front.sand-drifts-heaps-and-cones'],
  ['pillars_iron_sconces', 'ramp.wall-torches-in-holders'],
  ['pillars_mirror_bezels', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_faces', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_far_right_bezel', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_far_right_face', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_left_bezel', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_left_face', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_near_right_bezel', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_near_right_face', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_small_far_bezel', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_mirror_small_far_face', 'pillars.bronze-mirrors-on-stands'],
  ['pillars_oil_beds', 'pillars.oil-troughs'],
  ['pillars_sun_shaft', 'pillars.hole-in-the-roof-with-its-sun-shaft'],

  // Treasury (Area 4a)
  ['treasury', 'treasury.carved-wall-of-about-6-panels-stars-a-sun-disc-s'],
  ['treasury_ceiling_rock', 'treasury.rough-rock-ceiling-of-the-treasury'],
  ['treasury_chests_bronze', 'treasury.chests'],
  ['treasury_chests_iron', 'treasury.chests'],
  ['treasury_chests_wood', 'treasury.chests'],
  ['treasury_chest_lining_cloth', 'treasury.chests'],
  ['treasury_hero_chest_lid_bronze', 'treasury.chests'],
  ['treasury_hero_chest_lid_wood', 'treasury.chests'],
  ['treasury_hero_chest_rim_wood', 'treasury.chests'],
  ['treasury_clay_amphorae', 'treasury.clay-jars-and-vases'],
  ['treasury_amphora_cloths', 'treasury.clay-jars-and-vases'],
  ['treasury_amphora_dust_drifts', 'treasury.amphora-dust-drifts'],
  ['treasury_cobwebs', 'ramp.cobwebs'],
  ['treasury_floor_limestone', 'ramp.stone-floor-slabs'],
  ['treasury_gold_offerings', 'treasury.gold-bowls-and-vessels'],
  ['treasury_bronze_artifacts', 'treasury.gold-bowls-and-vessels'],
  ['treasury_lapis_inlays', 'treasury.gold-bowls-and-vessels'],
  ['treasury_gold_scorpion_jewel', 'hands.in-the-hand-gold-scorpion-jewel'],
  ['treasury_gold_scorpion_jewel_inlay', 'hands.in-the-hand-gold-scorpion-jewel'],
  ['treasury_sand_drifts', 'front.sand-drifts-heaps-and-cones'],
  ['treasury_scarabs', 'treasury.scarabs'],
  ['treasury_small_scorpions', 'treasury.small-scorpions'],
  ['pillars_small_scorpions', 'treasury.small-scorpions'],
  ['bridge_small_scorpions', 'treasury.small-scorpions'],
  ['treasury_toppled_statue', 'treasury.small-gold-statue-with-a-rayed-crown-toppled-aga'],
  ['treasury_wall_carved', 'treasury.carved-wall-of-about-6-panels-stars-a-sun-disc-s'],
  ['treasury_wall_dust_veil', 'treasury.wall-dust-veil'],
  ['treasury_walls_limestone', 'treasury.carved-wall-of-about-6-panels-stars-a-sun-disc-s'],
  ['treasury_dust_motes', 'treasury.dust-motes'],
  ['treasury_sconce_flame_core', 'treasury.sconce-flames'],
  ['treasury_sconce_flame_outer', 'treasury.sconce-flames'],

  // Bridge & Bridge-Keyroom (Area 5)
  ['bridge_ceiling_stone', 'bridge.shaft'],
  ['bridge_chasm_walls', 'bridge.shaft'],
  ['bridge_chasm_arches', 'bridge.shaft'],
  ['bridge_far_wall_stone', 'bridge.shaft'],
  ['bridge_shaft_void', 'bridge.shaft'],
  ['bk_bridge_shell_1', 'bridge.shaft'],
  ['bk_bridge_shell_2', 'bridge.shaft'],
  ['bridge_lit_air_glow', 'bridge.shaft'],
  ['bridge_cobwebs', 'ramp.cobwebs'],
  ['bridge_fire_bowls_bronze', 'ramp.braziers-and-fire-bowls'],
  ['bridge_fire_bowls_standin', 'ramp.braziers-and-fire-bowls'],
  ['bridge_flame_cores', 'ramp.braziers-and-fire-bowls'],
  ['bridge_flame_outers', 'ramp.braziers-and-fire-bowls'],
  ['bridge_ledges_stone', 'bridge.ledges-at-the-two-ends-of-the-bridge'],
  ['bridge_entry_brink', 'bridge.ledges-at-the-two-ends-of-the-bridge'],
  ['bridge_far_pillars_gold', 'bridge.ledges-at-the-two-ends-of-the-bridge'],
  ['bridge_far_pillars_painted', 'bridge.ledges-at-the-two-ends-of-the-bridge'],
  ['bridge_far_door_gilded', 'bridge.far-door-of-the-bridge-room-gilded-frame-and-two'],
  ['bridge_iron_hardware', 'bridge.iron-chains'],
  ['bridge_pull_chain', 'bridge.bridge-pull-chain'],
  ['bridge_oil_basin_gutter', 'bridge.oil-basin-and-gutter'],
  ['bridge_ember_beds', 'bridge.oil-basin-and-gutter'],
  ['bk_keyroom_doorframes', 'keyroom.plain-stone-slab-doors-of-the-key-room'],
  ['bk_keyroom_pedestal_1', 'keyroom.pedestal'],
  ['bk_keyroom_pedestal_2', 'keyroom.pedestal'],
  ['bk_keyroom_shell_1', 'pillars.sandstone-block-walls'],
  ['bk_keyroom_shell_2', 'pillars.sandstone-block-walls'],

  // Keyroom (Area 6)
  ['keyroom_door_exit', 'keyroom.plain-stone-slab-doors-of-the-key-room'],
  ['keyroom_door_entry', 'keyroom.plain-stone-slab-doors-of-the-key-room'],
  ['keyroom_spiked_slab', 'keyroom.spiked-ceiling-slab'],
  ['keyroom_chains_iron', 'keyroom.spiked-ceiling-slab'],
  ['keyroom_counterweights_iron', 'keyroom.spiked-ceiling-slab'],
  ['keyroom_slab_chains_iron', 'keyroom.spiked-ceiling-slab'],
  ['keyroom_recess_chain_iron', 'keyroom.recess-chain-iron'],
  ['keyroom_exit_inner_reveal', 'keyroom.exit-inner-reveal'],
  ['keyroom_left_wall_seam_masonry', 'keyroom.left-wall-seam-masonry'],
  ['keyroom_key_contact_shadow', 'keyroom.key-contact-shadow'],
  ['keyroom_bronze_spikes', 'keyroom.ceiling-spikes'],
  ['keyroom_pedestal_mechanism', 'keyroom.pedestal'],
  ['keyroom_pedestal_stone', 'keyroom.pedestal'],
  ['keyroom_recess_sill_stone', 'keyroom.recess-sill-stone'],
  ['keyroom_recess_grease', 'keyroom.gear-pair-one-large-and-one-small-in-a-wall-rece'],
  ['keyroom_gears', 'keyroom.gear-pair-one-large-and-one-small-in-a-wall-rece'],
  ['keyroom_gear_large', 'keyroom.gear-pair-one-large-and-one-small-in-a-wall-rece'],
  ['keyroom_gear_small', 'keyroom.gear-pair-one-large-and-one-small-in-a-wall-rece'],
  ['keyroom_bronze_key', 'hands.in-the-hand-key'],
  ['keyroom_torch_soot_plumes', 'keyroom.torch-soot-plumes'],
  ['keyroom_torch_brackets_iron', 'ramp.wall-torches-in-holders'],
  ['keyroom_torch_shafts_wood', 'ramp.wall-torches-in-holders'],
  ['keyroom_cobwebs', 'ramp.cobwebs'],
  ['keyroom_right_sand_mound', 'keyroom.right-sand-mound'],
  ['keyroom_rubble_and_sand', 'keyroom.rubble-and-sand'],
  ['keyroom_fixed_ceiling', 'pillars.sandstone-block-walls'],
  ['keyroom_walls_sandstone', 'pillars.sandstone-block-walls'],
  ['keyroom_floor_sandstone', 'ramp.stone-floor-slabs'],
  ['keyroom_sand_curtains', 'keyroom.pouring-sand-curtains'],
  ['keyroom_exit_haze', 'keyroom.exit-haze'],
  ['keyroom_slab_monolith_dress', 'keyroom.slab-monolith-dress'],

  // Gallery (Area 7)
  ['gallery.gold-kings-eight-designs', 'gallery.gold-kings-eight-designs'],
  ['beam', 'gallery.beams-along-the-gallery-with-a-row-of-small-upri'],
  ['gallery_carved_beams_and_doorways', 'gallery.beams-along-the-gallery-with-a-row-of-small-upri'],
  ['ceiling', 'gallery.star-painted-ceilings'],
  ['gallery_star_ceiling', 'gallery.star-painted-ceilings'],
  ['ceiling_crack', 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s'],
  ['ceiling_opening', 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s'],
  ['ceiling_opening_shaft', 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s'],
  ['ceiling_opening_sand', 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s'],
  ['sand_stream', 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s'],
  ['sand_mound', 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s'],
  ['sand_mound_dust', 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s'],
  ['gallery_sand_drifts_and_cone', 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s'],
  ['end_wall', 'gallery.painted-side-walls-of-the-gallery'],
  ['gallery_painted_walls', 'gallery.painted-side-walls-of-the-gallery'],
  ['gallery_shell_liner', 'gallery.painted-side-walls-of-the-gallery'],
  ['king3_rubble', 'gallery.broken-plinth-and-rubble-under-the-toppled-king'],
  ['gallery_stone_plinths_and_bases', 'gallery.plinths-under-the-kings'],
  ['gallery_kings_gold', 'gallery.gold-kings-eight-designs'],
  ['gallery_kings_dust_caps', 'gallery.gold-kings-eight-designs'],
  ['gallery_gilded_pillars', 'gallery.gilded-pillars'],
  ['gallery_gilded_trim', 'gallery.gilded-pillars'],
  ['gallery_floor_sandstone', 'ramp.stone-floor-slabs'],
  ['gallery_floor_gold_reliefs', 'ramp.stone-floor-slabs'],
  ['cobweb', 'gallery.cobwebs'],
  ['cobweb_drapes', 'gallery.cobweb-drapes'],
  ['void_curtain', 'gallery.void-curtain'],
  ['floor_mist', 'gallery.floor-mist'],
  ['torch_holder', 'gallery.wall-torches-in-holders'],
  ['gallery_torch_brackets_iron', 'gallery.wall-torches-in-holders'],
  ['gallery_torch_sconces_bronze', 'gallery.wall-torches-in-holders'],
  ['gallery_torch_flames_core', 'gallery.wall-torches-in-holders'],
  ['gallery_torch_flames_outer', 'gallery.wall-torches-in-holders'],
  ['gallery_true_torch_fires', 'gallery.wall-torches-in-holders'],
  ['gallery_lit_air_motes', 'gallery.lit-air-motes'],
  ['gallery_near_field_embers', 'gallery.near-field-embers'],

  // Burial (Area 8)
  ['burial_far_doorway_blocker', 'burial.far-doorway-blocker'],
  ['burial_body_garlands', 'burial.dried-flower-garlands'],
  ['burial_braziers_iron', 'ramp.braziers-and-fire-bowls'],
  ['burial_oil_basins', 'pillars.oil-troughs'],
  ['burial_flame_cores', 'ramp.braziers-and-fire-bowls'],
  ['burial_flame_outer', 'ramp.braziers-and-fire-bowls'],
  ['burial_chamber_flame_body', 'ramp.braziers-and-fire-bowls'],
  ['burial_chamber_flame_heart', 'ramp.braziers-and-fire-bowls'],
  ['burial_chamber_smoke_veil', 'burial.chamber-smoke-veil'],
  ['burial_chamber_haze', 'burial.chamber-haze'],
  ['burial_chamber', 'burial.gold-sheet-walls-of-the-burial-chamber'],
  ['burial_walls_gold', 'burial.gold-sheet-walls-of-the-burial-chamber'],
  ['burial_hieroglyph_stone', 'burial.gold-sheet-walls-of-the-burial-chamber'],
  ['burial_sun_discs', 'burial.gold-sheet-walls-of-the-burial-chamber'],
  ['burial_side_sun_disks', 'burial.gold-sheet-walls-of-the-burial-chamber'],
  ['burial_star_ceiling_and_band', 'burial.gold-sheet-walls-of-the-burial-chamber'],
  ['burial_vault_coves', 'burial.gold-sheet-walls-of-the-burial-chamber'],
  ['burial_star_vault_cove', 'burial.gold-sheet-walls-of-the-burial-chamber'],
  ['burial_chests_wood', 'treasury.chests'],
  ['burial_canopic_jars_alabaster', 'burial.canopic-jars'],
  ['burial_canopic_gold_accents', 'burial.canopic-jars'],
  ['burial_cobwebs', 'ramp.cobwebs'],
  ['burial_coin_heaps', 'burial.dark-heaps-of-small-pieces-beside-the-platform'],
  ['burial_treasure_bronze', 'burial.dark-heaps-of-small-pieces-beside-the-platform'],
  ['burial_treasure_piles', 'burial.dark-heaps-of-small-pieces-beside-the-platform'],
  ['burial_dais_stone', 'burial.platform-with-two-steps'],
  ['burial_door_jambs', 'burial.doorway-of-the-burial-chamber'],
  ['burial_floor_sandstone', 'ramp.stone-floor-slabs'],
  ['burial_floor_grit', 'ramp.stone-floor-slabs'],
  ['burial_mask', 'hands.in-the-hand-gold-burial-mask'],
  ['burial_mask_carnelian', 'hands.in-the-hand-gold-burial-mask'],
  ['burial_mask_gold', 'hands.in-the-hand-gold-burial-mask'],
  ['burial_mask_lapis', 'hands.in-the-hand-gold-burial-mask'],
  ['burial_mask_obsidian', 'hands.in-the-hand-gold-burial-mask'],
  ['burial_mask_turquoise', 'hands.in-the-hand-gold-burial-mask'],
  ['burial_mummy', 'burial.wrapped-body'],
  ['burial_wrapped_body', 'burial.wrapped-body'],
  ['burial_sarcophagus_base', 'burial.sarcophagus-box'],
  ['burial_sarcophagus_box', 'burial.sarcophagus-box'],
  ['burial_sarcophagus_lid', 'burial.sarcophagus-lid'],
  ['burial_sarcophagus_lock', 'burial.lock-at-the-foot-of-the-sarcophagus'],
  ['burial_sand_vents_trickle', 'escape.sand-streams'],

  // Escape (Area 9)
  ['escape_broken_lintels', 'escape.broken-lintel-pieces-over-the-blocked-doorway'],
  ['escape_fallen_king', 'escape.king-lying-broken-across-the-aisle'],
  ['escape_fallen_king_hollow', 'escape.king-lying-broken-across-the-aisle'],
  ['escape_falling_king', 'escape.king-lying-broken-across-the-aisle'],
  ['escape_falling_ceiling_chunks', 'escape.falling-ceiling-pieces'],
  ['escape_falling_rubble_blocks', 'escape.falling-ceiling-pieces'],
  ['escape_hero_broken_pillar_drums', 'escape.falling-ceiling-pieces'],
  ['escape_doorway_boulder_heap', 'escape.falling-ceiling-pieces'],
  ['escape_hero_doorway_frame', 'escape.doorway-at-the-end-of-the-gallery'],
  ['escape_sand_cones', 'escape.sand-streams'],
  ['escape_sand_flood_interior', 'escape.sand-streams'],
  ['escape_sand_flood_ramp', 'escape.sand-streams'],
  ['escape_debris_sparks', 'escape.debris-sparks'],

  // Scorpion
  ['scorpion.giant-scorpion', 'scorpion.giant-scorpion'],
  ['scorpion.giant-scorpion-dust-fx', 'scorpion.giant-scorpion-dust-fx'],

  // Hands & carried tools
  ['T-A_torch', 'hands.in-the-hand-torch'],
  ['T-B_prybar', 'hands.in-the-hand-pry-bar'],
  ['T-C_sundisc', 'hands.in-the-hand-bronze-sun-disc'],
  ['T-D_key', 'hands.in-the-hand-key'],
  ['S07_key', 'hands.in-the-hand-key'],
  ['T-E_mask', 'hands.in-the-hand-gold-burial-mask'],
  ['T-F_gold_mask', 'hands.in-the-hand-gold-burial-mask'],
  ['T-F_brush', 'hands.in-the-hand-brush'],
  ['brush', 'hands.in-the-hand-brush'],
  ['T-G_jewel', 'hands.in-the-hand-gold-scorpion-jewel'],
  ['explorer_hand_mpfb_left', 'hands.walker-hands'],
  ['explorer_hand_mpfb_right', 'hands.walker-hands'],
  ['explorer_hands', 'hands.walker-hands'],
  ['explorer_hands_pair', 'hands.walker-hands'],
  ['torch_holder_wall', 'ramp.iron-wall-holders-for-the-walker-s-own-torch'],
  ['torch_holder_standing', 'ramp.iron-wall-holders-for-the-walker-s-own-torch'],
  ['torch_holder_stake', 'ramp.iron-wall-holders-for-the-walker-s-own-torch'],
  ['belt_prybar_loop', 'hands.belt-with-a-loop-for-the-pry-bar'],
  ['canvas_satchel', 'hands.canvas-satchel'],

  // Shared dressed props (plainly covered by existing rows)
  ['tomb_prop_camp_journal_lantern', 'camp.oil-lamp-on-the-table'],
  ['tomb_prop_canopic_jar', 'burial.tomb-prop-canopic-jar'],
  ['burial_dais_fl_canopic_jar', 'burial.tomb-prop-canopic-jar'],
  ['burial_dais_fr_canopic_jar', 'burial.tomb-prop-canopic-jar'],
  ['burial_floor_rubble_scatter', 'burial.floor-rubble-scatter'],
  ['tomb_prop_offering_bowl', 'treasury.gold-bowls-and-vessels'],
  ['tomb_prop_scarab_relic', 'treasury.scarabs'],
  ['tomb_prop_urn_terracotta', 'treasury.clay-jars-and-vases'],
]);

const PREFIX_TO_PART_ID: ReadonlyArray<readonly [string, string]> = [
  ['ramp_arch_1', 'ramp.stone-floor-slabs'],
  ['ramp_arch_2', 'ramp.painted-side-walls-of-the-ramp'],
  ['ramp_arch_3', 'ramp.flat-stone-ceiling-of-the-ramp'],
  ['ramp_arch_4', 'front.sand-drifts-heaps-and-cones'],
  ['ramp_arch_', 'ramp.painted-side-walls-of-the-ramp'],
  ['ramp_flame_brazier_', 'ramp.braziers-and-fire-bowls'],
  ['ramp_flame_ramp_torch_', 'ramp.wall-torches-in-holders'],
  ['bridge_deck_plank_', 'bridge.stone-bridge-of-about-5-slabs'],
  ['bridge_pendulum_blade_', 'bridge.half-moon-bronze-blades'],
  ['bridge_pendulum_chains_', 'bridge.iron-chains'],
  ['keyroom_torch_flame_', 'ramp.wall-torches-in-holders'],
  ['gallery_floor_dust_bank_', 'gallery.floor-dust-bank'],
  ['gallery_rolling_floor_dust_', 'gallery.rolling-floor-dust'],
  ['gallery_shaped_haze_veil_', 'gallery.shaped-haze-veil'],
  ['gallery_fire_', 'gallery.wall-torches-in-holders'],
  ['gallery_kings_inlay_', 'gallery.gold-kings-eight-designs'],
];

function lookupPartId(label: string): string | null {
  if (registerMap.has(label)) return label;
  const exact = MESH_TO_PART_ID.get(label);
  if (exact && registerMap.has(exact)) return exact;
  for (const [prefix, rowId] of PREFIX_TO_PART_ID) {
    if (label.startsWith(prefix) && registerMap.has(rowId)) return rowId;
  }
  return null;
}

/**
 * Resolve a canonical `parts/PARTS.json` row ID for an Object3D (or null if unmapped).
 */
export function resolveObjectPartId(
  obj: THREE.Object3D,
  ancestorPartId = '',
): string | null {
  const ud = obj.userData ?? {};
  const candidates: string[] = [];
  if (typeof ud.partId === 'string' && ud.partId.length > 0) candidates.push(ud.partId);
  if (typeof ud.part === 'string' && ud.part.length > 0) candidates.push(ud.part);
  if (obj.name && obj.name.length > 0) candidates.push(obj.name);
  if (obj.parent?.name && obj.parent.name.length > 0) candidates.push(obj.parent.name);
  if (ancestorPartId) candidates.push(ancestorPartId);

  for (const c of candidates) {
    const found = lookupPartId(c);
    if (found) return found;
  }
  return null;
}

function isLoadedImageTexture(tex: unknown): boolean {
  if (!(tex instanceof THREE.Texture)) return false;
  if (tex instanceof THREE.DataTexture || tex instanceof THREE.CanvasTexture) return false;
  const img = (tex as THREE.Texture & { image?: unknown }).image as
    | { width?: number; height?: number; src?: string }
    | null
    | undefined;
  if (!img || typeof img !== 'object') return false;
  if (typeof img.src === 'string' && img.src.length > 0) return true;
  if (typeof img.width === 'number' && img.width > 0 && typeof img.height === 'number' && img.height > 0) {
    return true;
  }
  return false;
}

function materialHasLoadedImageMap(mat: THREE.Material | null | undefined): boolean {
  if (!mat) return false;
  const m = mat as unknown as Record<string, unknown>;
  const slots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'emissiveMap'];
  for (const slot of slots) {
    if (isLoadedImageTexture(m[slot])) return true;
  }
  if (mat instanceof THREE.ShaderMaterial && mat.uniforms) {
    for (const u of Object.values(mat.uniforms)) {
      if (isLoadedImageTexture(u?.value)) return true;
    }
  }
  return false;
}

/** True when every material of the mesh writes neither colour nor depth: the mesh draws nothing. */
function drawsNothing(obj: THREE.Mesh): boolean {
  const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
  return mats.length > 0 && mats.every((m) => !!m && m.colorWrite === false && m.depthWrite === false);
}

/**
 * Rule-56 drawn-object check: inspects what is actually drawn on `obj` rather than trusting
 * the `parts/PARTS.json` mark alone.
 *
 * A mesh whose materials all write neither colour nor depth draws nothing and is never flagged for what it
 * draws (its row's state still flags it).
 *
 * Returns `true` (stand-in) if:
 * - the register row is not `built`/`fallback` (or unmapped), OR
 * - for visual asset rows (non-rule-55), `obj` is not a `THREE.Mesh`, its geometry is a
 *   Three.js primitive (`geometry.type !== 'BufferGeometry'`), it lacks `position` or `uv`
 *   attributes, or none of its drawn materials carry a real loaded image texture (excluding
 *   procedural `DataTexture` and `CanvasTexture`).
 */
export function isDrawnAsStandIn(
  obj: THREE.Object3D,
  partId: string | null | undefined,
): boolean {
  if (isPartStandIn(partId)) return true;
  const entry = partId ? registerMap.get(partId) : undefined;
  if (!entry) return true;

  const isRule55Code =
    CODE_PLANNED_METHODS.has(entry.method) ||
    (typeof entry.codeMethodKind === 'string' &&
      RULE_55_CODE_KINDS.has(entry.codeMethodKind) &&
      typeof entry.methodSection === 'string' &&
      entry.methodSection.trim().length > 0);
  if (isRule55Code) return false;

  if (!(obj instanceof THREE.Mesh)) return true;
  // A carrier that writes neither colour nor depth draws nothing (a transform proxy that only holds a built
  // child): there is no stand-in drawing on it to flag (Key Room's rule, Ruling 538mj item 4).
  if (drawsNothing(obj)) return false;
  const geo = obj.geometry;
  if (!geo || geo.type !== 'BufferGeometry') return true;
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (!pos || pos.count <= 0 || !uv || uv.count <= 0) return true;

  const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
  return !mats.some((m) => materialHasLoadedImageMap(m));
}

/**
 * Walk `root` and stamp `userData.isStandIn` and `userData.standin` on every Mesh/Sprite/Points
 * by inspecting what is actually drawn (rule 56) together with `parts/PARTS.json`
 * (skipping collider debug wireframes).
 */
export function syncStandInFlags(root: THREE.Object3D, skipRoot?: THREE.Object3D): void {
  const visit = (obj: THREE.Object3D, ancestorPartId: string): void => {
    if (obj === skipRoot || obj.userData?.colliderHelper === true) return;

    const ownPartId =
      typeof obj.userData?.partId === 'string' && obj.userData.partId.length > 0
        ? obj.userData.partId
        : typeof obj.userData?.part === 'string' && obj.userData.part.length > 0
          ? obj.userData.part
          : '';
    const resolvedHere = resolveObjectPartId(obj, ancestorPartId);
    const nextAncestor = resolvedHere ?? (ownPartId || ancestorPartId);

    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points) {
      const canonical = resolvedHere;
      const standin = isDrawnAsStandIn(obj, canonical);
      obj.userData = {
        ...obj.userData,
        ...(canonical ? { partId: canonical } : {}),
        isStandIn: standin,
        standin,
      };
    }

    for (const child of obj.children) {
      visit(child, nextAncestor);
    }
  };

  visit(root, '');
}

export interface MeshInventoryRow {
  unit: string;
  resolvedPartId: string | null;
  rawLabel: string;
  parentName: string;
  /**
   * A stand-in is drawn in this row: some mesh of the row that shows is flagged. Where no mesh of the row shows,
   * true if any mesh of the row is flagged (a stand-in that would be drawn were the row shown).
   * (Ruling 538mj item 4: a row is flagged only when a showing mesh is.)
   */
  isStandIn: boolean;
  meshCount: number;
  visibleCount: number;
  /** How many meshes of the row carry the stand-in flag. */
  standInCount: number;
  /** How many of those are drawn (visible with every parent). 0 means no stand-in of this row is on screen. */
  visibleStandInCount: number;
}

/**
 * Collect every Mesh and Sprite under `root`, grouped by `(unit, resolvedPartId, rawLabel)`,
 * for auditing unmapped meshes and verifying flag agreement with `parts/PARTS.json`.
 */
export function collectMeshInventory(
  root: THREE.Object3D,
  skipRoot?: THREE.Object3D,
): MeshInventoryRow[] {
  const map = new Map<string, MeshInventoryRow>();

  const visit = (obj: THREE.Object3D, unitHint: string, partHint: string, visibleAbove: boolean): void => {
    if (obj === skipRoot || obj.userData?.colliderHelper === true) return;
    const isVisible = visibleAbove && obj.visible;
    const nextUnit =
      typeof obj.userData?.unit === 'string' && obj.userData.unit.length > 0
        ? obj.userData.unit
        : unitHint;
    const resolvedHere = resolveObjectPartId(obj, partHint);
    const nextPart =
      resolvedHere ??
      (typeof obj.userData?.partId === 'string' && obj.userData.partId.length > 0
        ? obj.userData.partId
        : partHint);

    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points) {
      const rawLabel =
        (typeof obj.userData?.partId === 'string' && obj.userData.partId) ||
        (typeof obj.userData?.part === 'string' && obj.userData.part) ||
        (obj.name && obj.name.length > 0 ? obj.name : '') ||
        (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
      const parentName = obj.parent?.name ?? '';
      const isStandIn = obj.userData?.isStandIn === true || obj.userData?.standin === true;
      const key = `${nextUnit}\0${resolvedHere ?? ''}\0${rawLabel}`;
      let rec = map.get(key);
      if (!rec) {
        rec = {
          unit: nextUnit,
          resolvedPartId: resolvedHere,
          rawLabel,
          parentName,
          isStandIn: false,
          meshCount: 0,
          visibleCount: 0,
          standInCount: 0,
          visibleStandInCount: 0,
        };
        map.set(key, rec);
      }
      rec.meshCount += 1;
      if (isVisible) rec.visibleCount += 1;
      if (isStandIn) {
        rec.standInCount += 1;
        if (isVisible) rec.visibleStandInCount += 1;
      }
    }

    for (const child of obj.children) {
      visit(child, nextUnit, nextPart, isVisible);
    }
  };

  visit(root, 'world', '', true);
  // The row's flag is read from what shows, not from whichever mesh of the row was met first.
  for (const rec of map.values()) {
    rec.isStandIn = rec.visibleCount > 0 ? rec.visibleStandInCount > 0 : rec.standInCount > 0;
  }
  return [...map.values()].sort(
    (a, b) => a.unit.localeCompare(b.unit) || a.rawLabel.localeCompare(b.rawLabel),
  );
}

// Active built-asset manifest for Area 4 (Hall of Pillars).
export const PILLARS_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'pillars.painted-gilded-columns-and-pillars': [
    '/assets/pillars_treasury/hall_pillars.glb',
    '/assets/pillars_treasury/hall_pillars_albedo.png',
    '/assets/pillars_treasury/hall_pillars_normal.png',
    '/assets/pillars_treasury/hall_pillars_orm.png',
  ],
  'pillars.sandstone-block-walls': [
    '/assets/pillars_treasury/hall_walls.glb',
    '/assets/pillars_treasury/hall_walls_soot_mask.png',
    '/assets/pillars_treasury/hall_ceiling_mask.png',
  ],
  'pillars.round-stone-blocks-under-the-hall-columns': [
    '/assets/pillars_treasury/hall_stonework.glb',
    '/assets/pillars_treasury/hall_stonework_albedo.png',
    '/assets/pillars_treasury/hall_stonework_roughness.png',
    '/assets/pillars_treasury/hall_stonework_bump.png',
  ],
  'pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame': [
    '/assets/pillars_treasury/hall_far_door.glb',
    '/assets/pillars_treasury/hall_far_door_surround_albedo.png',
    '/assets/pillars_treasury/hall_far_door_surround_emissive.png',
    '/assets/pillars_treasury/hall_far_door_surround_bump.png',
    '/assets/pillars_treasury/hall_far_door_slab_albedo.png',
    '/assets/pillars_treasury/hall_far_door_slab_bump.png',
    '/assets/pillars_treasury/hall_sun_seal_albedo.png',
  ],
  'pillars.bronze-mirrors-on-stands': [
    '/assets/pillars_treasury/hall_mirrors_props.glb',
    '/assets/pillars_treasury/hall_bronze_albedo.png',
    '/assets/pillars_treasury/hall_bronze_roughness.png',
    '/assets/pillars_treasury/hall_bronze_bump.png',
    '/assets/pillars_treasury/hall_mirror_face_albedo.png',
    '/assets/pillars_treasury/hall_mirror_face_emissive.png',
  ],
  'pillars.oil-troughs': [
    '/assets/pillars_treasury/hall_oil_beds.glb',
    '/assets/pillars_treasury/hall_oil_bed_emissive.png',
    '/assets/pillars_treasury/hall_oil_bed_roughness.png',
    '/assets/pillars_treasury/hall_sand_drift_albedo.png',
    '/assets/pillars_treasury/hall_cobweb_albedo.png',
  ],
  'pillars.hole-in-the-roof-with-its-sun-shaft': [
    '/assets/pillars_treasury/hall_sun_shaft.glb',
    '/assets/pillars_treasury/hall_sun_shaft_alpha.png',
    '/assets/pillars_treasury/hall_sun_dust_atlas.png',
  ],
  'pillars.mirror-beams': [
    '/assets/pillars_treasury/hall_mirror_beams.glb',
    '/assets/pillars_treasury/hall_mirror_beam_profile.png',
  ],
} as const;

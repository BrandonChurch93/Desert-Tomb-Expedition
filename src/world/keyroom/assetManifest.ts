// Active built-asset manifest for Area 6 (Key Room).
// Records the Blender-built bridge_keyroom model and baked PBR maps loaded at runtime
// by src/world/keyroom/index.ts via src/world/bridge_keyroom/loader.ts.
export const KEYROOM_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'keyroom.spiked-ceiling-slab': [
    '/assets/bridge_keyroom/keyroom.glb',
    '/assets/bridge_keyroom/slab_albedo.png',
    '/assets/bridge_keyroom/slab_normal.png',
    '/assets/bridge_keyroom/slab_orm.png',
    '/assets/keyroom/iron_hardware.glb',
    '/assets/keyroom/forged_iron_albedo.webp',
    '/assets/keyroom/forged_iron_roughness.webp',
    '/assets/keyroom/forged_iron_bump.webp',
  ],
  'keyroom.ceiling-spikes': [
    '/assets/bridge_keyroom/keyroom.glb',
    '/assets/bridge_keyroom/metal_albedo.png',
    '/assets/bridge_keyroom/metal_normal.png',
    '/assets/bridge_keyroom/metal_orm.png',
  ],
  'keyroom.plain-stone-slab-doors-of-the-key-room': [
    '/assets/bridge_keyroom/keyroom.glb',
    '/assets/bridge_keyroom/blocks_albedo.png',
    '/assets/bridge_keyroom/blocks_normal.png',
    '/assets/bridge_keyroom/blocks_orm.png',
    '/assets/bridge_keyroom/slab_albedo.png',
    '/assets/bridge_keyroom/slab_normal.png',
    '/assets/bridge_keyroom/slab_orm.png',
    '/assets/keyroom/exit_slab.glb',
    '/assets/keyroom/exit_slab_albedo.webp',
    '/assets/keyroom/exit_slab_normal.webp',
    '/assets/keyroom/exit_slab_roughness.webp',
  ],
  'keyroom.pedestal': [
    '/assets/keyroom/pedestal.glb',
    '/assets/keyroom/pedestal_albedo.webp',
    '/assets/keyroom/pedestal_normal.webp',
  ],
  'keyroom.exit-haze': [
    '/assets/keyroom/exit_haze.glb',
    '/assets/keyroom/exit_haze.webp',
  ],
  'keyroom.slab-monolith-dress': [
    '/assets/keyroom/slab_monolith_dress.glb',
    '/assets/keyroom/slab_monolith_albedo.webp',
    '/assets/keyroom/slab_monolith_normal.webp',
  ],
  'keyroom.gear-pair-one-large-and-one-small-in-a-wall-rece': [
    '/assets/mechanisms/keyroom_gears.glb',
    '/assets/keyroom/recess_grease.glb',
    '/assets/keyroom/recess_grease_albedo.webp',
  ],
  'keyroom.recess-sill-stone': [
    '/assets/keyroom/recess_sill_stone.glb',
    '/assets/keyroom/recess_sill_albedo.webp',
    '/assets/keyroom/recess_sill_normal.webp',
  ],
  'keyroom.right-sand-mound': [
    '/assets/keyroom/right_sand_mound.glb',
    '/assets/keyroom/right_sand_mound_albedo.webp',
  ],
  'keyroom.torch-soot-plumes': [
    '/assets/keyroom/torch_soot_plumes.glb',
    '/assets/keyroom/torch_soot_plume.webp',
  ],
  'keyroom.recess-chain-iron': [
    '/assets/keyroom/iron_hardware.glb',
    '/assets/keyroom/forged_iron_albedo.webp',
    '/assets/keyroom/forged_iron_roughness.webp',
    '/assets/keyroom/forged_iron_bump.webp',
  ],
  'keyroom.exit-inner-reveal': [
    '/assets/keyroom/exit_inner_reveal.glb',
    '/assets/keyroom/exit_reveal_albedo.webp',
    '/assets/keyroom/exit_reveal_bump.webp',
  ],
  'keyroom.left-wall-seam-masonry': [
    '/assets/keyroom/left_wall_seam_masonry.glb',
    '/assets/keyroom/shell_ashlar_albedo.webp',
    '/assets/keyroom/shell_ashlar_normal.webp',
  ],
  'keyroom.key-contact-shadow': [
    '/assets/keyroom/key_contact_shadow.glb',
    '/assets/keyroom/key_contact_shadow.webp',
  ],
  'ramp.cobwebs': [
    '/assets/keyroom/cobwebs.glb',
    '/assets/keyroom/cobweb_threads.webp',
  ],
  'keyroom.rubble-and-sand': [
    '/assets/keyroom/rubble_and_sand.glb',
    '/assets/keyroom/rubble_sandstone_albedo.webp',
    '/assets/keyroom/rubble_sandstone_bump.webp',
  ],
  'keyroom.dust-motes': [
    '/assets/keyroom/keyroom_dust_mote_card.glb',
    '/assets/keyroom/keyroom_dust_mote.png',
  ],
  // The treasury's built small scorpion, used again for the key room's three (src/world/keyroom/smallScorpionsMount.ts).
  'treasury.small-scorpions': [
    '/assets/treasury/small_scorpion.glb',
    '/assets/treasury/small_scorpion_albedo.png',
    '/assets/treasury/small_scorpion_normal.png',
    '/assets/treasury/small_scorpion_orm.png',
  ],
} as const;

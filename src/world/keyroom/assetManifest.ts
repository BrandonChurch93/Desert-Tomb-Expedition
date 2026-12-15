// Active built-asset manifest for Area 6 (Key Room).
// Records the Blender-built bridge_keyroom model and baked PBR maps loaded at runtime
// by src/world/keyroom/index.ts via src/world/bridge_keyroom/loader.ts.
export const KEYROOM_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'keyroom.spiked-ceiling-slab': [
    '/assets/bridge_keyroom/keyroom.glb',
    '/assets/bridge_keyroom/slab_albedo.png',
    '/assets/bridge_keyroom/slab_normal.png',
    '/assets/bridge_keyroom/slab_orm.png',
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
  ],
  'keyroom.slab-monolith-dress': [
    '/assets/keyroom/slab_monolith_dress.glb',
    '/assets/keyroom/slab_monolith_albedo.webp',
    '/assets/keyroom/slab_monolith_normal.webp',
  ],
} as const;

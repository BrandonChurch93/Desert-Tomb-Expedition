// Active built-asset manifest for Area 5 (Blade Bridge).
export const BRIDGE_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'bridge.shaft': [
    '/assets/bridge_keyroom/bridge.glb',
    '/assets/bridge_keyroom/blocks_albedo.png',
    '/assets/bridge_keyroom/blocks_normal.png',
    '/assets/bridge_keyroom/blocks_orm.png',
    '/assets/bridge_keyroom/slab_albedo.png',
    '/assets/bridge_keyroom/slab_normal.png',
    '/assets/bridge_keyroom/slab_orm.png',
  ],
  'bridge.ledges-at-the-two-ends-of-the-bridge': [
    '/assets/bridge_keyroom/bridge.glb',
    '/assets/bridge_keyroom/blocks_albedo.png',
    '/assets/bridge_keyroom/blocks_normal.png',
    '/assets/bridge_keyroom/blocks_orm.png',
    '/assets/bridge_keyroom/slab_albedo.png',
    '/assets/bridge_keyroom/slab_normal.png',
    '/assets/bridge_keyroom/slab_orm.png',
  ],
} as const;

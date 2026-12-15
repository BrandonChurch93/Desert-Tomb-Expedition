// Active built-asset manifest for Area 3 (Entry Ramp).
export const RAMP_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'ramp.flat-stone-ceiling-of-the-ramp': [
    '/assets/ramp/ramp.glb',
    '/assets/ramp/ceiling_corbels.glb',
    '/assets/ramp/maps/ceiling_albedo.jpg',
    '/assets/ramp/maps/ceiling_normal.jpg',
    '/assets/ramp/maps/stone_albedo.jpg',
    '/assets/ramp/maps/stone_normal.jpg',
    '/assets/ramp/maps/corbels_albedo.webp',
    '/assets/ramp/lightmaps/pack_0.png',
    '/assets/ramp/lightmaps/pack_1.png',
  ],
  'ramp.painted-side-walls-of-the-ramp': [
    '/assets/ramp/ramp.glb',
    '/assets/ramp/maps/wall_albedo.jpg',
    '/assets/ramp/maps/wall_normal.jpg',
    '/assets/ramp/lightmaps/pack_0.png',
    '/assets/ramp/lightmaps/pack_1.png',
  ],
  'ramp.painted-standing-figures-on-the-ramp-walls': [
    '/assets/ramp/ramp.glb',
    '/assets/ramp/maps/wall_albedo.jpg',
    '/assets/ramp/maps/wall_normal.jpg',
    '/assets/ramp/lightmaps/pack_0.png',
    '/assets/ramp/lightmaps/pack_1.png',
  ],
  'ramp.rayed-sun-discs-at-wall-or-door-size': [
    '/assets/ramp/ramp.glb',
    '/assets/ramp/maps/wall_albedo.jpg',
    '/assets/ramp/maps/wall_normal.jpg',
    '/assets/ramp/lightmaps/pack_0.png',
    '/assets/ramp/lightmaps/pack_1.png',
  ],
  'ramp.scorpion-shapes-that-are-not-alive': [
    '/assets/ramp/ramp.glb',
    '/assets/ramp/maps/wall_albedo.jpg',
    '/assets/ramp/maps/wall_normal.jpg',
    '/assets/ramp/lightmaps/pack_0.png',
    '/assets/ramp/lightmaps/pack_1.png',
  ],
  'ramp.stone-floor-slabs': [
    '/assets/ramp/ramp.glb',
    '/assets/ramp/maps/floor_albedo.jpg',
    '/assets/ramp/maps/floor_normal.jpg',
    '/assets/ramp/lightmaps/pack_0.png',
    '/assets/ramp/lightmaps/pack_1.png',
  ],
} as const;

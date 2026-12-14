// Active built-asset manifest for Area 4 (Hall of Pillars).
export const PILLARS_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'pillars.painted-gilded-columns-and-pillars': [
    '/assets/pillars_treasury/hall_pillars.glb',
    '/assets/pillars_treasury/hall_pillars_albedo.png',
    '/assets/pillars_treasury/hall_pillars_normal.png',
    '/assets/pillars_treasury/hall_pillars_orm.png',
    '/assets/pillars_treasury/hall_walls.glb',
    '/assets/pillars_treasury/hall_walls_soot_mask.png',
    '/assets/pillars_treasury/hall_ceiling_mask.png',
  ],
} as const;

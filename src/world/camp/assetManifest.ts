// Active built-asset manifest for Area 1 (Expedition Camp & Exterior Horizon).
export const CAMP_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'camp.hero': [
    '/assets/camp/camp_hero.glb',
    '/assets/camp/camp_albedo.png',
    '/assets/camp/camp_normal.png',
    '/assets/camp/camp_orm.png',
  ],
  'camp.oil-lamp-on-the-table': [
    '/assets/props/camp_journal_lantern.glb',
    '/assets/props/camp_journal_lantern_albedo.png',
    '/assets/props/camp_journal_lantern_normal.png',
    '/assets/props/camp_journal_lantern_orm.png',
  ],
  'exterior.desert-horizon': [
    '/assets/exterior/desert_horizon.glb',
    '/assets/exterior/maps/desert_horizon_albedo.png',
    '/assets/exterior/maps/desert_horizon_normal.png',
    '/assets/exterior/maps/desert_horizon_orm.png',
  ],
} as const;

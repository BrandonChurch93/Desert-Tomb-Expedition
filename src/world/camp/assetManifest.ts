// Active built-asset manifest for Area 1 (Expedition Camp & Exterior Horizon).
export const CAMP_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'exterior.desert-horizon': [
    '/assets/exterior/desert_horizon.glb',
    '/assets/exterior/maps/desert_horizon_albedo.png',
    '/assets/exterior/maps/desert_horizon_normal.png',
    '/assets/exterior/maps/desert_horizon_orm.png',
  ],
} as const;

/**
 * Active asset path manifest for the Blender-built Burial Chamber stepped
 * sandstone dais / platform (`burial.platform-with-two-steps`). Loaded at
 * runtime by `loader.ts` from `/assets/burial/chamber/` and tracked by
 * Rule 56 (`validateBuiltParts`).
 */
export const BURIAL_PLATFORM_ASSET_PATHS = {
  glb: '/assets/burial/chamber/burial_chamber.glb',
  stoneAlbedo: '/assets/burial/chamber/burial_stone_albedo.png',
  stoneNormal: '/assets/burial/chamber/burial_stone_normal.png',
  stoneOrm: '/assets/burial/chamber/burial_stone_orm.png',
  lightFires: '/assets/burial/chamber/burial_light_fires.png',
  rubbleGlb: '/assets/burial/chamber/floor_rubble.glb',
  rubbleAlbedo: '/assets/burial/chamber/floor_rubble_albedo.webp',
  rubbleOrm: '/assets/burial/chamber/floor_rubble_orm.webp',
} as const;

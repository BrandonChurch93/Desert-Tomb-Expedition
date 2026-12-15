/**
 * Active asset path manifest for the Blender-built Burial Chamber doorway
 * jambs (`burial.doorway-of-the-burial-chamber`). Loaded at runtime by
 * `loader.ts` from `/assets/burial/chamber/` and tracked by Rule 56
 * (`validateBuiltParts`).
 */
export const BURIAL_DOORWAY_ASSET_PATHS = {
  glb: '/assets/burial/chamber/burial_chamber.glb',
  stoneAlbedo: '/assets/burial/chamber/burial_stone_albedo.png',
  stoneNormal: '/assets/burial/chamber/burial_stone_normal.png',
  stoneOrm: '/assets/burial/chamber/burial_stone_orm.png',
  lightFires: '/assets/burial/chamber/burial_light_fires.png',
} as const;

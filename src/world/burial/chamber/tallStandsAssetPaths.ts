/**
 * Active asset path manifest for the Blender-built Burial Chamber four tall
 * bronze brazier stands (`burial.tall-stands`). Loaded at runtime by
 * `loader.ts` from `/assets/burial/chamber/` and tracked by Rule 56
 * (`validateBuiltParts`).
 */
export const BURIAL_TALL_STANDS_ASSET_PATHS = {
  glb: '/assets/burial/chamber/burial_chamber.glb',
  bronzeAlbedo: '/assets/burial/chamber/burial_bronze_albedo.png',
  bronzeNormal: '/assets/burial/chamber/burial_bronze_normal.png',
  bronzeOrm: '/assets/burial/chamber/burial_bronze_orm.png',
  lightFires: '/assets/burial/chamber/burial_light_fires.png',
} as const;

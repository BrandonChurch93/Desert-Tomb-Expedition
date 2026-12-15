/**
 * Active asset path manifest for the Blender-built Burial Chamber sarcophagus
 * box (`burial.sarcophagus-box`). Loaded at runtime by `loader.ts` from
 * `/assets/burial/chamber/` and tracked by Rule 56 (`validateBuiltParts`).
 */
export const BURIAL_SARCOPHAGUS_BASE_ASSET_PATHS = {
  glb: '/assets/burial/chamber/burial_sarcophagus_base.glb',
  graniteAlbedo: '/assets/burial/chamber/burial_granite_albedo.png',
  graniteNormal: '/assets/burial/chamber/burial_granite_normal.png',
  graniteOrm: '/assets/burial/chamber/burial_granite_orm.png',
  lightFires: '/assets/burial/chamber/burial_light_fires.png',
} as const;

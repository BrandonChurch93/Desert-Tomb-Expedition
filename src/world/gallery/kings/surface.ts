/**
 * Gallery kings: surface calibration shared by all eight king figures.
 *
 * The shared gold relief scale (`galleryLighting.goldNormalScale` in config/look.json) is set low
 * for the pillars' smooth gold shafts. The kings carry carved faces, collars, belts and a hammered
 * surface in their own maps (pipeline/kings/polish_maps.py), so they multiply that scale here and
 * leave the shared number alone.
 */
import type * as THREE from 'three';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';

/** Kings-only multiplier on the shared gold relief scale. */
export const KING_NORMAL_SCALE_MULTIPLIER = 1.7;

/** Relief scale applied to every king material. */
export const KING_NORMAL_SCALE =
  GALLERY_LIGHTING_CONFIG.goldNormalScale * KING_NORMAL_SCALE_MULTIPLIER;

/**
 * Satin antique gold (fault gallery-8: "dark, hyper-glossy lacquered bronze with harsh black reflections").
 *
 * The kings' maps mark the gold as almost pure metal, so nearly all they show is the mirror of their own
 * capture; in a hall that is dark between the fires that mirror is mostly black. These numbers move the gold
 * toward a satin, patinated leaf: part of the surface answers the baked firelight as body colour, the mirror is
 * blurred by a roughness floor, and what the blurred mirror would gather from the lit surround fills its dark
 * parts. No constant light and no emissive is added: every term is scaled by the baked fire sheets.
 */
export const KING_SATIN = {
  /** Multiplier on the map's metalness: the rest of the surface takes the firelight as warm body colour. */
  metalness: 0.68,
  /** Lowest roughness anywhere on a king (the maps go down to about 0.24). */
  roughnessFloor: 0.36,
  /** Share of the mirror replaced by the baked firelight at that point (fills the black mirror blobs). */
  mirrorFill: 0.45,
  /** Baked irradiance to mirror radiance for that fill (about 1/pi). */
  mirrorFillGain: 0.32,
  /** Warm tint on the body colour, linear RGB. */
  warmTint: [1.06, 0.95, 0.76] as const,
  /** Soft knee: outgoing light is untouched below `kneeStart` and rolls off toward `kneeCeiling` (linear, before the grade). */
  kneeStart: 0.30,
  kneeCeiling: 0.70,
} as const;

/**
 * Chains the satin-gold terms onto a king material that already carries the gallery fire light patch
 * (`applyGalleryFireLight` must have been called first: this reads its `galleryLight` and `uGalleryGain`).
 */
export function applyKingSatinGold(material: THREE.MeshStandardMaterial): void {
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.() ?? material.type;
  material.customProgramCacheKey = () => `${prevKey}_king_satin_v2`;
  material.userData.kingSatin = KING_SATIN;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile.call(material, shader, renderer);
    const t = KING_SATIN.warmTint;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor *= ${KING_SATIN.metalness.toFixed(3)};
        diffuseColor.rgb *= vec3( ${t[0].toFixed(3)}, ${t[1].toFixed(3)}, ${t[2].toFixed(3)} );`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = max( roughnessFactor, ${KING_SATIN.roughnessFloor.toFixed(3)} );`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          // a king beside a lit torch: all three channels scaled alike, so the gold rolls off as gold, not to pale yellow
          float kingMax = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
          float kingSpan = ${(KING_SATIN.kneeCeiling - KING_SATIN.kneeStart).toFixed(3)};
          float kingOver = max( kingMax - ${KING_SATIN.kneeStart.toFixed(3)}, 0.0 );
          float kingNew = kingMax - kingOver + kingSpan * ( 1.0 - exp( -kingOver / kingSpan ) );
          outgoingLight *= kingNew / max( kingMax, 1e-4 );
        }
        #include <opaque_fragment>`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `radiance = mix( radiance, galleryLight * uGalleryGain * ${KING_SATIN.mirrorFillGain.toFixed(3)}, ${KING_SATIN.mirrorFill.toFixed(3)} );
        #include <lights_fragment_end>`,
      );
  };
  material.needsUpdate = true;
}

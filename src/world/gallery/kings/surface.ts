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
 * Burnished antique gold (faults gallery-8 and gallery-8-r4).
 *
 * Round 3 went too far toward satin: metalness x0.68, a roughness floor of 0.36 and a heavy mirror fill left
 * the Bay 1 kings matte orange-tan and washed the king beside the Bay 2 torch out to pale cream. These numbers
 * give the metal back (its gleam and its dark-to-bright contrast) and keep only as much fill as stops the
 * mirror of the dark hall from going pure black. No constant light and no emissive is added: the fill is
 * scaled by the baked fire sheets and everything else scales light that is already there.
 */
export const KING_SATIN = {
  /** Multiplier on the map's metalness. */
  metalness: 0.86,
  /** Lowest roughness anywhere on a king's gold (the maps go down to about 0.24). */
  roughnessFloor: 0.26,
  /** Share of the mirror replaced by the baked firelight at that point (fills the black mirror blobs). */
  mirrorFill: 0.2,
  /** Baked irradiance to mirror radiance for that fill (about 1/pi). */
  mirrorFillGain: 0.32,
  /**
   * Tint on the gold only (weighted by the map's metalness), linear RGB. Round 4 measured the Bay 1 gold at about
   * [132,52,9] where S08 shows [154,101,65]: too orange. The torchlight is itself orange, so the gold's own colour
   * is pulled toward antique yellow-gold-bronze (green up, blue up, red a little down).
   */
  warmTint: [0.92, 1.28, 2.2] as const,
  /** Soft knee: outgoing light is untouched below `kneeStart` and rolls off toward `kneeCeiling` (linear, before the grade). */
  kneeStart: 0.36,
  kneeCeiling: 0.92,
} as const;

/** Per-king balance on top of the shared numbers. */
export interface KingSurfaceTune {
  /** Scale on the king's outgoing light, before the knee (a king that stands right beside a lit torch). */
  readonly exposure: number;
  /** Saturation of the painted, non-metal parts (enamel, scales, robes): 1 leaves the map as it is. */
  readonly enamelSaturation: number;
  /** Brightness of the painted, non-metal parts: below 1 deepens them. */
  readonly enamelGain: number;
  /** Highest roughness of the painted parts: lower gives the enamel a gloss that takes the torch's rim. */
  readonly enamelRoughnessCap: number;
  /**
   * Local contrast of the king's outgoing light about the knee's start: 1 leaves it alone, above 1 darkens the
   * hollows and lifts the gleams (all three channels alike, so the colour holds).
   */
  readonly contrast: number;
}

export const KING_TUNE_DEFAULT: KingSurfaceTune = {
  exposure: 1,
  enamelSaturation: 1.2,
  enamelGain: 0.9,
  enamelRoughnessCap: 0.5,
  contrast: 1,
};

/**
 * Balance by place in the hall (`left_2` is the turret-crowned king beside the Bay 2 torch, the lead's King 2;
 * `right_3` is the king in the starry blue robe, the lead's King 6).
 */
export const KING_TUNE_BY_SLOT: Readonly<Record<string, KingSurfaceTune>> = {
  // round 5: bolder blue zigzag (more saturation, more gain) and more contrast in the hammered gold
  left_2: { exposure: 0.36, enamelSaturation: 2.2, enamelGain: 1.25, enamelRoughnessCap: 0.3, contrast: 1.45 },
  // round 5: deeper, glossier indigo-cobalt robe
  right_3: { exposure: 1, enamelSaturation: 2.4, enamelGain: 0.4, enamelRoughnessCap: 0.2, contrast: 1.15 },
};

export function kingTuneForSlot(slot: string | undefined): KingSurfaceTune {
  return (slot && KING_TUNE_BY_SLOT[slot]) || KING_TUNE_DEFAULT;
}

/**
 * Chains the burnished-gold terms onto a king material that already carries the gallery fire light patch
 * (`applyGalleryFireLight` must have been called first: this reads its `galleryLight` and `uGalleryGain`).
 */
export function applyKingSatinGold(
  material: THREE.MeshStandardMaterial,
  tune: KingSurfaceTune = KING_TUNE_DEFAULT,
): void {
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.() ?? material.type;
  const tuneKey = [tune.exposure, tune.enamelSaturation, tune.enamelGain, tune.enamelRoughnessCap, tune.contrast].join('_');
  material.customProgramCacheKey = () => `${prevKey}_king_gold_v3_${tuneKey}_r5`;
  material.userData.kingSatin = KING_SATIN;
  material.userData.kingTune = tune;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile.call(material, shader, renderer);
    const t = KING_SATIN.warmTint;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        {
          float kingPaint = 1.0 - metalnessFactor;
          float kingLuma = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
          vec3 kingEnamel = max( vec3( 0.0 ), mix( vec3( kingLuma ), diffuseColor.rgb, ${tune.enamelSaturation.toFixed(3)} ) ) * ${tune.enamelGain.toFixed(3)};
          vec3 kingGold = diffuseColor.rgb * vec3( ${t[0].toFixed(3)}, ${t[1].toFixed(3)}, ${t[2].toFixed(3)} );
          diffuseColor.rgb = mix( kingGold, kingEnamel, kingPaint );
          roughnessFactor = max( roughnessFactor, ${KING_SATIN.roughnessFloor.toFixed(3)} );
          roughnessFactor = mix( roughnessFactor, min( roughnessFactor, ${tune.enamelRoughnessCap.toFixed(3)} ), kingPaint );
        }
        metalnessFactor *= ${KING_SATIN.metalness.toFixed(3)};`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          // all three channels scaled alike, so the gold rolls off as gold, not to pale yellow
          outgoingLight *= ${tune.exposure.toFixed(3)};
          float kingMax = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
          outgoingLight *= pow( max( kingMax, 1e-4 ) / ${KING_SATIN.kneeStart.toFixed(3)}, ${(tune.contrast - 1).toFixed(3)} );
          kingMax = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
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

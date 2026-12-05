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
  // round 8: raised from 0.26 (waxy hotspots on the broad gold skin)
  roughnessFloor: 0.31,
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
  // round 6: lower ceiling. Above about 0.6 the film grade bleaches bright gold to chalky cream.
  kneeStart: 0.25,
  kneeCeiling: 0.58,
  /**
   * Patina (fault round 6: smooth brassy-plastic gold). The occlusion channel of the king's own map marks its
   * cavities: there the gold's colour drops to `cavityFloor` of itself and its roughness rises by up to
   * `cavityRoughness`, so creases read dark and dull against burnished high ground.
   */
  // round 7: deeper dark-bronze creases (0.48-0.52 asked), duller in the valleys
  cavityFloor: 0.5,
  cavityRoughness: 0.3,
  /** Gain on the gold's colour on the high ground (no cavity), so ridges take the torch's gleam. */
  ridgeGain: 1.08,
  /**
   * Hammered patina breakup: fine grain in the map's own UV space (cells per UV unit, coarse and fine). It moves
   * the gold's roughness by +-`grainRoughness` and its colour by +-`grainColour`. No light is added.
   */
  grainCells: [240, 900] as const,
  grainRoughness: 0.07,
  grainColour: 0.07,
  /** Saturation of the king's outgoing light (1 leaves it): pulls the orange brass cast toward antique gold. */
  outSaturation: 0.9,
  /** Lift of blue-dominant paint against the orange torchlight (lapis enamel), linear RGB, at a tune's `blueLift` 1. */
  lapisLift: [0.55, 1.0, 2.8] as const,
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
  /** Share of `KING_SATIN.lapisLift` given to blue-dominant paint, 0..1. */
  readonly blueLift: number;
  /**
   * This king's own tint for blue- or purple-dominant paint in place of `KING_SATIN.lapisLift` (linear RGB): below 1
   * in red pulls a purple toward indigo, below 1 overall deepens it.
   */
  readonly blueTint?: readonly [number, number, number];
  /** Per-king multiplier on `KING_SATIN.outSaturation` (a king the bright torch washes toward beige). */
  readonly saturation: number;
  /**
   * This king's own finish in place of the shared `KING_SATIN` numbers of the same names (round 18: the front left
   * statue's polished gold). The gold's colour (`warmTint`) is not among them: it stays the one gold for all kings.
   * Absent, the shared numbers hold and the shader's text and its cache key are what they were.
   */
  readonly finish?: KingFinish;
}

/** The numbers of `KING_SATIN` a king may hold for itself (see `KingSurfaceTune.finish`). */
export interface KingFinish {
  readonly metalness?: number;
  readonly roughnessFloor?: number;
  readonly mirrorFill?: number;
  readonly kneeStart?: number;
  readonly kneeCeiling?: number;
  readonly cavityFloor?: number;
  readonly cavityRoughness?: number;
  readonly ridgeGain?: number;
  readonly grainRoughness?: number;
  readonly grainColour?: number;
  /**
   * Share of the slot's `contrast` that the painted, non-metal parts take, 0..1 (round 19: 0 holds the contrast to the
   * gold alone, so paint in weak light does not fall toward black). Absent, gold and paint take it alike, as before.
   */
  readonly paintContrast?: number;
}

export const KING_TUNE_DEFAULT: KingSurfaceTune = {
  exposure: 1,
  enamelSaturation: 1.2,
  enamelGain: 0.9,
  enamelRoughnessCap: 0.5,
  contrast: 1,
  blueLift: 0.5,
  saturation: 1,
};

/**
 * Balance by place in the hall (`left_2` is the turret-crowned king beside the Bay 2 torch, the lead's King 2;
 * `right_3` is the king in the starry blue robe, the lead's King 6).
 */
export const KING_TUNE_BY_SLOT: Readonly<Record<string, KingSurfaceTune>> = {
  // round 5: bolder blue zigzag (more saturation, more gain) and more contrast in the hammered gold
  left_2: { exposure: 0.36, enamelSaturation: 2.2, enamelGain: 1.25, enamelRoughnessCap: 0.3, contrast: 1.45, blueLift: 1, saturation: 1.4 },
  // round 6: the leaning sunburst king was baked at its old pose beside the pillar-3 torch and blew out pale
  left_3: { exposure: 0.42, enamelSaturation: 1.4, enamelGain: 0.85, enamelRoughnessCap: 0.45, contrast: 1.3, blueLift: 0.5, saturation: 1.25 },
  // round 5: deeper, glossier indigo-cobalt robe
  // round 6: balance down so the head and collar hold as gold instead of pale cream
  right_3: { exposure: 0.48, enamelSaturation: 2.4, enamelGain: 0.4, enamelRoughnessCap: 0.2, contrast: 1.25, blueLift: 0.7, saturation: 1.2 },
  // King 1 round 18 (the front left statue, beside T-D's first figure: satin, evenly orange, no bright highlight): polished
  // gold. A lower roughness floor and no grain give the highlights their edge; more contrast about a higher knee, with a
  // far higher ceiling, lets the highlights stand bright over dark reflections; the colour is the shared gold's.
  // Read at the close view (brightest / darkest tenth, L*): face 86.6 / 25.6 against T-D's 87.2 / 28.0.
  // Round 19 (T-D: polished but soft, broad warm highlights; the robe's blue was near black): the contrast is held to
  // the gold alone (`paintContrast: 0`), the floor of roughness and the baked light's share in the mirror are raised,
  // and the enamel's gain brings the robe's blue to T-D's median from the front.
  left_1: {
    exposure: 0.94,
    enamelSaturation: 0.8,
    enamelGain: 1.98,
    enamelRoughnessCap: 0.5,
    contrast: 1.75,
    blueLift: 0.5,
    saturation: 1,
    finish: { roughnessFloor: 0.32, mirrorFill: 0.68, kneeStart: 0.33, kneeCeiling: 2.6, cavityFloor: 0.6, grainRoughness: 0.02, grainColour: 0.02, paintContrast: 0 },
  },
};

/**
 * Round 8: the ram-horned king, second on the right, wore a flat neon-purple beard. Its blue-dominant paint is
 * pulled to a deep aged lapis-indigo (red and green cut, no extra blue), dimmer and less saturated.
 */
const KING_TUNE_RIGHT_2: KingSurfaceTune = {
  exposure: 1,
  enamelSaturation: 1.0,
  enamelGain: 0.55,
  enamelRoughnessCap: 0.5,
  contrast: 1,
  blueLift: 1,
  blueTint: [0.28, 0.55, 0.8],
  saturation: 1,
};

export function kingTuneForSlot(slot: string | undefined): KingSurfaceTune {
  if (slot === 'right_2') return KING_TUNE_RIGHT_2;
  return (slot && KING_TUNE_BY_SLOT[slot]) || KING_TUNE_DEFAULT;
}

/**
 * Chains the burnished-gold terms onto a king material that already carries the gallery fire light patch
 * (`applyGalleryFireLight` must have been called first: this reads its `galleryLight` and `uGalleryGain`).
 */
export function applyKingSatinGold(
  material: THREE.MeshStandardMaterial,
  // King 1 round 18: the front left statue is the one king drawn without a slot (`bay1/loader.ts` passes no tune), so
  // no tune means its own; every other king's tune is passed by its slot, as before.
  tune: KingSurfaceTune = kingTuneForSlot('left_1'),
): void {
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.() ?? material.type;
  const tuneKey = [tune.exposure, tune.enamelSaturation, tune.enamelGain, tune.enamelRoughnessCap, tune.contrast, tune.blueLift, tune.saturation, ...(tune.blueTint ?? []), ...(tune.finish ? Object.entries(tune.finish).flat() : [])].join('_');
  const satin = tune.finish ? { ...KING_SATIN, ...tune.finish } : KING_SATIN;
  // King 1 round 19: only a finish that names `paintContrast` adds these lines; without it the text is what it was
  const pc = tune.finish?.paintContrast;
  const pcDecl = pc === undefined ? '' : '\n        float kingPaintOut = 0.0;';
  const pcSet = pc === undefined ? '' : '\n          kingPaintOut = kingPaint;';
  const contrastExp = pc === undefined ? (tune.contrast - 1).toFixed(3) : `${(tune.contrast - 1).toFixed(3)} * mix( 1.0, ${pc.toFixed(3)}, kingPaintOut )`;
  material.customProgramCacheKey = () => `${prevKey}_king_gold_v3_${tuneKey}_r8`;
  material.userData.kingSatin = satin;
  material.userData.kingTune = tune;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile.call(material, shader, renderer);
    const t = KING_SATIN.warmTint;
    const lp = tune.blueTint ?? KING_SATIN.lapisLift;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>${pcDecl}
        #ifdef USE_METALNESSMAP
          float kingCavity = 1.0 - smoothstep( 0.05, 0.6, texelMetalness.r );
          vec2 kingCellA = floor( vMetalnessMapUv * ${KING_SATIN.grainCells[0].toFixed(1)} );
          vec2 kingCellB = floor( vMetalnessMapUv * ${KING_SATIN.grainCells[1].toFixed(1)} );
          float kingGrain = 0.6 * fract( sin( dot( kingCellA, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 )
            + 0.4 * fract( sin( dot( kingCellB, vec2( 39.3468, 11.135 ) ) ) * 24634.6345 ) - 0.5;
        #else
          float kingCavity = 0.0;
          float kingGrain = 0.0;
        #endif
        {
          float kingPaint = 1.0 - metalnessFactor;
          float kingLuma = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
          vec3 kingEnamel = max( vec3( 0.0 ), mix( vec3( kingLuma ), diffuseColor.rgb, ${tune.enamelSaturation.toFixed(3)} ) ) * ${tune.enamelGain.toFixed(3)};
          float kingBlueRaw = smoothstep( 0.0, 0.12, diffuseColor.b - 0.9 * max( diffuseColor.r, diffuseColor.g ) );
          float kingBlue = kingBlueRaw * ${tune.blueLift.toFixed(3)};
          // blue or purple is never gold: it takes the paint path whatever the map's metalness says
          kingPaint = max( kingPaint, kingBlueRaw );
          kingEnamel = mix( kingEnamel, kingEnamel * vec3( ${lp[0].toFixed(3)}, ${lp[1].toFixed(3)}, ${lp[2].toFixed(3)} ), kingBlue );
          vec3 kingGold = diffuseColor.rgb * vec3( ${t[0].toFixed(3)}, ${t[1].toFixed(3)}, ${t[2].toFixed(3)} );
          kingGold *= mix( ${satin.ridgeGain.toFixed(3)}, ${satin.cavityFloor.toFixed(3)}, kingCavity ) * ( 1.0 + ${(satin.grainColour * 2).toFixed(3)} * kingGrain );
          roughnessFactor = clamp( roughnessFactor + ${satin.cavityRoughness.toFixed(3)} * kingCavity + ${(satin.grainRoughness * 2).toFixed(3)} * kingGrain * ( 1.0 - kingPaint ), 0.0, 1.0 );
          diffuseColor.rgb = mix( kingGold, kingEnamel, kingPaint );
          roughnessFactor = max( roughnessFactor, ${satin.roughnessFloor.toFixed(3)} );
          roughnessFactor = mix( roughnessFactor, min( roughnessFactor, ${tune.enamelRoughnessCap.toFixed(3)} ), kingPaint );${pcSet}
        }
        metalnessFactor *= ${satin.metalness.toFixed(3)};`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          // all three channels scaled alike, so the gold rolls off as gold, not to pale yellow
          float kingLuma2 = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) );
          outgoingLight = mix( vec3( kingLuma2 ), outgoingLight, ${(KING_SATIN.outSaturation * tune.saturation).toFixed(3)} );
          outgoingLight = max( outgoingLight, vec3( 0.0 ) );
          outgoingLight *= ${tune.exposure.toFixed(3)};
          float kingMax = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
          outgoingLight *= pow( max( kingMax, 1e-4 ) / ${satin.kneeStart.toFixed(3)}, ${contrastExp} );
          kingMax = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
          float kingSpan = ${(satin.kneeCeiling - satin.kneeStart).toFixed(3)};
          float kingOver = max( kingMax - ${satin.kneeStart.toFixed(3)}, 0.0 );
          float kingNew = kingMax - kingOver + kingSpan * ( 1.0 - exp( -kingOver / kingSpan ) );
          outgoingLight *= kingNew / max( kingMax, 1e-4 );
        }
        #include <opaque_fragment>`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `radiance = mix( radiance, galleryLight * uGalleryGain * ${KING_SATIN.mirrorFillGain.toFixed(3)}, ${satin.mirrorFill.toFixed(3)} );
        #include <lights_fragment_end>`,
      );
  };
  material.needsUpdate = true;
}

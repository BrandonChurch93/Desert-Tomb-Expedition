// Unified lighting for Area 7 (The gallery of kings): every loader (architecture, bay1, kings) calls this module.
//
// Five rules (lead decision, Dec 3, 2026; kit/03-METHOD.md & kit/04-LOOK.md):
// 1. Each torch's light is baked once, linear, on its own sheet (UV1), and added when that torch is lit.
// 2. Gold and glazed stone reflect a capture of the room as it is lit at that tick, with the lit flames in it.
//    At the film tier, each gold hero near the view gets a capture taken where it stands if frame time allows;
//    otherwise the zone capture is used.
// 3. Zero constant floor term in any shader (no fill group; nothing glows by itself except fire).
// 4. Live lights only for the carried torch (full diffuse+specular) and for lit fixed torches' specular glints.
// 5. Flame colour and all gains live in config/look.json (look.file); each bake's own lamp colour is divided out
//    by channel weights read from its JSON metadata.

import * as THREE from 'three';
import lookConfig from '../../../config/look.json';

export interface GalleryLightingConfig {
  readonly flameColorLinear: readonly [number, number, number];
  readonly gain: number;
  readonly glow: number;
  readonly goldGlowScale: number;
  readonly envKnee: number;
  readonly mirror: number;
  readonly goldMirror: number;
  readonly goldFirePointHdr: number;
  readonly goldNormalScale: number;
  readonly pillarNormalScale: number;
  readonly cobwebOpacity: number;
  readonly cobwebLift: number;
  readonly pillarSootOpacity: number;
  readonly torchLightCap: number;
  readonly torchLiveStrength: number;
  readonly torchLiveSpecularScale: number;
  readonly stoneLiveSpecularScale: number;
  readonly stoneEnvScale: number;
  readonly torchLiveDistanceM: number;
  readonly torchLiveDecay: number;
  readonly zoneMirrorAt: readonly [number, number, number];
  readonly filmPerGoldCapture: boolean;
  readonly filmPerGoldCaptureNearM: number;
  readonly filmPerGoldCaptureSize: number;
  readonly filmPerGoldCaptureMaxFrameMs: number;
}

const rawGalleryLighting =
  ((lookConfig as unknown as { galleryLighting?: Partial<GalleryLightingConfig> }).galleryLighting) ?? {};

/** Gallery lighting parameters loaded from config/look.json (look.file). */
export const GALLERY_LIGHTING_CONFIG: GalleryLightingConfig = {
  flameColorLinear: rawGalleryLighting.flameColorLinear ?? [1.0, 0.56, 0.24],
  gain: rawGalleryLighting.gain ?? 1.22,
  glow: rawGalleryLighting.glow ?? 0.16,
  goldGlowScale: rawGalleryLighting.goldGlowScale ?? 0.0,
  envKnee: rawGalleryLighting.envKnee ?? 0.95,
  mirror: rawGalleryLighting.mirror ?? 1.15,
  goldMirror: rawGalleryLighting.goldMirror ?? 1.45,
  goldFirePointHdr: rawGalleryLighting.goldFirePointHdr ?? 7.5,
  goldNormalScale: rawGalleryLighting.goldNormalScale ?? 0.35,
  pillarNormalScale: rawGalleryLighting.pillarNormalScale ?? 0.45,
  cobwebOpacity: rawGalleryLighting.cobwebOpacity ?? 0.85,
  cobwebLift: rawGalleryLighting.cobwebLift ?? 2.1,
  pillarSootOpacity: rawGalleryLighting.pillarSootOpacity ?? 0.08,
  torchLightCap: rawGalleryLighting.torchLightCap ?? 4.5,
  torchLiveStrength: rawGalleryLighting.torchLiveStrength ?? 3.2,
  torchLiveSpecularScale: rawGalleryLighting.torchLiveSpecularScale ?? 0.22,
  stoneLiveSpecularScale:
    rawGalleryLighting.stoneLiveSpecularScale ?? (rawGalleryLighting.torchLiveSpecularScale ?? 0.22) * 0.10,
  stoneEnvScale: rawGalleryLighting.stoneEnvScale ?? 0.04,
  torchLiveDistanceM: rawGalleryLighting.torchLiveDistanceM ?? 14.5,
  torchLiveDecay: rawGalleryLighting.torchLiveDecay ?? 1.65,
  zoneMirrorAt: rawGalleryLighting.zoneMirrorAt ?? [0.0, -1.85, -80.85],
  filmPerGoldCapture: rawGalleryLighting.filmPerGoldCapture ?? true,
  filmPerGoldCaptureNearM: rawGalleryLighting.filmPerGoldCaptureNearM ?? 14.0,
  filmPerGoldCaptureSize: rawGalleryLighting.filmPerGoldCaptureSize ?? 128,
  filmPerGoldCaptureMaxFrameMs: rawGalleryLighting.filmPerGoldCaptureMaxFrameMs ?? 120,
};

/**
 * Round 17: the firelight the torches throw on the hall, lifted as one (stills measured about a fifth too dark
 * beside both references). It scales the torches' own light on every surface alike; look.file's gain is untouched.
 */
export const GALLERY_TORCH_LIFT = 1.28;

/** Sentinel cap that leaves linear baked light uncapped. */
export const GALLERY_NO_LIGHT_CAP = 1e6;

/**
 * Computes per-channel tint weights that divide out a bake's own lamp RGB
 * and apply the target flame colour from config/look.json.
 */
export function computeBakeTint(
  targetFlameLinear: readonly [number, number, number] = GALLERY_LIGHTING_CONFIG.flameColorLinear,
  bakeLampColor: readonly [number, number, number] = [1.0, 0.6, 0.27],
): THREE.Vector3 {
  const r = bakeLampColor[0] > 1e-4 ? targetFlameLinear[0] / bakeLampColor[0] : 1.0;
  const g = bakeLampColor[1] > 1e-4 ? targetFlameLinear[1] / bakeLampColor[1] : 1.0;
  const b = bakeLampColor[2] > 1e-4 ? targetFlameLinear[2] / bakeLampColor[2] : 1.0;
  return new THREE.Vector3(r, g, b);
}

export interface GalleryLightUniforms {
  /** Summed linear HalfFloat sheet (decodeRgbmPow4=false) or raw RGBM-pow4 sheet (decodeRgbmPow4=true). */
  uGalleryLight: { value: THREE.Texture | null };
  /** RGBM-pow4 range scalar (used only when decodeRgbmPow4=true). */
  uGalleryRange: { value: number };
  /** Overall multiplier (e.g. 1.0 for pre-summed sheets, flicker/lit scalar for single-sheet loaders). */
  uGalleryIntensity: { value: number };
  /** Diffuse gain from look.file. */
  uGalleryGain: { value: number };
  /** Indirect specular glow share of baked firelight from look.file. */
  uGalleryGlow: { value: number };
  /** Scale on uGalleryGlow for gold targets with per-gold local capture (0.0 avoids flat diffuse-sheet specular wash). */
  uGalleryGoldGlowScale: { value: number };
  /** Luminance knee for envMap mirroring (keeps unlit dark surfaces dark under zone capture). */
  uGalleryEnv: { value: number };
  /** 1.0 when material uses its own per-gold local CubeCamera capture (no diffuse-crushing knee), 0.0 for zone capture. */
  uGalleryLocalCapture: { value: number };
  /** Per-channel tint = look.file flameColorLinear / bakeLampColor. */
  uGalleryTint: { value: THREE.Vector3 };
  /** Fixed torch live-light distances (x, y) whose diffuse is stripped, plus optional glint scale (z). */
  uGalleryFixed: { value: THREE.Vector3 };
  /** Fixed torch live-light specular scale for non-metal stone inlays on local-capture kings. */
  uGalleryStoneSpec?: { value: number };
  /** Local-capture environment mirror scale for non-metal stone inlays on local-capture kings. */
  uGalleryStoneEnv?: { value: number };
}

export interface CreateGalleryLightUniformsOptions {
  readonly lightTex?: THREE.Texture | null;
  readonly range?: number;
  readonly intensity?: number;
  readonly bakeLampColor?: readonly [number, number, number];
  readonly lighting?: GalleryLightingConfig;
  readonly fixedLightDistances?: readonly [number, number];
  readonly secondFixedGlintScale?: number;
  readonly localCapture?: boolean;
}

/** Creates a standard GalleryLightUniforms bundle initialized from config/look.json. */
export function createGalleryLightUniforms(
  options: CreateGalleryLightUniformsOptions = {},
): GalleryLightUniforms {
  const cfg = options.lighting ?? GALLERY_LIGHTING_CONFIG;
  const fixedDist = options.fixedLightDistances ?? [cfg.torchLiveDistanceM, cfg.torchLiveDistanceM];
  return {
    uGalleryLight: { value: options.lightTex ?? null },
    uGalleryRange: { value: options.range ?? 1.0 },
    uGalleryIntensity: { value: options.intensity ?? 1.0 },
    uGalleryGain: { value: cfg.gain * GALLERY_TORCH_LIFT },
    uGalleryGlow: { value: cfg.glow },
    uGalleryGoldGlowScale: { value: cfg.goldGlowScale },
    uGalleryEnv: { value: cfg.envKnee },
    uGalleryLocalCapture: { value: options.localCapture ? 1.0 : 0.0 },
    uGalleryTint: { value: computeBakeTint(cfg.flameColorLinear, options.bakeLampColor) },
    uGalleryFixed: {
      value: new THREE.Vector3(
        fixedDist[0],
        fixedDist[1],
        options.secondFixedGlintScale ?? cfg.torchLiveSpecularScale,
      ),
    },
    uGalleryStoneSpec: { value: cfg.stoneLiveSpecularScale },
    uGalleryStoneEnv: { value: cfg.stoneEnvScale },
  };
}

export interface ApplyGalleryFireLightOptions {
  readonly uniforms: GalleryLightUniforms;
  /** Optional linear light cap preserving hue (e.g. torch body uses cfg.torchLightCap). */
  readonly maxLight?: number;
  /** True for instanced meshes carrying aLmRect (vec4) and aUvOff (vec2) attributes. */
  readonly instanced?: boolean;
  /** True when uGalleryLight is an un-summed Phase 0 RGBM-pow4 texture (decoded in-shader). */
  readonly decodeRgbmPow4?: boolean;
  /**
   * Optional local-UV1 rectangle [u0, v0, u1, v1] whose baked light is bilinearly interpolated from
   * its own four border edges on uGalleryLight (used on plinth_broken to remove the upright
   * layout-solid contact-shadow hole baked into pack_0..3 while keeping zero constant floor).
   */
  readonly inpaintUv1Rect?: readonly [number, number, number, number];
  /**
   * True on the hall's own stone: the room mirror is read only where it is used. The unified law throws the
   * mirror's diffuse share away (iblIrradiance = 0) and weights its specular share by the baked firelight, so where
   * that weight is exactly 0 (no fire lit, or a spot no fire reaches) the two mirror reads cost time and add
   * nothing. With this set, the diffuse read is left out and the specular read is skipped where its weight is 0.
   * Every pixel comes out the same; only the cost falls. Kings and bay 1 do not set it and keep their own program.
   */
  readonly mirrorOnlyWhereUsed?: boolean;
}

/**
 * Patches any MeshStandardMaterial in the Gallery of Kings to use the single unified lighting law:
 * - Reads baked torch light from UV1 (either via per-instance aLmRect or direct [0,1] UV1).
 * - Divides out the bake's lamp colour and applies look.file flame colour (uGalleryTint).
 * - Strips directDiffuse from fixed wall-torch PointLights (keeping only their specular glint);
 *   the walker's carried torch lights diffuse + specular in full.
 * - Zero constant floor term in irradiance or radiance.
 * - Mirrors the room's PMREM envMap modulated by baked firelight luminance (envKnee), with iblIrradiance = 0.
 */
export function applyGalleryFireLight(
  material: THREE.MeshStandardMaterial,
  options: ApplyGalleryFireLightOptions,
): void {
  const instanced = options.instanced ?? false;
  const decodeRgbmPow4 = options.decodeRgbmPow4 ?? false;
  const inpaintRect = options.inpaintUv1Rect;
  const cap = { value: options.maxLight ?? GALLERY_NO_LIGHT_CAP };
  const uniforms = options.uniforms;

  const inpaintEmitted = inpaintRect
    ? {
        u0: inpaintRect[0].toFixed(4),
        v0: inpaintRect[1].toFixed(4),
        u1: inpaintRect[2].toFixed(4),
        v1: inpaintRect[3].toFixed(4),
        du: (inpaintRect[2] - inpaintRect[0]).toFixed(4),
        dv: (inpaintRect[3] - inpaintRect[1]).toFixed(4),
      }
    : null;
  const inpaintKey =
    instanced && inpaintEmitted
      ? decodeRgbmPow4
        ? 'inp_var'
        : `inp_${inpaintEmitted.u0}_${inpaintEmitted.v0}_${inpaintEmitted.u1}_${inpaintEmitted.v1}_${inpaintEmitted.du}_${inpaintEmitted.dv}`
      : 'std';
  const mirrorOnlyWhereUsed = options.mirrorOnlyWhereUsed ?? false;
  const cacheKey = `gallery_fire_light_v2_${instanced ? 'inst' : 'single'}_${decodeRgbmPow4 ? 'rgbm' : 'lin'}_${inpaintKey}${mirrorOnlyWhereUsed ? '_lean' : ''}`;
  material.customProgramCacheKey = () => cacheKey;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGalleryMax = cap;
    shader.uniforms.uGalleryLight = uniforms.uGalleryLight;
    shader.uniforms.uGalleryRange = uniforms.uGalleryRange;
    shader.uniforms.uGalleryIntensity = uniforms.uGalleryIntensity;
    shader.uniforms.uGalleryGain = uniforms.uGalleryGain;
    shader.uniforms.uGalleryGlow = uniforms.uGalleryGlow;
    shader.uniforms.uGalleryGoldGlowScale = uniforms.uGalleryGoldGlowScale;
    shader.uniforms.uGalleryEnv = uniforms.uGalleryEnv;
    shader.uniforms.uGalleryLocalCapture = uniforms.uGalleryLocalCapture;
    shader.uniforms.uGalleryTint = uniforms.uGalleryTint;
    shader.uniforms.uGalleryFixed = uniforms.uGalleryFixed;
    shader.uniforms.uGalleryStoneSpec =
      uniforms.uGalleryStoneSpec ?? { value: GALLERY_LIGHTING_CONFIG.stoneLiveSpecularScale };
    shader.uniforms.uGalleryStoneEnv =
      uniforms.uGalleryStoneEnv ?? { value: GALLERY_LIGHTING_CONFIG.stoneEnvScale };

    if (instanced) {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute vec2 uv1;
          attribute vec4 aLmRect;
          attribute vec2 aUvOff;
          varying vec2 vGalleryLmUv;${inpaintRect ? '\n          varying vec2 vGalleryRawUv1;\n          varying vec4 vGalleryLmRect;' : ''}`,
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
          #ifdef USE_MAP
            vMapUv += aUvOff;
          #endif
          #ifdef USE_NORMALMAP
            vNormalMapUv += aUvOff;
          #endif
          #ifdef USE_AOMAP
            vAoMapUv += aUvOff;
          #endif
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv += aUvOff;
          #endif
          #ifdef USE_METALNESSMAP
            vMetalnessMapUv += aUvOff;
          #endif
          vGalleryLmUv = vec2(aLmRect.x + uv1.x * aLmRect.z, 1.0 - (aLmRect.y + (1.0 - uv1.y) * aLmRect.w));${inpaintRect ? '\n          vGalleryRawUv1 = uv1;\n          vGalleryLmRect = aLmRect;' : ''}`,
        );
    } else {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute vec2 uv1;
          varying vec2 vGalleryLmUv;`,
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
          vGalleryLmUv = uv1;`,
        );
    }

    const begin = THREE.ShaderChunk.lights_fragment_begin
      .replace(
        'PointLight pointLight;',
        `PointLight pointLight;
        vec3 galleryPrevDiffuse;
        vec3 galleryPrevSpecular;`,
      )
      .replace(
        /(getPointLightInfo\( pointLight, geometryPosition, directLight \);[\s\S]*?)(RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)/,
        `$1galleryPrevDiffuse = reflectedLight.directDiffuse;
        galleryPrevSpecular = reflectedLight.directSpecular;
        $2
        if ( abs( pointLight.distance - uGalleryFixed.x ) < 0.001 || abs( pointLight.distance - uGalleryFixed.y ) < 0.001 ) {
          reflectedLight.directDiffuse = galleryPrevDiffuse;
          float gallerySpecScale = mix( uGalleryFixed.z, mix( uGalleryStoneSpec, uGalleryFixed.z, metalnessFactor ), uGalleryLocalCapture );
          reflectedLight.directSpecular = galleryPrevSpecular + ( reflectedLight.directSpecular - galleryPrevSpecular ) * gallerySpecScale;
        }`,
      );

    const inpaintBlock =
      instanced && inpaintEmitted && !decodeRgbmPow4
        ? `
        if ( vGalleryRawUv1.x >= ${inpaintEmitted.u0} && vGalleryRawUv1.x <= ${inpaintEmitted.u1} && vGalleryRawUv1.y >= ${inpaintEmitted.v0} && vGalleryRawUv1.y <= ${inpaintEmitted.v1} ) {
          float iu = clamp( ( vGalleryRawUv1.x - ${inpaintEmitted.u0} ) / ${inpaintEmitted.du}, 0.0, 1.0 );
          float iv = clamp( ( vGalleryRawUv1.y - ${inpaintEmitted.v0} ) / ${inpaintEmitted.dv}, 0.0, 1.0 );
          vec2 uvL = vec2( vGalleryLmRect.x + ${inpaintEmitted.u0} * vGalleryLmRect.z, vGalleryLmUv.y );
          vec2 uvR = vec2( vGalleryLmRect.x + ${inpaintEmitted.u1} * vGalleryLmRect.z, vGalleryLmUv.y );
          vec2 uvT = vec2( vGalleryLmUv.x, 1.0 - ( vGalleryLmRect.y + ( 1.0 - ${inpaintEmitted.v0} ) * vGalleryLmRect.w ) );
          vec2 uvB = vec2( vGalleryLmUv.x, 1.0 - ( vGalleryLmRect.y + ( 1.0 - ${inpaintEmitted.v1} ) * vGalleryLmRect.w ) );
          vec3 sH = mix( texture2D( uGalleryLight, uvL ).rgb, texture2D( uGalleryLight, uvR ).rgb, iu );
          vec3 sV = mix( texture2D( uGalleryLight, uvT ).rgb, texture2D( uGalleryLight, uvB ).rgb, iv );
          galleryLight = 0.5 * ( sH + sV ) * uGalleryTint * uGalleryIntensity;
        }`
        : '';

    const sampleBlock = decodeRgbmPow4
      ? `vec4 galleryRaw = texture2D( uGalleryLight, vGalleryLmUv );
        float galleryA2 = galleryRaw.a * galleryRaw.a;
        vec3 galleryLight = galleryRaw.rgb * ( galleryA2 * galleryA2 * uGalleryRange ) * uGalleryTint * uGalleryIntensity;`
      : `vec3 galleryLight = texture2D( uGalleryLight, vGalleryLmUv ).rgb * uGalleryTint * uGalleryIntensity;${inpaintBlock}`;

    // The stock chunk with the mirror's diffuse read left out (its result is thrown away below) and its specular read
    // behind the weight it is multiplied by. If three ever words these lines differently the chunk is used as it is.
    const leanMaps = THREE.ShaderChunk.lights_fragment_maps
      .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
      .replace(
        'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );',
        'if ( galleryEnvWeight > 0.0 ) { radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ); }',
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uGalleryLight;
        uniform float uGalleryRange;
        uniform float uGalleryIntensity;
        uniform float uGalleryGain;
        uniform float uGalleryGlow;
        uniform float uGalleryGoldGlowScale;
        uniform float uGalleryEnv;
        uniform float uGalleryLocalCapture;
        uniform vec3 uGalleryTint;
        uniform vec3 uGalleryFixed;
        uniform float uGalleryStoneSpec;
        uniform float uGalleryStoneEnv;
        uniform float uGalleryMax;
        varying vec2 vGalleryLmUv;${instanced && inpaintRect ? '\n        varying vec2 vGalleryRawUv1;\n        varying vec4 vGalleryLmRect;' : ''}`,
      )
      .replace('#include <lights_fragment_begin>', begin)
      .replace(
        '#include <lights_fragment_maps>',
        mirrorOnlyWhereUsed
          ? `${sampleBlock}
        galleryLight *= min( 1.0, uGalleryMax / max( max( galleryLight.r, max( galleryLight.g, galleryLight.b ) ), 1e-4 ) );
        float galleryLum = dot( galleryLight, vec3( 0.3, 0.5, 0.2 ) );
        float galleryEnvWeight = mix( galleryLum / ( galleryLum + uGalleryEnv ), 1.0, uGalleryLocalCapture );
        ${leanMaps}
        // Room capture (envMap) is mirrored only; its diffuse light is already in the baked fire sheets. Zero constant floor.
        iblIrradiance = vec3( 0.0 );
        irradiance += galleryLight * uGalleryGain;
        float galleryGlowScale = mix( 1.0 - metalnessFactor * 0.72, uGalleryGoldGlowScale, uGalleryLocalCapture );
        float galleryStoneEnv = mix( 1.0, mix( uGalleryStoneEnv, 1.0, metalnessFactor ), uGalleryLocalCapture );
        radiance = radiance * galleryEnvWeight * galleryStoneEnv + galleryLight * uGalleryGlow * galleryGlowScale;`
          : `#include <lights_fragment_maps>
        ${sampleBlock}
        galleryLight *= min( 1.0, uGalleryMax / max( max( galleryLight.r, max( galleryLight.g, galleryLight.b ) ), 1e-4 ) );
        // Room capture (envMap) is mirrored only; its diffuse light is already in the baked fire sheets. Zero constant floor.
        iblIrradiance = vec3( 0.0 );
        irradiance += galleryLight * uGalleryGain;
        float galleryLum = dot( galleryLight, vec3( 0.3, 0.5, 0.2 ) );
        float galleryEnvWeight = mix( galleryLum / ( galleryLum + uGalleryEnv ), 1.0, uGalleryLocalCapture );
        float galleryGlowScale = mix( 1.0 - metalnessFactor * 0.72, uGalleryGoldGlowScale, uGalleryLocalCapture );
        // On local-capture kings, scale environment mirror on dielectric stone inlays independently of gold.
        float galleryStoneEnv = mix( 1.0, mix( uGalleryStoneEnv, 1.0, metalnessFactor ), uGalleryLocalCapture );
        radiance = radiance * galleryEnvWeight * galleryStoneEnv + galleryLight * uGalleryGlow * galleryGlowScale;`,
      );
  };
  material.needsUpdate = true;
}

export interface GoldCaptureTarget {
  readonly id: string;
  readonly object: THREE.Object3D;
  readonly position: readonly [number, number, number];
  readonly materials: readonly THREE.MeshStandardMaterial[];
  readonly uniforms?: GalleryLightUniforms;
}

export interface GalleryEnvCaptureStats {
  readonly tier: string;
  readonly mode: 'per-gold' | 'zone';
  readonly perGoldTargetsCaptured: number;
  readonly zoneCaptureCount: number;
  readonly perGoldCaptureCount: number;
  readonly gpuBytes: number;
}

export interface GalleryEnvCapture {
  readonly firePointsGroup: THREE.Group;
  readonly registerMaterial: (material: THREE.MeshStandardMaterial) => void;
  readonly registerGoldTarget: (target: GoldCaptureTarget) => void;
  readonly setLitFires: (
    positions: readonly (readonly [number, number, number])[],
    litFlags: readonly boolean[],
    tick: number,
    seed: number,
  ) => void;
  readonly markDirty: () => void;
  readonly registerFlush: (flush: (renderer: THREE.WebGLRenderer) => void) => void;
  readonly setTier: (tier: string) => void;
  readonly setPerGoldAllowed: (allowed: boolean) => void;
  readonly isCapturing: () => boolean;
  readonly update: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void;
  readonly getStats: () => GalleryEnvCaptureStats;
  readonly dispose: () => void;
}

/** Deterministic fire-point motion and intensity as a pure function of (tick, seed, index). */
export function evaluateFirePointMotion(
  tick: number,
  seed: number,
  index: number,
): { readonly dx: number; readonly dy: number; readonly dz: number; readonly intensity: number } {
  const phase = (seed * 1.6180339 + index * 2.3999632) % 62.831853;
  const t = tick / 60;
  const dx = Math.sin(t * 7.3 + phase) * 0.018 + Math.sin(t * 13.7 + phase * 1.9) * 0.008;
  const dy = Math.sin(t * 9.1 + phase * 1.3) * 0.024 + Math.cos(t * 17.3 + phase * 0.7) * 0.01;
  const dz = Math.cos(t * 6.7 + phase * 1.7) * 0.018 + Math.sin(t * 11.9 + phase * 2.1) * 0.008;
  const flicker =
    1.0 +
    0.16 * Math.sin(t * 6.2 + phase) +
    0.09 * Math.sin(t * 11.7 + phase * 2.3) +
    0.05 * Math.cos(t * 19.3 + phase * 0.5);
  return { dx, dy, dz, intensity: Math.max(0.65, flicker) };
}

function estimatePmremBytes(target: THREE.WebGLRenderTarget | null): number {
  if (!target) return 0;
  // HalfFloat RGBA = 8 bytes/pixel (4 channels x 2 bytes)
  return target.width * target.height * 8;
}

/**
 * Capture and probe pages draw frames that must not depend on the frames drawn before them (still(), frame(n)).
 * Live play and the headset keep one room capture for each set of lit fires.
 */
export function mirrorExactFramesFor(search: string): boolean {
  try {
    const mode = new URLSearchParams(search).get('mode');
    return mode === 'capture' || mode === 'probe';
  } catch {
    return false;
  }
}

function detectExactFrames(): boolean {
  if (typeof window === 'undefined') return false;
  return mirrorExactFramesFor(window.location.search);
}

/**
 * What a new tick asks to be captured again (the set of lit fires unchanged).
 * - Live and headset: the room mirror stays; on the film tier the near gold is retaken while a fire burns.
 * - Capture and probe: the room mirror is retaken as well, so frame n looks the same whichever frame was drawn before
 *   it. The mirror sees the whole room (flames, sand, falling stone), all of which move with the tick.
 */
export function mirrorRetakeOnTick(state: {
  readonly exactFrames: boolean;
  readonly tier: string;
  readonly perGoldAllowed: boolean;
  readonly anyLit: boolean;
}): { readonly zone: boolean; readonly perGold: boolean } {
  const perGold = state.tier === 'film' && state.perGoldAllowed && state.anyLit;
  return { zone: state.exactFrames, perGold };
}

function detectInitialTier(): string {
  if (typeof window === 'undefined') return 'rough';
  try {
    return new URLSearchParams(window.location.search).get('tier') ?? 'rough';
  } catch {
    return 'rough';
  }
}

/**
 * The order in which the gold things' own reflection pictures are taken, by each thing's lasting id (the id it is
 * entered under: the kings in work and the far bays' kings as `kings/loader.ts` declares them, then bay 1's king).
 * Each picture is taken where its king stands with the other kings in it, some already carrying their new picture
 * and some not yet, so the order shows in the gold. It was the order in which the kings' files happened to arrive
 * (the order of `registerGoldTarget` calls), which changes when the machine is busy: two engines then drew the same
 * frame a step of 255 apart in up to 122 pixels of 128x72 (MEASURED, key room look round 22). This list is the
 * order of arrival on a quiet machine, so the quiet frame stays as it was.
 */
export const GOLD_CAPTURE_ORDER: readonly string[] = [
  'king7',
  'king6',
  'king2',
  'king3',
  'king4',
  'king8',
  'king5',
  'king6_left5',
  'king5_left6',
  'king3_left7',
  'king4_left8',
  'king7_right5',
  'king2_right6',
  'king8_right7',
  'king3_right8',
  'king_left1',
];

/**
 * The gold things in the order their pictures are taken: by `GOLD_CAPTURE_ORDER`; an id the list does not hold
 * comes after the listed ones, by its id's own characters (code units, no locale). Never by arrival.
 */
export function goldCaptureOrder<T extends { readonly id: string }>(targets: Iterable<T>): T[] {
  const rank = (id: string): number => {
    const at = GOLD_CAPTURE_ORDER.indexOf(id);
    return at < 0 ? GOLD_CAPTURE_ORDER.length : at;
  };
  return [...targets].sort((a, b) => rank(a.id) - rank(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * Shared room reflection capture (CubeCamera -> PMREM) for every loader in the Gallery of Kings.
 * - Fallback (rough / headset): one zone capture re-made when the set of lit fires changes.
 * - Planned (film tier): each gold thing near the view reflects a capture taken where it stands,
 *   with the lit fires in it as bright moving HDR points (pure function of tick and seed;
 *   never visible in the main render).
 */
export function createGalleryEnvCapture(
  look: GalleryLightingConfig = GALLERY_LIGHTING_CONFIG,
): GalleryEnvCapture {
  const mirror = look.mirror;
  const goldMirror = look.goldMirror;
  const size = look.filmPerGoldCaptureSize;
  const cubeBytesEach = size * size * 6 * 8; // RGBA16F x 6 faces

  const zoneCubeTarget = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
  zoneCubeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const zoneCubeCamera = new THREE.CubeCamera(0.1, 60, zoneCubeTarget);
  zoneCubeCamera.position.set(look.zoneMirrorAt[0], look.zoneMirrorAt[1], look.zoneMirrorAt[2]);

  const goldCubeTarget = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
  goldCubeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const goldCubeCamera = new THREE.CubeCamera(0.1, 60, goldCubeTarget);

  // Capture-only HDR fire points: hidden during main render, shown only inside CubeCamera.update()
  // so gold reflects lit fires as bright moving points without altering visible flame meshes.
  const firePointsGroup = new THREE.Group();
  firePointsGroup.name = 'gallery_env_capture_fire_points';
  firePointsGroup.visible = false;
  const firePointGeom = new THREE.SphereGeometry(0.11, 10, 8);
  const firePointMeshes: THREE.Mesh[] = [];
  const firePointMats: THREE.MeshBasicMaterial[] = [];

  const materials = new Set<THREE.MeshStandardMaterial>();
  const goldTargets = new Map<string, GoldCaptureTarget>();
  const perGoldEnvTargets = new Map<string, THREE.WebGLRenderTarget>();
  const flushes: Array<(renderer: THREE.WebGLRenderer) => void> = [];

  let pmrem: THREE.PMREMGenerator | null = null;
  let zoneEnvTarget: THREE.WebGLRenderTarget | null = null;
  let zoneDirty = mirror > 0;
  let perGoldDirty = mirror > 0;
  let capturing = false;
  let tier = detectInitialTier();
  const exactFrames = detectExactFrames();
  let perGoldAllowed = look.filmPerGoldCapture;
  let lastLitKey = '';
  let lastTick = -1;
  let zoneCaptureCount = 0;
  let perGoldCaptureCount = 0;

  let lastStats: GalleryEnvCaptureStats = {
    tier,
    mode: 'zone',
    perGoldTargetsCaptured: 0,
    zoneCaptureCount: 0,
    perGoldCaptureCount: 0,
    gpuBytes: cubeBytesEach * 2,
  };

  const applyEnv = (mat: THREE.MeshStandardMaterial, tex: THREE.Texture, intensity: number): void => {
    if (mat.envMap !== tex || mat.envMapIntensity !== intensity) {
      mat.envMap = tex;
      mat.envMapIntensity = intensity;
      mat.needsUpdate = true;
    }
  };

  const setLitFires = (
    positions: readonly (readonly [number, number, number])[],
    litFlags: readonly boolean[],
    tick: number,
    seed: number,
  ): void => {
    while (firePointMeshes.length < positions.length) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1, 1, 1),
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(firePointGeom, mat);
      mesh.frustumCulled = false;
      firePointsGroup.add(mesh);
      firePointMeshes.push(mesh);
      firePointMats.push(mat);
    }

    let litKey = '';
    for (let i = 0; i < positions.length; i++) {
      const isLit = Boolean(litFlags[i]);
      litKey += isLit ? '1' : '0';
      const mesh = firePointMeshes[i]!;
      const mat = firePointMats[i]!;
      mesh.visible = isLit;
      if (isLit) {
        const pos = positions[i]!;
        const motion = evaluateFirePointMotion(tick, seed, i);
        mesh.position.set(pos[0] + motion.dx, pos[1] + 0.14 + motion.dy, pos[2] + motion.dz);
        const hdr = look.goldFirePointHdr * motion.intensity;
        mat.color.setRGB(
          look.flameColorLinear[0] * hdr,
          look.flameColorLinear[1] * hdr,
          look.flameColorLinear[2] * hdr,
          THREE.LinearSRGBColorSpace,
        );
      }
    }

    if (litKey !== lastLitKey) {
      lastLitKey = litKey;
      zoneDirty = mirror > 0;
      perGoldDirty = mirror > 0;
    } else if (tick !== lastTick) {
      const retake = mirrorRetakeOnTick({ exactFrames, tier, perGoldAllowed, anyLit: litKey.includes('1') });
      if (retake.zone) zoneDirty = mirror > 0;
      if (retake.perGold) perGoldDirty = mirror > 0;
    }
    lastTick = tick;
  };

  const computeGpuBytes = (): number => {
    let total = cubeBytesEach * 2 + estimatePmremBytes(zoneEnvTarget);
    for (const t of perGoldEnvTargets.values()) total += estimatePmremBytes(t);
    return total;
  };

  const update = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void => {
    if (scene.userData?.skipEnvCapture === true) return;
    const needZone = zoneDirty;
    const wantPerGold = tier === 'film' && perGoldAllowed && goldTargets.size > 0;
    const needPerGold = wantPerGold && (perGoldDirty || needZone);
    if ((!needZone && !needPerGold) || capturing || mirror <= 0) return;

    zoneDirty = false;
    perGoldDirty = false;
    capturing = true;

    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    firePointsGroup.visible = true;

    let capturedGold = 0;

    try {
      for (const flush of flushes) flush(renderer);
      pmrem = pmrem ?? new THREE.PMREMGenerator(renderer);

      if (needZone || !zoneEnvTarget) {
        // Clear any previously captured envMap on gallery materials before re-capturing the room
        // so a second capture starts from the same zero-reflection baseline as a fresh Engine.
        const savedEnv: Array<{ mat: THREE.MeshStandardMaterial; envMap: THREE.Texture | null; envMapIntensity: number }> = [];
        for (const mat of materials) {
          savedEnv.push({ mat, envMap: mat.envMap, envMapIntensity: mat.envMapIntensity });
          if (mat.envMap !== null || mat.envMapIntensity !== 0) {
            mat.envMap = null;
            mat.envMapIntensity = 0;
            mat.needsUpdate = true;
          }
        }
        for (const target of goldTargets.values()) {
          if (target.uniforms) target.uniforms.uGalleryLocalCapture.value = 0.0;
        }
        try {
          zoneCubeCamera.update(renderer, scene);
        } finally {
          for (const entry of savedEnv) {
            entry.mat.envMap = entry.envMap;
            entry.mat.envMapIntensity = entry.envMapIntensity;
            entry.mat.needsUpdate = true;
          }
        }
        const nextZone = pmrem.fromCubemap(zoneCubeTarget.texture);
        for (const mat of materials) {
          applyEnv(mat, nextZone.texture, mirror);
        }
        zoneEnvTarget?.dispose();
        zoneEnvTarget = nextZone;
        zoneCaptureCount += 1;
      }

      if (wantPerGold && zoneEnvTarget) {
        const camPos = new THREE.Vector3();
        camera.getWorldPosition(camPos);
        const nearSq = look.filmPerGoldCaptureNearM * look.filmPerGoldCaptureNearM;

        for (const target of goldTargets.values()) {
          if (target.uniforms) target.uniforms.uGalleryLocalCapture.value = 0.0;
          for (const mat of target.materials) applyEnv(mat, zoneEnvTarget.texture, mirror);
        }

        // in a fixed order by lasting id, not in the order the kings' files arrived (GOLD_CAPTURE_ORDER)
        for (const target of goldCaptureOrder(goldTargets.values())) {
          const dx = target.position[0] - camPos.x;
          const dy = target.position[1] - camPos.y;
          const dz = target.position[2] - camPos.z;
          if (dx * dx + dy * dy + dz * dz > nearSq) {
            if (target.uniforms) target.uniforms.uGalleryLocalCapture.value = 0.0;
            for (const mat of target.materials) applyEnv(mat, zoneEnvTarget.texture, mirror);
            continue;
          }

          const wasVisible = target.object.visible;
          target.object.visible = false;
          try {
            goldCubeCamera.position.set(target.position[0], target.position[1], target.position[2]);
            goldCubeCamera.update(renderer, scene);
            const nextGold = pmrem.fromCubemap(goldCubeTarget.texture);
            if (target.uniforms) target.uniforms.uGalleryLocalCapture.value = 1.0;
            for (const mat of target.materials) applyEnv(mat, nextGold.texture, goldMirror);
            perGoldEnvTargets.get(target.id)?.dispose();
            perGoldEnvTargets.set(target.id, nextGold);
            capturedGold += 1;
            perGoldCaptureCount += 1;
          } finally {
            target.object.visible = wasVisible;
          }
        }
      } else if (zoneEnvTarget) {
        for (const target of goldTargets.values()) {
          if (target.uniforms) target.uniforms.uGalleryLocalCapture.value = 0.0;
          for (const mat of target.materials) applyEnv(mat, zoneEnvTarget.texture, mirror);
        }
      }

      lastStats = {
        tier,
        mode: capturedGold > 0 ? 'per-gold' : 'zone',
        perGoldTargetsCaptured: capturedGold,
        zoneCaptureCount,
        perGoldCaptureCount,
        gpuBytes: computeGpuBytes(),
      };
    } catch (err) {
      console.warn('[gallery.lighting] room mirror capture failed:', err);
    }

    firePointsGroup.visible = false;
    renderer.xr.enabled = prevXr;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.setRenderTarget(prevTarget);
    const viewport = (camera as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 }).viewport;
    if (viewport !== undefined) renderer.state.viewport(viewport);
    capturing = false;
  };

  return {
    firePointsGroup,
    registerMaterial: (mat) => {
      materials.add(mat);
      if (zoneEnvTarget) applyEnv(mat, zoneEnvTarget.texture, mirror);
      else zoneDirty = mirror > 0;
    },
    registerGoldTarget: (target) => {
      goldTargets.set(target.id, target);
      for (const mat of target.materials) {
        materials.add(mat);
        if (zoneEnvTarget) applyEnv(mat, zoneEnvTarget.texture, mirror);
      }
      perGoldDirty = mirror > 0;
      zoneDirty = mirror > 0;
    },
    setLitFires,
    markDirty: () => {
      zoneDirty = mirror > 0;
      perGoldDirty = mirror > 0;
    },
    registerFlush: (flush) => {
      flushes.push(flush);
    },
    setTier: (nextTier) => {
      if (nextTier !== tier) {
        tier = nextTier;
        zoneDirty = mirror > 0;
        perGoldDirty = mirror > 0;
      }
    },
    setPerGoldAllowed: (allowed) => {
      if (allowed !== perGoldAllowed) {
        perGoldAllowed = allowed;
        perGoldDirty = mirror > 0;
      }
    },
    isCapturing: () => capturing,
    update,
    getStats: () => lastStats,
    dispose: () => {
      zoneEnvTarget?.dispose();
      for (const t of perGoldEnvTargets.values()) t.dispose();
      perGoldEnvTargets.clear();
      pmrem?.dispose();
      zoneCubeTarget.dispose();
      goldCubeTarget.dispose();
      firePointGeom.dispose();
      for (const m of firePointMats) m.dispose();
    },
  };
}

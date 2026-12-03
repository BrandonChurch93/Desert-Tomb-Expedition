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
  readonly envKnee: number;
  readonly mirror: number;
  readonly torchLightCap: number;
  readonly torchLiveStrength: number;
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
  flameColorLinear: rawGalleryLighting.flameColorLinear ?? [1.0, 0.69, 0.39],
  gain: rawGalleryLighting.gain ?? 1.25,
  glow: rawGalleryLighting.glow ?? 0.3,
  envKnee: rawGalleryLighting.envKnee ?? 0.2,
  mirror: rawGalleryLighting.mirror ?? 1.6,
  torchLightCap: rawGalleryLighting.torchLightCap ?? 1.5,
  torchLiveStrength: rawGalleryLighting.torchLiveStrength ?? 3.2,
  torchLiveDistanceM: rawGalleryLighting.torchLiveDistanceM ?? 14.5,
  torchLiveDecay: rawGalleryLighting.torchLiveDecay ?? 1.65,
  zoneMirrorAt: rawGalleryLighting.zoneMirrorAt ?? [0.0, -1.85, -80.85],
  filmPerGoldCapture: rawGalleryLighting.filmPerGoldCapture ?? true,
  filmPerGoldCaptureNearM: rawGalleryLighting.filmPerGoldCaptureNearM ?? 14.0,
  filmPerGoldCaptureSize: rawGalleryLighting.filmPerGoldCaptureSize ?? 128,
  filmPerGoldCaptureMaxFrameMs: rawGalleryLighting.filmPerGoldCaptureMaxFrameMs ?? 120,
};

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
  /** Luminance knee for envMap mirroring (keeps unlit dark surfaces dark). */
  uGalleryEnv: { value: number };
  /** Per-channel tint = look.file flameColorLinear / bakeLampColor. */
  uGalleryTint: { value: THREE.Vector3 };
  /** Fixed torch live-light distances (x, y) whose diffuse is stripped, plus optional glint scale (z). */
  uGalleryFixed: { value: THREE.Vector3 };
}

export interface CreateGalleryLightUniformsOptions {
  readonly lightTex?: THREE.Texture | null;
  readonly range?: number;
  readonly intensity?: number;
  readonly bakeLampColor?: readonly [number, number, number];
  readonly lighting?: GalleryLightingConfig;
  readonly fixedLightDistances?: readonly [number, number];
  readonly secondFixedGlintScale?: number;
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
    uGalleryGain: { value: cfg.gain },
    uGalleryGlow: { value: cfg.glow },
    uGalleryEnv: { value: cfg.envKnee },
    uGalleryTint: { value: computeBakeTint(cfg.flameColorLinear, options.bakeLampColor) },
    uGalleryFixed: {
      value: new THREE.Vector3(fixedDist[0], fixedDist[1], options.secondFixedGlintScale ?? 1.0),
    },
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
  const cap = { value: options.maxLight ?? GALLERY_NO_LIGHT_CAP };
  const uniforms = options.uniforms;

  const cacheKey = `gallery_fire_light_v1_${instanced ? 'inst' : 'single'}_${decodeRgbmPow4 ? 'rgbm' : 'lin'}`;
  material.customProgramCacheKey = () => cacheKey;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGalleryMax = cap;
    shader.uniforms.uGalleryLight = uniforms.uGalleryLight;
    shader.uniforms.uGalleryRange = uniforms.uGalleryRange;
    shader.uniforms.uGalleryIntensity = uniforms.uGalleryIntensity;
    shader.uniforms.uGalleryGain = uniforms.uGalleryGain;
    shader.uniforms.uGalleryGlow = uniforms.uGalleryGlow;
    shader.uniforms.uGalleryEnv = uniforms.uGalleryEnv;
    shader.uniforms.uGalleryTint = uniforms.uGalleryTint;
    shader.uniforms.uGalleryFixed = uniforms.uGalleryFixed;

    if (instanced) {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute vec2 uv1;
          attribute vec4 aLmRect;
          attribute vec2 aUvOff;
          varying vec2 vGalleryLmUv;`,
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
          vGalleryLmUv = vec2(aLmRect.x + uv1.x * aLmRect.z, 1.0 - (aLmRect.y + (1.0 - uv1.y) * aLmRect.w));`,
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
        if ( abs( pointLight.distance - uGalleryFixed.x ) < 0.001 ) {
          reflectedLight.directDiffuse = galleryPrevDiffuse;
        } else if ( abs( pointLight.distance - uGalleryFixed.y ) < 0.001 ) {
          reflectedLight.directDiffuse = galleryPrevDiffuse;
          reflectedLight.directSpecular = galleryPrevSpecular + ( reflectedLight.directSpecular - galleryPrevSpecular ) * uGalleryFixed.z;
        }`,
      );

    const sampleBlock = decodeRgbmPow4
      ? `vec4 galleryRaw = texture2D( uGalleryLight, vGalleryLmUv );
        float galleryA2 = galleryRaw.a * galleryRaw.a;
        vec3 galleryLight = galleryRaw.rgb * ( galleryA2 * galleryA2 * uGalleryRange ) * uGalleryTint * uGalleryIntensity;`
      : `vec3 galleryLight = texture2D( uGalleryLight, vGalleryLmUv ).rgb * uGalleryTint * uGalleryIntensity;`;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uGalleryLight;
        uniform float uGalleryRange;
        uniform float uGalleryIntensity;
        uniform float uGalleryGain;
        uniform float uGalleryGlow;
        uniform float uGalleryEnv;
        uniform vec3 uGalleryTint;
        uniform vec3 uGalleryFixed;
        uniform float uGalleryMax;
        varying vec2 vGalleryLmUv;`,
      )
      .replace('#include <lights_fragment_begin>', begin)
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        ${sampleBlock}
        galleryLight *= min( 1.0, uGalleryMax / max( max( galleryLight.r, max( galleryLight.g, galleryLight.b ) ), 1e-4 ) );
        // Room capture (envMap) is mirrored only; its diffuse light is already in the baked fire sheets. Zero constant floor.
        iblIrradiance = vec3( 0.0 );
        irradiance += galleryLight * uGalleryGain;
        float galleryLum = dot( galleryLight, vec3( 0.3, 0.5, 0.2 ) );
        radiance = radiance * ( galleryLum / ( galleryLum + uGalleryEnv ) ) + galleryLight * uGalleryGlow;`,
      );
  };
  material.needsUpdate = true;
}

export interface GoldCaptureTarget {
  readonly id: string;
  readonly object: THREE.Object3D;
  readonly position: readonly [number, number, number];
  readonly materials: readonly THREE.MeshStandardMaterial[];
}

export interface GalleryEnvCaptureStats {
  readonly mode: 'per-gold' | 'zone';
  readonly perGoldTargetsCaptured: number;
}

export interface GalleryEnvCapture {
  readonly registerMaterial: (material: THREE.MeshStandardMaterial) => void;
  readonly registerGoldTarget: (target: GoldCaptureTarget) => void;
  readonly markDirty: () => void;
  readonly setTier: (tier: string) => void;
  readonly setPerGoldAllowed: (allowed: boolean) => void;
  readonly isCapturing: () => boolean;
  readonly update: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void;
  readonly getStats: () => GalleryEnvCaptureStats;
  readonly dispose: () => void;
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
 * Shared room reflection capture (CubeCamera -> PMREM) for every loader in the Gallery of Kings.
 * Re-captures whenever a fire is lit or a new torch sheet arrives. At the film tier, captures a
 * dedicated probe at each nearby gold hero's position when per-gold capture is enabled; otherwise
 * falls back to the zone capture. (Deterministic: reads no wall clock inside src/.)
 */
export function createGalleryEnvCapture(
  look: GalleryLightingConfig = GALLERY_LIGHTING_CONFIG,
): GalleryEnvCapture {
  const mirror = look.mirror;
  const size = look.filmPerGoldCaptureSize;
  const zoneCubeTarget = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
  zoneCubeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const zoneCubeCamera = new THREE.CubeCamera(0.1, 60, zoneCubeTarget);
  zoneCubeCamera.position.set(look.zoneMirrorAt[0], look.zoneMirrorAt[1], look.zoneMirrorAt[2]);

  const goldCubeTarget = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
  goldCubeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const goldCubeCamera = new THREE.CubeCamera(0.1, 60, goldCubeTarget);

  const materials = new Set<THREE.MeshStandardMaterial>();
  const goldTargets = new Map<string, GoldCaptureTarget>();
  const perGoldEnvTargets = new Map<string, THREE.WebGLRenderTarget>();

  let pmrem: THREE.PMREMGenerator | null = null;
  let zoneEnvTarget: THREE.WebGLRenderTarget | null = null;
  let dirty = mirror > 0;
  let capturing = false;
  let tier = detectInitialTier();
  let perGoldAllowed = look.filmPerGoldCapture;
  let lastStats: GalleryEnvCaptureStats = {
    mode: 'zone',
    perGoldTargetsCaptured: 0,
  };

  const applyEnv = (mat: THREE.MeshStandardMaterial, tex: THREE.Texture): void => {
    if (mat.envMap !== tex || mat.envMapIntensity !== mirror) {
      mat.envMap = tex;
      mat.envMapIntensity = mirror;
      mat.needsUpdate = true;
    }
  };

  const update = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void => {
    if (!dirty || capturing || mirror <= 0) return;
    dirty = false;
    capturing = true;

    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;

    let capturedGold = 0;

    try {
      zoneCubeCamera.update(renderer, scene);
      pmrem = pmrem ?? new THREE.PMREMGenerator(renderer);
      const nextZone = pmrem.fromCubemap(zoneCubeTarget.texture);

      for (const mat of materials) {
        applyEnv(mat, nextZone.texture);
      }
      zoneEnvTarget?.dispose();
      zoneEnvTarget = nextZone;

      // Film-tier per-gold-hero capture when within near distance
      if (tier === 'film' && perGoldAllowed && goldTargets.size > 0) {
        const camPos = new THREE.Vector3();
        camera.getWorldPosition(camPos);
        const nearSq = look.filmPerGoldCaptureNearM * look.filmPerGoldCaptureNearM;

        for (const target of goldTargets.values()) {
          const dx = target.position[0] - camPos.x;
          const dy = target.position[1] - camPos.y;
          const dz = target.position[2] - camPos.z;
          if (dx * dx + dy * dy + dz * dz > nearSq) {
            for (const mat of target.materials) applyEnv(mat, nextZone.texture);
            continue;
          }

          const wasVisible = target.object.visible;
          target.object.visible = false;
          try {
            goldCubeCamera.position.set(target.position[0], target.position[1], target.position[2]);
            goldCubeCamera.update(renderer, scene);
            const nextGold = pmrem.fromCubemap(goldCubeTarget.texture);
            for (const mat of target.materials) applyEnv(mat, nextGold.texture);
            perGoldEnvTargets.get(target.id)?.dispose();
            perGoldEnvTargets.set(target.id, nextGold);
            capturedGold += 1;
          } finally {
            target.object.visible = wasVisible;
          }
        }
      }

      lastStats = {
        mode: capturedGold > 0 ? 'per-gold' : 'zone',
        perGoldTargetsCaptured: capturedGold,
      };
    } catch (err) {
      console.warn('[gallery.lighting] room mirror capture failed:', err);
    }

    renderer.xr.enabled = prevXr;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.setRenderTarget(prevTarget);
    const viewport = (camera as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 }).viewport;
    if (viewport !== undefined) renderer.state.viewport(viewport);
    capturing = false;
  };

  return {
    registerMaterial: (mat) => {
      materials.add(mat);
      if (zoneEnvTarget) applyEnv(mat, zoneEnvTarget.texture);
      else dirty = mirror > 0;
    },
    registerGoldTarget: (target) => {
      goldTargets.set(target.id, target);
      for (const mat of target.materials) {
        materials.add(mat);
        if (zoneEnvTarget) applyEnv(mat, zoneEnvTarget.texture);
      }
      dirty = mirror > 0;
    },
    markDirty: () => {
      dirty = mirror > 0;
    },
    setTier: (nextTier) => {
      if (nextTier !== tier) {
        tier = nextTier;
        dirty = mirror > 0;
      }
    },
    setPerGoldAllowed: (allowed) => {
      if (allowed !== perGoldAllowed) {
        perGoldAllowed = allowed;
        dirty = mirror > 0;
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
    },
  };
}

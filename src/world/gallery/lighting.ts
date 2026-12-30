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
import { setSubtreeDrawn } from '../../scene/roomCulling';
import { canSpreadBlur, createBlurSpread, type BlurSpread } from './blurSpread';
import { readStandingViewport, restoreStandingViewport } from './standingViewport';
import { createSumBeforePicture } from './sumBeforePicture';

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
  /**
   * Set on the hall's own stone: the live lamps are read from this list (see createGalleryLampList) in a real loop
   * instead of three's loop, which is written out once for every point light of the whole world. A lamp is left out
   * only where it adds exactly nothing. Kings and bay 1 do not set it and keep their own program.
   */
  readonly lampList?: GalleryLampList;
}

/** The most live lamps one list holds; the nearest to the stone are kept if the world ever shows more. */
export const GALLERY_LAMP_LIST_MAX = 16;

export interface GalleryLampListUniforms {
  /** Lamp positions in view space, as three writes them for its own loop. */
  readonly uGalleryLampPos: { value: THREE.Vector3[] };
  /** Lamp colour times intensity, linear, as three writes it. */
  readonly uGalleryLampColor: { value: THREE.Vector3[] };
  /** x: the lamp's reach (PointLight.distance), y: its decay. */
  readonly uGalleryLampReach: { value: THREE.Vector2[] };
  readonly uGalleryLampCount: { value: number };
}

export interface GalleryLampListOptions {
  /** The fixed-torch distances of the materials this list serves (their uGalleryFixed uniform). */
  readonly fixed: { value: THREE.Vector3 };
  /**
   * False leaves the fixed wall torches out of the list: on stone where their glint (specular only, scaled by
   * uGalleryFixed.z) is measured to be nothing. Their light itself stays, it is in the baked sheets.
   * A function is asked at every draw: true keeps the glint for that draw (stone whose glint shows from some
   * places only; the answer must not change where the glint shows, or it would pop).
   */
  readonly fixedGlint?: boolean | ((camera: THREE.Camera) => boolean);
}

export interface GalleryLampList {
  readonly uniforms: GalleryLampListUniforms;
  /** False when the fixed wall torches are never in this list (its programs then leave their own lines out). */
  readonly fixedGlint: boolean;
  /** The world box of all the stone this list lights; grown with every mesh that uses it. */
  readonly box: THREE.Box3;
  /** Fills the list for this draw. Call from onBeforeRender of each mesh whose material reads it. */
  readonly update: (renderer: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera) => void;
  /** The lamps of the last update, by name, in list order (for tests and reports). */
  readonly names: () => readonly string[];
}

interface SeenLamp {
  readonly light: THREE.PointLight;
  readonly world: THREE.Vector3;
}

const lampScan: {
  scene: THREE.Object3D | null;
  camera: THREE.Camera | null;
  frame: number;
  lamps: SeenLamp[];
} = { scene: null, camera: null, frame: -1, lamps: [] };

/**
 * The point lights three itself hands to its shaders for this scene and camera, in three's own order: every visible
 * PointLight whose layers meet the camera's, shadow casters first. Looked up once for each render call.
 */
function seenLamps(renderer: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera): SeenLamp[] {
  const frame = renderer.info?.render?.frame ?? -1;
  if (lampScan.scene === scene && lampScan.camera === camera && lampScan.frame === frame && frame >= 0) {
    return lampScan.lamps;
  }
  const lights: THREE.PointLight[] = [];
  scene.traverseVisible((object) => {
    const light = object as THREE.PointLight;
    if (light.isPointLight === true && light.layers.test(camera.layers)) lights.push(light);
  });
  const weight = (l: THREE.PointLight): number =>
    (l.castShadow ? 2 : 0) + ((l as unknown as { map?: unknown }).map ? 1 : 0);
  // Array.prototype.sort is stable: equal lamps keep the order they were met in, as in three
  lights.sort((a, b) => weight(b) - weight(a));
  lampScan.scene = scene;
  lampScan.camera = camera;
  lampScan.frame = frame;
  lampScan.lamps = lights.map((light) => ({
    light,
    world: new THREE.Vector3().setFromMatrixPosition(light.matrixWorld),
  }));
  return lampScan.lamps;
}

/**
 * A list of the live lamps that can light one body of stone. Each draw it takes three's own point lights and leaves
 * out only those that add exactly nothing to that stone:
 * - a lamp whose colour times intensity is 0 (three's own loop would add 0 for it);
 * - a lamp whose reach ends before the stone's box (three's distance falloff is exactly 0 from the reach outward);
 * - with fixedGlint false, the fixed wall torches (told by their distance, the same test the shader makes).
 * The choice depends on the lamps and the stone's box alone, never on where the camera stands, so nothing can pop
 * as the walker moves; only a fixedGlint function may look at the camera, and it answers for the fixed torches'
 * glint alone. The carried torch is in the list whenever it burns within reach. Values are worked out the
 * way three works out its own (colour times intensity; world position through the camera's inverse matrix).
 */
export function createGalleryLampList(options: GalleryLampListOptions): GalleryLampList {
  const fixedGlintOption = options.fixedGlint ?? true;
  const fixedGlint = fixedGlintOption !== false;
  const uniforms: GalleryLampListUniforms = {
    uGalleryLampPos: { value: Array.from({ length: GALLERY_LAMP_LIST_MAX }, () => new THREE.Vector3()) },
    uGalleryLampColor: { value: Array.from({ length: GALLERY_LAMP_LIST_MAX }, () => new THREE.Vector3()) },
    uGalleryLampReach: { value: Array.from({ length: GALLERY_LAMP_LIST_MAX }, () => new THREE.Vector2()) },
    uGalleryLampCount: { value: 0 },
  };
  const box = new THREE.Box3();
  let names: string[] = [];
  const picked: { lamp: SeenLamp; gap: number }[] = [];
  const update = (renderer: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera): void => {
    const fixed = options.fixed.value;
    const withFixed = typeof fixedGlintOption === 'function' ? fixedGlintOption(camera) : fixedGlintOption;
    picked.length = 0;
    for (const lamp of seenLamps(renderer, scene, camera)) {
      const light = lamp.light;
      const c = light.color;
      if (light.intensity === 0 || (c.r === 0 && c.g === 0 && c.b === 0)) continue;
      const reach = light.distance;
      const gap = box.isEmpty() ? 0 : box.distanceToPoint(lamp.world);
      // a hair of room so a lamp is never dropped on a rounding: one that only just reaches is kept
      if (reach > 0 && gap > reach * 1.0001 + 0.001) continue;
      if (
        !withFixed &&
        (Math.abs(Math.fround(reach) - Math.fround(fixed.x)) < 0.001 ||
          Math.abs(Math.fround(reach) - Math.fround(fixed.y)) < 0.001)
      ) {
        continue;
      }
      picked.push({ lamp, gap });
    }
    if (picked.length > GALLERY_LAMP_LIST_MAX) {
      // never reached in this world (14 point lights in all): keep the nearest, in three's order
      const order = picked.map((p, i) => ({ p, i })).sort((a, b) => a.p.gap - b.p.gap || a.i - b.i);
      const keep = new Set(order.slice(0, GALLERY_LAMP_LIST_MAX).map((o) => o.i));
      const kept = picked.filter((_, i) => keep.has(i));
      picked.length = 0;
      picked.push(...kept);
    }
    names = [];
    picked.forEach(({ lamp }, k) => {
      const light = lamp.light;
      uniforms.uGalleryLampPos.value[k].copy(lamp.world).applyMatrix4(camera.matrixWorldInverse);
      uniforms.uGalleryLampColor.value[k]
        .set(light.color.r, light.color.g, light.color.b)
        .multiplyScalar(light.intensity);
      uniforms.uGalleryLampReach.value[k].set(light.distance, light.decay);
      names.push(light.name);
    });
    uniforms.uGalleryLampCount.value = picked.length;
  };
  return { uniforms, fixedGlint, box, update, names: () => names };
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
  const lampList = options.lampList;
  const lampKey = lampList ? (lampList.fixedGlint ? '_lamps' : '_lampsnofixed') : '';
  const cacheKey = `gallery_fire_light_v2_${instanced ? 'inst' : 'single'}_${decodeRgbmPow4 ? 'rgbm' : 'lin'}_${inpaintKey}${mirrorOnlyWhereUsed ? '_lean' : ''}${lampKey}`;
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
    if (lampList) {
      shader.uniforms.uGalleryLampPos = lampList.uniforms.uGalleryLampPos;
      shader.uniforms.uGalleryLampColor = lampList.uniforms.uGalleryLampColor;
      shader.uniforms.uGalleryLampReach = lampList.uniforms.uGalleryLampReach;
      shader.uniforms.uGalleryLampCount = lampList.uniforms.uGalleryLampCount;
    }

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

    const stockBegin = THREE.ShaderChunk.lights_fragment_begin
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

    // The lamp list: three writes its point-light loop out once for every point light of the whole world (14 here),
    // and this renderer pays for each copy on every pixel, lit or not. The list form runs a real loop over the lamps
    // that can reach this stone, with the same lines inside. If three ever words its loop differently, the stock
    // form is used as it is.
    const fixedStrip = lampList?.fixedGlint === false
      ? ''
      : `
        if ( abs( pointLight.distance - uGalleryFixed.x ) < 0.001 || abs( pointLight.distance - uGalleryFixed.y ) < 0.001 ) {
          reflectedLight.directDiffuse = galleryPrevDiffuse;
          float gallerySpecScale = mix( uGalleryFixed.z, mix( uGalleryStoneSpec, uGalleryFixed.z, metalnessFactor ), uGalleryLocalCapture );
          reflectedLight.directSpecular = galleryPrevSpecular + ( reflectedLight.directSpecular - galleryPrevSpecular ) * gallerySpecScale;
        }`;
    const listLoop = `#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
        PointLight pointLight;
        vec3 galleryPrevDiffuse;
        vec3 galleryPrevSpecular;
        for ( int galleryLamp = 0; galleryLamp < uGalleryLampCount; galleryLamp ++ ) {
          pointLight.position = uGalleryLampPos[ galleryLamp ];
          pointLight.color = uGalleryLampColor[ galleryLamp ];
          pointLight.distance = uGalleryLampReach[ galleryLamp ].x;
          pointLight.decay = uGalleryLampReach[ galleryLamp ].y;
          getPointLightInfo( pointLight, geometryPosition, directLight );
          galleryPrevDiffuse = reflectedLight.directDiffuse;
          galleryPrevSpecular = reflectedLight.directSpecular;
          RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );${fixedStrip}
        }
      #endif`;
    const STOCK_POINT_LOOP =
      /#if \( NUM_POINT_LIGHTS > 0 \) && defined\( RE_Direct \)\s+PointLight pointLight;[\s\S]*?#pragma unroll_loop_end\s+#endif/;
    const begin =
      lampList && STOCK_POINT_LOOP.test(THREE.ShaderChunk.lights_fragment_begin)
        ? THREE.ShaderChunk.lights_fragment_begin.replace(STOCK_POINT_LOOP, listLoop)
        : stockBegin;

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
        uniform float uGalleryMax;${lampList ? `
        uniform vec3 uGalleryLampPos[ ${GALLERY_LAMP_LIST_MAX} ];
        uniform vec3 uGalleryLampColor[ ${GALLERY_LAMP_LIST_MAX} ];
        uniform vec2 uGalleryLampReach[ ${GALLERY_LAMP_LIST_MAX} ];
        uniform int uGalleryLampCount;` : ''}
        varying vec2 vGalleryLmUv;${instanced && inpaintRect ? '\n        varying vec2 vGalleryRawUv1;\n        varying vec4 vGalleryLmRect;' : ''}`,
      )
      .replace('#include <lights_fragment_begin>', begin)
      .replace(
        '#include <lights_fragment_maps>',
        mirrorOnlyWhereUsed
          ? `${sampleBlock}
        galleryLight = clamp( galleryLight, vec3( 0.0 ), vec3( 65504.0 ) );
        if ( !( galleryLight.r >= 0.0 ) ) galleryLight.r = 0.0;
        if ( !( galleryLight.g >= 0.0 ) ) galleryLight.g = 0.0;
        if ( !( galleryLight.b >= 0.0 ) ) galleryLight.b = 0.0;
        galleryLight *= min( 1.0, uGalleryMax / max( max( galleryLight.r, max( galleryLight.g, galleryLight.b ) ), 1e-4 ) );
        float galleryLum = dot( galleryLight, vec3( 0.3, 0.5, 0.2 ) );
        float galleryEnvWeight = mix( galleryLum / max( galleryLum + uGalleryEnv, 1e-6 ), 1.0, uGalleryLocalCapture );
        ${leanMaps}
        radiance = clamp( radiance, vec3( 0.0 ), vec3( 65504.0 ) );
        if ( !( radiance.r >= 0.0 ) ) radiance.r = 0.0;
        if ( !( radiance.g >= 0.0 ) ) radiance.g = 0.0;
        if ( !( radiance.b >= 0.0 ) ) radiance.b = 0.0;
        // Room capture (envMap) is mirrored only; its diffuse light is already in the baked fire sheets. Zero constant floor.
        iblIrradiance = vec3( 0.0 );
        irradiance += galleryLight * uGalleryGain;
        float galleryGlowScale = mix( 1.0 - metalnessFactor * 0.72, uGalleryGoldGlowScale, uGalleryLocalCapture );
        float galleryStoneEnv = mix( 1.0, mix( uGalleryStoneEnv, 1.0, metalnessFactor ), uGalleryLocalCapture );
        radiance = radiance * galleryEnvWeight * galleryStoneEnv + galleryLight * uGalleryGlow * galleryGlowScale;`
          : `#include <lights_fragment_maps>
        ${sampleBlock}
        galleryLight = clamp( galleryLight, vec3( 0.0 ), vec3( 65504.0 ) );
        if ( !( galleryLight.r >= 0.0 ) ) galleryLight.r = 0.0;
        if ( !( galleryLight.g >= 0.0 ) ) galleryLight.g = 0.0;
        if ( !( galleryLight.b >= 0.0 ) ) galleryLight.b = 0.0;
        galleryLight *= min( 1.0, uGalleryMax / max( max( galleryLight.r, max( galleryLight.g, galleryLight.b ) ), 1e-4 ) );
        radiance = clamp( radiance, vec3( 0.0 ), vec3( 65504.0 ) );
        if ( !( radiance.r >= 0.0 ) ) radiance.r = 0.0;
        if ( !( radiance.g >= 0.0 ) ) radiance.g = 0.0;
        if ( !( radiance.b >= 0.0 ) ) radiance.b = 0.0;
        // Room capture (envMap) is mirrored only; its diffuse light is already in the baked fire sheets. Zero constant floor.
        iblIrradiance = vec3( 0.0 );
        irradiance += galleryLight * uGalleryGain;
        float galleryLum = dot( galleryLight, vec3( 0.3, 0.5, 0.2 ) );
        float galleryEnvWeight = mix( galleryLum / max( galleryLum + uGalleryEnv, 1e-6 ), 1.0, uGalleryLocalCapture );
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
  readonly zoneCacheHits?: number;
  readonly zoneCacheSize?: number;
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
  /** Ruling 538fn: `mesh` is the mesh whose drawing asks for `sum`; runPrePass() draws that sum before the picture. */
  readonly registerPrePass: (mesh: THREE.Mesh, sum: (renderer: THREE.WebGLRenderer) => void) => void;
  /** Before the visitor's picture: the sums of the kings about to be drawn (sumBeforePicture.ts). */
  readonly runPrePass: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void;
  /** Every registered sum that is out of date, in view or not (once, when the far kings have loaded). */
  readonly flushSums: (renderer: THREE.WebGLRenderer) => void;
  readonly setTier: (tier: string) => void;
  readonly setPerGoldAllowed: (allowed: boolean) => void;
  readonly isCapturing: () => boolean;
  readonly update: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void;
  /**
   * Order 348: seed `compiledCubeMaterials` for subtrees already pre-compiled under
   * `NoToneMapping` / HalfFloatType `cubeRt` during `warmupHeadsetAllAreas()`, and
   * optionally pre-compile the HDR fire-point shader before the player enters the Gallery.
   */
  readonly markCubeMaterialsWarmed?: (roots: readonly THREE.Object3D[], scene: THREE.Scene) => void;
  readonly warmupFirePointProgram?: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => void;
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
 * The height of the sheet three makes of a room capture whose cube faces are `cubeSize` wide
 * (PMREMGenerator: 4 * 2^floor(log2 cubeSize)). three writes this height into every shading program that reads
 * the room light (CUBEUV_TEXEL_HEIGHT, CUBEUV_MAX_MIP), so two sheets of one height share their programs.
 */
export function roomLightSheetHeight(cubeSize: number): number {
  return 4 * 2 ** Math.floor(Math.log2(Math.max(1, cubeSize)));
}

/**
 * The room light as it is before the first capture has been taken: a sheet of the same kind and the same height
 * as a captured one, black all over. A material that holds it from mount is built once, in the form it keeps
 * when the first capture arrives (USE_ENVMAP, ENVMAP_TYPE_CUBE_UV and the CUBEUV sizes do not change), so the
 * first capture builds no program inside a frame. Black mirrors nothing: the picture before the first capture is
 * the same as with no room light at all.
 */
export function createRoomLightBeforeFirstCapture(cubeSize: number): THREE.DataTexture {
  const height = roomLightSheetHeight(cubeSize);
  const sheet = new THREE.DataTexture(new Uint8Array(4 * height), 1, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  sheet.name = 'gallery_room_light_before_first_capture';
  sheet.mapping = THREE.CubeUVReflectionMapping;
  sheet.colorSpace = THREE.LinearSRGBColorSpace;
  sheet.magFilter = THREE.LinearFilter;
  sheet.minFilter = THREE.LinearFilter;
  sheet.generateMipmaps = false;
  sheet.needsUpdate = true;
  return sheet;
}

export interface GalleryEnvCaptureOptions {
  /**
   * Job 494xl item 5 (Ruling 538vz): give every registered material the room light from mount (black until the
   * first capture), so its program is built once. The game's own capture asks for it (index.ts).
   */
  readonly roomLightFromMount?: boolean;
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
  options: GalleryEnvCaptureOptions = {},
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
  // Ruling 538qz item 2: the fire points are no part of the room. They are a light aid, drawn only into the picture
  // of the room that the gold reflects and never into the visitor's picture, so they have no row in
  // parts/PARTS.json. They hang in the game's tree only while a capture draws: no walk of the tree outside a
  // capture (the stand-in flag pass, the mesh inventory) meets them. Where they hang is the group the Gallery
  // handed them to (src/world/gallery/index.ts), learned when they are taken down.
  let firePointsHome: THREE.Object3D | null = null;
  const takeDownFirePoints = (): void => {
    const home = firePointsGroup.parent;
    if (!home) return;
    firePointsHome = home;
    home.remove(firePointsGroup);
    // Down, they are in no room: whatever the room switch (src/scene/roomCulling.ts) kept of them is given back.
    setSubtreeDrawn(firePointsGroup, true);
  };
  const hangFirePoints = (): void => {
    const home = firePointsHome;
    if (!home || firePointsGroup.parent) return;
    home.add(firePointsGroup);
    // As when they stayed in the tree: they are in or out with their room. A room that is out (the room switch
    // puts every node of it on no layer) takes them out by the same switch, so the capture's own draw, which sets
    // the rooms for its own camera, puts them back with the room.
    if (home.layers.mask === 0) setSubtreeDrawn(firePointsGroup, false);
    firePointsGroup.updateMatrixWorld(true);
  };
  const firePointGeom = new THREE.SphereGeometry(0.11, 10, 8);
  const firePointMeshes: THREE.Mesh[] = [];
  const firePointMats: THREE.MeshBasicMaterial[] = [];
  const addFirePoint = (): THREE.Mesh => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1, 1, 1),
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(firePointGeom, mat);
    mesh.frustumCulled = false;
    firePointsGroup.add(mesh);
    firePointMeshes.push(mesh);
    firePointMats.push(mat);
    return mesh;
  };
  // Mail 672 point 3 (Ruling 538lu item 3, play defect): the fire points' program is made by the first room
  // capture, not by the capture in the frame a torch is lit. A fire point is hidden while its torch is out, so with
  // every torch out a capture draws none and three makes no program for them. Until a capture has drawn the room
  // with a fire point in it, a capture with every fire out borrows the first point and draws it with no size: it
  // covers no pixel, so the captured room is the same. The engine's ready step cannot do this: it compiles for
  // the visitor's picture, and the points are drawn only into the room capture, a different program for three.
  let firePointProgramMade = false;
  let firePointLent: THREE.Mesh | null = null;
  const lendFirePoint = (): void => {
    if (firePointProgramMade || firePointLent) return;
    if (firePointMeshes.some((m) => m.visible)) return;
    let mesh = firePointMeshes[0];
    if (!mesh) {
      mesh = addFirePoint();
      mesh.visible = false;
    }
    mesh.scale.setScalar(0);
    mesh.visible = true;
    firePointLent = mesh;
  };
  const returnFirePoint = (): void => {
    const mesh = firePointLent;
    if (!mesh) return;
    firePointLent = null;
    mesh.visible = false;
    mesh.scale.setScalar(1);
  };

  const materials = new Set<THREE.MeshStandardMaterial>();
  const goldTargets = new Map<string, GoldCaptureTarget>();
  const perGoldEnvTargets = new Map<string, THREE.WebGLRenderTarget>();
  // Live-mode (non-exactFrames, non-perGold) PMREM cache keyed by lit-fire bitstring (Ruling 538kq Item 4).
  // Reuses already-captured zone PMREM targets when a lit pattern is revisited instead of burning 6 cube faces + PMREM.
  const MAX_ZONE_ENV_CACHE = 6;
  const zoneEnvCache = new Map<string, THREE.WebGLRenderTarget>();
  const flushes: Array<(renderer: THREE.WebGLRenderer) => void> = [];
  const sumsBeforePicture = createSumBeforePicture();

  let pmrem: THREE.PMREMGenerator | null = null;
  let zoneEnvTarget: THREE.WebGLRenderTarget | null = null;
  let zoneDirty = mirror > 0;
  let perGoldDirty = mirror > 0;
  let zoneFaceStep = -1;
  /** The blur of the six faces, a share in each drawn frame (blurSpread.ts, Ruling 538hy); null when none is under way. */
  let zoneBlur: BlurSpread | null = null;
  /** Meshes awaiting offscreen cube-target `compileAsync` before Face 0 draws (prevents synchronous doorway/escape stalls). */
  let zoneCompileQueue: THREE.Object3D[] | null = null;
  let zoneCompileInFlight = false;
  let zoneCompileCooldown = 0;
  let zoneCompileGen = 0;
  const compiledCubeMaterials = new WeakMap<THREE.Material, string>();
  const CUBE_COMPILE_BATCH_SIZE = 1;
  let spreadRanThisPass = false;
  let capturing = false;
  /** The viewport that stood when a capture began (one capture at a time: see `capturing`). */
  const standingViewport = new THREE.Vector4();
  const prevScissor = new THREE.Vector4();
  let tier = detectInitialTier();
  const exactFrames = detectExactFrames();
  let perGoldAllowed = look.filmPerGoldCapture;
  let lastLitKey = '';
  let lastTick = -1;
  let zoneCaptureCount = 0;
  let zoneCacheHits = 0;
  let perGoldCaptureCount = 0;

  let lastStats: GalleryEnvCaptureStats = {
    tier,
    mode: 'zone',
    perGoldTargetsCaptured: 0,
    zoneCaptureCount: 0,
    perGoldCaptureCount: 0,
    gpuBytes: cubeBytesEach * 2,
    zoneCacheHits: 0,
    zoneCacheSize: 0,
  };

  /** The room light before the first capture (black), held by the materials from mount; null when not asked for. */
  const roomLightAtMount =
    options.roomLightFromMount === true && mirror > 0 ? createRoomLightBeforeFirstCapture(size) : null;
  const giveRoomLightAtMount = (mat: THREE.MeshStandardMaterial): void => {
    if (roomLightAtMount === null || mat.envMap !== null) return;
    mat.envMap = roomLightAtMount;
    mat.envMapIntensity = mirror;
  };

  const applyEnv = (mat: THREE.MeshStandardMaterial, tex: THREE.Texture, intensity: number): void => {
    const prevEnv = mat.envMap;
    if (prevEnv !== tex || mat.envMapIntensity !== intensity) {
      // Only trigger shader program re-validation when USE_ENVMAP presence or mapping type changes.
      const structureChanged = prevEnv === null || prevEnv.mapping !== tex.mapping;
      mat.envMap = tex;
      mat.envMapIntensity = intensity;
      if (structureChanged) mat.needsUpdate = true;
    }
  };

  const isTargetCached = (target: THREE.WebGLRenderTarget | null): boolean => {
    if (!target) return false;
    for (const cached of zoneEnvCache.values()) {
      if (cached === target) return true;
    }
    return false;
  };

  const clearZoneEnvCache = (): void => {
    for (const target of zoneEnvCache.values()) {
      if (target !== zoneEnvTarget) target.dispose();
    }
    zoneEnvCache.clear();
  };

  const storeZoneEnvCache = (key: string, target: THREE.WebGLRenderTarget): void => {
    const existing = zoneEnvCache.get(key);
    if (existing && existing !== target) {
      if (existing !== zoneEnvTarget) existing.dispose();
      zoneEnvCache.delete(key);
    }
    zoneEnvCache.set(key, target);
    while (zoneEnvCache.size > MAX_ZONE_ENV_CACHE) {
      const oldestKey = zoneEnvCache.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = zoneEnvCache.get(oldestKey)!;
      zoneEnvCache.delete(oldestKey);
      if (oldest !== zoneEnvTarget && oldest !== target) oldest.dispose();
    }
  };

  const applyZoneEnvToAll = (target: THREE.WebGLRenderTarget): void => {
    for (const mat of materials) {
      applyEnv(mat, target.texture, mirror);
    }
    for (const gold of goldTargets.values()) {
      if (gold.uniforms) gold.uniforms.uGalleryLocalCapture.value = 0.0;
      for (const mat of gold.materials) applyEnv(mat, target.texture, mirror);
    }
  };

  const setLitFires = (
    positions: readonly (readonly [number, number, number])[],
    litFlags: readonly boolean[],
    tick: number,
    seed: number,
  ): void => {
    // The Gallery hands the group to its own group and then tells the fires: from here on the points are down.
    if (!capturing) takeDownFirePoints();
    while (firePointMeshes.length < positions.length) addFirePoint();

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
      const wantPerGoldNow = tier === 'film' && perGoldAllowed && goldTargets.size > 0;
      const canUseLiveCache = typeof window !== 'undefined' && !exactFrames && !wantPerGoldNow && mirror > 0;
      const cached = canUseLiveCache ? zoneEnvCache.get(litKey) : undefined;
      if (cached) {
        // Refresh LRU order and apply immediately with zero cube faces and zero PMREM passes.
        zoneEnvCache.delete(litKey);
        zoneEnvCache.set(litKey, cached);
        zoneEnvTarget = cached;
        zoneDirty = false;
        zoneFaceStep = -1;
        dropZoneCompile();
        zoneCacheHits += 1;
        applyZoneEnvToAll(cached);
        lastStats = {
          tier,
          mode: 'zone',
          perGoldTargetsCaptured: 0,
          zoneCaptureCount,
          perGoldCaptureCount,
          gpuBytes: computeGpuBytes(),
          zoneCacheHits,
          zoneCacheSize: zoneEnvCache.size,
        };
      } else {
        // Cancel any in-flight spread capture for the stale lit pattern so we don't burn a PMREM pass on it.
        zoneFaceStep = -1;
        dropZoneCompile();
        zoneDirty = mirror > 0;
      }
      perGoldDirty = mirror > 0;
    } else if (tick !== lastTick) {
      const retake = mirrorRetakeOnTick({ exactFrames, tier, perGoldAllowed, anyLit: litKey.includes('1') });
      if (retake.zone) zoneDirty = mirror > 0;
      if (retake.perGold) perGoldDirty = mirror > 0;
    }
    lastTick = tick;
  };

  const computeGpuBytes = (): number => {
    let total = cubeBytesEach * 2;
    const seen = new Set<THREE.WebGLRenderTarget>();
    if (zoneEnvTarget) {
      seen.add(zoneEnvTarget);
      total += estimatePmremBytes(zoneEnvTarget);
    }
    for (const t of zoneEnvCache.values()) {
      if (!seen.has(t)) {
        seen.add(t);
        total += estimatePmremBytes(t);
      }
    }
    for (const t of perGoldEnvTargets.values()) total += estimatePmremBytes(t);
    return total;
  };

  /** Drops a blur that is under way (its unfinished target with it); the room light in use is not touched. */
  const dropZoneBlur = (): void => {
    zoneBlur?.cancel();
    zoneBlur = null;
  };

  /** Cancels any pending cube-target async shader pre-compile so stale promises are ignored. */
  const dropZoneCompile = (): void => {
    zoneCompileGen += 1;
    zoneCompileQueue = null;
    zoneCompileInFlight = false;
    zoneCompileCooldown = 0;
  };

  const cubeFogSig = (scene: THREE.Scene): string =>
    scene.fog instanceof THREE.FogExp2 ? 'exp2' : scene.fog instanceof THREE.Fog ? 'lin' : 'none';

  const collectUncachedCubeMeshes = (
    scene: THREE.Scene,
    fogSig: string,
    faceCam: THREE.Camera,
  ): THREE.Object3D[] => {
    const out: THREE.Object3D[] = [];
    const queuedMats = new Set<THREE.Material>();
    const camMask = faceCam.layers.mask;
    const visit = (obj: THREE.Object3D): void => {
      if (!obj.visible || obj.name === 'explorer-hands') return;
      const matProp = (obj as THREE.Mesh).material;
      if (matProp && (obj.layers.mask & camMask) !== 0) {
        const list = Array.isArray(matProp) ? matProp : [matProp];
        let needsCompile = false;
        for (const m of list) {
          if (!m) continue;
          const key = `${fogSig}|${m.version}`;
          if (compiledCubeMaterials.get(m) !== key && !queuedMats.has(m)) {
            queuedMats.add(m);
            needsCompile = true;
          }
        }
        if (needsCompile) out.push(obj);
      }
      const children = obj.children;
      for (let i = 0; i < children.length; i++) visit(children[i]!);
    };
    visit(scene);
    return out;
  };

  const markCubeMaterialsCompiled = (objs: readonly THREE.Object3D[], fogSig: string): void => {
    for (const obj of objs) {
      const matProp = (obj as THREE.Mesh).material;
      if (!matProp) continue;
      const list = Array.isArray(matProp) ? matProp : [matProp];
      for (const m of list) {
        if (m) compiledCubeMaterials.set(m, `${fogSig}|${m.version}`);
      }
    }
  };

  const update = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void => {
    if (scene.userData?.skipEnvCapture === true) return;
    const wantPerGold = tier === 'film' && perGoldAllowed && goldTargets.size > 0;
    const liveSpread = typeof window !== 'undefined' && !exactFrames && !wantPerGold;

    if (!liveSpread && (zoneFaceStep >= 0 || zoneCompileQueue !== null || zoneCompileInFlight)) {
      dropZoneBlur();
      dropZoneCompile();
      zoneFaceStep = -1;
      zoneDirty = mirror > 0;
    }

    if (liveSpread && mirror > 0) {
      if (capturing || spreadRanThisPass) return;
      // A new set of lit fires ends the capture under way (setLitFires: a cached room light, or the faces from the
      // first again). A blur of the set before is dropped with it: none of it is shown, the room light in use stays.
      if (zoneFaceStep < 0 && zoneBlur) dropZoneBlur();
      if (!zoneDirty && zoneFaceStep < 0 && !zoneCompileQueue && !zoneCompileInFlight) return;
      if (zoneCompileInFlight) return;
      if (zoneCompileCooldown > 0) {
        spreadRanThisPass = true;
        queueMicrotask(() => {
          spreadRanThisPass = false;
        });
        zoneCompileCooldown -= 1;
        return;
      }
      const camPos = new THREE.Vector3();
      camera.getWorldPosition(camPos);
      // Never run Gallery cubemap compile, face draws, or PMREM blur while the player is in
      // Hall of Pillars or timing the Chasm Bridge pendulum blades (Area 5 spans z = -54.0..-65.0,
      // Blade 4 at z = -61.9); wait until reaching the far ledge (z <= -63.5) and pause if
      // stepping back onto the blade span (z > -63.5), matching the Burial pause at z < -105.0.
      if (camPos.z > -63.5) return;
      // Pause live Gallery cubemap/PMREM captures while the player is inside the Burial Chamber
      // (Gallery ends at z = -104.5, Burial begins at z = -105.0) so Gallery mirror updates never
      // stall the Burial lid slide; resumes cleanly if the player returns toward the Gallery.
      if (camPos.z < -105.0) return;
      const canCompileAsync = typeof renderer.compileAsync === 'function';
      const startingNewCapture = zoneDirty && zoneFaceStep < 0 && !zoneCompileQueue;
      if (startingNewCapture && !canCompileAsync) {
        zoneDirty = false;
        zoneFaceStep = 0;
      }
      // Every gallery arch mesh invokes envCapture.update() inside its onBeforeRender hook
      // within the same outer renderer.render() call. Guard so at most one compile batch, one cube face,
      // or one PMREM blur step runs per outer render frame; microtask resets before the next frame.
      spreadRanThisPass = true;
      queueMicrotask(() => {
        spreadRanThisPass = false;
      });
      capturing = true;
      const prevTarget = renderer.getRenderTarget();
      // This step is drawn from inside the visitor's picture, for a headset from inside one eye: that eye's
      // viewport is kept and put back with the target (standingViewport.ts, Ruling 538ev).
      const heldViewport = readStandingViewport(renderer, standingViewport);
      const hasScissor =
        typeof renderer.getScissorTest === 'function' &&
        typeof renderer.getScissor === 'function' &&
        typeof renderer.setScissorTest === 'function' &&
        typeof renderer.setScissor === 'function';
      const prevScissorTest = hasScissor ? renderer.getScissorTest() : false;
      if (hasScissor) renderer.getScissor(prevScissor);
      const prevXr = renderer.xr.enabled;
      const prevShadow = renderer.shadowMap.autoUpdate;
      renderer.xr.enabled = false;
      renderer.shadowMap.autoUpdate = false;
      if (hasScissor) renderer.setScissorTest(false);
      hangFirePoints();
      firePointsGroup.visible = true;
      lendFirePoint();
      try {
        if (
          canCompileAsync &&
          (startingNewCapture ||
            (zoneCompileQueue && zoneCompileQueue.length > 0) ||
            (zoneFaceStep >= 0 && zoneFaceStep < 6))
        ) {
          if (zoneCubeCamera.coordinateSystem !== renderer.coordinateSystem) {
            zoneCubeCamera.coordinateSystem = renderer.coordinateSystem;
            zoneCubeCamera.updateCoordinateSystem();
          }
          zoneCubeCamera.updateMatrixWorld();
          const faceCam = zoneCubeCamera.children[0] as THREE.PerspectiveCamera;
          const fogSig = cubeFogSig(scene);
          const savedIntensity: Array<{ mat: THREE.MeshStandardMaterial; envMapIntensity: number }> = [];
          for (const mat of materials) {
            if (mat.envMapIntensity !== 0) {
              savedIntensity.push({ mat, envMapIntensity: mat.envMapIntensity });
              mat.envMapIntensity = 0;
            }
          }
          for (const target of goldTargets.values()) {
            if (target.uniforms) target.uniforms.uGalleryLocalCapture.value = 0.0;
          }
          // Run scene.onBeforeRender(faceCam) so roomCullStack applies localRoomOnly + K=14 point lights
          // identically to renderer.render(scene, faceCam), then restore via scene.onAfterRender in finally.
          const emptyGeo = firePointGeom;
          const emptyMat = firePointMats[0] ?? (materials.values().next().value as THREE.Material);
          scene.onBeforeRender(renderer, scene, faceCam, emptyGeo, emptyMat, firePointsGroup);
          try {
            if (startingNewCapture) {
              zoneDirty = false;
              zoneCompileQueue = collectUncachedCubeMeshes(scene, fogSig, faceCam);
            } else if (!zoneCompileQueue && zoneFaceStep >= 0 && zoneFaceStep < 6) {
              const newlyVisible = collectUncachedCubeMeshes(scene, fogSig, faceCam);
              if (newlyVisible.length > 0) {
                zoneCompileQueue = newlyVisible;
              }
            }
            const batch = zoneCompileQueue ? zoneCompileQueue.splice(0, CUBE_COMPILE_BATCH_SIZE) : [];
            if (batch.length > 0) {
              renderer.setRenderTarget(zoneCubeTarget, 0);
              const gen = zoneCompileGen;
              zoneCompileInFlight = true;
              const promises = batch.map((obj) =>
                renderer.compileAsync(obj, faceCam, scene).then(
                  () => undefined,
                  () => undefined,
                ),
              );
              void Promise.all(promises).then(() => {
                if (gen !== zoneCompileGen) return;
                markCubeMaterialsCompiled(batch, fogSig);
                zoneCompileInFlight = false;
                zoneCompileCooldown = renderer.xr?.isPresenting === true ? 24 : 1;
                if (zoneCompileQueue && zoneCompileQueue.length === 0) {
                  zoneCompileQueue = null;
                  if (zoneFaceStep < 0) zoneFaceStep = 0;
                }
              });
              return;
            }
            zoneCompileQueue = null;
            if (zoneFaceStep < 0) zoneFaceStep = 0;
          } finally {
            scene.onAfterRender(renderer, scene, faceCam, emptyGeo, emptyMat, firePointsGroup);
            for (const entry of savedIntensity) {
              entry.mat.envMapIntensity = entry.envMapIntensity;
            }
          }
        }
        if (zoneFaceStep === 0) {
          for (const flush of flushes) flush(renderer);
        }
        pmrem = pmrem ?? new THREE.PMREMGenerator(renderer);
        if (zoneFaceStep >= 0 && zoneFaceStep < 6) {
          // Zero out reflection contribution via the envMapIntensity uniform without clearing mat.envMap
          // or setting mat.needsUpdate = true, avoiding USE_ENVMAP shader-variant recompiles during live captures.
          const savedIntensity: Array<{ mat: THREE.MeshStandardMaterial; envMapIntensity: number }> = [];
          for (const mat of materials) {
            if (mat.envMapIntensity !== 0) {
              savedIntensity.push({ mat, envMapIntensity: mat.envMapIntensity });
              mat.envMapIntensity = 0;
            }
          }
          for (const target of goldTargets.values()) {
            if (target.uniforms) target.uniforms.uGalleryLocalCapture.value = 0.0;
          }
          const handsGroup = scene.getObjectByName('explorer-hands');
          const handsWereVisible = handsGroup ? handsGroup.visible : false;
          if (handsGroup && handsWereVisible) handsGroup.visible = false;
          try {
            // Keep all 6 face cameras aimed (+X/-X/+Y/-Y/+Z/-Z) when drawing faces individually
            // without calling CubeCamera.update() (Three 0.185 defaults coordinateSystem to null).
            if (zoneCubeCamera.coordinateSystem !== renderer.coordinateSystem) {
              zoneCubeCamera.coordinateSystem = renderer.coordinateSystem;
              zoneCubeCamera.updateCoordinateSystem();
            }
            zoneCubeCamera.updateMatrixWorld();
            const faceCam = zoneCubeCamera.children[zoneFaceStep] as THREE.PerspectiveCamera;
            renderer.setRenderTarget(zoneCubeTarget, zoneFaceStep);
            renderer.render(scene, faceCam);
            firePointProgramMade = true;
          } finally {
            if (handsGroup && handsWereVisible) handsGroup.visible = true;
            for (const entry of savedIntensity) {
              entry.mat.envMapIntensity = entry.envMapIntensity;
            }
          }
          zoneFaceStep += 1;
          if (renderer.xr?.isPresenting === true) {
            zoneCompileCooldown = 8;
          }
        } else {
          // The blur: a share of three's passes in each drawn frame where the generator allows it, three's own one
          // call where it does not. The old room light stays on every material until the last share is drawn.
          // The first room light has no old one to stand in for it, so it is blurred in the one call and is on the
          // materials in the seventh frame, as before the spread (Ruling 538li).
          let nextZone: THREE.WebGLRenderTarget | null;
          if (zoneEnvTarget && canSpreadBlur(pmrem)) {
            zoneBlur = zoneBlur ?? createBlurSpread(pmrem, zoneCubeTarget.texture);
            nextZone = zoneBlur.step();
          } else {
            nextZone = pmrem.fromCubemap(zoneCubeTarget.texture);
          }
          if (nextZone) {
            zoneBlur = null;
            applyZoneEnvToAll(nextZone);
            const prevZone = zoneEnvTarget;
            zoneEnvTarget = nextZone;
            storeZoneEnvCache(lastLitKey, nextZone);
            if (prevZone && prevZone !== nextZone && !isTargetCached(prevZone)) {
              prevZone.dispose();
            }
            zoneCaptureCount += 1;
            zoneFaceStep = -1;
            lastStats = {
              tier,
              mode: 'zone',
              perGoldTargetsCaptured: 0,
              zoneCaptureCount,
              perGoldCaptureCount,
              gpuBytes: computeGpuBytes(),
              zoneCacheHits,
              zoneCacheSize: zoneEnvCache.size,
            };
          }
        }
      } catch (err) {
        dropZoneBlur();
        dropZoneCompile();
        zoneFaceStep = -1;
        if (typeof console !== 'undefined') console.warn('[gallery-lighting] env capture failed:', err);
      } finally {
        firePointsGroup.visible = false;
        returnFirePoint();
        takeDownFirePoints();
        renderer.xr.enabled = prevXr;
        renderer.shadowMap.autoUpdate = prevShadow;
        renderer.setRenderTarget(prevTarget);
        if (heldViewport) restoreStandingViewport(renderer, standingViewport);
        if (hasScissor) {
          renderer.setScissor(prevScissor);
          renderer.setScissorTest(prevScissorTest);
        }
        capturing = false;
      }
      return;
    }

    const needZone = zoneDirty;
    const needPerGold = wantPerGold && (perGoldDirty || needZone);
    if ((!needZone && !needPerGold) || capturing || mirror <= 0) return;

    zoneDirty = false;
    perGoldDirty = false;
    capturing = true;

    const prevTarget = renderer.getRenderTarget();
    const heldViewport = readStandingViewport(renderer, standingViewport);
    const hasScissor =
      typeof renderer.getScissorTest === 'function' &&
      typeof renderer.getScissor === 'function' &&
      typeof renderer.setScissorTest === 'function' &&
      typeof renderer.setScissor === 'function';
    const prevScissorTest = hasScissor ? renderer.getScissorTest() : false;
    if (hasScissor) renderer.getScissor(prevScissor);
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    if (hasScissor) renderer.setScissorTest(false);
    hangFirePoints();
    firePointsGroup.visible = true;
    lendFirePoint();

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
        const handsGroupSync = scene.getObjectByName('explorer-hands');
        const handsSyncWereVisible = handsGroupSync ? handsGroupSync.visible : false;
        if (handsGroupSync && handsSyncWereVisible) handsGroupSync.visible = false;
        try {
          zoneCubeCamera.update(renderer, scene);
          firePointProgramMade = true;
        } finally {
          if (handsGroupSync && handsSyncWereVisible) handsGroupSync.visible = true;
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
        const prevZone = zoneEnvTarget;
        zoneEnvTarget = nextZone;
        if (prevZone && prevZone !== nextZone && !isTargetCached(prevZone)) {
          prevZone.dispose();
        }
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
            firePointProgramMade = true;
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
    returnFirePoint();
    takeDownFirePoints();
    renderer.xr.enabled = prevXr;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.setRenderTarget(prevTarget);
    if (heldViewport) restoreStandingViewport(renderer, standingViewport);
    if (hasScissor) {
      renderer.setScissor(prevScissor);
      renderer.setScissorTest(prevScissorTest);
    }
    const viewport = (camera as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 }).viewport;
    if (viewport !== undefined) renderer.state.viewport(viewport);
    capturing = false;
  };

  return {
    firePointsGroup,
    registerMaterial: (mat) => {
      materials.add(mat);
      if (zoneEnvTarget) applyEnv(mat, zoneEnvTarget.texture, mirror);
      else {
        giveRoomLightAtMount(mat);
        zoneDirty = mirror > 0;
      }
    },
    registerGoldTarget: (target) => {
      goldTargets.set(target.id, target);
      for (const mat of target.materials) {
        materials.add(mat);
        if (zoneEnvTarget) applyEnv(mat, zoneEnvTarget.texture, mirror);
        else giveRoomLightAtMount(mat);
      }
      clearZoneEnvCache();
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
    registerPrePass: (mesh, sum) => sumsBeforePicture.register(mesh, sum),
    runPrePass: (renderer, scene, camera) => {
      sumsBeforePicture.run(renderer, scene, camera);
    },
    flushSums: (renderer) => {
      for (const flush of flushes) flush(renderer);
    },
    setTier: (nextTier) => {
      if (nextTier !== tier) {
        tier = nextTier;
        clearZoneEnvCache();
        dropZoneBlur();
        dropZoneCompile();
        zoneFaceStep = -1;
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
    markCubeMaterialsWarmed: (roots, scene) => {
      const fogSig = cubeFogSig(scene);
      for (const root of roots) {
        root.traverse((obj) => {
          const matProp = (obj as THREE.Mesh).material;
          if (!matProp) return;
          const list = Array.isArray(matProp) ? matProp : [matProp];
          for (const m of list) {
            if (m) compiledCubeMaterials.set(m, `${fogSig}|${m.version}`);
          }
        });
      }
    },
    warmupFirePointProgram: (renderer, scene, camera) => {
      if (firePointProgramMade || mirror <= 0) return;
      const fogSig = cubeFogSig(scene);
      const prevTarget = renderer.getRenderTarget();
      const prevToneMapping = renderer.toneMapping;
      hangFirePoints();
      firePointsGroup.visible = true;
      lendFirePoint();
      try {
        renderer.setRenderTarget(zoneCubeTarget, 0);
        renderer.toneMapping = THREE.NoToneMapping;
        if (typeof renderer.compile === 'function') {
          renderer.compile(firePointsGroup, camera, scene);
        }
        for (const m of firePointMats) {
          compiledCubeMaterials.set(m, `${fogSig}|${m.version}`);
        }
        firePointProgramMade = true;
      } finally {
        returnFirePoint();
        firePointsGroup.visible = false;
        takeDownFirePoints();
        renderer.toneMapping = prevToneMapping;
        renderer.setRenderTarget(prevTarget);
      }
    },
    getStats: () => lastStats,
    dispose: () => {
      spreadRanThisPass = false;
      dropZoneBlur();
      dropZoneCompile();
      sumsBeforePicture.clear();
      const disposed = new Set<THREE.WebGLRenderTarget>();
      for (const t of zoneEnvCache.values()) {
        if (!disposed.has(t)) {
          disposed.add(t);
          t.dispose();
        }
      }
      zoneEnvCache.clear();
      if (zoneEnvTarget && !disposed.has(zoneEnvTarget)) {
        zoneEnvTarget.dispose();
      }
      zoneEnvTarget = null;
      for (const t of perGoldEnvTargets.values()) t.dispose();
      perGoldEnvTargets.clear();
      pmrem?.dispose();
      roomLightAtMount?.dispose();
      zoneCubeTarget.dispose();
      goldCubeTarget.dispose();
      firePointGeom.dispose();
      for (const m of firePointMats) m.dispose();
    },
  };
}

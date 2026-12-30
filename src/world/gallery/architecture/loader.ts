// Loader for the hall of the Gallery of Kings (Area 7): pillars, plinths, walls, ceiling, beams, floor,
// wall torches and the walker's torch holder. The meshes, maps and sheets of baked light lie under
// public/assets/gallery/architecture/. Nothing is fetched from another host.
//
// Uses the unified Gallery lighting law (src/world/gallery/lighting.ts):
// - Each torch's light is a sheet of its own (lightmaps/torch_<side>_<n>.png, Phase 0 RGBM power 4).
// - The sheets of lit torches are summed into one half-float sheet, tinted by look.file / lightmaps.json.
// - Gold and glazed stone mirror the shared room capture (GalleryEnvCapture), re-made when fires change.

import * as THREE from 'three';
import { isPartStandIn } from '../../../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { resolveHostedAssetUrl } from '../../../core/assetUrl';
import { createSouthDoorwayScissor } from './doorwayScissor';
import { createShellLinerFromModel, GALLERY_SHELL_LINER } from './shellLiner';
import { addDecodedCopy, createPicturesAhead, type PictureSource } from './picturesAhead';
import {
  allowOneFireUploadThisFrame,
  enqueueFireTextureUpload,
  pumpFireTextureUpload,
} from '../kings/fireUpload';
import {
  applyGalleryGrounding,
  applyGalleryCeilingBounce,
  applyGalleryUpperShade,
  createGalleryForeFill,
  createGalleryAir,
  createGalleryCeilingOpening,
  createGalleryPolishUniforms,
  GALLERY_POLISH,
  readGalleryAirMade,
  setGalleryPolishLit,
  type GalleryCeilingOpeningRig,
} from '../polish';
import {
  applyGalleryFireLight,
  computeBakeTint,
  createGalleryEnvCapture,
  createGalleryLampList,
  createGalleryLightUniforms,
  GALLERY_LIGHTING_CONFIG,
  GALLERY_NO_LIGHT_CAP,
  type GalleryEnvCapture,
  type GalleryLampList,
  type GalleryLightUniforms,
} from '../lighting';
import { buildPlinthRubbleMesh } from './rubble';
import { applyFirelightFalloff, groundSandPour } from './firelightFalloff';
import { applyHallVariety } from './hallVariety';
import { createPourHalo, pourHaloMistFromAir } from './pourHalo';
import { readStandingViewport, restoreStandingViewport } from '../standingViewport';
import { noteLateStepUpViewer } from '../kings/lateStepUp';
import { arrivalFade, readOnTheSide } from '../sideReads';
import { createSumProgramAhead } from './sumProgramAhead';

export const ARCH_BASE_URL = '/assets/gallery/architecture';
/** The crack's jagged line is part of the hall's form: one fixed seed, the same in every run. */
export const GALLERY_CRACK_SEED = 7;
export const ARCH_RGBM_POWER = 4;

/** Distances of the fixed torches' live lights in the scene (all torches share look.file distance 14.5 m). */
export const ARCH_FIXED_LIGHT_DISTANCES: readonly [number, number] = [
  GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
  GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
];
/** All fixed torches share the common live specular scale from config/look.json. */
export const ARCH_BAY1_GLINT_SCALE = GALLERY_LIGHTING_CONFIG.torchLiveSpecularScale;

export interface ArchPartDef {
  readonly glb: string;
  readonly triangles: number;
  readonly maps: readonly [number, number];
  readonly wrap: boolean;
  /** The part whose maps this part reads (itself, unless it shares another part's set). */
  readonly mapsOf?: string;
  /** The albedo carries alpha (cobwebs): drawn see-through, from both sides, after the solid parts. */
  readonly alpha?: boolean;
}

export interface ArchPlacement {
  readonly id: string;
  readonly part: string;
  readonly position: readonly [number, number, number];
  readonly turnYDeg: number;
  /** x, y, w, h in the sheet of baked light, v up. */
  readonly lightmapRect: readonly [number, number, number, number];
  /** Shift of the first UV set for this placing (the right wall's painting is slid to its own pillars). */
  readonly uvOffset?: readonly [number, number];
  /** Set where the placing has no rectangle of its own and reads the baked light of a neighbour of this part. */
  readonly lightFrom?: string;
}

export interface ArchPlacementFile {
  readonly parts: Record<string, ArchPartDef>;
  readonly placements: readonly ArchPlacement[];
}

export interface ArchLightLayer {
  readonly id: string;
  readonly name: string;
  /** Index in the gallery's sixteen torches (left 2..9 are 0..7, right 2..9 are 8..15). */
  readonly torchIndex: number;
  readonly firePosition: readonly [number, number, number];
  readonly file: string;
  readonly range: number;
  /** packed4_pow4: channel index (0..3 = r, g, b, a) holding this torch. */
  readonly channel?: number;
}

export interface ArchLightFile {
  readonly encoding: 'rgbm_pow4' | 'packed4_pow4';
  readonly power: number;
  readonly premultiplyAlpha: boolean;
  readonly width: number;
  readonly height: number;
  readonly lightColor?: readonly [number, number, number];
  readonly layers: readonly ArchLightLayer[];
}

/** No cap on the baked light of a part, and the cap on the torch's own body (linear, after the tint). */
export const ARCH_NO_LIGHT_CAP = GALLERY_NO_LIGHT_CAP;
export const ARCH_TORCH_LIGHT_CAP = GALLERY_LIGHTING_CONFIG.torchLightCap;

/** From this far before the south end wall's front (m) its list leaves the fixed torches' glint out; nearer, and behind, it is kept. */
export const ARCH_WALL_GLINT_FROM_M = 0.3;

/** Where the zone picture that the gold mirrors is taken: the aisle, among the six torches LOOK has lit. */
export const ARCH_MIRROR_AT: readonly [number, number, number] = GALLERY_LIGHTING_CONFIG.zoneMirrorAt;

/** Which of the kit's parts each mesh serves (parts/PARTS.json ids, as the first bay names them). */
export const ARCH_PART_IDS: Record<string, string> = {
  pillar: 'gallery.gilded-pillars',
  plinth: 'gallery.plinths-under-the-kings',
  plinth_broken: 'gallery.broken-plinth-and-rubble-under-the-toppled-king',
  sand: 'gallery.sand-drifts-along-the-walls',
  wall_side: 'gallery.painted-side-walls-of-the-gallery',
  end_wall: 'gallery.painted-side-walls-of-the-gallery',
  end_wall_south: 'gallery.painted-side-walls-of-the-gallery',
  beam: 'gallery.beams-along-the-gallery-with-a-row-of-small-upri',
  ceiling: 'gallery.star-painted-ceilings',
  ceiling_crack: 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s',
  floor: 'gallery.floor-flagstones',
  torch: 'gallery.wall-torches-in-holders',
  torch_holder: 'gallery.wall-torches-in-holders',
  cobweb: 'gallery.cobwebs',
};

/** Where a point of a placing's second UV set (glTF, v down) lies in the summed sheet (texture space, v down). */
export function lightmapUv(
  uv1: readonly [number, number],
  rect: readonly [number, number, number, number],
): [number, number] {
  const u = rect[0] + uv1[0] * rect[2];
  const vUp = rect[1] + (1 - uv1[1]) * rect[3];
  return [u, 1 - vUp];
}

/** The matrix of one placing: turned about y, then moved to its place. */
export function placementMatrix(p: ArchPlacement): THREE.Matrix4 {
  const m = new THREE.Matrix4().makeRotationY((p.turnYDeg * Math.PI) / 180);
  m.setPosition(p.position[0], p.position[1], p.position[2]);
  return m;
}

/** Deterministic flicker of one torch's baked light (never Math.random, never the wall clock). */
export function torchFlicker(torchIndex: number, timeS: number): number {
  const a = Math.sin(timeS * 9.7 + torchIndex * 2.399) * 0.045;
  const b = Math.sin(timeS * 23.1 + torchIndex * 1.618) * 0.025;
  return 1 + a + b;
}

export interface ArchLightUniforms {
  uArchLight: { value: THREE.Texture | null };
  uArchGain: { value: number };
  uArchGlow: { value: number };
  uArchFixed: { value: THREE.Vector3 };
  uArchEnv: { value: number };
  uArchTint: { value: THREE.Vector3 };
}

/**
 * Compatibility wrapper around the unified `applyGalleryFireLight` for architecture instanced meshes
 * and unit tests that construct `ArchLightUniforms`.
 */
export function applyArchLight(
  material: THREE.MeshStandardMaterial,
  uniforms: ArchLightUniforms,
  maxLight = ARCH_NO_LIGHT_CAP,
): void {
  const unified: GalleryLightUniforms = {
    uGalleryLight: uniforms.uArchLight,
    uGalleryRange: { value: 1.0 },
    uGalleryIntensity: { value: 1.0 },
    uGalleryGain: uniforms.uArchGain,
    uGalleryGlow: uniforms.uArchGlow,
    uGalleryGoldGlowScale: { value: GALLERY_LIGHTING_CONFIG.goldGlowScale },
    uGalleryEnv: uniforms.uArchEnv,
    uGalleryLocalCapture: { value: 0.0 },
    uGalleryTint: uniforms.uArchTint,
    uGalleryFixed: uniforms.uArchFixed,
  };
  applyGalleryFireLight(material, {
    uniforms: unified,
    maxLight,
    instanced: true,
    decodeRgbmPow4: false,
  });
}

const SUM_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`;

export const SUM_FRAGMENT = `
uniform sampler2D tLayer;
uniform float uScale;
uniform vec4 uChan;
uniform vec3 uColor;
varying vec2 vUv;
void main() {
  vec4 t = texture2D( tLayer, vUv );
  float safeScale = max( uScale, 0.0 );
  vec3 col;
  if ( dot( uChan, uChan ) > 0.5 ) {
    float c = clamp( dot( t, uChan ), 0.0, 1.0 );
    float c2 = c * c;
    col = uColor * ( c2 * c2 * safeScale );
  } else {
    float a2 = t.a * t.a;
    col = max( t.rgb, vec3( 0.0 ) ) * ( a2 * a2 * safeScale );
  }
  // Keep each additive layer safely inside RGBA16F (16 * 2048 < 65504) and scrub NaN.
  col = clamp( col, vec3( 0.0 ), vec3( 2048.0 ) );
  if ( !( col.r >= 0.0 ) ) col.r = 0.0;
  if ( !( col.g >= 0.0 ) ) col.g = 0.0;
  if ( !( col.b >= 0.0 ) ) col.b = 0.0;
  gl_FragColor = vec4( col, 1.0 );
}`;

const PACKED_CHANNELS: readonly [number, number, number, number][] = [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
];

export interface LoadedGalleryArchitecture {
  readonly group: THREE.Group;
  readonly meshes: THREE.InstancedMesh[];
  readonly placement: ArchPlacementFile;
  readonly layers: readonly ArchLightLayer[];
  readonly uniforms: ArchLightUniforms;
  readonly triangles: number;
  /**
   * Which torches burn (the gallery's sixteen flags); their baked sheets are summed on the next draw. `timeS` is
   * the made light's time, which live play holds still (Ruling 538nr). `sceneTimeS` is the scene's own time, which
   * always runs: a sheet that came late comes in over it (Ruling 538pg). Left out, it is `timeS`.
   */
  readonly setLitTorches: (litFlags: readonly boolean[], timeS?: number, sceneTimeS?: number) => void;
  /** Preloads every torch's baked light sheet so deterministic capture frames never race lazy fetches. */
  readonly preloadAllLayers: () => Promise<void>;
  /**
   * Ruling 538pg: the strength each torch's sheet of light is summed at as of the last `setLitTorches` (0 while
   * the torch is out or its sheet has not come; rising over the short fade when the sheet came late). Read only.
   */
  readonly lightLayerScales: () => readonly number[];
  /**
   * Rulings 538ht and 538hy: the Hall's pictures that have arrived are handed to the Gallery's one queue of uploads,
   * and the queue is asked for this drawn frame's one upload. True when a picture was uploaded on this call.
   */
  readonly uploadPictureAhead: (renderer: THREE.WebGLRenderer) => boolean;
  /** One more picture of the Hall to upload ahead (null until its file has arrived). */
  readonly addPictureAhead: (source: PictureSource, priority?: number) => void;
  /** The detail tier the page draws at: the hall's stone is culled against the camera at playable detail only. */
  readonly setTier: (tier: string) => void;
  readonly dispose: () => void;
}

/**
 * The fine grain that breaks up the sand lip's edge, as GLSL (0..1, about 36 mm across). It is smooth noise: the
 * term it replaces held one value per 36 mm square on a regular lattice, and where the lip thins out over the paving
 * those squares showed as a chequerboard (plain in the lower corners of the scorpion view).
 */
export const SAND_LIP_GRAIN_GLSL = 'sandValNoise(vSandLocalPos.xz * 28.0)';

/** Sand lower than this (metres above the paving) is the drift's thin lip: the sand shader slides and feathers it. */
export const SAND_LIP_HEIGHT_M = 0.048;

/**
 * Fills the low spots that lie behind the crest of the sand drifts' lip, and says how many points it lifted.
 *
 * Each drift is a sheet of rows running outward from the hall's middle line: a rim lying on the paving (not above
 * 0 m, on the sheet's open edge), a crest joined to the rim, and behind the crest the body of the drift. Between
 * the plinths the body dips again to 12-20 mm just behind a crest of 35-45 mm. The sand shader takes every point
 * lower than the lip height for lip and slides it up to 0.54 m toward the middle line, so those low spots went about
 * 0.4 m inward, past the crest in front of them, and folded the sheet over itself: 90 of its 1,722 triangles turned
 * over, which showed as pale wedges with straight hard edges in the sand (plain in the lower corners of the scorpion
 * view), with see-through patches beside them. Lifted to the lip height, the points right behind the crest are body
 * again: they stay where they are and are solid. The rim and the crest are not touched, so the lip keeps its shape.
 */
export function fillSandDipsBehindLipCrest(geometry: THREE.BufferGeometry): number {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  if (!position || !index) return 0;
  const count = position.count;
  const joined: Set<number>[] = Array.from({ length: count }, () => new Set<number>());
  const edgeUses = new Map<number, number>();
  for (let i = 0; i + 2 < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    for (let k = 0; k < 3; k++) {
      const a = corners[k]!;
      const b = corners[(k + 1) % 3]!;
      joined[a]!.add(b);
      joined[b]!.add(a);
      const edge = Math.min(a, b) * count + Math.max(a, b);
      edgeUses.set(edge, (edgeUses.get(edge) ?? 0) + 1);
    }
  }
  // The rim: points on the sheet's open edge (an edge only one triangle uses) that lie on the paving.
  const RIM = 1;
  const CREST = 2;
  const kind = new Uint8Array(count);
  for (const [edge, uses] of edgeUses) {
    if (uses !== 1) continue;
    for (const point of [Math.floor(edge / count), edge % count]) {
      if (position.getY(point) <= 0) kind[point] = RIM;
    }
  }
  for (let point = 0; point < count; point++) {
    if (kind[point] !== RIM) continue;
    for (const next of joined[point]!) if (kind[next] === 0) kind[next] = CREST;
  }
  const behindCrest = new Set<number>();
  for (let point = 0; point < count; point++) {
    if (kind[point] !== CREST) continue;
    for (const next of joined[point]!) if (kind[next] === 0) behindCrest.add(next);
  }
  let lifted = 0;
  for (const point of behindCrest) {
    if (position.getY(point) < SAND_LIP_HEIGHT_M) {
      position.setY(point, SAND_LIP_HEIGHT_M);
      lifted += 1;
    }
  }
  if (lifted > 0) position.needsUpdate = true;
  return lifted;
}

/**
 * Smooth, noise-modulated height/edge alpha feather for the flanking sand-drift mesh (`arch_sand`).
 * Lifts the thin inner edge slightly above the flat flagstone plane (`y = 0`) so it never creates
 * a hard 1-pixel z-buffer intersection seam, then fades fragment alpha across `y in [0, 0.075m]`
 * modulated by multi-octave wind-drift and sand-grain noise while keeping thicker outer drifts
 * (`y > 0.085m`, where floor lightmaps are dark) 100% opaque.
 */
export function applySandEdgeFeather(material: THREE.MeshStandardMaterial): void {
  material.transparent = true;
  material.depthWrite = false;
  material.polygonOffset = true;
  material.polygonOffsetFactor = -1;
  material.polygonOffsetUnits = -2;
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : 'std'}_sand_edge_feather_r16`;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vSandLocalPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vSandLocalPos = position;
// Slide the thin inner sand lip (y < 0.048m) smoothly inward over the unoccluded lit flagstones
// and float it slightly above y=0 so the feathered alpha apron blends over bright stone
// while thicker drifts (y >= 0.048m) stay 100% opaque over the dark baked floor shadow.
float sandLipT = (1.0 - smoothstep(0.0, 0.048, position.y)) * smoothstep(0.30, 0.85, abs(position.x));
transformed.x -= sign(position.x) * 0.54 * sandLipT;
transformed.y = max(transformed.y, 0.005 * sandLipT);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vSandLocalPos;
float sandHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float sandValNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = sandHash21(i);
  float b = sandHash21(i + vec2(1.0, 0.0));
  float c = sandHash21(i + vec2(0.0, 1.0));
  float d = sandHash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float sandEdgeFbm(vec2 p) {
  return sandValNoise(p * 1.15);
}`,
      )
      .replace(
        '#include <alphamap_fragment>',
        `#include <alphamap_fragment>
{
  float sandDriftN = -1.0;
  // Only evaluate edge-feather noise in the thin inner apron (y < 0.048 m); thicker outer drifts are 100% opaque.
  if (vSandLocalPos.y < 0.048) {
    sandDriftN = sandEdgeFbm(vSandLocalPos.xz * 2.2);
    float sandGrainN = ${SAND_LIP_GRAIN_GLSL};
    // Feather the sand-drift margin softly across the flagstone joints: scalloped wind tongues (sandDriftN)
    // plus fine blown-sand grain breakup (sandGrainN) over a 25 mm lip, with a thin wind-blown dust wisp
    // extending slightly onto the adjacent paving before fading completely to zero at the mesh rim.
    float edgeScale = 1.0 + (sandDriftN - 0.5) * 1.30 + (sandGrainN - 0.5) * 0.45;
    float sandLipH = vSandLocalPos.y * edgeScale;
    float coreAlpha = clamp((sandLipH - 0.004) * 40.0, 0.0, 1.0);
    float dustWisp = 0.36 * clamp((sandLipH - 0.0012) * 78.0, 0.0, 1.0) * clamp((sandDriftN * 0.65 + sandGrainN * 0.35 - 0.25) * 1.88, 0.0, 1.0);
    float edgeAlpha = max(coreAlpha, dustWisp);
    edgeAlpha = mix(edgeAlpha, 1.0, clamp((vSandLocalPos.y - 0.034) * 83.3, 0.0, 1.0));
    diffuseColor.a *= edgeAlpha;
  }
  // Sand banked against the plinths' bases (1.6 m x 1.2 m, every 3.5 m, inner faces 2.65 m from the middle line; the
  // broken one on the left is left alone): only near the plinth zone (|x| > 2.22 m, z < 13.05 m) can bankD < 0.42.
  if (abs(vSandLocalPos.x) > 2.22 && vSandLocalPos.z < 13.05) {
    float plinthZ = vSandLocalPos.z - 1.45;
    float plinthK = clamp(floor(plinthZ / 3.5 + 0.5), -4.0, 3.0);
    vec2 plinthD = max(abs(vec2(abs(vSandLocalPos.x) - 3.45, plinthZ - 3.5 * plinthK)) - vec2(0.8, 0.6), 0.0);
    float bankD = length(plinthD);
    if (bankD < 0.42 && !(vSandLocalPos.x < 0.0 && plinthK == 1.0)) {
      if (sandDriftN < 0.0) sandDriftN = sandEdgeFbm(vSandLocalPos.xz * 2.2);
      float bankCrest = (bankD - 0.045 - 0.06 * sandDriftN) / 0.035;
      float bankCorner = 1.0 + 0.55 * clamp(min(plinthD.x, plinthD.y) * 25.0, 0.0, 1.0);
      float bank = -0.36 * exp(-bankD / 0.022)
        + 0.16 * exp(-bankCrest * bankCrest) * bankCorner
        + 0.05 * sin(bankD * 174.5 + 6.0 * sandDriftN) * clamp(1.0 - bankD / 0.34, 0.0, 1.0) * clamp(bankD * 10.0, 0.0, 1.0);
      diffuseColor.rgb *= 1.0 + bank * clamp((0.42 - bankD) * 12.5, 0.0, 1.0);
    }
  }
}`,
      );
  };
  material.needsUpdate = true;
}

/**
 * The doorway from the key room in the hall's near end wall: its jambs, lintel and reveals are carved limestone, not
 * blue plaster flush with the mural (quality 3, trial 23). The south wall's two mural panels read every texel of the
 * side walls' tile, so nothing can be painted into a map for the pier without showing on them; this band is worked
 * out from the wall's own local position instead (x across, y up from the floor, z toward the hall: jamb fronts at
 * z 0, the hood over the door at 0.075, the mural 0.07 behind the jambs, the reveals back to -0.32).
 * No new texture, mesh, triangle or draw call; only this wall's material.
 */
function applySouthDoorArchitrave(material: THREE.MeshStandardMaterial): void {
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : 'std'}_south_door_architrave_r11`;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vArchPos;
flat varying float vArchFace;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vArchPos = position;
vArchFace = normal.z > 0.5 ? 0.0 : (abs(normal.x) > 0.5 ? 1.0 : (normal.y < -0.5 ? 2.0 : -1.0));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vArchPos;
flat varying float vArchFace;
float archBand(float a, float b, float x) {
  return clamp((x - (a - 0.004)) * 125.0, 0.0, 1.0) - clamp((x - (b - 0.004)) * 125.0, 0.0, 1.0);
}
// A moulding's section across its width: d from the opening's arris outward (m), w the stone's width.
// Returns the slope of its surface (x) and how light or dark its faces read (y).
vec2 archSection(float d, float w) {
  float slope = 0.0;
  float tone = 1.0;
  // the arris toward the opening is bevelled off, 4 cm
  float bevel = 1.0 - clamp((d - 0.036) * 125.0, 0.0, 1.0);
  slope += 0.75 * bevel;
  tone += 0.10 * bevel;
  tone -= 0.20 * archBand(0.040, 0.052, d);
  // a step up to the outer fascia: a dark line in its corner, a light one on its arris
  float stepped = clamp((w - 0.2) * 10.0, 0.0, 1.0);   // the narrow lintel has no room for it
  tone -= stepped * 0.45 * archBand(0.076, 0.096, d);
  tone += stepped * 0.15 * archBand(0.096, 0.116, d);
  tone -= stepped * 0.07 * clamp((d - 0.112) * 125.0, 0.0, 1.0);
  slope += stepped * 0.8 * archBand(0.092, 0.112, d);
  // a roll along the outer edge, in a quirk
  float r = min(0.040, 0.24 * w);
  float c = w - r;
  tone -= 0.48 * archBand(c - r - 0.022, c - r, d);
  float t = clamp((d - c) / r, -1.0, 1.0);
  float roll = clamp((d - (c - r - 0.004)) * 125.0, 0.0, 1.0);
  slope -= roll * t * inversesqrt(max(1.0 - t * t, 0.10));
  tone -= roll * 0.28 * t;
  return vec2(slope, tone);
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec2 archSlope = vec2(0.0);
float archStone = 0.0;
{
  vec3 ap = vArchPos;
  float ax = abs(ap.x);
  if (ax < 1.0 && ap.y < 4.25) {
    float archTone = 1.0;
    float archGlyph = 0.0;
    if (vArchFace < 0.5 && vArchFace > -0.5) {
      if (ap.z > 0.04) {
        // the hood's face: its lowest 0.165 m (the tile's stripes) is the lintel; over it the painted panel
        float e = ap.y - 2.005;
        if (e < 0.165) {
          archStone = 1.0;
          vec2 sec = archSection(e, 0.165);
          archSlope.y = sec.x;
          archTone = sec.y + 0.06 * (1.0 - clamp(e * 20.0, 0.0, 1.0));
        } else {
          // the plaster panel lies behind the stone: a line of shade where it meets the lintel
          archTone = mix(0.50, 1.0, clamp((e - 0.165) * 33.33, 0.0, 1.0));
        }
      } else if (ap.z > -0.03) {
        // the jambs' fronts
        archStone = 1.0;
        vec2 sec = archSection(ax - 0.5, 0.4);
        archSlope.x = sign(ap.x) * sec.x;
        archTone = sec.y;
        archTone *= mix(0.78, 1.0, clamp((2.005 - ap.y) * 10.5, 0.0, 1.0));    // under the hood, softened by warm floor bounce
        archTone *= 1.0 - 0.45 * archBand(1.094, 1.106, ap.y);                // a bed joint: two blocks to a jamb
        archTone *= ap.y > 1.1 ? 0.93 : 1.0;                                  // the upper block a shade darker
        archGlyph = archBand(0.140, 0.300, ax - 0.5);                        // the cartouche column, cut into the fascia
      } else {
        // the mural beside and over the pier: a line of shade where plaster meets stone
        float g = max(ax - 0.9, ap.y - 4.15);
        archTone = mix(0.55, 1.0, clamp(g * 18.18, 0.0, 1.0));
      }
    } else if (vArchFace > 0.5 && vArchFace < 1.5 && (ax < 0.7 || ap.y < 2.17)) {
      // the reveals in the opening darken toward the key room; the jambs' and lintel's thin outer sides are plain
      // stone, the painted hood's sides above them stay plaster
      archStone = 1.0;
      archTone = ax < 0.7 ? mix(0.42, 1.0, clamp((ap.z + 0.32) * 3.226, 0.0, 1.0)) * (1.0 - 0.45 * archBand(1.094, 1.106, ap.y)) : 0.82;
    } else if (vArchFace > 1.5) {
      // the head of the opening and the hood's soffit: soft warm indirect bounce from the hall floor sand
      archStone = 1.0;
      archTone = mix(0.54, 0.98, clamp((ap.z + 0.32) * 3.125, 0.0, 1.0));
    }
    if (archStone > 0.5) {
      // limestone, toned to sit with the hall's plinths and column shafts under this wall's stronger light;
      // zero extra texture fetches: lightweight trig-free horizontal sedimentary limestone strata + existing diffuseColor glyph cut
      float g1 = abs(fract(ap.y * 3.34 + ap.x * 0.56) * 2.0 - 1.0) * 2.0 - 1.0;
      float g2 = abs(fract(ap.y * 8.43 - ap.z * 1.75) * 2.0 - 1.0) * 2.0 - 1.0;
      float grain = 0.88 + 0.07 * g1 + 0.05 * g2;
      vec3 stone = vec3(0.094, 0.069, 0.041) * grain;
      if (vArchFace > 1.5 || (vArchFace < 0.5 && vArchFace > -0.5 && ap.y > 1.88 && ap.y < 2.06)) {
        float warmZone = vArchFace > 1.5 ? 1.0 : (1.0 - clamp(abs(ap.y - 2.005) * 10.0, 0.0, 1.0));
        stone *= mix(vec3(1.0), vec3(1.22, 1.10, 0.90), warmZone);
      }
      if (archGlyph > 0.0) {
        // the jamb's column of signs is cut into the stone: darker in the cut, a trace of gilding left in it
        float cut = clamp((diffuseColor.r - diffuseColor.b) * 5.0, 0.0, 1.0) * archGlyph;
        archTone *= 1.0 - 0.52 * cut;
        stone = mix(stone, diffuseColor.rgb * 0.5, 0.10 * cut);
      }
      diffuseColor.rgb = stone * archTone;
    } else {
      diffuseColor.rgb *= archTone;
    }
  }
}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
if (archStone > 0.5 && (archSlope.x != 0.0 || archSlope.y != 0.0)) {
  normal = normalize(normal + archSlope.x * viewMatrix[0].xyz - archSlope.y * viewMatrix[1].xyz);
}`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
#ifdef USE_LIGHTMAP
if (abs(vArchPos.x) < 1.0 && vArchPos.y < 2.25) {
  float recessFront = clamp((vArchPos.z + 0.32) * 3.125, 0.0, 1.0);
  if (vArchFace > 1.5) {
    // downward-facing lintel soffit: warm indirect bounce from the lit hall floor sand
    irradiance += vec3(3.10, 1.82, 0.78) * recessFront * lightMapIntensity;
  } else if (vArchFace > 0.5 && abs(vArchPos.x) < 0.7) {
    // inner doorway jamb reveals: warm sand-floor bounce strongest near the upper soffit recess
    float upperReveal = 0.55 + 0.65 * clamp((vArchPos.y - 0.95) * 0.95, 0.0, 1.0);
    irradiance += vec3(2.45, 1.44, 0.62) * recessFront * upperReveal * lightMapIntensity;
  } else if (vArchFace < 0.5 && vArchFace > -0.5 && vArchPos.y > 1.86 && vArchPos.y < 2.06) {
    // shadowed under-lintel overhang lip & lowest bevel: subtle warm bounce from hall floor sand
    float lipBand = 1.0 - clamp(abs(vArchPos.y - 2.005) * 11.0, 0.0, 1.0);
    irradiance += vec3(0.95, 0.54, 0.22) * lipBand * lightMapIntensity;
  }
}
#endif`,
      );
  };
  material.needsUpdate = true;
}

/**
 * Subtle bevelled limestone threshold sill and wind-blown sand dust along the Key Room doorway
 * entry lip on the gallery floor (`vGalleryPoolPos.z > -71.30`, `|x| < 1.30` in world space).
 * Zero added geometry, draw calls, texture fetches, or varyings (reuses `vGalleryPoolPos` from
 * `applyGalleryGrounding`); gated to the doorway entry band only.
 */
function applySouthDoorThreshold(material: THREE.MeshStandardMaterial): void {
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : 'std'}_south_door_threshold_r4`;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
if (vGalleryPoolPos.z > -71.25 && abs(vGalleryPoolPos.x) < 1.20) {
  float tx = abs(vGalleryPoolPos.x);
  float tz = vGalleryPoolPos.z + 87.35;
  float ripple = fract(dot(floor(vGalleryPoolPos.xz * 22.0), vec2(0.37, 0.71)));
  float sillX = clamp((0.60 - tx) * 10.0, 0.0, 1.0);
  float sillZ = clamp((tz - 16.66) * 14.0, 0.0, 1.0);
  float sillMask = sillX * sillZ;
  if (sillMask > 0.0) {
    float bevelCrest = clamp((tz - 16.67) * 16.0, 0.0, 1.0) * clamp((16.86 - tz) * 12.0, 0.0, 1.0);
    float innerFade = 1.0 - 0.22 * clamp((tz - 16.88) * 4.0, 0.0, 1.0);
    float jambSeat = 1.0 - 0.24 * clamp((tx - 0.42) * 9.0, 0.0, 1.0);
    vec3 sillStone = vec3(0.58, 0.44, 0.28) * ((0.94 + 0.12 * ripple) * innerFade * jambSeat * (1.0 + 0.46 * bevelCrest));
    diffuseColor.rgb = mix(diffuseColor.rgb, sillStone, 0.90 * sillMask);
  }
  float stepGroove = sillX * clamp((tz - 16.59) * 16.0, 0.0, 1.0) * clamp((16.71 - tz) * 20.0, 0.0, 1.0);
  diffuseColor.rgb *= 1.0 - 0.32 * stepGroove;
  float dustW = clamp((1.15 - tx) * 1.5, 0.0, 1.0);
  float dustZ = clamp((tz - (16.16 + 0.08 * ripple)) * 2.4, 0.0, 1.0) * clamp((16.86 - tz) * 6.0, 0.0, 1.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.50, 0.29), dustW * dustZ * (0.36 + 0.22 * ripple));
}`,
    );
  };
  material.needsUpdate = true;
}

/**
 * Lays the sand's maps in square tiles, and says by how much it stretched their reach across the hall (1 = it was
 * square already and nothing was changed).
 *
 * The sand sheet as it ships lays one tile of its maps 8.8 m across the hall and 3.5 m along it, so every grain and
 * ripple painted in them was drawn out 2.5 times across the hall. Seen low and near (the sand at the foot of the
 * plinths in the gallery and scorpion views) the grain read as short hairs lying across the hall, like a hide, not as
 * sand. Here the tile's reach across the hall is made equal to its reach along it; the maps repeat, the sheet's
 * second set of coordinates (its baked light) is left alone, and the file itself is not changed.
 */
export function laySandMapsSquare(geometry: THREE.BufferGeometry): number {
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  if (!position || !uv || position.count === 0) return 1;
  let xLo = Infinity;
  let xHi = -Infinity;
  let zLo = Infinity;
  let zHi = -Infinity;
  let uLo = Infinity;
  let uHi = -Infinity;
  let vLo = Infinity;
  let vHi = -Infinity;
  for (let i = 0; i < position.count; i++) {
    xLo = Math.min(xLo, position.getX(i));
    xHi = Math.max(xHi, position.getX(i));
    zLo = Math.min(zLo, position.getZ(i));
    zHi = Math.max(zHi, position.getZ(i));
    uLo = Math.min(uLo, uv.getX(i));
    uHi = Math.max(uHi, uv.getX(i));
    vLo = Math.min(vLo, uv.getY(i));
    vHi = Math.max(vHi, uv.getY(i));
  }
  // tiles per metre: across the hall (u over x) and along it (v over z)
  const across = (uHi - uLo) / (xHi - xLo);
  const along = (vHi - vLo) / (zHi - zLo);
  if (!(across > 0) || !(along > 0) || !Number.isFinite(across) || !Number.isFinite(along)) return 1;
  const stretch = along / across;
  if (Math.abs(stretch - 1) < 1e-3) return 1;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * stretch);
  uv.needsUpdate = true;
  return stretch;
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  wrap: boolean,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false;
        tex.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        tex.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

async function fetchJson<T>(url: string): Promise<T | null> {
  const res = await fetch(resolveHostedAssetUrl(url));
  if (!res.ok) return null;
  return (await res.json()) as T;
}

/**
 * The Hall's air pictures that are decoded and uploaded ahead of their first use (Ruling 538hy): the cobwebs' two
 * maps and the floor mist's two. They were first uploaded inside the room capture of the frame that lit the first
 * torches.
 */
export const ARCH_AIR_PICTURES_AHEAD: readonly string[] = [
  'cobweb_drapes_albedo',
  'cobweb_drapes_film',
  'floor_mist_shape',
  'floor_mist_density',
];

/**
 * The Hall's small air pictures of that same frame (16 x 16 and 64 x 128: measured 0.1 to 0.3 ms each): loaded as
 * before and uploaded ahead as they are.
 */
export const ARCH_SMALL_AIR_PICTURES_AHEAD: readonly string[] = ['void_curtain_albedo', 'torch_fan_body'];

/**
 * The light layers the hall asks for as it loads: every one, whether its torch burns yet or not.
 * A sheet that was asked for only when one of its torches was first lit came in after the frame that showed the
 * flame, so that frame was drawn without the torch's baked light (the dark first frame at the far end of the
 * hall in live play: lightmaps/pack_2.png and pack_3.png). In live play the hall itself is loaded after the
 * first frame, so none of the sheets is part of the first load.
 */
export function archLightLayersWantedAtLoad(layers: readonly unknown[]): number[] {
  return layers.map((_, i) => i);
}

/**
 * True when a light really lights the picture: it is not at zero and it and every object above it are shown.
 * three.js leaves out everything under a hidden object, so a light under a hidden parent lights nothing, whatever
 * its own flag says. The unlit fill of the hall asked the light's own flag alone: in capture mode the carried torch
 * light hangs under the hidden torch tool behind the far end of the hall, counted as a burning fire and took the
 * fill away, and the unlit hall was drawn too dark (Ruling 538kx, cause 3).
 */
export function archLightShines(light: THREE.Object3D & { intensity: number }): boolean {
  if (!(light.intensity > 0.01)) return false;
  for (let o: THREE.Object3D | null = light; o; o = o.parent) {
    if (!o.visible) return false;
  }
  return true;
}

/**
 * The parts of the placement file whose files the hall fetches and builds, in the placement file's order.
 * The made crack line (ceiling_crack.glb and its three maps) is left out while the opening with depth
 * (polish.ts) is drawn at its place: it was fetched, built and then hidden on every load, so it cost a download
 * and memory and was never on screen. Its place in the placement file is still what the opening is hung from.
 */
export function archPartsFetched(partNames: readonly string[], openingDrawn: boolean): string[] {
  return partNames.filter((partName) => !(openingDrawn && partName === 'ceiling_crack'));
}

/**
 * Metres by which the box round a part of the hall is widened on every side before the sphere it is culled by is
 * taken round it: spare for rounding only, since the stone's shaders do not move it.
 */
export const ARCH_CULL_PAD_M = 0.05;
/** The sand's shader slides the drifts' lip up to 0.54 m toward the hall's middle line and lifts it 5 mm. */
export const ARCH_CULL_PAD_SAND_M = 0.6;

/**
 * The parts that are never culled, at any tier: the four flat sheets that close the hall (two side walls, floor and
 * ceiling; 8 triangles, 3 draws). Every part of the hall's stone carries, in its onBeforeRender, the work the hall
 * does once for each picture (the doorway scissor, the sum of the baked light sheets, the room capture the kings and
 * the gold are lit by): whichever part is drawn first does it. If every part could be culled, a picture that has the
 * kings in it but none of the stone would be drawn without that work. These four are drawn in every picture, so the
 * work is done in every picture, at the same place in the draw order as before: the opaque stone's materials are
 * made one after the other, so nothing that is not the hall's stone sorts between its first part and these.
 */
export const ARCH_NEVER_CULLED: readonly string[] = ['arch_wall_side', 'arch_floor', 'arch_ceiling'];

/** Whether the hall's stone is culled against the camera at this tier: at playable detail only. */
export function archCulledAtTier(tier: string): boolean {
  return tier === 'rough';
}

/**
 * The detail tier the page was opened at, read from its address as src/main.ts reads it (`?tier=`; a page that names
 * none is at playable detail). The engine names the tier to the Gallery only in the Gallery's own views, so without
 * this a film picture of another room (the burial chamber's test view, say) would find the hall still at playable
 * detail, where it starts, and its stone would be culled at film detail. A name that is not exactly 'rough' is
 * handed on as it stands and nothing is culled at it: this fails open.
 */
export function archPageTier(search?: string | null): string {
  let address = search;
  if (address === undefined) address = typeof window !== 'undefined' ? (window.location?.search ?? null) : null;
  if (address === null) return 'rough';
  try {
    const named = new URLSearchParams(address).get('tier');
    return named === null || named === '' ? 'rough' : named;
  } catch {
    return 'unknown';
  }
}

/**
 * Gives an instanced part the sphere three culls it by: one that holds the part at ALL of its places (not the one
 * model they share, which stands at only one of them). The centre is three's own for an instanced mesh
 * (InstancedMesh.computeBoundingSphere, the union over every place), because three also sorts the draw order by
 * that centre whether culling is on or off: keeping it keeps the order, and so the picture, exactly as it was.
 * The radius is the least that reaches every corner of the model's box at every place, plus the pad. With it the
 * part is left out of a picture only when no instance of it can be in the picture.
 */
export function setArchCullSphere(mesh: THREE.InstancedMesh, padM: number = ARCH_CULL_PAD_M): THREE.Sphere {
  const geometry = mesh.geometry;
  if (geometry.boundingBox === null) geometry.computeBoundingBox();
  const model = geometry.boundingBox as THREE.Box3;
  mesh.boundingSphere = null;
  mesh.computeBoundingSphere();
  const sphere = mesh.boundingSphere as unknown as THREE.Sphere;
  const place = new THREE.Matrix4();
  const corner = new THREE.Vector3();
  let reach = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, place);
    for (let c = 0; c < 8; c++) {
      corner
        .set(c & 1 ? model.max.x : model.min.x, c & 2 ? model.max.y : model.min.y, c & 4 ? model.max.z : model.min.z)
        .applyMatrix4(place);
      reach = Math.max(reach, corner.distanceTo(sphere.center));
    }
  }
  sphere.radius = reach + padM;
  return sphere;
}

/** Loads the hall from the site's own public/ folder. */
export async function loadGalleryArchitecture(
  options: {
    /** The detail tier the page draws at as the hall loads (playable when not said). */
    tier?: string;
    baseUrl?: string;
    gain?: number;
    glow?: number;
    mirror?: number;
    mirrorAt?: readonly [number, number, number];
    lit?: readonly boolean[];
    envCapture?: GalleryEnvCapture;
  } = {},
): Promise<LoadedGalleryArchitecture> {
  const baseUrl = options.baseUrl ?? ARCH_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const placement = await fetchJson<ArchPlacementFile>(`${baseUrl}/placement.json`);
  if (!placement) throw new Error('gallery architecture: placement.json did not load');
  const lightFile = await fetchJson<ArchLightFile>(`${baseUrl}/lightmaps/lightmaps.json`);
  const layers = lightFile?.layers ?? [];

  const disposables: Array<{ dispose(): void }> = [];

  // The sheets of baked light, one a torch, and the sheet they are summed into.
  const sumW = lightFile?.width ?? 4;
  const sumH = lightFile?.height ?? 4;
  const sumTarget = new THREE.WebGLRenderTarget(sumW, sumH, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  });
  sumTarget.texture.colorSpace = THREE.NoColorSpace;
  disposables.push(sumTarget);

  const sumScene = new THREE.Scene();
  const sumCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sumGeometry = new THREE.PlaneGeometry(2, 2);
  disposables.push(sumGeometry);
  const layerMaterials: THREE.ShaderMaterial[] = [];
  const layerWanted: (Promise<void> | null)[] = layers.map(() => null);
  const layerHere: boolean[] = layers.map(() => false);
  const sheetWanted = new Map<string, Promise<THREE.Texture>>();
  // Rulings 538ht and 538hy, Candidate A: the Hall's own pictures are uploaded ahead of their first use, through the
  // Gallery's one queue (the kings' fireUpload.ts): one upload in a drawn frame, Gallery-wide.
  const picturesAhead = createPicturesAhead<THREE.WebGLRenderer>({
    enqueue: enqueueFireTextureUpload,
    pump: pumpFireTextureUpload,
  });
  let takenDown = false;
  // A sheet or large map is loaded as before and then given a decoded copy of itself (picturesAhead.ts); it goes to
  // the queue once the copy has taken the <img>'s place: its upload is then a copy, 3 to 8 ms. Where no copy could
  // be made it is not sent ahead (its upload would be a decode, 20 ms and more inside a frame) and is uploaded by
  // its first draw as before.
  const addDecodedAhead = (tex: THREE.Texture, priority: number): void => {
    // Order 224: a compressed picture (KTX2) has no decode to do: it goes ahead as it is.
    if ((tex as { isCompressedTexture?: boolean }).isCompressedTexture) {
      picturesAhead.add(() => tex, priority);
      return;
    }
    void addDecodedCopy(tex).then((ok) => {
      if (ok && !takenDown) picturesAhead.add(() => tex, priority);
    });
  };
  const bakeLampColor = lightFile?.lightColor ?? [1.0, 0.6, 0.27];
  let onLayerHere: () => void = () => undefined;

  // Ruling 538pg item 3: a torch's sheet of light is a read the hall does not wait on. In live play a refused
  // sheet is asked again without end at the download; from its first refusal the hall counts as ready and no
  // door is held; meanwhile that torch's light on the hall is simply absent (nothing made in code stands in for
  // it). A sheet that came late comes in over LATE_ARRIVAL_FADE_S of the scene's time (setLitTorches below): the
  // scene's own time, not the made light's, which live play holds still (Ruling 538nr) and by which a late sheet
  // would never come in.
  // Capture, the film and tests keep one try and what they did before.
  const sheetLate = new Map<string, () => boolean>();
  const sheetUntilRefused = new Map<string, (used: Promise<unknown>) => Promise<void>>();
  const layerFade = layers.map(() => arrivalFade());
  const fetchLayer = (i: number): Promise<void> => {
    const known = layerWanted[i];
    if (known) return known;
    const file = layers[i]!.file;
    let sheet = sheetWanted.get(file);
    if (!sheet) {
      const side = readOnTheSide(() =>
        loadTexture(texLoader, `${baseUrl}/lightmaps/${file}`, THREE.NoColorSpace, false),
      );
      sheetLate.set(file, side.cameLate);
      sheetUntilRefused.set(file, side.waitedOnUntilRefused);
      sheet = side.arrived.then((tex) => {
        tex.premultiplyAlpha = false;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = 1;
        tex.needsUpdate = true;
        disposables.push(tex);
        addDecodedAhead(tex, 0);
        return tex;
      });
      sheetWanted.set(file, sheet);
    }
    const here = sheet
      .then((tex) => {
        layerMaterials[i]!.uniforms.tLayer!.value = tex;
        layerFade[i]!.arrive(sheetLate.get(file)?.() ?? false);
        layerHere[i] = true;
        onLayerHere();
      })
      .catch((err) => console.warn(`[gallery.architecture] no sheet of light for ${layers[i]!.id}:`, err));
    const p = sheetUntilRefused.get(file)!(here);
    layerWanted[i] = p;
    return p;
  };

  layers.forEach((layer) => {
    const chan =
      layer.channel === undefined ? [0, 0, 0, 0] : (PACKED_CHANNELS[layer.channel] ?? [0, 0, 0, 0]);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        tLayer: { value: null },
        uScale: { value: 0 },
        uChan: { value: new THREE.Vector4(chan[0], chan[1], chan[2], chan[3]) },
        uColor: { value: new THREE.Vector3(bakeLampColor[0], bakeLampColor[1], bakeLampColor[2]) },
      },
      vertexShader: SUM_VERTEX,
      fragmentShader: SUM_FRAGMENT,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    mat.name = `arch_light_${layer.id}`;
    const quad = new THREE.Mesh(sumGeometry, mat);
    quad.frustumCulled = false;
    mat.visible = false;
    sumScene.add(quad);
    layerMaterials.push(mat);
    disposables.push(mat);
  });

  const startLit = options.lit ?? [];
  await Promise.all(archLightLayersWantedAtLoad(layers).map((i) => fetchLayer(i)));

  // Divide out lightmaps.json's bake lamp colour and apply config/look.json's flame colour
  const unifiedUniforms = createGalleryLightUniforms({
    lightTex: sumTarget.texture,
    bakeLampColor,
    fixedLightDistances: ARCH_FIXED_LIGHT_DISTANCES,
    secondFixedGlintScale: ARCH_BAY1_GLINT_SCALE,
  });
  if (options.gain !== undefined) unifiedUniforms.uGalleryGain.value = options.gain;
  if (options.glow !== undefined) unifiedUniforms.uGalleryGlow.value = options.glow;
  unifiedUniforms.uGalleryTint.value.copy(
    computeBakeTint(GALLERY_LIGHTING_CONFIG.flameColorLinear, bakeLampColor),
  );

  const uniforms: ArchLightUniforms = {
    uArchLight: unifiedUniforms.uGalleryLight,
    uArchGain: unifiedUniforms.uGalleryGain,
    uArchGlow: unifiedUniforms.uGalleryGlow,
    uArchEnv: unifiedUniforms.uGalleryEnv,
    uArchTint: unifiedUniforms.uGalleryTint,
    uArchFixed: unifiedUniforms.uGalleryFixed,
  };

  const unlitGalleryClear = new THREE.Color().setRGB(0.024, 0.028, 0.040, THREE.LinearSRGBColorSpace);
  const unlitEmissiveFloor = new THREE.Color().setRGB(0.0055, 0.0070, 0.0110, THREE.LinearSRGBColorSpace);
  const clearScratch = new THREE.Color();
  let baseUnlitShare = 0;
  let unlitShare = 0;
  let burialLights: THREE.PointLight[] | null = null;
  const burialLightPos = new THREE.Vector3();
  const syncUnlitFloor = (scene?: THREE.Scene): void => {
    let target = baseUnlitShare;
    if (target > 0 && scene) {
      if (!burialLights) {
        burialLights = [];
        scene.traverse((o) => {
          if (o instanceof THREE.PointLight) {
            o.getWorldPosition(burialLightPos);
            if (burialLightPos.z < -105.0) burialLights!.push(o);
          }
        });
      }
      for (const l of burialLights) {
        if (archLightShines(l)) {
          target = 0;
          break;
        }
      }
    }
    if (target !== unlitShare) {
      unlitShare = target;
      sumDirty = true;
      emissiveScratch.copy(unlitEmissiveFloor).multiplyScalar(unlitShare);
      for (const [mat, base] of baseEmissives) {
        if (unlitShare <= 0) {
          mat.emissive.copy(base);
        } else {
          mat.emissive.copy(base).add(emissiveScratch);
        }
      }
      envCapture.markDirty();
    }
  };
  let sumDirty = true;
  const sumStandingViewport = new THREE.Vector4();
  const sumPrevScissor = new THREE.Vector4();
  // Mail 672 point 3: the sum's program is made by the first sum, not in the frame a torch is lit.
  const sumProgramAhead = createSumProgramAhead(layerMaterials);
  const sumLayers = (renderer: THREE.WebGLRenderer): void => {
    if (!sumDirty) return;
    sumDirty = false;
    const prevTarget = renderer.getRenderTarget();
    // Drawn from inside the visitor's picture, for a headset from inside one eye: that eye's viewport is kept and
    // put back with the target (standingViewport.ts, Ruling 538ev).
    const heldViewport = readStandingViewport(renderer, sumStandingViewport);
    const hasScissor =
      typeof renderer.getScissorTest === 'function' &&
      typeof renderer.getScissor === 'function' &&
      typeof renderer.setScissorTest === 'function' &&
      typeof renderer.setScissor === 'function';
    const prevScissorTest = hasScissor ? renderer.getScissorTest() : false;
    if (hasScissor) renderer.getScissor(sumPrevScissor);
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    const prevClear = new THREE.Color();
    renderer.getClearColor(prevClear);
    const prevAlpha = renderer.getClearAlpha();
    const giveBackQuad = sumProgramAhead.lend();
    try {
      renderer.xr.enabled = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.autoClear = true;
      if (hasScissor) renderer.setScissorTest(false);
      renderer.setRenderTarget(sumTarget);
      if (unlitShare <= 0) {
        renderer.setClearColor(0x000000, 1);
      } else {
        clearScratch.copy(unlitGalleryClear).multiplyScalar(unlitShare);
        renderer.setClearColor(clearScratch, 1);
      }
      renderer.clear();
      renderer.render(sumScene, sumCamera);
    } finally {
      giveBackQuad();
      renderer.setRenderTarget(prevTarget);
      if (heldViewport) restoreStandingViewport(renderer, sumStandingViewport);
      if (hasScissor) {
        renderer.setScissor(sumPrevScissor);
        renderer.setScissorTest(prevScissorTest);
      }
      renderer.setClearColor(prevClear, prevAlpha);
      renderer.autoClear = prevAutoClear;
      renderer.shadowMap.autoUpdate = prevShadow;
      renderer.xr.enabled = prevXr;
    }
  };

  const ownsEnvCapture = !options.envCapture;
  const envCapture =
    options.envCapture ??
    createGalleryEnvCapture({
      ...GALLERY_LIGHTING_CONFIG,
      mirror: options.mirror ?? GALLERY_LIGHTING_CONFIG.mirror,
      zoneMirrorAt: options.mirrorAt ?? GALLERY_LIGHTING_CONFIG.zoneMirrorAt,
    });

  const group = new THREE.Group();
  group.name = 'gallery_architecture';
  group.userData = { standin: false, builtBy: 'blender', areaId: '7', unit: 'gallery', state: 'in work' };

  const meshes: THREE.InstancedMesh[] = [];
  // The parts culled against the camera at playable detail (each by the sphere round all of its instances).
  let tierNow = options.tier ?? 'rough';
  const culledParts: THREE.InstancedMesh[] = [];
  const cullByTier = (mesh: THREE.InstancedMesh, padM: number = ARCH_CULL_PAD_M): void => {
    if (ARCH_NEVER_CULLED.includes(mesh.name)) {
      mesh.frustumCulled = false;
      return;
    }
    setArchCullSphere(mesh, padM);
    mesh.frustumCulled = archCulledAtTier(tierNow);
    culledParts.push(mesh);
  };
  let triangles = 0;
  // Polish (src/world/gallery/polish.ts): pools of firelight and contact shade, from the plinths' own places.
  const polishUniforms = createGalleryPolishUniforms(
    placement.placements
      .filter((p) => p.part === 'plinth' || p.part === 'plinth_broken')
      .map((p) => ({ x: p.position[0], z: p.position[2], halfX: 0.8, halfZ: 0.6 })),
  );
  setGalleryPolishLit(polishUniforms, startLit);
  const crackPlacing = placement.placements.find((p) => p.part === 'ceiling_crack');
  const opening: GalleryCeilingOpeningRig | null = crackPlacing
    ? createGalleryCeilingOpening(GALLERY_CRACK_SEED, crackPlacing.position)
    : null;
  const openingShare = (flags: readonly boolean[]): number =>
    Math.min(1, flags.filter(Boolean).length / 6);
  const webMaterials: THREE.MeshBasicMaterial[] = [];
  const setWebLight = (flags: readonly boolean[]): void => {
    const share = openingShare(flags);
    const k = share > 0 ? GALLERY_POLISH.cobwebFloorShare + (1 - GALLERY_POLISH.cobwebFloorShare) * share : 0;
    const c = GALLERY_POLISH.cobwebColor;
    for (const m of webMaterials) m.color.setRGB(c[0] * k, c[1] * k, c[2] * k);
  };
  const byPart = new Map<string, ArchPlacement[]>();
  for (const p of placement.placements) {
    const list = byPart.get(p.part) ?? [];
    list.push(p);
    byPart.set(p.part, list);
  }

  // The south end wall and the sand read their live lamps from a list (lighting.ts, createGalleryLampList) instead of
  // three's loop, which is written out once for every point light of the whole world. On these two the fixed wall
  // torches' glint is nothing that shows from the hall (measured: at most 1 of 255 at every judged view and along the
  // walk to the doorway, reports/gallery, quality 3, win-back 1), so the list leaves it out; the torches' light
  // itself is in the baked sheets. Seen from the doorway or the Key Room the wall's door reveals do catch the glint
  // (up to 12 of 255), so there the wall's list keeps it. All other stone keeps three's loop, glint and all.
  const wallFront = { ready: false, axis: 2, sign: -1, plane: 0 };
  const cameraBeforeWall = (camera: THREE.Camera): boolean =>
    wallFront.ready &&
    (camera.matrixWorld.elements[12 + wallFront.axis] - wallFront.plane) * wallFront.sign > ARCH_WALL_GLINT_FROM_M;
  const lampLists: Readonly<Record<string, GalleryLampList>> = {
    end_wall_south: createGalleryLampList({
      fixed: unifiedUniforms.uGalleryFixed,
      fixedGlint: (camera) => !cameraBeforeWall(camera),
    }),
    sand: createGalleryLampList({ fixed: unifiedUniforms.uGalleryFixed, fixedGlint: false }),
  };
  const lampListOfMaterial = new Map<THREE.Material, GalleryLampList>();
  const lampListFor = (partName: string): GalleryLampList | undefined =>
    Object.prototype.hasOwnProperty.call(lampLists, partName) ? lampLists[partName] : undefined;

  // The parts' files are fetched all at once, but the parts are BUILT in one fixed order, the placement file's.
  // Solid things are drawn in the order their materials were made, and where two parts of the stone meet at one
  // depth in a pixel the later one wins it: built as each file arrived, single pixels at the stone's joints changed
  // from page to page with the order of arrival (measured in reports/gallery, quality 3, stone build order).
  const partsFetched = new Set(archPartsFetched([...byPart.keys()], opening !== null));
  const partEntries = [...byPart.entries()].filter(([partName]) => partsFetched.has(partName));
  const partFiles = await Promise.all(
    partEntries.map(([partName]) => {
      const def = placement.parts[partName];
      if (!def) throw new Error(`gallery architecture: no part ${partName}`);
      const mapsOf = def.mapsOf ?? partName;
      return Promise.all([
        gltfLoader.loadAsync(`${baseUrl}/${def.glb}`),
        loadTexture(texLoader, `${baseUrl}/maps/${mapsOf}_albedo.png`, THREE.SRGBColorSpace, def.wrap),
        loadTexture(texLoader, `${baseUrl}/maps/${mapsOf}_normal.png`, THREE.NoColorSpace, def.wrap),
        loadTexture(texLoader, `${baseUrl}/maps/${mapsOf}_orm.png`, THREE.NoColorSpace, def.wrap),
      ]);
    }),
  );
  partEntries.forEach(([partName, placings], at) => {
    {
      const def = placement.parts[partName]!;
      const [gltf, albedo, normal, orm] = partFiles[at]!;
      disposables.push(albedo, normal, orm);
      let geometry: THREE.BufferGeometry | null = null;
      gltf.scene.traverse((child) => {
        if (!geometry && child instanceof THREE.Mesh) geometry = child.geometry as THREE.BufferGeometry;
      });
      if (!geometry) throw new Error(`gallery architecture: ${def.glb} holds no mesh`);
      const geom = geometry as THREE.BufferGeometry;
      disposables.push(geom);
      // The sand sheet must not fold over itself where its lip is slid inward (see the function).
      if (partName === 'sand') fillSandDipsBehindLipCrest(geom);

      const material = new THREE.MeshStandardMaterial({
        name: `arch_${partName}_mat`,
        map: albedo,
        normalMap: normal,
        aoMap: orm,
        aoMapIntensity: 1.0,
        roughnessMap: orm,
        roughness: 1.0,
        metalnessMap: orm,
        metalness: 1.0,
      });
      if (partName === 'pillar') {
        material.normalScale.set(
          GALLERY_LIGHTING_CONFIG.pillarNormalScale,
          GALLERY_LIGHTING_CONFIG.pillarNormalScale,
        );
      }
      if (def.alpha) {
        material.transparent = true;
        material.opacity = GALLERY_LIGHTING_CONFIG.cobwebOpacity;
        material.color.setScalar(GALLERY_LIGHTING_CONFIG.cobwebLift);
        material.depthWrite = false;
        material.side = THREE.DoubleSide;
        material.alphaTest = 0.05;
        material.envMapIntensity = 0.0;
      }
      applyGalleryFireLight(material, {
        uniforms: unifiedUniforms,
        maxLight: partName === 'torch' ? ARCH_TORCH_LIGHT_CAP : ARCH_NO_LIGHT_CAP,
        instanced: true,
        decodeRgbmPow4: false,
        // The hall's stone reads the room mirror only where the baked firelight gives it weight: the same pixels,
        // less time (measured in reports/gallery, quality 3, trial 3).
        mirrorOnlyWhereUsed: true,
        lampList: lampListFor(partName),
        // Remove the 0.00 upright-layout-solid shadow rectangle baked onto plinth_broken and plinth top faces
        // (pack_0..3, kingsInBake) by bilinearly interpolating each plinth's own surrounding baked firelight.
        inpaintUv1Rect:
          partName === 'plinth_broken'
            ? [0.035, 0.65, 0.255, 0.91]
            : partName === 'plinth'
              ? [0.045, 0.645, 0.245, 0.925]
              : undefined,
      });
      if (partName === 'wall_side' || partName === 'end_wall' || partName === 'end_wall_south' || partName === 'floor') {
        // deeper relief: the walls' carved figures and the floor's joints and chips stand out more
        material.normalScale.set(GALLERY_POLISH.reliefNormalScale, GALLERY_POLISH.reliefNormalScale);
      }
      if (partName === 'floor' || partName === 'sand') {
        const tint = partName === 'floor' ? GALLERY_POLISH.floorTint : GALLERY_POLISH.sandTint;
        material.color.setRGB(tint[0], tint[1], tint[2]);
        applyGalleryGrounding(material, polishUniforms, 'floor');
        if (partName === 'sand') {
          // one tile of the sand's maps reaches as far across the hall as along it (see the function)
          laySandMapsSquare(geom);
          applySandEdgeFeather(material);
          // swept and rippled stretches, a slow change of tone (see ./hallVariety)
          applyHallVariety(material, 'sand');
        } else {
          applySouthDoorThreshold(material);
          // deeper and paler stretches of paving, tongues of blown sand over the stones (see ./hallVariety)
          applyHallVariety(material, 'floor');
        }
      } else if (partName === 'plinth' || partName === 'plinth_broken') {
        applyGalleryGrounding(material, polishUniforms, 'plinth');
        // the sides shade down toward the sand and take its colour there (see ./firelightFalloff)
        applyFirelightFalloff(material, 'plinth', polishUniforms);
      }
      if (def.alpha) {
        // cobwebs: fully there and lifted, so they read against the dark between pillars
        material.opacity = 1.0;
        material.color.setScalar(Math.max(GALLERY_LIGHTING_CONFIG.cobwebLift, 3.4));
      }
      // Cobwebs read as pale thread in the firelight: their own plain material over the same map, its colour
      // following how many torches burn (none lit: black). The baked sheets leave them unseen at gallery.look.
      let drawMaterial: THREE.Material = material;
      if (partName === 'ceiling') {
        applyGalleryCeilingBounce(material, polishUniforms);
      } else if (
        partName === 'beam' ||
        partName === 'wall_side' ||
        partName === 'end_wall' ||
        partName === 'end_wall_south' ||
        partName === 'pillar'
      ) {
        applyGalleryUpperShade(material);
        // more of the firelight by a burning torch, less between and beyond (see ./firelightFalloff)
        if (partName === 'beam' || partName === 'pillar') applyFirelightFalloff(material, partName, polishUniforms);
      }
      if (partName === 'end_wall_south') {
        applySouthDoorArchitrave(material);
      }
      if (partName === 'wall_side') {
        // faded and sooted patches, runs down the wall, relief deeper here and worn there, dust at the dado's foot
        applyHallVariety(material, 'wall');
      }
      if (def.alpha) {
        const web = new THREE.MeshBasicMaterial({
          name: `arch_${partName}_thread_mat`,
          map: albedo,
          transparent: true,
          alphaTest: 0.03,
          depthWrite: false,
          side: THREE.DoubleSide,
          color: new THREE.Color(0, 0, 0),
        });
        webMaterials.push(web);
        disposables.push(web);
        drawMaterial = web;
      }
      if (!def.alpha) {
        envCapture.registerMaterial(material);
      }
      const lampList = lampListFor(partName);
      if (lampList) lampListOfMaterial.set(material, lampList);
      disposables.push(material);

      const mesh = new THREE.InstancedMesh(geom, drawMaterial, placings.length);
      mesh.name = `arch_${partName}`;
      const rects = new Float32Array(placings.length * 4);
      const offs = new Float32Array(placings.length * 2);
      placings.forEach((p, i) => {
        mesh.setMatrixAt(i, placementMatrix(p));
        rects.set(p.lightmapRect, i * 4);
        offs.set(p.uvOffset ?? [0, 0], i * 2);
      });
      geom.setAttribute('aLmRect', new THREE.InstancedBufferAttribute(rects, 4));
      geom.setAttribute('aUvOff', new THREE.InstancedBufferAttribute(offs, 2));
      mesh.instanceMatrix.needsUpdate = true;
      cullByTier(mesh, partName === 'sand' ? ARCH_CULL_PAD_SAND_M : ARCH_CULL_PAD_M);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      if (def.alpha) mesh.renderOrder = 5;
      else if (partName === 'sand') mesh.renderOrder = 2;
      const archPartId = ARCH_PART_IDS[partName] ?? null;
      const archStandIn = isPartStandIn(archPartId);
      mesh.userData = {
        standin: archStandIn,
        isStandIn: archStandIn,
        builtBy: 'blender',
        areaId: '7',
        unit: 'gallery',
        part: partName,
        partId: archPartId,
        placings: placings.map((p) => p.id),
      };
      triangles += def.triangles * placings.length;
      meshes.push(mesh);
      group.add(mesh);
    }
  });

  if (opening) {
    group.add(opening.group);
    // the sand pour's firelight shades down to its foot (see ./firelightFalloff)
    groundSandPour(opening.group);
    triangles += opening.triangles;
    opening.update(0, openingShare(startLit));
    disposables.push(opening);
  }
  setWebLight(startLit);
  const air = createGalleryAir(
    GALLERY_CRACK_SEED,
    await readGalleryAirMade({
      model: async (file) => (await gltfLoader.loadAsync(`${baseUrl}/${file}`)).scene,
      map: async (file, colour) => {
        const ahead = ARCH_AIR_PICTURES_AHEAD.some((name) => file.includes(name));
        const tex = await loadTexture(
          texLoader,
          `${baseUrl}/${file}`,
          colour ? THREE.SRGBColorSpace : THREE.NoColorSpace,
          false,
        );
        disposables.push(tex);
        if (ahead) addDecodedAhead(tex, 1);
        else if (ARCH_SMALL_AIR_PICTURES_AHEAD.some((name) => file.includes(name))) picturesAhead.add(() => tex, 1);
        return tex;
      },
    }),
  );
  // The dust round the sand mound: its map comes after the air is built (polish.ts), so it is asked for each frame
  // until it has.
  const moundDust = air.group.getObjectByName('gallery_sand_mound_dust') as THREE.Mesh | undefined;
  const moundDustMap = (moundDust?.material as THREE.ShaderMaterial | undefined)?.uniforms?.uMap as
    | { value: THREE.Texture | null }
    | undefined;
  if (moundDustMap) picturesAhead.add(() => moundDustMap.value, 1);
  group.add(air.group);
  triangles += air.triangles;
  air.update(0, openingShare(startLit));
  const foreFill = createGalleryForeFill();
  group.add(foreFill.light);
  foreFill.update(openingShare(startLit));
  disposables.push(air);
  // The warm mist round the sand pour (pourHalo.ts): a little more of the hall's floor mist, read from the made
  // mist map the air has just been built with; it follows the lit torches as the air does.
  const pourHalo = createPourHalo(pourHaloMistFromAir(air.group));
  group.add(pourHalo.mesh);
  triangles += pourHalo.triangles;
  pourHalo.update(0, openingShare(startLit));
  disposables.push(pourHalo);

  // Add deterministic small limestone rubble chunks tucked along the 16 plinth bases,
  // sharing the plinth material & baked firelight rectangles.
  const plinthMesh = meshes.find((m) => m.name === 'arch_plinth');
  if (plinthMesh) plinthMesh.renderOrder = 1; // Order 495dr: the plinths are drawn after the kings on every page load; a king's foot and its plinth tie in depth and three.js otherwise orders them by material id, which follows which loader finished first
  if (plinthMesh && !Array.isArray(plinthMesh.material)) {
    const rubbleMesh = buildPlinthRubbleMesh(placement.placements, plinthMesh.material);
    if (rubbleMesh) {
      disposables.push(rubbleMesh.geometry);
      triangles += (rubbleMesh.geometry.getAttribute('position').count / 3) * rubbleMesh.count;
      cullByTier(rubbleMesh);
      meshes.push(rubbleMesh);
      group.add(rubbleMesh);
    }
  }

  // A plain dark liner just outside the hall's stone (shellLiner.ts): a pin-hole where two sheets of stone meet
  // shows dark, not another room's stone or the bare background.
  // It is left out of the room capture, so the mirror the gold and stone read is what it was before the liner stood.
  // Its faces and its black are made offline and read here (public/assets/gallery/liner): no mesh of it is written in the page.
  const [linerModel, linerMap] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${GALLERY_SHELL_LINER.glb}`),
    loadTexture(texLoader, `${baseUrl}/${GALLERY_SHELL_LINER.map}`, THREE.SRGBColorSpace, false),
  ]);
  disposables.push(linerMap);
  const shellLiner = createShellLinerFromModel(linerModel.scene, linerMap, { leftOutWhile: () => envCapture.isCapturing() });
  group.add(shellLiner.mesh);
  disposables.push(shellLiner);

  envCapture.registerFlush((renderer) => sumLayers(renderer));
  // The first mesh that is drawn sums the sheets before the hall reads them, and updates the room capture.
  // The world boxes of the listed stone: taken at the first draw, when the hall stands where it is placed.
  // Which list a mesh reads is settled here, from the material it was built with: a view that swaps the materials
  // for its own (the clay view) must not change which stone is listed.
  const lampListOfMesh = new Map<THREE.InstancedMesh, GalleryLampList>();
  for (const mesh of meshes) {
    const list = Array.isArray(mesh.material) ? undefined : lampListOfMaterial.get(mesh.material);
    if (list) lampListOfMesh.set(mesh, list);
  }
  let stoneBoxTaken = false;
  const takeStoneBox = (): void => {
    stoneBoxTaken = true;
    const hall = new THREE.Box3();
    const one = new THREE.Box3();
    const placed = new THREE.Matrix4();
    for (const mesh of meshes) {
      const list = lampListOfMesh.get(mesh);
      const geometryBox = new THREE.Box3().setFromBufferAttribute(
        mesh.geometry.getAttribute('position') as THREE.BufferAttribute,
      );
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, placed);
        one.copy(geometryBox).applyMatrix4(placed).applyMatrix4(mesh.matrixWorld);
        hall.union(one);
        list?.box.union(one);
      }
    }
    // the wall's front: its face on the hall's side, along its thin level axis
    const wall = lampLists.end_wall_south.box;
    if (!wall.isEmpty()) {
      const size = wall.getSize(new THREE.Vector3());
      const axis = size.x < size.z ? 0 : 2;
      const sign = hall.getCenter(new THREE.Vector3()).getComponent(axis) >= wall.getCenter(new THREE.Vector3()).getComponent(axis) ? 1 : -1;
      wallFront.axis = axis;
      wallFront.sign = sign;
      wallFront.plane = sign > 0 ? wall.max.getComponent(axis) : wall.min.getComponent(axis);
      wallFront.ready = true;
    }
  };
  // What stands beyond the south end wall is drawn only inside the Key Room doorway's rectangle while the camera
  // stands in the hall and the hall is closed: its own stone, and the liner behind the stone's seams
  // (doorwayScissor.ts).
  const shellParts = new Set(['arch_end_wall_south', 'arch_wall_side', 'arch_floor', 'arch_ceiling', 'arch_beam', 'arch_end_wall']);
  const doorwayScissor = createSouthDoorwayScissor([...meshes.filter((mesh) => shellParts.has(mesh.name)), shellLiner.mesh]);
  disposables.push(doorwayScissor);
  for (const mesh of meshes) {
    const lampList = lampListOfMesh.get(mesh);
    mesh.onBeforeRender = (renderer, scene, camera) => {
      doorwayScissor.update(renderer as THREE.WebGLRenderer, scene as THREE.Scene, camera);
      if (!(envCapture.isCapturing() || scene.userData?.skipEnvCapture === true)) {
        // Ruling 538pg item 1: where the viewer is at this draw of the view, for full files of a far king that
        // came late (kings/lateStepUp.ts). The headset's draw hands the Gallery no camera anywhere else.
        noteLateStepUpViewer(camera);
        syncUnlitFloor(scene as THREE.Scene);
        picturesAhead.step(renderer as THREE.WebGLRenderer);
        sumLayers(renderer as THREE.WebGLRenderer);
        envCapture.update(renderer as THREE.WebGLRenderer, scene as THREE.Scene, camera);
      }
      if (lampList) {
        // Every draw, room captures too: the lamps stand in view space, so each camera needs its own. LAST, after the
        // room capture above: a capture draws this same stone through its own cameras and leaves their lamps in
        // the list, so the list is filled again for the camera of the draw that is about to be made.
        if (!stoneBoxTaken) takeStoneBox();
        lampList.update(renderer as THREE.WebGLRenderer, scene, camera);
      }
    };
  }

  const baseEmissives = new Map<THREE.MeshStandardMaterial, THREE.Color>();
  for (const m of meshes) {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      if (mat instanceof THREE.MeshStandardMaterial && !baseEmissives.has(mat)) {
        baseEmissives.set(mat, mat.emissive.clone());
      }
    }
  }
  const emissiveScratch = new THREE.Color();
  const scales = layers.map(() => -1);
  let litKey = '';
  const setLitTorches = (litFlags: readonly boolean[], timeS = 0, sceneTimeS = timeS): void => {
    const key = layers.map((layer) => (litFlags[layer.torchIndex] ? '1' : '0')).join('');
    if (key !== litKey) {
      litKey = key;
      picturesAhead.holdNextFrame();
      baseUnlitShare = 1 - openingShare(litFlags);
      syncUnlitFloor();
      envCapture.markDirty();
    }
    let fadeOver = false;
    layers.forEach((layer, i) => {
      const lit = litFlags[layer.torchIndex] ?? false;
      if (lit && !layerHere[i]) void fetchLayer(i);
      const fade = layerFade[i]!;
      const full = lit && layerHere[i] ? layer.range * torchFlicker(layer.torchIndex, timeS) : 0;
      // A sheet that came late while its torch was out has nothing to bring in: lit afterwards, it is as any other.
      if (fade.fading() && !(full > 0)) fade.arrive(false);
      const fading = fade.fading();
      const scale = fading ? full * fade.at(sceneTimeS) : full;
      if (fading && !fade.fading()) fadeOver = true;
      if (scale !== scales[i]) {
        scales[i] = scale;
        const mat = layerMaterials[i]!;
        mat.uniforms.uScale!.value = scale;
        mat.visible = scale > 0;
        sumDirty = true;
      }
    });
    // The light that came late is all there: the room's picture of itself is made once more, with it.
    if (fadeOver) envCapture.markDirty();
  };
  let lastFlags: readonly boolean[] = startLit;
  let lastTime = 0;
  let lastSceneTime = 0;
  const setLit = (litFlags: readonly boolean[], timeS = 0, sceneTimeS = timeS): void => {
    // The Gallery's one upload of this frame (kings/fireUpload.ts): granted here too, so the Hall's pictures go up
    // when no king has been loaded yet.
    allowOneFireUploadThisFrame();
    lastFlags = litFlags;
    lastTime = timeS;
    lastSceneTime = sceneTimeS;
    setLitTorches(litFlags, timeS, sceneTimeS);
    setGalleryPolishLit(polishUniforms, litFlags);
    opening?.update(timeS, openingShare(litFlags));
    air.update(timeS, openingShare(litFlags));
    pourHalo.update(timeS, openingShare(litFlags));
    foreFill.update(openingShare(litFlags));
    setWebLight(litFlags);
  };
  onLayerHere = () => {
    envCapture.markDirty();
    setLitTorches(lastFlags, lastTime, lastSceneTime);
  };

  return {
    group,
    meshes,
    placement,
    layers,
    uniforms,
    triangles,
    setLitTorches: setLit,
    preloadAllLayers: async () => {
      await Promise.all(layers.map((_, i) => fetchLayer(i)));
    },
    lightLayerScales: () => scales,
    uploadPictureAhead: (renderer) => picturesAhead.step(renderer),
    addPictureAhead: (source, priority) => picturesAhead.add(source, priority),
    setTier: (tier: string) => {
      tierNow = tier;
      const culled = archCulledAtTier(tier);
      for (const mesh of culledParts) mesh.frustumCulled = culled;
    },
    dispose: () => {
      takenDown = true;
      picturesAhead.clear();
      if (ownsEnvCapture) envCapture.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

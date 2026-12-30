// Shared PBR & volumetric material palette for Area 9 (The escape), derived from config/look.json and kit/04-LOOK.md.
// All textures come from createEscapeTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import type { EscapeTextureAtlas } from './textures';

export interface EscapeMaterials {
  readonly desertSandFlood: THREE.MeshStandardMaterial;
  readonly desertSandCone: THREE.MeshStandardMaterial;
  readonly sandCurtain: THREE.MeshLambertMaterial;
  readonly crackedSandstone: THREE.MeshStandardMaterial;
  readonly brokenLintel: THREE.MeshStandardMaterial;
  readonly starCeilingChunk: THREE.MeshStandardMaterial;
  readonly gildedKing: THREE.MeshStandardMaterial;
  readonly kingHollowInterior: THREE.MeshStandardMaterial;
  readonly dustHazeSheet: THREE.MeshBasicMaterial;
  readonly debrisSpark: THREE.MeshBasicMaterial;
  readonly daylightShaftOuter: THREE.MeshBasicMaterial;
  readonly daylightShaftCore: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createEscapeMaterials(atlas: EscapeTextureAtlas): EscapeMaterials {
  const desertSandFlood = new THREE.MeshStandardMaterial({
    name: 'escape_desert_sand_flood',
    map: atlas.desertSand.map,
    roughnessMap: atlas.desertSand.roughnessMap,
    bumpMap: atlas.desertSand.bumpMap,
    bumpScale: 0.045,
    color: 0xf4f5f6,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
  });
  guardFloodBumpNormal(desertSandFlood);

  const desertSandCone = new THREE.MeshStandardMaterial({
    name: 'escape_desert_sand_cone',
    map: atlas.desertSand.map,
    roughnessMap: atlas.desertSand.roughnessMap,
    bumpMap: atlas.desertSand.bumpMap,
    bumpScale: 0.038,
    color: 0xd1b07d,
    roughness: 0.94,
    metalness: 0.0,
  });

  const sandCurtain = new THREE.MeshLambertMaterial({
    name: 'escape_sand_curtain',
    map: atlas.sandCurtain,
    color: 0xe8d5b0,
    emissive: new THREE.Color(0xa68c60),
    emissiveIntensity: 0.48,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  finishEscapeSandCurtain(sandCurtain);

  const crackedSandstone = new THREE.MeshStandardMaterial({
    name: 'escape_cracked_sandstone',
    map: atlas.crackedSandstone.map,
    roughnessMap: atlas.crackedSandstone.roughnessMap,
    bumpMap: atlas.crackedSandstone.bumpMap,
    bumpScale: 0.095,
    color: 0xa89274,
    roughness: 0.80,
    metalness: 0.03,
  });

  const brokenLintel = new THREE.MeshStandardMaterial({
    name: 'escape_broken_lintel',
    map: atlas.crackedSandstone.map,
    roughnessMap: atlas.crackedSandstone.roughnessMap,
    bumpMap: atlas.crackedSandstone.bumpMap,
    bumpScale: 0.06,
    color: 0x89745a,
    roughness: 0.92,
    metalness: 0.03,
  });

  const starCeilingChunk = new THREE.MeshStandardMaterial({
    name: 'escape_star_ceiling_chunk',
    map: atlas.starCeilingChunk.map,
    roughnessMap: atlas.starCeilingChunk.roughnessMap,
    bumpMap: atlas.starCeilingChunk.bumpMap,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.14,
  });

  const gildedKing = new THREE.MeshStandardMaterial({
    name: 'escape_gilded_king',
    map: atlas.gildedKing.map,
    roughnessMap: atlas.gildedKing.roughnessMap,
    bumpMap: atlas.gildedKing.bumpMap,
    bumpScale: 0.032,
    color: 0xf2c14e,
    roughness: 0.26,
    metalness: 0.9,
  });

  const kingHollowInterior = new THREE.MeshStandardMaterial({
    name: 'escape_king_hollow_interior',
    color: 0x16110e,
    roughness: 0.95,
    metalness: 0.05,
  });

  const dustHazeSheet = new THREE.MeshBasicMaterial({
    name: 'escape_dust_haze_sheet',
    map: atlas.dustHaze,
    color: 0xf0be62,
    vertexColors: true,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const debrisSpark = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'escape_debris_spark',
      color: 0xffc66e,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );

  const daylightShaftOuter = new THREE.MeshBasicMaterial({
    name: 'escape_daylight_shaft_outer',
    map: atlas.daylightShaft,
    color: 0xffdfa8,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const daylightShaftCore = new THREE.MeshBasicMaterial({
    name: 'escape_daylight_shaft_core',
    map: atlas.daylightShaft,
    color: 0xfff6dc,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const allMaterials: THREE.Material[] = [
    desertSandFlood,
    desertSandCone,
    sandCurtain,
    crackedSandstone,
    brokenLintel,
    starCeilingChunk,
    gildedKing,
    kingHollowInterior,
    dustHazeSheet,
    debrisSpark,
    daylightShaftOuter,
    daylightShaftCore,
  ];

  return {
    desertSandFlood,
    desertSandCone,
    sandCurtain,
    crackedSandstone,
    brokenLintel,
    starCeilingChunk,
    gildedKing,
    kingHollowInterior,
    dustHazeSheet,
    debrisSpark,
    daylightShaftOuter,
    daylightShaftCore,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}

/** The bump line of three's `normal_fragment_maps` chunk, as three ships it. */
const BUMP_NORMAL_LINE = 'normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );';

export const FLOOD_NORMAL_KEY = 'escape_flood_finite_normal_v1';

/**
 * The same bump line, kept for every ordinary fragment. Three normalizes the screen derivatives and the bumped normal;
 * on an edge-on fragment of the flood that is a zero vector and the result is not a number, which a mirror capture then
 * spreads over a whole room. Only where the bumped normal is not a finite unit vector, the unperturbed surface normal is
 * used instead, and the view-facing normal if that one is degenerate as well.
 */
const FLOOD_NORMAL_LINES = [
  'vec3 escFloodBumped = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );',
  'float escFloodBumpedSq = dot( escFloodBumped, escFloodBumped );',
  'float escFloodPlainSq = dot( nonPerturbedNormal, nonPerturbedNormal );',
  'vec3 escFloodPlain = ( escFloodPlainSq > 0.25 && escFloodPlainSq < 4.0 ) ? nonPerturbedNormal : vec3( 0.0, 0.0, 1.0 );',
  'normal = ( escFloodBumpedSq > 0.25 && escFloodBumpedSq < 4.0 ) ? escFloodBumped : escFloodPlain;',
].join('\n\t');

/** The fragment shader with the flood's bump line guarded; unchanged if three's chunk no longer holds that line. */
export function floodFiniteNormalFragment(fragmentShader: string): string {
  const chunk = THREE.ShaderChunk.normal_fragment_maps;
  if (!chunk.includes(BUMP_NORMAL_LINE)) return fragmentShader;
  return fragmentShader.replace(
    '#include <normal_fragment_maps>',
    chunk.replace(BUMP_NORMAL_LINE, FLOOD_NORMAL_LINES),
  );
}

export interface EscapeFloodRoomDeltaUniforms {
  uEscFloodDeltaBurial: { value: number };
  uEscFloodDeltaGallery: { value: number };
  uEscFloodDeltaKeyroom: { value: number };
  uEscFloodDeltaBridge: { value: number };
  uEscFloodDeltaPillars: { value: number };
}

const FLOOD_ROOM_VERTEX_UNIFORMS = [
  'uniform float uEscFloodDeltaBurial;',
  'uniform float uEscFloodDeltaGallery;',
  'uniform float uEscFloodDeltaKeyroom;',
  'uniform float uEscFloodDeltaBridge;',
  'uniform float uEscFloodDeltaPillars;',
  'varying vec3 vEscFloodWorldPos;',
].join('\n');

const FLOOD_ROOM_VERTEX_DISPLACE = [
  '#include <begin_vertex>',
  'vec3 escFloodWp = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
  'float escFloodWorldZ = escFloodWp.z;',
  'float escFloodRoomDelta = uEscFloodDeltaBurial;',
  'escFloodRoomDelta = mix( escFloodRoomDelta, uEscFloodDeltaGallery, smoothstep( -106.0, -103.5, escFloodWorldZ ) );',
  'escFloodRoomDelta = mix( escFloodRoomDelta, uEscFloodDeltaKeyroom, smoothstep( -72.2, -69.2, escFloodWorldZ ) );',
  'escFloodRoomDelta = mix( escFloodRoomDelta, uEscFloodDeltaBridge,  smoothstep( -66.5, -64.5, escFloodWorldZ ) );',
  'escFloodRoomDelta = mix( escFloodRoomDelta, uEscFloodDeltaPillars, smoothstep( -54.5, -52.5, escFloodWorldZ ) );',
  'escFloodRoomDelta = mix( escFloodRoomDelta, 0.0, smoothstep( -28.0, -27.2, escFloodWorldZ ) );',
  'transformed.y += escFloodRoomDelta;',
  'vEscFloodWorldPos = vec3( escFloodWp.x, escFloodWp.y + escFloodRoomDelta, escFloodWorldZ );',
].join('\n\t');

const FLOOD_SAND_MICRO_DETAIL = [
  '#include <map_fragment>',
  '{',
  '  vec2 escSp = vEscFloodWorldPos.xz;',
  '  float escWarp = sin( escSp.x * 1.45 + escSp.y * 0.65 ) * 0.65 + cos( escSp.x * 2.7 - escSp.y * 1.1 ) * 0.35;',
  '  float escRipple = sin( escSp.y * 9.5 + escWarp * 2.1 ) * 0.5 + 0.5;',
  '  float escCross = sin( escSp.x * 7.2 - escSp.y * 4.4 + escWarp ) * 0.5 + 0.5;',
  '  float escFine = sin( escSp.x * 23.0 + escSp.y * 19.0 + escWarp * 1.3 ) * cos( escSp.x * 17.0 - escSp.y * 29.0 ) * 0.5 + 0.5;',
  '  float escShade = mix( 0.90, 1.08, escRipple * 0.64 + escCross * 0.24 + escFine * 0.12 );',
  '  float escLum = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );',
  '  vec3 escPale = mix( diffuseColor.rgb, vec3( escLum ), 0.60 ) * vec3( 1.28, 1.40, 1.62 );',
  '  diffuseColor.rgb = min( escPale * escShade, vec3( 0.92 ) );',
  '}',
].join('\n\t');

const FLOOD_SAND_FIRELIGHT_BALANCE = [
  '{',
  '  float escOutLum = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) );',
  '  vec3 escPaleSandLit = vec3( 1.35, 0.96, 0.56 ) * escOutLum;',
  '  outgoingLight = mix( outgoingLight, escPaleSandLit, 0.75 ) * 2.25;',
  '}',
  '#include <opaque_fragment>',
].join('\n\t');

/** Injects smooth per-room doorway sand-height deltas into the interior flood vertex shader. */
export function floodRoomHeightVertex(vertexShader: string): string {
  if (!vertexShader.includes('#include <begin_vertex>')) return vertexShader;
  return vertexShader
    .replace('#include <common>', `#include <common>\n${FLOOD_ROOM_VERTEX_UNIFORMS}`)
    .replace('#include <begin_vertex>', FLOOD_ROOM_VERTEX_DISPLACE);
}

/** Installs the camera-distance fade & grain filament shader hook on `escape_sand_curtain` (shared with boot warmup proxy). */
export function finishEscapeSandCurtain(sandCurtain: THREE.MeshLambertMaterial): void {
  sandCurtain.customProgramCacheKey = () => 'MeshLambertMaterial_escape_sand_curtain_camfade_v4';
  sandCurtain.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vEscapeCurtainWorldPos;
varying vec2 vEscapeCurtainUv;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vEscapeCurtainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vEscapeCurtainUv = uv;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vEscapeCurtainWorldPos;
varying vec2 vEscapeCurtainUv;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float escapeCurtainEyeDist = length(cameraPosition - vEscapeCurtainWorldPos);
diffuseColor.a *= smoothstep(0.45, 2.20, escapeCurtainEyeDist);
float escVertFade = smoothstep(0.03, 0.30, vEscapeCurtainUv.y) * (1.0 - smoothstep(0.85, 0.99, vEscapeCurtainUv.y));
float escEdgeDist = 1.0 - abs(vEscapeCurtainUv.x * 2.0 - 1.0);
float escBandRnd = fract(sin(floor(vEscapeCurtainUv.x * 24.0) * 12.9898 + floor(vEscapeCurtainWorldPos.z * 2.0) * 78.233) * 43758.5453);
float escEdgeTear = smoothstep(0.02 + escBandRnd * 0.26, 0.52, escEdgeDist);
float escFilament = 0.46 + 0.54 * sin(vEscapeCurtainUv.x * 46.0 + vEscapeCurtainWorldPos.z * 3.1 + sin(vMapUv.y * 14.0) * 1.5);
vec2 escGrainCell = floor(vec2(vEscapeCurtainUv.x * 44.0, vMapUv.y * 108.0));
float escGrainRnd = fract(sin(dot(escGrainCell, vec2(127.1, 311.7))) * 43758.5453);
float escGrainSpec = smoothstep(0.68, 0.94, escGrainRnd);
float escDarkGrit = smoothstep(0.86, 0.99, fract(escGrainRnd * 17.3));
diffuseColor.a *= escVertFade * escEdgeTear * (0.44 + 0.34 * escFilament + 0.52 * escGrainSpec);
diffuseColor.rgb = mix(diffuseColor.rgb * (0.88 + 0.26 * escGrainSpec), vec3(0.24, 0.19, 0.13), escDarkGrit * 0.58);`,
      );
  };
}

/** For the sand flood material alone: no other material, no shared chunk and no renderer setting is touched. */
export function guardFloodBumpNormal(material: THREE.MeshStandardMaterial): void {
  const deltas: EscapeFloodRoomDeltaUniforms = {
    uEscFloodDeltaBurial: { value: 0 },
    uEscFloodDeltaGallery: { value: 0 },
    uEscFloodDeltaKeyroom: { value: 0 },
    uEscFloodDeltaBridge: { value: 0 },
    uEscFloodDeltaPillars: { value: 0 },
  };
  material.userData.escapeRoomFloodDeltas = deltas;
  material.onBeforeCompile = (shader): void => {
    if (shader.uniforms) Object.assign(shader.uniforms, deltas);
    if (typeof shader.vertexShader === 'string') {
      shader.vertexShader = floodRoomHeightVertex(shader.vertexShader);
    }
    let frag = floodFiniteNormalFragment(shader.fragmentShader);
    if (frag.includes('#include <common>') && frag.includes('#include <map_fragment>')) {
      frag = frag
        .replace('#include <common>', '#include <common>\nvarying vec3 vEscFloodWorldPos;')
        .replace('#include <map_fragment>', FLOOD_SAND_MICRO_DETAIL);
    }
    if (frag.includes('#include <opaque_fragment>')) {
      frag = frag.replace('#include <opaque_fragment>', FLOOD_SAND_FIRELIGHT_BALANCE);
    }
    shader.fragmentShader = frag;
  };
  material.customProgramCacheKey = (): string => FLOOD_NORMAL_KEY;
}

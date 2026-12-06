// Light, air and grounding polish for the hall of the Gallery of Kings (Area 7), in work.
// 1. Pools: the baked firelight on the floor and the sand is gathered round each lit torch and let fall between
//    them, so the floor reads as pools of amber with dark stone between (kit/04-LOOK.md, 2, lines 2 and 3).
// 2. Grounding: a soft contact shade on the floor and the sand round every plinth, and on each plinth's top round
//    the base of its king, worked out in the shader from the plinths' own places (no picture, no decal).
// 3. The ceiling's crack as broken stone with depth: two lips of fractured slab hang under the ceiling along a
//    jagged gap, the gap lies back between them, and dusty light and falling sand come down from it.
// Zero Math.random, zero wall clock: everything follows (seed, time, lit torches). With no torch lit, nothing here
// gives light.

import * as THREE from 'three';
import { GALLERY_SAND_CONE, GALLERY_TORCHES } from './spec';
import { hash01 } from './fire/flicker';

export const GALLERY_POLISH = {
  /** Width of a pool of firelight on the floor (m, one sigma) and how far it sits in from its torch toward the aisle. */
  poolSigmaM: 2.05,
  poolInsetShare: 0.7,
  /** Gain on the baked firelight between pools and at a pool's middle. */
  poolLow: 0.13,
  poolHigh: 1.85,
  /** Share of a live light's diffuse (the walker's torch) the floor and sand keep. */
  floorLiveDiffuseShare: 0.5,
  /** Colour over the floor's and the sand's maps: warmer and deeper than the pale stone as painted. */
  floorTint: [0.8, 0.6, 0.42] as readonly [number, number, number],
  sandTint: [0.86, 0.66, 0.46] as readonly [number, number, number],
  /** Contact shade round a plinth: darkest share of light kept at the foot, and its reach (m). */
  plinthContactKeep: 0.22,
  plinthContactReachM: 0.34,
  /** Contact shade on a plinth's top round the king's base: half-size of the base (m), keep, reach. */
  kingBaseHalfM: [0.47, 0.4] as readonly [number, number],
  kingContactKeep: 0.25,
  kingContactReachM: 0.22,
  /** How far a king stands from its plinth's middle toward the wall (m). */
  kingInsetM: 0.3,
  /** Foreground: share of the floor's light left nearest the entrance, and the z span over which it comes back. */
  foreKeep: 0.36,
  foreFromZ: -71.0,
  foreToZ: -77.6,
  /** Upper shade: share of light left on the ceiling, beams, wall tops and capitals, and the heights it fades over. */
  upperKeep: 0.74,
  upperFromY: 0.3,
  upperToY: 2.9,
  /** The crack as a hairline: half width (m) at its thinnest and widest, and how many side branches. */
  crackHairHalfM: [0.04, 0.17] as readonly [number, number],
  crackBranchShare: 0.36,
  /** Low mist over the floor in the midground: cards across the aisle, their height band and peak opacity. */
  mistCards: 5,
  mistFromZ: -76.2,
  mistStepZ: -1.15,
  mistLowM: 0.05,
  mistHighM: 1.3,
  mistPeak: 0.135,
  mistMidZ: -85.2,
  mistSpreadZ: 6.0,
  /** The Bay 2 left torch's light stands this far off its flame (x towards the aisle, z towards the entrance), off King 2's chest. */
  king2TorchLightShiftM: [0.5, 0.0, 0.35] as readonly [number, number, number],
  /** Mist puffs (billows standing on the floor) and their peak opacity. */
  mistPuffs: 34,
  mistPuffPeak: 0.26,
  /** Warm bounce onto the starry ceiling: gain, the z it is strongest at and its spread (m). */
  ceilingBounce: 0.55,
  ceilingBounceZ: -77.0,
  ceilingBounceSpreadM: 5.4,
  /** Foreground fill between the Bay 1 kings: place, strength (the torches' unit), reach (m). */
  foreFillAt: [0, -0.2, -73.4] as readonly [number, number, number],
  foreFillStrength: 2.6,
  foreFillReachM: 9.0,
  /** Side fills: the bays' firelight thrown back on the near floor, plinth fronts and columns left and right. */
  sideFillAt: [3.0, -1.4, -71.9] as readonly [number, number, number],
  sideFillStrength: 5.0,
  sideFillReachM: 7.5,
  /** The right side fill's share of the left's (the right mid cell measured too bright and too warm in both views). */
  sideFillRightShare: 0.3,
  /** Low amber glow on the nearest flagstones, just short of the frame's foot: place, strength, reach (m). */
  footGlowAt: [0, -2.7, -73.0] as readonly [number, number, number],
  footGlowStrength: 2.4,
  footGlowReachM: 5.0,
  /** King 2's torso: where bright light is pressed down, the radius (m) and how hard. */
  king2ClampAt: [-3.85, -1.3, -78.9] as readonly [number, number, number],
  king2ClampRadiusM: 1.25,
  king2ClampKnee: 0.85,
  /** The sand stream under the crack: share of the grains in it and its radius (m). */
  sandStreamShare: 0.8,
  sandStreamRadiusM: 0.22,
  /** The far void's curtain: where it hangs (z) and the distances over which it closes (m from the eye). */
  voidCurtainZ: -96.0,
  voidCurtainFromM: 16.0,
  voidCurtainToM: 24.0,
  /** Cobwebs: thread colour in full firelight, and the share of it left with one torch lit (none lit: none). */
  cobwebColor: [0.62, 0.5, 0.36] as readonly [number, number, number],
  cobwebFloorShare: 0.25,
  /** Normal-map strength on the side walls, the end wall and the floor (1 is as baked). */
  reliefNormalScale: 1.9,
  /** Top of a plinth (world y): floor -3.5 plus the block's 0.7 m. */
  plinthTopY: -2.8,
  /** The crack: ceiling height, how far the lips hang, how far they reach to each side. */
  ceilingY: 3.0,
  crackLipDropM: 0.24,
  crackLipReachM: 0.62,
  crackStations: 22,
  crackShaftCards: 0,
  crackSandGrains: 760,
  /** Round 37A, the sand's fall as grains: how many fall, the source's radius at the crack and the spread at the heap (m). */
  sandFallGrains: 2000,
  sandFallSourceM: 0.11,
  sandFallSpreadM: 0.42,
  /** Round 37A, dust hanging round the fall: how many clumps and how far out they reach (m). */
  sandHangDust: 600,
  sandHangReachM: 1.9,
  /** Round 39A, dust rolling over the flags from the heap's foot: how many low clouds; how far they roll toward the
   *  door and away from it (m); a cloud's width (m); the layer's top at first and once settled (m over the flags);
   *  one cloud's cover at its thickest; and the dust's colour under the floor's own light at pool gain 1 (linear). */
  floorDustClouds: 150,
  floorDustReachM: [8.5, 2.6],
  floorDustWideM: [1.3, 2.6],
  floorDustTopM: [0.42, 0.26],
  floorDustCover: 0.42,
  floorDustLight: [0.1, 0.052, 0.022],
} as const;

export interface GalleryPolishUniforms {
  /** x, z of a pool's middle and 1 when its torch is lit (16). */
  uPoolTorch: { value: THREE.Vector3[] };
  /** sigma, low gain, high gain, live diffuse share. */
  uPoolShape: { value: THREE.Vector4 };
  /** centre x, centre z, half x, half z of each plinth (16). */
  uPoolPlinth: { value: THREE.Vector4[] };
  /** plinth keep, plinth reach, king keep, king reach. */
  uPoolContact: { value: THREE.Vector4 };
  /** Share of the torches lit (0..1): the warm bounce onto the ceiling. */
  uBounce: { value: number };
  /** king base half x, half z, plinth top y, the king's inset toward the wall. */
  uPoolKing: { value: THREE.Vector4 };
}

export interface GalleryPlinthFootprint {
  readonly x: number;
  readonly z: number;
  readonly halfX: number;
  readonly halfZ: number;
}

export function createGalleryPolishUniforms(plinths: readonly GalleryPlinthFootprint[]): GalleryPolishUniforms {
  const P = GALLERY_POLISH;
  const torch = GALLERY_TORCHES.map((t) => new THREE.Vector3(t.firePoint[0] * P.poolInsetShare, t.firePoint[2], 0));
  while (torch.length < 16) torch.push(new THREE.Vector3(0, 0, 0));
  const boxes: THREE.Vector4[] = [];
  for (let i = 0; i < 16; i++) {
    const p = plinths[i];
    // an unused slot lies far off, so it shades nothing
    boxes.push(p ? new THREE.Vector4(p.x, p.z, p.halfX, p.halfZ) : new THREE.Vector4(0, 1e6, 0.1, 0.1));
  }
  return {
    uBounce: { value: 0 },
    uPoolTorch: { value: torch.slice(0, 16) },
    uPoolShape: { value: new THREE.Vector4(P.poolSigmaM, P.poolLow, P.poolHigh, P.floorLiveDiffuseShare) },
    uPoolPlinth: { value: boxes },
    uPoolContact: {
      value: new THREE.Vector4(P.plinthContactKeep, P.plinthContactReachM, P.kingContactKeep, P.kingContactReachM),
    },
    uPoolKing: { value: new THREE.Vector4(P.kingBaseHalfM[0], P.kingBaseHalfM[1], P.plinthTopY, P.kingInsetM) },
  };
}

/** Marks which torches burn; an unlit torch has no pool. */
export function setGalleryPolishLit(uniforms: GalleryPolishUniforms, litFlags: readonly boolean[]): void {
  uniforms.uBounce.value = Math.min(1, litFlags.filter(Boolean).length / 6);
  GALLERY_TORCHES.forEach((t, i) => {
    const v = uniforms.uPoolTorch.value[i];
    if (v) v.z = litFlags[t.index] ? 1 : 0;
  });
}

/** Gain on the baked firelight at a point of the floor, as the shader works it out (for tests and measures). */
export function galleryPoolGainAt(x: number, z: number, litFlags: readonly boolean[]): number {
  const P = GALLERY_POLISH;
  let pool = 0;
  for (const t of GALLERY_TORCHES) {
    if (!litFlags[t.index]) continue;
    const dx = x - t.firePoint[0] * P.poolInsetShare;
    const dz = z - t.firePoint[2];
    pool += Math.exp(-(dx * dx + dz * dz) / (2 * P.poolSigmaM * P.poolSigmaM));
  }
  return P.poolLow + (P.poolHigh - P.poolLow) * Math.min(1, Math.max(0, pool));
}

export type GalleryGroundingKind = 'floor' | 'plinth';

/**
 * Adds the pools and the contact shade to a material that already carries the gallery's baked firelight
 * (applyGalleryFireLight ran on it first). `floor`: pools, the plinths' contact shade, less of the live diffuse.
 * `plinth`: the contact shade round the king's base on the top face only.
 */
export function applyGalleryGrounding(
  material: THREE.MeshStandardMaterial,
  uniforms: GalleryPolishUniforms,
  kind: GalleryGroundingKind,
): void {
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.customProgramCacheKey = () => `${prevKey}_ground_${kind}`;
  material.onBeforeCompile = (shader, renderer) => {
    prev.call(material, shader, renderer);
    shader.uniforms.uPoolTorch = uniforms.uPoolTorch;
    shader.uniforms.uPoolShape = uniforms.uPoolShape;
    shader.uniforms.uPoolPlinth = uniforms.uPoolPlinth;
    shader.uniforms.uPoolContact = uniforms.uPoolContact;
    shader.uniforms.uPoolKing = uniforms.uPoolKing;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGalleryPoolPos;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 galleryPoolWp = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          galleryPoolWp = instanceMatrix * galleryPoolWp;
        #endif
        vGalleryPoolPos = ( modelMatrix * galleryPoolWp ).xyz;`,
      );
    const floorBlock = `
        float galleryPool = 0.0;
        for ( int i = 0; i < 16; i ++ ) {
          vec2 gpd = vGalleryPoolPos.xz - uPoolTorch[ i ].xy;
          galleryPool += uPoolTorch[ i ].z * exp( - dot( gpd, gpd ) / ( 2.0 * uPoolShape.x * uPoolShape.x ) );
        }
        float galleryGround = mix( uPoolShape.y, uPoolShape.z, clamp( galleryPool, 0.0, 1.0 ) );
        float galleryContact = 1.0;
        for ( int i = 0; i < 16; i ++ ) {
          vec2 gq = abs( vGalleryPoolPos.xz - uPoolPlinth[ i ].xy ) - uPoolPlinth[ i ].zw;
          float gd = length( max( gq, 0.0 ) );
          galleryContact = min( galleryContact, mix( uPoolContact.x, 1.0, 1.0 - exp( - gd / uPoolContact.y ) ) );
        }
        float galleryFore = mix( ${GALLERY_POLISH.foreKeep.toFixed(3)}, 1.0, smoothstep( ${(-GALLERY_POLISH.foreFromZ).toFixed(3)}, ${(-GALLERY_POLISH.foreToZ).toFixed(3)}, - vGalleryPoolPos.z ) );
        float galleryLive = uPoolShape.w * galleryContact * galleryFore;
        galleryGround *= galleryContact * galleryFore;`;
    const plinthBlock = `
        float galleryGround = 1.0;
        float galleryTop = smoothstep( uPoolKing.z - 0.03, uPoolKing.z - 0.005, vGalleryPoolPos.y );
        float galleryNear = 1e6;
        for ( int i = 0; i < 16; i ++ ) {
          vec2 gq = abs( vGalleryPoolPos.xz - uPoolPlinth[ i ].xy - vec2( sign( uPoolPlinth[ i ].x ) * uPoolKing.w, 0.0 ) ) - uPoolKing.xy;
          galleryNear = min( galleryNear, length( max( gq, 0.0 ) ) );
        }
        galleryGround = mix( 1.0, mix( uPoolContact.z, 1.0, 1.0 - exp( - galleryNear / uPoolContact.w ) ), galleryTop );
        float galleryFore = 1.0;
        float galleryLive = galleryGround;`;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGalleryPoolPos;
        uniform vec3 uPoolTorch[ 16 ];
        uniform vec4 uPoolShape;
        uniform vec4 uPoolPlinth[ 16 ];
        uniform vec4 uPoolContact;
        uniform vec4 uPoolKing;`,
      )
      .replace(
        'irradiance += galleryLight * uGalleryGain;',
        `${kind === 'floor' ? floorBlock : plinthBlock}
        irradiance += galleryLight * uGalleryGain * galleryGround;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= galleryLive;
        reflectedLight.directSpecular *= galleryLive;
        reflectedLight.indirectDiffuse *= mix( 1.0, galleryFore, 0.8 );
        reflectedLight.indirectSpecular *= galleryFore;`,
      );
  };
  material.needsUpdate = true;
}

// --- The ceiling's crack, with depth -------------------------------------------------------------------------------

export interface GalleryCrackStation {
  readonly x: number;
  readonly z: number;
  /** Half the gap's width here (m). */
  readonly half: number;
}

/** The crack's line across the ceiling (the placing's own span: x -0.95..1.55, z -89.8..-78.6), jagged by seed. */
export function galleryCrackStations(seed: number, origin: readonly [number, number, number]): GalleryCrackStation[] {
  const n = GALLERY_POLISH.crackStations;
  const out: GalleryCrackStation[] = [];
  void origin;
  const cone = GALLERY_SAND_CONE.centre;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const overCone = i === Math.floor((n - 1) / 2) || i === Math.ceil((n - 1) / 2);
    const jag = overCone ? 0 : (hash01(seed, i, 71) - 0.5) * 0.3;
    const body = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.7;
    const half = 0.03 + (0.1 + 0.16 * hash01(seed, i, 72)) * body;
    // a diagonal run across the vault: x from one beam to the other, z falling back 3.2 m, the cone under its middle
    out.push({ x: cone[0] - 2.45 + 4.9 * u, z: cone[2] + 1.6 - 3.2 * u + jag, half });
  }
  return out;
}

export interface GalleryCeilingOpeningRig {
  readonly group: THREE.Group;
  readonly stations: readonly GalleryCrackStation[];
  readonly triangles: number;
  /** share: 0 with no torch lit (the hall stays dark), up to 1. */
  readonly update: (timeS: number, share: number, litFlags?: readonly boolean[]) => void;
  readonly dispose: () => void;
}

const SHAFT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }
`;

const SHAFT_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform float uSeed;
  varying vec2 vUv;
  void main() {
    float across = ( vUv.x - 0.5 ) * 2.0;
    float down = 1.0 - vUv.y;
    float widen = mix( 0.16, 0.62, down );
    float core = exp( - across * across / ( widen * widen ) );
    float rays = 0.62 + 0.38 * sin( across * 23.0 + uSeed * 3.1 + down * 2.0 ) * sin( across * 9.0 - uSeed + uTimeS * 0.11 );
    float dust = 0.72 + 0.28 * sin( down * 9.0 - uTimeS * 0.37 + across * 4.0 + uSeed * 5.0 );
    float fall = smoothstep( 0.0, 0.05, down ) * pow( 1.0 - smoothstep( 0.1, 1.0, down ), 1.25 );
    float a = core * rays * dust * fall * uShare;
    if ( a < 0.002 ) discard;
    gl_FragColor = vec4( vec3( 1.0, 0.66, 0.34 ) * a, a );
  }
`;

const SAND_VERT = /* glsl */ `
  uniform float uTimeS;
  uniform float uDrop;
  attribute vec3 aFall;
  varying float vFade;
  void main() {
    vec3 p = position;
    float t = fract( aFall.x + uTimeS * aFall.y );
    p.y -= t * uDrop;
    p.x += sin( t * 9.0 + aFall.z * 6.28 ) * 0.012;
    vFade = smoothstep( 0.0, 0.04, t ) * ( 1.0 - smoothstep( 0.86, 1.0, t ) );
    vec4 mv = modelViewMatrix * vec4( p, 1.0 );
    gl_PointSize = max( 1.0, ( 1.0 + 1.6 * aFall.z ) * ( 7.0 / max( - mv.z, 0.5 ) ) );
    gl_Position = projectionMatrix * mv;
  }
`;

const SAND_FRAG = /* glsl */ `
  uniform float uShare;
  varying float vFade;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = 1.0 - smoothstep( 0.18, 0.5, length( c ) );
    float a = r * vFade * uShare;
    if ( a < 0.01 ) discard;
    gl_FragColor = vec4( vec3( 1.0, 0.74, 0.42 ) * a, a );
  }
`;

// Round 37A: the sand under the crack as grains. Each point is one grain (or one clump of hanging dust): it leaves the
// crack's middle at rest, quickens as it falls, drifts outward on the way down and lands on the heap where it stands.
// A grain smaller than a pixel keeps its pixel and gives up light in proportion, so the fall never closes into a line.
// The light on it is the torches' (uShare is the share of the hall's torches burning), strongest at their height.
const GRAIN_VERT = /* glsl */ `
  uniform float uTimeS;
  uniform float uViewH;
  attribute vec4 aGrain; // phase, falls per second, size (m), kind (0 a falling grain, 1 hanging dust)
  attribute vec4 aDrift; // metres sideways (x, z) by the end, a sway phase, metres fallen by the end
  varying float vFade;
  varying float vSoft;
  void main() {
    vec3 p = position;
    float t = fract( aGrain.x + uTimeS * aGrain.y );
    float seen;
    if ( aGrain.w < 0.5 ) {
      float fall = t * ( 0.22 + 0.78 * t );
      p.y -= fall * aDrift.w;
      p.xz += aDrift.xy * pow( fall, 1.35 );
      p.x += sin( t * 7.0 + aDrift.z * 6.28 ) * 0.012 * fall;
      // the trickle comes in spurts: what left the crack at a thin moment stays thin all the way down
      float left = uTimeS - t / aGrain.y;
      float spurt = 0.3 + 0.7 * smoothstep( -0.5, 0.7, sin( left * 1.9 ) + 0.7 * sin( left * 0.73 + 1.3 ) );
      seen = smoothstep( 0.0, 0.03, t ) * ( 1.0 - smoothstep( 0.985, 1.0, t ) ) * spurt;
      vSoft = 0.0;
    } else {
      p.y -= t * aDrift.w;
      p.x += aDrift.x * t + 0.1 * sin( uTimeS * 0.21 + aDrift.z * 6.28 );
      p.z += aDrift.y * t + 0.1 * cos( uTimeS * 0.17 + aDrift.z * 4.1 );
      seen = smoothstep( 0.0, 0.18, t ) * ( 1.0 - smoothstep( 0.7, 1.0, t ) );
      vSoft = 1.0;
    }
    // torchlight: full at the torches' height, thin up under the vault and down in the heap's own shade
    float lit = 0.16 + 0.84 * exp( - pow( ( p.y + 1.7 ) / 2.1, 2.0 ) );
    vec4 mv = modelViewMatrix * vec4( p, 1.0 );
    float px = aGrain.z * projectionMatrix[1][1] * uViewH * 0.5 / max( - mv.z, 0.3 );
    vFade = seen * lit * min( 1.0, px * px );
    gl_PointSize = clamp( px, 1.0, 64.0 );
    gl_Position = projectionMatrix * mv;
  }
`;

// Round 39A: dust that rolls over the flags. Each instance is one low cloud standing on the floor and facing the eye:
// it leaves the heap's foot, rolls out quickly, slows, sinks and thins. A slow field of thick and thin lies over the
// floor, so the layer is broken. The cloud carries the floor's own light where it stands (the burning torches' pools)
// (falling off faster at a pool's edge) and is drawn over the hall, not added to it: it hides what is behind it by its
// cover and puts no light in.
const FLOOR_DUST_VERT = /* glsl */ `
  #define TORCHES ${GALLERY_TORCHES.length}
  #define HALL_HALF 2.45
  #define FLOOR_Y -3.5
  #define TOP0 ${GALLERY_POLISH.floorDustTopM[0].toFixed(3)}
  #define TOP1 ${GALLERY_POLISH.floorDustTopM[1].toFixed(3)}
  #define COVER ${GALLERY_POLISH.floorDustCover.toFixed(4)}
  uniform float uTimeS;
  uniform vec3 uTorch[ TORCHES ]; // a torch's pool on the floor: x, z, burning
  uniform vec4 uPool; // the pools' width (m), gain between pools, gain in a pool, share of the hall's torches burning
  uniform vec3 uDustLight;
  uniform vec2 uHeap;
  attribute vec2 aCorner;
  attribute vec4 aLife; // phase, lives per second, width (m), a number of its own
  attribute vec4 aWay; // bearing from the heap (rad, 0 toward the door), start (m), reach (m), a second number of its own
  varying vec2 vQ;
  varying float vCover;
  varying vec3 vLight;
  void main() {
    float t = fract( aLife.x + uTimeS * aLife.y );
    float f = 1.0 - pow( 1.0 - t, 2.4 ); // out quickly, then it settles
    float th = aWay.x + 0.22 * f * sin( uTimeS * 0.06 + aWay.w * 6.2832 );
    float r = aWay.y + aWay.z * f;
    vec2 c = uHeap + r * vec2( sin( th ), cos( th ) );
    float e = exp( 2.0 * c.x / HALL_HALF );
    c.x = HALL_HALF * ( e - 1.0 ) / ( e + 1.0 ); // it gathers along the plinths' fronts and does not pass through them
    float wide = aLife.z * ( 0.65 + 0.55 * f );
    float top = mix( TOP0, TOP1, f ) * ( 0.8 + 0.4 * aLife.w );
    float n = sin( c.x * 1.9 + 1.3 * sin( c.y * 0.7 + uTimeS * 0.04 ) + aWay.w * 2.0 ) * sin( c.y * 1.15 - uTimeS * 0.09 + 1.2 * sin( c.x * 0.8 ) );
    float life = smoothstep( 0.0, 0.1, t ) * ( 1.0 - smoothstep( 0.5, 1.0, t ) );
    // thinner at the heap's sides and behind it: there it stands before the dark far end
    vCover = COVER * life * ( 0.05 + 0.95 * smoothstep( -0.1, 0.5, n ) ) * ( 0.15 + 0.85 * pow( 0.5 + 0.5 * cos( aWay.x ), 2.0 ) );
    float pool = 0.0;
    for ( int i = 0; i < TORCHES; i ++ ) {
      vec2 d = c - uTorch[ i ].xy;
      pool += uTorch[ i ].z * exp( - dot( d, d ) / ( 2.0 * uPool.x * uPool.x ) );
    }
    pool = clamp( pool, 0.0, 1.0 );
    vLight = uDustLight * ( uPool.y + ( uPool.z - uPool.y ) * pool * pool ) * uPool.w; // dimmer than the flags at a pool's edge: it stands before the dark far end
    vec3 right = normalize( vec3( viewMatrix[ 0 ][ 0 ], 0.0, viewMatrix[ 2 ][ 0 ] ) ); // the eye's right, kept level
    vec3 foot = ( modelMatrix * vec4( c.x, FLOOR_Y + 0.01, c.y, 1.0 ) ).xyz;
    vec3 p = foot + vec3( 0.0, top * ( 0.5 + 0.5 * aCorner.y ), 0.0 ) + right * ( aCorner.x * wide * 0.5 );
    vQ = aCorner;
    gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
  }
`;

const FLOOR_DUST_FRAG = /* glsl */ `
  varying vec2 vQ;
  varying float vCover;
  varying vec3 vLight;
  void main() {
    float across = exp( - vQ.x * vQ.x * 3.2 ) * ( 1.0 - smoothstep( 0.7, 1.0, abs( vQ.x ) ) );
    float u = 0.5 + 0.5 * vQ.y; // 0 at the flags, 1 at the layer's top
    float up = smoothstep( 0.0, 0.2, u ) * ( 1.0 - smoothstep( 0.3, 1.0, u ) ); // thickest at the ankle, thinning to the shin
    float a = vCover * across * up;
    if ( a < 0.0004 ) discard;
    gl_FragColor = vec4( vLight * a, a );
  }
`;

const GRAIN_FRAG = /* glsl */ `
  uniform float uShare;
  varying float vFade;
  varying float vSoft;
  void main() {
    float d = length( gl_PointCoord - 0.5 );
    float r = mix( 1.0 - smoothstep( 0.3, 0.5, d ), exp( - d * d * 14.0 ) * ( 1.0 - smoothstep( 0.34, 0.5, d ) ) * 0.004, vSoft );
    float a = r * vFade * uShare;
    if ( a < 0.00003 ) discard;
    gl_FragColor = vec4( mix( vec3( 1.0, 0.76, 0.46 ), vec3( 1.0, 0.7, 0.4 ), vSoft ) * a, a );
  }
`;

/**
 * The crack as fractured stone: on each side of a jagged gap a lip of broken slab hangs under the ceiling, thick at
 * the gap and thinning away from it; the gap lies back between the lips at the ceiling's own height. The inner
 * faces and the gap take warm light from above; dusty light and sand fall from it.
 */
export function createGalleryCeilingOpening(
  seed: number,
  origin: readonly [number, number, number] = [0, GALLERY_POLISH.ceilingY, -87.35],
): GalleryCeilingOpeningRig {
  const P = GALLERY_POLISH;
  const stations = galleryCrackStations(seed, origin);
  const y0 = origin[1] - 0.004;
  const pos: number[] = [];
  const col: number[] = [];
  const stoneUnder: [number, number, number] = [0.016, 0.019, 0.036];
  const stoneEdge: [number, number, number] = [0.012, 0.014, 0.027];
  const innerTop: [number, number, number] = [0.2, 0.1, 0.04];
  const innerLow: [number, number, number] = [0.035, 0.018, 0.008];
  const gapCol: [number, number, number] = [0.34, 0.19, 0.08];
  const gapDim: [number, number, number] = [0.06, 0.03, 0.012];
  const quad = (
    a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[],
    ca: readonly number[], cb: readonly number[], cc: readonly number[], cd: readonly number[],
  ): void => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    col.push(...ca, ...cb, ...cc, ...ca, ...cc, ...cd);
  };
  // a hairline: a thin black strip just under the ceiling, a few short branches leaving it
  const black: [number, number, number] = [0.003, 0.003, 0.004];
  // round 12: no pale outline; a chipped edge only a little lighter than the soot of the ceiling
  // round 13: the far wall of the break shows the stone's thickness, warm and dim; the near edge stays in soot
  const lipPale: [number, number, number] = [0.098, 0.064, 0.036];
  const lipDusk: [number, number, number] = [0.045, 0.03, 0.017];
  const lipSoot: [number, number, number] = [0.002, 0.002, 0.002];
  const lipPos: number[] = [];
  const lipCol: number[] = [];
  const hair = (st: GalleryCrackStation): number =>
    // widest where the sand leaves it, a hairline by the time it reaches the frieze
    (P.crackHairHalfM[0] + (P.crackHairHalfM[1] - P.crackHairHalfM[0]) * Math.min(1, Math.max(0, (st.half - 0.03) / 0.26))) *
    (0.22 + 0.78 * Math.exp(-((st.x / 0.95) ** 2)));
  const strip = (ax: number, az: number, ah: number, bx: number, bz: number, bh: number): void => {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    quad(
      [ax - nx * ah, y0, az - nz * ah], [bx - nx * bh, y0, bz - nz * bh],
      [bx + nx * bh, y0, bz + nz * bh], [ax + nx * ah, y0, az + nz * ah],
      black, black, black, black,
    );
    // the broken plaster either side of the black: dusty and pale at the break, falling to soot away from it
    const k = lipPos.length / 18;
    const ra = ah * 0.9 + 0.015 + 0.13 * hash01(seed, k, 91) ** 2;
    const rb = bh * 0.9 + 0.015 + 0.13 * hash01(seed, k, 92) ** 2;
    const ya = y0; // in the plane of the black, beside it and never over it
    for (const sg of [-1, 1]) {
      const pale = nz * sg < 0 ? lipPale : lipDusk; // the wall away from the hall's entrance is the one seen from below
      const ia = ah * sg;
      const ib = bh * sg;
      const oa = (ah + ra) * sg;
      const ob = (bh + rb) * sg;
      lipPos.push(
        ax + nx * ia, ya, az + nz * ia, bx + nx * ib, ya, bz + nz * ib, bx + nx * ob, ya, bz + nz * ob,
        ax + nx * ia, ya, az + nz * ia, bx + nx * ob, ya, bz + nz * ob, ax + nx * oa, ya, az + nz * oa,
      );
      lipCol.push(...pale, ...pale, ...lipSoot, ...pale, ...lipSoot, ...lipSoot);
    }
  };
  const midI = Math.floor((stations.length - 1) / 2);
  for (let i = 0; i < stations.length - 1; i++) {
    const s = stations[i];
    const e = stations[i + 1];
    // each run is broken once more, so the line is jagged at a hand's scale
    const mx = (s.x + e.x) / 2;
    const mz = (s.z + e.z) / 2 + (i === midI ? 0 : (hash01(seed, i, 81) - 0.5) * 0.26);
    const mh = (hair(s) + hair(e)) / 2;
    strip(s.x, s.z, hair(s), mx, mz, mh);
    strip(mx, mz, mh, e.x, e.z, hair(e));
    if (i !== midI && hash01(seed, i, 82) < P.crackBranchShare) {
      const side = hash01(seed, i, 83) < 0.5 ? -1 : 1;
      let bx = mx;
      let bz = mz;
      let bh = mh * 0.7;
      const steps = 3;
      for (let k = 0; k < steps; k++) {
        const len = 0.12 + 0.2 * hash01(seed, i * 7 + k, 84);
        const nx = bx + len * (hash01(seed, i * 7 + k, 85) - 0.35) * 0.9;
        const nz = bz + side * len * (0.55 + 0.4 * hash01(seed, i * 7 + k, 86));
        const nh = k === steps - 1 ? 0.002 : bh * 0.6;
        strip(bx, bz, bh, nx, nz, nh);
        bx = nx;
        bz = nz;
        bh = nh;
      }
    }
  }
  void stoneUnder; void stoneEdge; void innerTop; void innerLow; void gapCol; void gapDim;
  const stoneGeo = new THREE.BufferGeometry();
  stoneGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  stoneGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  stoneGeo.computeBoundingBox();
  stoneGeo.computeBoundingSphere();
  const stoneMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
  const stone = new THREE.Mesh(stoneGeo, stoneMat);
  stone.name = 'gallery_ceiling_opening_stone';
  stone.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'ceiling_opening', state: 'in work' };

  const group = new THREE.Group();
  group.name = 'gallery_ceiling_opening';
  group.add(stone);
  const lipGeo = new THREE.BufferGeometry();
  lipGeo.setAttribute('position', new THREE.Float32BufferAttribute(lipPos, 3));
  lipGeo.setAttribute('color', new THREE.Float32BufferAttribute(lipCol, 3));
  const lipMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
  const lip = new THREE.Mesh(lipGeo, lipMat);
  lip.name = 'gallery_ceiling_opening_lip';
  lip.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'ceiling_opening', state: 'in work' };
  group.add(lip);

  // dusty light under the gap: cards across the aisle at stations along it (they face the hall's length)
  const shaftMats: THREE.ShaderMaterial[] = [];
  const drop = origin[1] - -3.5;
  const cardGeo = new THREE.PlaneGeometry(2.2, drop);
  for (let k = 0; k < P.crackShaftCards; k++) {
    const st = stations[Math.round(((k + 0.5) / P.crackShaftCards) * (stations.length - 1))];
    const mat = new THREE.ShaderMaterial({
      vertexShader: SHAFT_VERT,
      fragmentShader: SHAFT_FRAG,
      uniforms: { uTimeS: { value: 0 }, uShare: { value: 0 }, uSeed: { value: hash01(seed, k, 75) * 10 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const card = new THREE.Mesh(cardGeo, mat);
    card.name = `gallery_ceiling_opening_shaft_${k}`;
    card.position.set(st.x, origin[1] - drop / 2, st.z);
    card.renderOrder = 8;
    card.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'ceiling_opening_shaft', strength: 0.2 + 0.1 * st.half / 0.26 };
    group.add(card);
    shaftMats.push(mat);
  }

  // sand trickling from the gap
  const grains = P.crackSandGrains;
  const gp = new Float32Array(grains * 3);
  const gf = new Float32Array(grains * 3);
  for (let g = 0; g < grains; g++) {
    const inStream = g < grains * P.sandStreamShare;
    const u = inStream ? (stations.length - 1) / 2 : hash01(seed, g, 76) * (stations.length - 1);
    const i = Math.min(stations.length - 2, Math.floor(u));
    const f = u - i;
    const a = stations[i];
    const b = stations[i + 1];
    const half = a.half + (b.half - a.half) * f;
    gp[g * 3] = a.x + (b.x - a.x) * f + (hash01(seed, g, 77) - 0.5) * 2 * (inStream ? P.sandStreamRadiusM : half);
    gp[g * 3 + 1] = origin[1] - 0.02;
    gp[g * 3 + 2] = a.z + (b.z - a.z) * f + (inStream ? (hash01(seed, g, 87) - 0.5) * 2 * P.sandStreamRadiusM : 0);
    gf[g * 3] = hash01(seed, g, 78);
    gf[g * 3 + 1] = (inStream ? 0.42 : 0.11) + 0.1 * hash01(seed, g, 79);
    gf[g * 3 + 2] = hash01(seed, g, 80);
  }
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  sandGeo.setAttribute('aFall', new THREE.BufferAttribute(gf, 3));
  sandGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(origin[0], 0, origin[2] + 3.15), 12);
  const sandMat = new THREE.ShaderMaterial({
    vertexShader: SAND_VERT,
    fragmentShader: SAND_FRAG,
    uniforms: { uTimeS: { value: 0 }, uShare: { value: 0 }, uDrop: { value: drop - 0.05 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  // round 37A: its grains of the old stream column (the first of them) are left undrawn; the dusting along the crack stays
  sandGeo.setDrawRange(Math.ceil(grains * P.sandStreamShare), grains - Math.ceil(grains * P.sandStreamShare));
  const sand = new THREE.Points(sandGeo, sandMat);
  sand.name = 'gallery_ceiling_opening_sand';
  sand.renderOrder = 9;
  sand.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'ceiling_opening_sand' };
  group.add(sand);

  // the heap's profile (the grains land on it)
  const moundR = 2.3;
  // round 12: a heap that stands up, a soft cone with long bell slopes
  // round 37A: no peak. A rounded crown 0.48 m up (the slope is level at the middle), the same long foot; it still
  // covers the architecture's small cone (0.25 m wide at its foot, 0.3 m up)
  const moundH = (r: number): number => 0.47 * Math.exp(-((r / 0.95) ** 2)) + 0.014 * (1 - r / moundR);
  // the stream itself (round 37A): grains, not a card. They leave the crack's middle, fall, spread and land on the
  // heap; around them dust hangs and sinks slowly. Nothing here is lit but by the torches (uShare).
  const cone = GALLERY_SAND_CONE.centre;
  const landY = (r: number): number => -3.5 + moundH(r);
  const fallers = P.sandFallGrains;
  const hangers = P.sandHangDust;
  const sp = new Float32Array((fallers + hangers) * 3);
  const sg = new Float32Array((fallers + hangers) * 4);
  const sd = new Float32Array((fallers + hangers) * 4);
  for (let g = 0; g < fallers + hangers; g++) {
    const th = hash01(seed, g, 131) * Math.PI * 2;
    if (g < fallers) {
      const r0 = P.sandFallSourceM * Math.sqrt(hash01(seed, g, 132));
      const rLand = P.sandFallSpreadM * hash01(seed, g, 133) ** 1.6;
      const th2 = hash01(seed, g, 134) * Math.PI * 2;
      sp[g * 3] = cone[0] + r0 * Math.cos(th);
      sp[g * 3 + 1] = origin[1] - 0.02;
      sp[g * 3 + 2] = cone[2] + r0 * Math.sin(th);
      sg[g * 4] = hash01(seed, g, 135);
      sg[g * 4 + 1] = 0.5 + 0.22 * hash01(seed, g, 136); // 1.4 s to 2 s from the vault to the heap
      sg[g * 4 + 2] = 0.0014 + 0.0015 * hash01(seed, g, 137) ** 2; // sand's own size, 1.4 mm to 2.9 mm
      sg[g * 4 + 3] = 0;
      sd[g * 4] = rLand * Math.cos(th2);
      sd[g * 4 + 1] = rLand * Math.sin(th2);
      sd[g * 4 + 2] = hash01(seed, g, 138);
      sd[g * 4 + 3] = origin[1] - 0.02 - landY(Math.hypot(r0 * Math.cos(th) + rLand * Math.cos(th2), r0 * Math.sin(th) + rLand * Math.sin(th2)));
    } else {
      // hanging dust: spread over the disc round the fall (a little thicker inward), low over the heap, thinning upward
      const r = 0.15 + P.sandHangReachM * hash01(seed, g, 141) ** 0.75;
      const up = 0.5 + 3.6 * hash01(seed, g, 142) ** 2.6;
      sp[g * 3] = cone[0] + r * Math.cos(th);
      sp[g * 3 + 1] = landY(r) + up;
      sp[g * 3 + 2] = cone[2] + r * Math.sin(th);
      sg[g * 4] = hash01(seed, g, 143);
      sg[g * 4 + 1] = 0.035 + 0.04 * hash01(seed, g, 144); // 13 s to 29 s a life
      sg[g * 4 + 2] = 0.4 + 0.5 * hash01(seed, g, 145); // a cloud, not a speck
      sg[g * 4 + 3] = 1;
      sd[g * 4] = (hash01(seed, g, 146) - 0.5) * 0.5;
      sd[g * 4 + 1] = (hash01(seed, g, 147) - 0.5) * 0.5;
      sd[g * 4 + 2] = hash01(seed, g, 148);
      sd[g * 4 + 3] = Math.min(up - 0.05, 0.15 + 0.35 * hash01(seed, g, 149));
    }
  }
  const streamGeo = new THREE.BufferGeometry();
  streamGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  streamGeo.setAttribute('aGrain', new THREE.BufferAttribute(sg, 4));
  streamGeo.setAttribute('aDrift', new THREE.BufferAttribute(sd, 4));
  streamGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(cone[0], -0.25, cone[2]), 5);
  const streamMat = new THREE.ShaderMaterial({
    vertexShader: GRAIN_VERT,
    fragmentShader: GRAIN_FRAG,
    uniforms: { uTimeS: { value: 0 }, uShare: { value: 0 }, uViewH: { value: 765 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    // the shader gives colour times alpha; without this flag the blend multiplied by alpha a second time, so a
    // grain's light went as its area squared and only the coarsest showed
    premultipliedAlpha: true,
  });
  const stream = new THREE.Points(streamGeo, streamMat);
  stream.name = 'gallery_sand_stream';
  stream.renderOrder = 8;
  stream.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_stream', state: 'in work' };
  // a grain's size on the picture follows the picture actually being drawn (a still, a rough page, a headset eye)
  const viewSize = new THREE.Vector2();
  stream.onBeforeRender = (renderer): void => {
    const target = renderer.getRenderTarget();
    streamMat.uniforms.uViewH.value = target ? target.height : renderer.getDrawingBufferSize(viewSize).y;
  };
  group.add(stream);

  // round 39A: the dust that rolls over the flags from the heap's foot (FLOOR_DUST_VERT)
  const clouds = P.floorDustClouds;
  const fdLife = new Float32Array(clouds * 4);
  const fdWay = new Float32Array(clouds * 4);
  for (let g = 0; g < clouds; g++) {
    const th = hash01(seed, g, 161) * Math.PI * 2;
    const toDoor = (0.5 + 0.5 * Math.cos(th)) ** 0.8;
    fdLife[g * 4] = hash01(seed, g, 162);
    fdLife[g * 4 + 1] = 1 / (16 + 12 * hash01(seed, g, 163)); // 16 s to 28 s a life
    fdLife[g * 4 + 2] = P.floorDustWideM[0] + (P.floorDustWideM[1] - P.floorDustWideM[0]) * hash01(seed, g, 164);
    fdLife[g * 4 + 3] = hash01(seed, g, 165);
    fdWay[g * 4] = th;
    fdWay[g * 4 + 1] = 1.25 + 0.6 * hash01(seed, g, 166);
    fdWay[g * 4 + 2] =
      (P.floorDustReachM[1] + (P.floorDustReachM[0] - P.floorDustReachM[1]) * toDoor) * (0.55 + 0.45 * hash01(seed, g, 167));
    fdWay[g * 4 + 3] = hash01(seed, g, 168);
  }
  const floorDustGeo = new THREE.InstancedBufferGeometry();
  floorDustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  floorDustGeo.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  floorDustGeo.setIndex([0, 1, 2, 0, 2, 3]);
  floorDustGeo.setAttribute('aLife', new THREE.InstancedBufferAttribute(fdLife, 4));
  floorDustGeo.setAttribute('aWay', new THREE.InstancedBufferAttribute(fdWay, 4));
  floorDustGeo.instanceCount = clouds;
  floorDustGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(cone[0], -3.3, cone[2]), 10);
  const floorDustMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_DUST_VERT,
    fragmentShader: FLOOR_DUST_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uTorch: { value: GALLERY_TORCHES.map((t) => new THREE.Vector3(t.firePoint[0] * P.poolInsetShare, t.firePoint[2], 0)) },
      uPool: { value: new THREE.Vector4(P.poolSigmaM, P.poolLow, P.poolHigh, 0) },
      uDustLight: { value: new THREE.Vector3(P.floorDustLight[0], P.floorDustLight[1], P.floorDustLight[2]) },
      uHeap: { value: new THREE.Vector2(cone[0], cone[2]) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    // cover, not light: the shader gives colour times cover, and the hall behind keeps one less the cover
    blending: THREE.NormalBlending,
    premultipliedAlpha: true,
  });
  const floorDust = new THREE.Mesh(floorDustGeo, floorDustMat);
  floorDust.name = 'gallery_floor_dust';
  floorDust.renderOrder = 7;
  floorDust.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'floor_dust', state: 'in work' };
  group.add(floorDust);

  // the mound the sand has built: a wide soft heap of warm ochre sand over the small cone
  const moundPts: THREE.Vector2[] = [];
  for (let k = 0; k <= 40; k++) {
    const r = moundR * (1 - k / 40);
    // a low bell: a rounded crown, long slopes, and a foot that thins to nothing on the flagstones
    moundPts.push(new THREE.Vector2(r, moundH(r)));
  }
  const moundGeo = new THREE.LatheGeometry(moundPts, 96);
  {
    // a drift, not a turned shape: an uneven outline, one long lee side, fine wind ripples down the slopes, and a
    // skirt that fades out through its own alpha so no rim shows against the floor
    const mp = moundGeo.getAttribute('position') as THREE.BufferAttribute;
    const rgba = new Float32Array(mp.count * 4);
    for (let i = 0; i < mp.count; i++) {
      const x = mp.getX(i);
      const z = mp.getZ(i);
      const r = Math.hypot(x, z);
      const th = Math.atan2(x, z);
      const rn = Math.min(1, r / moundR);
      const out = 1 + rn * (0.2 * Math.sin(th + 0.7) + 0.11 * Math.sin(3 * th + 2.1) + 0.05 * Math.sin(7 * th + 0.4));
      const ripple = 0.007 * Math.sin(r * 30 + 2.4 * Math.sin(2 * th + 1.0) + 1.3 * Math.sin(5 * th)) * rn * (1.2 - rn);
      mp.setXYZ(i, x * out, mp.getY(i) + ripple, z * out);
      const edge = Math.min(1, Math.max(0, (rn - (0.57 + 0.04 * Math.sin(5 * th + 0.8))) / 0.39));
      const fade = 1 - edge * edge * (3 - 2 * edge);
      // the crown, where the stream lands in the light from the crack, is the brightest sand
      const lift = 0.8 + 0.34 * Math.min(1, mp.getY(i) / 0.47);
      rgba[i * 4] = lift;
      rgba[i * 4 + 1] = lift;
      rgba[i * 4 + 2] = lift;
      rgba[i * 4 + 3] = fade;
    }
    mp.needsUpdate = true;
    moundGeo.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
    moundGeo.computeVertexNormals();
    moundGeo.computeBoundingBox();
    moundGeo.computeBoundingSphere();
  }
  const moundMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.74, 0.54, 0.27),
    emissive: new THREE.Color(0.9, 0.5, 0.16),
    emissiveIntensity: 0,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const mound = new THREE.Mesh(moundGeo, moundMat);
  mound.name = 'gallery_sand_mound';
  mound.position.set(cone[0], -3.5, cone[2]);
  mound.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_mound', state: 'in work' };
  group.add(mound);
  // a depth-only shape inside the heap. The architecture's sand mesh is see-through and drawn after the heap, which
  // writes no depth, so the small sand cone in that mesh showed through the heap as a pale sharp triangle. This
  // lies just under the heap's surface out to 0.9 m and drops to the floor there; it writes depth and no colour,
  // last of the solid things, so whatever of that cone is inside the heap fails against it.
  const corePts: THREE.Vector2[] = [new THREE.Vector2(1.3, -0.02)];
  for (let k = 0; k <= 26; k++) {
    const r = 1.3 * (1 - k / 26);
    corePts.push(new THREE.Vector2(r, moundH(r) - 0.016));
  }
  const coreGeo = new THREE.LatheGeometry(corePts, 96);
  {
    // the heap's outline is uneven, so this takes the same uneven outline; left round, it stood proud of the heap
    // on the heap's short side and cut a small hole in it there
    const cp = coreGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i);
      const z = cp.getZ(i);
      const th = Math.atan2(x, z);
      const rn = Math.min(1, Math.hypot(x, z) / moundR);
      const out = 1 + rn * (0.2 * Math.sin(th + 0.7) + 0.11 * Math.sin(3 * th + 2.1) + 0.05 * Math.sin(7 * th + 0.4));
      cp.setXYZ(i, x * out, cp.getY(i), z * out);
    }
    cp.needsUpdate = true;
    coreGeo.computeBoundingBox();
    coreGeo.computeBoundingSphere();
  }
  const coreMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: THREE.DoubleSide });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.name = 'gallery_sand_mound_core';
  core.position.copy(mound.position);
  core.renderOrder = 5;
  core.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_mound', state: 'in work' };
  group.add(core);

  const update = (timeS: number, share: number, litFlags?: readonly boolean[]): void => {
    const s = Math.min(1, Math.max(0, share));
    group.visible = true;
    floorDustMat.uniforms.uTimeS.value = timeS;
    floorDustMat.uniforms.uPool.value.w = s;
    GALLERY_TORCHES.forEach((t, i) => {
      (floorDustMat.uniforms.uTorch.value as THREE.Vector3[])[i].z = litFlags ? (litFlags[t.index] ? 1 : 0) : s;
    });
    // the stone stays; its warm faces follow the light
    stoneMat.color.setScalar(0.12 + 0.88 * s);
    lipMat.color.setScalar(0.06 + 0.94 * s);
    shaftMats.forEach((m, k) => {
      m.uniforms.uTimeS.value = timeS;
      m.uniforms.uShare.value = s * (group.children[1 + k].userData.strength as number);
    });
    sandMat.uniforms.uTimeS.value = timeS;
    sandMat.uniforms.uShare.value = s * 0.16;
    streamMat.uniforms.uTimeS.value = timeS;
    streamMat.uniforms.uShare.value = s * 0.95;
    // the heap glows a little from the lit dust falling behind it
    moundMat.emissiveIntensity = 0.06 * s; // round 37A: the card of light behind it is gone; half the glow went with it
  };
  update(0, 0);

  return {
    group,
    stations,
    triangles: pos.length / 9 + P.crackShaftCards * 2,
    update,
    dispose: () => {
      stoneGeo.dispose();
      lipGeo.dispose();
      lipMat.dispose();
      stoneMat.dispose();
      cardGeo.dispose();
      for (const m of shaftMats) m.dispose();
      sandGeo.dispose();
      sandMat.dispose();
      streamGeo.dispose();
      streamMat.dispose();
      floorDustGeo.dispose();
      floorDustMat.dispose();
      moundGeo.dispose();
      moundMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
    },
  };
}

// --- Kings squarely on their plinths --------------------------------------------------------------------------------

export interface GallerySeatResult {
  /** The base's footprint before the move: min x, max x, min z, max z (world). */
  readonly footprint: readonly [number, number, number, number];
  readonly plinth: readonly [number, number];
  readonly movedM: readonly [number, number];
  /** True where the base is wider or deeper than the plinth's top and could only be centred. */
  readonly wider: boolean;
}

/** Plinths stand at x = +-3.45 every 3.5 m from z = -75.4; a top is 1.6 m by 1.2 m. */
export const GALLERY_PLINTH_GRID = { x: 3.45, z0: -75.4, stepZ: 3.5, halfX: 0.8, halfZ: 0.6 } as const;

/**
 * Moves a placed king so the foot of its figure (everything within `footBandM` of its lowest point) lies inside its
 * plinth's top, `marginM` in from the edges. Measured from the mesh itself. Returns what was found and done.
 */
export function seatKingOnPlinth(root: THREE.Object3D, marginM = 0.03, footBandM = 0.06): GallerySeatResult | null {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  let minY = Infinity;
  const each = (fn: (p: THREE.Vector3) => void): void => {
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const pos = (o.geometry as THREE.BufferGeometry).getAttribute('position');
      if (!pos) return;
      for (let i = 0; i < pos.count; i++) fn(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
    });
  };
  each((p) => {
    if (p.y < minY) minY = p.y;
  });
  if (!Number.isFinite(minY)) return null;
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  each((p) => {
    if (p.y > minY + footBandM) return;
    if (p.x < x0) x0 = p.x;
    if (p.x > x1) x1 = p.x;
    if (p.z < z0) z0 = p.z;
    if (p.z > z1) z1 = p.z;
  });
  const G = GALLERY_PLINTH_GRID;
  const cx = ((x0 + x1) / 2 < 0 ? -1 : 1) * G.x;
  const cz = G.z0 - G.stepZ * Math.round((G.z0 - (z0 + z1) / 2) / G.stepZ);
  const fit = (lo: number, hi: number, c: number, half: number): [number, boolean] => {
    const a = c - half + marginM;
    const b = c + half - marginM;
    if (hi - lo > b - a) return [c - (lo + hi) / 2, true];
    if (lo < a) return [a - lo, false];
    if (hi > b) return [b - hi, false];
    return [0, false];
  };
  const [dx, wx] = fit(x0, x1, cx, G.halfX);
  const [dz, wz] = fit(z0, z1, cz, G.halfZ);
  root.position.x += dx;
  root.position.z += dz;
  root.updateMatrixWorld(true);
  return { footprint: [x0, x1, z0, z1], plinth: [cx, cz], movedM: [dx, dz], wider: wx || wz };
}


// --- Upper shade, ceiling bounce, King 2's clamp ----------------------------------------------------------------

function wrapWorldPos(
  material: THREE.MeshStandardMaterial,
  key: string,
  varying: string,
  fragment: string,
  uniforms?: Record<string, { value: unknown }>,
): void {
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.customProgramCacheKey = () => `${prevKey}_${key}`;
  material.onBeforeCompile = (shader, renderer) => {
    prev.call(material, shader, renderer);
    if (uniforms) for (const [k, v] of Object.entries(uniforms)) shader.uniforms[k] = v;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 ${varying};`)
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 ${varying}W = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          ${varying}W = instanceMatrix * ${varying}W;
        #endif
        ${varying} = ( modelMatrix * ${varying}W ).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 ${varying};\nuniform float uBounce;`)
      .replace('#include <opaque_fragment>', `${fragment}\n#include <opaque_fragment>`);
  };
  material.needsUpdate = true;
}

/** Softens the light high in the hall (beams, wall tops, capitals): the firelight stays low, round the torches. */
export function applyGalleryUpperShade(material: THREE.MeshStandardMaterial): void {
  const P = GALLERY_POLISH;
  wrapWorldPos(
    material,
    'upper',
    'vGalleryUp',
    `outgoingLight *= mix( 1.0, ${P.upperKeep.toFixed(3)}, smoothstep( ${P.upperFromY.toFixed(3)}, ${P.upperToY.toFixed(3)}, vGalleryUp.y ) );`,
    { uBounce: { value: 0 } },
  );
}

/** The torches' warm light thrown up onto the starry ceiling: strongest over the lit bays, none at the far end. */
export function applyGalleryCeilingBounce(material: THREE.MeshStandardMaterial, uniforms: GalleryPolishUniforms): void {
  const P = GALLERY_POLISH;
  wrapWorldPos(
    material,
    'ceilbounce',
    'vGalleryCeil',
    `outgoingLight += diffuseColor.rgb * vec3( 0.9, 0.84, 0.76 ) * ( uBounce * ${P.ceilingBounce.toFixed(3)} * ( exp( - pow( max( 0.0, ( ${P.ceilingBounceZ.toFixed(3)} ) - vGalleryCeil.z ) / ${P.ceilingBounceSpreadM.toFixed(3)}, 2.0 ) ) + 0.55 * exp( - ( pow( vGalleryCeil.x - ( ${GALLERY_SAND_CONE.centre[0].toFixed(3)} ), 2.0 ) + pow( vGalleryCeil.z - ( ${GALLERY_SAND_CONE.centre[2].toFixed(3)} ), 2.0 ) ) / 5.5 ) ) );`,
    { uBounce: uniforms.uBounce },
  );
}

/** Presses bright light down on a king's surface near King 2's torso, so its gold keeps its form by the torch. */
export function applyGalleryKingClamp(material: THREE.MeshStandardMaterial): void {
  const P = GALLERY_POLISH;
  const c = P.king2ClampAt;
  wrapWorldPos(
    material,
    'king2clamp',
    'vGalleryK2',
    `{
      vec3 gk = vGalleryK2 - vec3( ${c[0].toFixed(3)}, ${c[1].toFixed(3)}, ${c[2].toFixed(3)} );
      float gkNear = exp( - dot( gk, gk ) / ( ${P.king2ClampRadiusM.toFixed(3)} * ${P.king2ClampRadiusM.toFixed(3)} ) );
      float gkTop = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
      outgoingLight *= mix( 1.0, 1.0 / ( 1.0 + ${P.king2ClampKnee.toFixed(3)} * gkTop ), gkNear );
    }`,
    { uBounce: { value: 0 } },
  );
}

/** The soft warm fill between the Bay 1 kings (the light the lit bays throw back toward the entrance). */
export function createGalleryForeFill(): { light: THREE.PointLight; update: (share: number) => void } {
  const P = GALLERY_POLISH;
  const light = new THREE.PointLight(0xffa25c, 0, P.foreFillReachM, 1.7);
  light.name = 'gallery_foreground_bounce_fill';
  light.position.set(P.foreFillAt[0], P.foreFillAt[1], P.foreFillAt[2]);
  light.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'foreground_fill', state: 'in work' };
  const sides: THREE.PointLight[] = [];
  for (const side of [-1, 1] as const) {
    const s = new THREE.PointLight(0xffd2a8, 0, P.sideFillReachM, 1.7);
    s.name = side < 0 ? 'gallery_side_bounce_fill_left' : 'gallery_side_bounce_fill_right';
    // children of the centre fill: their place is given from it
    s.position.set(side * P.sideFillAt[0] - P.foreFillAt[0], P.sideFillAt[1] - P.foreFillAt[1], P.sideFillAt[2] - P.foreFillAt[2]);
    s.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'side_fill', state: 'in work' };
    light.add(s);
    sides.push(s);
  }
  const foot = new THREE.PointLight(0xff8a38, 0, P.footGlowReachM, 1.7);
  foot.name = 'gallery_foot_amber_glow';
  foot.position.set(P.footGlowAt[0] - P.foreFillAt[0], P.footGlowAt[1] - P.foreFillAt[1], P.footGlowAt[2] - P.foreFillAt[2]);
  foot.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'foot_glow', state: 'in work' };
  light.add(foot);
  return {
    light,
    update: (share) => {
      const k = Math.min(1, Math.max(0, share));
      light.intensity = P.foreFillStrength * k;
      sides[0].intensity = P.sideFillStrength * k;
      sides[1].intensity = P.sideFillStrength * P.sideFillRightShare * k;
      foot.intensity = P.footGlowStrength * k;
      light.visible = light.intensity > 0;
    },
  };
}

// --- Ground haze and cobwebs ---------------------------------------------------------------------------------------

export interface GalleryAirRig {
  readonly group: THREE.Group;
  readonly triangles: number;
  readonly mistCards: number;
  readonly mistPuffs: number;
  /** Low drapes of thread by the Bay 1 plinths (two a side). */
  readonly lowDrapes: number;
  readonly webSheets: number;
  /** share: 0 with no torch lit, up to 1. */
  readonly update: (timeS: number, share: number) => void;
  readonly dispose: () => void;
}

const AIR_VERT = /* glsl */ `
  attribute float aKind;
  varying vec2 vUv;
  varying float vDepth;
  varying float vKind;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vKind = aKind;
    vec4 w = modelMatrix * vec4( position, 1.0 );
    vWorld = w.xyz;
    vec4 mv = viewMatrix * w;
    vDepth = - mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const AIR_NOISE = /* glsl */ `
  float gHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  float gNoise( vec2 p ) {
    vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( gHash( i ), gHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( gHash( i + vec2( 0.0, 1.0 ) ), gHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
  }
  float gFbm( vec2 p ) { return 0.55 * gNoise( p ) + 0.3 * gNoise( p * 2.1 + 3.7 ) + 0.15 * gNoise( p * 4.3 + 9.1 ); }
`;

// flat sheets of haze low over the flagstones: wisps drawn in the floor's own plan, so they lie along it
const MIST_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform float uSeed;
  uniform vec2 uMid;
  varying vec2 vUv;
  varying float vDepth;
  varying vec3 vWorld;
  ${AIR_NOISE}
  void main() {
    vec2 p = vWorld.xz;
    vec2 warp = vec2( gFbm( p * 0.33 + uSeed * 5.0 + vec2( uTimeS * 0.012, 0.0 ) ), gFbm( p * 0.33 + uSeed * 9.0 + 4.0 ) );
    float n = gFbm( p * vec2( 0.75, 0.5 ) + warp * 2.4 + uSeed * 13.0 + vec2( 0.0, uTimeS * 0.008 ) );
    float wisp = smoothstep( 0.3, 0.7, n ) * ( 0.6 + 0.8 * smoothstep( 0.5, 0.85, n ) );
    float side = 1.0 - smoothstep( 1.3, 3.0, abs( p.x ) );
    float along = exp( - pow( ( p.y - uMid.x ) / uMid.y, 2.0 ) );
    float edge = smoothstep( 0.0, 0.15, vUv.y ) * smoothstep( 1.0, 0.85, vUv.y ) * smoothstep( 0.0, 0.12, vUv.x ) * smoothstep( 1.0, 0.88, vUv.x );
    float fade = exp( - pow( 0.036 * vDepth, 2.0 ) ) * smoothstep( 1.5, 4.5, vDepth );
    float a = wisp * side * along * edge * fade * uShare;
    if ( a < 0.0015 ) discard;
    gl_FragColor = vec4( vec3( 0.96, 0.65, 0.34 ) * a, a );
  }
`;

// banks rolling across the aisle: dense at the floor, a torn billowing top, no straight edge
const BANK_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform float uSeed;
  varying vec2 vUv;
  varying float vDepth;
  varying vec3 vWorld;
  ${AIR_NOISE}
  void main() {
    float x = vWorld.x;
    float top = 0.28 + 0.62 * gFbm( vec2( x * 0.55 + uSeed * 7.0 + uTimeS * 0.014, uSeed * 3.0 ) );
    float body = 1.0 - smoothstep( top * 0.25, top, vUv.y );
    float inner = 0.45 + 0.55 * gFbm( vec2( x * 1.2 + uSeed * 11.0 - uTimeS * 0.01, vUv.y * 3.4 + uSeed ) );
    float side = 1.0 - smoothstep( 2.4, 3.7, abs( x ) );
    float foot = smoothstep( 0.0, 0.05, vUv.y );
    float fade = smoothstep( 1.5, 4.5, vDepth );
    float a = body * inner * side * foot * fade * uShare;
    if ( a < 0.0015 ) discard;
    gl_FragColor = vec4( vec3( 0.96, 0.65, 0.34 ) * a, a );
  }
`;

// billows standing on the floor: soft round bodies with torn rims, no straight edge anywhere
const PUFF_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform float uSeed;
  varying vec2 vUv;
  varying float vDepth;
  ${AIR_NOISE}
  void main() {
    vec2 c = ( vUv - 0.5 ) * 2.0;
    float r = length( c * vec2( 1.0, 1.3 ) + vec2( 0.0, 0.15 ) );
    float torn = gFbm( c * 2.3 + uSeed * 7.0 + vec2( uTimeS * 0.02, - uTimeS * 0.006 ) ) - 0.5;
    float body = 1.0 - smoothstep( 0.1, 0.92, r + 0.7 * torn );
    float inner = 0.55 + 0.45 * gFbm( c * 4.1 + uSeed * 3.0 + vec2( - uTimeS * 0.015, 0.0 ) );
    float rim = ( 1.0 - smoothstep( 0.8, 1.0, abs( c.x ) ) ) * ( 1.0 - smoothstep( 0.8, 1.0, abs( c.y ) ) );
    float fade = exp( - pow( 0.036 * vDepth, 2.0 ) ) * smoothstep( 1.5, 4.5, vDepth );
    float a = body * ( 0.35 + 0.65 * body ) * inner * rim * fade * uShare;
    if ( a < 0.0015 ) discard;
    gl_FragColor = vec4( vec3( 0.96, 0.66, 0.35 ) * a, a );
  }
`;

// gossamer: hair-fine threads one or two pixels wide whatever the distance, broken and torn, nothing between them
const WEB_FRAG = /* glsl */ `
  uniform float uShare;
  uniform vec3 uColor;
  uniform vec2 uGlow;
  varying vec2 vUv;
  varying float vDepth;
  varying float vKind;
  varying vec3 vWorld;
  ${AIR_NOISE}
  float gThread( float x, float w ) {
    float d = abs( fract( x ) - 0.5 ) / max( fwidth( x ), 1e-5 );
    return 1.0 - smoothstep( w * 0.5, w * 1.5, d );
  }
  void main() {
    float a = 0.0;
    float seed = floor( vWorld.z * 0.31 ) + step( 0.0, vWorld.x ) * 17.0;
    if ( vKind < 0.5 ) {
      // strands hung from capital to capital, each with its own sag, a few short filaments between them
      float u = vUv.x;
      float v = 1.0 - vUv.y;
      float sag = 4.0 * u * ( 1.0 - u );
      float pv = max( fwidth( v ), 1e-5 );
      for ( int j = 0; j < 9; j ++ ) {
        float fj = float( j ) / 8.0;
        float h = gHash( vec2( fj * 13.0, seed ) );
        float vj = 0.04 + 0.1 * fj + ( 0.1 + 0.5 * fj ) * sag * ( 0.75 + 0.5 * h ) + 0.012 * sin( u * 31.0 + h * 40.0 )
          + 0.035 * sag * sin( u * 6.3 + h * 20.0 ) + 0.02 * sin( u * 13.0 + h * 9.0 + seed );
        float d = abs( v - vj ) / pv;
        float broken = smoothstep( 0.3, 0.55, gNoise( vec2( u * 9.0 + h * 50.0, fj * 7.0 + seed ) ) );
        a += ( 0.7 * exp( - d * d * 0.22 ) + 0.1 * exp( - d * d * 0.014 ) ) * broken * ( 0.45 + 0.55 * h );
      }
      float cell = floor( u * 90.0 );
      float gate = step( 0.62, gHash( vec2( cell, seed + 3.0 ) ) );
      float top = 0.04 + 0.1 * sag;
      float low = 0.14 + 0.6 * sag * gHash( vec2( cell, seed + 5.0 ) );
      // the short filaments hang crooked, never ruled
      a += gate * gThread( ( u + 0.005 * sin( v * 31.0 + cell * 1.7 ) + 0.004 * sin( v * 67.0 + cell ) ) * 90.0, 2.0 ) * step( top, v ) * ( 1.0 - smoothstep( low - 0.08, low, v ) ) * 0.22;
      // the dusty film hung between the strands
      a += 0.34 * smoothstep( 0.3, 0.62, gFbm( vec2( u * 19.0 + seed, v * 15.0 ) ) + 0.12 ) * smoothstep( top, top + 0.09, v ) * ( 1.0 - smoothstep( 0.08 + 0.3 * sag, 0.14 + 0.58 * sag, v ) ) * gFbm( vec2( u * 11.0 + seed, v * 7.0 ) );
      a *= smoothstep( 0.28, 0.6, gFbm( vec2( u * 6.0 + seed, v * 4.0 ) ) + 0.2 );
      // whole lengths gone, and each span hangs to its own side
      a *= smoothstep( 0.2, 0.42, gNoise( vec2( u * 2.3 + seed * 1.7, seed ) ) ) * ( 0.6 + 0.4 * gHash( vec2( seed, 7.0 ) ) );
    } else {
      // a torn fan of threads from a corner, a few sagging arcs across it, fading out before any edge
      float r = vUv.x;
      float sp0 = clamp( ( vUv.y - 0.5 ) / max( r, 0.001 ) + 0.5, 0.0, 1.0 );
      // threads that bow and sag instead of running straight from the corner
      float sp = clamp( sp0 + 0.07 * r * sin( r * 6.5 + seed * 1.3 + sp0 * 4.0 ) + 0.09 * r * r, 0.0, 1.0 );
      float radial = gThread( sp * 15.0 + 0.5, 2.0 ) * step( 0.3, gHash( vec2( floor( sp * 15.0 + 0.5 ), seed ) ) );
      float q = r * 17.0 * ( 1.0 + 0.2 * abs( sin( sp * 15.0 * 3.14159 ) ) ) + 0.5 * sin( sp * 9.0 + seed );
      float arcs = gThread( q, 2.0 ) * step( 0.45, gHash( vec2( floor( q ), floor( sp * 15.0 ) + seed ) ) );
      float torn = smoothstep( 0.36, 0.66, gFbm( vec2( sp * 5.0 + seed, r * 6.0 ) ) + 0.14 ) * ( 0.65 + 0.35 * gHash( vec2( seed, 11.0 ) ) );
      float hold = smoothstep( 0.06, 0.22, r ) * ( 1.0 - smoothstep( 0.62, 0.96, r + 0.25 * gNoise( vec2( sp * 9.0, seed ) ) ) )
        * smoothstep( 0.0, 0.14, sp ) * smoothstep( 1.0, 0.86, sp );
      a = ( 0.6 * radial + 0.42 * arcs + 0.18 * gFbm( vec2( sp * 7.0 + seed, r * 9.0 ) ) ) * torn * hold;
    }
    float lightHere = uShare * ( 0.45 + 0.55 * exp( - pow( ( vWorld.z - uGlow.x ) / uGlow.y, 2.0 ) ) );
    float fade = exp( - pow( 0.05 * vDepth, 2.0 ) );
    a = clamp( a, 0.0, 1.0 ) * fade * lightHere;
    if ( a < 0.004 ) discard;
    // the threads themselves catch the fire; the film between them stays dim
    gl_FragColor = vec4( uColor * a * ( 0.9 + 0.2 * a ), a );
  }
`;

/**
 * The air low over the floor and the webs: flat wispy sheets and billows of golden haze over the midground
 * flagstones where the torches' fans cross (Bays 2-3), gossamer strands hung between the capitals of Bays 1-3 on
 * both sides, and torn fans of thread from the Bay 1 plinths up to the columns beside them. All of it follows the
 * lit torches: none lit, none of it shows.
 */
export function createGalleryAir(seed: number): GalleryAirRig {
  const P = GALLERY_POLISH;
  const group = new THREE.Group();
  group.name = 'gallery_air';
  const floorY = -3.5;
  const mats: THREE.ShaderMaterial[] = [];
  const gains: number[] = [];
  const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const;

  // flat sheets
  const sheetGeo = new THREE.PlaneGeometry(7.0, 21);
  sheetGeo.rotateX(-Math.PI / 2);
  for (let k = 0; k < P.mistCards; k++) {
    const f = P.mistCards > 1 ? k / (P.mistCards - 1) : 0;
    const mat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: AIR_VERT,
      fragmentShader: MIST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uShare: { value: 0 },
        uSeed: { value: hash01(seed, k, 91) * 10 },
        uMid: { value: new THREE.Vector2(P.mistMidZ, P.mistSpreadZ) },
      },
    });
    const sheet = new THREE.Mesh(sheetGeo, mat);
    sheet.name = `gallery_floor_mist_${k}`;
    sheet.position.set(0, floorY + P.mistLowM + 0.05 + f * f * (P.mistHighM - P.mistLowM) * 0.6, P.mistMidZ);
    sheet.renderOrder = 7;
    sheet.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'floor_mist', state: 'in work' };
    group.add(sheet);
    mats.push(mat);
    gains.push(P.mistPeak * (1 - 0.5 * f));
  }
  // billows
  const puffGeo = new THREE.PlaneGeometry(1, 1);
  for (let k = 0; k < P.mistPuffs; k++) {
    const z = P.mistMidZ + (hash01(seed, k, 96) - 0.45) * 2.6 * P.mistSpreadZ;
    const wide = 2.0 + 2.0 * hash01(seed, k, 97);
    const tall = 0.7 + 0.8 * hash01(seed, k, 98);
    const mat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: AIR_VERT,
      fragmentShader: PUFF_FRAG,
      uniforms: { uTimeS: { value: 0 }, uShare: { value: 0 }, uSeed: { value: hash01(seed, k, 99) * 10 } },
    });
    const puff = new THREE.Mesh(puffGeo, mat);
    puff.name = `gallery_floor_billow_${k}`;
    puff.scale.set(wide, tall, 1);
    puff.position.set((hash01(seed, k, 92) - 0.5) * 4.4, floorY + P.mistLowM + tall * 0.42, z);
    puff.renderOrder = 7;
    puff.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'floor_mist', state: 'in work' };
    group.add(puff);
    mats.push(mat);
    gains.push(P.mistPuffPeak * Math.exp(-(((z - P.mistMidZ) / (1.4 * P.mistSpreadZ)) ** 2)) * (0.6 + 0.4 * hash01(seed, k, 100)));
  }

  // rolling banks across the aisle, Bays 3-5: dense low, torn tops, thinning towards the dark end
  const bankGeo = new THREE.PlaneGeometry(7.6, 1.5);
  const bankZ = [-81.6, -83.6, -85.6, -87.4, -89.2, -91.0, -92.6];
  bankZ.forEach((z, k) => {
    const mat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: AIR_VERT,
      fragmentShader: BANK_FRAG,
      uniforms: { uTimeS: { value: 0 }, uShare: { value: 0 }, uSeed: { value: hash01(seed, k, 121) * 10 } },
    });
    const bank = new THREE.Mesh(bankGeo, mat);
    bank.name = `gallery_floor_bank_${k}`;
    bank.position.set(0, floorY + 0.75, z);
    bank.renderOrder = 7;
    bank.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'floor_mist', state: 'in work' };
    group.add(bank);
    mats.push(mat);
    gains.push(0.18 * (1 - 0.62 * (k / (bankZ.length - 1))));
  });
  // the dust the falling sand throws up round the mound
  {
    const cone = GALLERY_SAND_CONE.centre;
    const mat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: AIR_VERT,
      fragmentShader: PUFF_FRAG,
      uniforms: { uTimeS: { value: 0 }, uShare: { value: 0 }, uSeed: { value: 4.37 } },
    });
    const puff = new THREE.Mesh(puffGeo, mat);
    puff.name = 'gallery_sand_mound_dust';
    puff.scale.set(3.4, 1.15, 1);
    puff.position.set(cone[0], floorY + 0.42, cone[2] + 0.12);
    puff.renderOrder = 8;
    puff.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_mound_dust', state: 'in work' };
    group.add(puff);
    mats.push(mat);
    gains.push(0.22);
  }

  // webs
  const pos: number[] = [];
  const uv: number[] = [];
  const kind: number[] = [];
  let sheets = 0;
  let lowDrapes = 0;
  const pillarZ = [-73.85, -77.35, -80.85, -84.35];
  for (const side of [-1, 1] as const) {
    const x = side * 3.38;
    // strands between the capitals, Bays 1-3
    for (let b = 0; b < 3; b++) {
      const zA = pillarZ[b] - 0.3;
      const zB = pillarZ[b + 1] + 0.3;
      const yT = 2.3 - 0.12 * hash01(seed, b + (side > 0 ? 10 : 0), 93);
      // round 18 take 3: the strands stay up between capital and beam; their lowest thread hangs clear of the kings' crowns
      const yB = yT - 0.95 - 0.2 * hash01(seed, b + (side > 0 ? 10 : 0), 94);
      const xi = x - side * 0.14 * hash01(seed, b, 95);
      pos.push(x, yT, zA, xi, yB, zA, xi, yB, zB, x, yT, zA, xi, yB, zB, x, yT, zB);
      uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
      kind.push(0, 0, 0, 0, 0, 0);
      sheets++;
    }
    // low net by the Bay 1 plinth, in the corner between plinth and floor: from its far face to the foot of the
    // column behind. Round 18 take 3: all low webs lie below the plinth's top, so no thread crosses a king from
    // either judged view (measured by sight lines)
    {
      const pzF = GALLERY_PLINTH_GRID.z0 - GALLERY_PLINTH_GRID.halfZ;
      const xo = side * 3.46;
      const xin = side * 3.2;
      const netTop = P.plinthTopY - 0.07;
      const netFoot = floorY + 0.05;
      // (the net from the column in front to the plinth's near face is gone: from the judged views it lay across
      // the foreground plinths' front faces as a loose scribble, not in a corner)
      pos.push(xo, netTop, pzF - 0.03, xin, netFoot, pzF - 0.03, xin, netFoot, pillarZ[1] + 0.38, xo, netTop, pzF - 0.03, xin, netFoot, pillarZ[1] + 0.38, xo, netTop, pillarZ[1] + 0.38);
      uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
      kind.push(0, 0, 0, 0, 0, 0);
      lowDrapes++;
    }
    // fans from the Bay 1 plinth: its front outer corner to the column in front, its back corner to the column behind
    const px = side * GALLERY_PLINTH_GRID.x;
    const pz = GALLERY_PLINTH_GRID.z0 + GALLERY_PLINTH_GRID.halfZ;
    const top = P.plinthTopY;
    const colX = side * (3.95 - 0.4);
    const colZ = pillarZ[0] - 0.28;
    pos.push(px + side * GALLERY_PLINTH_GRID.halfX * 0.96, top - 0.07, pz + 0.01, colX + side * 0.2, top - 0.1, colZ, colX + side * 0.3, floorY + 0.06, colZ);
    uv.push(0, 0.5, 1, 0, 1, 1);
    kind.push(1, 1, 1);
    sheets++;
    pos.push(px - side * GALLERY_PLINTH_GRID.halfX * 0.96, top - 0.07, pz - 2 * GALLERY_PLINTH_GRID.halfZ, side * 3.5, top - 0.1, pillarZ[1] + 0.3, side * 3.5, floorY + 0.06, pillarZ[1] + 0.3);
    uv.push(0, 0.5, 1, 0, 1, 1);
    kind.push(1, 1, 1);
    sheets++;
    // low dusty nets: the Bay 2 plinth's front outer corner down to the column foot in front of it, and a small
    // net in the corner where the Bay 1 column meets the floor
    const pz2 = pz - (pillarZ[0] - pillarZ[1]);
    pos.push(px + side * GALLERY_PLINTH_GRID.halfX * 0.96, top - 0.07, pz2 + 0.01, side * 3.52, top - 0.1, pillarZ[1] - 0.3, side * 3.56, floorY + 0.06, pillarZ[1] - 0.3);
    uv.push(0, 0.5, 1, 0, 1, 1);
    kind.push(1, 1, 1);
    lowDrapes++;
    pos.push(side * 3.05, floorY + 0.03, pillarZ[0] + 0.62, side * 3.5, floorY + 0.62, pillarZ[0] + 0.34, side * 3.5, floorY + 0.05, pillarZ[0] + 0.34);
    uv.push(0, 0.5, 1, 0, 1, 1);
    kind.push(1, 1, 1);
    lowDrapes++;
  }
  const webGeo = new THREE.BufferGeometry();
  webGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  webGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  webGeo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  webGeo.computeBoundingBox();
  webGeo.computeBoundingSphere();
  const webMat = new THREE.ShaderMaterial({
    ...base,
    vertexShader: AIR_VERT,
    fragmentShader: WEB_FRAG,
    uniforms: {
      uShare: { value: 0 },
      uColor: { value: new THREE.Color(0xe6b872) },
      uGlow: { value: new THREE.Vector2(-80.0, 6.5) },
    },
  });
  const webs = new THREE.Mesh(webGeo, webMat);
  webs.name = 'gallery_cobweb_drapes';
  webs.renderOrder = 6;
  webs.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'cobweb_drapes', state: 'in work' };
  group.add(webs);

  // the far void: a black curtain that closes only from far off, so nothing unfogged shows as a line in the dark;
  // the air (fans, motes, sand) is drawn after it and stays
  const curtainMat = new THREE.ShaderMaterial({
    vertexShader: AIR_VERT,
    fragmentShader: /* glsl */ `
      varying float vDepth;
      void main() {
        float a = smoothstep( ${P.voidCurtainFromM.toFixed(2)}, ${P.voidCurtainToM.toFixed(2)}, vDepth );
        if ( a < 0.002 ) discard;
        // the scene's own background (0x020203) in linear light, so the curtain cannot be told from the dark
        gl_FragColor = vec4( 0.000607, 0.000607, 0.000911, a );
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const curtainGeo = new THREE.PlaneGeometry(9.6, 6.6);
  const curtain = new THREE.Mesh(curtainGeo, curtainMat);
  curtain.name = 'gallery_void_curtain';
  curtain.position.set(0, -0.25, P.voidCurtainZ);
  curtain.renderOrder = -5;
  curtain.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'void_curtain', state: 'in work' };
  group.add(curtain);

  const update = (timeS: number, share: number): void => {
    const s = Math.min(1, Math.max(0, share));
    mats.forEach((m, k) => {
      m.uniforms.uTimeS.value = timeS;
      m.uniforms.uShare.value = s * gains[k];
      m.visible = s > 0;
    });
    webMat.uniforms.uShare.value = s * 1.2;
    webs.visible = s > 0;
  };
  update(0, 0);
  return {
    group,
    triangles: (P.mistCards + P.mistPuffs + bankZ.length + 2) * 2 + pos.length / 9,
    mistCards: P.mistCards,
    mistPuffs: P.mistPuffs,
    webSheets: sheets,
    lowDrapes,
    update,
    dispose: () => {
      sheetGeo.dispose();
      puffGeo.dispose();
      bankGeo.dispose();
      curtainGeo.dispose();
      curtainMat.dispose();
      mats.forEach((m) => m.dispose());
      webGeo.dispose();
      webMat.dispose();
    },
  };
}

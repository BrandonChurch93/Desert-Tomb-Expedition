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
import {
  GALLERY_FLOOR_DUST_BANK,
  GALLERY_TORCH_FAN,
  hangGalleryFloorDustBankCards,
  hangGalleryTorchFanCards,
  readGalleryFloorDustBankCards,
  readGalleryTorchFanCards,
  type GalleryFloorDustBankCards,
} from './fire/litAir';
import {
  GALLERY_TORCH_FIRE_SHAPES,
  GALLERY_TORCH_SPARK_CARDS,
  hangGalleryTorchFireShapes,
  hangGalleryTorchSparkCards,
  readGalleryTorchFireShapes,
  readGalleryTorchSparkCards,
} from './fire/torchFire';
import { acquireSharedFallingSandMaps, type OwnedSharedFallingSandMaps } from '../shared/fallingSandMaps';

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
  readonly update: (timeS: number, share: number) => void;
  readonly dispose: () => void;
  /** Resolves once the shared falling-sand maps are on the sand and the stream (at once where there is no browser). */
  readonly ready: Promise<void>;
}

// Every ceiling opening made so far has its shared falling-sand maps wired when this resolves (stills wait on it).
let fallingSandMapsWired: Promise<void> = Promise.resolve();
export function galleryFallingSandMapsWired(): Promise<void> {
  return fallingSandMapsWired;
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
  varying vec2 vTile;
  varying vec2 vQuadUv;
  void main() {
    vec3 p = position;
    float t = fract( aFall.x + uTimeS * aFall.y );
    vTile = vec2( aFall.z * 7.31 + aFall.x, aFall.x * 5.17 + aFall.z );
    vQuadUv = uv;
    p.y -= t * uDrop;
    p.x += sin( t * 9.0 + aFall.z * 6.28 ) * 0.012;
    vFade = smoothstep( 0.0, 0.04, t ) * ( 1.0 - smoothstep( 0.86, 1.0, t ) );
    vec4 mv = modelViewMatrix * vec4( p, 1.0 );
    float sz = ( 1.0 + 1.6 * aFall.z ) * 0.010;
    mv.xy += ( uv - vec2( 0.5 ) ) * sz;
    gl_Position = projectionMatrix * mv;
  }
`;

const SAND_FRAG = /* glsl */ `
  uniform float uShare;
  uniform sampler2D uGrainsMap;
  varying float vFade;
  varying vec2 vTile;
  varying vec2 vQuadUv;
  void main() {
    if ( vQuadUv.x > 1.0 || vQuadUv.y > 1.0 ) discard;
    // each grain is a small window on the shared grains map (made in Blender), at the grain's own place in it;
    // the map's colour is taken back out of its see-through so a grain keeps its colour however small the sprite
    vec4 g = texture2D( uGrainsMap, vTile + ( vQuadUv - 0.5 ) * 0.16 );
    vec3 grain = clamp( g.rgb / max( g.a, 0.05 ), 0.0, 1.0 );
    float a = clamp( g.a * 6.0, 0.0, 1.0 ) * vFade * uShare;
    if ( a < 0.01 ) discard;
    gl_FragColor = vec4( grain * vec3( 1.0, 0.82, 0.56 ) * a, a );
  }
`;

/** The heap of sand under the crack: its measures, its colour, and the firelight it takes. */
export const GALLERY_SAND_HEAP = {
  /** Height at the crown (m): where the stream lands. Unchanged from the heap before. */
  crownM: 0.652,
  /** Fall of the slope (m per m): dry sand at rest, about 40 degrees, as steep as the reference draws it. */
  slope: 0.84,
  /** How far the slope bends out into the skirt (m: the larger, the longer and hollower the lower slope) and how round the tip (m). */
  footSoftM: 0.11,
  tipRoundM: 0.05,
  /**
   * The apron: the thin sand that has run out past the skirt and lies on the flagstones, thinning to nothing. Its
   * greatest depth (m), where it starts to thin and where it is gone (m from the middle), and how uneven its reach is.
   */
  apronM: 0.03,
  apronFromM: 0.7,
  apronToM: 1.78,
  apronUneven: 0.75,
  /** Sand thinner than this (m) lets the flagstones show through; under 3 mm it is not drawn. */
  thinM: 0.06,
  /** Outer edge of the grid (m, before the uneven outline) and the grid: turns round, rings out, rings closer near the crown. */
  rimM: 2.38,
  turns: 120,
  rings: 32,
  ringPower: 1.25,
  /** Rings (from the crown) the depth-only core follows, and how far under the surface it lies (m). */
  coreRings: 16,
  coreUnderM: 0.02,
  /** Depth of the slide channels (m). */
  channelM: 0.007,
  colour: [0.41, 0.238, 0.126] as readonly [number, number, number],
  firelight: [0.47, 0.234, 0.1] as readonly [number, number, number],
  /** Gain on the firelight with six torches lit. */
  firelightGain: 1,
  /** The firelight leans to the left row of torches, as the hall's own side fills do (weights left, right). */
  firelightLean: [1.4, 0.6] as readonly [number, number],
} as const;

/** How far the heap's outline stands out at a turn (1 = round), for a ring at share q of the foot's radius. */
function sandHeapOutline(q: number, th: number): number {
  const H = GALLERY_SAND_HEAP;
  const foot = Math.min(1.3, q / (H.crownM / H.slope));
  // a long lee side and a few broad bulges; nearer the foot, the small lobes of sand that has slid and stopped
  const broad = 0.07 * Math.sin(th + 0.7) + 0.04 * Math.sin(3 * th + 2.1) + 0.022 * Math.sin(7 * th + 0.4);
  const lobes = 0.03 * Math.sin(13 * th + 1.3) + 0.018 * Math.sin(21 * th + 4.0 + 2.2 * Math.sin(2 * th));
  return 1 + foot * broad + foot * foot * lobes;
}

/** Smooth noise round the heap (it closes on itself round the turn): `round` cells a turn, `perM` cells a metre out. */
function sandHeapNoise(th: number, q: number, round: number, perM: number, salt: number): number {
  const u = (((th / (Math.PI * 2)) % 1) + 1) % 1 * round;
  const v = q * perM;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const f = u - i;
  const g = v - j;
  const sf = f * f * (3 - 2 * f);
  const sg = g * g * (3 - 2 * g);
  const at = (a: number, b: number): number => hash01(((a % round) + round) % round, b, salt);
  const low = at(i, j) + (at(i + 1, j) - at(i, j)) * sf;
  const high = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * sf;
  return low + (high - low) * sg;
}

/** Where sand has run down the heap: 0 on an untouched slope to 1 in the middle of a run. Long down the slope, narrow round it. */
function sandHeapRuns(q: number, th: number): number {
  const n = 0.62 * sandHeapNoise(th + 0.11 * Math.sin(6 * q), q, 17, 3.1, 311) + 0.38 * sandHeapNoise(th, q, 31, 4.3, 313);
  const t = Math.min(1, Math.max(0, (n - 0.5) / 0.3));
  return t * t * (3 - 2 * t);
}

/** Height of the heap (m above the floor) at ring radius q (m, before the outline) and turn th (radians). */
export function gallerySandHeapHeight(q: number, th: number): number {
  const H = GALLERY_SAND_HEAP;
  const qe = Math.sqrt(q * q + H.tipRoundM * H.tipRoundM) - H.tipRoundM;
  // the slope of rest from a rounded tip, bending out hollow into a long low skirt (no foot line)
  const cone = H.footSoftM * Math.log(1 + Math.exp((H.crownM - H.slope * qe) / H.footSoftM));
  // the apron: thin sand run out over the flagstones in uneven tongues, thinning to nothing
  const t = Math.min(1, Math.max(0, (q - H.apronFromM) / (H.apronToM - H.apronFromM)));
  const reach = 0.6 * sandHeapNoise(th, q, 7, 0.9, 331) + 0.4 * sandHeapNoise(th, q, 19, 2.3, 337);
  const apron = H.apronM * (1 - t * t * (3 - 2 * t)) * Math.min(1, Math.max(0, 1 - H.apronUneven + 2 * H.apronUneven * reach));
  // slide channels: shallow runs down the slope where sand has let go, each of its own width and depth, strongest at
  // mid slope, none at tip or foot
  const mid = Math.min(1, Math.max(0, (q - 0.16) / 0.26)) * Math.min(1, Math.max(0, (0.8 - q) / 0.22));
  const run = sandHeapRuns(q, th);
  // the apron lies where the heap itself has thinned: none of it under the crown or the slope
  return Math.max(0, cone - H.channelM * mid * run) + apron * (1 - Math.min(1, cone / 0.12));
}

/**
 * The heap as a mesh of rings round the crown (no seam), with per-point colour (rgb the sand's own lighter and darker
 * grains, a the fade of the foot) and `aBake`, the wall torches' light at that point of the slope against the light on
 * the flat floor at the heap's foot: slopes turned to a torch row take more, slopes turned along the aisle less.
 * `core` is the depth-only shape under it. Pure: the same for every call.
 */
export function buildGallerySandHeap(): { geometry: THREE.BufferGeometry; core: THREE.BufferGeometry } {
  const H = GALLERY_SAND_HEAP;
  const S = H.turns;
  const K = H.rings;
  const count = 1 + S * K;
  const pos = new Float32Array(count * 3);
  const rgba = new Float32Array(count * 4);
  const lift = (q: number): number => 0.012 * Math.max(0, 1 - q / H.rimM);
  const put = (i: number, q: number, th: number): void => {
    const r = q * sandHeapOutline(q, th);
    const y = gallerySandHeapHeight(q, th);
    pos[i * 3] = r * Math.sin(th);
    pos[i * 3 + 1] = y + lift(q);
    pos[i * 3 + 2] = r * Math.cos(th);
    // grains: lighter toward the crown where dry sand keeps landing, darker and dustier at the foot, with a fine
    // uneven mottle so no slope is one flat colour
    const mottle =
      0.13 * (sandHeapNoise(th, q, 44, 13, 317) - 0.5) +
      0.07 * (sandHeapNoise(th, q, 90, 27, 319) - 0.5) +
      0.03 * sandHeapRuns(q, th);
    const tone = (0.86 + 0.2 * Math.min(1, y / H.crownM) + mottle) * (0.86 + 0.14 * Math.min(1, y / 0.09));
    // faint sunlit contact-dust brightening halo on the outer apron skirt where blown sand settles onto the central paving slabs
    const dustReach = 0.62 * sandHeapNoise(th, q, 7, 0.85, 353) + 0.38 * sandHeapNoise(th, q, 17, 1.9, 359);
    const dustOut = Math.min(1, Math.max(0, (H.rimM * (0.74 + 0.24 * dustReach) - q) / (H.rimM * 0.44)));
    const dustIn = Math.min(1, Math.max(0, (q - 0.85) / 0.45));
    const dustHalo = dustOut * dustOut * (3 - 2 * dustOut) * dustIn;
    const dustLift = 1 + 0.28 * dustHalo;
    rgba[i * 4] = tone * dustLift;
    rgba[i * 4 + 1] = tone * (0.985 + 0.03 * Math.min(1, y / H.crownM)) * (1 + 0.24 * dustHalo);
    rgba[i * 4 + 2] = tone * (0.96 + 0.07 * Math.min(1, y / H.crownM)) * (1 + 0.18 * dustHalo);
    // thin sand lets the flagstones show through and the last of it is not drawn, its edge a little ragged: the skirt
    // and the apron run out into the floor with no rim and no foot line
    const edge = H.thinM * (1 + 0.2 * Math.sin(17 * th + 0.6) + 0.12 * Math.sin(29 * th + 2.0));
    const a = Math.min(1, Math.max(0, (y - 0.003) / edge));
    const baseAlpha = a * a * (3 - 2 * a);
    rgba[i * 4 + 3] = Math.min(1, Math.max(baseAlpha, 0.24 * dustHalo));
  };
  put(0, 0, 0);
  for (let k = 1; k <= K; k++) {
    for (let j = 0; j < S; j++) put(1 + (k - 1) * S + j, H.rimM * Math.pow(k / K, H.ringPower), (j / S) * Math.PI * 2);
  }
  for (let j = 0; j < S; j++) rgba[(1 + (K - 1) * S + j) * 4 + 3] = 0;
  const ringIndex = (rings: number): number[] => {
    const index: number[] = [];
    for (let j = 0; j < S; j++) index.push(0, 1 + j, 1 + ((j + 1) % S));
    for (let k = 1; k < rings; k++) {
      for (let j = 0; j < S; j++) {
        const a = 1 + (k - 1) * S + j;
        const b = 1 + (k - 1) * S + ((j + 1) % S);
        const c = 1 + k * S + j;
        const d = 1 + k * S + ((j + 1) % S);
        index.push(a, c, d, a, d, b);
      }
    }
    return index;
  };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  geometry.setIndex(ringIndex(K));
  geometry.computeVertexNormals();
  // the torches' light on each point: every wall torch, by the square of its distance and the turn of the slope to
  // it, against the same sum on the flat floor at the heap's foot
  const nrm = geometry.getAttribute('normal') as THREE.BufferAttribute;
  const centre = GALLERY_SAND_CONE.centre;
  const lean = H.firelightLean;
  const sum = (px: number, py: number, pz: number, nx: number, ny: number, nz: number): number => {
    let e = 0;
    for (const t of GALLERY_TORCHES) {
      const dx = t.firePoint[0] - px;
      const dy = t.firePoint[1] - py;
      const dz = t.firePoint[2] - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const d = Math.sqrt(d2);
      e += (lean[t.side === 'left' ? 0 : 1] * Math.max(0, (nx * dx + ny * dy + nz * dz) / d)) / d2;
    }
    return e;
  };
  const flat = sum(centre[0], -3.5, centre[2], 0, 1, 0);
  const bake = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const e = sum(centre[0] + pos[i * 3], -3.5 + pos[i * 3 + 1], centre[2] + pos[i * 3 + 2], nrm.getX(i), nrm.getY(i), nrm.getZ(i));
    // part of the light on the heap is the hall's own soft bounce, which every slope takes alike
    bake[i] = 0.3 + 0.7 * (e / flat);
  }
  geometry.setAttribute('aBake', new THREE.BufferAttribute(bake, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  // the core: the heap's own inner rings, set a little under the surface, then a wall straight down to the floor
  const C = H.coreRings;
  const corePos = new Float32Array((1 + S * (C + 1)) * 3);
  for (let i = 0; i < 1 + S * C; i++) {
    corePos[i * 3] = pos[i * 3];
    corePos[i * 3 + 1] = pos[i * 3 + 1] - H.coreUnderM;
    corePos[i * 3 + 2] = pos[i * 3 + 2];
  }
  for (let j = 0; j < S; j++) {
    const from = 1 + (C - 1) * S + j;
    const to = 1 + C * S + j;
    corePos[to * 3] = pos[from * 3];
    corePos[to * 3 + 1] = -0.02;
    corePos[to * 3 + 2] = pos[from * 3 + 2];
  }
  const core = new THREE.BufferGeometry();
  core.setAttribute('position', new THREE.BufferAttribute(corePos, 3));
  core.setIndex(ringIndex(C + 1));
  core.computeBoundingBox();
  core.computeBoundingSphere();
  return { geometry, core };
}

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
  // nothing is drawn of the sand or the stream until the shared falling-sand maps are in: a clear 1 x 1 map stands in
  const clearMap = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
  clearMap.needsUpdate = true;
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

  // sand trickling from the gap (micro-billboard triangles; swapped to ceiling_opening.glb at runtime)
  const grains = P.crackSandGrains;
  const gp = new Float32Array(grains * 9);
  const gf = new Float32Array(grains * 9);
  const gu = new Float32Array(grains * 6);
  for (let g = 0; g < grains; g++) {
    const inStream = g < grains * P.sandStreamShare;
    const u = inStream ? (stations.length - 1) / 2 : hash01(seed, g, 76) * (stations.length - 1);
    const i = Math.min(stations.length - 2, Math.floor(u));
    const f = u - i;
    const a = stations[i];
    const b = stations[i + 1];
    const half = a.half + (b.half - a.half) * f;
    const gx = a.x + (b.x - a.x) * f + (hash01(seed, g, 77) - 0.5) * 2 * (inStream ? P.sandStreamRadiusM : half);
    const gy = origin[1] - 0.02;
    const gz = a.z + (b.z - a.z) * f + (inStream ? (hash01(seed, g, 87) - 0.5) * 2 * P.sandStreamRadiusM : 0);
    const f0 = hash01(seed, g, 78);
    const f1 = (inStream ? 0.42 : 0.11) + 0.1 * hash01(seed, g, 79);
    const f2 = hash01(seed, g, 80);
    for (let v = 0; v < 3; v++) {
      const idx = (g * 3 + v) * 3;
      gp[idx] = gx;
      gp[idx + 1] = gy;
      gp[idx + 2] = gz;
      gf[idx] = f0;
      gf[idx + 1] = f1;
      gf[idx + 2] = f2;
    }
    const uIdx = g * 6;
    gu[uIdx] = 0; gu[uIdx + 1] = 0;
    gu[uIdx + 2] = 2; gu[uIdx + 3] = 0;
    gu[uIdx + 4] = 0; gu[uIdx + 5] = 2;
  }
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  sandGeo.setAttribute('uv', new THREE.BufferAttribute(gu, 2));
  sandGeo.setAttribute('aFall', new THREE.BufferAttribute(gf, 3));
  sandGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(origin[0], 0, origin[2] + 3.15), 12);
  const sandMat = new THREE.ShaderMaterial({
    vertexShader: SAND_VERT,
    fragmentShader: SAND_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uShare: { value: 0 },
      uDrop: { value: drop - 0.05 },
      uGrainsMap: { value: clearMap as THREE.Texture },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.name = 'gallery_ceiling_opening_sand';
  sand.renderOrder = 9;
  sand.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'ceiling_opening_sand' };
  group.add(sand);

  // the stream itself: a slim card of streaked light from the crack's middle down onto the cone. The card is the made
  // model's (sand_stream.glb, made in Blender by pipeline/blender/gallery_hall/make_sand_stream.py) and hangs where
  // the model has it; the air's reader hands it over (hangGallerySandStreamCard below). Until then, and where no
  // model is read, nothing of the stream is drawn: the page has no card of its own
  const cone = GALLERY_SAND_CONE.centre;
  const streamMat = new THREE.ShaderMaterial({
    vertexShader: SHAFT_VERT,
    fragmentShader: STREAM_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uShare: { value: 0 },
      uCurtainMap: { value: clearMap as THREE.Texture },
      uGrainsMap: { value: clearMap as THREE.Texture },
      uPlumeMap: { value: clearMap as THREE.Texture },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const stream = new THREE.Mesh(new THREE.BufferGeometry(), streamMat);
  stream.name = 'gallery_sand_stream';
  SAND_STREAMS_AWAITING_CARD.add(stream);
  stream.renderOrder = 8;
  stream.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_stream', state: 'in work' };
  group.add(stream);

  // the heap the sand has poured: dry sand at its angle of rest under the stream, the slope bending out hollow into a
  // long low skirt and a thin uneven apron on the flagstones (no foot line, no pyramid), with slide
  // channels down its slopes, small slumped lobes at its foot and a thin foot that fades out on the flagstones
  const heap = buildGallerySandHeap();
  const moundGeo = heap.geometry;
  const moundMat = new THREE.MeshStandardMaterial({
    // the sand of the drifts along the walls (their map under their tint), a little lighter: freshly fallen
    color: new THREE.Color(...GALLERY_SAND_HEAP.colour),
    // the firelight that reaches the heap, worked out at its own points (aBake) and following the lit torches
    emissive: new THREE.Color(...GALLERY_SAND_HEAP.firelight),
    emissiveIntensity: 0,
    roughness: 1,
    metalness: 0,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  moundMat.customProgramCacheKey = () => 'gallery_sand_heap_bake_q3';
  moundMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aBake;\nvarying float vHeapBake;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeapBake = aBake;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vHeapBake;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vHeapBake * vColor.rgb;',
      );
  };
  const mound = new THREE.Mesh(moundGeo, moundMat);
  mound.name = 'gallery_sand_mound';
  mound.position.set(cone[0], -3.5, cone[2]);
  mound.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_mound', state: 'in work' };
  group.add(mound);
  // a depth-only shape inside the heap. The architecture's sand mesh is see-through and drawn after the heap, which
  // writes no depth, so the small sand cone in that mesh showed through the heap as a pale sharp triangle. This
  // lies 2 cm under the heap's own surface, point for point, out to where the heap is still solid, and drops to the
  // floor there; it writes depth and no colour, last of the solid things, so whatever of that cone is inside the
  // heap fails against it.
  const coreGeo = heap.core;
  const coreMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: THREE.DoubleSide });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.name = 'gallery_sand_mound_core';
  core.position.copy(mound.position);
  core.renderOrder = 5;
  core.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_mound', state: 'in work' };
  group.add(core);

  const update = (timeS: number, share: number): void => {
    const s = Math.min(1, Math.max(0, share));
    group.visible = true;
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
    // the heap takes the lit torches' light
    moundMat.emissiveIntensity = GALLERY_SAND_HEAP.firelightGain * s;
  };
  update(0, 0);

  // The shared falling-sand map set (public/assets/shared/falling_sand, rendered in Blender by
  // pipeline/blender/shared/build_falling_sand_maps.py): the falling grains read the grains map, the stream reads the
  // curtain, the grains and the plume. Where there is no browser the loader hands back nothing and the clear map stays.
  let disposed = false;
  let sandMaps: OwnedSharedFallingSandMaps | null = null;
  const ready: Promise<void> = acquireSharedFallingSandMaps().then((maps) => {
    if (!maps) return;
    if (disposed) {
      maps.dispose();
      return;
    }
    sandMaps = maps;
    sandMat.uniforms.uGrainsMap.value = maps.grains;
    streamMat.uniforms.uCurtainMap.value = maps.curtain;
    streamMat.uniforms.uGrainsMap.value = maps.grains;
    streamMat.uniforms.uPlumeMap.value = maps.plume;
  });
  fallingSandMapsWired = Promise.all([fallingSandMapsWired, ready]).then(() => undefined);

  const openingEntry: CeilingOpeningAwaitingMade = {
    stone,
    stoneMat,
    lip,
    lipMat,
    sand,
    mound,
    moundMat,
    core,
    coreMat,
    origin,
  };
  CEILING_OPENINGS_AWAITING_MADE.add(openingEntry);

  return {
    group,
    stations,
    triangles: pos.length / 9 + P.crackShaftCards * 2,
    update,
    ready,
    dispose: () => {
      disposed = true;
      SAND_STREAMS_AWAITING_CARD.delete(stream);
      CEILING_OPENINGS_AWAITING_MADE.delete(openingEntry);
      sandMaps?.dispose();
      sandMaps = null;
      clearMap.dispose();
      stone.geometry.dispose();
      lip.geometry.dispose();
      lipMat.dispose();
      stoneMat.dispose();
      cardGeo.dispose();
      for (const m of shaftMats) m.dispose();
      sand.geometry.dispose();
      sandMat.dispose();
      mound.geometry.dispose();
      moundMat.dispose();
      core.geometry.dispose();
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
    `{
      float gcbZ = max( 0.0, ( ${P.ceilingBounceZ.toFixed(3)} ) - vGalleryCeil.z ) / ${P.ceilingBounceSpreadM.toFixed(3)};
      float gcbDx = vGalleryCeil.x - ( ${GALLERY_SAND_CONE.centre[0].toFixed(3)} );
      float gcbDz = vGalleryCeil.z - ( ${GALLERY_SAND_CONE.centre[2].toFixed(3)} );
      outgoingLight += diffuseColor.rgb * vec3( 0.9, 0.84, 0.76 ) * ( uBounce * ${P.ceilingBounce.toFixed(3)} * ( exp( -( gcbZ * gcbZ ) ) + 0.55 * exp( -( gcbDx * gcbDx + gcbDz * gcbDz ) / 5.5 ) ) );
    }`,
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

/**
 * The air's made pieces: Blender models and their maps, read by the gallery's loader before the air is built. A made
 * piece is written where its own shader stands: there it adds its field to GalleryAirMade and its reader to this list.
 */
export interface GalleryAirMadeFiles {
  /** A model of the gallery's architecture folder, as read (its scene). */
  readonly model: (file: string) => Promise<THREE.Object3D>;
  /** A map of that folder. colour: true for a colour map (sRGB), false for plain numbers. */
  readonly map: (file: string, colour: boolean) => Promise<THREE.Texture>;
}
const AIR_MADE_READERS: Array<(files: GalleryAirMadeFiles) => Promise<GalleryAirMade>> = [];
/** Reads every made piece of the air. */
export async function readGalleryAirMade(files: GalleryAirMadeFiles): Promise<GalleryAirMade> {
  return Object.assign({}, ...(await Promise.all(AIR_MADE_READERS.map((read) => read(files))))) as GalleryAirMade;
}

const AIR_NOISE = /* glsl */ `
  float gHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  float gNoise( vec2 p ) {
    vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( gHash( i ), gHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( gHash( i + vec2( 0.0, 1.0 ) ), gHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
  }
  float gFbm( vec2 p ) { return 0.55 * gNoise( p ) + 0.3 * gNoise( p * 2.1 + 3.7 ) + 0.15 * gNoise( p * 4.3 + 9.1 ); }
`;

/**
 * The far void's curtain as it was made in Blender (parts row gallery.void-curtain): the cloth (void_curtain.glb), where
 * the model hangs it, and the map of its colour (maps/void_curtain_albedo.png).
 */
export interface GalleryVoidCurtain {
  readonly geometry: THREE.BufferGeometry;
  readonly position: THREE.Vector3;
  readonly map: THREE.Texture;
}

/** What the made model holds (pipeline/blender/gallery_hall/make_void_curtain.py): any other is refused. */
export const GALLERY_VOID_CURTAIN = {
  // (beside the architecture folder the loader reads from, in the air's own: public/assets/gallery/air)
  glb: '../air/void_curtain.glb',
  map: '../air/maps/void_curtain_albedo.png',
  triangles: 2,
} as const;

export interface GalleryAirMade {
  readonly curtain?: GalleryVoidCurtain;
}

AIR_MADE_READERS.push(async (files) => {
  const [scene, map] = await Promise.all([files.model(GALLERY_VOID_CURTAIN.glb), files.map(GALLERY_VOID_CURTAIN.map, true)]);
  const found: THREE.Mesh[] = [];
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh) found.push(child);
  });
  if (found.length !== 1) throw new Error(`gallery air: ${GALLERY_VOID_CURTAIN.glb} holds ${found.length} meshes, not 1`);
  const geometry = found[0].geometry as THREE.BufferGeometry;
  const triangles = (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3;
  if (triangles !== GALLERY_VOID_CURTAIN.triangles) {
    throw new Error(`gallery air: ${GALLERY_VOID_CURTAIN.glb} holds ${triangles} triangles, not ${GALLERY_VOID_CURTAIN.triangles}`);
  }
  scene.updateMatrixWorld(true);
  return { curtain: { geometry, position: found[0].getWorldPosition(new THREE.Vector3()), map } };
});

/**
 * The sand stream's card as it was made in Blender (parts row gallery.the-long-crack-in-the-gallery-ceiling-with-its-s):
 * the card (sand_stream.glb) and where the model hangs it. The sand on it is the shared falling-sand maps'.
 */
export interface GallerySandStreamCard {
  readonly geometry: THREE.BufferGeometry;
  /** The card's middle (world metres), as the model has it. */
  readonly position: THREE.Vector3;
}

/** What the made model holds (pipeline/blender/gallery_hall/make_sand_stream.py): any other is refused. */
export const GALLERY_SAND_STREAM = {
  /** From the architecture folder, where the loader reads. */
  glb: '../air/sand_stream.glb',
  triangles: 2,
  /** The card's width (m): the stream's shader reads its windows in these metres. */
  wideM: 1.8,
} as const;

export interface GalleryAirMade {
  readonly sandStream?: GallerySandStreamCard;
  readonly floorDustBank?: GalleryFloorDustBankCards;
}

// Every sand stream hung so far that has no card yet (createGalleryCeilingOpening adds its own, dispose takes it out).
const SAND_STREAMS_AWAITING_CARD = new Set<THREE.Mesh>();

/** Hangs the made card on every sand stream that waits for one: the model's shape, at the model's place. */
export function hangGallerySandStreamCard(card: GallerySandStreamCard): void {
  for (const stream of SAND_STREAMS_AWAITING_CARD) {
    stream.geometry.dispose();
    stream.geometry = card.geometry;
    stream.position.copy(card.position);
  }
  SAND_STREAMS_AWAITING_CARD.clear();
}

AIR_MADE_READERS.push(async (files) => {
  const scene = await files.model(GALLERY_SAND_STREAM.glb);
  const found: THREE.Mesh[] = [];
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh) found.push(child);
  });
  if (found.length !== 1) throw new Error(`gallery air: ${GALLERY_SAND_STREAM.glb} holds ${found.length} meshes, not 1`);
  const geometry = found[0].geometry as THREE.BufferGeometry;
  const triangles = (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3;
  if (triangles !== GALLERY_SAND_STREAM.triangles) {
    throw new Error(`gallery air: ${GALLERY_SAND_STREAM.glb} holds ${triangles} triangles, not ${GALLERY_SAND_STREAM.triangles}`);
  }
  if (!geometry.getAttribute('uv')) throw new Error(`gallery air: ${GALLERY_SAND_STREAM.glb} has no UV set`);
  scene.updateMatrixWorld(true);
  const sandStream = { geometry, position: found[0].getWorldPosition(new THREE.Vector3()) };
  hangGallerySandStreamCard(sandStream);
  return { sandStream };
});

/**
 * The ceiling crack opening, falling sand grains, sand heap, depth core, and mound-dust card
 * (parts row gallery.the-long-crack-in-the-gallery-ceiling-with-its-s), built deterministically by
 * pipeline/gallery/build_ceiling_crack_opening.py.
 */
export interface GalleryCeilingOpeningMade {
  readonly stone: THREE.BufferGeometry;
  readonly lip: THREE.BufferGeometry;
  readonly mound: THREE.BufferGeometry;
  readonly core: THREE.BufferGeometry;
  readonly sand: THREE.BufferGeometry;
  readonly moundDust: THREE.BufferGeometry;
  readonly grainMap: THREE.Texture;
}

export const GALLERY_CEILING_OPENING_MADE = {
  glb: '../air/ceiling_opening.glb',
  grainMap: '../air/maps/ceiling_opening_grain.png',
} as const;

export interface GalleryAirMade {
  readonly crackOpening?: GalleryCeilingOpeningMade;
}

interface CeilingOpeningAwaitingMade {
  readonly stone: THREE.Mesh;
  readonly stoneMat: THREE.MeshBasicMaterial;
  readonly lip: THREE.Mesh;
  readonly lipMat: THREE.MeshBasicMaterial;
  readonly sand: THREE.Mesh;
  readonly mound: THREE.Mesh;
  readonly moundMat: THREE.MeshStandardMaterial;
  readonly core: THREE.Mesh;
  readonly coreMat: THREE.MeshBasicMaterial;
  readonly origin: readonly [number, number, number];
}

const CEILING_OPENINGS_AWAITING_MADE = new Set<CeilingOpeningAwaitingMade>();

/** Replaces the procedural ceiling opening, sand heap, core, and falling-sand grains with the loaded GLB meshes and grain map. */
export function hangGalleryCeilingOpeningMade(made: GalleryCeilingOpeningMade): void {
  const abake = made.mound.getAttribute('_abake');
  if (abake && !made.mound.getAttribute('aBake')) {
    made.mound.setAttribute('aBake', abake);
  }
  const afall = made.sand.getAttribute('_afall');
  if (afall && !made.sand.getAttribute('aFall')) {
    made.sand.setAttribute('aFall', afall);
  }
  for (const entry of CEILING_OPENINGS_AWAITING_MADE) {
    entry.stone.geometry.dispose();
    entry.stone.geometry = made.stone;
    entry.stoneMat.map = made.grainMap;
    entry.stoneMat.needsUpdate = true;

    entry.lip.geometry.dispose();
    entry.lip.geometry = made.lip;
    entry.lipMat.map = made.grainMap;
    entry.lipMat.needsUpdate = true;

    entry.mound.geometry.dispose();
    entry.mound.geometry = made.mound;
    entry.moundMat.map = made.grainMap;
    entry.moundMat.needsUpdate = true;

    entry.core.geometry.dispose();
    entry.core.geometry = made.core;
    entry.coreMat.map = made.grainMap;
    entry.coreMat.needsUpdate = true;

    entry.sand.geometry.dispose();
    made.sand.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(entry.origin[0], 0, entry.origin[2] + 3.15),
      12,
    );
    entry.sand.geometry = made.sand;
  }
  CEILING_OPENINGS_AWAITING_MADE.clear();
}

AIR_MADE_READERS.push(async (files) => {
  const [scene, grainMap] = await Promise.all([
    files.model(GALLERY_CEILING_OPENING_MADE.glb),
    files.map(GALLERY_CEILING_OPENING_MADE.grainMap, true),
  ]);
  grainMap.wrapS = THREE.RepeatWrapping;
  grainMap.wrapT = THREE.RepeatWrapping;
  const byName = new Map<string, THREE.BufferGeometry>();
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh && child.name) {
      byName.set(child.name, child.geometry as THREE.BufferGeometry);
    }
  });
  const req = (name: string): THREE.BufferGeometry => {
    const g = byName.get(name);
    if (!g) throw new Error(`gallery air: ${GALLERY_CEILING_OPENING_MADE.glb} missing mesh ${name}`);
    if (!g.getAttribute('uv')) throw new Error(`gallery air: ${GALLERY_CEILING_OPENING_MADE.glb} mesh ${name} has no UV set`);
    return g;
  };
  const crackOpening: GalleryCeilingOpeningMade = {
    stone: req('gallery_ceiling_opening_stone'),
    lip: req('gallery_ceiling_opening_lip'),
    mound: req('gallery_sand_mound'),
    core: req('gallery_sand_mound_core'),
    sand: req('gallery_ceiling_opening_sand'),
    moundDust: req('gallery_sand_mound_dust'),
    grainMap,
  };
  hangGalleryCeilingOpeningMade(crackOpening);
  return { crackOpening };
});

// The floor dust banks' cards (parts row gallery.floor-dust-bank): read with the rest of the made air, hung on the
// banks that wait for them (src/world/gallery/fire/litAir.ts)
AIR_MADE_READERS.push(async (files) => {
  const floorDustBank = readGalleryFloorDustBankCards(await files.model(GALLERY_FLOOR_DUST_BANK.glb));
  hangGalleryFloorDustBankCards(floorDustBank);
  return { floorDustBank };
});

// The torch light fans' cards and the map of a fan's body (parts row gallery.wall-torches-in-holders): read with the
// rest of the made air, hung on the fans that wait for them (src/world/gallery/fire/litAir.ts)
AIR_MADE_READERS.push(async (files) => {
  const [scene, body] = await Promise.all([files.model(GALLERY_TORCH_FAN.glb), files.map(GALLERY_TORCH_FAN.map, false)]);
  hangGalleryTorchFanCards(readGalleryTorchFanCards(scene, body));
  return {};
});

// The shapes of a wall torch's fire (parts row gallery.wall-torches-in-holders): read with the rest of the made air,
// hung on the meshes that wait for them (src/world/gallery/fire/torchFire.ts)
AIR_MADE_READERS.push(async (files) => {
  hangGalleryTorchFireShapes(readGalleryTorchFireShapes(await files.model(GALLERY_TORCH_FIRE_SHAPES.glb)));
  return {};
});

// The wall torches' rising sparks as small cards (parts row gallery.wall-torches-in-holders): read with the rest of
// the made air, hung on the sparks mesh that waits for them (src/world/gallery/fire/torchFire.ts)
AIR_MADE_READERS.push(async (files) => {
  hangGalleryTorchSparkCards(readGalleryTorchSparkCards(await files.model(GALLERY_TORCH_SPARK_CARDS.glb)));
  return {};
});

const STREAM_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform sampler2D uCurtainMap;
  uniform sampler2D uGrainsMap;
  uniform sampler2D uPlumeMap;
  varying vec2 vUv;
  void main() {
    // metres off the stream's line (the card is 1.8 m wide); a powdery trickle, never a line
    float off = ( vUv.x - 0.5 ) * 1.8;
    float down = 1.0 - vUv.y;
    // the falling sand is the shared curtain map (made in Blender), seen through two windows: a slim one for the
    // trickle and a wide one for the powder round it, widening as they fall and sliding down the map at two rates
    float wA = mix( 0.2, 0.5, down );
    float wB = mix( 0.8, 1.3, down );
    vec2 uvA = vec2( 0.5 + off / wA, vUv.y * 2.4 + uTimeS * 0.52 );
    vec2 uvB = vec2( 0.5 - off / wB, vUv.y * 1.3 + uTimeS * 0.31 + 0.43 );
    vec4 cA = texture2D( uCurtainMap, uvA ) * step( abs( off ), 0.5 * wA );
    vec4 cB = texture2D( uCurtainMap, uvB ) * step( abs( off ), 0.5 * wB );
    // broken into strands with gaps: the shared grains map drawn out long down the fall, two layers at two rates
    vec4 gA = texture2D( uGrainsMap, vec2( off * 2.6 + 0.37, vUv.y * 1.1 + uTimeS * 0.23 ) );
    vec4 gB = texture2D( uGrainsMap, vec2( off * 4.3 - 0.11, vUv.y * 1.9 + uTimeS * 0.41 ) );
    float strands = clamp( gA.a * 3.2 + gB.a * 2.4, 0.0, 1.0 );
    // the dust fanning out low down where it lands on the cone is the shared plume map
    float low = smoothstep( 0.72, 1.0, down );
    vec2 uvP = vec2( 0.5 + off / 1.7, 0.5 + ( down - 0.9 ) / 0.36 );
    vec4 pl = texture2D( uPlumeMap, clamp( uvP, 0.0, 1.0 ) );
    float aA = cA.a * ( 0.06 + 0.3 * strands );
    float aB = cB.a * 0.08;
    float aP = pl.a * low * 0.5;
    float ends = smoothstep( 0.0, 0.08, down ) * ( 1.0 - smoothstep( 0.985, 1.0, down ) ) * ( 1.0 - smoothstep( 0.80, 0.92, abs( vUv.x - 0.5 ) * 2.0 ) );
    float sum = aA + aB + aP;
    float a = sum * ends * uShare;
    if ( a < 0.0015 ) discard;
    // the maps' own sand colour, weighed by how much of each is seen, under the torches' warm light
    vec3 sand = ( cA.rgb * aA + cB.rgb * aB + pl.rgb * aP ) / max( sum, 0.0001 );
    gl_FragColor = vec4( sand * vec3( 1.0, 0.86, 0.62 ) * a, a );
  }
`;

const MADE_MIST_VERT = /* glsl */ `
  attribute vec4 aShapeAt;
  attribute vec4 aDensityAt;
  attribute vec4 aAlong;
  attribute vec4 aAcrossFull;
  attribute vec4 aColorFar;
  varying vec2 vUv;
  varying float vDepth;
  varying vec4 vShapeAt;
  varying vec4 vDensityAt;
  varying vec4 vAlong;
  varying vec4 vAcrossFull;
  varying vec4 vColorFar;
  void main() {
    vUv = uv;
    vShapeAt = aShapeAt;
    vDensityAt = aDensityAt;
    vAlong = aAlong;
    vAcrossFull = aAcrossFull;
    vColorFar = aColorFar;
    vec4 w = modelMatrix * vec4( position, 1.0 );
    vec4 mv = viewMatrix * w;
    vDepth = - mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

// the floor mist: flat sheets of haze low over the flagstones, billows standing on the floor and banks rolling across
// the aisle. Every card's shape and the mist in it are the made maps' (floor_mist_shape.png and floor_mist_density.png,
// baked in Blender by pipeline/blender/gallery_hall/make_floor_mist.py); here is only how the mist drifts (the card's
// window sliding along its strip of the density map), how it thins with distance and how it is lit. All cards share
// AdditiveBlending + depthWrite:false + renderOrder 7, so they are merged into one draw with per-vertex card data.
const MADE_MIST_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform sampler2D uShape;
  uniform sampler2D uDensity;
  varying vec2 vUv;
  varying float vDepth;
  varying vec4 vShapeAt;
  varying vec4 vDensityAt;
  varying vec4 vAlong;
  varying vec4 vAcrossFull;
  varying vec4 vColorFar;
  void main() {
    float shape = texture2D( uShape, vShapeAt.xy + vUv * vShapeAt.zw ).r;
    vec2 at = vec2( fract( vAlong.x + dot( vUv, vAlong.yz ) + vAlong.w * uTimeS ), vAcrossFull.x + dot( vUv, vAcrossFull.yz ) );
    float density = texture2D( uDensity, vDensityAt.xy + at * vDensityAt.zw ).r * vAcrossFull.w;
    float mistFarD = vColorFar.w * vDepth;
    float fade = exp( -( mistFarD * mistFarD ) ) * smoothstep( 1.5, 4.5, vDepth );
    float a = shape * density * fade * uShare;
    if ( a < 0.0015 ) discard;
    gl_FragColor = vec4( vColorFar.rgb * a, a );
  }
`;

/** One card of the floor mist as it was made in Blender: where its tiles lie in the two maps and how its mist drifts. */
export interface GalleryFloorMistCard {
  readonly kind: 'sheet' | 'billow' | 'bank';
  readonly geometry: THREE.BufferGeometry;
  /** x, y, width, height of its tile in the shape map and in the density map, as shares of the map. */
  readonly shapeAt: readonly number[];
  readonly densityAt: readonly number[];
  /** How far along its strip of the density map a point of the card reads: start, per u, per v, per second. */
  readonly along: readonly number[];
  /** How far across the strip: start, per u, per v. */
  readonly across: readonly number[];
  /** The amount of mist the density map writes as white. */
  readonly full: number;
  /** Where the card stands along the hall (m). */
  readonly z: number;
}

/**
 * The floor mist as it was made in Blender (parts row gallery.floor-mist): the model's cards by name (floor_mist.glb),
 * the map of their shapes (maps/floor_mist_shape.png) and the map of the mist in them (maps/floor_mist_density.png).
 */
export interface GalleryFloorMist {
  readonly cards: ReadonlyMap<string, GalleryFloorMistCard>;
  readonly shape: THREE.Texture;
  readonly density: THREE.Texture;
}

/**
 * The floor mist's one table: what the made model and maps hold (pipeline/blender/gallery_hall/make_floor_mist.py; any
 * other is refused), how each kind of card is lit, and what the three files may weigh. Its own test
 * (floorMist.test.ts) reads every number from here.
 */
export const GALLERY_FLOOR_MIST = {
  /** The three files, from the hall's own folder of made parts: the mist has a folder of its own beside it. */
  glb: '../air/floor_mist.glb',
  shape: '../air/maps/floor_mist_shape.png',
  density: '../air/maps/floor_mist_density.png',
  /** How many of each: the sheets and billows as the hall's own numbers have them (GALLERY_POLISH), the banks here. */
  sheets: GALLERY_POLISH.mistCards,
  billows: GALLERY_POLISH.mistPuffs,
  banks: 7,
  trianglesACard: 2,
  /** How each kind of card is lit: how soon it thins with distance (0: it does not) and its colour. */
  lit: {
    sheet: { far: 0.036, color: [0.96, 0.65, 0.34] },
    billow: { far: 0.036, color: [0.96, 0.66, 0.35] },
    bank: { far: 0, color: [0.96, 0.65, 0.34] },
  },
  /** The model and its two maps together weigh no more than this (bytes). */
  bytesAtMost: 500_000,
} as const;

export interface GalleryAirMade {
  readonly mist?: GalleryFloorMist;
}

AIR_MADE_READERS.push(async (files) => {
  const [scene, shape, density] = await Promise.all([
    files.model(GALLERY_FLOOR_MIST.glb),
    files.map(GALLERY_FLOOR_MIST.shape, false),
    files.map(GALLERY_FLOOR_MIST.density, false),
  ]);
  // a card's tile lies among the others' and its strip goes round: the maps are read as they stand, never from a
  // smaller copy
  for (const map of [shape, density]) {
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.anisotropy = 1;
    map.needsUpdate = true;
  }
  const cards = new Map<string, GalleryFloorMistCard>();
  const count = { sheet: 0, billow: 0, bank: 0 };
  scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const geometry = child.geometry as THREE.BufferGeometry;
    const triangles = (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3;
    const u = child.userData as Partial<Omit<GalleryFloorMistCard, 'geometry'>>;
    const whole = (list: readonly number[] | undefined, n: number): list is readonly number[] =>
      Array.isArray(list) && list.length === n && list.every((q) => Number.isFinite(q));
    if (
      (u.kind !== 'sheet' && u.kind !== 'billow' && u.kind !== 'bank') ||
      triangles !== GALLERY_FLOOR_MIST.trianglesACard ||
      !whole(u.shapeAt, 4) ||
      !whole(u.densityAt, 4) ||
      !whole(u.along, 4) ||
      !whole(u.across, 3) ||
      typeof u.full !== 'number' ||
      typeof u.z !== 'number'
    ) {
      throw new Error(`gallery air: ${GALLERY_FLOOR_MIST.glb}: the card ${child.name} is not as it was made`);
    }
    count[u.kind]++;
    cards.set(child.name, {
      kind: u.kind,
      geometry,
      shapeAt: u.shapeAt,
      densityAt: u.densityAt,
      along: u.along,
      across: u.across,
      full: u.full,
      z: u.z,
    });
  });
  if (count.sheet !== GALLERY_FLOOR_MIST.sheets || count.billow !== GALLERY_FLOOR_MIST.billows || count.bank !== GALLERY_FLOOR_MIST.banks) {
    throw new Error(
      `gallery air: ${GALLERY_FLOOR_MIST.glb} holds ${count.sheet} sheets, ${count.billow} billows, ${count.bank} banks, not ${GALLERY_FLOOR_MIST.sheets}, ${GALLERY_FLOOR_MIST.billows}, ${GALLERY_FLOOR_MIST.banks}`,
    );
  }
  return { mist: { cards, shape, density } };
});

/**
 * The mound's dust puff (mesh gallery_sand_mound_dust): the made map and the few numbers by which the script and this
 * page lay its two tiles out. The puff's still shape and the dust in it are read from the map (rendered in Blender by
 * pipeline/blender/gallery_hall/make_lit_air_dust.py, synthesised by that script); here is only how the dust slides
 * along its strip, how the puff thins with distance and how strongly it is lit. Its test: sandMoundDustMap.test.ts.
 */
export const GALLERY_SAND_MOUND_DUST_MAP = {
  url: '/assets/gallery/air/maps/sand_mound_dust.png',
  script: 'pipeline/blender/gallery_hall/make_lit_air_dust.py',
  width: 196,
  height: 104,
  bytes: 7006,
  sha256: '1546a566a06809419392767203668f629761f9f0849fc45771e44077238807e4',
  /** Texels round each tile. */
  gutter: 2,
  /** The dust strip (goes round) and, under it, the shape tile: x, y, width, height in texels, y from the top row. */
  density: [2, 2, 192, 48],
  shape: [2, 54, 48, 48],
  /** The card's window is this share of its strip, and the strip slides this share of itself a second. */
  window: 0.25,
  slideASecond: -0.015 / 4.1 / 8,
} as const;

// Ends when the mound's dust map is in its card (stills wait on it).
let sandMoundDustMapWired: Promise<void> = Promise.resolve();
export function gallerySandMoundDustMapWired(): Promise<void> {
  return sandMoundDustMapWired;
}

// the dust round the mound: its body, torn rim and inner dust are the made map's
const MOUND_DUST_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform sampler2D uMap;
  uniform vec4 uShapeAt;
  uniform vec4 uDensityAt;
  uniform vec2 uAlong; // the strip's share a card's width spans, and the share it slides a second
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    float shape = texture2D( uMap, uShapeAt.xy + vUv * uShapeAt.zw ).r;
    vec2 at = vec2( fract( vUv.x * uAlong.x + uAlong.y * uTimeS ), vUv.y );
    float inner = texture2D( uMap, uDensityAt.xy + at * uDensityAt.zw ).r;
    float dustFarD = 0.036 * vDepth;
    float fade = exp( -( dustFarD * dustFarD ) ) * smoothstep( 1.5, 4.5, vDepth );
    float a = shape * inner * fade * uShare;
    if ( a < 0.0015 ) discard;
    gl_FragColor = vec4( vec3( 0.96, 0.66, 0.35 ) * a, a );
  }
`;

// gossamer: hair-fine threads one or two pixels wide whatever the distance, broken and torn, nothing between them
const WEB_FRAG = /* glsl */ `
  uniform float uShare;
  uniform vec2 uGlow;
  uniform sampler2D uMap;
  uniform sampler2D uFilm;
  uniform vec2 uFilmScale;
  uniform vec4 uSeen;
  varying vec2 vUv;
  varying float vDepth;
  varying vec3 vWorld;
  void main() {
    // every thread and the film between them are the made maps' (cobweb_drapes_albedo.png and cobweb_drapes_film.png,
    // baked in Blender by pipeline/blender/gallery_hall/make_cobweb_drapes.py); here is only how they are lit and seen
    float high = step( 0.5, vWorld.y );
    // up between the capitals (never nearer the eye than about 4.5 m) the map's threads are finer than a pixel: each is
    // read soft twice, once for its glint (uSeen.x pixels each way) and once for the glow round it (uSeen.y pixels, at
    // uSeen.z of the glint), so a thread finer than a pixel shows dimmer, not wider
    vec2 px = dFdx( vUv );
    vec2 py = dFdy( vUv );
    // (a sheet hung on the slant of the picture is read up to 1.41 times softer, as it always was)
    float slant = ( abs( px.y ) + abs( py.y ) ) / max( length( vec2( px.y, py.y ) ), 1e-7 );
    // one reading of the map serves both kinds of sheet: the low nets as they lie (the picture's own slopes), the high
    // sheets at their glint's softness; the glow is read only where it is used (three readings a pixel at most, not four)
    float soft = mix( 1.0, uSeen.x * slant, high );
    vec4 web = texture2DGradEXT( uMap, vUv, px * soft, py * soft );
    float threads = web.a;
    if ( high > 0.5 ) {
      float glow = texture2DGradEXT( uMap, vUv, px * uSeen.y * slant, py * uSeen.y * slant ).a;
      threads = ( web.a + uSeen.z * glow ) * uSeen.w;
    }
    // and the dusty film thins out as its sheet is drawn smaller (as it always has)
    float film = texture2D( uFilm, vUv ).r * uFilmScale.x;
    float pv = max( fwidth( vUv.y ) / uFilmScale.y, 1e-5 );
    film *= mix( 1.0, clamp( 0.005 / pv, 0.0, 1.0 ), high );
    float webGlowD = ( vWorld.z - uGlow.x ) / uGlow.y;
    float lightHere = uShare * ( 0.45 + 0.55 * exp( -( webGlowD * webGlowD ) ) );
    float webFadeD = 0.05 * vDepth;
    float fade = exp( -( webFadeD * webFadeD ) );
    float a = clamp( threads + film, 0.0, 1.0 ) * fade * lightHere;
    if ( a < 0.004 ) discard;
    // the threads themselves catch the fire; the film between them stays dim
    // the thread map's colour is one colour on every texel (GALLERY_COBWEB_DRAPES.threadColourFlat), so a soft reading
    // of it returns that colour as the file writes it (sRGB numbers): it is turned to light here, once a pixel, and
    // not on the card at each of the many texels a soft reading takes (the card holds the map as plain numbers)
    vec3 thread = mix(
      pow( web.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ),
      web.rgb * 0.0773993808,
      vec3( lessThanEqual( web.rgb, vec3( 0.04045 ) ) )
    );
    gl_FragColor = vec4( thread * a * ( 0.9 + 0.2 * a ), a );
  }
`;

/**
 * The hung webs as they were made in Blender (parts row gallery.cobweb-drapes): the model's sheets (cobweb_drapes.glb),
 * the map of their threads (maps/cobweb_drapes_albedo.png) and the map of the dusty film between them
 * (maps/cobweb_drapes_film.png).
 */
export interface GalleryCobwebDrapes {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  readonly film: THREE.Texture;
}

/** What the made model holds (pipeline/blender/gallery_hall/make_cobweb_drapes.py): any other is refused. */
export const GALLERY_COBWEB_DRAPES = {
  // (beside the architecture folder the loader reads from, in the air's own: public/assets/gallery/air)
  glb: '../air/cobweb_drapes.glb',
  map: '../air/maps/cobweb_drapes_albedo.png',
  film: '../air/maps/cobweb_drapes_film.png',
  /**
   * The thread map's colour is ONE colour on every texel (the Blender script writes it so; cobwebDrapes.test.ts reads
   * the file and holds it to that): the card holds the map as plain numbers and the shader turns the colour to light
   * after its soft reading (the same colour whichever comes first, only when it is one colour).
   */
  threadColourFlat: true,
  /** The film map's white (FILM_FULL in the Blender script). */
  filmFull: 0.6,
  /** A run of strands between two capitals: its height in the maps, as a share of the maps' height. */
  highSheetV: 304 / 2048,
  /** A run of strands: the thread map's white (THREAD_FULL in the Blender script). */
  threadFull: 4.0,
  /** A run of strands, how its fine threads are read: the glint over this many pixels each way... */
  glintPx: 3.0,
  /** ...and the glow round it over this many, at this share of the glint. */
  glowPx: 12.0,
  glowShare: 0.6 / 1.05,
  triangles: 22,
  /** 3 runs of strands and 2 fans a side. */
  sheets: 10,
  /** 1 low net and 1 low fan a side. */
  lowDrapes: 4,
} as const;

export interface GalleryAirMade {
  readonly drapes?: GalleryCobwebDrapes;
}

AIR_MADE_READERS.push(async (files) => {
  const [scene, map, film] = await Promise.all([
    files.model(GALLERY_COBWEB_DRAPES.glb),
    files.map(GALLERY_COBWEB_DRAPES.map, false),
    files.map(GALLERY_COBWEB_DRAPES.film, false),
  ]);
  const found: THREE.BufferGeometry[] = [];
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh) found.push(child.geometry as THREE.BufferGeometry);
  });
  if (found.length !== 1) throw new Error(`gallery air: ${GALLERY_COBWEB_DRAPES.glb} holds ${found.length} meshes, not 1`);
  const geometry = found[0];
  const triangles = (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3;
  if (triangles !== GALLERY_COBWEB_DRAPES.triangles) {
    throw new Error(`gallery air: ${GALLERY_COBWEB_DRAPES.glb} holds ${triangles} triangles, not ${GALLERY_COBWEB_DRAPES.triangles}`);
  }
  // the film map is read in its red only: one channel on the card, not four
  film.format = THREE.RedFormat;
  film.needsUpdate = true;
  return { drapes: { geometry, map, film } };
});

/**
 * The air low over the floor and the webs: flat wispy sheets and billows of golden haze over the midground
 * flagstones where the torches' fans cross (Bays 2-3), gossamer strands hung between the capitals of Bays 1-3 on
 * both sides, and torn fans of thread from the Bay 1 plinths up to the columns beside them. All of it follows the
 * lit torches: none lit, none of it shows.
 */
export function createGalleryAir(seed: number, made: GalleryAirMade = {}): GalleryAirRig {
  const P = GALLERY_POLISH;
  const group = new THREE.Group();
  group.name = 'gallery_air';
  const floorY = -3.5;
  const mats: THREE.ShaderMaterial[] = [];
  const gains: number[] = [];
  const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const;

  // the floor mist: every card, its shape and the mist in it are the made model's and maps' (floor_mist.glb,
  // maps/floor_mist_shape.png, maps/floor_mist_density.png, made in Blender by
  // pipeline/blender/gallery_hall/make_floor_mist.py); here is only how strongly each is lit. All cards share
  // AdditiveBlending + depthWrite:false + renderOrder 7 + the same two maps, so they are merged into one draw call
  // with per-vertex card data (cutting 45 draw calls/eye on Quest 3 with bit-identical additive output).
  const madeMist = made.mist;
  const sheetGeo = new THREE.BufferGeometry();
  const mistEntries: Array<{ name: string; gain: number; card: GalleryFloorMistCard | undefined }> = [];
  const mistCardMeta = new Map<
    string,
    {
      readonly shapeAt: readonly number[];
      readonly densityAt: readonly number[];
      readonly along: readonly number[];
      readonly across: readonly number[];
      readonly full: number;
      readonly far: number;
      readonly color: readonly number[];
      readonly gain: number;
      readonly hasGeometry: boolean;
    }
  >();
  const mistCard = (name: string, gain: number): void => {
    const card = madeMist?.cards.get(name);
    const lit = GALLERY_FLOOR_MIST.lit[card?.kind ?? 'sheet'];
    mistEntries.push({ name, gain, card });
    mistCardMeta.set(name, {
      shapeAt: card?.shapeAt ?? [0, 0, 0, 0],
      densityAt: card?.densityAt ?? [0, 0, 0, 0],
      along: card?.along ?? [0, 0, 0, 0],
      across: card?.across ?? [0, 0, 0],
      full: card?.full ?? 0,
      far: lit.far,
      color: lit.color,
      gain,
      hasGeometry: Boolean(card?.geometry?.getAttribute('position')),
    });
  };
  // flat sheets: the higher, the thinner
  for (let k = 0; k < P.mistCards; k++) {
    const f = P.mistCards > 1 ? k / (P.mistCards - 1) : 0;
    mistCard(`gallery_floor_mist_${k}`, P.mistPeak * (1 - 0.5 * f));
  }
  // billows: thinner the farther from the middle of the mist
  const puffGeo = new THREE.PlaneGeometry(1, 1);
  for (let k = 0; k < P.mistPuffs; k++) {
    const z = madeMist?.cards.get(`gallery_floor_billow_${k}`)?.z ?? P.mistMidZ;
    mistCard(
      `gallery_floor_billow_${k}`,
      P.mistPuffPeak * Math.exp(-(((z - P.mistMidZ) / (1.4 * P.mistSpreadZ)) ** 2)) * (0.6 + 0.4 * hash01(seed, k, 100)),
    );
  }

  // rolling banks across the aisle, Bays 3-5: thinning towards the dark end (where each stands is the model's)
  const bankGeo = sheetGeo;
  const bankZ = Array.from(
    { length: GALLERY_FLOOR_MIST.banks },
    (_, k) => madeMist?.cards.get(`gallery_floor_bank_${k}`)?.z ?? P.mistMidZ,
  );
  bankZ.forEach((_z, k) => {
    mistCard(`gallery_floor_bank_${k}`, 0.18 * (1 - 0.62 * (k / (bankZ.length - 1))));
  });

  // Merge all handed-in floor mist cards into one BufferGeometry (empty if none handed in).
  let totalVerts = 0;
  let totalIdx = 0;
  for (const e of mistEntries) {
    const pos = e.card?.geometry.getAttribute('position');
    if (!pos || pos.count === 0) continue;
    totalVerts += pos.count;
    const idx = e.card!.geometry.getIndex();
    totalIdx += idx ? idx.count : pos.count;
  }
  if (totalVerts > 0) {
    const positions = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const aShapeAt = new Float32Array(totalVerts * 4);
    const aDensityAt = new Float32Array(totalVerts * 4);
    const aAlong = new Float32Array(totalVerts * 4);
    const aAcrossFull = new Float32Array(totalVerts * 4);
    const aColorFar = new Float32Array(totalVerts * 4);
    const indices = new Uint16Array(totalIdx);
    let vOff = 0;
    let iOff = 0;
    for (const e of mistEntries) {
      const card = e.card;
      const pos = card?.geometry.getAttribute('position');
      if (!card || !pos || pos.count === 0) continue;
      const uv = card.geometry.getAttribute('uv');
      const lit = GALLERY_FLOOR_MIST.lit[card.kind];
      const fullGain = card.full * e.gain;
      for (let i = 0; i < pos.count; i++) {
        const v = vOff + i;
        positions[v * 3] = pos.getX(i);
        positions[v * 3 + 1] = pos.getY(i);
        positions[v * 3 + 2] = pos.getZ(i);
        uvs[v * 2] = uv ? uv.getX(i) : 0;
        uvs[v * 2 + 1] = uv ? uv.getY(i) : 0;
        aShapeAt[v * 4] = card.shapeAt[0];
        aShapeAt[v * 4 + 1] = card.shapeAt[1];
        aShapeAt[v * 4 + 2] = card.shapeAt[2];
        aShapeAt[v * 4 + 3] = card.shapeAt[3];
        aDensityAt[v * 4] = card.densityAt[0];
        aDensityAt[v * 4 + 1] = card.densityAt[1];
        aDensityAt[v * 4 + 2] = card.densityAt[2];
        aDensityAt[v * 4 + 3] = card.densityAt[3];
        aAlong[v * 4] = card.along[0];
        aAlong[v * 4 + 1] = card.along[1];
        aAlong[v * 4 + 2] = card.along[2];
        aAlong[v * 4 + 3] = card.along[3];
        aAcrossFull[v * 4] = card.across[0];
        aAcrossFull[v * 4 + 1] = card.across[1];
        aAcrossFull[v * 4 + 2] = card.across[2];
        aAcrossFull[v * 4 + 3] = fullGain;
        aColorFar[v * 4] = lit.color[0];
        aColorFar[v * 4 + 1] = lit.color[1];
        aColorFar[v * 4 + 2] = lit.color[2];
        aColorFar[v * 4 + 3] = lit.far;
      }
      const idx = card.geometry.getIndex();
      if (idx) {
        for (let i = 0; i < idx.count; i++) indices[iOff++] = vOff + idx.getX(i);
      } else {
        for (let i = 0; i < pos.count; i++) indices[iOff++] = vOff + i;
      }
      vOff += pos.count;
    }
    sheetGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sheetGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    sheetGeo.setAttribute('aShapeAt', new THREE.BufferAttribute(aShapeAt, 4));
    sheetGeo.setAttribute('aDensityAt', new THREE.BufferAttribute(aDensityAt, 4));
    sheetGeo.setAttribute('aAlong', new THREE.BufferAttribute(aAlong, 4));
    sheetGeo.setAttribute('aAcrossFull', new THREE.BufferAttribute(aAcrossFull, 4));
    sheetGeo.setAttribute('aColorFar', new THREE.BufferAttribute(aColorFar, 4));
    sheetGeo.setIndex(new THREE.BufferAttribute(indices, 1));
    sheetGeo.computeBoundingBox();
    sheetGeo.computeBoundingSphere();
  }
  const mistMat = new THREE.ShaderMaterial({
    ...base,
    vertexShader: MADE_MIST_VERT,
    fragmentShader: MADE_MIST_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uShare: { value: 0 },
      uShape: { value: madeMist?.shape ?? null },
      uDensity: { value: madeMist?.density ?? null },
    },
  });
  const mistMesh = new THREE.Mesh(sheetGeo, mistMat);
  mistMesh.name = 'gallery_floor_mist';
  mistMesh.renderOrder = 7;
  mistMesh.userData = {
    standin: false,
    areaId: '7',
    unit: 'gallery',
    part: 'floor_mist',
    state: 'in work',
    mistCards: mistCardMeta,
  };
  group.add(mistMesh);
  mats.push(mistMat);
  gains.push(1);
  // the dust the falling sand throws up round the mound: its made map (GALLERY_SAND_MOUND_DUST_MAP), empty until it
  // has come; read as it stands, top row first, never from a smaller copy (the strip goes round beside the shape)
  const moundDustMap: { value: THREE.Texture | null } = { value: null };
  let moundDustGone = false;
  const moundTile = (t: readonly [number, number, number, number]): THREE.Vector4 =>
    new THREE.Vector4(
      t[0] / GALLERY_SAND_MOUND_DUST_MAP.width,
      t[1] / GALLERY_SAND_MOUND_DUST_MAP.height,
      t[2] / GALLERY_SAND_MOUND_DUST_MAP.width,
      t[3] / GALLERY_SAND_MOUND_DUST_MAP.height,
    );
  if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
    const wired = new Promise<void>((resolve) => {
      new THREE.TextureLoader().load(
        GALLERY_SAND_MOUND_DUST_MAP.url,
        (tex) => {
          const img = tex.image as { width?: number; height?: number } | undefined;
          const asMade =
            img?.width === GALLERY_SAND_MOUND_DUST_MAP.width && img?.height === GALLERY_SAND_MOUND_DUST_MAP.height;
          if (moundDustGone || !asMade) {
            if (!moundDustGone) console.error(`gallery air: ${GALLERY_SAND_MOUND_DUST_MAP.url} is not the map as it was made`);
            tex.dispose();
            resolve();
            return;
          }
          tex.flipY = false;
          tex.colorSpace = THREE.NoColorSpace;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.generateMipmaps = false;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.anisotropy = 1;
          tex.needsUpdate = true;
          moundDustMap.value = tex;
          resolve();
        },
        undefined,
        () => {
          console.error(`gallery air: ${GALLERY_SAND_MOUND_DUST_MAP.url} did not load`);
          resolve();
        },
      );
    });
    sandMoundDustMapWired = Promise.all([sandMoundDustMapWired, wired]).then(() => undefined);
  }
  {
    const cone = GALLERY_SAND_CONE.centre;
    const mat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: AIR_VERT,
      fragmentShader: MOUND_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uShare: { value: 0 },
        uMap: moundDustMap,
        uShapeAt: { value: moundTile(GALLERY_SAND_MOUND_DUST_MAP.shape) },
        uDensityAt: { value: moundTile(GALLERY_SAND_MOUND_DUST_MAP.density) },
        uAlong: {
          value: new THREE.Vector2(GALLERY_SAND_MOUND_DUST_MAP.window, GALLERY_SAND_MOUND_DUST_MAP.slideASecond),
        },
      },
    });
    const puff = new THREE.Mesh(made.crackOpening?.moundDust ?? puffGeo, mat);
    puff.name = 'gallery_sand_mound_dust';
    puff.scale.set(3.4, 1.15, 1);
    puff.position.set(cone[0], floorY + 0.42, cone[2] + 0.12);
    puff.renderOrder = 8;
    puff.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_mound_dust', state: 'in work' };
    group.add(puff);
    mats.push(mat);
    gains.push(0.22);
  }

  // webs: the made sheets and their map (none handed in: an empty mesh, as before the model has arrived)
  const drapes = made.drapes;
  const webGeo = drapes?.geometry ?? new THREE.BufferGeometry();
  const webTriangles = drapes ? (webGeo.index ? webGeo.index.count : webGeo.getAttribute('position').count) / 3 : 0;
  const webMat = new THREE.ShaderMaterial({
    ...base,
    vertexShader: AIR_VERT,
    fragmentShader: WEB_FRAG,
    uniforms: {
      uShare: { value: 0 },
      uGlow: { value: new THREE.Vector2(-80.0, 6.5) },
      uMap: { value: drapes?.map ?? null },
      uFilm: { value: drapes?.film ?? null },
      uFilmScale: { value: new THREE.Vector2(GALLERY_COBWEB_DRAPES.filmFull, GALLERY_COBWEB_DRAPES.highSheetV) },
      uSeen: {
        value: new THREE.Vector4(
          GALLERY_COBWEB_DRAPES.glintPx,
          GALLERY_COBWEB_DRAPES.glowPx,
          GALLERY_COBWEB_DRAPES.glowShare,
          GALLERY_COBWEB_DRAPES.threadFull,
        ),
      },
    },
  });
  const webs = new THREE.Mesh(webGeo, webMat);
  webs.name = 'gallery_cobweb_drapes';
  webs.renderOrder = 6;
  webs.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'cobweb_drapes', state: 'in work' };
  group.add(webs);

  // the far void: a black curtain that closes only from far off, so nothing unfogged shows as a line in the dark;
  // the air (fans, motes, sand) is drawn after it and stays
  // the cloth and its colour are the made model's and map's (void_curtain.glb, maps/void_curtain_albedo.png, made in
  // Blender by pipeline/blender/gallery_hall/make_void_curtain.py; none handed in: nothing hangs)
  const madeCurtain = made.curtain;
  const curtainMat = new THREE.ShaderMaterial({
    vertexShader: AIR_VERT,
    uniforms: { uMap: { value: madeCurtain?.map ?? null } },
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        float a = smoothstep( ${P.voidCurtainFromM.toFixed(2)}, ${P.voidCurtainToM.toFixed(2)}, vDepth );
        if ( a < 0.002 ) discard;
        // the map holds the scene's own background (0x020203), so the curtain cannot be told from the dark
        gl_FragColor = vec4( texture2D( uMap, vUv ).rgb, a );
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const curtainGeo = madeCurtain?.geometry ?? new THREE.BufferGeometry();
  const curtain = new THREE.Mesh(curtainGeo, curtainMat);
  curtain.name = 'gallery_void_curtain';
  if (madeCurtain) curtain.position.copy(madeCurtain.position);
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
    curtain.visible = s >= 1;
  };
  update(0, 0);
  return {
    group,
    triangles: (P.mistCards + P.mistPuffs + bankZ.length + 2) * 2 + webTriangles,
    mistCards: P.mistCards,
    mistPuffs: P.mistPuffs,
    webSheets: GALLERY_COBWEB_DRAPES.sheets,
    lowDrapes: GALLERY_COBWEB_DRAPES.lowDrapes,
    update,
    dispose: () => {
      moundDustGone = true;
      moundDustMap.value?.dispose();
      moundDustMap.value = null;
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

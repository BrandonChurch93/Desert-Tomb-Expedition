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
  poolSigmaM: 1.35,
  poolInsetShare: 0.7,
  /** Gain on the baked firelight between pools and at a pool's middle. */
  // round 25A: the floor's sheets of d069bfee are about twice as bright on the floor as the ones before them
  // round 28A: LOOK's front floor is dark (bottom quarter L* 31.5, ours 39.4 on the floor's 7433fd53): less of the
  // sheets' light between the pools and at their middles
  // round 32A: on the floor's e3995786 (darker paving: mid strip 47.0 against LOOK's 52.1) 0.265 -> 0.295, 0.59 -> 0.66
  poolLow: 0.295,
  // round 30A: 0.5 -> 0.57 (the lead: 3.8 L* missing on the paving near the fires is the fires' light on the floor)
  poolHigh: 0.66,
  /** Share of a live light's diffuse (the walker's torch) the floor and sand keep. */
  // round 28A: 0.58 -> 0.4 (the carried torch alone lifted the bottom quarter 2.9 L* and 4.4 C*: part A's table)
  floorLiveDiffuseShare: 0.4,
  /** The sand heap's own share of a live light (round 19: measured in the dark state, hands.test). */
  moundLiveShare: 0.35,
  /** Colour over the floor's and the sand's maps: warmer and deeper than the pale stone as painted. */
  // round 22B: keep floor & sand tints neutral-warm so weathered grey-brown limestone and pale sand do not shift dark red-brown
  floorTint: [0.96, 0.89, 0.79] as readonly [number, number, number],
  sandTint: [0.98, 0.91, 0.8] as readonly [number, number, number],
  /** Contact shade round a plinth: darkest share of light kept at the foot, and its reach (m). */
  // round 22B: soft grounded contact shadow (0.60 instead of 0.22 dark gap)
  plinthContactKeep: 0.6,
  plinthContactReachM: 0.26,
  /** Contact shade on a plinth's top round the king's base: half-size of the base (m), keep, reach. */
  kingBaseHalfM: [0.47, 0.4] as readonly [number, number],
  kingContactKeep: 0.25,
  kingContactReachM: 0.22,
  /** How far a king stands from its plinth's middle toward the wall (m). */
  kingInsetM: 0.3,
  /** Foreground: share of the floor's light left nearest the entrance, and the z span over which it comes back. */
  // round 28A: 0.42 -> 0.39; round 32A: 0.52 on the floor's e3995786, whose paving is darker (front strip 31.2 against LOOK's 36.1)
  // round 33A (the lead: LOOK is not dark at the front; the dark front in our stills was this darkening): taken out
  foreKeep: 1.0,
  /** Round 23A: the glow of a burning torch on the rim of its own bowl (linear, added). */
  // round 28A: 0.5 -> 0.3, on the rim only: LOOK's holder reads dark against its lit shaft
  bowlGlow: 0.3,
  foreFromZ: -71.0,
  foreToZ: -77.6,
  /** Upper shade: share of light left on the ceiling, beams, wall tops and capitals, and the heights it fades over. */
  upperKeep: 0.82,
  upperFromY: 0.3,
  upperToY: 2.9,
  /** Falloff with depth high in the hall: the star ceiling and the upper walls, beams and capitals keep their light
   *  nearest the entrance and lose it towards the dark end (world z from, to); below upperFromY nothing changes. */
  upperDepthFromZ: -75.5,
  upperDepthToZ: -89.5,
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
  // round 33A: 0.55 -> 0.9 (the frame's top middle read 8.0, and 8.9 at 0.7, against LOOK's 11.9)
  ceilingBounce: 0.9,
  ceilingBounceZ: -77.0,
  ceilingBounceSpreadM: 5.4,
  /** Foreground fill between the Bay 1 kings: place, strength (the torches' unit), reach (m). */
  foreFillAt: [0, -0.2, -73.4] as readonly [number, number, number],
  foreFillStrength: 0,
  foreFillReachM: 9.0,
  /** Side fills: the bays' firelight thrown back on the near floor, plinth fronts and columns left and right. */
  sideFillAt: [3.3, -2.5, -72.6] as readonly [number, number, number],
  sideFillStrength: 0,
  sideFillReachM: 7.5,
  /** The right side fill's share of the left's (the right mid cell measured too bright and too warm in both views). */
  sideFillRightShare: 0.8,
  /** Low amber glow on the nearest flagstones, just short of the frame's foot: place, strength, reach (m). */
  footGlowAt: [0, -2.6, -74.7] as readonly [number, number, number],
  footGlowStrength: 0,
  footGlowReachM: 5.4,
  /**
   * Round 22A: what the lit floor of the far bays throws back up onto the kings' shaded sides. One cone per side from
   * low in the aisle, aimed up at the kings of Bays 3 and 4; the cone clears the floor, so no pool is laid on it.
   */
  farBounceAt: [0.9, -2.75, -83.8] as readonly [number, number, number],
  farBounceAim: [3.75, -0.7, -84.1] as readonly [number, number, number],
  farBounceStrength: 0,
  farBounceReachM: 10.0,
  farBounceAngle: 0.5,
  /** The hot streak down a lit torch's own pillar: strength, how tight across the shaft, the height it is hottest at. */
  pillarStreakStrength: 0.42,
  pillarStreakTight: 9.0,
  pillarStreakY: -0.9,
  /** Round 24A: the warm pool a fire lays on its own shaft beside it: how much it lifts the shaft's own light at its heart. */
  pillarPoolGain: 1.1,
  /** Round 26A: a shaft's side turned from its own fire keeps this share of its light (the fire lights the side beside it). */
  pillarShadedShare: 0.26,
  /** Round 27A: the broad warm wash a fire lays on its own shaft all round (most on the side that faces it), as a
   *  share of the shaft's own colour: it keeps firelight on the far shafts, where the lamps' own reach thins. */
  pillarWashGain: 3.2,
  /** Round 33A: the fires' light on a pillar's upper painted bands and flaring top, as a share of the paint's own colour. */
  capitalFireGain: 0.4,
  /** King 2's torso: where bright light is pressed down, the radius (m) and how hard. */
  king2ClampAt: [-3.85, -1.3, -78.9] as readonly [number, number, number],
  king2ClampRadiusM: 1.25,
  king2ClampKnee: 1.25,
  /** The sand stream under the crack: share of the grains in it and its radius (m). */
  sandStreamShare: 0.8,
  // round 33A: 0.22 -> 0.09 (the grains keep to the line of the fall: a line, not a cloud of sparkles)
  sandStreamRadiusM: 0.09,
  /** The far void's curtain: where it hangs (z) and the distances over which it closes (m from the eye). */
  voidCurtainZ: -96.0,
  voidCurtainFromM: 16.0,
  voidCurtainToM: 24.0,
  /** Cobwebs: thread colour in full firelight, and the share of it left with one torch lit (none lit: none). */
  // round 22A: the strips of thread by the capitals stay a faint ground under the hung webs (they drew as pale straight streaks)
  cobwebColor: [0.16, 0.145, 0.12] as readonly [number, number, number],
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
  /** centre x, centre z, half x, half z of each king's base on its plinth's top (16): measured where a king is seated. */
  uPoolKingBox: { value: THREE.Vector4[] };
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
  KING_FIRES.value = torch.slice(0, 16);
  const boxes: THREE.Vector4[] = [];
  for (let i = 0; i < 16; i++) {
    const p = plinths[i];
    // an unused slot lies far off, so it shades nothing
    boxes.push(p ? new THREE.Vector4(p.x, p.z, p.halfX, p.halfZ) : new THREE.Vector4(0, 1e6, 0.1, 0.1));
  }
  return {
    uBounce: { value: 0 },
    uPoolTorch: { value: KING_FIRES.value },
    uPoolShape: { value: new THREE.Vector4(P.poolSigmaM, P.poolLow, P.poolHigh, P.floorLiveDiffuseShare) },
    uPoolPlinth: { value: boxes },
    uPoolContact: {
      value: new THREE.Vector4(P.plinthContactKeep, P.plinthContactReachM, P.kingContactKeep, P.kingContactReachM),
    },
    uPoolKing: { value: new THREE.Vector4(P.kingBaseHalfM[0], P.kingBaseHalfM[1], P.plinthTopY, P.kingInsetM) },
    // until a king's own base is measured, the shade under it is a guess: the stated base, set in toward the wall
    uPoolKingBox: {
      value: boxes.map((b) => new THREE.Vector4(b.x + Math.sign(b.x) * P.kingInsetM, b.y, P.kingBaseHalfM[0], P.kingBaseHalfM[1])),
    },
  };
}

/**
 * Fits the contact shade on a plinth's top to the base of the king that stands on it: `footprint` is the king's foot
 * as measured from its mesh (x0, x1, z0, z1, see seatKingOnPlinth). Returns the index of the plinth, or -1 if none
 * lies under it.
 */
export function setGalleryKingFootprint(
  uniforms: GalleryPolishUniforms,
  footprint: readonly [number, number, number, number],
): number {
  const cx = (footprint[0] + footprint[1]) / 2;
  const cz = (footprint[2] + footprint[3]) / 2;
  const plinths = uniforms.uPoolPlinth.value;
  for (let i = 0; i < plinths.length; i++) {
    const p = plinths[i]!;
    if (Math.abs(cx - p.x) > p.z || Math.abs(cz - p.y) > p.w) continue;
    uniforms.uPoolKingBox.value[i]!.set(cx, cz, (footprint[1] - footprint[0]) / 2, (footprint[3] - footprint[2]) / 2);
    return i;
  }
  return -1;
}

/** Marks which torches burn; an unlit torch has no pool. */
export function setGalleryPolishLit(
  uniforms: GalleryPolishUniforms,
  litFlags: readonly boolean[],
  fade?: readonly number[],
): void {
  // round 26A: a fire's pool stands by its share at its distance from the eye (fire/fade.ts)
  let burning = 0;
  GALLERY_TORCHES.forEach((t, i) => {
    const share = litFlags[t.index] ? (fade?.[t.index] ?? 1) : 0;
    burning += share;
    const v = uniforms.uPoolTorch.value[i];
    if (v) v.z = share;
  });
  uniforms.uBounce.value = Math.min(1, burning / 6);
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
    shader.uniforms.uPoolKingBox = uniforms.uPoolKingBox;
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
        // round 28A (the lead: LOOK's foreground is dark and nearly neutral, warm only where a fire's light falls):
        // out of the fires' pools the floor's light is what the hall throws back, cool and low; it keeps its fire
        // colour inside a pool. No light is added: the sheets' own light, its colour held towards a cool grey.
        float galleryWarm = mix( 0.36, 1.0, smoothstep( 0.02, 0.5, galleryPool ) );
        galleryLight = mix( dot( galleryLight, vec3( 0.3, 0.5, 0.2 ) ) * vec3( 0.8, 0.93, 1.12 ), galleryLight, galleryWarm );
        float galleryContact = 1.0;
        for ( int i = 0; i < 16; i ++ ) {
          vec2 gq = abs( vGalleryPoolPos.xz - uPoolPlinth[ i ].xy ) - uPoolPlinth[ i ].zw;
          float gd = length( max( gq, 0.0 ) );
          galleryContact = min( galleryContact, mix( uPoolContact.x, 1.0, 1.0 - exp( - gd / uPoolContact.y ) ) );
        }
        float galleryForeBaked = mix( ${GALLERY_POLISH.foreKeep.toFixed(3)}, 1.0, smoothstep( ${(-GALLERY_POLISH.foreFromZ).toFixed(3)}, ${(-GALLERY_POLISH.foreToZ).toFixed(3)}, - vGalleryPoolPos.z ) );
        // round 19: the front corners of the floor fall to shadow, out of the fires' and the carried torch's reach
        float galleryCorner = mix( 1.0, vGalleryPoolPos.x < 0.0 ? 1.85 : 1.75, smoothstep( 2.0, 4.0, abs( vGalleryPoolPos.x ) ) * ( 1.0 - smoothstep( 72.6, 76.4, - vGalleryPoolPos.z ) ) );
        float galleryFore = galleryForeBaked * galleryCorner;
        // round 30A (the lead: the frame's chroma over LOOK's, the front corners over): the side sand by the entrance
        // keeps less of its orange (LOOK's front corners 61,39,22 and 49,31,17; ours 80,35,9 and 77,34,9)
        float gallerySide = smoothstep( 1.9, 3.0, abs( vGalleryPoolPos.x ) ) * ( 1.0 - smoothstep( 76.0, 79.0, - vGalleryPoolPos.z ) );
        // round 20: the lights that stand at the front (the carried torch, the fires' light thrown back) reach the
        // front floor whole; only the baked firelight is held back towards the entrance
        // (past the first bay the floor takes the fires' live light at the old, lower share: the pools there are baked)
        // and towards the walls (the side sand and the corners keep near the old share)
        // round 30A (the lead's ruling: the trial of the lower share ends; in hands.test the floor from 4 m on read
        // 10.5 where it had read 17.3): past the first bay the floor keeps a live light at the share it had before
        // the trial and more (on the floor's 94e122e1 the paving takes less of it at 3 and 4 m than the paving before
        // it: 0.62 gave 13.8 at 4 m); only the look frame's first bay and its side sand keep the lower shares
        // round 31A (the lead's note of 12:20: the floor near the player's feet): past the first bay the floor shows a
        // live light at 1.5 of its measure (0.9 before): in hands.test the floor at 3 m read 32 and reads 42 (LOOK's
        // paving near its camera 43.3); the look frame's mid strip rose 0.5. The carried light itself stays 16 cd
        float galleryLiveSide = 0.8 * smoothstep( 1.5, 2.9, abs( vGalleryPoolPos.x ) );
        float galleryLive = mix( mix( uPoolShape.w, 0.36, galleryLiveSide ), 1.5, smoothstep( 73.6, 79.6, - vGalleryPoolPos.z ) ) * galleryContact * galleryCorner;
        // round 20: past the lit bays the floor falls away towards the dark end
        galleryGround *= galleryContact * galleryFore * mix( 1.0, 0.5, smoothstep( 77.5, 83.0, - vGalleryPoolPos.z ) );`;
    const plinthBlock = `
        float galleryGround = 1.0;
        float galleryTop = smoothstep( uPoolKing.z - 0.03, uPoolKing.z - 0.005, vGalleryPoolPos.y );
        float galleryNear = 1e6;
        for ( int i = 0; i < 16; i ++ ) {
          vec2 gq = abs( vGalleryPoolPos.xz - uPoolKingBox[ i ].xy ) - uPoolKingBox[ i ].zw;
          galleryNear = min( galleryNear, length( max( gq, 0.0 ) ) );
        }
        galleryGround = mix( 1.0, mix( uPoolContact.z, 1.0, 1.0 - exp( - galleryNear / uPoolContact.w ) ), galleryTop );
        float galleryFore = 1.0;
        // round 25A: a plinth keeps a third of a live light (the carried torch at 16 candela) and half of the new sheets' light
        // round 29A: the first plinth on the left keeps more (its aisle face: LOOK's L* 15.5, ours 9.4)
        float galleryFirstLeft = step( vGalleryPoolPos.x, 0.0 ) * smoothstep( -76.6, -76.2, vGalleryPoolPos.z );
        // round 30A: on the floor's e60ccaa1 the plinths' stone is dark (left 3.5, right 9.3 against LOOK's 15.5, 19.6): three times the share
        // round 31A: on the floor's 9c8d664a the plinths' stone is darker again (left 5.7, right 11.2): the share is doubled
        // (on the floor's 923e1953 the plinths are a lighter grey: left 24.3, right 27.5 at the doubled share; halved again)
        float galleryRightK = mix( 1.0, 1.67, step( 0.0, vGalleryPoolPos.x ) );
        // round 33A: on the floor's f9fe83d0 the left plinth reads 24.7 against LOOK's 15.5: 3.6 -> 2.3
        float galleryLive = galleryGround * 0.47 * galleryRightK * mix( 1.0, 2.3, galleryFirstLeft );
        galleryGround *= 0.46 * galleryRightK * mix( 1.0, 2.3, galleryFirstLeft );
        // round 30A (the front corners over LOOK's): the tops of the two plinths by the entrance, and their faces towards it, keep less
        float galleryFaceZ = smoothstep( 0.3, 0.8, inverseTransformDirection( normal, viewMatrix ).z );
        // round 32A (the dark: LOOK's front left plinth stands black towards the eye, L* 3 to 6; ours 18 to 24)
        float galleryFirstTop = mix( 1.0, 0.72, galleryTop * smoothstep( -76.6, -76.2, vGalleryPoolPos.z ) ) * mix( 1.0, vGalleryPoolPos.x < 0.0 ? 0.12 : 0.42, galleryFaceZ * smoothstep( -76.6, -76.2, vGalleryPoolPos.z ) );
        // round 32A (the lead: the plinths' tops take no light, where LOOK's are lit from above; LOOK's plinths past
        // the first pair stand a light grey in the fires' light): the tops keep more, and the plinths past the first pair too
        galleryFirstTop *= mix( 1.0, 1.7, galleryTop ) * mix( 1.0, 2.3, smoothstep( 76.4, 77.4, - vGalleryPoolPos.z ) );
        galleryLive *= galleryFirstTop;
        galleryGround *= galleryFirstTop;
        float gallerySide = 0.0;`;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGalleryPoolPos;
        uniform vec3 uPoolTorch[ 16 ];
        uniform vec4 uPoolShape;
        uniform vec4 uPoolPlinth[ 16 ];
        uniform vec4 uPoolContact;
        uniform vec4 uPoolKing;
        uniform vec4 uPoolKingBox[ 16 ];`,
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
        reflectedLight.indirectSpecular *= galleryFore;
        reflectedLight.directDiffuse = mix( reflectedLight.directDiffuse, dot( reflectedLight.directDiffuse, vec3( 0.3, 0.6, 0.1 ) ) * vec3( 1.2, 1.0, 0.72 ), 0.6 * gallerySide );
        reflectedLight.indirectDiffuse = mix( reflectedLight.indirectDiffuse, dot( reflectedLight.indirectDiffuse, vec3( 0.3, 0.6, 0.1 ) ) * vec3( 1.2, 1.0, 0.72 ), 0.6 * gallerySide );`,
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
  const sand = new THREE.Points(sandGeo, sandMat);
  sand.name = 'gallery_ceiling_opening_sand';
  sand.renderOrder = 9;
  sand.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'ceiling_opening_sand' };
  group.add(sand);

  // the stream itself: a slim card of streaked light from the crack's middle down onto the cone
  const cone = GALLERY_SAND_CONE.centre;
  const streamTall = origin[1] - (cone[1] + GALLERY_SAND_CONE.height);
  const streamGeo = new THREE.PlaneGeometry(1.8, streamTall);
  const streamMat = new THREE.ShaderMaterial({
    vertexShader: SHAFT_VERT,
    fragmentShader: STREAM_FRAG,
    uniforms: { uTimeS: { value: 0 }, uShare: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const stream = new THREE.Mesh(streamGeo, streamMat);
  stream.name = 'gallery_sand_stream';
  stream.position.set(cone[0], origin[1] - streamTall / 2, cone[2]);
  stream.renderOrder = 8;
  stream.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_stream', state: 'in work' };
  group.add(stream);

  // round 22B: low, softly rounded sand cone with a wide feathered skirt melting into the flagstones
  const moundPts: THREE.Vector2[] = [];
  const moundR = 1.95;
  const moundH = (r: number): number => {
    const rEff = Math.hypot(r, 0.18) - 0.18;
    return 0.36 * Math.exp(-((rEff / 0.88) ** 1.55)) + 0.008 * (1 - r / moundR);
  };
  for (let k = 0; k <= 40; k++) {
    const r = moundR * (1 - k / 40);
    moundPts.push(new THREE.Vector2(r, moundH(r)));
  }
  const moundGeo = new THREE.LatheGeometry(moundPts, 96);
  {
    const mp = moundGeo.getAttribute('position') as THREE.BufferAttribute;
    const rgba = new Float32Array(mp.count * 4);
    for (let i = 0; i < mp.count; i++) {
      const x = mp.getX(i);
      const z = mp.getZ(i);
      const r = Math.hypot(x, z);
      const th = Math.atan2(x, z);
      const rn = Math.min(1, r / moundR);
      const out = 1 + rn * (0.14 * Math.sin(th + 0.7) + 0.08 * Math.sin(3 * th + 2.1) + 0.04 * Math.sin(7 * th + 0.4));
      const ripple = 0.003 * Math.sin(r * 24 + 2.2 * Math.sin(2 * th + 1.0) + 1.2 * Math.sin(5 * th)) * rn * (1.2 - rn);
      mp.setXYZ(i, x * out, mp.getY(i) + ripple, z * out);
      const edge = Math.min(1, Math.max(0, (rn - (0.42 + 0.05 * Math.sin(5 * th + 0.8))) / 0.56));
      const fade = 1 - edge * edge * (3 - 2 * edge);
      // lighter sand tone rising toward the cone's apex under the stream
      const lift = 0.88 + 0.28 * Math.min(1, mp.getY(i) / 0.72);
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
    color: new THREE.Color(0.95, 0.79, 0.51),
    emissive: new THREE.Color(0.9, 0.5, 0.16),
    emissiveIntensity: 0,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  // round 19: the heap is sand on the floor and takes of a live light (the carried torch, the wall fires' lamps,
  // the fills) the share the floor round it takes; left at the whole of it, the heap and its soft skirt stood
  // bright in the dark hall, as if lit from within, with the floor round them black
  moundMat.customProgramCacheKey = () => 'gallery_mound_live_share';
  moundMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      reflectedLight.directDiffuse *= ${GALLERY_POLISH.moundLiveShare.toFixed(3)};
      reflectedLight.directSpecular *= ${GALLERY_POLISH.moundLiveShare.toFixed(3)};`,
    );
  };
  const mound = new THREE.Mesh(moundGeo, moundMat);
  mound.name = 'gallery_sand_mound';
  mound.position.set(cone[0], -3.5, cone[2]);
  mound.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'sand_mound', state: 'in work' };
  group.add(mound);
  // a depth-only shape inside the cone so the architecture's sand mesh does not show through
  const coreR = 0.96;
  const corePts: THREE.Vector2[] = [new THREE.Vector2(coreR, -0.02)];
  for (let k = 0; k <= 26; k++) {
    const r = coreR * (1 - k / 26);
    corePts.push(new THREE.Vector2(r, moundH(r) - 0.016));
  }
  const coreGeo = new THREE.LatheGeometry(corePts, 96);
  {
    const cp = coreGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i);
      const z = cp.getZ(i);
      const th = Math.atan2(x, z);
      const rn = Math.min(1, Math.hypot(x, z) / moundR);
      const out = 1 + rn * (0.14 * Math.sin(th + 0.7) + 0.08 * Math.sin(3 * th + 2.1) + 0.04 * Math.sin(7 * th + 0.4));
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
    sandMat.uniforms.uShare.value = s * 0.11;
    streamMat.uniforms.uTimeS.value = timeS;
    streamMat.uniforms.uShare.value = s * 0.6;
    // the heap glows a little from the lit dust falling behind it
    moundMat.emissiveIntensity = 0.06 * s;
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
  declare = '',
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
      .replace('#include <common>', `#include <common>\nvarying vec3 ${varying};\nuniform float uBounce;\n${declare}`)
      .replace('#include <opaque_fragment>', `${fragment}\n#include <opaque_fragment>`);
  };
  material.needsUpdate = true;
}

/**
 * Round 31A (the lead: heavy white garlands from capital to capital, where LOOK's webs are thin grey threads that
 * catch light only near a fire): the architecture's webs keep a thin grey of their own and take a fire's warmth only
 * within a few paces of one that burns; far from every fire they are thinner too.
 */
export function applyGalleryWebThread(material: THREE.MeshBasicMaterial, uniforms: GalleryPolishUniforms): void {
  wrapWorldPos(
    material as unknown as THREE.MeshStandardMaterial,
    'webthread',
    'vGalleryWeb',
    `{
      float gwNear = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec3 gwd = vGalleryWeb - vec3( uUpTorch[ i ].x / ${GALLERY_POLISH.poolInsetShare.toFixed(3)}, -0.85, uUpTorch[ i ].y );
        gwNear = max( gwNear, uUpTorch[ i ].z / ( 1.0 + dot( gwd, gwd ) / 0.8 ) );
      }
      gwNear = min( gwNear, 1.0 );
      outgoingLight *= ( 0.08 + 1.4 * gwNear ) * mix( vec3( 1.0 ), vec3( 1.25, 0.95, 0.6 ), gwNear );
      diffuseColor.a *= 0.18 + 0.8 * gwNear;
    }`,
    { uBounce: { value: 0 }, uUpTorch: uniforms.uPoolTorch },
    'uniform vec3 uUpTorch[ 16 ];',
  );
}

/** Softens the light high in the hall (beams, wall tops, capitals): the firelight stays low, round the torches. */
export function applyGalleryUpperShade(
  material: THREE.MeshStandardMaterial,
  uniforms?: GalleryPolishUniforms,
  soffit = false,
): void {
  const P = GALLERY_POLISH;
  wrapWorldPos(
    material,
    soffit ? 'uppersoffit' : 'upper',
    'vGalleryUp',
    `{
      float guUp = smoothstep( ${P.upperFromY.toFixed(3)}, ${P.upperToY.toFixed(3)}, vGalleryUp.y );
      float guDeep = smoothstep( ${P.upperDepthToZ.toFixed(3)}, ${P.upperDepthFromZ.toFixed(3)}, vGalleryUp.z );
      // round 19: no flat lid: up there the light stands over the fires that burn and thins between them
      float guPool = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec2 gud = ( vGalleryUp.xz - uUpTorch[ i ].xy ) * vec2( 0.55, 1.0 );
        guPool += uUpTorch[ i ].z * exp( - dot( gud, gud ) / 1.4 );
      }
      // round 20: warm ochre over each fire that burns, falling to dark between the fires
      guPool = min( guPool, 1.0 );
      // round 25A: the side walls take the light of the fires that burn on their own side, strongest abreast of a
      // fire (the newest sheets leave the murals near black: mural 3.7, dado 9.3, lower wall 4.8 against LOOK's
      // 29.5, 26.1, 21.9 on the left, the same with this file's multipliers off)
      float guWallPool = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        float guWz = vGalleryUp.z - uUpTorch[ i ].y;
        guWallPool += uUpTorch[ i ].z * step( 0.0, uUpTorch[ i ].x * vGalleryUp.x ) * exp( - guWz * guWz / 8.0 );
      }
      // LOOK's left wall stands in the fires' light (mural 29.5, dado 26.1, lower wall 21.9) and its right wall in
      // shade (8.8, 25.3, 6.4): the amounts are fitted to those six boxes, the mural above the dado taking more
      float guWallHigh = smoothstep( - 1.9, - 1.75, vGalleryUp.y );
      // round 30A: on the floor's e60ccaa1 the murals are repainted and read without this: the left wall's share comes
      // down (3.8 and 2.5 -> none: the frame's left edge read 22.7 with it and 15.6 at a tenth of it, against LOOK's 7.6)
      float guWallAmt = vGalleryUp.x < 0.0 ? 0.0 : mix( 1.4, 0.0, guWallHigh );
      outgoingLight *= 1.0 + guWallAmt * smoothstep( 4.36, 4.4, abs( vGalleryUp.x ) ) * min( guWallPool, 1.0 );
      // round 30A, the lead's note of 11:07 (the wall fields at the frame's edges bright; with no spill of mine the
      // left one still read 12.4 against LOOK's 6.9): the left wall by the entrance, where the frame's edge sees it,
      // is held down; behind the first shaft in frame nothing is held
      outgoingLight *= 1.0 - 0.0 * step( vGalleryUp.x, 0.0 ) * smoothstep( 4.36, 4.4, abs( vGalleryUp.x ) ) * smoothstep( -77.5, -76.0, vGalleryUp.z );
      // the beams' undersides (the side ceilings) take the whole of it: ochre over a fire, dark between fires
      ${soffit ? 'guUp = max( guUp, smoothstep( 1.7, 1.95, vGalleryUp.y ) );' : ''}
      // round 20: the walls and shafts nearest the entrance stand out of the fires' reach: darker towards it
      float guEntr = smoothstep( -77.0, -74.0, vGalleryUp.z );
      // round 28A: the upper side walls by the entrance stand dark (LOOK's upper left wall L* 7.8, ours 15.4)
      outgoingLight *= mix( 1.0, 0.75, smoothstep( 4.36, 4.4, abs( vGalleryUp.x ) ) * guEntr * smoothstep( -0.6, 0.9, vGalleryUp.y ) );
      // (low on them only: their tops by the entrance stand in the carried light, as in the keys)
      ${soffit ? '' : 'outgoingLight *= mix( 1.0, 0.6, guEntr * ( 1.0 - smoothstep( -0.6, 0.9, vGalleryUp.y ) ) );'}
      // round 33A: the soffits' shares follow the floor's beam paint, which changed three times in the round: 3.4 /
      // 4.15 read L* 46.7, 50.2 on its 41413412 (LOOK 24.8, 24.1); 0.84 / 0.64 read 24.5, 24.6 on 5ef18d47 and 20.2,
      // 19.1 on 5bbd016a; 1.21 / 0.96 read 13.0, 11.9 on f66a0ba8, whose beam albedo's red is a quarter of before
      // (linear mean 0.048 -> 0.011): now 3.2 / 2.9
      outgoingLight *= mix( vec3( 1.0 ), ${P.upperKeep.toFixed(3)} * guDeep * ( ${soffit ? '( 1.9 + 0.1 * guEntr + 0.8 ) * ( vGalleryUp.x < 0.0 ? 3.2 : 2.9 )' : '0.14 + 0.9 * guEntr + 1.3'} * guPool ) * ${soffit ? 'mix( vec3( 1.0 ), vec3( 1.08, 0.9, 0.6 ), 0.9 * guPool )' : 'mix( vec3( 1.0 ), vec3( 1.08, 0.9, 0.6 ), 0.7 * guPool )'}, guUp );
      // round 28A (the lead: LOOK has cool navy in the shadows and on the walls): a side wall out of its own fires'
      // light keeps what the hall throws back, a cool grey-blue; abreast of a fire it keeps the fire's colour
      ${soffit ? '' : `{
        float guCool = smoothstep( 4.36, 4.4, abs( vGalleryUp.x ) ) * ( 1.0 - 0.8 * min( guWallPool, 1.0 ) );
        float guLum = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) );
        outgoingLight = mix( outgoingLight, guLum * vec3( 0.72, 0.86, 1.4 ), 0.1 * guCool );
      }`}
    }`,
    { uBounce: { value: 0 }, uUpTorch: uniforms ? uniforms.uPoolTorch : { value: Array.from({ length: 16 }, () => new THREE.Vector3(0, 1e6, 0)) } },
    'uniform vec3 uUpTorch[ 16 ];',
  );
}

/** The torches' warm light thrown up onto the starry ceiling: strongest over the lit bays, none at the far end. */
export function applyGalleryCeilingBounce(material: THREE.MeshStandardMaterial, uniforms: GalleryPolishUniforms): void {
  const P = GALLERY_POLISH;
  wrapWorldPos(
    material,
    'ceilbounce',
    'vGalleryCeil',
    `outgoingLight += diffuseColor.rgb * vec3( 0.9, 0.84, 0.76 ) * ( uBounce * ${P.ceilingBounce.toFixed(3)} * ( exp( - pow( max( 0.0, ( ${P.ceilingBounceZ.toFixed(3)} ) - vGalleryCeil.z ) / ${P.ceilingBounceSpreadM.toFixed(3)}, 2.0 ) ) + 0.55 * exp( - ( pow( vGalleryCeil.x - ( ${GALLERY_SAND_CONE.centre[0].toFixed(3)} ), 2.0 ) + pow( vGalleryCeil.z - ( ${GALLERY_SAND_CONE.centre[2].toFixed(3)} ), 2.0 ) ) / 5.5 ) ) );
    {
      float gcDeep = smoothstep( ${P.upperDepthToZ.toFixed(3)}, ${P.upperDepthFromZ.toFixed(3)}, vGalleryCeil.z );
      outgoingLight *= gcDeep;
      // round 20: the side ceilings under the beams: warm ochre over each fire that burns, dark between the fires
      float gcSide = smoothstep( 1.9, 2.3, abs( vGalleryCeil.x ) );
      float gcPool = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec2 gcd = ( vGalleryCeil.xz - uUpTorch[ i ].xy ) * vec2( 0.55, 1.0 );
        gcPool += uUpTorch[ i ].z * exp( - dot( gcd, gcd ) / 2.6 );
      }
      gcPool = min( gcPool, 1.0 );
      // round 28A: LOOK's soffit bands are dark; a dim ochre over a fire only
      outgoingLight *= mix( vec3( 1.0 ), ( 0.95 + 0.85 * gcPool ) * vec3( 1.0, 0.8, 0.5 ), gcSide );
      // round 22A: the starry band down the middle is a dark navy with dim stars, not a bright blue with crisp ones
      float gcL = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) );
      // (and it fades to black down the hall sooner than the stone beside it)
      // round 26A (the lead's note of 04:32): the ground between the stars a dim navy near grey, as LOOK's; the stars
      // keep their own gold (their colour is not taken out, only held under the fires); one gentle fall down the hall
      float gcStar = smoothstep( 0.07, 0.3, gcL );
      vec3 gcNavy = mix( mix( vec3( gcL ), outgoingLight, 0.2 ) * vec3( 1.0, 0.92, 0.94 ) * 1.95, outgoingLight * vec3( 0.45, 0.26, 0.12 ), gcStar ) * ( 0.3 + 0.7 * smoothstep( -89.0, -76.0, vGalleryCeil.z ) );
      outgoingLight = mix( gcNavy, outgoingLight, gcSide );
      // round 31A: LOOK's ceiling is darker left of the middle than right of it (16.2 against 19.4; ours 18.9, 19.3)
      outgoingLight *= 1.0 - 0.2 * ( 1.0 - smoothstep( -1.0, 0.0, vGalleryCeil.x ) );
    }`,
    { uBounce: uniforms.uBounce, uUpTorch: uniforms.uPoolTorch },
    'uniform vec3 uUpTorch[ 16 ];',
  );
}

/**
 * The hot streak a fire lays down the gold shaft of its own pillar (round 20): the flame mirrored in the round
 * shaft, which squeezes it to a thin upright band. Worked out from the flame's place, the eye and the shaft's own
 * round (no picture, no light of its own): only where a torch burns, only on the gold.
 */
export function applyGalleryPillarStreak(material: THREE.MeshStandardMaterial): void {
  const P = GALLERY_POLISH;
  // rides on applyGalleryUpperShade, which ran on this material first: its world place and its lit torches
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.customProgramCacheKey = () => `${prevKey}_pillarstreak`;
  material.onBeforeCompile = (shader, renderer) => {
    prev.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
      float gpsSide = sign( vGalleryUp.x );
      float gpsZp = mod( vGalleryUp.z + 73.85 + 1.75, 3.5 ) - 1.75;
      vec2 gpsN = normalize( vec2( vGalleryUp.x - gpsSide * 3.95, gpsZp ) );
      vec2 gpsV = normalize( cameraPosition.xz - vGalleryUp.xz );
      float gpsShaft = smoothstep( 1.25, 0.7, vGalleryUp.y ) * smoothstep( -2.75, -2.3, vGalleryUp.y );
      float gpsSum = 0.0;
      float gpsPool = 0.0;
      float gpsTurned = 0.0;
      float gpsWash = 0.0;
      float gpsOther = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec2 gpsF = vec2( uUpTorch[ i ].x / ${P.poolInsetShare.toFixed(3)}, uUpTorch[ i ].y );
        if ( uUpTorch[ i ].z <= 0.0 ) continue;
        vec2 gpsL = normalize( gpsF - vGalleryUp.xz );
        vec3 gpsW = vec3( gpsF.x - vGalleryUp.x, -1.0 - vGalleryUp.y, gpsF.y - vGalleryUp.z );
        if ( gpsF.x * gpsSide < 0.0 || abs( gpsF.y - ( vGalleryUp.z - gpsZp ) ) > 0.5 ) {
          // round 27A: another pillar's fire: it lights the face of this shaft that is turned to it
          gpsOther += uUpTorch[ i ].z * max( dot( gpsN, gpsL ), 0.0 ) / ( 1.0 + dot( gpsW, gpsW ) / 3.0 );
          continue;
        }
        vec2 gpsH = normalize( gpsL + gpsV );
        float gpsDy = vGalleryUp.y - ( ${P.pillarStreakY.toFixed(3)} );
        float gpsFall = exp( - gpsDy * gpsDy / ( gpsDy > 0.0 ? 1.4 : 3.2 ) );
        // round 24A: the fire's warm pool on its own shaft, widest at the flame's height on the side that faces it
        vec3 gpsD = vec3( gpsF.x - vGalleryUp.x, ( -0.75 - vGalleryUp.y ) * 0.55, gpsF.y - vGalleryUp.z );
        gpsPool += uUpTorch[ i ].z * max( dot( gpsN, gpsL ), 0.0 ) / ( 1.0 + dot( gpsD, gpsD ) / 0.22 );
        gpsTurned += uUpTorch[ i ].z * ( 1.0 - smoothstep( -0.1, 0.8, dot( gpsN, normalize( gpsF - vec2( gpsSide * 3.95, vGalleryUp.z - gpsZp ) ) ) ) );
        gpsWash += uUpTorch[ i ].z * pow( 0.5 + 0.5 * dot( gpsN, gpsL ), 1.5 ) / ( 1.0 + dot( gpsW, gpsW ) / 2.5 );
        gpsSum += uUpTorch[ i ].z * pow( max( dot( gpsN, gpsH ), 0.0 ), ${P.pillarStreakTight.toFixed(1)} ) * step( 0.0, dot( gpsN, gpsL ) ) * gpsFall;
      }
      // round 27A: the fire's own broad wash on its shaft, in the shaft's own colour (no light but the fire's)
      // It is a floor, not a sum: where the lamps already light the shaft as much, nothing is added.
      // (a shaft far from every fire, as the first by the entrance, takes none of it)
      gpsOther = max( gpsOther - 0.04, 0.0 );
      gpsWash += 3.0 * gpsOther;
      gpsTurned *= 1.0 - min( 2.5 * gpsOther, 1.0 );
      vec3 gpsWashCol = diffuseColor.rgb * vec3( 1.0, 0.34, 0.08 ) * ( ${P.pillarWashGain.toFixed(3)} * min( gpsWash, 0.85 ) );
      float gpsHave = dot( outgoingLight, vec3( 0.3, 0.6, 0.1 ) );
      float gpsNeed = max( dot( gpsWashCol, vec3( 0.3, 0.6, 0.1 ) ), 0.0001 );
      outgoingLight += gpsWashCol * gpsShaft * clamp( 1.0 - gpsHave / gpsNeed, 0.0, 1.0 );
      outgoingLight *= 1.0 - ${(1 - P.pillarShadedShare).toFixed(3)} * min( gpsTurned, 1.0 ) * gpsShaft;
      outgoingLight *= 1.0 + ${P.pillarPoolGain.toFixed(3)} * min( gpsPool, 1.0 ) * gpsShaft;
      outgoingLight += vec3( 1.0, 0.5, 0.12 ) * ( ${P.pillarStreakStrength.toFixed(3)} * gpsSum * gpsShaft * metalnessFactor );
      // gold under its own fire is deep gold: green and blue are held under the red there (LOOK's lit shaft 209,118,35)
      float gpsDeep = 0.85 * gpsShaft * min( 2.5 * gpsWash, 1.0 );
      outgoingLight.gb = mix( outgoingLight.gb, min( outgoingLight.gb, outgoingLight.r * vec2( 0.27, 0.035 ) ), gpsDeep );
      // (the lead's note of 04:32: no white core. The shaft's brightest gold is held warm: each channel bends over
      // softly below where it would clip, the blue soonest, so the highlight stays gold and never white)
      vec3 gpsCap = vec3( 1.1, 0.76, 0.31 );
      vec3 gpsOver = max( outgoingLight - 0.6 * gpsCap, 0.0 );
      vec3 gpsSoft = min( outgoingLight, 0.6 * gpsCap ) + 0.4 * gpsCap * ( 1.0 - exp( - gpsOver / ( 0.4 * gpsCap ) ) );
      outgoingLight = mix( outgoingLight, gpsSoft, gpsShaft );
      // round 29A (the lead: an even pale yellow over the shaft beside LOOK's bright warm patch by the flame that
      // falls off fast): on a shaft whose own fire burns the light stands by the flame and falls away down the shaft,
      // green and blue sooner than red, so the gold goes from pale yellow by the flame to deep orange a flame's
      // height below it and dark under that (LOOK, first left shaft: L* 89.2 beside the flame, 59.6 below; ours 75.3, 77.5)
      float gpsOwn = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec2 gpsF2 = vec2( uUpTorch[ i ].x / ${P.poolInsetShare.toFixed(3)}, uUpTorch[ i ].y );
        if ( gpsF2.x * gpsSide < 0.0 || abs( gpsF2.y - ( vGalleryUp.z - gpsZp ) ) > 0.5 ) continue;
        gpsOwn = max( gpsOwn, uUpTorch[ i ].z );
      }
      // round 30A (the lead: the lower half burnt orange-red and the upper half pale yellow, like lit plastic, where
      // LOOK's shaft keeps one deep yellow gold from foot to capital with a bright patch by the flame). Read down the
      // first left shaft of LOOK, linear red : green : blue: by the flame 1 : 0.74 : 0.15, above and below it
      // 1 : 0.21 : 0.006 below it and 1 : 0.29 : 0.035 above it, and the red itself about as strong at the foot as halfway up. So on a shaft whose own fire
      // burns the gold's green and blue follow its red at those shares (pale only on the side that faces the flame,
      // between the bowl and the flame's middle), and the red stands highest by the flame, falls towards the capital
      // and holds down to the foot's paint.
      float gpsUpM = max( vGalleryUp.y + 0.2, 0.0 );
      float gpsDnM = max( -1.0 - vGalleryUp.y, 0.0 );
      float gpsRed = max( 1.9 * exp( - gpsUpM * gpsUpM / 0.26 ), 0.5 ) * ( 0.7 + 0.3 * ( 1.0 - smoothstep( 0.0, 0.4, gpsDnM ) ) ) * mix( 0.6, 1.0, smoothstep( -2.5, -2.0, vGalleryUp.y ) );
      // round 31A: the streak's own measure round the shaft: a hot narrow heart on a low wide skirt
      // round 32A (LOOK across its first left shaft at the fire's height, in twelve steps from the wall side to the
      // aisle side, L*: 26 32 20 13 14 25 41 72 67 81 98 90): the streak stands on the side that faces the fire, straight
      // across the aisle, and falls off as one soft skirt to a dark middle
      float gpsStreakD = 1.0 - dot( gpsN, normalize( vec2( - gpsSide, 0.02 ) ) );
      float gpsCore = exp( - gpsStreakD / 0.03 );
      float gpsStreak = 0.3 * gpsCore + 0.7 * exp( - gpsStreakD / 0.13 );
      // (round 31A: the pale patch lies in the streak only, from the flame's tip to a little under the bowl)
      float gpsPatch = ( 0.5 * gpsCore + 0.5 * exp( - gpsStreakD / 0.09 ) ) * ( 1.0 - smoothstep( 0.0, 0.6, max( vGalleryUp.y + 0.3, 0.0 ) ) ) * ( 1.0 - smoothstep( 0.0, 0.5, max( -1.0 - vGalleryUp.y, 0.0 ) ) );
      float gpsOwnK = min( gpsOwn, 1.0 ) * gpsShaft;
      float gpsHighM = smoothstep( -0.9, -0.3, vGalleryUp.y );
      outgoingLight.r *= mix( 1.0, gpsRed, gpsOwnK );
      // (pale yellow only in the streak's heart by the flame, LOOK's 252,221,115; deep gold beside it)
      outgoingLight.gb = mix( outgoingLight.gb, outgoingLight.r * vec2( mix( mix( 0.15, 0.27, gpsHighM ), mix( 0.5, 0.74, gpsCore ), gpsPatch ), mix( mix( 0.006, 0.04, gpsHighM ), mix( 0.07, 0.15, gpsCore ), gpsPatch * gpsPatch ) ), 0.95 * gpsOwnK );
      // round 30A, the lead's note of 11:07 (the shafts glow evenly from side to side, like lit plastic, with no dark
      // reflection; its box at mid shaft read L* 55.9 C 58.7 here against LOOK's 41.3 C 44.9): the fire's light
      // stands as one narrow streak on the side of the shaft that faces the aisle (LOOK's lies 46 degrees round from the eye), and the rest of the round
      // falls dark, most at the fire's height and above
      // round 31A (the lead: a wide flat band, like lit paper): a narrow hot streak, half as bright ten degrees off its
      // middle, on a low wide skirt that falls off softly into the dark gold
      // (one deep gold round the shaft at every height; the side turned from the fire keeps half of it, as LOOK's does)
      // round 32A (the lead: darken the far side; LOOK's dark middle L* 13, ours 23)
      outgoingLight *= mix( 1.0, mix( 0.09, 1.0, gpsStreak ) * mix( 1.0, 2.0, min( gpsTurned, 1.0 ) ), gpsOwnK );
      // the side turned from the fire is polished gold too and gives back the lit hall dimly (LOOK's left third of
      // the shaft L* 36, ours 17)
      // round 32A: the fire's own light does not reach round the shaft as LOOK's bright side does (its aisle-side 40 percent
      // stands at L* 72 to 98 at the fire's height, ours 28 to 56 beside a narrow peak): a deep gold skirt beside the
      // streak, strongest at the fire's height, and a dim rim on the wall side (LOOK's 26 to 32 there)
      outgoingLight += diffuseColor.rgb * ( ( vec3( 1.0, 0.52, 0.14 ) * 0.32 * exp( - pow( - gpsN.x * gpsSide + 0.3, 2.0 ) / 0.12 ) + vec3( 1.0, 0.3, 0.035 ) * 4.3 * exp( - gpsStreakD / 0.13 ) * exp( - pow( vGalleryUp.y + 0.45, 2.0 ) / 0.8 ) ) * gpsOwnK * smoothstep( 0.9, 0.5, vGalleryUp.y ) * smoothstep( -2.1, -1.9, vGalleryUp.y ) );
      // the heart of the streak is hot by the flame and cools up and down the shaft
      outgoingLight *= 1.0 + 1.3 * gpsCore * exp( - pow( vGalleryUp.y + 0.75, 2.0 ) / ( vGalleryUp.y > -0.75 ? 0.9 : 0.2 ) ) * gpsOwnK;
      // (the dark of the round is LOOK's olive gold, not a deeper orange)
      outgoingLight = mix( outgoingLight, dot( outgoingLight, vec3( 0.3, 0.6, 0.1 ) ) * vec3( 1.4, 0.88, 0.34 ), 0.4 * ( 1.0 - gpsStreak ) * gpsOwnK );
      // round 33A (the lead: the hall reads as evenly lit; LOOK has hot bright patches on the pillars beside each fire
      // and deep shade between and above them): on a shaft whose own fire burns the light stands at the fire's height
      // and falls off up the shaft, less down it (LOOK's foot to fire 42.1, ours 40.9)
      {
        float gpsFy = vGalleryUp.y + 0.6;
        float gpsFb = mix( 1.0, 0.6, step( 0.0, gpsFy ) );
        outgoingLight *= mix( 1.0, gpsFb + ( 1.2 - gpsFb ) * exp( - gpsFy * gpsFy / 0.5 ), gpsOwnK );
      }
      // round 33A (the lead: capitals and upper shafts near black, where LOOK's flaring tops are lit from the fires
      // below and show their painted colours; the floor's builder: the streak and the wash end between 0.7 and 1.25 m,
      // where the upper painted band begins, which is so: gpsShaft above). The fires that burn light the upper bands
      // and the flaring tops from below: by each fire's distance and by how the surface is turned to it, in the
      // paint's own colour. No fire burning, no light.
      {
        // (on the floor's 5ef18d47 the flaring tops, from 1.4 m up, are repainted brighter and read L* 30 to 45 against
        // LOOK's 18 to 23, on the second pillars mostly without this light: they are held to half (the first in frame,
        // which stand in the carried light too and read 36, 32, to 0.17) and take an eighth of it; the fires' light
        // counts on the upper bands under them, more on the first pillars in frame, whose bands read 13 to 15 against
        // LOOK's 20)
        float gpsFlare = smoothstep( 1.3, 1.5, vGalleryUp.y );
        outgoingLight *= mix( 1.0, mix( 0.5, 0.17, smoothstep( -80.0, -77.5, vGalleryUp.z ) ), gpsFlare );
        float gpsTopK = smoothstep( 0.5, 1.1, vGalleryUp.y ) * mix( mix( 1.0, 3.2, smoothstep( -80.0, -77.5, vGalleryUp.z ) ), 0.12, gpsFlare );
        vec3 gpsNw3 = inverseTransformDirection( normal, viewMatrix );
        float gpsCapLit = 0.0;
        for ( int i = 0; i < 16; i ++ ) {
          if ( uUpTorch[ i ].z <= 0.0 ) continue;
          vec3 gpsCL = vec3( uUpTorch[ i ].x / ${P.poolInsetShare.toFixed(3)}, -0.75, uUpTorch[ i ].y ) - vGalleryUp;
          float gpsCd = dot( gpsCL, gpsCL );
          gpsCapLit += uUpTorch[ i ].z * pow( 0.4 + 0.6 * max( dot( gpsNw3, gpsCL * inversesqrt( gpsCd ) ), -0.4 ), 1.6 ) / ( 1.0 + gpsCd / 4.0 );
        }
        outgoingLight += diffuseColor.rgb * vec3( 1.0, 0.62, 0.28 ) * ( ${P.capitalFireGain.toFixed(3)} * min( gpsCapLit, 1.2 ) * gpsTopK * mix( 0.25, 1.0, smoothstep( -89.5, -79.0, vGalleryUp.z ) ) );
      }
    }
    #include <opaque_fragment>`,
    );
  };
  material.needsUpdate = true;
}

/**
 * The glow a burning torch lays on its own bowl and holder (round 23A): warm at the rim under the flame, gone a
 * forearm down the cone. Only where that torch burns; no light of its own, nothing on the floor or the stone.
 */
export function applyGalleryBowlGlow(material: THREE.MeshStandardMaterial, uniforms: GalleryPolishUniforms): void {
  const P = GALLERY_POLISH;
  wrapWorldPos(
    material,
    'bowlglow',
    'vGalleryBowl',
    `{
      float gbLit = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec2 gbd = vGalleryBowl.xz - vec2( uBowlTorch[ i ].x / ${P.poolInsetShare.toFixed(3)}, uBowlTorch[ i ].y );
        gbLit += uBowlTorch[ i ].z * step( dot( gbd, gbd ), 0.2 );
      }
      float gbRim = smoothstep( -1.3, -1.08, vGalleryBowl.y ) * ( 1.0 - smoothstep( -0.95, -0.8, vGalleryBowl.y ) );
      // round 28A: the cup and its stem are dark metal: they keep a third of the light that falls on them
      // round 33A (the lead: an iron bowl on its arm, as LOOK's; ours stood a pale brown): dark iron
      outgoingLight *= vec3( 0.2, 0.17, 0.15 );
      // round 29A: the gallery's own bowl is wide and its wall stands in the old cup's baked light: under its rim it
      // is dark iron, and the fire's glow lies on the rim alone
      float gbTop = smoothstep( -1.085, -1.05, vGalleryBowl.y ) * ( 1.0 - smoothstep( -0.95, -0.8, vGalleryBowl.y ) );
      outgoingLight *= mix( 0.22, 1.0, max( gbTop, 1.0 - smoothstep( -1.24, -1.2, vGalleryBowl.y ) ) );
      gbRim = gbTop;
      outgoingLight += vec3( 1.0, 0.42, 0.1 ) * ( ${P.bowlGlow.toFixed(3)} * min( gbLit, 1.0 ) * gbRim * gbRim );
    }`,
    { uBowlTorch: uniforms.uPoolTorch },
    'uniform vec3 uBowlTorch[ 16 ];',
  );
}

/** Presses bright light down on a king's surface near King 2's torso, so its gold keeps its form by the torch. */
/** The fires as the kings' own shader term reads them (x times the pool's inset, z, the share burning): the polish
 *  uniforms' own vectors once those are made; far off and unlit until then. */
const KING_FIRES: { value: THREE.Vector3[] } = { value: Array.from({ length: 16 }, () => new THREE.Vector3(0, 1e6, 0)) };

export function applyGalleryKingClamp(material: THREE.MeshStandardMaterial): void {
  const P = GALLERY_POLISH;
  const c = P.king2ClampAt;
  wrapWorldPos(
    material,
    'king2clamp',
    'vGalleryK2',
    `{
      // round 19: every king that stands between two torches (the second and third of both rows), crown and all
      float gkZ = min( abs( vGalleryK2.z - ( ${c[2].toFixed(3)} ) ), abs( vGalleryK2.z - ( ${(c[2] - 3.5).toFixed(3)} ) ) );
      vec3 gk = vec3( abs( vGalleryK2.x ) - ( ${Math.abs(c[0]).toFixed(3)} ), 0.5 * ( vGalleryK2.y - ( ${c[1].toFixed(3)} ) ), gkZ );
      float gkNear = exp( - dot( gk, gk ) / ( ${P.king2ClampRadiusM.toFixed(3)} * ${P.king2ClampRadiusM.toFixed(3)} ) );
      float gkTop = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
      outgoingLight *= mix( 1.0, 1.0 / ( 1.0 + ${P.king2ClampKnee.toFixed(3)} * gkTop ), gkNear );
      // the highlights held amber: what the flame beside it lights brightest keeps the fire's colour, not a pale yellow
      outgoingLight *= mix( vec3( 1.0 ), vec3( 1.0, 0.74, 0.4 ), gkNear * smoothstep( 0.05, 0.5, gkTop ) );
      // round 29A (the lead: the statue's face and shoulder lit warm, falling off fast): a king between two fires
      // keeps its light at the fires' height and loses it down its body, green and blue sooner than red
      float gkDown = smoothstep( -0.9, -1.9, vGalleryK2.y );
      outgoingLight *= mix( vec3( 1.0 ), mix( vec3( 0.9, 0.66, 0.38 ), vec3( 0.4, 0.2, 0.08 ), gkDown ), smoothstep( 0.05, 0.4, gkNear ) );
      // round 30A (the lead: the first king reads evenly orange; wanted a pool on face and shoulder from the nearest
      // fire, the far side falling to shade). No light is added and no king's file is touched: what a king already
      // shows is kept where its surface faces a fire that burns and held down, towards a dull brown, where it faces
      // away. The fire by the entrance counts for less (LOOK's first kings stand lit from the hall, dark towards
      // the entrance). With no fire burning nothing changes.
      vec3 gkNw = inverseTransformDirection( normal, viewMatrix );
      float gkFacing = 0.0;
      float gkReach = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec3 gkF = vec3( uKingFire[ i ].x / ${P.poolInsetShare.toFixed(3)}, -0.75, uKingFire[ i ].y );
        vec3 gkL = gkF - vGalleryK2;
        float gkW = uKingFire[ i ].z * mix( 1.0, 0.25, smoothstep( -75.5, -74.0, gkF.z ) ) / ( 1.0 + dot( gkL, gkL ) / 3.0 );
        gkFacing += gkW * smoothstep( -0.25, 0.7, dot( gkNw, normalize( gkL ) ) );
        gkReach += gkW;
      }
      gkFacing /= max( gkReach, 0.0001 );
      outgoingLight *= mix( vec3( 1.0 ), mix( vec3( 0.4, 0.32, 0.28 ), vec3( 1.45, 1.32, 1.12 ), gkFacing ), smoothstep( 0.04, 0.3, gkReach ) );
      // round 33A (my finding of round 32A: on four statues the side turned to the wall read lighter than the side
      // turned to the aisle, the reverse of LOOK): the fires burn on the aisle's side of the rows, so a king's side
      // towards the aisle keeps its light and the side towards the wall falls to shade. No light is added from nowhere.
      // (by the surface's turn alone the halves did not part: measured, the wall half still read 3 to 16 L* over the
      // aisle half. So by place too: across a king's breadth the light falls from its aisle edge to its wall edge.)
      float gkAisle = - gkNw.x * sign( vGalleryK2.x );
      float gkWall = smoothstep( -0.3, 0.3, abs( vGalleryK2.x ) - 3.8 );
      outgoingLight *= mix( 1.0, mix( 0.75, 1.1, smoothstep( -0.45, 0.5, gkAisle ) ) * mix( 1.3, 0.3, gkWall ), smoothstep( 0.04, 0.3, gkReach ) );
    }`,
    { uBounce: { value: 0 }, uKingFire: KING_FIRES },
    'uniform vec3 uKingFire[ 16 ];',
  );
}

/** The soft warm fill between the Bay 1 kings (the light the lit bays throw back toward the entrance). */
export function createGalleryForeFill(): { light: THREE.PointLight; update: (share: number) => void } {
  const P = GALLERY_POLISH;
  const light = new THREE.PointLight(0xffc898, 0, P.foreFillReachM, 1.7);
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
  const foot = new THREE.PointLight(0xffd6b4, 0, P.footGlowReachM, 1.7);
  foot.name = 'gallery_foot_amber_glow';
  foot.position.set(P.footGlowAt[0] - P.foreFillAt[0], P.footGlowAt[1] - P.foreFillAt[1], P.footGlowAt[2] - P.foreFillAt[2]);
  foot.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'foot_glow', state: 'in work' };
  light.add(foot);
  const far: THREE.SpotLight[] = [];
  for (const side of [-1, 1] as const) {
    const s = new THREE.SpotLight(0xffb070, 0, P.farBounceReachM, P.farBounceAngle, 0.85, 1.6);
    s.name = side < 0 ? 'gallery_far_floor_bounce_left' : 'gallery_far_floor_bounce_right';
    s.castShadow = false;
    // it starts on the far side of the aisle and crosses it, so its cone reaches the kings from their front
    s.position.set(-side * P.farBounceAt[0] - P.foreFillAt[0], P.farBounceAt[1] - P.foreFillAt[1], P.farBounceAt[2] - P.foreFillAt[2]);
    s.target.position.set(side * P.farBounceAim[0] - P.foreFillAt[0], P.farBounceAim[1] - P.foreFillAt[1], P.farBounceAim[2] - P.foreFillAt[2]);
    s.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'far_floor_bounce', state: 'in work' };
    light.add(s);
    light.add(s.target);
    far.push(s);
  }
  return {
    light,
    update: (share) => {
      const k = Math.min(1, Math.max(0, share));
      light.intensity = P.foreFillStrength * k;
      sides[0].intensity = P.sideFillStrength * k;
      sides[1].intensity = P.sideFillStrength * P.sideFillRightShare * k;
      foot.intensity = P.footGlowStrength * k;
      for (const s of far) s.intensity = P.farBounceStrength * k;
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
  readonly update: (timeS: number, share: number, lit?: readonly boolean[]) => void;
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

const STREAM_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  varying vec2 vUv;
  ${AIR_NOISE}
  void main() {
    // metres off the stream's line (the card is 1.8 m wide); a powdery trickle, never a line
    float off = ( vUv.x - 0.5 ) * 1.8;
    float down = 1.0 - vUv.y;
    float sway = 0.07 * ( gNoise( vec2( down * 4.5 - uTimeS * 0.4, 2.0 ) ) - 0.5 );
    float d = off - sway;
    // round 22B: soft powdery curtain that widens gently toward the foot (no hard thin line)
    float w = mix( 0.11, 0.42, down * down * 0.65 + down * 0.35 );
    float body = exp( - d * d / ( w * w ) );
    // broken into soft drifting strands with gaps, falling
    float strands = smoothstep( 0.35, 0.78, gNoise( vec2( d * 20.0 + 5.0, down * 8.0 - uTimeS * 1.6 ) ) );
    float gaps = smoothstep( 0.28, 0.68, gFbm( vec2( d * 6.0, down * 13.0 - uTimeS * 2.3 ) ) );
    float powder = 0.50 + 0.50 * gFbm( vec2( d * 9.0 + 9.0, down * 24.0 - uTimeS * 3.4 ) );
    // round 22A: fine falling grains, not an upright streak: the even body is thin, the grains in it carry the light
    float grains = smoothstep( 0.7, 0.9, gNoise( vec2( d * 75.0 + 3.0, down * 130.0 - uTimeS * 7.0 ) ) );
    float trickle = body * ( 0.1 + 0.4 * strands * gaps + 0.9 * grains * ( 0.4 + 0.6 * gaps ) ) * powder * 0.27 + exp( - d * d / ( 9.0 * w * w ) ) * 0.045 * powder;
    // wide dusty bloom fanning out low down where it meets the low cone
    float low = smoothstep( 0.55, 1.0, down );
    float fw = 0.28 + 1.05 * low * low;
    float fan = exp( - off * off / ( fw * fw ) ) * low * ( 0.35 + 0.65 * gFbm( vec2( off * 2.8 + uTimeS * 0.03, down * 22.0 - uTimeS * 0.2 ) ) ) * 0.26;
    float ends = smoothstep( 0.0, 0.05, down ) * smoothstep( 1.0, 0.985, down ) * ( 1.0 - smoothstep( 0.3, 0.92, abs( vUv.x - 0.5 ) * 2.0 ) );
    // round 33A (the lead: LOOK shows a thin bright line of falling sand from the crack down to the mound; ours
    // shows sparkles): one thin thread of sand down the stream's middle, a thumb wide, never ruled: it wavers with
    // the stream, thins and thickens as it falls, and frays where it meets the mound
    float coreW = mix( 0.014, 0.03, down ) * ( 0.75 + 0.5 * gNoise( vec2( down * 30.0 - uTimeS * 2.0, 5.0 ) ) );
    float core = exp( - d * d / ( coreW * coreW ) ) * ( 0.55 + 0.45 * gNoise( vec2( down * 60.0 - uTimeS * 5.0, 9.0 ) ) ) * ( 1.0 - 0.6 * smoothstep( 0.9, 1.0, down ) );
    float a = ( trickle + fan + 0.85 * core ) * ends * uShare;
    if ( a < 0.0015 ) discard;
    gl_FragColor = vec4( mix( vec3( 1.0, 0.68, 0.32 ), vec3( 1.0, 0.8, 0.5 ), clamp( core, 0.0, 1.0 ) ) * a, a );
  }
`;

// gossamer: hair-fine threads one or two pixels wide whatever the distance, broken and torn, nothing between them
const WEB_FRAG = /* glsl */ `
  uniform float uShare;
  uniform vec3 uColor;
  uniform vec2 uGlow;
  uniform vec3 uWebTorch[16];
  uniform int uWebCount;
  varying vec2 vUv;
  varying float vDepth;
  varying float vKind;
  varying vec3 vWorld;
  ${AIR_NOISE}
  float gThread( float x, float w ) {
    float d = abs( fract( x ) - 0.5 ) / max( fwidth( x ), 1e-5 );
    return 1.0 - smoothstep( w * 0.5, w * 1.5, d );
  }
  // round 22A: old web as torn cloth: it hangs from a line, in rags of uneven length with a frayed lower edge,
  // holed more the lower it hangs, its fibres running down. full 0: a swag between two capitals; 1: a sheet from
  // a statue's side down to its plinth, longest by the statue
  float gCloth( float u, float v, float seed, float full ) {
    float sag = 4.0 * u * ( 1.0 - u );
    float top = 0.03 + mix( 0.4, 0.22, full ) * sag * ( 0.6 + 0.4 * gHash( vec2( seed, 3.0 ) ) ) + 0.07 * ( gNoise( vec2( u * 7.0 + seed, 6.0 ) ) - 0.4 ) * sag;
    float lenA = gNoise( vec2( u * 2.7 + seed * 1.3, seed ) );
    float lenB = gNoise( vec2( u * 11.0 + seed * 2.9, seed + 4.0 ) );
    // between capitals the cloth hangs in clumps by the capitals and thins to a swag in the middle
    // between two capitals the cloth hangs longest by the capitals and is drawn up to a ragged swag in the middle
    float len = mix( ( 0.2 + 0.78 * lenA * ( 0.4 + 0.6 * lenB ) ) * mix( 1.0, 0.45, sag ), ( 0.98 - top ) * ( 0.55 + 0.45 * lenB ), full );
    float fringe = 0.1 * gNoise( vec2( u * 47.0 + seed, 1.0 ) ) + 0.04 * gNoise( vec2( u * 130.0, seed ) );
    float bot = top + len;
    float body = smoothstep( top - 0.012, top + 0.025, v ) * ( 1.0 - smoothstep( bot - 0.1, bot, v + fringe ) ) * mix( smoothstep( 0.02, 0.12, len ), 1.0, full );
    float t = clamp( ( v - top ) / max( len, 0.05 ), 0.0, 1.0 );
    float holes = smoothstep( 0.26 + 0.2 * t + 0.11 * full, 0.46 + 0.2 * t + 0.11 * full, gFbm( vec2( u * 8.0 + seed * 3.0, v * 5.0 + seed ) ) + 0.12 );
    // no ruled side: the cloth is eaten away unevenly at both ends
    holes *= smoothstep( 0.0, 0.05 + 0.14 * gNoise( vec2( v * 9.0, seed ) ), u ) * smoothstep( 1.0, 0.93 - 0.16 * gNoise( vec2( v * 7.0 + 3.0, seed ) ), u );
    float fibre = mix( 0.6 + 0.4 * gNoise( vec2( u * 70.0 + seed, v * 6.0 ) ), 0.2 + 0.8 * pow( gNoise( vec2( u * 110.0 + seed, v * 5.0 ) ), 1.6 ), full );
    float cross = 0.8 + 0.2 * gNoise( vec2( u * 21.0, v * 55.0 + seed ) );
    float fold = 0.7 + 0.3 * gNoise( vec2( u * 15.0 + seed * 5.0, v * 2.0 ) );
    float rope = exp( - pow( ( v - top ) / 0.028, 2.0 ) ) * smoothstep( 0.25, 0.45, gNoise( vec2( u * 6.0 + seed, 9.0 ) ) + 0.2 );
    // a second, lower swag line across the rags
    float top2 = top + 0.22 + 0.2 * sag * gHash( vec2( seed, 8.0 ) );
    float rope2 = exp( - pow( ( v - top2 ) / 0.02, 2.0 ) ) * step( v, bot ) * smoothstep( 0.4, 0.6, gNoise( vec2( u * 5.0 + seed * 2.0, 4.0 ) ) );
    // (no rope along the top between capitals: from the aisle it drew as one straight line down the hall)
    return body * holes * fibre * cross * fold * ( 0.6 + 0.4 * ( 1.0 - t ) ) + 0.1 * rope * full + 0.0 * rope2;
  }
  // round 24A: a festoon of old web from one capital to the next: a narrow lace band along a sagging line, eaten
  // into holes, with torn strings of uneven length hanging from it; whole lengths gone
  float gFestoon( float u, float v, float seed ) {
    // round 27A: a veil, not a rope: a thin torn sheet of old web hangs from the sagging line, deepest by the
    // capitals, eaten into holes that grow downwards, its fibres running down to a frayed hem; whole lengths gone
    float sag = 4.0 * u * ( 1.0 - u );
    float line = 0.05 + 0.5 * sag * ( 0.75 + 0.25 * gHash( vec2( seed, 3.0 ) ) ) + 0.04 * ( gNoise( vec2( u * 8.0 + seed, 2.0 ) ) - 0.5 )
      + 0.08 * ( u - 0.5 ) * ( gHash( vec2( seed, 6.0 ) ) - 0.3 );
    float d = v - line;
    // round 32A (the lead: heavy pale garlands from pillar to pillar, 0.373 percent of the look view against LOOK's
    // 0.143): a thin sagging thread with a few short wisps under it, deepest by the capitals; no veil
    float depth = 0.5 * ( 0.27 + 0.24 * gNoise( vec2( u * 3.1 + seed, 7.0 ) ) + 0.27 * ( 1.0 - sag ) ) * ( 0.25 + 0.75 * ( 1.0 - sag ) );
    float fringe = 0.1 * gNoise( vec2( u * 41.0 + seed, 1.0 ) ) + 0.04 * gNoise( vec2( u * 120.0, seed ) );
    float body = smoothstep( - 0.012, 0.02, d ) * ( 1.0 - smoothstep( depth - 0.12, depth, d + fringe ) );
    float t = clamp( d / max( depth, 0.05 ), 0.0, 1.0 );
    float holes = smoothstep( 0.22 + 0.24 * t, 0.42 + 0.24 * t, gFbm( vec2( u * 15.0 + seed * 3.0, v * 9.0 + seed ) ) + 0.1 );
    float fibre = 0.55 + 0.45 * gNoise( vec2( u * 150.0 + seed, v * 9.0 ) );
    float weave = 0.75 + 0.25 * gNoise( vec2( u * 30.0, v * 60.0 + seed ) );
    float fold = 0.65 + 0.35 * gNoise( vec2( u * 13.0 + seed * 5.0, v * 2.0 ) );
    // lace: the sheet is a net of old thread, more hole than thread
    float lace = smoothstep( 0.26, 0.44, gFbm( vec2( u * 34.0 + seed, v * 26.0 + seed ) ) + 0.1 );
    float hem = exp( - pow( d / 0.016, 2.0 ) ) * smoothstep( 0.3, 0.5, gNoise( vec2( u * 7.0 + seed, 9.0 ) ) + 0.15 );
    float gap = smoothstep( 0.02, 0.2, gNoise( vec2( u * 2.6 + seed * 1.7, seed ) ) );
    return ( 0.65 * body * holes * lace * fibre * weave * fold * ( 1.0 - 0.6 * t ) + 0.3 * hem ) * gap * smoothstep( 0.0, 0.03, u ) * smoothstep( 1.0, 0.97, u )
      * ( 1.0 - smoothstep( 0.9, 0.99, v ) );
  }
  void main() {
    float a = 0.0;
    float seed = floor( vWorld.z * 0.31 ) + step( 0.0, vWorld.x ) * 17.0;
    if ( vKind > 4.5 ) {
      // round 33A (the lead: none shows; bring fine single threads back): single hair-fine threads, each with its
      // own sag, broken in places, a short wisp hanging from one here and there; nothing between them
      float u = vUv.x;
      float v = 1.0 - vUv.y;
      float sag = 4.0 * u * ( 1.0 - u );
      float pv = max( fwidth( v ), 1e-5 );
      float s5 = fract( vKind ) * 100.0 + step( 0.0, vWorld.x ) * 17.0;
      for ( int j = 0; j < 3; j ++ ) {
        float fj = float( j );
        float h = gHash( vec2( fj * 7.0 + 1.0, s5 ) );
        float vj = 0.06 + 0.22 * fj + 0.1 * h + ( 0.08 + 0.3 * h ) * sag + 0.008 * sin( u * 23.0 + h * 30.0 );
        float d = abs( v - vj ) / pv;
        float broken = smoothstep( 0.08, 0.22, gNoise( vec2( u * 2.5 + h * 50.0, fj * 3.0 + s5 ) ) );
        a += 0.5 * exp( - d * d * 0.3 ) * broken * ( 0.55 + 0.45 * h );
      }
      float cell = floor( u * 40.0 );
      float gate = step( 0.9, gHash( vec2( cell, s5 + 3.0 ) ) );
      float top5 = 0.06 + 0.1 * gHash( vec2( 1.0, s5 ) ) + ( 0.08 + 0.3 * gHash( vec2( 1.0, s5 ) ) ) * sag;
      float low5 = top5 + 0.1 + 0.35 * gHash( vec2( cell, s5 + 5.0 ) );
      a += gate * gThread( ( u + 0.006 * sin( v * 29.0 + cell * 1.7 ) ) * 40.0, 1.0 ) * step( top5, v ) * ( 1.0 - smoothstep( low5 - 0.1, low5, v ) ) * 0.22;
      a *= smoothstep( 0.0, 0.04, u ) * smoothstep( 1.0, 0.96, u );
    } else if ( vKind > 3.5 ) {
      a = gFestoon( vUv.x, 1.0 - vUv.y, seed );
    } else if ( vKind > 1.5 ) {
      a = mix( 0.74, 0.3, step( 2.5, vKind ) ) * gCloth( vUv.x, 1.0 - vUv.y, seed + vKind * 5.0, step( 2.5, vKind ) );
    } else if ( vKind < 0.5 ) {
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
        // round 19: one fine thread, no soft glow round it
        // round 21: a strand is a rope of old web thick with dust, wide enough to show from the entrance
        a += 0.8 * exp( - d * d * 0.3 ) * broken * ( 0.5 + 0.5 * h );
      }
      float cell = floor( u * 90.0 );
      float gate = step( 0.62, gHash( vec2( cell, seed + 3.0 ) ) );
      float top = 0.04 + 0.1 * sag;
      float low = 0.14 + 0.6 * sag * gHash( vec2( cell, seed + 5.0 ) );
      // the short filaments hang crooked, never ruled
      a += gate * gThread( ( u + 0.005 * sin( v * 31.0 + cell * 1.7 ) + 0.004 * sin( v * 67.0 + cell ) ) * 90.0, 1.0 ) * step( top, v ) * ( 1.0 - smoothstep( low - 0.08, low, v ) ) * 0.22;
      // round 21: ragged gauze hangs between the strands, torn into holes and tatters, its lower edge uneven
      float gzLow = 0.2 + 0.62 * sag * ( 0.55 + 0.45 * gNoise( vec2( u * 5.0 + seed * 2.1, seed ) ) );
      float gauze = smoothstep( 0.03, 0.09, v ) * ( 1.0 - smoothstep( gzLow - 0.16, gzLow, v + 0.1 * gNoise( vec2( u * 23.0, seed ) ) ) );
      float holes = smoothstep( 0.42, 0.62, gFbm( vec2( u * 11.0 + seed * 3.0, v * 7.0 + seed ) ) );
      float fibre = 0.55 + 0.45 * gNoise( vec2( u * 160.0 + seed, v * 26.0 ) );
      a += 0.26 * gauze * holes * fibre;
      a *= smoothstep( 0.28, 0.6, gFbm( vec2( u * 6.0 + seed, v * 4.0 ) ) + 0.2 );
      // whole lengths gone, and each span hangs to its own side
      a *= smoothstep( 0.2, 0.42, gNoise( vec2( u * 2.3 + seed * 1.7, seed ) ) ) * ( 0.6 + 0.4 * gHash( vec2( seed, 7.0 ) ) );
    } else {
      // a torn fan of threads from a corner, a few sagging arcs across it, fading out before any edge
      float r = vUv.x;
      float sp0 = clamp( ( vUv.y - 0.5 ) / max( r, 0.001 ) + 0.5, 0.0, 1.0 );
      // threads that bow and sag instead of running straight from the corner
      float sp = clamp( sp0 + 0.07 * r * sin( r * 6.5 + seed * 1.3 + sp0 * 4.0 ) + 0.09 * r * r, 0.0, 1.0 );
      float radial = gThread( sp * 15.0 + 0.5, 1.0 ) * step( 0.3, gHash( vec2( floor( sp * 15.0 + 0.5 ), seed ) ) );
      float q = r * 17.0 * ( 1.0 + 0.2 * abs( sin( sp * 15.0 * 3.14159 ) ) ) + 0.5 * sin( sp * 9.0 + seed );
      float arcs = gThread( q, 1.0 ) * step( 0.45, gHash( vec2( floor( q ), floor( sp * 15.0 ) + seed ) ) );
      float torn = smoothstep( 0.36, 0.66, gFbm( vec2( sp * 5.0 + seed, r * 6.0 ) ) + 0.14 ) * ( 0.65 + 0.35 * gHash( vec2( seed, 11.0 ) ) );
      float hold = smoothstep( 0.06, 0.22, r ) * ( 1.0 - smoothstep( 0.62, 0.96, r + 0.25 * gNoise( vec2( sp * 9.0, seed ) ) ) )
        * smoothstep( 0.0, 0.14, sp ) * smoothstep( 1.0, 0.86, sp );
      a = ( 0.6 * radial + 0.42 * arcs ) * torn * hold;
    }
    // round 19: a thread shows only where a lit flame stands behind it: the nearer the line of sight through the
    // thread passes to a flame beyond it, the more of the fire the thread catches; with no flame behind, nothing
    vec3 gwRay = normalize( vWorld - cameraPosition );
    float back = 0.0;
    float gwNear = 0.0;
    for ( int i = 0; i < 16; i ++ ) {
      if ( i >= uWebCount ) break;
      vec3 toFlame = uWebTorch[ i ] - vWorld;
      float along = dot( toFlame, gwRay );
      vec3 off = toFlame - gwRay * along;
      float miss = dot( off, off );
      back += step( 0.0, along ) * exp( - miss / 1.1 ) / ( 1.0 + 0.04 * along * along );
      // round 20: and a thread that hangs close by a flame takes its light from any side
      gwNear += 1.0 / ( 1.0 + dot( toFlame, toFlame ) / 4.0 );
    }
    // round 22A: a web is lit where a fire reaches it and dark where none does
    float gwCloth = step( 1.5, vKind );
    float lightHere = uShare * min( back * ( 1.0 - 0.6 * gwCloth ) + mix( 0.85, 1.4, gwCloth ) * min( gwNear, 1.2 ), 1.0 );
    float fade = exp( - pow( 0.05 * vDepth, 2.0 ) );
    // close to the eye a thread is hair-fine and near unseen: no bright scratch across a close view of a king
    fade *= smoothstep( 1.0, 4.5, vDepth );
    a = clamp( a, 0.0, 1.0 ) * fade * lightHere;
    if ( a < 0.004 ) discard;
    // the threads themselves catch the fire; the film between them stays dim
    // old cloth thick with dust is paler and greyer than a thread that catches the flame
    // round 23A note: fine grey threads, hardly lit (no white strips)
    gl_FragColor = vec4( mix( uColor, mix( mix( vec3( 0.3, 0.28, 0.25 ), vec3( 0.5, 0.39, 0.26 ), smoothstep( 0.35, 0.8, a ) ), vec3( 0.4, 0.37, 0.32 ), step( 3.5, vKind ) ), gwCloth ) * a * ( 0.9 + 0.2 * a ) * mix( 1.0, 1.05, gwCloth ), a );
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

  // (round 19: the mist sheets, the billows, the banks and the mound's dust card are gone. The low dust is the
  // hall's own air now, lit by the torches: fire/scatter.ts. Nothing here carries a glow by itself.)

  // webs
  const pos: number[] = [];
  const uv: number[] = [];
  const kind: number[] = [];
  let sheets = 0;
  let lowDrapes = 0;
  const pillarZ = [-73.85, -77.35, -80.85, -84.35];
  for (const side of [-1, 1] as const) {
    // round 22A: the webs hang from capital to capital behind the row of kings, a hand off the wall (x 4.4): from
    // the aisle they show in the gaps between the columns, over and beside the kings' heads and never across one.
    // (On the aisle side of the capitals a run of web drew as one straight streak down the hall.)
    // round 24A: festoons in the row's own plane, from the neck of one capital to the flare of the next, Bays 2-3,
    // as in the keys (none along the wall top of Bay 1); the lowest string ends above the kings' crowns
    const x = side * 3.58;
    for (let b = 1; b < 3; b++) {
      const zA = pillarZ[b] - 0.4;
      const zB = pillarZ[b + 1] + 0.52;
      const yT = 1.86 - 0.06 * hash01(seed, b + (side > 0 ? 10 : 0), 93);
      const yB = yT - 1.22 - 0.06 * hash01(seed, b + (side > 0 ? 10 : 0), 94);
      const xi = x - side * 0.06 * hash01(seed, b, 95);
      pos.push(x, yT, zA, xi, yB, zA, xi, yB, zB, x, yT, zA, xi, yB, zB, x, yT, zB);
      uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
      kind.push(4, 4, 4, 4, 4, 4);
      sheets++;
    }
    // round 23A: a ragged sheet in the corner between each of the first four capitals and its shaft, on the side
    // that faces the entrance and the aisle: it hangs from the capital's flare, longest down the shaft, over the
    // torch of a lit pillar, where it catches the fire. It ends above the heads of the kings beyond it.
    for (let b = 0; b < 4; b++) {
      const pz = pillarZ[b];
      const h = hash01(seed, b + (side > 0 ? 20 : 0), 96);
      const xs = side * 3.62; // by the shaft
      const xr = side * 3.14; // under the capital's rim
      const zs = pz + 0.44;
      const zr = pz + 0.36;
      // u runs from the shaft to the rim; v 1 at the hanging line, 0 at the foot
      pos.push(xs, 1.18, zs, xs, (b < 2 ? 0.35 : 0.8) + 0.25 * h, zs, xr, 1.25 + 0.2 * h, zr, xs, 1.18, zs, xr, 1.25 + 0.2 * h, zr, xr, 1.9, zr);
      uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
      kind.push(3, 3, 3, 3, 3, 3);
      sheets++;
    }
    // round 33A (the lead: none shows; fine single threads and small webs at the crowns and between pillars and
    // walls, never as bunting): in the gap between one capital and the next, behind the row, where the dark wall
    // stands behind them: three hair threads to a span, each with its own sag, all above the kings' crowns (the
    // lowest at y 1.05, a crown's top at 0.7); and a small torn fan of threads from the flare of the third and the
    // fourth capital towards the entrance, in the same plane. Nothing hangs before a king.
    for (let b = 1; b < 3; b++) {
      const h = hash01(seed, b + (side > 0 ? 30 : 0), 97);
      const k5 = 5 + 0.01 * (b + (side > 0 ? 10 : 0));
      const xt = side * (3.74 + 0.06 * h);
      const zA = pillarZ[b] - 0.5;
      const zB = pillarZ[b + 1] + 0.62;
      const yT = 1.95 - 0.05 * h;
      const yB = 1.05;
      pos.push(xt, yT, zA, xt, yB, zA, xt, yB, zB, xt, yT, zA, xt, yB, zB, xt, yT, zB);
      uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
      kind.push(k5, k5, k5, k5, k5, k5);
      sheets++;
      if (b === 1) {
        // the small web: its corner at the next capital's flare, its far edge a pace towards the entrance
        const pz = pillarZ[b + 1];
        pos.push(side * 3.8, 1.55 + 0.1 * h, pz + 0.72, side * 3.8, 1.97, pz + 1.75 + 0.2 * h, side * 3.8, 1.02 + 0.1 * h, pz + 1.6);
        uv.push(0, 0.5, 1, 0, 1, 1);
        kind.push(1, 1, 1);
        sheets++;
      }
    }
    // round 22A: a torn sheet from the Bay 1 king's side (the side away from the entrance) down to its plinth and
    // on to the shaft of the column behind. It hangs behind and beside the king, never across one
    {
      const top = P.plinthTopY;
      const xa = side * (GALLERY_PLINTH_GRID.x + 0.08);
      const xb = side * (GALLERY_PLINTH_GRID.x + 0.2);
      const za = GALLERY_PLINTH_GRID.z0 - 0.3;
      const zb = pillarZ[1] + 0.44;
      const yA = top + 1.2;
      const yB = top + 0.22;
      const yF = top - 0.28;
      // u runs from the king to the column; v 1 at the hanging line, 0 at the foot
      pos.push(xa, yA, za, xa, top + 0.01, za, xb, yF, zb, xa, yA, za, xb, yF, zb, xb, yB, zb);
      uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
      kind.push(3, 3, 3, 3, 3, 3);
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
  const webTorch = GALLERY_TORCHES.map(() => new THREE.Vector3());
  const webMat = new THREE.ShaderMaterial({
    ...base,
    vertexShader: AIR_VERT,
    fragmentShader: WEB_FRAG,
    uniforms: {
      uShare: { value: 0 },
      uColor: { value: new THREE.Color(0xe6b872) },
      uGlow: { value: new THREE.Vector2(-80.0, 6.5) },
      uWebTorch: { value: webTorch },
      uWebCount: { value: 0 },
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

  const update = (timeS: number, share: number, lit?: readonly boolean[]): void => {
    const s = Math.min(1, Math.max(0, share));
    mats.forEach((m, k) => {
      m.uniforms.uTimeS.value = timeS;
      m.uniforms.uShare.value = s * gains[k];
      m.visible = s > 0;
    });
    // the flames that can stand behind a thread: the lit torches (no list given: the look sample's six)
    let n = 0;
    GALLERY_TORCHES.forEach((t, i) => {
      const on = lit ? Boolean(lit[i]) : t.pillarNumber >= 2 && t.pillarNumber <= 4;
      if (on && s > 0) webTorch[n++].set(t.firePoint[0], t.firePoint[1] + 0.15, t.firePoint[2]);
    });
    webMat.uniforms.uWebCount.value = n;
    webMat.uniforms.uShare.value = s * 1.3;
    webs.visible = s > 0 && n > 0;
  };
  update(0, 0);
  return {
    group,
    triangles: 2 + pos.length / 9,
    mistCards: 0,
    mistPuffs: 0,
    webSheets: sheets,
    lowDrapes,
    update,
    dispose: () => {
      curtainGeo.dispose();
      curtainMat.dispose();
      mats.forEach((m) => m.dispose());
      webGeo.dispose();
      webMat.dispose();
    },
  };
}

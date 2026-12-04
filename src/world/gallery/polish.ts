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
import { GALLERY_TORCHES } from './spec';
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
  upperKeep: 0.42,
  upperFromY: 0.3,
  upperToY: 2.9,
  /** The crack as a hairline: half width (m) at its thinnest and widest, and how many side branches. */
  crackHairHalfM: [0.015, 0.03] as readonly [number, number],
  crackBranchShare: 0.36,
  /** Low mist over the floor in the midground: cards across the aisle, their height band and peak opacity. */
  mistCards: 12,
  mistFromZ: -76.2,
  mistStepZ: -1.15,
  mistLowM: 0.05,
  mistHighM: 1.3,
  mistPeak: 0.42,
  mistMidZ: -82.2,
  mistSpreadZ: 4.2,
  /** The Bay 2 left torch's light stands this far off its flame (x towards the aisle, z towards the entrance), off King 2's chest. */
  king2TorchLightShiftM: [0.5, 0.0, 0.35] as readonly [number, number, number],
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
  crackSandGrains: 320,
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
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const z = origin[2] + 8.75 - u * 11.2;
    const lean = -0.95 + 2.5 * (0.5 + 0.5 * Math.sin(u * 4.4 + 0.6)) * (0.35 + 0.65 * u);
    const jag = (hash01(seed, i, 71) - 0.5) * 0.34;
    const body = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.7;
    const half = 0.03 + (0.1 + 0.16 * hash01(seed, i, 72)) * body;
    out.push({ x: origin[0] + lean * 0.55 + jag, z, half });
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
    p.x += sin( t * 9.0 + aFall.z * 6.28 ) * 0.035;
    vFade = smoothstep( 0.0, 0.04, t ) * ( 1.0 - smoothstep( 0.86, 1.0, t ) );
    vec4 mv = modelViewMatrix * vec4( p, 1.0 );
    gl_PointSize = ( 1.2 + 2.2 * aFall.z ) * ( 7.0 / max( - mv.z, 0.5 ) );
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
  const hair = (st: GalleryCrackStation): number =>
    P.crackHairHalfM[0] + (P.crackHairHalfM[1] - P.crackHairHalfM[0]) * Math.min(1, Math.max(0, (st.half - 0.03) / 0.26));
  const strip = (ax: number, az: number, ah: number, bx: number, bz: number, bh: number): void => {
    quad([ax - ah, y0, az], [bx - bh, y0, bz], [bx + bh, y0, bz], [ax + ah, y0, az], black, black, black, black);
  };
  for (let i = 0; i < stations.length - 1; i++) {
    const s = stations[i];
    const e = stations[i + 1];
    // each run is broken once more, so the line is jagged at a hand's scale
    const mx = (s.x + e.x) / 2 + (hash01(seed, i, 81) - 0.5) * 0.09;
    const mz = (s.z + e.z) / 2;
    const mh = (hair(s) + hair(e)) / 2;
    strip(s.x, s.z, hair(s), mx, mz, mh);
    strip(mx, mz, mh, e.x, e.z, hair(e));
    if (hash01(seed, i, 82) < P.crackBranchShare) {
      const side = hash01(seed, i, 83) < 0.5 ? -1 : 1;
      let bx = mx;
      let bz = mz;
      let bh = mh * 0.7;
      const steps = 3;
      for (let k = 0; k < steps; k++) {
        const len = 0.12 + 0.2 * hash01(seed, i * 7 + k, 84);
        const nx = bx + side * len * (0.55 + 0.4 * hash01(seed, i * 7 + k, 85));
        const nz = bz - len * (0.2 + 0.9 * hash01(seed, i * 7 + k, 86));
        const nh = k === steps - 1 ? 0.002 : bh * 0.6;
        // a branch runs mostly across: its width is laid along z
        quad([bx, y0, bz - bh], [nx, y0, nz - nh], [nx, y0, nz + nh], [bx, y0, bz + bh], black, black, black, black);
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
    const u = hash01(seed, g, 76) * (stations.length - 1);
    const i = Math.min(stations.length - 2, Math.floor(u));
    const f = u - i;
    const a = stations[i];
    const b = stations[i + 1];
    const half = a.half + (b.half - a.half) * f;
    gp[g * 3] = a.x + (b.x - a.x) * f + (hash01(seed, g, 77) - 0.5) * 2 * half;
    gp[g * 3 + 1] = origin[1] - 0.02;
    gp[g * 3 + 2] = a.z + (b.z - a.z) * f;
    gf[g * 3] = hash01(seed, g, 78);
    gf[g * 3 + 1] = 0.11 + 0.1 * hash01(seed, g, 79);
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

  const update = (timeS: number, share: number): void => {
    const s = Math.min(1, Math.max(0, share));
    group.visible = true;
    // the stone stays; its warm faces follow the light
    stoneMat.color.setScalar(0.12 + 0.88 * s);
    shaftMats.forEach((m, k) => {
      m.uniforms.uTimeS.value = timeS;
      m.uniforms.uShare.value = s * (group.children[1 + k].userData.strength as number);
    });
    sandMat.uniforms.uTimeS.value = timeS;
    sandMat.uniforms.uShare.value = s * 0.14;
  };
  update(0, 0);

  return {
    group,
    stations,
    triangles: pos.length / 9 + P.crackShaftCards * 2,
    update,
    dispose: () => {
      stoneGeo.dispose();
      stoneMat.dispose();
      cardGeo.dispose();
      for (const m of shaftMats) m.dispose();
      sandGeo.dispose();
      sandMat.dispose();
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


// --- Upper shade ---------------------------------------------------------------------------------------------------

/** Deepens the shade high in the hall (ceiling, beams, wall tops, capitals): the light stays low, round the torches. */
export function applyGalleryUpperShade(material: THREE.MeshStandardMaterial): void {
  const P = GALLERY_POLISH;
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.customProgramCacheKey = () => `${prevKey}_upper`;
  material.onBeforeCompile = (shader, renderer) => {
    prev.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGalleryUpY;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 galleryUpW = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          galleryUpW = instanceMatrix * galleryUpW;
        #endif
        vGalleryUpY = ( modelMatrix * galleryUpW ).y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGalleryUpY;')
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight *= mix( 1.0, ${P.upperKeep.toFixed(3)}, smoothstep( ${P.upperFromY.toFixed(3)}, ${P.upperToY.toFixed(3)}, vGalleryUpY ) );
        #include <opaque_fragment>`,
      );
  };
  material.needsUpdate = true;
}

// --- Low mist and cobwebs ------------------------------------------------------------------------------------------

export interface GalleryAirRig {
  readonly group: THREE.Group;
  readonly triangles: number;
  readonly mistCards: number;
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
  varying float vZ;
  void main() {
    vUv = uv;
    vKind = aKind;
    vec4 w = modelMatrix * vec4( position, 1.0 );
    vZ = w.z;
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

const MIST_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uShare;
  uniform float uSeed;
  uniform float uWide;
  varying vec2 vUv;
  varying float vDepth;
  ${AIR_NOISE}
  void main() {
    float x = ( vUv.x - 0.5 ) * uWide;
    float h = vUv.y;
    float vert = smoothstep( 0.0, 0.14, h ) * ( 1.0 - smoothstep( 0.3, 1.0, h ) );
    float side = 1.0 - smoothstep( 1.9, 3.3, abs( x ) );
    float n = gFbm( vec2( x * 0.6 + uSeed * 7.3 + uTimeS * 0.021, h * 2.4 + uSeed * 3.1 - uTimeS * 0.006 ) );
    float wisp = 0.14 + 0.86 * smoothstep( 0.34, 0.7, n );
    float fade = exp( - pow( 0.05 * vDepth, 2.0 ) ) * smoothstep( 1.4, 4.0, vDepth );
    float a = vert * side * wisp * fade * uShare;
    if ( a < 0.0015 ) discard;
    gl_FragColor = vec4( vec3( 1.0, 0.63, 0.29 ) * a, a );
  }
`;

const WEB_FRAG = /* glsl */ `
  uniform float uShare;
  uniform vec3 uColor;
  uniform vec2 uGlow;
  varying vec2 vUv;
  varying float vDepth;
  varying float vKind;
  varying float vZ;
  ${AIR_NOISE}
  float gLine( float x, float keep ) { return smoothstep( keep, 1.0, abs( fract( x ) - 0.5 ) * 2.0 ); }
  void main() {
    float a = 0.0;
    if ( vKind < 0.5 ) {
      // a swag between two columns: thick at the columns, a few strands across the middle
      float u = vUv.x;
      float v = 1.0 - vUv.y;
      float sag = 4.0 * u * ( 1.0 - u );
      float top = 0.06 + 0.5 * sag + 0.03 * sin( u * 19.0 );
      float thick = 0.07 + 0.5 * pow( 1.0 - sag, 1.6 );
      float t = ( v - top ) / thick;
      float inside = step( 0.0, t ) * ( 1.0 - smoothstep( 0.62, 1.0, t + 0.35 * gNoise( vec2( u * 23.0, 1.7 ) ) ) );
      float strands = gLine( t * 4.0 + 0.5, 0.88 );
      float cross = gLine( u * 44.0 + 0.6 * sin( t * 7.0 ), 0.9 );
      float veil = 0.07 + 0.1 * gNoise( vec2( u * 31.0, t * 9.0 ) );
      a = inside * ( veil + 0.36 * max( strands, cross ) );
    } else {
      // a sheet from a corner up to a column: threads fan from the corner, sagging rings across them
      float r = vUv.x;
      float sp = clamp( ( vUv.y - 0.5 ) / max( r, 0.001 ) + 0.5, 0.0, 1.0 );
      float radial = gLine( sp * 7.0 + 0.5, 0.9 );
      float rings = gLine( r * 9.0 * ( 1.0 + 0.07 * abs( sin( sp * 7.0 * 3.14159 ) ) ) + 0.6 * gNoise( vec2( sp * 7.0, 2.3 ) ), 0.9 );
      float veil = 0.04 + 0.09 * gNoise( vec2( sp * 14.0, r * 11.0 ) );
      float hold = smoothstep( 0.0, 0.08, r ) * ( 1.0 - 0.5 * smoothstep( 0.9, 1.0, r ) );
      a = hold * ( veil + 0.34 * max( radial, rings * smoothstep( 0.12, 0.3, r ) ) );
    }
    float lightHere = uShare * ( 0.4 + 0.6 * exp( - pow( ( vZ - uGlow.x ) / uGlow.y, 2.0 ) ) );
    float fade = exp( - pow( 0.05 * vDepth, 2.0 ) );
    a *= fade;
    if ( a < 0.01 ) discard;
    gl_FragColor = vec4( uColor * lightHere, a * 0.9 );
  }
`;

/**
 * The air low over the floor and the webs: a wispy golden mist across the aisle where the torches' fans cross
 * (Bays 2-3), webs hung between the capitals of Bays 1-3 on both sides, and sheets from the Bay 1 plinths' front
 * corners up to the columns beside them. All of it follows the lit torches: none lit, none of it shows.
 */
export function createGalleryAir(seed: number): GalleryAirRig {
  const P = GALLERY_POLISH;
  const group = new THREE.Group();
  group.name = 'gallery_air';
  const floorY = -3.5;

  // mist
  const wide = 6.6;
  const tall = P.mistHighM - P.mistLowM;
  const mistGeo = new THREE.PlaneGeometry(wide, tall);
  const mistMats: THREE.ShaderMaterial[] = [];
  const mistGain: number[] = [];
  for (let k = 0; k < P.mistCards; k++) {
    const z = P.mistFromZ + k * P.mistStepZ;
    const mat = new THREE.ShaderMaterial({
      vertexShader: AIR_VERT,
      fragmentShader: MIST_FRAG,
      uniforms: { uTimeS: { value: 0 }, uShare: { value: 0 }, uSeed: { value: hash01(seed, k, 91) * 10 }, uWide: { value: wide } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const card = new THREE.Mesh(mistGeo, mat);
    card.name = `gallery_floor_mist_${k}`;
    card.position.set((hash01(seed, k, 92) - 0.5) * 0.5, floorY + P.mistLowM + tall / 2, z);
    card.renderOrder = 7;
    card.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'floor_mist', state: 'in work' };
    group.add(card);
    mistMats.push(mat);
    mistGain.push(P.mistPeak * Math.exp(-(((z - P.mistMidZ) / P.mistSpreadZ) ** 2)));
  }

  // webs
  const pos: number[] = [];
  const uv: number[] = [];
  const kind: number[] = [];
  let sheets = 0;
  const pillarZ = [-73.85, -77.35, -80.85, -84.35];
  for (const side of [-1, 1] as const) {
    const x = side * 3.38;
    // swags between the capitals, Bays 1-3
    for (let b = 0; b < 3; b++) {
      const zA = pillarZ[b] - 0.3;
      const zB = pillarZ[b + 1] + 0.3;
      const yT = 2.25 - 0.12 * hash01(seed, b + (side > 0 ? 10 : 0), 93);
      const yB = yT - 1.55 - 0.3 * hash01(seed, b + (side > 0 ? 10 : 0), 94);
      const xi = x - side * 0.1 * hash01(seed, b, 95);
      pos.push(x, yT, zA, xi, yB, zA, xi, yB, zB, x, yT, zA, xi, yB, zB, x, yT, zB);
      uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
      kind.push(0, 0, 0, 0, 0, 0);
      sheets++;
    }
    // sheets from the Bay 1 plinth's front corners up to the column in front of it
    const px = side * GALLERY_PLINTH_GRID.x;
    const pz = GALLERY_PLINTH_GRID.z0 + GALLERY_PLINTH_GRID.halfZ;
    const top = P.plinthTopY;
    const colX = side * (3.95 - 0.4);
    const colZ = pillarZ[0] - 0.28;
    {
      const cx = px + side * GALLERY_PLINTH_GRID.halfX * 0.96;
      pos.push(cx, top - 0.02, pz + 0.01, colX + side * 0.2, -1.7, colZ, colX + side * 0.3, floorY + 0.35, colZ);
      uv.push(0, 0.5, 1, 0, 1, 1);
      kind.push(1, 1, 1);
      sheets++;
    }
    // and from the king's side of the plinth top up to the column behind it, under the torch
    pos.push(px - side * GALLERY_PLINTH_GRID.halfX * 0.96, top - 0.02, pz - 2 * GALLERY_PLINTH_GRID.halfZ, side * 3.5, -1.95, pillarZ[1] + 0.3, side * 3.5, floorY + 0.3, pillarZ[1] + 0.3);
    uv.push(0, 0.5, 1, 0, 1, 1);
    kind.push(1, 1, 1);
    sheets++;
  }
  const webGeo = new THREE.BufferGeometry();
  webGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  webGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  webGeo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  webGeo.computeBoundingBox();
  webGeo.computeBoundingSphere();
  const webMat = new THREE.ShaderMaterial({
    vertexShader: AIR_VERT,
    fragmentShader: WEB_FRAG,
    uniforms: {
      uShare: { value: 0 },
      uColor: { value: new THREE.Color(0.6, 0.47, 0.32) },
      uGlow: { value: new THREE.Vector2(-80.0, 6.5) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const webs = new THREE.Mesh(webGeo, webMat);
  webs.name = 'gallery_cobweb_drapes';
  webs.renderOrder = 6;
  webs.userData = { standin: false, areaId: '7', unit: 'gallery', part: 'cobweb_drapes', state: 'in work' };
  group.add(webs);

  const update = (timeS: number, share: number): void => {
    const s = Math.min(1, Math.max(0, share));
    mistMats.forEach((m, k) => {
      m.uniforms.uTimeS.value = timeS;
      m.uniforms.uShare.value = s * mistGain[k];
      m.visible = s > 0;
    });
    webMat.uniforms.uShare.value = s;
    webs.visible = s > 0;
  };
  update(0, 0);
  return {
    group,
    triangles: P.mistCards * 2 + pos.length / 9,
    mistCards: P.mistCards,
    webSheets: sheets,
    update,
    dispose: () => {
      mistGeo.dispose();
      mistMats.forEach((m) => m.dispose());
      webGeo.dispose();
      webMat.dispose();
    },
  };
}

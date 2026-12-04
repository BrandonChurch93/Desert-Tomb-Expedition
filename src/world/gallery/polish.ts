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
  poolLow: 0.2,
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
  crackShaftCards: 7,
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
        float galleryLive = uPoolShape.w * galleryContact;
        galleryGround *= galleryContact;`;
    const plinthBlock = `
        float galleryGround = 1.0;
        float galleryTop = smoothstep( uPoolKing.z - 0.03, uPoolKing.z - 0.005, vGalleryPoolPos.y );
        float galleryNear = 1e6;
        for ( int i = 0; i < 16; i ++ ) {
          vec2 gq = abs( vGalleryPoolPos.xz - uPoolPlinth[ i ].xy - vec2( sign( uPoolPlinth[ i ].x ) * uPoolKing.w, 0.0 ) ) - uPoolKing.xy;
          galleryNear = min( galleryNear, length( max( gq, 0.0 ) ) );
        }
        galleryGround = mix( 1.0, mix( uPoolContact.z, 1.0, 1.0 - exp( - galleryNear / uPoolContact.w ) ), galleryTop );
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
        reflectedLight.directSpecular *= galleryLive;`,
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
  for (let i = 0; i < stations.length - 1; i++) {
    const s = stations[i];
    const e = stations[i + 1];
    const dropS = P.crackLipDropM * (0.45 + 0.55 * hash01(seed, i, 73)) * Math.min(1, s.half / 0.1);
    const dropE = P.crackLipDropM * (0.45 + 0.55 * hash01(seed, i + 1, 73)) * Math.min(1, e.half / 0.1);
    for (const side of [-1, 1] as const) {
      const reachS = P.crackLipReachM * (0.6 + 0.4 * hash01(seed, i, 74 + side));
      const reachE = P.crackLipReachM * (0.6 + 0.4 * hash01(seed, i + 1, 74 + side));
      const inS = [s.x + side * s.half, y0, s.z];
      const inE = [e.x + side * e.half, y0, e.z];
      const lipS = [s.x + side * (s.half + 0.03), y0 - dropS, s.z];
      const lipE = [e.x + side * (e.half + 0.03), y0 - dropE, e.z];
      const outS = [s.x + side * (s.half + reachS), y0, s.z];
      const outE = [e.x + side * (e.half + reachE), y0, e.z];
      // the inner face of the break, lit from the gap above it
      quad(inS, inE, lipE, lipS, innerTop, innerTop, innerLow, innerLow);
      // the lip's underside, thinning back to the ceiling
      quad(lipS, lipE, outE, outS, stoneUnder, stoneUnder, stoneEdge, stoneEdge);
    }
    // the gap itself, back between the lips: brightest along its middle
    const mid = (a: number, b: number) => (a + b) / 2;
    const mS = [s.x, y0, s.z];
    const mE = [e.x, y0, e.z];
    void mid;
    quad([s.x - s.half, y0, s.z], [e.x - e.half, y0, e.z], mE, mS, gapDim, gapDim, gapCol, gapCol);
    quad(mS, mE, [e.x + e.half, y0, e.z], [s.x + s.half, y0, s.z], gapCol, gapCol, gapDim, gapDim);
  }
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
    sandMat.uniforms.uShare.value = s * 0.42;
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

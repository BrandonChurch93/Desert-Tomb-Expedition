// Lit air, diagonal inward-and-downward torch light-fans, drifting dust motes, low rolling flagstone dust,
// and shaped mid-hall haze for Area 7 (The gallery of kings).
// Pure deterministic function of (tick, seed, litTorches) — zero Math.random, zero wall clock,
// zero constant light floor, zero uniform haze; unlit bays and the far end stay completely dark.
// (kit/03-METHOD.md, Fire gold and dust; kit/04-LOOK.md, 2, lines 3 & 6)

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GALLERY_AREA_ID, GALLERY_BOUNDS, GALLERY_TORCHES, GALLERY_UNIT } from '../spec';
import { type TorchFireState } from './flicker';
import { arrivalFade, readOnTheSide } from '../sideReads';
import { loudInOneTry, oneTryIsLoud } from '../oneTry';

const LIT_AIR_MOTES_URL = '/assets/gallery/air/lit_air_mote_cards.glb';

/**
 * The cloud of bare points the embers of `gallery.near-field-embers` were drawn from until Dec 16 2026 (written by
 * `pipeline/gallery/build_near_field_embers.py`). The page no longer loads it: the embers are the made cards of
 * GALLERY_NEAR_FIELD_EMBER_CARDS below, which carry the cloud's numbers value for value.
 */
export const GALLERY_NEAR_FIELD_EMBERS_GLB = {
  url: '/assets/gallery/air/near_field_embers.glb',
  script: 'pipeline/gallery/build_near_field_embers.py',
  bytes: 7896,
  sha256: '458d1c1ebc2937f1ff2d7451a3d5f7907372550691583f41bdd623fd600a9c7a',
  count: 230,
} as const;

/**
 * The lit dust's one table: the made map (rendered in Blender by pipeline/blender/gallery_hall/make_lit_air_dust.py,
 * synthesised by that script) and the few numbers by which both the script and this page lay its tiles out. The dust in
 * every floor sheet, bank and veil, each card's still shape, a mote's body and an ember's core and halo are read from
 * this map; here is only how the dust drifts, how it thins seen edge-on and near the eye, and how the torches light it.
 * Its own test (litAirMap.test.ts) reads every number from here.
 */
export const GALLERY_LIT_AIR_MAP = {
  url: '/assets/gallery/air/maps/lit_air_dust.png',
  script: 'pipeline/blender/gallery_hall/make_lit_air_dust.py',
  width: 208,
  height: 476,
  bytes: 33834,
  sha256: '318227f486029e997c4b4a26ecd1063493bdfe170fb9e341abb64e3ec0afff44',
  /** Texels round every tile. */
  gutter: 2,
  /** A card's window is this share of its strip. */
  window: 2 / 3,
  /** The shape the map writes as 255. */
  shapeFull: 1.6,
  /** A spark tile's side (texels). */
  spark: 24,
  /** Metres a second the dust slides: a bank's and a veil's across the aisle, a floor sheet's along the hall. */
  driftAcrossMS: 0.085 / 0.56,
  driftAlongMS: 0.16 / 0.56,
  /** Each kind of card: how many, its size in metres (across the aisle, the other way), its two tiles (texels). */
  kinds: {
    sheet: { count: 3, size: [7.2, 24.0], density: [108, 24], shape: [16, 40] },
    bank: { count: 10, size: [7.6, 1.55], density: [96, 16], shape: [64, 32] },
    veil: { count: 5, size: [7.4, 1.46], density: [96, 16], shape: [64, 32] },
  },
} as const;

export type GalleryLitAirCardKind = keyof typeof GALLERY_LIT_AIR_MAP.kinds;

/** Where a tile lies in the map: x, y, width, height as shares of the map, y from the map's top row. */
export type GalleryLitAirTile = readonly [number, number, number, number];

export interface GalleryLitAirMapTiles {
  readonly density: Record<GalleryLitAirCardKind, GalleryLitAirTile[]>;
  readonly shape: Record<GalleryLitAirCardKind, GalleryLitAirTile[]>;
  readonly mote: GalleryLitAirTile;
  readonly emberCore: GalleryLitAirTile;
  readonly emberHalo: GalleryLitAirTile;
  /** The map's height as the layout gives it (texels). */
  readonly height: number;
}

/**
 * Lays the map's tiles out as the script did: density strips, shape tiles, spark tiles, each kind in the table's order,
 * on shelves left to right, top to bottom.
 */
export function galleryLitAirMapTiles(): GalleryLitAirMapTiles {
  const M = GALLERY_LIT_AIR_MAP;
  const kinds = Object.keys(M.kinds) as GalleryLitAirCardKind[];
  const sizes: Array<readonly [number, number]> = [];
  for (const k of kinds) for (let i = 0; i < M.kinds[k].count; i++) sizes.push(M.kinds[k].density);
  for (const k of kinds) for (let i = 0; i < M.kinds[k].count; i++) sizes.push(M.kinds[k].shape);
  for (let i = 0; i < 3; i++) sizes.push([M.spark, M.spark]);
  let x = 0;
  let y = 0;
  let row = 0;
  const at: Array<[number, number]> = [];
  for (const [w0, h0] of sizes) {
    const w = w0 + 2 * M.gutter;
    const h = h0 + 2 * M.gutter;
    if (x + w > M.width) {
      x = 0;
      y += row;
      row = 0;
    }
    at.push([x + M.gutter, y + M.gutter]);
    x += w;
    row = Math.max(row, h);
  }
  let height = y + row;
  height += height % 2;
  const tile = (i: number): GalleryLitAirTile => [
    at[i][0] / M.width,
    at[i][1] / height,
    sizes[i][0] / M.width,
    sizes[i][1] / height,
  ];
  const density = { sheet: [], bank: [], veil: [] } as Record<GalleryLitAirCardKind, GalleryLitAirTile[]>;
  const shape = { sheet: [], bank: [], veil: [] } as Record<GalleryLitAirCardKind, GalleryLitAirTile[]>;
  let n = 0;
  for (const k of kinds) for (let i = 0; i < M.kinds[k].count; i++) density[k].push(tile(n++));
  for (const k of kinds) for (let i = 0; i < M.kinds[k].count; i++) shape[k].push(tile(n++));
  return { density, shape, mote: tile(n), emberCore: tile(n + 1), emberHalo: tile(n + 2), height };
}

// --- 1. Diagonal inward-and-downward volumetric torch light-fans (world-anchored, never slide with view) ---

const FAN_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPos = viewMatrix * wp;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// A fan sheet's own program fades it to exactly nothing within AIR_FAN_NEAR_FADE_M of the camera, a dust bank's
// and a haze veil's within AIR_DUST_NEAR_FADE_M (proxFade in the programs below, which take the two numbers from
// here). Walking through such a card, all of it that is on screen lies inside that distance: every one of its
// pixels comes out as nothing, yet each is worked out in full. So, before each draw, the card is cut to what this
// camera can see, and if the farthest point of that piece is inside the fade distance the draw is made empty
// (skipCardInsideItsNearFade, further down). Only the cost falls; the pictures are measured in reports/gallery,
// quality 3, win-back 3.
export const AIR_FAN_NEAR_FADE_M = 2.4;
export const AIR_DUST_NEAR_FADE_M = 1.8;

/**
 * The torch light fans' made pieces (parts row gallery.wall-torches-in-holders), as
 * pipeline/blender/gallery_hall/make_torch_fan.py makes them: the two cards a fan is drawn on (torch_fan_cards.glb)
 * and the map of a fan's body (torch_fan_body.png). The page has no card and no body of its own: with no model
 * and no map, no fan. Any other model is refused.
 */
export const GALLERY_TORCH_FAN = {
  /** From the architecture folder, where the loader reads. */
  glb: '../air/torch_fan_cards.glb',
  map: '../air/maps/torch_fan_body.png',
  /** The card of the first pair of torches and the card of the others: its name in the model, wide and long (m). */
  near: { name: 'gallery_torch_fan_near', size: [3.8, 4.4] },
  mid: { name: 'gallery_torch_fan_mid', size: [4.4, 5.4] },
  trianglesEach: 2,
  /** The map: texels across (from the fan's middle line out to dxFull half-spreads) and down (torch to foot). */
  width: 64,
  height: 128,
  dxFull: 2,
  /** The light a texel of 255 stands for; a texel holds the square root of its share of this. */
  full: 0.5089,
} as const;

const FAN_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uFlicker;
  uniform float uOpacity;
  uniform sampler2D uMap; // the made map (torch_fan_body.png): the fan's body
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    if (uFlicker <= 0.001) discard;

    // Fade strictly to 0 at grazing angles AND near-camera proximity so edge-on planes NEVER draw hard streaks
    // (fixes both the mid-hall hard crossed beam edges and the stray yellow streaks at King 7's lower left!)
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float viewFade = smoothstep(0.22, 0.78, ndv);
    float camDist = length(cameraPosition - vWorldPos);
    float proxFade = smoothstep(${AIR_FAN_NEAR_FADE_M.toFixed(1)}, 5.4, camDist);

    // Torch apex sits at top-center (u = 0.5, v = 1.0); soft broad fan spreads downward & inward into floor dust
    float down = clamp(1.0 - vUv.y, 0.0, 1.0);
    // round 15: no two alike. Each torch's scatter has its own width, leans its own way and wanders as it falls
    float own = fract(uSeed * 0.618);
    float halfSpread = mix(0.36, 0.88 + 0.22 * own, pow(down, 0.8));
    float lean = (0.1 * sin(uSeed * 1.9) + 0.07 * sin(down * 4.6 + uSeed * 3.1)) * down;
    float dx = abs(vUv.x - 0.5 - lean) / max(halfSpread, 0.08);
    // a feathered body: no edge to the fan, only a soft falling away to each side; faint by the torch, a long soft
    // tail that thins along its length and is gone before the foot (rounds 15 to 18). The body is the made map's:
    // read at this point's place across the fan's own spread and down its length, a texel's middle on each end
    float made = texture2D(uMap, vec2(
      (min(dx, ${GALLERY_TORCH_FAN.dxFull.toFixed(1)}) * ${((GALLERY_TORCH_FAN.width - 1) / GALLERY_TORCH_FAN.dxFull).toFixed(1)} + 0.5) / ${GALLERY_TORCH_FAN.width.toFixed(1)},
      (down * ${(GALLERY_TORCH_FAN.height - 1).toFixed(1)} + 0.5) / ${GALLERY_TORCH_FAN.height.toFixed(1)})).r;
    float beamShape = made * made * ${GALLERY_TORCH_FAN.full.toFixed(4)} * (0.6 + 0.55 * own);

    // faint by the torch and the king behind it, strongest out over the aisle
    // round 15 take 2: the scatter hangs by the torches and the columns and never reaches the middle of the aisle
    // where in the hall a fan may show is the page's (the body's rise from the torch is in the made map)
    float apexFade = (1.0 - 0.4 * smoothstep(2.8, 3.5, abs(vWorldPos.x))) * smoothstep(0.8, 2.5, abs(vWorldPos.x));
    // a long soft tail: the beam thins along its length and dies into the floor's haze, never at an edge
    // round 16: no glow hung in the air by a torch, only a faint long catch of light that thickens toward the floor
    // round 18 take 3: the catch of light stays up in the air by the torches and is gone 0.6 m above the floor, so
    // no soft bright patch stands on the floor beside the sand mound
    // the tail's own falling away is in the made map; that it is gone above the floor is the hall's, kept here
    float tailFade = smoothstep(-2.9, -1.7, vWorldPos.y);
    float border = smoothstep(0.0, 0.32, vUv.x) * smoothstep(1.0, 0.68, vUv.x);

    // Soft multi-ray atmospheric glow inside a golden V-shaft wedge (matches LOOK's mid-hall diagonal beams)
    float rayAngle = (vUv.x - 0.5) / max(0.18 + down * 0.82, 0.18);
    float t = uTimeS * 0.18;
    float r1 = 0.5 + 0.5 * sin(rayAngle * 23.0 + uSeed * 2.3 + t * 0.512);
    float r2 = 0.5 + 0.5 * cos(rayAngle * 39.0 - uSeed * 1.7 - t * 0.818);
    float r3 = 0.5 + 0.5 * sin(rayAngle * 11.5 + uSeed * 4.1 + t * 0.371);
    float streakCore = pow(clamp(r1 * 0.58 + r2 * 0.27 + r3 * 0.15, 0.0, 1.0), 1.30);
    // round 12: the shafts read as shafts, bright rays and dimmer air between them, inside the same soft body
    // round 13: one wide dusty scatter, the rays inside it only just told apart
    // round 14: shafts that read as shafts, between round 12's hard stripes and round 13's blur
    float rays = 0.92 + 0.1 * streakCore;

    vec3 w = vWorldPos * 1.05;
    float dust = 0.6
      + 0.3 * sin(w.x * 1.8 + w.y * 1.4 - t * 1.4142 + uSeed)
      + 0.14 * cos(w.z * 2.0 - w.y * 1.3 + t * 1.7321 + uSeed * 2.1);

    // Warm golden-amber volumetric rays in linear space (renders as LOOK's warm amber-gold V-shafts in sRGB)
    vec3 col = mix(vec3(0.86, 0.5, 0.22), vec3(0.95, 0.61, 0.29), exp(-down * 1.6));
    float alpha = beamShape * apexFade * tailFade * border * viewFade * proxFade * rays * dust * uFlicker * uOpacity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// --- 2. Drifting dust motes in each lit torch pool (1 draw call for all 16 torches) ---

const MOTE_VERT = /* glsl */ `
  attribute vec3 aAnchor;
  attribute vec4 aParams; // x = rad, y = heightOff, z = angle0, w = speed/size seed
  attribute float aTorchIdx;
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uFlicker[16];
  uniform vec4 uViewport; // the picture being drawn into, in pixels: its corner (x, y) and its size (z, w)
  uniform float uGrid; // how many steps to a pixel the rasterizer places a point by (16 with 4 sub-pixel bits)
  varying float vBright;
  varying vec3 vCard; // the card on screen: its middle (x, y) and its side (z), in pixels

  void main() {
    vCard = vec3(0.0, 0.0, 1.0);
    int idx = int(aTorchIdx + 0.5);
    float flk = uFlicker[idx];
    if (flk <= 0.005) {
      vBright = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    float s = aParams.w * 19.31 + uSeed * 0.73;
    float t = uTimeS * (0.14 + aParams.w * 0.12);

    // Continuous non-looping 3D drift inside the torch's pool of light
    float dx = sin(t * 1.4142 + s) * 0.24 + cos(t * 0.7321 + s * 1.7) * 0.14;
    float dy = sin(t * 1.1180 + s * 2.3) * 0.18 + cos(t * 0.6180 + s * 0.9) * 0.10;
    float dz = cos(t * 1.3161 + s * 1.3) * 0.24 + sin(t * 0.8660 + s * 2.1) * 0.14;

    float ang = aParams.z;
    vec3 offset = vec3(
      cos(ang) * aParams.x + dx,
      aParams.y + dy,
      sin(ang) * aParams.x + dz
    );
    vec3 pos = aAnchor + offset;
    pos.x = clamp(pos.x, -3.55, 3.55);
    pos.y = clamp(pos.y, -3.42, 1.65);

    float dist = length(pos - aAnchor);
    float falloff = exp(-dist * dist * 0.26);
    float twinkle = 0.58 + 0.42 * sin(uTimeS * 1.85 + s * 3.7);
    vBright = flk * falloff * twinkle;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float sz = (0.026 + 0.032 * fract(aParams.w * 7.13)) * (360.0 / max(-mvPos.z, 0.4));
    // The card stands square to the screen about the mote's place, sz pixels across: 8 at most, and 1 at least,
    // which is the smallest the point it replaces was ever drawn. The made card's own UV (lit_air_mote_cards.glb)
    // says which corner this is: (0, 0) the top left, (1, 1) the bottom right.
    float side = clamp(sz, 1.0, 8.0);
    vec2 corner = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
    // the card's middle on screen, on the rasterizer's sub-pixel grid, where a point's own coordinate is counted from
    vec2 mid = floor((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uViewport.zw * uGrid + 0.5) / uGrid;
    vCard = vec3(uViewport.xy + mid, side);
    gl_Position.xy += corner * (side / uViewport.zw) * gl_Position.w;
  }
`;

const MOTE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uMoteAt;
  varying float vBright;
  varying vec3 vCard;

  void main() {
    if (vBright <= 0.004) discard;
    // where this pixel lies on the card, as the card's UV runs ((0, 0) its top left corner, (1, 1) its bottom
    // right), worked out from the card's middle and side, which is how a point's own coordinate is worked out
    vec2 at = vec2(0.5) + vec2(gl_FragCoord.x - vCard.x, vCard.y - gl_FragCoord.y) / vCard.z;
    // the mote's soft body is the made map's (lit_air_dust.png, the mote tile), laid on the made card
    float soft = texture2D(uMap, uMoteAt.xy + at * uMoteAt.zw).r;
    if (soft <= 0.0) discard;
    vec3 col = vec3(0.98, 0.84, 0.56) * vBright * 1.55;
    gl_FragColor = vec4(col, soft * clamp(vBright * 0.95, 0.0, 0.95));
  }
`;

// --- 3. Low rolling flagstone dust (ground layers + staggered floor-hugging cross-aisle billows), side-lit by active torches ONLY ---

const ROLLING_DUST_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPos = viewMatrix * wp;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ROLLING_DUST_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uOpacity;
  uniform float uMode; // 0 = horizontal ground roll, 1 = vertical floor-hugging billowing bank, 2 = shaped mid-hall veil
  uniform vec3 uTorchPos[16];
  uniform float uTorchInt[16];
  uniform sampler2D uMap; // the made map (lit_air_dust.png): every card's dust and its still shape
  uniform vec4 uShapeAt; // the card's shape tile: x, y, width, height in the map
  uniform vec4 uDensityAt; // the card's density strip, likewise
  uniform vec4 uAlong; // how far along its strip a point of the card reads: start, per u, per v, per second
  uniform vec3 uAcross; // and how far across it: start, per u, per v
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    // Accumulate warm side-scatter strictly from active lit torches — ZERO constant floor!
    float lightSum = 0.0;
    for (int i = 0; i < 16; i++) {
      float ti = uTorchInt[i];
      if (ti <= 0.001) continue;
      vec3 toTorch = uTorchPos[i] - vWorldPos;
      float d2 = dot(toTorch, toTorch);
      float maxD2 = (uMode > 1.5) ? 100.0 : 64.0;
      if (d2 > maxD2) continue; // Strict cutoff -> unlit far end above floor stays pitch black!
      vec3 L = toTorch * inversesqrt(max(d2, 0.05));
      float sideBoost = mix(0.60, 1.45, clamp(1.0 - abs(L.y), 0.0, 1.0));
      float atten = (uMode > 1.5)
        ? (1.0 / (1.0 + 0.055 * d2 + 0.0008 * d2 * d2))
        : (1.0 / (1.0 + 0.18 * d2 + 0.012 * d2 * d2));
      lightSum += ti * atten * sideBoost;
    }

    if (lightSum <= 0.004) discard;

    // The dust and the card's shape (thicker at the pillars' feet, soft edges, a bank's or veil's torn top) are the
    // made map's; the dust slides along its strip, which goes round.
    float shape = texture2D(uMap, uShapeAt.xy + vUv * uShapeAt.zw).r * ${GALLERY_LIT_AIR_MAP.shapeFull.toFixed(1)};
    vec2 at = vec2(fract(uAlong.x + dot(vUv, uAlong.yz) + uAlong.w * uTimeS), uAcross.x + dot(vUv, uAcross.yz));
    float density = texture2D(uMap, uDensityAt.xy + at * uDensityAt.zw).r;

    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float camDist = length(cameraPosition - vWorldPos);
    float proxFade = (uMode < 0.5) ? 1.0 : smoothstep(${AIR_DUST_NEAR_FADE_M.toFixed(1)}, 3.8, camDist);

    // How the card thins seen edge-on and close to the eye
    float seen = 1.0;
    if (uMode < 0.5) {
      seen = smoothstep(0.01, 0.10, ndv);
    } else if (uMode < 1.5) {
      seen = pow(clamp(ndv, 0.0, 1.0), 0.78) * proxFade;
    } else {
      seen = pow(clamp(ndv, 0.0, 1.0), 1.05) * proxFade;
    }

    float lightGain = (uMode > 1.5) ? clamp(lightSum * 1.85, 0.0, 0.55) : clamp(lightSum * 1.55, 0.0, 0.92);
    float alpha = density * shape * seen * lightGain * uOpacity;
    if (alpha < 0.002) discard;

    // Warm golden-amber firelit desert dust in linear space (sRGB G/R ~ 0.62 matching LOOK)
    vec3 col = mix(vec3(0.84, 0.34, 0.07), vec3(0.98, 0.46, 0.11), clamp(lightSum * 1.05, 0.0, 1.0));
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// --- 4. Deterministic low near-field drifting embers (LOOK foreground sparks near plinths & flagstones) ---

const EMBER_VERT = /* glsl */ `
  attribute vec3 aBasePos;
  attribute vec4 aSeedParams; // x = speed, y = phase, z = size, w = driftAmp
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uFireGain;
  uniform vec4 uViewport; // the picture being drawn into, in pixels: its corner (x, y) and its size (z, w)
  uniform float uGrid; // how many steps to a pixel the rasterizer places a point by (16 with 4 sub-pixel bits)
  varying float vGlow;
  varying float vTilt;
  varying vec3 vCard; // the card on screen: its middle (x, y) and its side (z), in pixels

  void main() {
    vCard = vec3(0.0, 0.0, 1.0);
    if (uFireGain <= 0.005) {
      vGlow = 0.0;
      vTilt = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    float p = aSeedParams.y * 23.17 + uSeed * 1.13;
    float t = uTimeS * (0.22 + aSeedParams.x * 0.32);

    // Non-looping gentle upward & lateral curl over the flagstones and plinths
    float cycle = fract(t * 0.28 + aSeedParams.y);
    float rise = cycle * 1.35;
    float swayX = sin(t * 1.4142 + p) * aSeedParams.w + cos(t * 0.7321 + p * 1.9) * (aSeedParams.w * 0.5);
    float swayZ = cos(t * 1.1180 + p * 1.3) * aSeedParams.w;

    vec3 pos = aBasePos + vec3(swayX, rise, swayZ);
    float lifeFade = smoothstep(0.0, 0.14, cycle) * (1.0 - smoothstep(0.68, 1.0, cycle));
    float pulse = 0.68 + 0.32 * sin(uTimeS * 5.3 + p * 4.1);
    // no two alike: each spark has its own brightness and size
    float own = fract(p * 3.17);
    float big = fract(p * 7.31);
    vGlow = uFireGain * lifeFade * pulse * (0.42 + 0.9 * own);
    vTilt = sin(p * 3.7) * 0.45;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float sz = aSeedParams.z * (0.4 + 1.5 * big * big) * (440.0 / max(-mvPos.z, 0.5));
    // The card stands square to the screen about the ember's place, sz pixels across: 17 at most and 1.4 at least,
    // as the point it replaces was drawn. The made card's own UV (near_field_ember_cards.glb) says which corner
    // this is: (0, 0) the top left, (1, 1) the bottom right.
    float side = clamp(sz, 1.4, 17.0);
    vec2 corner = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
    // the card's middle on screen, on the rasterizer's sub-pixel grid, where a point's own coordinate is counted from
    vec2 mid = floor((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uViewport.zw * uGrid + 0.5) / uGrid;
    vCard = vec3(uViewport.xy + mid, side);
    gl_Position.xy += corner * (side / uViewport.zw) * gl_Position.w;
  }
`;

const EMBER_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uCoreAt;
  uniform vec4 uHaloAt;
  varying float vGlow;
  varying float vTilt;
  varying vec3 vCard;

  void main() {
    if (vGlow <= 0.01) discard;
    // where this pixel lies on the card, as the card's UV runs ((0, 0) its top left corner, (1, 1) its bottom
    // right), worked out from the card's middle and side, which is how a point's own coordinate is worked out
    vec2 at = vec2(0.5) + vec2(gl_FragCoord.x - vCard.x, vCard.y - gl_FragCoord.y) / vCard.z;
    vec2 d = at * 2.0 - 1.0;
    // Slight vertical elongation like LOOK's rising near-field embers (4x10 px streaks)
    float ca = cos(vTilt);
    float sa = sin(vTilt);
    vec2 rot = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca);
    vec2 stretched = vec2(rot.x * 1.85, rot.y * 0.92);
    if (max(abs(stretched.x), abs(stretched.y)) > 1.0) discard;

    // the ember's core and halo are the made map's (lit_air_dust.png, the two ember tiles), laid on the made card
    vec2 uv = stretched * 0.5 + 0.5;
    float core = texture2D(uMap, uCoreAt.xy + uv * uCoreAt.zw).r;
    float halo = texture2D(uMap, uHaloAt.xy + uv * uHaloAt.zw).r;
    if (core + halo <= 0.0) discard;
    vec3 col = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.72, 0.20), core) * (1.75 + 1.55 * core) * vGlow;
    float alpha = clamp((halo * 0.88 + core * 0.45) * vGlow, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

/** The made ember cards (parts row gallery.near-field-embers): pipeline/blender/gallery_hall/make_near_field_ember_cards.py. */
export const GALLERY_NEAR_FIELD_EMBER_CARDS = {
  glb: '/assets/gallery/air/near_field_ember_cards.glb',
  mesh: 'gallery_near_field_ember_cards',
  /** Each ember a card of four points and two triangles. */
  cards: 230,
} as const;

/**
 * Reads the made ember cards out of a loaded near_field_ember_cards.glb: the model's own mesh, with its place, its UV
 * set and the numbers each point is moved by (where its rise starts, its speed, phase, size and sway), under the
 * names the embers' program reads them by. Throws when the model is not the made one; the page has no cards of its own.
 */
export function readGalleryNearFieldEmberCards(scene: THREE.Object3D): THREE.BufferGeometry {
  const url = GALLERY_NEAR_FIELD_EMBER_CARDS.glb;
  const made = scene.getObjectByName(GALLERY_NEAR_FIELD_EMBER_CARDS.mesh);
  if (!(made instanceof THREE.Mesh) || !(made.geometry instanceof THREE.BufferGeometry)) {
    throw new Error(`near_field_ember_cards.glb missing its mesh (${url})`);
  }
  const geo: THREE.BufferGeometry = made.geometry;
  const posAttr = geo.getAttribute('position');
  const uvAttr = geo.getAttribute('uv');
  const baseAttr = geo.getAttribute('_ember_base');
  const spd = geo.getAttribute('_ember_speed');
  const phs = geo.getAttribute('_ember_phase');
  const siz = geo.getAttribute('_ember_size');
  const drf = geo.getAttribute('_ember_drift_amp');
  const count = GALLERY_NEAR_FIELD_EMBER_CARDS.cards * 4;
  if (!posAttr || !uvAttr || !baseAttr || !spd || !phs || !siz || !drf || !geo.index) {
    throw new Error(`near_field_ember_cards.glb missing expected point attributes (${url})`);
  }
  for (const attr of [posAttr, uvAttr, baseAttr, spd, phs, siz, drf]) {
    if (attr.count !== count) {
      throw new Error(`near_field_ember_cards.glb is not ${GALLERY_NEAR_FIELD_EMBER_CARDS.cards} cards (${url})`);
    }
  }
  const packed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    packed[i * 4 + 0] = spd.getX(i);
    packed[i * 4 + 1] = phs.getX(i);
    packed[i * 4 + 2] = siz.getX(i);
    packed[i * 4 + 3] = drf.getX(i);
  }
  geo.setAttribute('aBasePos', baseAttr);
  geo.setAttribute('aSeedParams', new THREE.BufferAttribute(packed, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, GALLERY_BOUNDS.floorLevel + 0.8, -77.5), 14);
  return geo;
}

// --- Cards that fade to nothing close to the camera are not drawn where the camera sees only that part ---
/** Kept inside the fade distance by this much, so a rounding difference can never hide a pixel that would show. */
const AIR_NEAR_FADE_MARGIN_M = 0.002;

const cullFrustum = new THREE.Frustum();
const cullMatrix = new THREE.Matrix4();
const cullEye = new THREE.Vector3();
const cullPoolA: THREE.Vector3[] = Array.from({ length: 12 }, () => new THREE.Vector3());
const cullPoolB: THREE.Vector3[] = Array.from({ length: 12 }, () => new THREE.Vector3());

/**
 * The greatest distance from the camera to any point of the flat four-cornered card (corners in world space, in
 * order round the card) that lies inside the camera's view; -1 when none of it does.
 */
export function farthestSeenPointOfCard(corners: readonly THREE.Vector3[], camera: THREE.Camera): number {
  cullMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  cullFrustum.setFromProjectionMatrix(cullMatrix);
  cullEye.setFromMatrixPosition(camera.matrixWorld);
  let from = cullPoolA;
  let to = cullPoolB;
  let count = corners.length;
  for (let i = 0; i < count; i++) from[i].copy(corners[i]);
  for (const plane of cullFrustum.planes) {
    // one cut of the piece by one side of the view (Sutherland-Hodgman); a cut adds at most one corner
    let kept = 0;
    for (let i = 0; i < count; i++) {
      const a = from[i];
      const b = from[(i + 1) % count];
      const da = plane.distanceToPoint(a);
      const db = plane.distanceToPoint(b);
      if (da >= 0) to[kept++].copy(a);
      if (da >= 0 !== db >= 0) to[kept++].copy(a).lerp(b, da / (da - db));
    }
    count = kept;
    if (count === 0) return -1;
    const swap = from;
    from = to;
    to = swap;
  }
  let farthest = 0;
  for (let i = 0; i < count; i++) farthest = Math.max(farthest, from[i].distanceTo(cullEye));
  return farthest;
}

/** The four corners of a four-cornered card of two triangles, in its own space, in order round it. */
function cornersRound(geometry: THREE.BufferGeometry): THREE.Vector3[] {
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  // corners 0, 1, 3, 2 go round a plane of one segment, and round the made cards, whose corners stand in that order
  return [0, 1, 3, 2].map((i) => new THREE.Vector3().fromBufferAttribute(position, i));
}

/**
 * The floor dust banks' cards as they were made in Blender (parts row gallery.floor-dust-bank): one card's shape
 * (floor_dust_bank.glb, hung ten times) and where the model stands each. The dust on them is the lit dust map's.
 */
export interface GalleryFloorDustBankCards {
  readonly geometry: THREE.BufferGeometry;
  /** Each card's foot's middle (world metres), as the model has it, in the cards' order. */
  readonly positions: readonly THREE.Vector3[];
}

/** What the made model holds (pipeline/blender/gallery_hall/make_floor_dust_bank.py): any other is refused. */
export const GALLERY_FLOOR_DUST_BANK = {
  /** From the architecture folder, where the loader reads. */
  glb: '../air/floor_dust_bank.glb',
  /** Each card's name in the model, before its number. */
  name: 'gallery_floor_dust_bank_',
  /** Where each card stands along the hall (world z, m). */
  z: [-73.2, -75.0, -76.8, -78.6, -80.4, -82.2, -84.0, -85.8, -87.6, -89.2],
  trianglesEach: 2,
} as const;

interface WaitingFloorDustBanks {
  readonly cards: readonly THREE.Mesh[];
  /** Each card's four corners in its own space, as the near-fade rule reads them. */
  readonly corners: readonly (readonly THREE.Vector3[])[];
}
// Every set of floor dust banks hung so far that has no cards yet (createGalleryLitAir adds its own, dispose takes it out).
const FLOOR_DUST_BANKS_AWAITING_CARDS = new Set<WaitingFloorDustBanks>();

/**
 * What a bank holds until its made card is hung: no corner at all, so nothing is drawn. It names the three things a
 * made card has (place, facing, UV), each empty, so that the renderer picks for a waiting bank the very program it
 * uses for the made card and the other dust cards (a geometry with nothing named would get a program of its own).
 */
function noCardYet(): THREE.BufferGeometry {
  const none = new THREE.BufferGeometry();
  none.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  none.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(0), 3));
  none.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(0), 2));
  return none;
}

/** Reads the made cards out of the model's scene; refuses a model that is not the one the script makes. */
export function readGalleryFloorDustBankCards(scene: THREE.Object3D): GalleryFloorDustBankCards {
  const D = GALLERY_FLOOR_DUST_BANK;
  let meshes = 0;
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes++;
  });
  scene.updateMatrixWorld(true);
  const cards = D.z.map((_, k) => scene.getObjectByName(`${D.name}${k}`) as THREE.Mesh | undefined);
  const geometry = cards[0]?.geometry;
  const has = geometry?.attributes;
  // ten cards by name and no other mesh, all of one shape: four corners, two triangles, a UV set and a facing
  if (
    !geometry ||
    meshes !== D.z.length ||
    has?.position?.count !== 4 ||
    geometry.index?.count !== D.trianglesEach * 3 ||
    !has.uv ||
    !has.normal ||
    cards.some((card) => card?.geometry !== geometry)
  ) {
    throw new Error(`gallery lit air: ${D.glb} is not the model as it was made`);
  }
  return { geometry, positions: cards.map((card) => card!.getWorldPosition(new THREE.Vector3())) };
}

/** Hangs the made cards on every set of floor dust banks that waits for them: the model's shape, at the model's places. */
export function hangGalleryFloorDustBankCards(made: GalleryFloorDustBankCards): void {
  const round = cornersRound(made.geometry);
  for (const waiting of FLOOR_DUST_BANKS_AWAITING_CARDS) {
    waiting.cards.forEach((card, k) => {
      card.geometry.dispose();
      card.geometry = made.geometry;
      card.position.copy(made.positions[k]);
      waiting.corners[k].forEach((corner, i) => corner.copy(round[i]));
    });
  }
  FLOOR_DUST_BANKS_AWAITING_CARDS.clear();
}

/** The torch light fans as they were made in Blender: the two cards' shapes and the map of a fan's body. */
export interface GalleryTorchFanMade {
  readonly near: THREE.BufferGeometry;
  readonly mid: THREE.BufferGeometry;
  readonly body: THREE.Texture;
}

interface WaitingTorchFans {
  /** The map's place in every fan's program: empty until the made map is hung. */
  readonly body: { value: THREE.Texture | null };
  readonly sheets: readonly THREE.Mesh[];
  /** Which card each sheet takes. */
  readonly kinds: readonly ('near' | 'mid')[];
  /** Each sheet's four corners in its own space, as the near-fade rule reads them. */
  readonly corners: readonly (readonly THREE.Vector3[])[];
}
// Every set of torch fans hung so far that has no cards yet (createGalleryLitAir adds its own, dispose takes it out).
const TORCH_FANS_AWAITING_CARDS = new Set<WaitingTorchFans>();

/** Reads the made cards out of the model's scene and takes the made map; refuses any but what the script makes. */
export function readGalleryTorchFanCards(scene: THREE.Object3D, body: THREE.Texture): GalleryTorchFanMade {
  const F = GALLERY_TORCH_FAN;
  let meshes = 0;
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes++;
  });
  const card = (kind: 'near' | 'mid'): THREE.BufferGeometry | undefined => {
    const mesh = scene.getObjectByName(F[kind].name) as THREE.Mesh | undefined;
    const geometry = mesh?.geometry;
    const has = geometry?.attributes;
    // four corners, two triangles, a UV set and a facing, and nothing else that would ask a program of its own
    if (
      !mesh ||
      !geometry ||
      has?.position?.count !== 4 ||
      geometry.index?.count !== F.trianglesEach * 3 ||
      !has.uv ||
      !has.normal ||
      Object.keys(has).length !== 3 ||
      mesh.position.lengthSq() !== 0 ||
      !mesh.quaternion.equals(new THREE.Quaternion()) ||
      !mesh.scale.equals(new THREE.Vector3(1, 1, 1))
    ) {
      return undefined;
    }
    return geometry;
  };
  const [near, mid] = [card('near'), card('mid')];
  if (!near || !mid || meshes !== 2) throw new Error(`gallery lit air: ${F.glb} is not the model as it was made`);
  // (the map is held to the script by its file: src/world/gallery/torchFanModel.test.ts reads it texel by texel)
  // the body is read between its texels' middles as it stands, top row first, never from a smaller copy
  body.generateMipmaps = false;
  body.minFilter = THREE.LinearFilter;
  body.magFilter = THREE.LinearFilter;
  body.anisotropy = 1;
  body.needsUpdate = true;
  return { near, mid, body };
}

/** Hangs the made cards and the made map on every set of torch fans that waits for them. */
export function hangGalleryTorchFanCards(made: GalleryTorchFanMade): void {
  const round = { near: cornersRound(made.near), mid: cornersRound(made.mid) };
  for (const waiting of TORCH_FANS_AWAITING_CARDS) {
    waiting.body.value = made.body;
    waiting.sheets.forEach((sheet, k) => {
      const kind = waiting.kinds[k];
      sheet.geometry.dispose();
      sheet.geometry = made[kind];
      waiting.corners[k].forEach((corner, i) => corner.copy(round[kind][i]));
    });
  }
  TORCH_FANS_AWAITING_CARDS.clear();
}

/**
 * Makes the draw of `card` empty whenever all of it that the camera sees lies inside `fadeM`, where `own` (the
 * card's own program) fades it to nothing. Any other material on the card (a view that swaps materials) is drawn
 * as before. The geometry may be shared: the range is set again before every draw. `own4` are the card's corners in
 * its own space, in order round it (read from its geometry when not given).
 */
function skipCardInsideItsNearFade(
  card: THREE.Mesh,
  own: THREE.Material,
  fadeM: number,
  own4: readonly THREE.Vector3[] = cornersRound(card.geometry),
): void {
  const corners = own4.map(() => new THREE.Vector3());
  card.onBeforeRender = (_renderer, _scene, camera, geometry, material) => {
    let empty = false;
    if (material === own) {
      for (let i = 0; i < 4; i++) corners[i].copy(own4[i]).applyMatrix4(card.matrixWorld);
      const farthest = farthestSeenPointOfCard(corners, camera);
      empty = farthest < 0 || farthest <= fadeM - AIR_NEAR_FADE_MARGIN_M;
    }
    geometry.setDrawRange(0, empty ? 0 : Infinity);
  };
  // the whole card again as soon as the draw is made, so nothing else that reads the geometry ever sees it empty
  card.onAfterRender = (_renderer, _scene, _camera, geometry) => {
    geometry.setDrawRange(0, Infinity);
  };
}

/** The made mote cards (parts row gallery.lit-air-motes): pipeline/blender/gallery_hall/make_lit_air_mote_cards.py. */
export const GALLERY_LIT_AIR_MOTE_CARDS = {
  glb: LIT_AIR_MOTES_URL,
  mesh: 'gallery_lit_air_mote_cards',
  /** 16 torches x 48 motes, each a card of four points and two triangles. */
  cards: 768,
} as const;

/**
 * Reads the made mote cards out of a loaded lit_air_mote_cards.glb: the model's own mesh, with its place, its UV set
 * and the numbers each point is moved by (its pool's anchor, its four drift numbers, its torch), under the names the
 * motes' program reads them by. Throws when the model is not the made one; the page has no cards of its own.
 */
export function readGalleryLitAirMoteCards(scene: THREE.Object3D): THREE.BufferGeometry {
  const made = scene.getObjectByName(GALLERY_LIT_AIR_MOTE_CARDS.mesh);
  if (!(made instanceof THREE.Mesh) || !(made.geometry instanceof THREE.BufferGeometry)) {
    throw new Error(`lit_air_mote_cards.glb missing its mesh (${LIT_AIR_MOTES_URL})`);
  }
  const geo: THREE.BufferGeometry = made.geometry;
  const posAttr = geo.getAttribute('position');
  const uvAttr = geo.getAttribute('uv');
  const anchorAttr = geo.getAttribute('_mote_anchor');
  const p0 = geo.getAttribute('_mote_p0');
  const p1 = geo.getAttribute('_mote_p1');
  const p2 = geo.getAttribute('_mote_p2');
  const p3 = geo.getAttribute('_mote_p3');
  const ti = geo.getAttribute('_mote_torch_idx');
  const count = GALLERY_LIT_AIR_MOTE_CARDS.cards * 4;
  if (!posAttr || !uvAttr || !anchorAttr || !p0 || !p1 || !p2 || !p3 || !ti || !geo.index) {
    throw new Error(`lit_air_mote_cards.glb missing expected point attributes (${LIT_AIR_MOTES_URL})`);
  }
  for (const attr of [posAttr, uvAttr, anchorAttr, p0, p1, p2, p3, ti]) {
    if (attr.count !== count) {
      throw new Error(`lit_air_mote_cards.glb is not ${GALLERY_LIT_AIR_MOTE_CARDS.cards} cards (${LIT_AIR_MOTES_URL})`);
    }
  }
  const packedParams = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    packedParams[i * 4 + 0] = p0.getX(i);
    packedParams[i * 4 + 1] = p1.getX(i);
    packedParams[i * 4 + 2] = p2.getX(i);
    packedParams[i * 4 + 3] = p3.getX(i);
  }
  geo.setAttribute('aAnchor', anchorAttr);
  geo.setAttribute('aParams', new THREE.BufferAttribute(packedParams, 4));
  geo.setAttribute('aTorchIdx', ti);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1.0, -88), 28);
  return geo;
}

export interface GalleryLitAirRig {
  readonly group: THREE.Group;
  readonly update: (states: readonly TorchFireState[], tick: number) => void;
  /** Ends when the made dust map (GALLERY_LIT_AIR_MAP) is in the cards and points; stills wait for it. */
  readonly mapsReady: Promise<void>;
  readonly dispose: () => void;
}

/**
 * Creates the gallery lit air system:
 * 1. Diagonal inward-and-downward volumetric light-fans inside each lit torch's pool (world-anchored, flicker-synced).
 * 2. Drifting dust motes in each lit torch pool (48 per pool, single draw call).
 * 3. Low rolling flagstone dust (horizontal ground layers + 6 staggered floor-hugging billowing banks, side-lit by active torches only).
 * 4. Shaped mid-hall haze veils strictly inside the lit zone (far end stays pitch dark).
 */
export function createGalleryLitAir(seed: number): GalleryLitAirRig {
  const group = new THREE.Group();
  group.name = 'gallery_lit_air_and_dust';

  const disposables: Array<{ dispose(): void }> = [];

  // The made dust map: one uniform shared by every card and both sets of points; empty until the map has come.
  const M = GALLERY_LIT_AIR_MAP;
  const tiles = galleryLitAirMapTiles();
  const dustMap: { value: THREE.Texture | null } = { value: null };
  const tileV4 = (t: GalleryLitAirTile): THREE.Vector4 => new THREE.Vector4(t[0], t[1], t[2], t[3]);
  let disposed = false;
  const ROLLING_FLOOR_DUST_GLB = '/assets/gallery/air/rolling_floor_dust.glb';
  let rollingDustReady: Promise<void> = Promise.resolve();
  const SHAPED_HAZE_VEIL_GLB = '/assets/gallery/air/shaped_haze_veil.glb';
  let shapedVeilReady: Promise<void> = Promise.resolve();
  // Ruling 538qb item 2: the air is never drawn without its map. Where the map is asked for (a page), the air is
  // hidden until the map has come as it was made. Refused in one try (capture, the film and tests), the read fails
  // naming the file, as the air's models do, and with it the hall's load. In live play the picture is asked again
  // without end at the download and this read stays open, so the hall waits for it (Ruling 538pa).
  const dustMapAsked = typeof window !== 'undefined' && typeof Image !== 'undefined';
  if (dustMapAsked) group.visible = false;
  const dustMapReady: Promise<void> =
    dustMapAsked
      ? new Promise<void>((resolve, reject) => {
          new THREE.TextureLoader().load(
            M.url,
            (tex) => {
              const img = tex.image as { width?: number; height?: number } | undefined;
              if (disposed || img?.width !== M.width || img?.height !== tiles.height) {
                if (!disposed) console.error(`gallery lit air: ${M.url} is not the map as it was made`);
                tex.dispose();
                resolve();
                return;
              }
              // a tile lies among the others and a strip goes round: the map is read as it stands, top row first,
              // never from a smaller copy
              tex.flipY = false;
              tex.colorSpace = THREE.NoColorSpace;
              tex.wrapS = THREE.ClampToEdgeWrapping;
              tex.wrapT = THREE.ClampToEdgeWrapping;
              tex.generateMipmaps = false;
              tex.minFilter = THREE.LinearFilter;
              tex.magFilter = THREE.LinearFilter;
              tex.anisotropy = 1;
              tex.needsUpdate = true;
              dustMap.value = tex;
              group.visible = true;
              resolve();
            },
            undefined,
            () => {
              console.error(`gallery lit air: ${M.url} did not load`);
              reject(new Error(`gallery lit air: ${M.url} did not load`));
            },
          );
        })
      : Promise.resolve();
  disposables.push({
    dispose: () => {
      disposed = true;
      dustMap.value?.dispose();
      dustMap.value = null;
    },
  });
  /** A card's uniforms from the map: its two tiles and how a point of it reads its strip. */
  const cardUniforms = (kind: GalleryLitAirCardKind, k: number) => {
    const [wide, other] = M.kinds[kind].size;
    return {
      uMap: dustMap,
      uShapeAt: { value: tileV4(tiles.shape[kind][k]) },
      uDensityAt: { value: tileV4(tiles.density[kind][k]) },
      // a floor sheet's strip starts at its far end (v = 1) and runs along the hall; a bank's or veil's runs across
      uAlong: {
        value:
          kind === 'sheet'
            ? new THREE.Vector4(M.window, 0, -M.window, M.driftAlongMS / (other / M.window))
            : new THREE.Vector4(0, M.window, 0, M.driftAcrossMS / (wide / M.window)),
      },
      uAcross: { value: kind === 'sheet' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1) },
    };
  };

  const fanMats: THREE.ShaderMaterial[] = [];
  const fanGroups: THREE.Group[] = [];

  // Fan cards: subtle near halo on pillar 1; wider golden V-shafts on mid-hall torches (pillars 2/3/4+)
  // angling downward & inward into the center aisle dust and framing the black far-end void in a V-shape.
  // The cards (built in Blender 4.5.17: torch_fan_cards.glb) and the body drawn on them (torch_fan_body.png) are
  // read with the rest of the made air, and the hall's loader hangs them (hangGalleryTorchFanCards above). Until
  // then, and where they are not read, no fan is drawn: the page has only the numbers by which a card will hang
  const fanBody: { value: THREE.Texture | null } = { value: null };
  const waitingFans: WaitingTorchFans = {
    body: fanBody,
    sheets: [] as THREE.Mesh[],
    kinds: [] as ('near' | 'mid')[],
    corners: [] as THREE.Vector3[][],
  };

  for (const t of GALLERY_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    const isMidHall = t.pillarNumber >= 2;
    const tSeed = (seed % 1000) * 0.7319 + t.index * 2.399963 + 3.17;
    const fanGroup = new THREE.Group();
    fanGroup.name = `gallery_air_fan_${t.side}_${t.pillarNumber}`;
    // Anchor apex around the burning torch flame so soft rays descend into the low floor haze
    fanGroup.position.set(t.firePoint[0] + inwardSign * 0.08, t.firePoint[1] + 0.10, t.firePoint[2]);
    // Mid-hall torches tilt ~46 deg inward & downward to form LOOK's golden V framing the black void
    fanGroup.rotation.z = inwardSign * (isMidHall ? 0.80 : 0.72);

    const mat = new THREE.ShaderMaterial({
      vertexShader: FAN_VERT,
      fragmentShader: FAN_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uSeed: { value: tSeed },
        uFlicker: { value: 0 },
        uOpacity: { value: isMidHall ? (t.side === 'right' ? 0.8 : 0.86) : 0.38 },
        uMap: fanBody,
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    disposables.push(mat);
    fanMats.push(mat);

    // 2 gently angled aisle-facing planes (no cross-hall edge-on planes that streak across close-up king cameras)
    const kind = isMidHall ? 'mid' : 'near';
    const [fanWide, fanLong] = GALLERY_TORCH_FAN[kind].size;
    for (let k = 0; k < 2; k++) {
      const sheet = new THREE.Mesh(noCardYet(), mat);
      sheet.rotation.y = (k === 0 ? -0.22 : 0.22) + inwardSign * 0.08;
      sheet.renderOrder = 6;
      sheet.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
      // top left, top right, foot right, foot left: round the card, from its top edge's middle (the torch)
      const fanCorners = [
        new THREE.Vector3(-fanWide / 2, 0, 0),
        new THREE.Vector3(fanWide / 2, 0, 0),
        new THREE.Vector3(fanWide / 2, -fanLong, 0),
        new THREE.Vector3(-fanWide / 2, -fanLong, 0),
      ];
      skipCardInsideItsNearFade(sheet, mat, AIR_FAN_NEAR_FADE_M, fanCorners);
      (waitingFans.sheets as THREE.Mesh[]).push(sheet);
      (waitingFans.kinds as ('near' | 'mid')[]).push(kind);
      (waitingFans.corners as THREE.Vector3[][]).push(fanCorners);
      disposables.push({ dispose: () => sheet.geometry.dispose() });
      fanGroup.add(sheet);
    }

    fanGroup.visible = false;
    group.add(fanGroup);
    fanGroups.push(fanGroup);
  }
  TORCH_FANS_AWAITING_CARDS.add(waitingFans);

  // --- 2. Drifting dust motes in each torch pool (single draw call; Blender-made cards, lit_air_mote_cards.glb) ---
  // until the made cards arrive the mesh holds no points, under the same attribute names
  const emptyMoteGeo = new THREE.BufferGeometry();
  emptyMoteGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  emptyMoteGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(0), 2));
  emptyMoteGeo.setAttribute('aAnchor', new THREE.BufferAttribute(new Float32Array(0), 3));
  emptyMoteGeo.setAttribute('aParams', new THREE.BufferAttribute(new Float32Array(0), 4));
  emptyMoteGeo.setAttribute('aTorchIdx', new THREE.BufferAttribute(new Float32Array(0), 1));
  emptyMoteGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1.0, -88), 28);

  const flickerUniform = new Array<number>(16).fill(0);
  const moteMat = new THREE.ShaderMaterial({
    vertexShader: MOTE_VERT,
    fragmentShader: MOTE_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uSeed: { value: (seed % 1000) * 0.7319 + 5.11 },
      uFlicker: { value: flickerUniform },
      uMap: dustMap,
      uMoteAt: { value: tileV4(tiles.mote) },
      uViewport: { value: new THREE.Vector4(0, 0, 1280, 720) },
      uGrid: { value: 16 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const motePoints = new THREE.Mesh(emptyMoteGeo, moteMat);
  motePoints.name = 'gallery_lit_air_motes';
  motePoints.frustumCulled = false;
  motePoints.renderOrder = 8;
  motePoints.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
  // a card is sized in pixels, as the point it replaces was: tell the program how large the picture being drawn is
  const moteViewport = new THREE.Vector4();
  let moteGridRead = false;
  motePoints.onBeforeRender = (renderer) => {
    if (!moteGridRead) {
      // the rasterizer's own sub-pixel grid, read once
      moteGridRead = true;
      const gl = renderer.getContext();
      const bits = gl.getParameter(gl.SUBPIXEL_BITS) as number | null;
      if (typeof bits === 'number' && bits >= 1 && bits <= 12) moteMat.uniforms.uGrid!.value = 2 ** bits;
    }
    renderer.getCurrentViewport(moteViewport);
    (moteMat.uniforms.uViewport!.value as THREE.Vector4).copy(moteViewport);
    moteMat.uniformsNeedUpdate = true;
  };
  group.add(motePoints);
  disposables.push(emptyMoteGeo, moteMat);

  // Ruling 538pg item 3: the four models of the air (motes, rolling floor dust, haze veil, ember cards) are reads
  // no section waits on. In live play a refused one is asked again without end at the download; meanwhile its
  // mesh keeps the empty shape it was mounted with, so that part of the air is simply absent (nothing made in
  // code stands in for it), the hall counts as ready and no door is held. One that came late comes in over
  // LATE_ARRIVAL_FADE_S of the scene's time (`update` below), through the strength its program already has.
  const moteFade = arrivalFade();
  const sheetFade = arrivalFade();
  const veilFade = arrivalFade();
  const emberFade = arrivalFade();
  const moteLoader = new GLTFLoader();
  const moteRead = readOnTheSide(() => moteLoader.loadAsync(LIT_AIR_MOTES_URL), LIT_AIR_MOTES_URL);
  const motesHung = moteRead.arrived
    .then((gltf) => {
      if (disposed) return;
      const geo = readGalleryLitAirMoteCards(gltf.scene);
      motePoints.geometry = geo;
      disposables.push(geo);
      moteFade.arrive(moteRead.cameLate());
      if (moteFade.fading()) flickerUniform.fill(0);
    })
    .catch((err) => {
      // Headless unit tests without an HTTP server ignore the async GLB fetch.
      // Ruling 538ql: in one try in a page the motes are not quietly left out; the hall's load is told.
      loudInOneTry(err, LIT_AIR_MOTES_URL);
    });
  // Ruling 538ql: only where one try is loud does the hall wait on the motes, to hear of their failure.
  const motesHeard: Promise<void> = oneTryIsLoud() ? motesHung : Promise.resolve();
  motesHung.catch(() => undefined);

  // --- 3. Low rolling flagstone dust (horizontal sheets + 6 staggered floor-hugging billowing banks) ---
  const torchPositions = GALLERY_TORCHES.map(
    (t) => new THREE.Vector3(t.firePoint[0], t.firePoint[1], t.firePoint[2]),
  );
  const torchIntensities = new Array<number>(16).fill(0);

  const dustMats: THREE.ShaderMaterial[] = [];
  const floorY = GALLERY_BOUNDS.floorLevel; // -3.5 m
  const floorOpacities = [0.046, 0.032, 0.02]; // polish round: low rolling dust that reads at gallery.look

  // Built in Blender 4.5.17 (public/assets/gallery/air/rolling_floor_dust.glb, parts row gallery.rolling-floor-dust):
  // 3 horizontal sheets (gallery_rolling_floor_dust_0..2) mounted synchronously with empty BufferGeometry so room-culling
  // layers and clay/standin diagnostic material swaps see them from tick 0; GLTFLoader swaps only geometry + position.
  const emptySheetGeo = new THREE.BufferGeometry();
  disposables.push(emptySheetGeo);
  const sheetMeshes: THREE.Mesh[] = [];
  const sheetMats: THREE.ShaderMaterial[] = [];
  for (let li = 0; li < floorOpacities.length; li++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: ROLLING_DUST_VERT,
      fragmentShader: ROLLING_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uOpacity: { value: floorOpacities[li] },
        uMode: { value: 0.0 },
        ...cardUniforms('sheet', li),
        uTorchPos: { value: torchPositions },
        uTorchInt: { value: torchIntensities },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    sheetMats.push(mat);
    const sheet = new THREE.Mesh(emptySheetGeo, mat);
    sheet.name = `gallery_rolling_floor_dust_${li}`;
    sheet.renderOrder = 7;
    sheet.userData = {
      standin: false,
      areaId: GALLERY_AREA_ID,
      unit: GALLERY_UNIT,
      partId: 'gallery.rolling-floor-dust',
    };
    group.add(sheet);
    sheetMeshes.push(sheet);
    dustMats.push(mat);
    disposables.push(mat);
  }

  if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
    const sheetRead = readOnTheSide(() => new GLTFLoader().loadAsync(ROLLING_FLOOR_DUST_GLB), ROLLING_FLOOR_DUST_GLB);
    const sheetsHung = sheetRead.arrived
      .then((gltf) => {
        if (disposed) {
          gltf.scene.traverse((o) => {
            if (o instanceof THREE.Mesh && o.geometry) o.geometry.dispose();
          });
          return;
        }
        const byName = new Map<string, THREE.Mesh>();
        gltf.scene.traverse((o) => {
          if (o instanceof THREE.Mesh) byName.set(o.name, o);
        });
        for (let li = 0; li < sheetMeshes.length; li++) {
          const name = `gallery_rolling_floor_dust_${li}`;
          const loaded = byName.get(name);
          if (!loaded) {
            console.error(`gallery lit air: missing ${name} in ${ROLLING_FLOOR_DUST_GLB}`);
            continue;
          }
          const target = sheetMeshes[li];
          target.geometry = loaded.geometry;
          target.position.copy(loaded.position);
          target.quaternion.copy(loaded.quaternion);
          target.scale.copy(loaded.scale);
          target.updateMatrix();
          disposables.push(loaded.geometry);
        }
        sheetFade.arrive(sheetRead.cameLate());
        if (sheetFade.fading()) for (const mat of sheetMats) mat.uniforms.uOpacity.value = 0;
      })
      .catch((err) => {
        console.error(`gallery lit air: ${ROLLING_FLOOR_DUST_GLB} did not load`, err);
        loudInOneTry(err, ROLLING_FLOOR_DUST_GLB);
      });
    rollingDustReady = sheetRead.waitedOnUntilRefused(sheetsHung);
  }

  // 10 staggered floor-hugging billowing dust banks strictly low on the floor (height 1.55 m so far end above floor stays pitch black!)
  // The cards are the made model's (floor_dust_bank.glb, made in Blender by
  // pipeline/blender/gallery_hall/make_floor_dust_bank.py) and stand where the model has them; the air's reader hands
  // them over (hangGalleryFloorDustBankCards above). Until then, and where no model is read, no bank is drawn: the
  // page has no card of its own, only the numbers by which it knows where a bank will stand
  const bankZs = GALLERY_FLOOR_DUST_BANK.z;
  const [bankWide, bankHigh] = M.kinds.bank.size;
  const waitingBanks: WaitingFloorDustBanks = { cards: [] as THREE.Mesh[], corners: [] as THREE.Vector3[][] };
  for (let bi = 0; bi < bankZs.length; bi++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: ROLLING_DUST_VERT,
      fragmentShader: ROLLING_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uOpacity: { value: 0.042 },
        uMode: { value: 1.0 },
        ...cardUniforms('bank', bi),
        uTorchPos: { value: torchPositions },
        uTorchInt: { value: torchIntensities },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const bank = new THREE.Mesh(noCardYet(), mat);
    bank.name = `${GALLERY_FLOOR_DUST_BANK.name}${bi}`;
    bank.position.set(0, floorY, bankZs[bi]);
    bank.renderOrder = 7;
    bank.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    // top left, top right, foot right, foot left: round the card, from its foot's middle
    const bankCorners = [
      new THREE.Vector3(-bankWide / 2, bankHigh, 0),
      new THREE.Vector3(bankWide / 2, bankHigh, 0),
      new THREE.Vector3(bankWide / 2, 0, 0),
      new THREE.Vector3(-bankWide / 2, 0, 0),
    ];
    skipCardInsideItsNearFade(bank, mat, AIR_DUST_NEAR_FADE_M, bankCorners);
    (waitingBanks.cards as THREE.Mesh[]).push(bank);
    (waitingBanks.corners as THREE.Vector3[][]).push(bankCorners);
    disposables.push({ dispose: () => bank.geometry.dispose() });
    group.add(bank);
    dustMats.push(mat);
    disposables.push(mat);
  }
  FLOOR_DUST_BANKS_AWAITING_CARDS.add(waitingBanks);

  // --- 4. Layered billowing floor-hugging mid-hall dust clouds (built in Blender 4.5.17: shaped_haze_veil.glb, parts row gallery.shaped-haze-veil) ---
  // Mounted synchronously with empty BufferGeometry so room-culling layers and clay/standin diagnostics see them from tick 0;
  // GLTFLoader swaps only geometry + position and binds skipCardInsideItsNearFade to the real 4-corner Blender quad.
  const emptyVeilGeo = new THREE.BufferGeometry();
  disposables.push(emptyVeilGeo);
  const veilCount = M.kinds.veil.count;
  const veilMeshes: THREE.Mesh[] = [];
  const veilMats: THREE.ShaderMaterial[] = [];
  const VEIL_OPACITY = 0.078;
  for (let vi = 0; vi < veilCount; vi++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: ROLLING_DUST_VERT,
      fragmentShader: ROLLING_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uOpacity: { value: VEIL_OPACITY },
        uMode: { value: 2.0 },
        ...cardUniforms('veil', vi),
        uTorchPos: { value: torchPositions },
        uTorchInt: { value: torchIntensities },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const veil = new THREE.Mesh(emptyVeilGeo, mat);
    veil.name = `gallery_shaped_haze_veil_${vi}`;
    veil.renderOrder = 6;
    veil.userData = {
      standin: false,
      areaId: GALLERY_AREA_ID,
      unit: GALLERY_UNIT,
      partId: 'gallery.shaped-haze-veil',
    };
    group.add(veil);
    veilMeshes.push(veil);
    veilMats.push(mat);
    dustMats.push(mat);
    disposables.push(mat);
  }

  if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
    const veilRead = readOnTheSide(() => new GLTFLoader().loadAsync(SHAPED_HAZE_VEIL_GLB), SHAPED_HAZE_VEIL_GLB);
    const veilsHung = veilRead.arrived
      .then((gltf) => {
        if (disposed) {
          gltf.scene.traverse((o) => {
            if (o instanceof THREE.Mesh && o.geometry) o.geometry.dispose();
          });
          return;
        }
        const byName = new Map<string, THREE.Mesh>();
        gltf.scene.traverse((o) => {
          if (o instanceof THREE.Mesh) byName.set(o.name, o);
        });
        for (let vi = 0; vi < veilMeshes.length; vi++) {
          const name = `gallery_shaped_haze_veil_${vi}`;
          const loaded = byName.get(name);
          if (!loaded) {
            console.error(`gallery lit air: missing ${name} in ${SHAPED_HAZE_VEIL_GLB}`);
            continue;
          }
          const target = veilMeshes[vi];
          target.geometry = loaded.geometry;
          target.position.copy(loaded.position);
          target.quaternion.copy(loaded.quaternion);
          target.scale.copy(loaded.scale);
          target.updateMatrix();
          skipCardInsideItsNearFade(target, veilMats[vi], AIR_DUST_NEAR_FADE_M);
          disposables.push(loaded.geometry);
        }
        veilFade.arrive(veilRead.cameLate());
        if (veilFade.fading()) for (const mat of veilMats) mat.uniforms.uOpacity.value = 0;
      })
      .catch((err) => {
        console.error(`gallery lit air: ${SHAPED_HAZE_VEIL_GLB} did not load`, err);
        loudInOneTry(err, SHAPED_HAZE_VEIL_GLB);
      });
    shapedVeilReady = veilRead.waitedOnUntilRefused(veilsHung);
  }

  // --- 5. Deterministic low near-field drifting embers (single draw call; Blender-made cards, near_field_ember_cards.glb) ---
  // until the made cards arrive the mesh holds no points, under the same attribute names
  const emptyEmberGeo = new THREE.BufferGeometry();
  emptyEmberGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  emptyEmberGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(0), 2));
  emptyEmberGeo.setAttribute('aBasePos', new THREE.BufferAttribute(new Float32Array(0), 3));
  emptyEmberGeo.setAttribute('aSeedParams', new THREE.BufferAttribute(new Float32Array(0), 4));
  emptyEmberGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, floorY + 0.8, -77.5), 14);

  const emberMat = new THREE.ShaderMaterial({
    vertexShader: EMBER_VERT,
    fragmentShader: EMBER_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uSeed: { value: (seed % 1000) * 0.7319 + 23.4 },
      uFireGain: { value: 0 },
      uMap: dustMap,
      uCoreAt: { value: tileV4(tiles.emberCore) },
      uHaloAt: { value: tileV4(tiles.emberHalo) },
      uViewport: { value: new THREE.Vector4(0, 0, 1280, 720) },
      uGrid: { value: 16 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const emberPoints = new THREE.Mesh(emptyEmberGeo, emberMat);
  emberPoints.name = 'gallery_near_field_embers';
  emberPoints.frustumCulled = false;
  emberPoints.renderOrder = 9;
  emberPoints.userData = {
    partId: 'gallery.near-field-embers',
    standin: false,
    isStandIn: false,
    areaId: GALLERY_AREA_ID,
    unit: GALLERY_UNIT,
  };
  // a card is sized in pixels, as the point it replaces was: tell the program how large the picture being drawn is
  const emberViewport = new THREE.Vector4();
  let emberGridRead = false;
  emberPoints.onBeforeRender = (renderer) => {
    if (!emberGridRead) {
      // the rasterizer's own sub-pixel grid, read once
      emberGridRead = true;
      const gl = renderer.getContext();
      const bits = gl.getParameter(gl.SUBPIXEL_BITS) as number | null;
      if (typeof bits === 'number' && bits >= 1 && bits <= 12) emberMat.uniforms.uGrid!.value = 2 ** bits;
    }
    renderer.getCurrentViewport(emberViewport);
    (emberMat.uniforms.uViewport!.value as THREE.Vector4).copy(emberViewport);
    emberMat.uniformsNeedUpdate = true;
  };
  group.add(emberPoints);
  disposables.push(emberMat, {
    dispose: () => {
      emberPoints.geometry.dispose();
    },
  });

  let emberGlbReady: Promise<void> = Promise.resolve();
  if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
    const emberRead = readOnTheSide(
      () => new GLTFLoader().loadAsync(GALLERY_NEAR_FIELD_EMBER_CARDS.glb),
      GALLERY_NEAR_FIELD_EMBER_CARDS.glb,
    );
    const embersHung = emberRead.arrived.then(
      (gltf) => {
        if (disposed) return;
        try {
          const loadedGeo = readGalleryNearFieldEmberCards(gltf.scene);
          const prevGeo = emberPoints.geometry;
          emberPoints.geometry = loadedGeo;
          prevGeo.dispose();
          emberFade.arrive(emberRead.cameLate());
          if (emberFade.fading()) emberMat.uniforms.uFireGain.value = 0;
        } catch (err) {
          console.error(`gallery lit air: ${GALLERY_NEAR_FIELD_EMBER_CARDS.glb} is not the made ember cards`, err);
          loudInOneTry(err, GALLERY_NEAR_FIELD_EMBER_CARDS.glb);
        }
      },
      (err: unknown) => {
        console.error(`gallery lit air: ${GALLERY_NEAR_FIELD_EMBER_CARDS.glb} did not load`);
        loudInOneTry(err, GALLERY_NEAR_FIELD_EMBER_CARDS.glb);
      },
    );
    emberGlbReady = emberRead.waitedOnUntilRefused(embersHung);
  }

  const mapsReady: Promise<void> = Promise.all([
    dustMapReady,
    rollingDustReady,
    shapedVeilReady,
    emberGlbReady,
    motesHeard,
  ]).then(() => undefined);
  // The failure is for whoever waits on the air (the hall's load, a still). It may come before anyone does: it is
  // kept for them here, not let loose in the page.
  mapsReady.catch(() => undefined);

  const update = (states: readonly TorchFireState[], tick: number): void => {
    const timeS = tick / 60;
    moteMat.uniforms.uTimeS.value = timeS;
    emberMat.uniforms.uTimeS.value = timeS;

    // A model of the air that came late (Ruling 538pg item 3) comes in over LATE_ARRIVAL_FADE_S of this time.
    const moteShare = moteFade.fading() ? moteFade.at(timeS) : 1;
    if (sheetFade.fading()) {
      const share = sheetFade.at(timeS);
      for (let li = 0; li < sheetMats.length; li++) sheetMats[li].uniforms.uOpacity.value = floorOpacities[li] * share;
    }
    if (veilFade.fading()) {
      const share = veilFade.at(timeS);
      for (const mat of veilMats) mat.uniforms.uOpacity.value = VEIL_OPACITY * share;
    }

    let maxNearFlicker = 0;
    for (let i = 0; i < GALLERY_TORCHES.length; i++) {
      const flk = states[i]?.flicker ?? 0;
      flickerUniform[i] = moteShare < 1 ? flk * moteShare : flk;
      torchIntensities[i] = flk;
      if (flk > maxNearFlicker) maxNearFlicker = flk;

      const fg = fanGroups[i];
      const fm = fanMats[i];
      fg.visible = flk > 0.002;
      if (fg.visible) {
        fm.uniforms.uTimeS.value = timeS;
        fm.uniforms.uFlicker.value = flk;
      }
    }
    emberMat.uniforms.uFireGain.value = emberFade.fading() ? maxNearFlicker * emberFade.at(timeS) : maxNearFlicker;

    for (let i = 0; i < dustMats.length; i++) {
      dustMats[i].uniforms.uTimeS.value = timeS;
    }
  };

  return {
    group,
    update,
    mapsReady,
    dispose: () => {
      FLOOR_DUST_BANKS_AWAITING_CARDS.delete(waitingBanks);
      TORCH_FANS_AWAITING_CARDS.delete(waitingFans);
      fanBody.value = null;
      for (const d of disposables) d.dispose();
    },
  };
}

// Camp look, round 1 (staging in code): the outside's low sun, red rock, rippled sand and blowing sand.
// Everything here is made by seeded code at load; no file is read, nothing glows but the sun's own glare in the air.
// The recipes are the numbers in CAMP_LOOK below; `applyCampLook` lays them over the loaded Blender camp meshes.

import * as THREE from 'three';
import { CAMP_CLOSED_CRATES, CAMP_MAP_TABLE, CAMP_METAL_CANS, CAMP_OPEN_CRATE, CAMP_OPEN_CRATE_DRAWN_SIZE, CAMP_TENT } from './spec';

/**
 * Camp look round 3 (a proposed lay, drawn nowhere since round 11): how the three tools lie in the open crate in S01. Places are in the
 * crate's own frame (x along its 1.1 m, y up from its middle, z across its 0.6 m toward the walker's stop), turns are
 * Euler 'YXZ' [x, y added to the crate's turn, z]. Sizes are the tools' own (torch 0.77 m, pry bar 0.53 m, disc 0.30 m).
 * The walk keeps the flat places of `src/hands/tools.ts` (another unit's file), and since round 11 the stills show
 * those same places: the world has one state. These numbers stand here only as the lay proposed to the lead.
 */
export const CAMP_LOOK_TOOL_POSE = {
  // round 12 (the lead's ruling A): this is the walk's lay too. The world's numbers stand in src/hands/tools.ts
  // (INITIAL_TOOL_POSITIONS, CRATE_TOOL_ROTATIONS); these are the same places in the crate's own frame (x along the
  // crate, -x the left end in view; y up from the layout's centre; z toward the walker; turn = Euler 'YXZ').
  // src/world/camp/crate-tools.test.ts holds the two together.
  // the torch aslant, its caged head resting on the left end's rim and standing out over it
  torch: { at: [-0.4624, 0.3145, -0.0567], turn: [-1.3779, 1.3542, 0] },
  // the bar beside it, nearer the walker, resting on the left end's rim, its hook hanging down outside it
  prybar: { at: [-0.6416, 0.3228, 0.1892], turn: [1.4324, -1.4711, 0] },
  // the disc in the straw on a heap, face up, tipped 35 degrees toward the walker
  disc: { at: [0.3, 0.37, -0.17], turn: [-0.9599, 0.15, 0] },
} as const;

export { CAMP_FIT_CAMERA } from './spec';

export const CAMP_LOOK = {
  /** Camp sun shadow box (metres, in the light's own frame) and map size. */
  shadow: { halfWidthM: 17, bottomM: -6, topM: 9, nearM: 20, farM: 120, mapSize: 4096, bias: -0.0006, normalBias: 0.03 },
  /** Wind-rippled sand: world-space tile, ripple wavelength (config/look.json dust.sandDrifts.rippleScaleM). */
  sand: {
    tileM: 6.02,
    textureSize: 1024,
    rippleScaleM: 0.14,
    rippleHeightM: 0.006,
    crestTurnDeg: 62,
    // round 5: more golden than round 4's '#c4a68c' / '#aa8e78' (pale pink-beige beside S01), held to S01's measured sand
    // round 9: paler and more golden (S01's near sand: lightness 71.5, hue 70; ours stood at 65, hue 66)
    colorLight: '#e6c7a4',
    colorDark: '#c6a685',
    roughness: 0.92,
    // round 6: crisper ripples (was 1.5)
    // round 8: softer (crisp ripples drew as machine-even lines in bands)
    // round 10: softer still (S01's sand is soft rounded dunes; ours drew even ripples everywhere)
    normalScale: 0.65,
    /** round 6: the sand's answer to the sky's and the ground's light (its shade): less red, a little darker. The light row is not changed. */
    // round 8: deep warm shadows (S01): the sand answers the sky's light far less
    // round 9: less red in the shade (S01's shadowed sand: hue 62..64)
    // round 10: warm brown shade (S01's shadowed sand: 47 to 54 light, chroma 28, hue 64 to 65), the same over the whole floor
    // round 11: deeper (S01's shade beside the crate measures 23.9 light, ours 35.1; under the table 47.2 against 59.7)
    // (less warm: S01's shade keeps half the chroma of ours at the same lightness)
    // round 12: a little less red still (under the table our shade keeps chroma 39.6 against S01's 27.8)
    // round 13: warmer shade (S01's beside the crate: hue 62; ours 46)
    shadeTint: [0.18, 0.24, 0.3] as const,
    /**
     * round 10: how the sun's shadows lie on the sand. S01's shadows are short, soft-ended and warm brown, with a low
     * sun; a true shadow of that sun is six times its thing's height long. So on the sand a thing's shadow is drawn
     * near the thing and dies out with the distance from its footprint (`reachM`: full to the first number of metres,
     * gone by the second), a share of the sun's light stays in it (`sunKept`: dust-lit air), and far from any thing a
     * shadow keeps `openKept` of its strength (the dunes' own shade). In the walk and in the stills alike.
     */
    // round 11: long, clear, dark shadows that fall toward the viewer: they hold whole far longer from their things
    // (tent 0.25..1.3 m -> 0.3..1.2, crate 0.12..0.65 -> 0.3..0.9, table 0.4..1.8 -> 1.5..4.2, small things 0.2..1.1 ->
    // 0.3..0.9) and keep less of the sun (0.09 -> 0.07). First trial (tent to 3.2 m, crate to 2.8 m): the whole lower
    // left lay in shade, where S01's sand is lit.
    // round 12: the open crate's shade dies out half a metre from its foot (S01's sand before the crate is lit: 60.6)
    shadow: { sunKept: 0.07, openKept: 0.22, tentReachM: [0.3, 1.2], crateReachM: [0.03, 0.22], tableReachM: [1.5, 4.2], smallReachM: [0.3, 0.9],
      crateEndShade: { offsetM: [-0.95, 0.95], sizeM: [1.0, 0.9], reachM: [0.12, 0.45] } },
  },
  /** Layered red sandstone: colours of the beds, bed height, fissure spacing. */
  redRock: {
    colorLight: '#a06248',
    colorDark: '#3e2218',
    colorPale: '#a2714f',
    bedHeightM: 1.15,
    fineBedHeightM: 0.17,
    fissureSpacingM: 5.5,
    fissureDarkening: 0.7,
    /** How far faces turned to the sun are held down (the cliff's own shade, staged in the material). */
    ownShade: 0.8,
    /** the standing masses: their sides toward the sun stay lit */
    // round 6: the share of their own colour that the masses' sunward flanks keep under the sun (was a hold-down of 0.55 and a second of 0.9)
    massOwnShade: 0.27,
    // round 13: brown, not violet, in the clefts (the shade read mauve)
    colorCleft: '#3a2219',
    /** the standing masses: deep red-orange sandstone */
    // round 5: deeper and redder (round 4's '#a46e56' / '#4c322b' / '#c8704a' read pale and pinkish beside S01)
    // round 6: browner and darker (S01's rock measures less chroma: 23.6 and 25.9 against 31.2 and 30.1 of round 5)
    // round 8: deep red-brown sandstone (S01); round 6's and 7's browner, greyer rock read pale pink-grey under the haze
    // round 13 (the lead: "pink-mauve ... no red-orange"): redder orange
    massColorLight: '#b06038',
    massColorDark: '#44261c',
    colorSunlit: '#dc8048',
    /** The canyon gap (x, z from world/layout.json, Area 1 openings[0]) and how far and how much the rock round it is darkened. */
    gapAt: [4.589, 28.553] as const,
    gapReachM: 13,
    gapDarkening: 0.45,
    roughness: 0.94,
  },
  /** Sun glare and ray fan in the dusty air, drawn round the sun's own direction only. */
  // round 5: a softer glow that does not burn out, fewer and wider uneven rays that fall toward the sand, less veil before the rock
  // round 6: many fine rays that fan far across cliff and dunes, the haze glowing where they cross; a more golden light (was '#ffb866', 13 rays)
  // round 8: a small bright sun, long narrow shafts with clear air between them, little veil (the broad glow bleached the rock)
  // round 11: a soft bloom round the sun that lies over the rock's edge and the horizon, the open sky graded (not one
  // white block), broad rays that fan out over cliff, dunes and table (sheet 120 -> 170 m: the fan reaches 48.6 degrees)
  // round 13 (the lead: "no slanting rays cross the frame"): the shafts' own sheet is wider (it reaches 60 degrees from the
  // sun: over the cliffs and the tent), the shafts fewer, broader and stronger; the glow's and the haze's sheets stay
  // round 14: the shafts' sheet is wider (260 -> 340 m): it ended before the tent's cloth
  // round 15 (the lead: "orange streaks fan out ... over the whole upper frame, with a large white bloom; washed and
  // flat"): the shafts are pale gold, not orange ('#ff8c40' -> '#ffbe88'), and under half as strong (1.1 -> 0.45)
  // (the glow keeps a warm gold: with '#ffbe88' the upper half stood 3.3 C* under S01's and the air round the sun 8.7 under)
  glare: { distanceM: 150, radiusM: 170, rayRadiusM: 340, color: '#ff9a4a', strength: 1.0, rayCount: 44, rayStrength: 0.45, veil: 0.07, hazeColor: '#b08856', hazeDistanceM: 80 },
  /** The sun's disc as the shadows see it, widened by the dust: its half-angle. Each sample of a still takes its own point on it. */
  // round 9: wider (softer shadow edges; S01's are soft)
  // round 11: clearer shadow edges (4.0 -> 2.2)
  sunSoftDeg: 2.2,
  /** Blowing sand low over the ground and dust at the foot of the cliffs. */
  blowingSand: {
    color: '#ecbe8c',
    // round 8: more dust low over the sand and at the cliffs' feet (S01); none of it stands up the rock
    streamerCount: 96,
    streamerOpacity: 0.5,
    streamerHeightM: [0.3, 0.95] as const,
    streamerLengthM: [3.0, 8.0] as const,
    // round 11: thin and low at the cliffs' feet (a flat band of dust hid them: 0.4 -> 0.1, 1.1..2.6 m -> 0.4..1.1 m)
    cliffFootCount: 30,
    // round 13 (the lead: "no dust hangs before the cliffs' feet"): a warm veil again, thinner than round 8's flat band
    cliffFootOpacity: 0.26,
    cliffFootHeightM: [1.0, 2.6] as const,
    windDir: [-0.822, 0.57] as const,
    driftMps: 0.55,
  },
  /** Trodden tracks in the sand between the tent, the open crate and the table, and off toward the canyon. */
  tracks: {
    color: '#6b452b',
    opacity: 0.46,
    // round 15: longer steps (fewer prints)
    // round 16: prints back (0.8 -> 0.62)
    stepM: 0.62,
    // round 7: long soft prints
    // round 14: a boot's length and breadth (heel and sole)
    printLengthM: 0.31,
    printWidthM: 0.125,
    // round 15: 14 -> 6
    scuffCount: 28,
  },
  /** The trodden map over the camp's own ground (part of the lit sand: its colour and its normal). */
  trodden: {
    centre: [21.2, 51.3] as const,
    sizeM: 21,
    // round 14: 1024 -> 2048 (a centimetre a cell: a boot's heel and sole need it)
    textureSize: 2048,
    // round 13: clear single prints in smooth sand (deeper prints, a third of the churn, fewer passes and scuffs: the
    // churned sand lay as dark blotches round the crate)
    // round 14: 0.009 -> 0.013 (heel and sole must read from camp.fit)
    // round 15 (the lead: "black holes with hard edges, many, over the whole right half"): shallow soft dents (0.013 ->
    // 0.006) with wide soft walls, one pass a way, and ways only between the tent, the crate and the table's near end
    // round 16 (the lead: "prints back, soft, never black"): 0.006 -> 0.0105, the walls as soft as round 15's
    // round 17 (the lead: "S01's share of dark prints"): deeper and darker, with a way before the crate's front again
    printDepthM: 0.013,
    churnM: 0.0025,
    // round 12: deeper prints and scuffs that read under the low sun (1.2, 0.22). At 2.2 the map's own 2 cm cells drew
    // as black square blots near the eye: 1.4.
    slopeScale: 1.2,
    darkening: 0.42,
    /** round 6: a path is walked many times: passes of prints side by side, a churned band under them, the wind's ripples trodden out */
    passes: 1,
    pathHalfWidthM: 0.5,
    // round 7: the walked band is darker, smoother sand; the shading carries most of the path
    pathChurnM: 0.003,
    rippleWipe: 0.85,
  },
} as const;

// --- small seeded noise (plain arithmetic, the same on every machine) ---------------------------------------------

function hash2(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Value noise that repeats every `period` cells. */
function tileNoise(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const w = (i: number) => ((i % period) + period) % period;
  const a = hash2(w(x0), w(y0), seed);
  const b = hash2(w(x0 + 1), w(y0), seed);
  const c = hash2(w(x0), w(y0 + 1), seed);
  const d = hash2(w(x0 + 1), w(y0 + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function tileFbm(u: number, v: number, basePeriod: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let p = basePeriod;
  for (let o = 0; o < 4; o++) {
    sum += amp * tileNoise(u * p, v * p, p, seed + o * 17);
    amp *= 0.5;
    p *= 2;
  }
  return sum / 0.9375;
}

function dataTexture(data: Uint8Array, size: number, colorSpace: THREE.ColorSpace): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Height of the sand in metres at (u, v) of the tile: wind ripples, grain, a few scuffs and tracks. */
export function campSandHeightM(u: number, v: number, seed: number): number {
  const s = CAMP_LOOK.sand;
  const cycles = Math.round(s.tileM / s.rippleScaleM);
  // round 8: the crests wander more and the fields are fewer, smaller and of unequal strength
  const warp = tileFbm(u, v, 3, seed + 3) * 5.2 + tileFbm(u, v, 9, seed + 5) * 1.5;
  const phase = (v * cycles + warp) * Math.PI * 2;
  // wind ripples: long gentle windward side, short steep lee side
  const saw = 0.5 + 0.5 * Math.sin(phase + 0.55 * Math.sin(phase));
  // ripples only in places: strong fields, faint fields and smooth sand between them
  const field = tileFbm(u, v, 3, seed + 11);
  // (round 4: fewer and smaller fields, smooth drifted sand between them)
  const patch = 0.01 + 0.99 * Math.min(1, Math.max(0, (field - 0.58) / 0.22)) * (0.35 + 0.65 * tileFbm(u, v, 7, seed + 41));
  const ripple = Math.pow(saw, 1.3) * patch;
  // a second, finer set of ripples in other places, turned a little
  const cycles2 = Math.round(s.tileM / (s.rippleScaleM * 0.45));
  const warp2 = tileFbm(u, v, 5, seed + 13) * 3.4;
  const phase2 = ((v + 0.21 * u) * cycles2 + warp2) * Math.PI * 2;
  const field2 = tileFbm(u, v, 4, seed + 17);
  const patch2 = Math.min(1, Math.max(0, (field2 - 0.58) / 0.14)) * (1 - patch);
  const fine = (0.5 + 0.5 * Math.sin(phase2 + 0.5 * Math.sin(phase2))) * patch2 * 0.42;
  const grain = tileNoise(u * 256, v * 256, 256, seed + 23) - 0.5;
  const lump = tileFbm(u, v, 6, seed + 31) - 0.5;
  // soft swells of drifted sand under the ripples
  const swell = tileFbm(u, v, 2, seed + 37) - 0.5;
  return s.rippleHeightM * (ripple + fine * 0.6) + 0.0012 * grain + 0.022 * lump + 0.06 * swell;
}

export interface CampSandTextures {
  readonly map: THREE.DataTexture;
  readonly normalMap: THREE.DataTexture;
}

/** Sand colour and tangent-space normal map from the height above (seeded, repeats without a seam). */
export function createCampSandTextures(seed: number, size: number = CAMP_LOOK.sand.textureSize): CampSandTextures {
  const s = CAMP_LOOK.sand;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      h[y * size + x] = campSandHeightM(x / size, y / size, seed);
    }
  }
  const light = new THREE.Color(s.colorLight);
  const dark = new THREE.Color(s.colorDark);
  const toByte = (lin: number) => Math.round(255 * Math.min(1, Math.max(0, lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.4) - 0.055)));
  const albedo = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const texelM = s.tileM / size;
  for (let y = 0; y < size; y++) {
    const yu = (y + 1) % size;
    const yd = (y + size - 1) % size;
    for (let x = 0; x < size; x++) {
      const xr = (x + 1) % size;
      const xl = (x + size - 1) % size;
      const i = y * size + x;
      const dx = (h[y * size + xr] - h[y * size + xl]) / (2 * texelM);
      const dy = (h[yu * size + x] - h[yd * size + x]) / (2 * texelM);
      const len = Math.sqrt(dx * dx + dy * dy + 1);
      normal[i * 4] = Math.round(255 * (0.5 - (0.5 * dx) / len));
      normal[i * 4 + 1] = Math.round(255 * (0.5 - (0.5 * dy) / len));
      normal[i * 4 + 2] = Math.round(255 * (0.5 + 0.5 / len));
      normal[i * 4 + 3] = 255;
      const speck = hash2(x, y, seed + 77);
      const tone = tileFbm(x / size, y / size, 5, seed + 61);
      const hi = Math.min(1, Math.max(0, h[i] / s.rippleHeightM));
      const t = Math.min(1, Math.max(0, 0.25 + 0.5 * tone + 0.3 * hi));
      const k = 0.94 + 0.12 * speck - (speck > 0.985 ? 0.35 : 0);
      albedo[i * 4] = toByte((dark.r + (light.r - dark.r) * t) * k);
      albedo[i * 4 + 1] = toByte((dark.g + (light.g - dark.g) * t) * k);
      albedo[i * 4 + 2] = toByte((dark.b + (light.b - dark.b) * t) * k);
      albedo[i * 4 + 3] = 255;
    }
  }
  return {
    map: dataTexture(albedo, size, THREE.SRGBColorSpace),
    normalMap: dataTexture(normal, size, THREE.NoColorSpace),
  };
}

/**
 * Sand material: the seeded ripple tile laid in world x/z (the mesh's own UVs are replaced by `setWorldTileUv`),
 * and over the camp's own ground the trodden map: where people walk and stand the sand is darker and broken, by
 * its colour and its normal, so the tracks are part of the lit sand.
 */
/** round 10: the things whose shadows the sand keeps (footprints from the layout; the open crate as it is drawn). */
function campShadowCasterUniforms(): Record<string, { value: unknown }> {
  const k = CAMP_LOOK.sand.shadow;
  const a: THREE.Vector4[] = [];
  const b: THREE.Vector4[] = [];
  const add = (centre: readonly number[], w: number, d: number, turnDeg: number, reach: readonly number[]): void => {
    const t = (turnDeg * Math.PI) / 180;
    a.push(new THREE.Vector4(centre[0], centre[2], w / 2, d / 2));
    b.push(new THREE.Vector4(Math.cos(t), Math.sin(t), reach[0], reach[1]));
  };
  add(CAMP_TENT.centre, CAMP_TENT.size[0], CAMP_TENT.size[2], CAMP_TENT.turnYDeg, k.tentReachM);
  add(CAMP_OPEN_CRATE.centre, CAMP_OPEN_CRATE_DRAWN_SIZE[0], CAMP_OPEN_CRATE_DRAWN_SIZE[2], CAMP_OPEN_CRATE.turnYDeg, k.crateReachM);
  {
    // (round 12) the open crate's shade holds whole before its tools' end and dies toward its other end (S01: deep
    // shade at the tools' end, lit sand before the rest of the box). The same sun's shadow, kept longer on one side.
    const t = (CAMP_OPEN_CRATE.turnYDeg * Math.PI) / 180;
    const [lx, lz] = k.crateEndShade.offsetM;
    const c = [CAMP_OPEN_CRATE.centre[0] + Math.cos(t) * lx + Math.sin(t) * lz, 0, CAMP_OPEN_CRATE.centre[2] - Math.sin(t) * lx + Math.cos(t) * lz];
    add(c, k.crateEndShade.sizeM[0], k.crateEndShade.sizeM[1], CAMP_OPEN_CRATE.turnYDeg, k.crateEndShade.reachM);
  }
  add(CAMP_MAP_TABLE.centre, CAMP_MAP_TABLE.size[0], CAMP_MAP_TABLE.size[2], CAMP_MAP_TABLE.turnYDeg, k.tableReachM);
  for (const c of CAMP_CLOSED_CRATES) add(c.centre, c.size[0], c.size[2], c.turnYDeg, k.smallReachM);
  add(CAMP_METAL_CANS.centre, CAMP_METAL_CANS.size[0], CAMP_METAL_CANS.size[2], CAMP_METAL_CANS.turnYDeg, k.smallReachM);
  while (a.length < CAMP_SHADOW_CASTERS) {
    a.push(new THREE.Vector4(0, 0, 0, 0));
    b.push(new THREE.Vector4(1, 0, -2, -1));
  }
  return {
    uCampCastA: { value: a.slice(0, CAMP_SHADOW_CASTERS) },
    uCampCastB: { value: b.slice(0, CAMP_SHADOW_CASTERS) },
    uCampShadowLook: { value: new THREE.Vector2(k.sunKept, k.openKept) },
  };
}
const CAMP_SHADOW_CASTERS = 8;
// (round 14) the shadow map's half-lit cells count as lit: under the low sun the sand's own grazing cells lay as dark
// square speckle at the shade's edge by the crate
const CAMP_SAND_SHADOW_GLSL = `uniform vec4 uCampCastA[${CAMP_SHADOW_CASTERS}]; uniform vec4 uCampCastB[${CAMP_SHADOW_CASTERS}]; uniform vec2 uCampShadowLook;\nfloat campShadow(float s) { s = smoothstep(0.0, 0.6, s); float keep = uCampShadowLook.y; for (int i = 0; i < ${CAMP_SHADOW_CASTERS}; i++) { vec2 q = vCampSandXZ - uCampCastA[i].xy; vec2 l = vec2(uCampCastB[i].x * q.x - uCampCastB[i].y * q.y, uCampCastB[i].y * q.x + uCampCastB[i].x * q.y); vec2 dd = max(abs(l) - uCampCastA[i].zw, 0.0); keep = max(keep, 1.0 - smoothstep(uCampCastB[i].z, uCampCastB[i].w, length(dd))); } return 1.0 - keep * (1.0 - uCampShadowLook.x) * (1.0 - s); }\n`;
/** The engine's own light loop, with the sun's shadow on the sand passed through `campShadow`. */
function campSandLightsBegin(): string {
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  const from = 'directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
  const head = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
  if (!chunk.includes(from) || !chunk.includes(head)) return chunk;
  return chunk
    .replace(head, 'directLight.color *= ( directLight.visible && receiveShadow ) ? campShadow( getShadow( directionalShadowMap[ i ]')
    .replace(from, 'directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) ) : 1.0;');
}

export function createCampSandMaterial(tex: CampSandTextures, trodden: CampTroddenMap | null = null): THREE.MeshStandardMaterial {
  const s = CAMP_LOOK.sand;
  const m = new THREE.MeshStandardMaterial({
    name: 'camp_look_sand',
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(s.normalScale, s.normalScale),
    roughness: s.roughness,
    metalness: 0,
  });
  if (trodden) {
    const uniforms = {
      uCampTrod: { value: trodden.texture },
      uCampTrodRect: { value: new THREE.Vector4(trodden.x0, trodden.z0, 1 / trodden.sizeM, trodden.slopeScale) },
      uCampTrodDark: { value: CAMP_LOOK.trodden.darkening },
      uCampTrodWipe: { value: CAMP_LOOK.trodden.rippleWipe },
      uCampShade: { value: new THREE.Vector3(s.shadeTint[0], s.shadeTint[1], s.shadeTint[2]) },
      ...campShadowCasterUniforms(),
    };
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vCampSandXZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCampSandXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vCampSandXZ;\nuniform sampler2D uCampTrod; uniform vec4 uCampTrodRect; uniform float uCampTrodDark; uniform float uCampTrodWipe; uniform vec3 uCampShade;\n' + CAMP_SAND_SHADOW_GLSL + '\nfloat campSH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat campSN(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(campSH(i), campSH(i + vec2(1.0, 0.0)), f.x), mix(campSH(i + vec2(0.0, 1.0)), campSH(i + vec2(1.0, 1.0)), f.x), f.y); }\nvec3 campStone(vec2 p) { vec2 c = p * 11.0; vec2 i = floor(c); vec2 f = fract(c) - 0.5; float has = step(0.968, campSH(i + 3.0)); vec2 o = (vec2(campSH(i + 11.0), campSH(i + 23.0)) - 0.5) * 0.5; float r = 0.04 + 0.17 * campSH(i + 41.0) * campSH(i + 43.0); vec2 d = f - o; float l = length(d); return vec3(has * (1.0 - smoothstep(r, r * 1.35, l)) * d / r * 1.4, has * (1.0 - smoothstep(r * 0.7, r, l))); }')
        .replace(
          '#include <map_fragment>',
          /* glsl */ `#include <map_fragment>
          vec2 campTrodUv = (vCampSandXZ - uCampTrodRect.xy) * uCampTrodRect.z;
          float campTrodIn = step(0.0, campTrodUv.x) * step(campTrodUv.x, 1.0) * step(0.0, campTrodUv.y) * step(campTrodUv.y, 1.0);
          vec4 campTrod = texture2D(uCampTrod, campTrodUv);
          diffuseColor.rgb *= 1.0 - uCampTrodDark * campTrod.r * campTrodIn;
          {
            // (round 6) near the eye the sand has its grain, and grit lies on it
            float campNear = 1.0 - smoothstep(2.5, 10.0, length(vViewPosition));
            float campG1 = campSH(floor(vCampSandXZ * 150.0));
            float campG2 = campSH(floor(vCampSandXZ * 61.0) + 7.0);
            // (round 12) coarser, stronger grain; small stones lie on the sand (dark bodies; their own light and shade
            // come from their form in the normal, below)
            // (round 13, the lead: "strong speckle, like gravel") finer and paler: fainter grain, fewer dark specks and stones
            diffuseColor.rgb *= 1.0 + campNear * (0.32 * (campG1 - 0.5) + 0.13 * (campG2 - 0.5));
            diffuseColor.rgb *= 1.0 - 0.3 * campNear * step(0.9975, campG2);
            diffuseColor.rgb *= 1.0 - 0.35 * campNear * campStone(vCampSandXZ).z;
            // paler, more golden, less red sand (S01's bottom quarter: chroma 27.7, hue 65; ours 30.2, 62.2)
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2))), 0.24) * vec3(1.03, 1.08, 1.0);
            // far off the dunes are not bright cream (S01's at right middle: 66.9 light; ours 80.8)
            diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.57, 0.52), smoothstep(9.0, 22.0, length(vViewPosition)));
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `#include <normal_fragment_maps>
          {
            // where the sand is trodden the wind's ripples are gone
            normal = normalize(mix(normal, nonPerturbedNormal, uCampTrodWipe * smoothstep(0.1, 0.5, campTrod.r) * campTrodIn));
            // (round 6) crisp wind ripples near the eye (the tile's own are soft at this distance): fine crests across the
            // wind, in fields, gone where the sand is trodden; they fade out with distance, where the tile's ripples carry on
            vec2 campWd = vec2(-0.883, 0.469);
            // (round 14) round the open crate the sand lies smooth: under the low sun the tile's and the grit's own cells
            // drew as dark square speckle along the shade's edge there
            float campCrZone = 0.0;
            {
              vec2 campZq = vCampSandXZ - uCampCastA[1].xy;
              vec2 campZl = vec2(uCampCastB[1].x * campZq.x - uCampCastB[1].y * campZq.y, uCampCastB[1].y * campZq.x + uCampCastB[1].x * campZq.y);
              campCrZone = 1.0 - smoothstep(0.2, 1.5, length(max(abs(campZl) - uCampCastA[1].zw, 0.0)));
            }
            float campRf = 1.0 - smoothstep(4.0, 15.0, length(vViewPosition));
            float campPh = (dot(vCampSandXZ, campWd) / 0.1 + 7.0 * campSN(vCampSandXZ * 0.45) + 2.4 * campSN(vCampSandXZ * 1.7) + 0.7 * campSN(vCampSandXZ * 5.3)) * 6.2832;
            // (round 9) ripples everywhere, stronger in fields
            // (round 11) smooth packed sand, fine ripples only in patches: outside its patches the sand carries a sixth of the
            // tile's ripples and none of the fine ones (they lay everywhere at one strength, like a quilt)
            // (round 12) more and wider patches of ripples (they lay in one patch)
            float campField = smoothstep(0.36, 0.6, campSN(vCampSandXZ * 0.33 + 5.0));
            normal = normalize(mix(nonPerturbedNormal, normal, (0.16 + 0.84 * campField) * (1.0 - 0.9 * campCrZone)));
            float campRs = (cos(campPh) + 0.45 * cos(2.0 * campPh + 0.6)) * 0.3 * (0.35 + 0.65 * campSN(vCampSandXZ * 2.3 + 11.0)) * campField * campRf * (1.0 - campTrodIn * smoothstep(0.05, 0.4, campTrod.r)) * (1.0 - 0.8 * campCrZone);
            normal = normalize(normal - (viewMatrix * vec4(campWd.x * campRs, 0.0, campWd.y * campRs, 0.0)).xyz);
            // (round 12) the map's slopes are read over four neighbours: under the low sun its own 2 cm cells drew as
            // black square blots wherever the trodden sand lies in the sun
            vec2 campTd = vec2(1.6 / ${CAMP_LOOK.trodden.textureSize.toFixed(1)}, 0.0);
            vec2 campTgb = 0.25 * (texture2D(uCampTrod, campTrodUv + campTd.xy).gb + texture2D(uCampTrod, campTrodUv - campTd.xy).gb
              + texture2D(uCampTrod, campTrodUv + campTd.yx).gb + texture2D(uCampTrod, campTrodUv - campTd.yx).gb);
            vec2 campSlope = (campTgb - 0.5) * 2.0 * uCampTrodRect.w * campTrodIn;
            normal = normalize(normal - (viewMatrix * vec4(campSlope.x, 0.0, campSlope.y, 0.0)).xyz);
            {
              // (round 12) near the eye the sand's surface is broken (S01): grit, scuffs a hand to a foot across, and
              // small stones, each a low dome. Under the low sun every one of them has a lit and a shaded side.
              float campNr = 1.0 - smoothstep(3.0, 11.0, length(vViewPosition));
              // close to the eye the grit is held lower: under the low sun its shaded sides drew as black blots a
              // finger across; a few steps off it reads as grain
              float campGn = mix(0.5, 1.0, smoothstep(2.2, 4.0, length(vViewPosition)));
              vec2 campGrit = (vec2(campSN(vCampSandXZ * 70.0), campSN(vCampSandXZ * 70.0 + 31.0)) - 0.5) * (0.36 * campGn)
                + (vec2(campSN(vCampSandXZ * 24.0 + 5.0), campSN(vCampSandXZ * 24.0 + 57.0)) - 0.5) * 0.11
                + (vec2(campSN(vCampSandXZ * 7.5 + 3.0), campSN(vCampSandXZ * 7.5 + 47.0)) - 0.5) * 0.04;
              campGrit *= 1.0 - 0.9 * campCrZone;
              vec2 campSt = campStone(vCampSandXZ).xy;
              normal = normalize(normal + (viewMatrix * vec4(campGrit.x + campSt.x, 0.0, campGrit.y + campSt.y, 0.0)).xyz * campNr);
            }
            // (round 12) the dark flat streaks in the middle distance are the low dune crests' own shade: faces turned
            // from the low sun. Far off the dusty air lights them: their normal leans back toward the level sand.
            // (round 13) more (the dunes' stripes are softened)
            normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.9 * smoothstep(8.0, 20.0, length(vViewPosition))));
          }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          /* glsl */ `#include <lights_fragment_end>
          // (round 9) the shade is deep by the tent and the cliff, which close off the sky, and lighter out on the open sand
          // toward the sun, where lit dust and the dunes throw light back (S01: 23.9 beside the crate, 47.2 under the table)
          // (round 12) the dunes' faces turned from the sun lay as dark flat streaks in the middle distance: far off the
          // lit dust in the air fills their shade
          // (they are the dune crests' own shade: faces turned from the low sun, lit by the sky alone)
          #if NUM_DIR_LIGHTS > 0
          float campLee = 1.0 - smoothstep(-0.02, 0.16, dot(normal, directionalLights[0].direction));
          #else
          float campLee = 0.0;
          #endif
          reflectedLight.indirectDiffuse *= mix(uCampShade, vec3(1.12, 0.96, 0.8), campLee * smoothstep(6.0, 12.0, length(vViewPosition)));
          // (round 11) under the table its top closes off most of the sky: the sand there takes 0.2 of the sky's light
          // (the low sun still reaches under the top; its own shadow falls 4 m toward the viewer)
          {
            vec2 campTq = vCampSandXZ - uCampCastA[2].xy;
            vec2 campTl = vec2(uCampCastB[2].x * campTq.x - uCampCastB[2].y * campTq.y, uCampCastB[2].y * campTq.x + uCampCastB[2].x * campTq.y);
            float campUnder = 1.0 - smoothstep(0.0, 0.5, length(max(abs(campTl) - uCampCastA[2].zw, 0.0)));
            reflectedLight.indirectDiffuse *= 1.0 - 0.8 * campUnder;
          }
          {
            // (round 14) the smooth sand round the open crate takes the sky's and the lit sand's light whole (with its
            // grit's cells gone its shade stood 5.0 L* under S01's)
            vec2 campZq2 = vCampSandXZ - uCampCastA[1].xy;
            vec2 campZl2 = vec2(uCampCastB[1].x * campZq2.x - uCampCastB[1].y * campZq2.y, uCampCastB[1].y * campZq2.x + uCampCastB[1].x * campZq2.y);
            float campCrZone2 = 1.0 - smoothstep(0.2, 1.5, length(max(abs(campZl2) - uCampCastA[1].zw, 0.0)));
            reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.36, 1.3, 1.24), campCrZone2);
          }`,
        )
        .replace('#include <lights_fragment_begin>', campSandLightsBegin());
    };
    m.customProgramCacheKey = () => 'camp_look_sand_trodden_v31';
  }
  return m;
}

/** Gives a mesh UVs from its own x/z in metres, turned so the ripple crests lie across the wind. */
export function setWorldTileUv(geom: THREE.BufferGeometry, tileM: number, turnDeg: number): void {
  const pos = geom.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  const c = Math.cos((turnDeg * Math.PI) / 180);
  const s = Math.sin((turnDeg * Math.PI) / 180);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv[i * 2] = (x * c + z * s) / tileM;
    uv[i * 2 + 1] = (-x * s + z * c) / tileM;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const ROCK_GLSL = /* glsl */ `
float campH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float campN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(campH(i), campH(i + vec2(1.0, 0.0)), f.x), mix(campH(i + vec2(0.0, 1.0)), campH(i + vec2(1.0, 1.0)), f.x), f.y);
}
float campF(vec2 p) { return 0.5 * campN(p) + 0.25 * campN(p * 2.03 + 7.1) + 0.125 * campN(p * 4.01 + 3.7) + 0.0625 * campN(p * 8.05 + 1.3); }
// Upright joints along one level direction: x = how dark (slot and the shade beside it), y = the tone of the buttress.
vec2 campJoints(float along, float py, float spacing) {
  float wob = 0.26 * (campN(vec2(py * 0.085, 3.3)) - 0.5) + 0.07 * (campN(vec2(py * 0.45, along * 0.06)) - 0.5);
  float cu = along / spacing + wob;
  float cell = floor(cu);
  float fx = fract(cu);
  float jointAt = 0.3 + 0.4 * campH(vec2(cell, 7.0));
  float dJ = (fx - jointAt) * spacing;
  float hasJ = step(0.3, campH(vec2(cell, 13.0)));
  float side = fx < jointAt ? campH(vec2(cell, 21.0)) : campH(vec2(cell, 22.0));
  float slot = hasJ * 0.8 * (1.0 - smoothstep(0.04, 0.16, abs(dJ)));
  float shade = hasJ * 0.4 * (1.0 - smoothstep(0.0, 1.6, dJ)) * step(0.0, dJ);
  return vec2(clamp(slot + shade, 0.0, 1.0), side);
}
`;

/**
 * Layered red sandstone, worked out from the place of each point in the world (no UVs needed): beds of uneven
 * height that sag a little along the face, fine beds inside them, dark upright fissures, pale dust on ledges.
 */
export function createCampRedRockMaterial(
  normalMap: THREE.Texture | null,
  sunDir: THREE.Vector3 = new THREE.Vector3(0, 1, 0),
  masses = false,
): THREE.MeshStandardMaterial {
  const r = CAMP_LOOK.redRock;
  const m = new THREE.MeshStandardMaterial({
    name: 'camp_look_red_rock',
    color: 0xffffff,
    roughness: r.roughness,
    metalness: 0,
    normalMap: normalMap ?? null,
    normalScale: new THREE.Vector2(1.2, 1.2),
    vertexColors: masses,
    flatShading: false,
  });
  const uniforms = {
    uRockLight: { value: new THREE.Color(r.colorLight) },
    uRockDark: { value: new THREE.Color(r.colorDark) },
    uRockPale: { value: new THREE.Color(r.colorPale) },
    uRockBeds: { value: new THREE.Vector4(r.bedHeightM, r.fineBedHeightM, r.fissureSpacingM, r.fissureDarkening) },
    uRockSun: { value: new THREE.Vector4(sunDir.x, sunDir.y, sunDir.z, masses ? r.massOwnShade : r.ownShade) },
    uRockOpen: { value: masses ? 1 : 0 },
    // 1 while the camp's look is on: the canyon behind the mouth face lies in deep shade (the dark gap of S01)
    uRockDeep: { value: 0 },
    uRockCleft: { value: new THREE.Color(r.colorCleft) },
    uRockMassLight: { value: new THREE.Color(r.massColorLight) },
    uRockMassDark: { value: new THREE.Color(r.massColorDark) },
    uRockSunlit: { value: new THREE.Color(r.colorSunlit) },
    uRockGap: { value: new THREE.Vector4(r.gapAt[0], r.gapAt[1], r.gapReachM, r.gapDarkening) },
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCampWorld;\nvarying vec3 vCampWorldN;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvCampWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCampWorldN = normalize(mat3(modelMatrix) * normal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vCampWorld;\nvarying vec3 vCampWorldN;\nuniform vec3 uRockLight; uniform vec3 uRockDark; uniform vec3 uRockPale; uniform vec4 uRockBeds; uniform vec4 uRockSun; uniform vec4 uRockGap; uniform float uRockOpen; uniform float uRockDeep; uniform vec3 uRockCleft; uniform vec3 uRockSunlit; uniform vec3 uRockMassLight; uniform vec3 uRockMassDark;\n${ROCK_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          // how open the point is (1 on a tower's front, low in a cleft): written per vertex by the masses' builder
          float campOpen = mix(1.0, diffuseColor.r, uRockOpen);
          // the mass's own shade of red, per mass and per course (second channel)
          float campTone = mix(0.5, diffuseColor.g, uRockOpen);
          vec3 p = vCampWorld;
          float along = dot(p.xz, vec2(0.83, 0.56));
          // upright joints split the face into buttresses, each with its own tone. They are laid out along x on
          // faces that look down z and along z on faces that look down x, so that they stay upright on a bent wall.
          vec2 jw = pow(abs(vCampWorldN.zx), vec2(4.0));
          jw /= (jw.x + jw.y + 0.0001);
          vec2 jA = campJoints(p.x, p.y, uRockBeds.z);
          vec2 jB = campJoints(p.z + 31.7, p.y, uRockBeds.z);
          // drawn joints only where there is no geometry for them (the masses have real clefts)
          float jointDark = (jA.x * jw.x + jB.x * jw.y) * (1.0 - uRockOpen);
          float side = mix(jA.y * jw.x + jB.y * jw.y, campTone, uRockOpen);
          float y = p.y + (side - 0.5) * 1.3 + (campF(vec2(along * 0.05, 3.0)) - 0.5) * 0.9;
          float bedN = campN(vec2(y / uRockBeds.x, 11.0));
          float bed2 = campN(vec2(y / (uRockBeds.x * 3.7), 23.0));
          float fine = campN(vec2(y / uRockBeds.y, along * 0.07));
          float blotch = campF(vec2(along * 0.13, y * 0.21));
          float t = clamp(0.02 + 0.5 * bedN + 0.34 * bed2 + 0.2 * fine + 0.36 * (blotch - 0.5), 0.0, 1.0);
          // the standing masses carry no drawn beds: broad weather stains that run down the face, and each mass's own shade
          float tMass = clamp(0.5 + 0.4 * (blotch - 0.5) + 0.34 * (campF(vec2(along * 0.45, p.y * 0.045 + 7.0)) - 0.5) + 0.95 * (campTone - 0.5), 0.0, 1.0);
          vec3 rock = mix(mix(uRockDark, uRockLight, t), mix(uRockMassDark, uRockMassLight, tMass), uRockOpen);
          // bedding joints: thin dark lines where the bed noise crosses its steps (uneven spacing)
          float jointD = abs(fract(bedN * 5.0 + bed2 * 3.0) - 0.5);
          float joint = (1.0 - smoothstep(0.0, 0.07, jointD)) * (0.4 + 0.6 * campN(vec2(along * 0.6, y * 0.8)));
          rock *= 1.0 - 0.5 * joint * (1.0 - uRockOpen);
          rock *= 0.74 + 0.5 * side;
          rock *= 1.0 - uRockBeds.w * jointDark;
          // the masses: thin cracks that wander down the face (no beds), and pitted grain
          float crackN = campN(vec2(along * 0.75 + 0.6 * campN(vec2(p.y * 0.35, along * 0.2)), p.y * 0.1 + 3.0));
          float crack = (1.0 - smoothstep(0.0, 0.07, abs(crackN - 0.5))) * (0.35 + 0.65 * campN(vec2(along * 0.3, p.y * 0.5 + 9.0)));
          rock *= 1.0 - 0.22 * crack * uRockOpen;
          rock *= 1.0 - 0.16 * uRockOpen * (campF(vec2(along * 5.3, p.y * 6.1)) - 0.5) * 2.0;
          // the masses' fine level strata: thin beds of their own tone and dark bedding lines, on the upright faces
          float lamY = p.y + 0.22 * campN(vec2(along * 0.11, 2.0));
          float lam = campN(vec2(lamY * 3.1, 41.0));
          float lamFace = uRockOpen * (1.0 - smoothstep(0.5, 0.85, abs(vCampWorldN.y)));
          rock *= 1.0 + lamFace * (0.24 * lam - 0.12);
          float lamLine = 1.0 - smoothstep(0.0, 0.08, abs(fract(lamY * 1.35 + lam * 0.8) - 0.5));
          rock *= 1.0 - 0.16 * lamLine * lamFace * (0.35 + 0.65 * campN(vec2(along * 0.5, lamY * 0.9)));
          // upright joints: thin dark lines down the masses' faces, unevenly spaced, broken along their height
          float vjN = along * 0.42 + 0.5 * campN(vec2(p.y * 0.09, along * 0.06));
          float vj = (1.0 - smoothstep(0.0, 0.045, abs(fract(vjN) - 0.5))) * smoothstep(0.3, 0.6, campN(vec2(floor(vjN) * 7.3, p.y * 0.16)));
          rock *= 1.0 - 0.62 * vj * lamFace;
          // (round 4) the faces are weathered, not built: bedding cracks that wander and break off, and upright flutes
          // of uneven width where water ran, each with its own tone (no courses, no blocks)
          float bkRowY = lamY * 1.15 + 1.5 * campF(vec2(along * 0.31, lamY * 0.22 + 9.0));
          float bkFy = fract(bkRowY);
          float bkKeep = smoothstep(0.42, 0.6, campN(vec2(along * 0.37 + 3.0, floor(bkRowY) * 3.7)));
          float bkCrack = (1.0 - smoothstep(0.015, 0.06, min(bkFy, 1.0 - bkFy))) * bkKeep;
          rock *= 1.0 - 0.3 * bkCrack * lamFace;
          float flute = campF(vec2(along * 1.45 + 0.6 * campN(vec2(p.y * 0.21, 5.0)), p.y * 0.09 + 21.0));
          rock *= 1.0 + lamFace * 0.8 * (flute - 0.5);
          rock *= 1.0 - 0.3 * lamFace * (1.0 - smoothstep(0.0, 0.05, abs(flute - 0.5)));
          // high on the walls the low sun still rakes the faces in patches: warmer and lighter there
          float campHigh = smoothstep(2.0, 12.0, p.y) * smoothstep(0.28, 0.5, campF(vec2(along * 0.11, p.y * 0.06 + 3.0)));
          rock = mix(rock, rock * vec3(1.55, 1.32, 1.14), 0.95 * campHigh * lamFace);
          // desert varnish: broad dark streaks that hang from the ledges down the faces
          rock *= 1.0 - 0.26 * lamFace * smoothstep(0.5, 0.78, campF(vec2(along * 1.7, p.y * 0.035 + 29.0)));
          // dark weather stains that run down the masses' faces
          rock *= 1.0 - 0.3 * lamFace * smoothstep(0.52, 0.8, campF(vec2(along * 0.8, p.y * 0.06 + 13.0)));
          // grain and weather stains
          rock *= 0.84 + 0.32 * campF(vec2(along * 1.9, y * 2.7));
          rock *= 0.9 + 0.2 * campN(vec2(along * 0.9, p.y * 0.07));
          if (uRockOpen > 0.5) {
            // Round 6: the masses' break-up is form (joints, beds and blocks are built). Nothing of it is drawn: no beds,
            // no bedding lines, no drawn joints, cracks or flutes. Colour only: each block's own shade, broad stains that
            // hang down the faces, grain.
            // (round 7) the blocks' own shades are faint (they drew as courses of masonry); fine level strata as tone
            // only where the form carries them; dark upright streaks hang down the faces, narrow and long, in patches
            float campBlockT = clamp(0.5 + 0.4 * (campTone - 0.5) + 0.55 * (blotch - 0.5), 0.0, 1.0);
            rock = mix(uRockMassDark, uRockMassLight, campBlockT);
            rock *= 1.0 + lamFace * (0.12 * lam - 0.06);
            float campStN = along * 2.6 + 0.5 * campN(vec2(p.y * 0.11, along * 0.3));
            float campStreak = smoothstep(0.62, 0.74, campN(vec2(campStN, p.y * 0.018 + 3.0))) * smoothstep(0.3, 0.62, campF(vec2(along * 0.19, p.y * 0.06 + 17.0)));
            rock *= 1.0 - 0.12 * lamFace * campStreak;
            // (round 8) level strata as tone (S01): broad and thin beds of unequal height that wander a little along the
            // wall, and thin dark bedding lines between some of them. Tone only: no blocks, no upright joints.
            float campBedY = p.y + 0.5 * campF(vec2(along * 0.07, 5.0));
            float campBedA = campN(vec2(campBedY * 0.9, 61.0));
            float campBedB = campN(vec2(campBedY * 2.7, 67.0));
            // (round 15, the lead: "a checked, wavy banding, like piled cardboard") the drawn strata and the upright weather
            // streaks are faint: broad beds as soft tone, a few thin bedding lines, cracks; the face is one tall mass
            // (round 17) the level tone bands of round 16 are held down (level banding stood at 0.48 against S01's 0.36)
            rock *= 1.0 + lamFace * (0.15 * (campBedA - 0.5) + 0.09 * (campBedB - 0.5));
            // (round 12) each bed has its own tone, with a crisp level edge to the next (beds half a metre and two metres
            // high), and the bedding lines are wide enough to be seen from the camp (they were under a pixel)
            float campStepA = campN(vec2(floor(campBedY * 1.9) * 7.31, 83.0));
            float campStepB = campN(vec2(floor(campBedY * 0.47 + 0.3) * 5.17, 89.0));
            rock *= 1.0 + lamFace * (0.06 * (campStepA - 0.5) + 0.17 * (campStepB - 0.5));
            float campBedEdge = 1.0 - smoothstep(0.0, 0.16, 1.0 - abs(fract(campBedY * 1.9) - 0.5) * 2.0);
            rock *= 1.0 - 0.14 * lamFace * campBedEdge * (0.35 + 0.65 * campN(vec2(along * 0.31, floor(campBedY * 1.9) * 3.7)));
            float campBedLine = 1.0 - smoothstep(0.0, 0.08, abs(fract(campBedY * 0.8 + campBedA * 1.5) - 0.5));
            // (round 10) crisp edges (S01's rock is crisp, with level strata and deep fissures): a second, finer set of thin
            // bedding lines, and thin dark fissures that run down the faces and wander a little
            float campBedLine2 = 1.0 - smoothstep(0.0, 0.09, abs(fract(campBedY * 2.3 + campBedB * 0.8) - 0.5));
            rock *= 1.0 - 0.14 * campBedLine2 * lamFace * smoothstep(0.3, 0.55, campN(vec2(along * 0.23, campBedY * 1.1 + 9.0)));
            float campFisN = campN(vec2(along * 0.8 + 0.06 * campN(vec2(p.y * 0.35, 3.0)), 7.0 + floor(p.y * 0.11 + campN(vec2(along * 0.3, 1.0))) * 3.1));
            float campFissure = (1.0 - smoothstep(0.0, 0.022, abs(campFisN - 0.5))) * smoothstep(0.35, 0.65, campF(vec2(along * 0.13, p.y * 0.05 + 41.0)));
            // (round 16) off: the fissures are built now; these drew as dark closed loops on the masses' broad faces
            rock *= 1.0 - 0.0 * campFissure * lamFace;
            rock *= 1.0 - 0.32 * campBedLine * lamFace * (0.4 + 0.6 * campN(vec2(along * 0.4, campBedY * 0.7)));
            {
              // (round 13, the lead: "like a layer cake ... no upright cracks") upright cracks as colour over the built
              // ones: thin dark cracks that wander a little and break off along their height, and narrow upright weather
              // streaks of unequal tone with crisp sides (water-run faces); the level lines above are drawn fainter
              float campUcX = along * 1.6 + 0.22 * campN(vec2(p.y * 0.45, floor(along * 1.6) * 3.1));
              float campUcOn = smoothstep(0.42, 0.56, campN(vec2(floor(campUcX) * 5.7, p.y * 0.21 + 2.0)));
              float campUc = (1.0 - smoothstep(0.02, 0.07, abs(fract(campUcX) - 0.5))) * campUcOn;
              // (round 16) the upright streaks' crisp sides drew as long loops (wood grain) on the broad faces: soft and faint
              rock *= 1.0 - 0.1 * campUc * lamFace;
              float campUsX = along * 3.4 + 0.3 * campN(vec2(p.y * 0.25, along * 0.9));
              float campUs = smoothstep(0.2, 0.8, campN(vec2(campUsX, p.y * 0.035 + 51.0)));
              // (round 17) the upright weather streaks are stronger and a fine upright grain lies over them (upright steps
              // stood at 0.34 against S01's 1.52, the fine step at 1.31 against 2.24)
              rock *= 1.0 + 0.24 * lamFace * (campUs - 0.5);
              float campUs2 = smoothstep(0.4, 0.6, campN(vec2(along * 8.5 + 0.3 * campN(vec2(p.y * 0.4, 7.0)), p.y * 0.06 + 71.0)));
              rock *= 1.0 + 0.2 * lamFace * (campUs2 - 0.5);
              rock *= 1.0 + 0.2 * lamFace * (campN(vec2(along * 19.0 + 0.4 * campN(vec2(p.y * 0.7, 3.0)), p.y * 0.16 + 91.0)) - 0.5);
            }
            rock *= 1.0 - 0.14 * lamFace * smoothstep(0.5, 0.78, campF(vec2(along * 1.7, p.y * 0.035 + 29.0)));
            rock *= 1.0 - 0.12 * lamFace * smoothstep(0.52, 0.8, campF(vec2(along * 0.8, p.y * 0.06 + 13.0)));
            // (round 15) the faces' fine step comes from grain, not from level lines
            rock *= 0.82 + 0.36 * campF(vec2(along * 2.3, p.y * 2.7));
            // (round 17) a fine grit of grain over all
            // (second pass) coarser, so that it holds at the cliffs' distance (13 px to the metre), with dark pocks; the rock a little greyer
            // its grain's size goes by the distance (a grain a few pixels across near and far, in two blended octaves): at
            // one size it ran together at the slot's walls, where a pixel is a hand's breadth
            float campMpp = max(length(dFdx(p)), length(dFdy(p)));
            float campGl = log2(clamp(0.28 / max(campMpp, 1e-4), 0.5, 32.0));
            float campG0 = exp2(floor(campGl));
            vec2 campGq = vec2(along, p.y * 0.93);
            float campGrit = mix(campN(campGq * campG0 + 7.0), campN(campGq * campG0 * 2.0 + 7.0), fract(campGl));
            float campPock = mix(campN(campGq * campG0 * 0.6 + 23.0), campN(campGq * campG0 * 1.2 + 23.0), fract(campGl));
            rock *= 0.68 + 0.64 * campGrit;
            // an upright grain of the same size (the faces' fine steps ran level more than upright)
            rock *= 0.86 + 0.28 * mix(campN(vec2(along * campG0 * 1.4, p.y * campG0 * 0.22) + 41.0), campN(vec2(along * campG0 * 2.8, p.y * campG0 * 0.44) + 41.0), fract(campGl));
            rock *= 1.0 - 0.26 * smoothstep(0.56, 0.7, campPock);
            rock *= 1.0 + 0.16 * smoothstep(0.6, 0.74, campN(vec2(along * 2.9, p.y * 3.1) + 57.0));
            rock = mix(vec3(dot(rock, vec3(0.3, 0.59, 0.11))), rock, 0.88);
          }
          float ledge = smoothstep(0.35, 0.8, vCampWorldN.y) * (0.5 + 0.5 * campN(p.xz * 0.9));
          rock = mix(rock, uRockPale, (0.55 - 0.33 * uRockOpen) * ledge);
          float foot = 1.0 - smoothstep(-1.2, 2.6, p.y);
          rock = mix(rock, uRockPale, 0.2 * foot);
          // haze and dust lie before the masses' feet
          // (round 8) less of it, and low: it bleached the rock's lower half
          // (round 13, the lead: "no dust hangs before the cliffs' feet") a warm veil, higher up the feet
          rock = mix(rock, vec3(0.62, 0.4, 0.23), 0.55 * uRockOpen * (1.0 - smoothstep(-1.0, 4.6, p.y)));
          // the rock round the canyon gap lies deepest in shade (the dark middle of S01)
          rock *= 1.0 - uRockGap.w * (1.0 - smoothstep(0.2 * uRockGap.z, uRockGap.z, distance(p.xz, uRockGap.xy)));
          // the cliff mass stands in its own shade (its sun shadow is not drawn): faces turned to the sun are held down
          rock *= 1.0 - uRockSun.w * (1.0 - uRockOpen) * smoothstep(0.0, 0.3, dot(normalize(vCampWorldN), uRockSun.xyz));
          // ledge tops and shoulders on the camp's side lie in the cliff's own shade too (no bright slivers along them)
          // (round 4: the masses' flanks that face the low sun stay lit: sharp sunlit edges against the shade)
          float campNdl = dot(normalize(vCampWorldN), uRockSun.xyz);
          float campFlankLit = smoothstep(0.28, 0.58, campNdl) * uRockOpen;
          rock *= 1.0 - 0.9 * uRockDeep * (1.0 - uRockOpen) * smoothstep(0.0, 0.12, campNdl) * (1.0 - 0.7 * campFlankLit);
          // (round 6) the masses: every face is flat, and the flanks of blocks and columns that are turned to the sun's side
          // catch its light: crisp lit faces against the shade. They are held to uRockSun.w of the sun's full strength there.
          rock *= mix(1.0, uRockSun.w, uRockOpen * smoothstep(0.0, 0.55, campNdl));
          // faces the low sun strikes: deep red-orange; in the clefts: brown-violet and dark
          float campLit = smoothstep(0.05, 0.5, dot(normalize(vCampWorldN), uRockSun.xyz)) * uRockOpen;
          rock = mix(rock, rock * uRockSunlit * 1.2, mix(0.36, 0.2, uRockOpen) * campLit * smoothstep(0.5, 0.9, campOpen));
          float campCleft = 1.0 - smoothstep(0.2, 0.85, campOpen);
          rock = mix(rock, uRockCleft * (0.45 + 0.65 * t), 0.72 * campCleft);
          rock *= 0.46 + 0.54 * smoothstep(0.15, 0.9, campOpen);
          // dust in the air before the cliffs: S01's rock stands paler and greyer behind it than the bare rock does
          rock = mix(rock, vec3(0.66, 0.4, 0.25), max(0.04 * uRockOpen, 0.06 * uRockDeep * (1.0 - uRockOpen)));
          // (round 8) held to S01's measured rock: red-brown, not orange (chroma about 20 to 30): a third toward its own grey, a little lighter
          // (round 13) the masses keep more of their red-orange (a warm grey, and less of it: they read pink-mauve)
          rock = mix(rock, vec3(dot(rock, vec3(0.3, 0.5, 0.2))) * mix(vec3(1.05, 0.98, 0.95), vec3(1.34, 0.9, 0.7), uRockOpen), mix(0.6, 0.42, uRockOpen)) * mix(1.6, 1.3, uRockOpen);
          // (round 15) with the orange rays off the masses the middle massif stood 3.7 C* under S01's: the masses keep more of
          // their own red-brown (0.5 -> 0.36 toward grey) and stand a little lighter
          // behind the mouth face, inside the canyon: deep shade, brown-violet (metres behind the face, along its normal)
          float campBehind = -dot(p.xz - uRockGap.xy, vec2(0.5736, 0.8192));
          // (the loaded cliff closes the gap about a metre behind the face: that wall lies in the slot's dark)
          rock = mix(rock, uRockCleft * 0.2, 0.93 * smoothstep(0.1, 0.85, campBehind) * uRockDeep);
          // (round 7, staged in the material) high in the slot the sky's light comes down between the walls: pale, hazy
          rock = mix(rock, vec3(0.6, 0.47, 0.4), 0.6 * smoothstep(0.1, 0.85, campBehind) * uRockDeep * smoothstep(3.0, 9.5, p.y));
          // the slot's flanks: walls that overlap before the gap and look along the face lie in shade (the dark narrow slot of S01)
          vec2 campG = p.xz - uRockGap.xy;
          float campFlank = smoothstep(0.45, 0.8, abs(dot(normalize(vCampWorldN).xz, vec2(0.8192, -0.5736))));
          float campSlot = campFlank * (1.0 - smoothstep(1.5, 2.6, abs(dot(campG, vec2(0.8192, -0.5736))))) * (1.0 - smoothstep(8.0, 12.0, dot(campG, vec2(0.5736, 0.8192))));
          rock = mix(rock, uRockCleft * 0.3, 0.85 * campSlot * max(uRockOpen, uRockDeep));
          // the camp's look: dusty sandstone, greyer than the paint
          rock = mix(rock, vec3(dot(rock, vec3(0.3, 0.5, 0.2))) * mix(vec3(1.08, 0.94, 0.86), vec3(1.04, 0.95, 0.93), uRockOpen), mix(0.18 * uRockDeep, 0.08, uRockOpen));
          // (round 13) faces the sun does not strike are duller than the lit ones (S01's rock in shade: chroma 24 to 26; ours 36)
          // (round 14) duller still (the left massif's chroma stood 9.3 over S01's, the right one's 8.1): 0.3 -> 0.74
          // (round 16) the masses' faces are broad and plain now: in shade they are deep red-brown (they drew pale mauve-grey:
          // the middle cliff's dark tenth stood 13 L* over S01's), less dulled (0.74 -> 0.5) and darker by a quarter
          rock = mix(rock, vec3(dot(rock, vec3(0.3, 0.5, 0.2))) * vec3(1.12, 0.94, 0.86), 0.72 * uRockOpen * (1.0 - campLit));
          rock *= 1.0 - uRockOpen * mix(0.38, 0.16, campLit);
          // the flanks the sun strikes: orange-red, not pure orange (they stood far over S01's chroma)
          rock = mix(rock, vec3(dot(rock, vec3(0.3, 0.5, 0.2))) * vec3(1.2, 0.93, 0.8), 0.68 * uRockOpen * campLit);
          {
            // (round 6, staged in the material) the left massif stands in the shade of the right one, darker and duller
            // (S01); faces that hang over are not lit from the sand below
            float campS = dot(campG, vec2(0.8192, -0.5736));
            float campLeftShade = uRockOpen * (1.0 - smoothstep(-22.0, -3.0, campS));
            // (round 13) deeper and duller (the left cliff's lit rock stood 8.3 over S01's, its chroma 4 over)
            rock = mix(rock, vec3(dot(rock, vec3(0.3, 0.5, 0.2))) * vec3(1.05, 0.96, 0.92), 0.88 * campLeftShade);
            rock *= 1.0 - 0.06 * campLeftShade;
            float campFarLeft = uRockOpen * (1.0 - smoothstep(-27.0, -13.0, campS));
            rock = mix(rock, vec3(dot(rock, vec3(0.3, 0.5, 0.2))), 0.12 * campFarLeft) * (1.0 - 0.16 * campFarLeft);
            rock *= 1.0 - 0.3 * uRockOpen * (1.0 - smoothstep(-0.5, 0.05, normalize(vCampWorldN).y));
          }
          {
            // (round 8, staged in the material) the rock under the sun stands against the light: dark red-brown, and
            // only the edges that turn toward the sun are lit (S01)
            float campS2 = dot(p.xz - uRockGap.xy, vec2(0.8192, -0.5736));
            float campUnderSun = smoothstep(20.0, 27.0, campS2) * max(uRockOpen, uRockDeep);
            rock = mix(rock, rock * vec3(0.78, 0.62, 0.54), campUnderSun);
            // (round 9) the right massif's faces stand a little lighter (S01: median lightness 34 against our 27)
            // (round 14) less (the middle cliff's lit rock stood 9.0 over S01's): 0.28 -> 0.03
            rock *= 1.0 + 0.03 * uRockOpen * smoothstep(3.0, 9.0, campS2);
            float campEdge = smoothstep(-0.05, 0.3, dot(normalize(vCampWorldN), uRockSun.xyz));
            rock += vec3(0.95, 0.5, 0.2) * 0.55 * campEdge * campUnderSun;
          }
          // loose stones on the sand and scree at the walls' feet: sand-brown, dusted (third colour channel = 1 - loose)
          float campLoose = (1.0 - diffuseColor.b) * uRockOpen;
          rock = mix(rock, mix(vec3(0.27, 0.14, 0.085), vec3(0.44, 0.25, 0.14), campTone) * (0.8 + 0.4 * campF(p.xz * 9.0)), campLoose);
          diffuseColor.rgb = rock;
        }`,
      )
      // dry sandstone has no sheen: under the look's low strong sun a wall seen along its length turned pale
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        {
          float campSheen = 1.0 - max(uRockOpen, uRockDeep);
          material.specularColor *= campSheen;
          material.specularColorBlended *= campSheen;
          material.specularF90 *= campSheen;
        }`,
      );
  };
  m.userData.campRockUniforms = uniforms;
  m.customProgramCacheKey = () => (masses ? 'camp_look_red_rock_masses_v74' : 'camp_look_red_rock_v74');
  return m;
}

/** The sun's glare and fan of rays in the dusty air: one sheet far off in the sun's own direction, added to the picture. */
export function createCampSunGlare(sunDir: THREE.Vector3, centre: THREE.Vector3, part: 'glow' | 'rays' | 'haze' = 'glow'): THREE.Mesh {
  const g = CAMP_LOOK.glare;
  const mat = new THREE.ShaderMaterial({
    name: part === 'glow' ? 'camp_look_sun_glare' : part === 'haze' ? 'camp_look_sun_haze' : 'camp_look_sun_rays',
    transparent: true,
    // the glow stands far off in the sun's direction and is hidden by whatever stands before it (rock hides the sun);
    // the shafts are light in the near air and lie over the picture
    depthTest: part !== 'rays',
    depthWrite: false,
    fog: false,
    // (round 11) 'haze': the dust that stands in the far air round the sun, drawn as a sheet that covers (not adds):
    // the far horizon beside the sun sinks into it, the sky round the sun is graded gold and only the sun's core is white
    blending: part === 'haze' ? THREE.NormalBlending : THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uHaze: { value: part === 'haze' ? 1 : 0 },
      uHazeColor: { value: new THREE.Color(g.hazeColor) },
      uColor: { value: new THREE.Color(g.color) },
      uStrength: { value: g.strength },
      uRays: { value: g.rayCount },
      uRayStrength: { value: g.rayStrength },
      uVeil: { value: g.veil },
      uPart: { value: part === 'glow' ? 0 : 1 },
      uRs: { value: part === 'rays' ? g.rayRadiusM / g.radiusM : 1 },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);${part === 'rays' ? ' gl_Position.z = 0.0;' : ''} }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform vec3 uColor; uniform float uStrength; uniform float uRays; uniform float uPart; uniform float uRayStrength; uniform float uVeil; uniform float uHaze; uniform vec3 uHazeColor; uniform float uRs;
      float h1(float x) { return fract(sin(x * 91.3458) * 47453.5453); }
      // noise round the circle: it closes on itself after per steps (no seam where the angle wraps)
      float n1(float x, float per) { float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(mod(i, per)), h1(mod(i + 1.0, per)), f); }
      void main() {
        vec2 d = (vUv - 0.5) * 2.0;
        float r = length(d);
        if (r >= 1.0) discard;
        if (uHaze > 0.5) { gl_FragColor = vec4(uHazeColor * uStrength, 0.97 * (1.0 - smoothstep(0.12, 0.36, r))); return; }
        float a = atan(d.y, d.x);
        // (round 13) the near air's glow keeps its size on the shafts' wider sheet: rb is r as the glow's sheet has it
        float rb = r * uRs;
        float fall = (1.0 - r) * (1.0 - r);
        // no drawn disc and no star: a broad bloom that falls off evenly, and a few wide soft shafts through the dust
        // (round 9) the sun stands in open sky: a bright pale sun with a wide pale halo (S01's corner is near white)
        // (round 11) a smaller white core: the sky round it stays gold (S01: 244, 214, 170 beside the sun)
        float core = 4.0 * exp(-r * r * 1800.0) + 0.6 * exp(-r * 40.0);
        // (round 11) the halo falls off within the open sky: the sky is graded from the sun outward
        // (round 14) fainter (the top quarter's p90 stood 6.7 over S01's): 0.12 -> 0.06, 0.03 -> 0.012
        float halo = 0.06 * exp(-r * 11.0) + 0.012 * fall;
        float turn = a / 6.2832 + 0.5;
        float fine = floor(uRays * 2.3 + 0.5);
        // (round 5) wide soft shafts of unequal strength, each uneven along its length; they fall toward the sand and
        // fade toward the level, where the rock stands beside the sun
        // (round 6) many fine rays: two fans of narrow shafts of unequal strength, with clear air between them
        // (round 7) a few broad soft shafts (S01): no fine fan, no hard stripes; they fade in the dusty air near the sun
        // (round 8) narrow shafts of unequal strength and width: most of the fan is clear air
        // (round 11) broad soft shafts of unequal strength, a few fine ones among them
        // (round 13) single shafts with clear air between them (the broad soft ones lay as one pale wash over rock and dunes)
        float sh = 0.0;
        // (round 16, the lead: "a clear fan of rays") the fan of many narrow rays is all but gone (a fifth); the shafts are the
        // few set ones below
        float ray = 0.2 * (pow(smoothstep(0.5, 0.95, n1(turn * uRays, uRays)), 1.5) * 1.8 + pow(n1(turn * fine + 0.37, fine), 3.4) * 0.2);
        {
          // five shafts at set slants below the level (5, 9.5, 14, 20 and 28 degrees): from the camp they cross the cliffs'
          // faces, the tent's roof and wall and the dunes (S01); each is uneven round the fan
          float phi = asin(clamp(-d.y / max(r, 1e-4), -1.0, 1.0));
          // (round 16) soft broad shafts: each twice as broad, so that they run into each other at their feet
          // (round 17) S01's fan: nine soft shafts of unequal breadth and strength, from a little over the level down to
          // 50 degrees below it
          sh = 0.45 * exp(-pow((phi + 0.05) / 0.03, 2.0)) + 0.7 * exp(-pow((phi - 0.04) / 0.035, 2.0)) + 0.55 * exp(-pow((phi - 0.125) / 0.03, 2.0))
            + 1.0 * exp(-pow((phi - 0.21) / 0.045, 2.0)) + 0.6 * exp(-pow((phi - 0.3) / 0.035, 2.0)) + 0.9 * exp(-pow((phi - 0.4) / 0.05, 2.0))
            + 0.5 * exp(-pow((phi - 0.5) / 0.04, 2.0)) + 0.7 * exp(-pow((phi - 0.62) / 0.055, 2.0)) + 0.45 * exp(-pow((phi - 0.76) / 0.06, 2.0));
          sh *= 0.7 + 0.3 * n1(turn * 9.0 + 0.5, 9.0);
        }
        float down = clamp(-d.y / max(r, 1e-4), 0.0, 1.0);
        // (round 8) the shafts fall toward the sand and the camp; few go up or level
        // (round 11) they fan over the cliff beside the sun as well (S01)
        // (round 13) they slant across the cliffs and the tent as well (S01): half strength at the level
        ray *= mix(0.5, 1.0, smoothstep(-0.05, 0.3, down)) * smoothstep(-0.45, -0.1, down);
        // the set shafts keep one strength along their length (over the cliffs by the sun they are no stronger than over the
        // tent), and end before the sheet's rim
        // (round 14) they reach the tent's cloth (they faded out before it: 0.6..0.9 of the sheet -> 0.82..0.99)
        // (weaker over the cliffs by the sun, stronger out over the tent: the middle cliff's lit rock stood 9.0 over S01's)
        // (round 15) they thin out away from the sun (S01's shafts are clearest on the rock beside the sun and are
        // gone before the tent): 0.7..1.6 outward -> 1.0..0.35
        sh *= 0.4 * mix(1.0, 0.35, smoothstep(0.23, 0.57, r)) * (1.0 - smoothstep(0.8, 0.99, r)) * smoothstep(0.03, 0.12, rb);
        // the fan of shafts through the dust, and the lit dust between them (a veil that thins away from the sun)
        // (round 14) the fan keeps its size on the wider sheet: rq is r as round 13's sheet had it
        float rq = min(1.0, r * 1.3077);
        float rays = (ray * (0.5 * pow(1.0 - rq, 1.4) + 0.3 * exp(-rb * 3.5)) * (1.0 - smoothstep(0.7, 1.0, rq)) * smoothstep(0.02, 0.1, rb) + sh) * uRayStrength + uVeil * 1.25 * exp(-rb * 8.5) * max(0.0, 1.0 - rb)
          // (round 7) the sun's glow lies over the cliff's edge beside it (S01): a soft bloom in the near air
          // (round 11) a wide soft bloom over rock and horizon beside the sun: no straight edge stands against the sky
          // (close round the sun it is strong, so that rock and far mesa beside the sun melt into it; from 0.15 of the
          // sheet outward it is faint: a broader one lifted the whole right massif, 53 light against S01's 35)
          // (round 12) the dust lies low: below and beside the sun it is lit more (S01: 87 light right of the sun), over
          // the cliff's top beside the sun less (ours stood 11.7 over S01's there)
          // (round 13) the near cliff's edge by the sun is veiled: the bloom is stronger close by the sun, and the lit dust
          // below the sun is half as strong (the dunes at right middle stood 13.9 over S01's)
          // (round 14) 1.6 -> 1.9 close by the sun (the rock beside it is less lit now; its edge must stay veiled)
          // (round 15) a smaller bloom (the lead: "a large white bloom"): 1.9 -> 1.3 close by, 0.25 -> 0.16 farther out
          // (round 16) the core is wider (the ring where the bloom falls under L 90 lay at 50 px, S01's at 80) and the
          // warm glow round it stronger (chroma round the sun fell in round 15)
          // (round 17) a wider core that still falls off evenly (no flat top: that drew as a pale disc), a stronger warm glow
          + (2.45 * exp(-rb * rb * 135.0) + 0.095 * exp(-rb * 12.0)) * mix(0.75, 1.5, smoothstep(0.15, 0.8, down))
          + 0.3 * exp(-rb * 9.5) * smoothstep(0.3, 0.9, down) * smoothstep(0.03, 0.1, rb);
        // (round 8) where rock hides the sun no bright disc lies over the rock: the near air's glow is ring-shaped there
        // (the sun's own core and halo are drawn behind the rock and show only in open sky)
        rays *= mix(0.8, 1.0, smoothstep(0.01, 0.11, rb));
        float v = mix(core + halo, rays, uPart) * uStrength;
        // the middle is pale; the glow and shafts keep the warm colour of the dust
        vec3 c = mix(uColor, vec3(1.0, 0.95, 0.84), clamp(core * 0.3 + halo * 0.7, 0.0, 1.0) * (1.0 - uPart));
        // (round 8) the air close round the sun is pale (S01's corner is near white-gold), warmer farther out
        c = mix(c, vec3(1.0, 0.76, 0.44), uPart * exp(-rb * 12.7));
        gl_FragColor = vec4(c * v, 1.0);
      }`,
  });
  // the haze stands nearer than the glow: beyond the camp's own rock and dunes, before the far horizon (which begins
  // 88 m from S01's camera); its sheet is as wide to the eye as the glow's
  // (round 12) the sun's own glow stands just before the haze, not behind the far mesa: the mesa's straight edges cut the
  // sun's white core. The camp's own rock and dunes still hide it.
  const dist = part === 'haze' ? g.hazeDistanceM : part === 'glow' ? g.hazeDistanceM - 1 : g.distanceM;
  const rad = ((part === 'rays' ? g.rayRadiusM : g.radiusM) * dist) / g.distanceM;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2, rad * 2), mat);
  mesh.name = part === 'glow' ? 'camp_look_sun_glare' : part === 'haze' ? 'camp_look_sun_haze' : 'camp_look_sun_rays';
  mesh.position.copy(centre).addScaledVector(sunDir, dist);
  mesh.lookAt(centre);
  mesh.renderOrder = part === 'haze' ? 898 : 900;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function softStreakTexture(seed: number): THREE.DataTexture {
  const w = 256;
  const data = new Uint8Array(w * w * 4);
  for (let y = 0; y < w; y++) {
    const v = y / w;
    // thick at the ground, thinning upward; soft at both ends
    const up = Math.pow(1 - v, 1.6) * Math.min(1, v / 0.1);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const ends = Math.min(1, u / 0.25) * Math.min(1, (1 - u) / 0.25);
      const streak = tileFbm(u * 0.5, v * 2.0, 4, seed + 5);
      const wisps = tileFbm(u, v * 4.0, 8, seed + 9);
      const a = Math.min(1, Math.max(0, up * ends * ends * (streak * wisps * 4.6 - 0.32)));
      const i = (y * w + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(255 * a);
    }
  }
  const tex = new THREE.DataTexture(data, w, w, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export interface CampBlowingSand {
  readonly streamers: THREE.Mesh;
  readonly cliffFoot: THREE.Mesh;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
}

/**
 * Blowing sand: low streamers standing along the wind round the camp, and taller, fainter dust at the cliff foot.
 * Sheets are bright toward the sun and dim away from it (colour per vertex), so the dust reads as lit, not as fog.
 */
export function createCampBlowingSand(
  seed: number,
  floorY: number,
  sunDirXZ: readonly [number, number],
  crests: readonly (readonly [number, number, number])[] = [],
): CampBlowingSand {
  const b = CAMP_LOOK.blowingSand;
  const tex = softStreakTexture(seed);
  let n = 0;
  const rnd = () => hash2(n++, 7, seed + 101);
  const range = (a: number, c: number) => a + (c - a) * rnd();
  const col = new THREE.Color(b.color);

  const build = (
    count: number,
    place: (i: number) => { x: number; z: number; len: number; h: number; yaw: number; bright: number; y?: number },
  ): THREE.BufferGeometry => {
    const pos: number[] = [];
    const uv: number[] = [];
    const colr: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < count; i++) {
      const q = place(i);
      const dx = Math.cos(q.yaw) * q.len * 0.5;
      const dz = Math.sin(q.yaw) * q.len * 0.5;
      const base = pos.length / 3;
      const y0 = q.y ?? floorY - 0.06;
      pos.push(q.x - dx, y0, q.z - dz, q.x + dx, y0, q.z + dz, q.x + dx, y0 + q.h, q.z + dz, q.x - dx, y0 + q.h, q.z - dz);
      const flip = rnd() < 0.5;
      uv.push(flip ? 1 : 0, 0, flip ? 0 : 1, 0, flip ? 0 : 1, 1, flip ? 1 : 0, 1);
      for (let k = 0; k < 4; k++) colr.push(col.r * q.bright, col.g * q.bright, col.b * q.bright);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx);
    return g;
  };

  const windYaw = Math.atan2(b.windDir[1], b.windDir[0]);
  // brighter where the sheet lies toward the sun from the camp's middle
  const towardSun = (x: number, z: number) => {
    const d = ((x - 21) * sunDirXZ[0] + (z - 51) * sunDirXZ[1]) / 20;
    return 0.62 + 0.38 * Math.min(1, Math.max(0, 0.5 + 0.5 * d));
  };

  // round 7: low sand blowing round the open crate (S01), under knee height
  const nearCrate = 10;
  const streamGeom = build(b.streamerCount + crests.length + nearCrate, (i) => {
    if (i >= b.streamerCount + crests.length) {
      const x = 22.225 + range(-1.9, 1.7);
      const z = 54.381 + range(-1.5, 1.1);
      return { x, z, len: range(1.1, 2.4), h: range(0.1, 0.26), yaw: windYaw + range(-0.16, 0.16), bright: 0.8 * towardSun(x, z) };
    }
    if (i >= b.streamerCount) {
      // sand smoking off a dune's crest: a sheet standing on the crest, trailing down the wind
      const c = crests[i - b.streamerCount];
      const len = range(2.4, 5.0);
      return {
        x: c[0] + b.windDir[0] * len * 0.42,
        z: c[2] + b.windDir[1] * len * 0.42,
        y: c[1] - 0.1,
        len,
        h: range(0.7, 1.4),
        yaw: windYaw + range(-0.12, 0.12),
        bright: 0.6 * towardSun(c[0], c[2]),
      };
    }
    const x = range(6, 34);
    let z = range(36, 57.5);
    // (round 11) low dust drifts at the tent, the crate and the table, under knee height and lit by the sun (round 5
    // moved these 10.5 m back, before the cliffs, where they stood as a band of fog at the cliffs' feet)
    const inCamp = x > 14.5 && x < 28.5 && z > 46.5;
    return {
      x,
      // (none stands nearer the eye than the open crate: a sheet there drew as a pale band across it)
      z: inCamp && z > 54.3 ? z - 4 : z,
      len: inCamp ? range(1.4, 3.0) : range(b.streamerLengthM[0], b.streamerLengthM[1]),
      h: inCamp ? range(0.1, 0.24) : range(b.streamerHeightM[0], b.streamerHeightM[1]),
      yaw: windYaw + range(-0.22, 0.22),
      bright: towardSun(x, z) * (inCamp ? 0.9 : 1),
    };
  });
  const footGeom = build(b.cliffFootCount, () => {
    const s = rnd();
    // along the foot of the cliff face at the mouth (the face runs at about 35 degrees)
    const x = -8 + s * 40 + range(-1.5, 1.5);
    const z = 37.5 - s * 9 + range(0, 5);
    return {
      x,
      z,
      len: range(12, 22),
      h: range(b.cliffFootHeightM[0], b.cliffFootHeightM[1]),
      yaw: -0.25 + range(-0.2, 0.2),
      bright: towardSun(x, z),
    };
  });

  const mk = (name: string, opacity: number) =>
    new THREE.MeshBasicMaterial({
      name,
      map: tex,
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
  const streamMat = mk('camp_look_blowing_sand', b.streamerOpacity);
  const footMat = mk('camp_look_cliff_foot_dust', b.cliffFootOpacity);
  const streamers = new THREE.Mesh(streamGeom, streamMat);
  streamers.name = 'camp_look_blowing_sand';
  streamers.renderOrder = 20;
  const cliffFoot = new THREE.Mesh(footGeom, footMat);
  cliffFoot.name = 'camp_look_cliff_foot_dust';
  cliffFoot.renderOrder = 10;
  for (const m of [streamers, cliffFoot]) {
    m.castShadow = false;
    m.receiveShadow = false;
    m.frustumCulled = false;
  }
  const span = 5.0;
  const update = (t: number): void => {
    const safeT = Number.isFinite(t) ? t : 0;
    const d = (((safeT * b.driftMps) % span) + span) % span;
    streamers.position.set(b.windDir[0] * (d - span * 0.5), 0, b.windDir[1] * (d - span * 0.5));
    cliffFoot.position.set(b.windDir[0] * (d - span * 0.5) * 0.3, 0, 0);
  };
  update(0);
  return {
    streamers,
    cliffFoot,
    update,
    dispose: () => {
      streamGeom.dispose();
      footGeom.dispose();
      streamMat.dispose();
      footMat.dispose();
      tex.dispose();
    },
  };
}

export interface CampTroddenMap {
  readonly texture: THREE.DataTexture;
  readonly x0: number;
  readonly z0: number;
  readonly sizeM: number;
  /** the slope that a full byte step of the map stands for */
  readonly slopeScale: number;
  readonly prints: number;
}

/**
 * The trodden sand of the camp as one map over its own ground: single prints along the ways people walk (the walk's
 * stops from world/layout.json, the tent door, off toward the canyon mouth) and broken, churned sand where they
 * stand about (table, crate, tent door). R = how dark, G and B = the slope of the trodden surface along x and z.
 */
export function createCampTroddenMap(seed: number): CampTroddenMap {
  const t = CAMP_LOOK.tracks;
  const T = CAMP_LOOK.trodden;
  const size = T.textureSize;
  const x0 = T.centre[0] - T.sizeM / 2;
  const z0 = T.centre[1] - T.sizeM / 2;
  const texel = T.sizeM / size;
  const h = new Float32Array(size * size);
  const dark = new Float32Array(size * size);
  let n = 0;
  const rnd = () => hash2(n++, 19, seed + 211);
  let prints = 0;
  const print = (x: number, z: number, yaw: number, len: number, wid: number, depth: number): void => {
    prints++;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const r = Math.ceil((len * 0.9) / texel);
    const px = Math.round((x - x0) / texel);
    const pz = Math.round((z - z0) / texel);
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const xi = px + i;
        const zi = pz + j;
        if (xi < 2 || zi < 2 || xi >= size - 2 || zi >= size - 2) continue;
        const dx = i * texel;
        const dz = j * texel;
        const a = (dx * c + dz * s) / (len * 0.5);
        const b = (-dx * s + dz * c) / (wid * 0.5);
        const d = Math.sqrt(a * a + b * b);
        if (d > 1.9) continue;
        // a dent with soft walls, the sand pushed up unevenly behind it; no ruled rim
        // (round 13) a tighter dent and less sand pushed up behind it: a print the size of a boot, not a blot
        // (round 14) a boot's print: a broad sole before and a round heel behind it, a low waist between them, both
        // flat-floored with soft walls; the sand pressed out stands as one soft rim round the whole print, and the
        // floor lies in its own shade
        const sole = Math.hypot((a - 0.3) / 0.68, b / 1.0);
        const heel = Math.hypot((a + 0.7) / 0.36, b / 0.74);
        // (round 15) wide soft walls (they began at 0.55 of the print's half-size and ended at 1.15: hard-edged holes)
        const fl = (q: number): number => { const tt = Math.min(1, Math.max(0, (q - 0.25) / 1.05)); return 1 - tt * tt * (3 - 2 * tt); };
        const inS = fl(sole);
        const inH = 0.9 * fl(heel);
        const dent = -Math.max(inS, inH);
        const q = Math.min(sole, heel);
        const push = 0.12 * Math.exp(-((a + 1.35) * (a + 1.35)) * 3.0 - b * b * 1.2);
        const rim = 0.22 * Math.exp(-(q - 1.3) * (q - 1.3) * 5.0);
        h[zi * size + xi] += depth * (dent + push + rim);
        dark[zi * size + xi] = Math.max(dark[zi * size + xi], 0.16 * Math.max(inS, inH));
      }
    }
  };
  const band = new Float32Array(size * size);
  const trail = (pts: readonly (readonly [number, number])[], sideM: number): void => {
    for (let pass = 0; pass < T.passes; pass++) trailOnce(pts, sideM + (pass === 0 ? 0 : (rnd() - 0.5) * 1.5 * T.pathHalfWidthM));
    // the path itself: a band along the way, soft at its edges, uneven along its length
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const d = Math.hypot(bx - ax, bz - az) || 1;
      const ux = (bx - ax) / d;
      const uz = (bz - az) / d;
      const reach = T.pathHalfWidthM * 1.8;
      const i0 = Math.max(2, Math.floor((Math.min(ax, bx) - reach - x0) / texel));
      const i1 = Math.min(size - 3, Math.ceil((Math.max(ax, bx) + reach - x0) / texel));
      const j0 = Math.max(2, Math.floor((Math.min(az, bz) - reach - z0) / texel));
      const j1 = Math.min(size - 3, Math.ceil((Math.max(az, bz) + reach - z0) / texel));
      for (let j = j0; j <= j1; j++) {
        for (let ii = i0; ii <= i1; ii++) {
          const px = x0 + ii * texel - ax;
          const pz = z0 + j * texel - az;
          const al = Math.min(d, Math.max(0, px * ux + pz * uz));
          const across = Math.hypot(px - ux * al, pz - uz * al);
          const wide = T.pathHalfWidthM * (0.7 + 0.6 * tileNoise((ii / size) * 37, (j / size) * 37, 37, seed + 311));
          const v = 1 - Math.min(1, Math.max(0, (across - 0.4 * wide) / (1.1 * wide)));
          const k = j * size + ii;
          band[k] = Math.max(band[k], v * v * (3 - 2 * v));
        }
      }
    }
  };
  const trailOnce = (pts: readonly (readonly [number, number])[], sideM: number): void => {
    let left = true;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const d = Math.hypot(bx - ax, bz - az);
      const yaw = Math.atan2(bz - az, bx - ax);
      for (let g = 0.2; g < d; g += t.stepM * (0.85 + 0.3 * rnd())) {
        const k = g / d;
        const off = (left ? 1 : -1) * 0.1 + sideM + (rnd() - 0.5) * 0.1;
        left = !left;
        print(
          ax + (bx - ax) * k - Math.sin(yaw) * off,
          az + (bz - az) * k + Math.cos(yaw) * off,
          yaw + (rnd() - 0.5) * 0.4,
          t.printLengthM * (0.85 + 0.35 * rnd()),
          t.printWidthM * (0.85 + 0.4 * rnd()),
          T.printDepthM * (0.5 + 0.7 * rnd()),
        );
      }
    }
  };
  const start = [25.556, 55.011] as const;
  const table = [24.303, 53.293] as const;
  const crate = [22.987, 54.946] as const;
  const tableBack = [24.795, 52.949] as const;
  const tentDoor = [19.9, 52.3] as const;
  const mouthWay = [13.2, 43.5] as const;
  // round 15: no ways over the right half (start -> table -> crate -> table's back, table's back -> mouth and back are
  // taken away): S01's sand there is clean wind ripple. Prints lie between the tent, the crate and the table's near end.
  void tableBack;
  trail([table, crate], 0);
  // round 17: the way from the walker's stand to the crate and to the table's near end is walked again (S01 has its
  // dark prints there, in the sand before the crate's right corner)
  trail([start, [24.3, 55.2], crate], 0);
  trail([start, [24.9, 54.2], table], 0.15);
  // round 16: the sand between crate and table is walked again (one more way each way, beside the first)
  trail([crate, [23.75, 53.85], table], 0.42);
  trail([table, [22.6, 53.0], tentDoor], -0.3);
  trail([tentDoor, [21.4, 53.6], crate], 0);
  trail([crate, [21.2, 53.2], tentDoor], 0.4);
  trail([tentDoor, [21.0, 49.9], mouthWay], 0.1);
  // where people stand about: many prints over each other, every way round
  const stands: readonly (readonly [number, number, number])[] = [[crate[0], crate[1], 1.2], [tentDoor[0], tentDoor[1], 1.2]];
  for (let i = 0; i < t.scuffCount; i++) {
    const [sx, sz, sr] = stands[i % stands.length];
    const a = rnd() * Math.PI * 2;
    const r = sr * Math.sqrt(rnd());
    print(sx + Math.cos(a) * r, sz + Math.sin(a) * r, rnd() * Math.PI * 2, t.printLengthM * (0.8 + 0.7 * rnd()), t.printWidthM * (0.9 + 0.8 * rnd()), T.printDepthM * (0.25 + 0.45 * rnd()));
  }
  // churned sand under the stands: lumps of many sizes, fading out
  for (let j = 2; j < size - 2; j++) {
    for (let i = 2; i < size - 2; i++) {
      const x = x0 + i * texel;
      const z = z0 + j * texel;
      let zone = 0;
      for (const [sx, sz, sr] of stands) zone = Math.max(zone, 1 - Math.min(1, Math.hypot(x - sx, z - sz) / (sr * 1.5)));
      // (round 6) the paths: churned sand along them, and their own darker tone
      const path = band[j * size + i];
      if (path > 0) {
        const lumpP = 0.8 * (tileFbm(i / size, j / size, 100, seed + 313) - 0.5) + 0.2 * (tileNoise((i / size) * 170, (j / size) * 170, 170, seed + 317) - 0.5);
        h[j * size + i] += T.pathChurnM * path * lumpP * 2;
        dark[j * size + i] = Math.max(dark[j * size + i], 0.45 * path);
      }
      if (zone <= 0) continue;
      const zz = zone * zone * (3 - 2 * zone);
      // small lumps (a hand to a foot across), not broad swells: at a low sun broad swells read as cast shade
      // (round 14) no lumps of the map's own cell size (they drew as dark square speckle at the shade's edge by the crate)
      const lump = 0.8 * (tileFbm(i / size, j / size, 90, seed + 301) - 0.5) + 0.2 * (tileNoise((i / size) * 160, (j / size) * 160, 160, seed + 307) - 0.5);
      h[j * size + i] += T.churnM * zz * lump * 2;
      dark[j * size + i] = Math.max(dark[j * size + i], 0.12 * zz);
    }
  }
  const data = new Uint8Array(size * size * 4);
  const slopeScale = T.slopeScale;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const k = j * size + i;
      const il = Math.max(0, i - 1);
      const ir = Math.min(size - 1, i + 1);
      const jl = Math.max(0, j - 1);
      const jr = Math.min(size - 1, j + 1);
      const dx = (h[j * size + ir] - h[j * size + il]) / ((ir - il) * texel);
      const dz = (h[jr * size + i] - h[jl * size + i]) / ((jr - jl) * texel);
      // deeper places are a little darker as well (their own shade)
      const d = Math.min(1, dark[k]);
      data[k * 4] = Math.round(255 * d);
      data[k * 4 + 1] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + (0.5 * dx) / slopeScale)));
      data[k * 4 + 2] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + (0.5 * dz) / slopeScale)));
      data[k * 4 + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return { texture, x0, z0, sizeM: T.sizeM, slopeScale, prints };
}

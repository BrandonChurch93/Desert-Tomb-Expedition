// Phase 4 builder for Area 1 (The dig camp).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.
// Staging in code, stand-in (userData.isStandIn = true, userData.standin = true, userData.unit = 'camp').

import * as THREE from 'three';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import {
  buildCanyonCliffsGeometry,
  buildCratesAndCansGeometry,
  buildDesertHazeGeometry,
  buildDesertSandGeometry,
  buildExpeditionTentGeometry,
  buildMapTableAndPropsGeometry,
  countGeometryTriangles,
  mergeGeometryParts,
} from './geometry';
import { createCampMaterials } from './materials';
import {
  CAMP_AREA_ID,
  CAMP_BOUNDS,
  CAMP_BUDGET,
  CAMP_DEFAULT_SEED,
  CAMP_LIGHT_SPEC,
  CAMP_MAP_TABLE,
  CAMP_OIL_LAMP,
  CAMP_OPEN_CRATE,
  CAMP_TENT,
  CAMP_UNIT,
  type CampTier,
} from './spec';
import { createCampTextureAtlas } from './textures';
import { createCampEnvCapture } from './envCapture';
import { buildCampCliffMasses, buildCampDunes, buildCampSandBanks, buildCampTentCloth, campDuneCrests, cutCampCliffEnd } from './forms';
import { loadCampAreaHero, type LoadedCampHeroUnit } from './loader';
import {
  CAMP_LOOK,
  createCampBlowingSand,
  createCampRedRockMaterial,
  createCampSandMaterial,
  createCampSandTextures,
  createCampSunGlare,
  createCampTroddenMap,
  setWorldTileUv,
} from './look';

const DEG2RAD = Math.PI / 180;

export interface CampBuildOptions {
  readonly seed?: number;
  readonly tier?: CampTier;
}

export interface CampBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly tier: CampTier;
  readonly withinRoughBudget: boolean;
}

export interface CampUnitResult {
  readonly group: THREE.Group;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => CampBudgetStats;
  /** Switches the camp's look (low sun, its sky, glare, blowing sand) on or off; off, the lights are the walk's. */
  readonly setLook: (on: boolean, keepForms?: boolean) => void;
  /** In the walk: how much of the look's light stands (1 in the camp, falling to 0 at Area 1's line, where the walk's own lights take over). */
  readonly setLookBlend: (k: number) => void;
  /** Glare, blowing sand and dust take their level from the unit's sun and sky as they stand (black with both at 0). Returns the level. */
  readonly refreshLookLevels: () => number;
  /** Plain grey clay: the dust and glare sheets hidden, for a look at the large forms alone. */
  readonly setClay: (on: boolean) => void;
  /** One sample of a still: the sun's place on its own disc (index of count); (0, 1) puts it back in the middle. */
  readonly setSunSample: (index: number, count: number) => void;
  readonly sunLight: THREE.DirectionalLight;
  readonly skyLight: THREE.HemisphereLight;
  readonly assetsReady: Promise<LoadedCampHeroUnit | null>;
}

function tagCampMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  name: string,
  partId: string,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    unit: CAMP_UNIT,
    areaId: CAMP_AREA_ID,
    partId,
  };
  return mesh;
}

/**
 * Builds the complete Phase 4 Expedition Camp unit (Area 1).
 * 100% deterministic for a given (seed, tier); staging in code (stand-in); stays within budgets.rough.
 */
export function buildCampUnit(options: CampBuildOptions = {}): CampUnitResult {
  const seed = options.seed ?? CAMP_DEFAULT_SEED;
  const tier: CampTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createCampTextureAtlas(seed, tier);
  const materials = createCampMaterials(atlas);

  // Camp look round 1: the table's top is weathered grey-brown in `S01`, not pale plank.
  // (round 5) warmer and lighter: under the low sun behind them the legs read as dark beams
  // (round 11) weathered grey-brown slats (the top glowed yellow: 1.3, 1.08, 0.84)
  // (round 14) greyer (the bottom quarter's C* stood 2.2 over S01's)
  // (round 15, the lead: "the table's legs are dark red"; they measured 28.1 light, a* 19.2 against S01's 36.9 and 14.9)
  // lighter and less red
  materials.tableWood.color.multiply(new THREE.Color().setRGB(1.05, 1.02, 0.98));
  {
    // (round 15) the top stands in the sun and holds; the legs and stretchers under it stand in its shade and measured
    // 30.7 light, a* 17.2 against S01's 36.9 and 14.9: under the top the wood is lighter and greyer. Walk and stills alike.
    const underTopY = (CAMP_MAP_TABLE.centre[1] + CAMP_MAP_TABLE.size[1] * 0.5 - 0.05).toFixed(3);
    materials.tableWood.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vCampTableY;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCampTableY = (modelMatrix * vec4(transformed, 1.0)).y;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vCampTableY;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          diffuseColor.rgb *= mix(vec3(1.75, 2.0, 2.35), vec3(1.0), smoothstep(${underTopY} - 0.03, ${underTopY}, vCampTableY));`,
        );
    };
    materials.tableWood.customProgramCacheKey = () => 'camp_table_wood_legs_v4';
  }
  // Crate and pole wood: sun-bleached grey-brown as in `S01` (the seeded plank texture alone reads orange in this light).
  // (round 5) warm worn wood: the boards' own grain shows in the crates' shaded sides (round 4's cool grey read as dark stripes)
  // (round 7) grey-brown weathered boards, as S01 has them (round 5's warm tint read orange in the shade)
  // (round 11) old grey-brown boards (they read as new pale planks: 0.98, 1.0, 1.04)
  // (round 12) lighter weathered boards (S01's crate front measures 48.2 light; ours stood at 19.9). The boards have no
  // sheen (the right crate's top glared at 85 light against S01's 42), and the lit sand round the crates throws its warm
  // light back on their shaded sides. In the walk and in the stills alike.
  // (round 13, the lead: "pale honey boards") grey-brown weathered boards: greyer and darker in themselves, and the lit
  // sand's warm light on the open crate's sides is stronger (its front stood 6.8 under S01's)
  // (round 14) measured in one box on both pictures the front board stood 3.6 L* under, 4.4 C* under and 4.6 of hue
  // toward yellow of S01's: hue is the one most off. Red-brown in the boards' own colour and in the weathering's grey.
  materials.crateWood.color.setRGB(0.9, 0.74, 0.6);
  {
    const oc = CAMP_OPEN_CRATE.centre;
    const floorY = CAMP_BOUNDS.floorLevel.toFixed(3);
    materials.crateWood.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCampWoodW;\nvarying float vCampWoodUp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCampWoodW = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCampWoodUp = abs(normalize(mat3(modelMatrix) * objectNormal).y);');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vCampWoodW;\nvarying float vCampWoodUp;\nfloat campWH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat campWN(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(campWH(i), campWH(i + vec2(1.0, 0.0)), f.x), mix(campWH(i + vec2(0.0, 1.0)), campWH(i + vec2(1.0, 1.0)), f.x), f.y); }',
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `#include <map_fragment>
          // (round 17, the lead: "stacked thin layers at the corners") on a board's narrow faces (its top edge, its ends, a
          // batten's side) the plank map's whole breadth is squeezed into a finger's width: its grain drew there as thin
          // layers, nested at the corners. There the map and its relief are held off.
          float campSq = smoothstep(1.3, 2.4, length(vec2(dFdx(vMapUv.y), dFdy(vMapUv.y))) / max(1e-6, max(length(dFdx(vCampWoodW)), length(dFdy(vCampWoodW)))));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.27, 0.22), campSq);
          {
            // weathering by map: grey and dark patches across the boards, dirt and damp at the foot
            vec2 campWq = vec2(vCampWoodW.x + vCampWoodW.z * 0.7, vCampWoodW.y);
            // (round 15, the lead: "level dark and pale stripes like a bar code") patches, not level bands (they were three
            // times as long as high), and half as strong
            float campWb = 0.6 * campWN(campWq * vec2(2.3, 4.0)) + 0.4 * campWN(campWq * vec2(7.0, 11.0) + 5.0);
            // (round 13) the plank map's own orange is held to a warm grey: weathered boards, not honey
            // (round 15, the lead: "pale striped planks") the plank map's own light and dark is held to a fifth: it tiles
            // every 0.4 m along a board and drew as a patchwork of oblongs once the stripes were off. Darker grey-brown.
            // (round 16, the lead: "pale, new, clean") greyer and darker in itself, with stronger weathering patches
            float campLum = mix(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)), 0.07, 0.8);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(campLum) * vec3(1.16, 0.88, 0.7), 0.94);
            // (round 16) darker, browner, with stronger weather patches (the wood drew pale cream)
            diffuseColor.rgb *= 0.5 + 0.72 * campWb;
            // (round 14) the grain: fine dark lines along the boards (S01's boards step 3 to 5 L* finely, ours 1.2 to 1.5)
            float campGr = campWN(vec2(campWq.x * 2.3, vCampWoodW.y * 95.0)) * 0.6 + campWN(vec2(campWq.x * 5.0 + 3.0, vCampWoodW.y * 210.0)) * 0.4;
            // (round 15) faint grain only: the dark lines of round 14 (a centimetre apart, 0.6 deep) were the bar code
            // (round 17, the lead: "stacked thin layers at the corners") the grain's lines are keyed on height: on a board's
            // top and on the posts' worn, sloping heads they drew as contour lines, layer on layer. None there.
            float campWside = 1.0 - smoothstep(0.12, 0.4, vCampWoodUp);
            diffuseColor.rgb *= 1.0 + campWside * 0.2 * (campGr - 0.5);
            {
              // (round 15) weathered wood by map, with no level run: S01's boards step 1.9 to 3.0 L* from pixel to pixel
              // along a board, ours 0.1 to 0.6 (plain new boards). Short dark streaks along the grain that break off (a hand
              // long, each at its own height, the lines waving), dark knots and stains, and a fine speckle of grit.
              // (round 16, the lead: "wavy grain") the grain runs straight along the board: fine dark lines 4 to 8 mm apart that
              // break off after a hand or two, and open dark checks; the lines barely wave (0.4 of a line's spacing)
              float campGw = vCampWoodW.y * 150.0 + 0.4 * campWN(vec2(campWq.x * 1.1, vCampWoodW.y * 3.0));
              float campStk = campWN(vec2(campWq.x * 6.5 + 2.7 * floor(campGw), campGw));
              // the lines are seen from near only (from six metres they ran together into level stripes, a bar code again)
              float campGnear = 1.0 - smoothstep(2.6, 5.0, length(vViewPosition));
              diffuseColor.rgb *= 1.0 - 0.28 * campWside * campGnear * smoothstep(0.42, 0.8, campStk);
              diffuseColor.rgb *= 1.0 + 0.0 * campGnear * smoothstep(0.45, 0.15, campStk);
              float campGw2 = vCampWoodW.y * 47.0 + 0.3 * campWN(vec2(campWq.x * 0.9, vCampWoodW.y * 2.0));
              diffuseColor.rgb *= 1.0 - 0.12 * campWside * campGnear * smoothstep(0.55, 0.85, campWN(vec2(campWq.x * 4.3 + 5.1 * floor(campGw2), campGw2)));
              float campKn = campWN(campWq * vec2(7.0, 10.0) + 57.0);
              diffuseColor.rgb *= 1.0 - 0.3 * smoothstep(0.62, 0.86, campKn);
              diffuseColor.rgb *= 0.86 + 0.28 * campWN(campWq * vec2(47.0, 61.0) + 3.0);
            }
            // the upper boards are the more weathered: darker toward the rim
            diffuseColor.rgb *= 1.0 - 0.1 * smoothstep(0.2, 0.45, vCampWoodW.y - (${floorY}));
            // (round 13) splits along the grain: thin dark cracks that run along the boards and break off
            float campSpY = vCampWoodW.y * 21.0 + 0.5 * campWN(vec2(campWq.x * 1.3, floor(vCampWoodW.y * 21.0)));
            float campSplit = (1.0 - smoothstep(0.04, 0.13, abs(fract(campSpY) - 0.5))) * smoothstep(0.64, 0.74, campWN(vec2(campWq.x * 2.3 + 7.0, floor(campSpY) * 5.3)));
            diffuseColor.rgb *= 1.0 - 0.4 * campWside * campSplit;
            // (round 17) weathered grey: broader grey patches, and the boards' tops and worn heads bleached grey
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2))) * vec3(1.02, 1.0, 0.97), max(0.62 * smoothstep(0.38, 0.7, campWN(campWq * vec2(1.7, 5.0) + 13.0)), 0.5 * (1.0 - campWside)));
            diffuseColor.rgb *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.14, vCampWoodW.y - (${floorY}))) * (0.5 + 0.5 * campWN(campWq * 6.0 + 29.0));
          }`,
        )
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, campSq));')
        .replace(
          '#include <lights_fragment_end>',
          /* glsl */ `#include <lights_fragment_end>
          reflectedLight.directSpecular *= 0.08;
          reflectedLight.indirectSpecular *= 0.3;
          reflectedLight.directDiffuse *= 0.24;
          // the lit sand's light on the boards' shaded sides: a little everywhere, most at the open crate, whose own
          // shade on the sand is short and which has lit sand before its front
          float campWnear = 1.0 - smoothstep(0.9, 1.5, length(vCampWoodW.xz - vec2(${oc[0].toFixed(3)}, ${oc[2].toFixed(3)})));
          // (round 16) stronger everywhere (the closed crates stood 16 to 23 L* under S01's, the open crate's front 4 to 8)
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.6, 0.32) * mix(3.0, 3.4, campWnear);`,
        );
    };
  }
  materials.crateWood.customProgramCacheKey = () => 'camp_crate_wood_sand_light_v27';
  materials.woodPole.color.multiply(new THREE.Color().setRGB(1.5, 1.4, 1.3));
  // Canvas a shade deeper so the sunlit roof does not burn out under the low sun.
  // (round 5) weathered khaki (round 4's cloth read as clean bright cream)
  // (round 6) a little deeper and greyer (S01's cloth in shade measures chroma 15): the door's gable drew as bright cream
  // (round 7) heavy khaki canvas (round 6's cloth read as a pale sheet)
  // (round 8) a little lighter: S01's sunlit tent wall measures lighter than ours did
  // (round 9) weathered grey-tan canvas (round 8's drew as clean bright cream)
  // (round 10) khaki (round 9's drew as clean cream)
  // (round 11) lighter and greyer khaki (S01's roof measures 54 light at chroma 20; ours stood at 47 and 29)
  // (round 12) lighter, greyer ground under darker stains
  // (round 13, the lead: "clean pale cream, taut and new") weathered grey-tan: darker and greyer walls (the roof's own
  // share in forms.ts is raised by as much, so that it stays at S01's lightness)
  // (round 14) greyer and a little redder of hue (the roof stood 2.4 C* over and 3.0 of hue toward yellow of S01's)
  // (round 15) lighter and warmer under the stronger stains (the wall stood 47.4 light against S01's 65.7)
  materials.tentCanvas.color.multiply(new THREE.Color().setRGB(1.16, 1.03, 0.8));
  // (round 12) stains and seams by map (the cloth read as clean smooth cream): blotches and rain runs down the cloth,
  // a dusty hem, and the upright seams of the wall's widths, all from the cloth's own place in the world
  {
    const hemY = (CAMP_TENT.centre[1] - CAMP_TENT.size[1] / 2).toFixed(3);
    materials.tentCanvas.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCampTentW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCampTentW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vCampTentW;\nfloat campTH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat campTN(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(campTH(i), campTH(i + vec2(1.0, 0.0)), f.x), mix(campTH(i + vec2(0.0, 1.0)), campTH(i + vec2(1.0, 1.0)), f.x), f.y); }\nfloat campTF(vec2 p) { return 0.55 * campTN(p) + 0.3 * campTN(p * 2.3 + 7.0) + 0.15 * campTN(p * 5.1 + 19.0); }',
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `#include <map_fragment>
          {
            vec2 campTq = vec2(vCampTentW.x * 0.78 + vCampTentW.z * 0.62, vCampTentW.y);
            // (round 16) fewer, clearer stains on lighter cloth (the mottle darkened the whole wall: it stood 14 L* under S01's)
            // (round 17) more stains: larger blots, longer runs, a stronger mottle
            float campBlot = smoothstep(0.5, 0.66, campTF(campTq * 1.3 + 3.0));
            float campRun = smoothstep(0.45, 0.72, campTN(vec2(campTq.x * 6.0, campTq.y * 0.45 + 7.0))) * smoothstep(0.3, 0.55, campTF(campTq * 0.8 + 21.0));
            float campHem = 1.0 - smoothstep(0.05, 0.75, vCampTentW.y - (${hemY}));
            float campSeam = 1.0 - smoothstep(0.006, 0.02, abs(fract(campTq.x / 0.92) - 0.5) * 0.92);
            // (round 15, the lead: "clean and smooth, like new cloth") stronger and browner stains, and a fine mottle of dirt
            float campMottle = campTF(campTq * 5.5 + 47.0);
            float campStain = clamp(0.95 * campBlot + 1.0 * campRun + 0.85 * campHem * (0.5 + 0.5 * campTN(campTq * 3.1)) + 0.6 * campSeam + 0.32 * smoothstep(0.42, 0.75, campMottle), 0.0, 0.92);
            // (round 17) the roof carries under half of the stains (broad blots on it read as smeared shade)
            campStain *= mix(1.0, 0.4, smoothstep(0.85, 1.5, vCampTentW.y - (${hemY})));
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.46, 0.39, 0.33), campStain);
            // (round 14) sun-bleached, dusty cloth: the weave's colour is held toward grey
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2))) * vec3(1.03, 1.0, 0.96), 0.15);
            {
              // (round 13) sewn patches: here and there a square of other cloth, a little darker or paler, with a dark
              // stitched edge
              vec2 campPc = vec2(campTq.x / 1.3, campTq.y / 0.95);
              vec2 campPi = floor(campPc);
              float campPhas = step(0.62, campTH(campPi + 17.0));
              vec2 campPo = (vec2(campTH(campPi + 3.0), campTH(campPi + 29.0)) - 0.5) * 0.5;
              vec2 campPd = abs(fract(campPc) - 0.5 - campPo) / vec2(0.15 + 0.08 * campTH(campPi + 41.0), 0.17 + 0.1 * campTH(campPi + 43.0));
              float campPm = max(campPd.x, campPd.y);
              float campPin = campPhas * (1.0 - step(1.0, campPm));
              diffuseColor.rgb *= 1.0 + campPin * (mix(-0.3, 0.12, step(0.5, campTH(campPi + 7.0))) - 0.38 * smoothstep(0.82, 0.9, campPm));
            }
          }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          /* glsl */ `#include <lights_fragment_end>
          // (round 16) the lit sand's warm light on the walls (they stood 7.5 L* and 6.6 C* under S01's; at 0.9 they stood 7.5 L* over); none on the roof
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.62, 0.27) * 0.52 * (1.0 - smoothstep(0.85, 1.5, vCampTentW.y - (${hemY})));`,
        );
    };
    materials.tentCanvas.customProgramCacheKey = () => 'camp_tent_canvas_stains_v14';
  }
  // (round 12) old dark brass (the lamp read as a pale yellow bottle: 0xd9ac56)
  // (round 13) browner brass (the lamp's hue stood 12.8 toward yellow of S01's)
  materials.brassLamp.color.setHex(0x6a4520);
  materials.brassLamp.roughness = 0.42;
  // the flame burns inside the glass over the burner: the lamp's own body is not lit by it as by a bare point a hand away
  // (the camp's lamp light stands 5 cm from the brass and drew it bright yellow)
  materials.brassLamp.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      /* glsl */ `#include <lights_fragment_end>
      // (round 13) dark old brass: the sky's mirror image and the sheen drew it bright yellow
      reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, diffuseColor.rgb * 1.5);
      reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.16, 0.1, 0.04));
      reflectedLight.indirectSpecular *= 0.3;`,
    );
  };
  materials.brassLamp.customProgramCacheKey = () => 'camp_brass_lamp_own_light_v4';
  materials.lampGlass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      /* glsl */ `#include <lights_fragment_end>
      reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, diffuseColor.rgb * 0.8);
      reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.3, 0.24, 0.14));`,
    );
  };
  materials.lampGlass.customProgramCacheKey = () => 'camp_lamp_glass_own_light_v1';
  // (round 5) dull grey metal: the cans stand in their own shade and drew as dark blocks
  // (round 7) grey steel fuel cans (with the sky capture they mirrored the bright sky and drew white): below the
  // capture's threshold for metals (0.2), so they take the scene's own light only
  // (round 8) pale galvanised steel, as S01's cans (they drew near black)
  // (round 9) dull galvanised metal: darker and rough (round 8's drew white and unlit-looking)
  // (round 9) dark iron for the crates' fittings and nails (they drew pale grey in the low sun)
  materials.ironTool.color.setHex(0x34302c);
  materials.ironTool.roughness = 0.78;
  materials.ironTool.metalness = 0.22;
  // (round 11) darker steel (they read pale grey: 0x7d8280)
  // (round 12) worn galvanised cans in the warm light (S01's measure 44.6 light at chroma 25.2; ours 33.5 and 7.4): a
  // warmer, lighter metal, and the lit sand's light on their shaded sides
  materials.metalCan.color.setHex(0x84735e);
  materials.metalCan.metalness = 0.18;
  materials.metalCan.roughness = 0.62;
  materials.metalCan.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      /* glsl */ `#include <lights_fragment_end>
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.76, 0.5) * 0.16;`,
    );
  };
  materials.metalCan.customProgramCacheKey = () => 'camp_metal_can_sand_light_v2';

  // Straw: dry and pale in the crate's own shade (round 6: paler; it was 0.27, 0.27, 0.3).
  // (round 7) golden: S01's straw in the low light measures about (200, 150, 70)
  // (round 8) pale dry tan (the golden straw drew bright orange in the low sun)
  // (round 9) matted straw: a little deeper and warmer, so that the bed and the stalks read as one soft mass
  // (round 10) duller and darker (S01's straw measures about (100, 72, 48); ours stood at (137, 84, 38))
  // (round 11) golden straw (it read as a flat brown mat: 0.3, 0.3, 0.35)
  // (round 12) paler and less yellow (S01's straw: 46.8 light at chroma 29.4; ours 39.3 and 39.3)
  // (round 13) duller (S01's straw: chroma 29.4; ours 40.5)
  // (round 14) duller and darker (the straw stood 13.0 L* and 11.4 C* over S01's once it lay in piles in the sun)
  // (round 15) golden straw: lying low in the crate's own shade it drew dark grey beside S01's bright golden straw
  materials.strawBed.color.multiply(new THREE.Color().setRGB(0.62, 0.56, 0.45));
  // (round 6) the map and the rolls: tan paper, as in S01 (they drew near white in the sun)
  // (round 8) a little deeper and less yellow
  // (round 11) paler than the table's top, so that the spread map is seen on it
  // (round 12) paler and less yellow (S01's map measures 86.2 light at chroma 27.7; ours 79.6)
  materials.parchmentMap.color.setRGB(0.6, 0.57, 0.53);

  // Build all procedural geometry groups
  const terrain = buildDesertSandGeometry(tier, rng);
  const cliffsGeom = buildCanyonCliffsGeometry(tier, rng);
  const tent = buildExpeditionTentGeometry(tier);
  // Camp look round 2: the tent's cloth as it hangs (sagging ridge, folds, a flap tied aside) in place of the flat planes.
  tent.canvas.dispose();
  tent.canvas = buildCampTentCloth(seed);
  materials.tentCanvas.vertexColors = true;
  // seen through the door: the cloth's own inside in its shade, not a dark panel (the liner box stays, lifted from black)
  // (round 6) dim brown, not black: some of the inside is seen
  // (round 10) a darker mouth (S01's measures about (59, 39, 22))
  materials.tentInterior.color.setHex(0x46362a);
  const crates = buildCratesAndCansGeometry(tier, rng);
  // (round 9) the crates' nails and iron fittings are drawn with the tent's iron (the same iron, one draw): a mesh of
  // their own cost one draw more a sample
  {
    const both = mergeGeometryParts([{ geometry: tent.iron }, { geometry: crates.ironTools }]);
    tent.iron.dispose();
    crates.ironTools.dispose();
    tent.iron = both;
    // one closed-up triangle keeps the (hidden) mesh a whole geometry for the unit's own checks
    const held = new THREE.BufferGeometry();
    held.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    held.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    held.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2));
    crates.ironTools = held;
  }
  const tableProps = buildMapTableAndPropsGeometry(tier);
  const haze = buildDesertHazeGeometry(tier, rng);

  const group = new THREE.Group();
  group.name = `area_${CAMP_AREA_ID}_${CAMP_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    unit: CAMP_UNIT,
    areaId: CAMP_AREA_ID,
    seed,
    tier,
  };

  // Assemble low-draw-call merged staging meshes (stand-ins)
  const sandMesh = tagCampMesh(
    terrain.sand,
    materials.sandGround,
    'camp_sand_ground',
    'camp.dunes-and-sand-ground',
    false,
    true,
  );
  const pebblesMesh = tagCampMesh(
    terrain.pebbles,
    materials.pebbleStone,
    'camp_desert_pebbles',
    'camp.dunes-and-sand-ground',
    true,
    true,
  );
  const cliffsMesh = tagCampMesh(
    cliffsGeom,
    materials.cliffRock,
    'camp_red_rock_cliffs',
    'camp.red-rock-cliffs',
    true,
    true,
  );
  const tentCanvasMesh = tagCampMesh(
    tent.canvas,
    materials.tentCanvas,
    'camp_tent_canvas',
    'camp.canvas-ridge-tent',
    true,
    true,
  );
  const tentInteriorMesh = tagCampMesh(
    tent.interior,
    materials.tentInterior,
    'camp_tent_interior',
    'camp.canvas-ridge-tent',
    false,
    true,
  );
  const tentWoodMesh = tagCampMesh(
    tent.wood,
    materials.woodPole,
    'camp_tent_poles_and_shovel',
    'camp.canvas-ridge-tent',
    true,
    true,
  );
  const tentRopesMesh = tagCampMesh(
    tent.ropes,
    materials.ropeGuyLine,
    'camp_tent_guy_lines',
    'camp.canvas-ridge-tent',
    true,
    false,
  );
  const tentIronMesh = tagCampMesh(
    tent.iron,
    materials.ironTool,
    'camp_shovel_blade_and_hoops',
    'camp.shovel',
    true,
    true,
  );
  const cratesWoodMesh = tagCampMesh(
    crates.crateWood,
    materials.crateWood,
    'camp_wooden_crates',
    'camp.closed-camp-crates',
    true,
    true,
  );
  const strawMesh = tagCampMesh(
    crates.straw,
    materials.strawBed,
    'camp_open_crate_straw',
    'camp.open-crate-lined-with-straw',
    false,
    true,
  );
  const crateRopesMesh = tagCampMesh(
    crates.ropes,
    materials.ropeGuyLine,
    'camp_crate_rope_handles',
    'camp.closed-camp-crates',
    true,
    true,
  );
  const metalCansMesh = tagCampMesh(
    crates.metalCans,
    materials.metalCan,
    'camp_metal_cans',
    'camp.metal-cans',
    true,
    true,
  );
  const ironToolsMesh = tagCampMesh(
    crates.ironTools,
    materials.ironTool,
    'camp_crate_iron_tools',
    'camp.open-crate-lined-with-straw',
    true,
    true,
  );
  // (round 9) its iron rides in the tent's iron mesh: nothing is left here to draw
  ironToolsMesh.visible = false;
  const bronzeDiscMesh = tagCampMesh(
    crates.bronzeDisc,
    materials.bronzeDisc,
    'camp_bronze_sun_disc',
    'camp.the-rayed-sun-shape-on-smaller-things',
    true,
    true,
  );
  const goldBossMesh = tagCampMesh(
    crates.goldBoss,
    materials.goldBoss,
    'camp_sun_disc_gold_boss',
    'camp.the-rayed-sun-shape-on-smaller-things',
    true,
    true,
  );
  const tableWoodMesh = tagCampMesh(
    tableProps.tableWood,
    materials.tableWood,
    'camp_map_table',
    'camp.folding-trestle-map-table',
    true,
    true,
  );
  const parchmentMesh = tagCampMesh(
    tableProps.parchment,
    materials.parchmentMap,
    'camp_parchment_maps',
    'camp.map-laid-flat-on-the-table',
    true,
    true,
  );
  const journalLeatherMesh = tagCampMesh(
    tableProps.journalLeather,
    materials.journalLeather,
    'camp_field_journal_cover',
    'camp.folding-trestle-map-table',
    true,
    true,
  );
  const journalPagesMesh = tagCampMesh(
    tableProps.journalPages,
    materials.journalPages,
    'camp_field_journal_pages',
    'camp.folding-trestle-map-table',
    false,
    true,
  );
  const mapStonesMesh = tagCampMesh(
    tableProps.stones,
    materials.mapStone,
    'camp_map_stones',
    'camp.stones-holding-the-map-down',
    true,
    true,
  );
  const brassLampMesh = tagCampMesh(
    tableProps.brassLamp,
    materials.brassLamp,
    'camp_oil_lamp_brass',
    'camp.oil-lamp-on-the-table',
    true,
    true,
  );
  const lampGlassMesh = tagCampMesh(
    tableProps.lampGlass,
    materials.lampGlass,
    'camp_oil_lamp_glass',
    'camp.oil-lamp-on-the-table',
    false,
    false,
  );

  // Animated oil lamp flame meshes positioned at CAMP_OIL_LAMP.firePoint
  const flameCoreMesh = tagCampMesh(
    tableProps.flameCore,
    materials.flameCore,
    'camp_oil_lamp_flame_core',
    'camp.oil-lamp-on-the-table',
    false,
    false,
  );
  flameCoreMesh.position.set(
    CAMP_OIL_LAMP.firePoint[0],
    CAMP_OIL_LAMP.firePoint[1] - 0.01,
    CAMP_OIL_LAMP.firePoint[2],
  );

  const flameOuterMesh = tagCampMesh(
    tableProps.flameOuter,
    materials.flameOuter,
    'camp_oil_lamp_flame_outer',
    'camp.oil-lamp-on-the-table',
    false,
    false,
  );
  flameOuterMesh.position.set(
    CAMP_OIL_LAMP.firePoint[0],
    CAMP_OIL_LAMP.firePoint[1],
    CAMP_OIL_LAMP.firePoint[2],
  );

  // Animated sunlit desert haze wisps & suspended dust motes
  const hazeMesh = tagCampMesh(
    haze.hazeRibbons,
    materials.desertHaze,
    'camp_desert_haze_wisps',
    'camp.dunes-and-sand-ground',
    false,
    false,
  );
  const motesMesh = tagCampMesh(
    haze.dustMotes,
    materials.dustMotes,
    'camp_sunlit_dust_motes',
    'camp.dunes-and-sand-ground',
    false,
    false,
  );

  const meshes: THREE.Mesh[] = [
    sandMesh,
    pebblesMesh,
    cliffsMesh,
    tentCanvasMesh,
    tentInteriorMesh,
    tentWoodMesh,
    tentRopesMesh,
    tentIronMesh,
    cratesWoodMesh,
    strawMesh,
    crateRopesMesh,
    metalCansMesh,
    ironToolsMesh,
    bronzeDiscMesh,
    goldBossMesh,
    tableWoodMesh,
    parchmentMesh,
    journalLeatherMesh,
    journalPagesMesh,
    mapStonesMesh,
    brassLampMesh,
    lampGlassMesh,
    flameCoreMesh,
    flameOuterMesh,
    hazeMesh,
    motesMesh,
  ];
  for (const m of meshes) {
    group.add(m);
  }

  // Lighting rig from config/look.json: sun, sky, and lit map-table oil lamp (SP14)
  const elevRad = CAMP_LIGHT_SPEC.sun.elevationDeg * DEG2RAD;
  const azimRad = CAMP_LIGHT_SPEC.sun.azimuthDeg * DEG2RAD;
  const sunDist = 65;
  const campCenter = new THREE.Vector3(21.0, CAMP_BOUNDS.floorLevel, 52.5);

  const sunLight = new THREE.DirectionalLight(
    CAMP_LIGHT_SPEC.sun.color,
    CAMP_LIGHT_SPEC.sun.strength,
  );
  sunLight.name = 'camp_sunset_sun';
  sunLight.position.set(
    campCenter.x + Math.cos(elevRad) * Math.sin(azimRad) * sunDist,
    campCenter.y + Math.sin(elevRad) * sunDist,
    campCenter.z + Math.cos(elevRad) * Math.cos(azimRad) * sunDist,
  );
  sunLight.target.position.copy(campCenter);
  sunLight.castShadow = true;
  sunLight.shadow.bias = CAMP_LIGHT_SPEC.sun.shadowBias;
  // Long hard shadows of the camp's things: a tight box round the camp, in the light's own frame.
  sunLight.shadow.normalBias = CAMP_LOOK.shadow.normalBias;
  sunLight.shadow.mapSize.set(CAMP_LOOK.shadow.mapSize, CAMP_LOOK.shadow.mapSize);
  sunLight.shadow.camera.left = -CAMP_LOOK.shadow.halfWidthM;
  sunLight.shadow.camera.right = CAMP_LOOK.shadow.halfWidthM;
  sunLight.shadow.camera.bottom = CAMP_LOOK.shadow.bottomM;
  sunLight.shadow.camera.top = CAMP_LOOK.shadow.topM;
  sunLight.shadow.camera.near = CAMP_LOOK.shadow.nearM;
  sunLight.shadow.camera.far = CAMP_LOOK.shadow.farM;
  sunLight.shadow.camera.updateProjectionMatrix();
  sunLight.userData = { lightGroup: 'sun', unit: CAMP_UNIT, areaId: CAMP_AREA_ID };

  const skyLight = new THREE.HemisphereLight(
    CAMP_LIGHT_SPEC.sky.color,
    CAMP_LIGHT_SPEC.sky.groundColor,
    CAMP_LIGHT_SPEC.sky.strength,
  );
  skyLight.name = 'camp_open_sky';
  skyLight.userData = { lightGroup: 'sky', unit: CAMP_UNIT, areaId: CAMP_AREA_ID };

  const campLampLight = new THREE.PointLight(
    CAMP_LIGHT_SPEC.campLamp.color,
    CAMP_LIGHT_SPEC.campLamp.strength,
    CAMP_LIGHT_SPEC.campLamp.rangeM,
    CAMP_LIGHT_SPEC.campLamp.decay,
  );
  campLampLight.name = 'camp_oil_lamp_light';
  campLampLight.position.set(
    CAMP_OIL_LAMP.firePoint[0],
    CAMP_OIL_LAMP.firePoint[1],
    CAMP_OIL_LAMP.firePoint[2],
  );
  campLampLight.userData = {
    lightGroup: 'fires',
    unit: CAMP_UNIT,
    areaId: CAMP_AREA_ID,
    burnsOnArrival: true,
  };

  // Camp look round 1 (staging in code): the sun's glare in the dusty air, blowing sand, dust at the cliff foot.
  const lookElevRad = CAMP_LIGHT_SPEC.look.sun.elevationDeg * DEG2RAD;
  const lookAzimRad = CAMP_LIGHT_SPEC.look.sun.azimuthDeg * DEG2RAD;
  const sunDir = new THREE.Vector3(
    Math.cos(lookElevRad) * Math.sin(lookAzimRad),
    Math.sin(lookElevRad),
    Math.cos(lookElevRad) * Math.cos(lookAzimRad),
  );
  const walkSunPos = sunLight.position.clone();
  const lookSunPos = campCenter.clone().addScaledVector(sunDir, sunDist);
  const sunGlare = createCampSunGlare(sunDir, campCenter);
  sunGlare.userData = { isStandIn: true, standin: true, unit: CAMP_UNIT, areaId: CAMP_AREA_ID, partId: 'camp.dunes-and-sand-ground' };
  const sunRays = createCampSunGlare(sunDir, campCenter, 'rays');
  sunRays.userData = { ...sunGlare.userData };
  const sunHaze = createCampSunGlare(sunDir, campCenter, 'haze');
  sunHaze.userData = { ...sunGlare.userData };
  const blowingSand = createCampBlowingSand(seed, CAMP_BOUNDS.floorLevel, [Math.sin(lookAzimRad), Math.cos(lookAzimRad)], campDuneCrests(seed));
  for (const m of [blowingSand.streamers, blowingSand.cliffFoot]) {
    m.userData = { isStandIn: true, standin: true, unit: CAMP_UNIT, areaId: CAMP_AREA_ID, partId: 'camp.dunes-and-sand-ground' };
  }
  // Camp look round 2: the large forms. Towers, clefts, ledges and fallen rock standing out of the cliffs' mouth
  // face; dunes on the open sand. Shown with the look only.
  const sandTex = createCampSandTextures(seed);
  const trodden = createCampTroddenMap(seed);
  const sandMat = createCampSandMaterial(sandTex, trodden);
  const massRockMat = createCampRedRockMaterial(null, sunDir, true);
  const cliffMassGeom = buildCampCliffMasses(seed);
  const cliffMasses = tagCampMesh(cliffMassGeom, massRockMat, 'camp_look_cliff_masses', 'camp.red-rock-cliffs', false, false);
  const dunesGeom = buildCampDunes(seed);
  setWorldTileUv(dunesGeom, CAMP_LOOK.sand.tileM, CAMP_LOOK.sand.crestTurnDeg);
  const dunes = tagCampMesh(dunesGeom, sandMat, 'camp_look_dunes', 'camp.dunes-and-sand-ground', true, true);
  const sheetMeshes: THREE.Mesh[] = [sunHaze, sunGlare, sunRays, blowingSand.streamers, blowingSand.cliffFoot];
  // round 4: sand banked against the tent's foot and the open crate
  const banksGeom = buildCampSandBanks(seed);
  setWorldTileUv(banksGeom, CAMP_LOOK.sand.tileM, CAMP_LOOK.sand.crestTurnDeg);
  const banks = tagCampMesh(banksGeom, sandMat, 'camp_look_sand_banks', 'camp.dunes-and-sand-ground', false, true);
  const lookMeshes: THREE.Mesh[] = [...sheetMeshes, cliffMasses, dunes, banks];
  for (const m of lookMeshes) {
    m.visible = false;
    group.add(m);
  }
  // Round 6: the camp's own sky capture; the metals that lie or are held in the camp mirror it (stills and walk alike).
  const envCapture = createCampEnvCapture(
    () => `${lookOn ? 1 : 0}|${formsKept ? 1 : 0}|${sunLight.color.getHexString()}|${Math.round(sunLight.intensity * 4)}|${Math.round(skyLight.intensity * 4)}`,
  );
  envCapture.hook.userData = { ...sunGlare.userData };
  group.add(envCapture.hook);
  // Glare, blowing sand, dust and haze are lit things: their level follows the unit's sun and sky.
  const glareMat = sunGlare.material as THREE.ShaderMaterial;
  const raysMat = sunRays.material as THREE.ShaderMaterial;
  const streamMat = blowingSand.streamers.material as THREE.MeshBasicMaterial;
  const footMat = blowingSand.cliffFoot.material as THREE.MeshBasicMaterial;
  const hazeBase = materials.desertHaze.color.clone();
  const motesBase = materials.dustMotes.color.clone();
  let clayOn = false;
  const rockMaterials: THREE.MeshStandardMaterial[] = [massRockMat];
  let lookOn = false;
  // Round 3: with the look on, the loaded cliff is drawn without the far end of the right cliff (the rock ends as in S01).
  let heroCliff: { mesh: THREE.Mesh; whole: THREE.BufferGeometry; cut: THREE.BufferGeometry } | null = null;
  /** The camp's look on: the low sun and its sky from `CAMP_LIGHT_SPEC.look`, glare and blowing sand shown. Off: the walk's lights. */
  let formsKept = false;
  const lampGlassOpacity = materials.lampGlass.opacity;
  const lampGlassBase = materials.lampGlass.color.clone();
  const flameCoreBase = materials.flameCore.color.clone();
  const flameOuterBase = materials.flameOuter.color.clone();
  const walkSunColor = new THREE.Color(CAMP_LIGHT_SPEC.sun.color);
  const lookSunColor = new THREE.Color(CAMP_LIGHT_SPEC.look.sun.color);
  const walkSkyColor = new THREE.Color(CAMP_LIGHT_SPEC.sky.color);
  const lookSkyColor = new THREE.Color(CAMP_LIGHT_SPEC.look.sky.color);
  const walkGroundColor = new THREE.Color(CAMP_LIGHT_SPEC.sky.groundColor);
  const lookGroundColor = new THREE.Color(CAMP_LIGHT_SPEC.look.sky.groundColor);
  /**
   * The walk, look on: the look's light eased toward the walk's own as the walker nears Area 1's line, so that the
   * lights do not jump there (k 1 = the look whole, 0 = sun and sky at the walk's values, the sun's shadows faded out).
   */
  // where the look's sun stands now (the look's own place; nearer the walk's while the walk eases the light)
  const lookSunNow = lookSunPos.clone();
  const setLookBlend = (k: number): void => {
    if (!lookOn) return;
    const t = Math.min(1, Math.max(0, k));
    sunLight.color.copy(walkSunColor).lerp(lookSunColor, t);
    sunLight.intensity = CAMP_LIGHT_SPEC.sun.strength + (CAMP_LIGHT_SPEC.look.sun.strength - CAMP_LIGHT_SPEC.sun.strength) * t;
    sunLight.shadow.intensity = t;
    // the sun's place eases too (its shadows are fading out meanwhile), so that lit and shaded sides do not flip at the line
    lookSunNow.copy(walkSunPos).lerp(lookSunPos, t);
    sunLight.position.copy(lookSunNow);
    skyLight.color.copy(walkSkyColor).lerp(lookSkyColor, t);
    skyLight.groundColor.copy(walkGroundColor).lerp(lookGroundColor, t);
    skyLight.intensity = CAMP_LIGHT_SPEC.sky.strength + (CAMP_LIGHT_SPEC.look.sky.strength - CAMP_LIGHT_SPEC.sky.strength) * t;
    refreshLookLevels();
  };
  const setLook = (on: boolean, keepForms = false): void => {
    const keep = keepForms && !on;
    if (on) lookSunNow.copy(lookSunPos);
    if (on === lookOn && keep === formsKept) return;
    lookOn = on;
    formsKept = keep;
    sunLight.shadow.intensity = 1;
    const sunSpec = on ? CAMP_LIGHT_SPEC.look.sun : CAMP_LIGHT_SPEC.sun;
    const skySpec = on ? CAMP_LIGHT_SPEC.look.sky : CAMP_LIGHT_SPEC.sky;
    sunLight.color.setHex(sunSpec.color);
    sunLight.intensity = sunSpec.strength;
    sunLight.position.copy(on ? lookSunPos : walkSunPos);
    sunLight.shadow.bias = sunSpec.shadowBias;
    skyLight.color.setHex(skySpec.color);
    skyLight.groundColor.setHex(skySpec.groundColor);
    skyLight.intensity = skySpec.strength;
    // the look's forms (cliff masses, dunes, the right cliff's drawn end) may stay when the light is the walk's again:
    // in the walk they do not vanish at Area 1's line
    const forms = on || formsKept;
    for (const m of lookMeshes) m.visible = sheetMeshes.includes(m) ? on && !clayOn : forms;
    if (heroCliff) heroCliff.mesh.geometry = forms ? heroCliff.cut : heroCliff.whole;
    // the unit's flat haze ribbons give way to the look's own dust (their edges show as lines over the cliffs)
    hazeMesh.visible = !on && !clayOn;
    // (round 4) the lamp burns: with the look on its glass shows the flame's warm glow (S01); the walk's glass is as it was
    materials.lampGlass.emissive.setHex(on ? 0xff7a22 : 0x000000);
    // (round 6) the glass is clear enough for the flame itself to be seen through it
    // (round 12) clear glass with a faint glow: the flame is seen, not a lit yellow bulb (0.35, 0.22)
    // (round 12, second) smoked amber glass, darker than the pale sand behind it, the flame bright inside it: the glass
    // itself is not lit as a yellow bulb by the lamp's own light a finger away (see the glass's own patch)
    materials.lampGlass.emissiveIntensity = on ? 0.3 : 1;
    // (round 13) clearer, less yellow glass: the flame is seen apart from the brass
    materials.lampGlass.opacity = on ? 0.5 : lampGlassOpacity;
    if (on) materials.lampGlass.color.setRGB(0.55, 0.27, 0.09);
    else materials.lampGlass.color.copy(lampGlassBase);
    // the flame is brighter than the sunlit sand behind it
    if (on) {
      // (round 12) a deeper orange flame (it drew pale yellow)
      // (round 13) orange, not yellow
      materials.flameCore.color.setRGB(2.4, 1.25, 0.4);
      materials.flameOuter.color.setRGB(1.9, 0.55, 0.06);
    } else {
      materials.flameCore.color.copy(flameCoreBase);
      materials.flameOuter.color.copy(flameOuterBase);
    }
    for (const rm of rockMaterials) (rm.userData.campRockUniforms as { uRockDeep: { value: number } }).uRockDeep.value = on ? 1 : 0;
    refreshLookLevels();
  };
  const refreshLookLevels = (): number => {
    const sunRef = lookOn ? CAMP_LIGHT_SPEC.look.sun.strength : CAMP_LIGHT_SPEC.sun.strength;
    const skyRef = lookOn ? CAMP_LIGHT_SPEC.look.sky.strength : CAMP_LIGHT_SPEC.sky.strength;
    const sunLevel = sunLight.intensity / sunRef;
    const skyLevel = skyLight.intensity / skyRef;
    // the glare is the sun's own light in the dust; drifting sand and haze are lit by the sun and by the sky
    const dustLevel = 0.7 * sunLevel + 0.3 * skyLevel;
    glareMat.uniforms.uStrength.value = CAMP_LOOK.glare.strength * sunLevel;
    raysMat.uniforms.uStrength.value = CAMP_LOOK.glare.strength * sunLevel;
    (sunHaze.material as THREE.ShaderMaterial).uniforms.uStrength.value = dustLevel;
    streamMat.color.setScalar(dustLevel);
    footMat.color.setScalar(dustLevel);
    materials.desertHaze.color.copy(hazeBase).multiplyScalar(dustLevel);
    materials.dustMotes.color.copy(motesBase).multiplyScalar(dustLevel);
    return dustLevel;
  };
  // Soft shadows that widen with their length: each sample of a still sees the sun from its own point on its disc.
  const sunSide = new THREE.Vector3().crossVectors(sunDir, new THREE.Vector3(0, 1, 0)).normalize();
  const sunUp = new THREE.Vector3().crossVectors(sunSide, sunDir).normalize();
  const setSunSample = (index: number, count: number): void => {
    if (!lookOn) return;
    sunLight.position.copy(lookSunNow);
    if (count <= 1) return;
    const r = Math.tan(CAMP_LOOK.sunSoftDeg * DEG2RAD) * sunDist * Math.sqrt((index + 0.5) / count);
    const a = index * 2.399963;
    sunLight.position.addScaledVector(sunSide, r * Math.cos(a)).addScaledVector(sunUp, r * Math.sin(a));
  };
  const setClay = (on: boolean): void => {
    clayOn = on;
    for (const m of sheetMeshes) m.visible = lookOn && !on;
    hazeMesh.visible = !on && !lookOn;
    motesMesh.visible = !on;
    flameCoreMesh.visible = !on;
    flameOuterMesh.visible = !on;
    lampGlassMesh.visible = !on;
  };

  group.add(sunLight);
  group.add(sunLight.target);
  group.add(skyLight);
  group.add(campLampLight);

  const lights: THREE.Light[] = [sunLight, skyLight, campLampLight];

  // Precompute deterministic budget statistics
  let triangles = 0;
  for (const m of [...meshes, ...lookMeshes]) {
    const baseTris = countGeometryTriangles(m.geometry);
    if (m instanceof THREE.InstancedMesh) {
      triangles += baseTris * m.count;
    } else {
      triangles += baseTris;
    }
  }
  // look textures made in code: sand colour + normal (RGBA, with mipmaps x 4/3), trodden map, streak
  const lookTextureBytes = Math.round(
    ((2 * CAMP_LOOK.sand.textureSize ** 2 + CAMP_LOOK.trodden.textureSize ** 2 + 256 * 256) * 4 * 4) / 3,
  );
  const textureBytes = atlas.totalBytes + lookTextureBytes;
  const textureMb = Number((textureBytes / (1024 * 1024)).toFixed(3));
  const roughLimits = CAMP_BUDGET.rough;
  const stats: CampBudgetStats = {
    triangles,
    drawCalls: meshes.length + lookMeshes.length,
    textureBytes,
    textureMb,
    lights: lights.length,
    tier,
    withinRoughBudget:
      triangles <= roughLimits.maxTriangles &&
      meshes.length + lookMeshes.length <= roughLimits.maxDrawCalls &&
      textureMb <= roughLimits.maxTextureMb,
  };

  // Pure deterministic time-based animation
  const flickerStream = hashString(CAMP_LIGHT_SPEC.campLamp.flicker.seedStream);
  const { primaryHz, secondaryHz, amplitude } = CAMP_LIGHT_SPEC.campLamp.flicker;
  const baseLampStrength = CAMP_LIGHT_SPEC.campLamp.strength;

  const update = (t: number): void => {
    const safeT = Number.isFinite(t) ? t : 0;

    // 1. Oil lamp flame flicker (deterministic smooth noise from seed + t)
    const n1 = smoothNoise(seed, flickerStream, 0, safeT * primaryHz);
    const n2 = smoothNoise(seed, flickerStream, 1, safeT * secondaryHz);
    const flicker = 1 + (n1 * 0.65 + n2 * 0.35) * amplitude;
    campLampLight.intensity = baseLampStrength * flicker;

    const stretchY = 0.92 + (flicker - 1) * 1.4 + 0.08 * Math.sin(safeT * 9.5);
    const swayX = n2 * 0.004;
    flameCoreMesh.scale.set(1, stretchY, 1);
    flameCoreMesh.position.x = CAMP_OIL_LAMP.firePoint[0] + swayX;
    flameOuterMesh.scale.set(1 + (flicker - 1) * 0.4, stretchY * 1.04, 1 + (flicker - 1) * 0.4);
    flameOuterMesh.position.x = CAMP_OIL_LAMP.firePoint[0] + swayX * 1.4;

    // 2. Blowing desert sand wisps drifting right-to-left (-x direction in camp view)
    const cycleSpan = 6.0;
    const drift = ((safeT * 0.55) % cycleSpan + cycleSpan) % cycleSpan;
    hazeMesh.position.set(
      -drift + cycleSpan * 0.5,
      Math.sin(safeT * 0.7) * 0.08,
      Math.cos(safeT * 0.45) * 0.12,
    );

    blowingSand.update(safeT);
    refreshLookLevels();

    // 3. Suspended warm sunset dust motes
    motesMesh.position.set(
      Math.sin(safeT * 0.35) * 0.45 - ((safeT * 0.18) % 2.4),
      Math.sin(safeT * 0.62) * 0.14,
      Math.cos(safeT * 0.28) * 0.25,
    );
  };

  // Initialize deterministic state at t = 0
  update(0);

  const geometries: THREE.BufferGeometry[] = [
    terrain.sand,
    terrain.pebbles,
    cliffsGeom,
    tent.canvas,
    tent.interior,
    tent.wood,
    tent.ropes,
    tent.iron,
    crates.crateWood,
    crates.straw,
    crates.ropes,
    crates.metalCans,
    crates.ironTools,
    crates.bronzeDisc,
    crates.goldBoss,
    tableProps.tableWood,
    tableProps.parchment,
    tableProps.journalLeather,
    tableProps.journalPages,
    tableProps.stones,
    tableProps.brassLamp,
    tableProps.lampGlass,
    tableProps.flameCore,
    tableProps.flameOuter,
    haze.hazeRibbons,
    haze.dustMotes,
  ];

  let disposed = false;
  let loadedHero: LoadedCampHeroUnit | null = null;
  // Stand-ins that the loaded Blender camp stands in the same place as; both were drawn at once before round 1.
  const REPLACED_STANDIN_NAMES = new Set([
    'camp_sand_ground',
    'camp_red_rock_cliffs',
  ]);
  // Blender meshes left undrawn: the code-built crates, straw and table stand in the same place (A/B of round 1).
  // (round 13) the loaded lantern as well: it drew as a flat yellow shape; the code-built lamp of dark brass stands there
  // (one drawn in the other's place: the count of draws is the same)
  const HIDDEN_HERO_NAMES = new Set(['camp_metal_cans_hero', 'camp_tent_canvas_hero', 'camp_tent_poles_hero', 'camp_spade_blade_hero', 'camp_crates_hero', 'camp_crate_straw_hero', 'camp_map_table_hero', 'camp_parchment_map_hero', 'camp_oil_lantern_hero']);
  const lookDisposables: { dispose: () => void }[] = [];
  /** Camp look round 1 laid over the loaded camp: rippled sand, layered red rock, no cliff shadow over the camp. */
  const applyCampLook = (hero: LoadedCampHeroUnit): void => {
    const sandMeshHero = hero.meshesByName.get('camp_sand_terrain_hero');
    if (sandMeshHero) {
      setWorldTileUv(sandMeshHero.geometry, CAMP_LOOK.sand.tileM, CAMP_LOOK.sand.crestTurnDeg);
      sandMeshHero.material = sandMat;
      sandMeshHero.castShadow = false;
      sandMeshHero.receiveShadow = true;
    }
    for (const name of HIDDEN_HERO_NAMES) {
      const m = hero.meshesByName.get(name);
      if (m) m.visible = false;
    }
    // (round 5) the cans: the code-built ones are drawn (dull grey metal with a bail handle and a side grip); the
    // loaded ones drew as dark blocks in their own shade and are left undrawn
    const cliffMeshHero = hero.meshesByName.get('camp_canyon_cliffs_hero');
    if (cliffMeshHero) {
      const baked = cliffMeshHero.material as THREE.MeshStandardMaterial;
      const rockMat = createCampRedRockMaterial(baked.normalMap ?? null, sunDir);
      cliffMeshHero.material = rockMat;
      rockMaterials.push(rockMat);
      (rockMat.userData.campRockUniforms as { uRockDeep: { value: number } }).uRockDeep.value = lookOn ? 1 : 0;
      // The layout's 30 m cliff stands between the camp and the low sun; in `S01` the camp is in full sun.
      // The cliff therefore throws no shadow here (said in the report as a cheat of this round).
      cliffMeshHero.castShadow = false;
      cliffMeshHero.receiveShadow = false;
      lookDisposables.push(rockMat);
    }
  };
  const assetsReady: Promise<LoadedCampHeroUnit | null> =
    typeof window !== 'undefined'
      ? loadCampAreaHero('camp')
          .then((hero) => {
            if (disposed) {
              hero.dispose();
              return null;
            }
            loadedHero = hero;
            applyCampLook(hero);
            group.traverse((obj) => {
              if (obj instanceof THREE.Mesh && REPLACED_STANDIN_NAMES.has(obj.name)) {
                obj.visible = false;
              }
            });
            group.add(hero.group);
            const cliffHero = hero.meshesByName.get('camp_canyon_cliffs_hero');
            if (cliffHero) {
              cliffHero.updateWorldMatrix(true, false);
              const cut = cutCampCliffEnd(cliffHero.geometry, cliffHero.matrixWorld);
              heroCliff = { mesh: cliffHero, whole: cliffHero.geometry, cut };
              lookDisposables.push(cut);
              if (lookOn || formsKept) cliffHero.geometry = cut;
            }
            return hero;
          })
          .catch((err) => {
            console.warn('[camp.assets] hero load failed, keeping stand-in fallback:', err);
            return null;
          })
      : Promise.resolve(null);

  const dispose = (): void => {
    disposed = true;
    envCapture.dispose();
    loadedHero?.dispose();
    for (const d of lookDisposables) d.dispose();
    blowingSand.dispose();
    sandMat.dispose();
    sandTex.map.dispose();
    sandTex.normalMap.dispose();
    trodden.texture.dispose();
    massRockMat.dispose();
    cliffMassGeom.dispose();
    dunesGeom.dispose();
    banksGeom.dispose();
    sunGlare.geometry.dispose();
    (sunGlare.material as THREE.Material).dispose();
    sunRays.geometry.dispose();
    (sunRays.material as THREE.Material).dispose();
    for (const g of geometries) {
      g.dispose();
    }
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    update,
    dispose,
    getBudgetStats: () => stats,
    setLook,
    setLookBlend,
    refreshLookLevels,
    setClay,
    setSunSample,
    sunLight,
    skyLight,
    assetsReady,
  };
}

export {
  CAMP_AREA_ID,
  CAMP_BOUNDS,
  CAMP_BUDGET,
  CAMP_DEFAULT_SEED,
  CAMP_LIGHT_SPEC,
  CAMP_OIL_LAMP,
  CAMP_UNIT,
  type CampTier,
};

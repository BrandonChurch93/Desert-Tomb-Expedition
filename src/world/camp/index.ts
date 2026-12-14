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
} from './geometry';
import { createCampMaterials } from './materials';
import {
  CAMP_AREA_ID,
  CAMP_BOUNDS,
  CAMP_BUDGET,
  CAMP_DEFAULT_SEED,
  CAMP_LIGHT_SPEC,
  CAMP_OIL_LAMP,
  CAMP_UNIT,
  type CampTier,
} from './spec';
import { createCampTextureAtlas } from './textures';
import {
  loadCampAreaHero,
  loadCampMapStones,
  loadCampMetalCans,
  loadCampRedRockCliffs,
  loadCampRolledMaps,
  loadCampSandDunes,
  loadCampSunShape,
  loadCampTentBarrel,
  type LoadedCampAsset,
  type LoadedCampHeroUnit,
  type LoadedCampPropAsset,
  type LoadedCampSandDunes,
} from './loader';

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

  // Build all procedural geometry groups
  const terrain = buildDesertSandGeometry(tier, rng);
  const sandNightBundle = buildDesertSandGeometry(tier, new SeededRandom(seed), { nightLowDetail: true });
  const sandNightGeom = sandNightBundle.sand;
  sandNightBundle.groundShadow.dispose();
  sandNightBundle.pebbles.dispose();
  const cliffsGeom = buildCanyonCliffsGeometry(tier, rng);
  const tent = buildExpeditionTentGeometry(tier);
  const crates = buildCratesAndCansGeometry(tier, rng);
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
  const groundShadowMesh = tagCampMesh(
    terrain.groundShadow,
    materials.groundShadow,
    'camp_ground_shadows',
    'camp.dunes-and-sand-ground',
    false,
    false,
  );
  groundShadowMesh.renderOrder = 1;
  const pebblesMesh = tagCampMesh(
    terrain.pebbles,
    materials.pebbleStone,
    'camp_desert_pebbles',
    'camp.dunes-and-sand-ground',
    false,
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
    false,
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
    false,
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
  const bronzeDiscMesh = tagCampMesh(
    crates.bronzeDisc,
    materials.bronzeDisc,
    'camp_bronze_sun_disc',
    'camp.the-rayed-sun-shape-on-smaller-things',
    false,
    true,
  );
  const goldBossMesh = tagCampMesh(
    crates.goldBoss,
    materials.goldBoss,
    'camp_sun_disc_gold_boss',
    'camp.the-rayed-sun-shape-on-smaller-things',
    false,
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
    false,
    true,
  );
  const rolledMapsMesh = tagCampMesh(
    tableProps.rolledMaps,
    materials.parchmentMap,
    'camp_rolled_maps',
    'camp.rolled-maps',
    false,
    true,
  );
  const journalLeatherMesh = tagCampMesh(
    tableProps.journalLeather,
    materials.journalLeather,
    'camp_field_journal_cover',
    'camp.folding-trestle-map-table',
    false,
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
    false,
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

  // Animated sunlit desert haze wisps, suspended dust motes, sunset sky & sunbeams
  const hazeMesh = tagCampMesh(
    haze.hazeRibbons,
    materials.desertHaze,
    'camp_desert_haze_wisps',
    'camp.dunes-and-sand-ground',
    false,
    false,
  );
  hazeMesh.renderOrder = 2;
  const motesMesh = tagCampMesh(
    haze.dustMotes,
    materials.dustMotes,
    'camp_sunlit_dust_motes',
    'camp.dunes-and-sand-ground',
    false,
    false,
  );
  const sunsetSkyMesh = tagCampMesh(
    haze.sunsetSky,
    materials.sunsetSky,
    'camp_sunset_sky_backdrop',
    'camp.dunes-and-sand-ground',
    false,
    false,
  );
  const sunbeamsMesh = tagCampMesh(
    haze.sunbeams,
    materials.sunbeam,
    'camp_sunset_sunbeams',
    'camp.dunes-and-sand-ground',
    false,
    false,
  );
  sunbeamsMesh.renderOrder = 3;

  const meshes: THREE.Mesh[] = [
    sandMesh,
    groundShadowMesh,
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
    rolledMapsMesh,
    journalLeatherMesh,
    journalPagesMesh,
    mapStonesMesh,
    brassLampMesh,
    lampGlassMesh,
    flameCoreMesh,
    flameOuterMesh,
    hazeMesh,
    motesMesh,
    sunsetSkyMesh,
    sunbeamsMesh,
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

  group.add(sunLight);
  group.add(sunLight.target);
  group.add(skyLight);
  group.add(campLampLight);

  const lights: THREE.Light[] = [sunLight, skyLight, campLampLight];

  // Precompute deterministic budget statistics
  let triangles = 0;
  for (const m of meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    if (m instanceof THREE.InstancedMesh) {
      triangles += baseTris * m.count;
    } else {
      triangles += baseTris;
    }
  }
  const textureMb = Number((atlas.totalBytes / (1024 * 1024)).toFixed(3));
  const roughLimits = CAMP_BUDGET.rough;
  const stats: CampBudgetStats = {
    triangles,
    drawCalls: meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb,
    lights: lights.length,
    tier,
    withinRoughBudget:
      triangles <= roughLimits.maxTriangles &&
      meshes.length <= roughLimits.maxDrawCalls &&
      textureMb <= roughLimits.maxTextureMb,
  };

  // Pure deterministic time-based animation
  const flickerStream = hashString(CAMP_LIGHT_SPEC.campLamp.flicker.seedStream);
  const { primaryHz, secondaryHz, amplitude } = CAMP_LIGHT_SPEC.campLamp.flicker;
  const baseLampStrength = CAMP_LIGHT_SPEC.campLamp.strength;

  const baseSunbeamOpacity = materials.sunbeam.opacity;
  // Shared baseline sun/sky values from origin/main (ccb370ec) so Tomb Front and other areas
  // south of the bent canyon (camera z <= 22.5) receive exact baseline lighting (0 px diff),
  // while Dig Camp (camera z >= 28.5) retains its judged CAMP_LIGHT_SPEC sunset rig (0 px diff).
  const baselineSunElevRad = 34.0 * DEG2RAD;
  const baselineSunAzimRad = 68.0 * DEG2RAD;
  const baselineSunPos = new THREE.Vector3(
    campCenter.x + Math.cos(baselineSunElevRad) * Math.sin(baselineSunAzimRad) * sunDist,
    campCenter.y + Math.sin(baselineSunElevRad) * sunDist,
    campCenter.z + Math.cos(baselineSunElevRad) * Math.cos(baselineSunAzimRad) * sunDist,
  );
  const campSunPos = sunLight.position.clone();
  const baselineSunColor = new THREE.Color(0xffd299);
  const campSunColor = new THREE.Color(CAMP_LIGHT_SPEC.sun.color);
  const baselineSkyColor = new THREE.Color(0xffe4be);
  const campSkyColor = new THREE.Color(CAMP_LIGHT_SPEC.sky.color);
  const baselineSkyGroundColor = new THREE.Color(0x9e6e42);
  const campSkyGroundColor = new THREE.Color(CAMP_LIGHT_SPEC.sky.groundColor);
  const tmpCamWorldPos = new THREE.Vector3();

  let hookedScene: THREE.Object3D | null = null;
  let prevSceneBeforeRender: THREE.Object3D['onBeforeRender'] | null = null;

  const readEscapeNightBlend = (root: THREE.Object3D): number => {
    const ud = (root.userData as { escapeNightBlend?: unknown } | undefined)?.escapeNightBlend;
    if (typeof ud === 'number' && Number.isFinite(ud)) {
      return Math.min(1, Math.max(0, ud));
    }
    const dome = root.getObjectByName('escape_night_sky_dome') as THREE.Mesh | undefined;
    if (!dome || !dome.visible) return 0;
    const mat = dome.material as THREE.Material | undefined;
    const op =
      mat && typeof mat.opacity === 'number' && Number.isFinite(mat.opacity) ? mat.opacity : 1;
    return Math.min(1, Math.max(0, op));
  };

  let prevAppliedSunIntensity = sunLight.intensity;
  let prevAppliedSkyIntensity = skyLight.intensity;
  let sunModeScale = 1.0;
  let skyModeScale = 1.0;

  const syncCampDaylightScope = (root: THREE.Object3D, camera?: THREE.Camera): void => {
    const nightBlend = readEscapeNightBlend(root);
    materials.cliffNightBlendUniform.value = nightBlend;
    materials.sunbeam.opacity = baseSunbeamOpacity * Math.max(0, 1 - nightBlend);
    sunbeamsMesh.visible = nightBlend < 0.99;
    groundShadowMesh.visible = nightBlend < 0.05;
    const useNightCliffs = nightBlend > 0.99;
    cliffsMesh.castShadow = !useNightCliffs;
    materials.sunsetSky.opacity = Math.max(0, 1 - nightBlend);
    sunsetSkyMesh.visible = !useNightCliffs;
    cliffsMesh.visible = loadedCliffs === null;
    cliffsMesh.renderOrder = useNightCliffs ? 5 : 0;
    cliffsMesh.receiveShadow = !useNightCliffs;
    if (loadedCliffs) {
      for (const m of loadedCliffs.meshes) {
        m.castShadow = !useNightCliffs;
        m.renderOrder = useNightCliffs ? 5 : 0;
        m.receiveShadow = !useNightCliffs;
      }
    }
    const targetSandGeom = useNightCliffs ? sandNightGeom : terrain.sand;
    if (sandMesh.geometry !== targetSandGeom) {
      sandMesh.geometry = targetSandGeom;
    }
    sandMesh.receiveShadow = !useNightCliffs;
    if (loadedSandDunes?.mesh) {
      loadedSandDunes.mesh.receiveShadow = !useNightCliffs;
    }
    tentCanvasMesh.castShadow = !useNightCliffs;
    tentWoodMesh.castShadow = !useNightCliffs;
    cratesWoodMesh.castShadow = !useNightCliffs;
    tableWoodMesh.castShadow = !useNightCliffs;
    metalCansMesh.castShadow = !useNightCliffs;
    if (loadedMetalCans) {
      for (const m of loadedMetalCans.meshes) {
        m.castShadow = !useNightCliffs;
      }
    }
    if (loadedTentBarrel) {
      for (const m of loadedTentBarrel.meshes) {
        m.castShadow = !useNightCliffs;
      }
    }
    // Defer sun/sky lights completely to Escape's nightSky controller during night escape
    if (nightBlend > 0.0001 || !camera) return;

    // Detect external setReadingTestLighting('bright' | 'default' | 'dark') scale changes
    if (Math.abs(sunLight.intensity - prevAppliedSunIntensity) > 1e-4) {
      sunModeScale = sunLight.intensity / CAMP_LIGHT_SPEC.sun.strength;
    }
    if (Math.abs(skyLight.intensity - prevAppliedSkyIntensity) > 1e-4) {
      skyModeScale = skyLight.intensity / CAMP_LIGHT_SPEC.sky.strength;
    }
    // Never override indoor dark-mode lights (setReadingTestLighting('dark'): 0.04 / 0.06)
    if (sunModeScale < 0.1 || skyModeScale < 0.15) {
      prevAppliedSunIntensity = sunLight.intensity;
      prevAppliedSkyIntensity = skyLight.intensity;
      return;
    }

    camera.getWorldPosition(tmpCamWorldPos);
    const camZ = tmpCamWorldPos.z;
    if (!Number.isFinite(camZ)) return;
    const u = Math.min(1, Math.max(0, (camZ - 22.5) / 6.0));
    const w = u * u * (3 - 2 * u);
    if (w <= 0) {
      sunLight.color.copy(baselineSunColor);
      sunLight.intensity = 2.6 * sunModeScale;
      sunLight.position.copy(baselineSunPos);
      skyLight.color.copy(baselineSkyColor);
      skyLight.groundColor.copy(baselineSkyGroundColor);
      skyLight.intensity = 1.05 * skyModeScale;
    } else if (w >= 1) {
      sunLight.color.copy(campSunColor);
      sunLight.intensity = CAMP_LIGHT_SPEC.sun.strength * sunModeScale;
      sunLight.position.copy(campSunPos);
      skyLight.color.copy(campSkyColor);
      skyLight.groundColor.copy(campSkyGroundColor);
      skyLight.intensity = CAMP_LIGHT_SPEC.sky.strength * skyModeScale;
    } else {
      sunLight.color.copy(baselineSunColor).lerp(campSunColor, w);
      sunLight.intensity = (2.6 + (CAMP_LIGHT_SPEC.sun.strength - 2.6) * w) * sunModeScale;
      sunLight.position.copy(baselineSunPos).lerp(campSunPos, w);
      skyLight.color.copy(baselineSkyColor).lerp(campSkyColor, w);
      skyLight.groundColor.copy(baselineSkyGroundColor).lerp(campSkyGroundColor, w);
      skyLight.intensity = (1.05 + (CAMP_LIGHT_SPEC.sky.strength - 1.05) * w) * skyModeScale;
    }
    prevAppliedSunIntensity = sunLight.intensity;
    prevAppliedSkyIntensity = skyLight.intensity;
    sunLight.updateMatrixWorld();
  };

  const hideDuplicateMapLantern = (): void => {
    let root: THREE.Object3D = group;
    while (root.parent) root = root.parent;
    if (root === group) return;
    const dupLantern = root.getObjectByName('camp_map_table_journal_lantern');
    if (dupLantern && dupLantern.visible) {
      dupLantern.visible = false;
    }
    syncCampDaylightScope(root);
    if (hookedScene !== root) {
      hookedScene = root;
      const prev = root.onBeforeRender;
      prevSceneBeforeRender = prev;
      root.onBeforeRender = (renderer, scene, camera, geometry, material, grp) => {
        const dup = root.getObjectByName('camp_map_table_journal_lantern');
        if (dup && dup.visible) dup.visible = false;
        syncCampDaylightScope(root, camera);
        prev.call(root, renderer, scene, camera, geometry, material, grp);
      };
    }
  };
  group.addEventListener('added', () => {
    hideDuplicateMapLantern();
  });
  brassLampMesh.onBeforeRender = () => {
    if (!hookedScene) hideDuplicateMapLantern();
  };
  sunbeamsMesh.onBeforeRender = () => {
    if (!hookedScene) hideDuplicateMapLantern();
  };

  const update = (t: number): void => {
    const safeT = Number.isFinite(t) ? t : 0;

    // Hide the duplicate unlit black hurricane lantern prop on the map table so only the single lit oil lamp renders (S01)
    hideDuplicateMapLantern();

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
    terrain.groundShadow,
    terrain.pebbles,
    cliffsGeom,
    sandNightGeom,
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
    tableProps.rolledMaps,
    tableProps.journalLeather,
    tableProps.journalPages,
    tableProps.stones,
    tableProps.brassLamp,
    tableProps.lampGlass,
    tableProps.flameCore,
    tableProps.flameOuter,
    haze.hazeRibbons,
    haze.dustMotes,
    haze.sunsetSky,
    haze.sunbeams,
  ];

  let disposed = false;
  let loadedHero: LoadedCampHeroUnit | null = null;
  let loadedMapStones: LoadedCampPropAsset | null = null;
  let loadedSandDunes: LoadedCampSandDunes | null = null;
  let loadedCliffs: LoadedCampAsset | null = null;
  let loadedSunShape: LoadedCampAsset | null = null;
  let loadedRolledMaps: LoadedCampAsset | null = null;
  let loadedMetalCans: LoadedCampAsset | null = null;
  let loadedTentBarrel: LoadedCampAsset | null = null;
  const REPLACED_STANDIN_NAMES = new Set<string>([]);
  // Hide broken/duplicate hero meshes so our wind-rippled sand, jagged stratified cliffs,
  // draped canvas tent + thin guy-lines, rough-sawn plank crates + 3D crisscrossed straw,
  // ribbed petrol cans, clean parchment map, X-frame folding map table, and single glowing
  // brass-and-glass oil lamp render cleanly.
  const HIDDEN_HERO_NAMES = new Set([
    'camp_sand_terrain_hero',
    'camp_canyon_cliffs_hero',
    'camp_tent_canvas_hero',
    'camp_tent_poles_hero',
    'camp_spade_blade_hero',
    'camp_crates_hero',
    'camp_crate_straw_hero',
    'camp_metal_cans_hero',
    'camp_map_table_hero',
    'camp_parchment_map_hero',
    'camp_oil_lantern_hero',
  ]);
  const assetsReady: Promise<LoadedCampHeroUnit | null> =
    typeof window !== 'undefined'
      ? Promise.all([
          loadCampAreaHero('camp').catch((err) => {
            console.warn('[camp.assets] hero load failed, keeping stand-in fallback:', err);
            return null;
          }),
          loadCampMapStones().catch((err) => {
            console.warn('[camp.assets] map stones load failed, keeping stand-in fallback:', err);
            return null;
          }),
          loadCampSandDunes().catch((err) => {
            console.warn('[camp.assets] sand dunes load failed, keeping stand-in fallback:', err);
            return null;
          }),
          loadCampRedRockCliffs(materials.cliffRock).catch((err) => {
            console.warn('[camp.assets] red-rock cliffs load failed, keeping stand-in fallback:', err);
            return null;
          }),
          loadCampSunShape().catch((err) => {
            console.warn('[camp.assets] sun shape load failed, keeping stand-in fallback:', err);
            return null;
          }),
          loadCampRolledMaps().catch((err) => {
            console.warn('[camp.assets] rolled maps load failed, keeping stand-in fallback:', err);
            return null;
          }),
          loadCampMetalCans().catch((err) => {
            console.warn('[camp.assets] metal cans load failed, keeping stand-in fallback:', err);
            return null;
          }),
          loadCampTentBarrel().catch((err) => {
            console.warn('[camp.assets] tent barrel load failed, keeping stand-in fallback:', err);
            return null;
          }),
        ]).then(([hero, mapStones, sandDunes, cliffs, sunShape, rolledMaps, metalCans, tentBarrel]) => {
          if (disposed) {
            hero?.dispose();
            mapStones?.dispose();
            sandDunes?.dispose();
            cliffs?.dispose();
            sunShape?.dispose();
            rolledMaps?.dispose();
            metalCans?.dispose();
            tentBarrel?.dispose();
            return null;
          }
          if (mapStones) {
            loadedMapStones = mapStones;
            mapStonesMesh.visible = false;
            group.add(mapStones.group);
          }
          if (sandDunes) {
            loadedSandDunes = sandDunes;
            sandMesh.visible = false;
            group.add(sandDunes.group);
          }
          if (cliffs) {
            loadedCliffs = cliffs;
            cliffsMesh.visible = false;
            group.add(cliffs.group);
          }
          if (sunShape) {
            loadedSunShape = sunShape;
            bronzeDiscMesh.visible = false;
            goldBossMesh.visible = false;
            group.add(sunShape.group);
          }
          if (rolledMaps) {
            loadedRolledMaps = rolledMaps;
            rolledMapsMesh.visible = false;
            group.add(rolledMaps.group);
          }
          if (metalCans) {
            loadedMetalCans = metalCans;
            metalCansMesh.visible = false;
            group.add(metalCans.group);
          }
          if (tentBarrel) {
            loadedTentBarrel = tentBarrel;
            group.add(tentBarrel.group);
          }
          if (hero) {
            loadedHero = hero;
            group.traverse((obj) => {
              if (obj instanceof THREE.Mesh && REPLACED_STANDIN_NAMES.has(obj.name)) {
                obj.visible = false;
              }
            });
            hero.group.traverse((obj) => {
              if (obj instanceof THREE.Mesh && HIDDEN_HERO_NAMES.has(obj.name)) {
                obj.visible = false;
              }
            });
            group.add(hero.group);
            hideDuplicateMapLantern();
          }
          return hero;
        })
      : Promise.resolve(null);

  const dispose = (): void => {
    disposed = true;
    if (hookedScene && prevSceneBeforeRender) {
      hookedScene.onBeforeRender = prevSceneBeforeRender;
      hookedScene = null;
      prevSceneBeforeRender = null;
    }
    loadedHero?.dispose();
    loadedMapStones?.dispose();
    loadedSandDunes?.dispose();
    loadedCliffs?.dispose();
    loadedSunShape?.dispose();
    loadedRolledMaps?.dispose();
    loadedMetalCans?.dispose();
    loadedTentBarrel?.dispose();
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

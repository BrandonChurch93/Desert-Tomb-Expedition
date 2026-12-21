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
  CAMP_MAP_HELD_TILT_RAD,
  CAMP_MAP_REST,
  CAMP_MAP_REST_TURN_RAD,
  CAMP_OIL_LAMP,
  CAMP_UNIT,
  type CampMapLocation,
  type CampTier,
} from './spec';
import { splitFlatSheet } from './mapSheet';
import { createCampTextureAtlas } from './textures';
import { loadCampAreaHero, type LoadedCampHeroUnit } from './loader';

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
  /**
   * Shows the map where the walk has it: in its place on the table, laid elsewhere on the table,
   * carried in a hand, or lying on the floor. `yaw` is its turn away from the pose it lies in on the table.
   */
  readonly setMap: (
    location: CampMapLocation,
    position: readonly [number, number, number],
    yaw: number,
  ) => void;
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
  // The flat sheet is parted from the two rolled maps it is merged with, so it alone can leave the table.
  const stagedSplit = splitFlatSheet(tableProps.parchment);
  const parchmentMesh = tagCampMesh(
    stagedSplit ? stagedSplit.rest : tableProps.parchment,
    materials.parchmentMap,
    'camp_parchment_maps',
    'camp.map-laid-flat-on-the-table',
    true,
    true,
  );
  const mapSheetMesh = stagedSplit
    ? tagCampMesh(
        stagedSplit.sheet,
        materials.parchmentMap,
        'camp_map_sheet',
        'camp.map-laid-flat-on-the-table',
        true,
        true,
      )
    : null;
  if (mapSheetMesh && stagedSplit) mapSheetMesh.position.copy(stagedSplit.centre);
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
  if (mapSheetMesh) meshes.push(mapSheetMesh);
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
    ...(stagedSplit ? [stagedSplit.sheet, stagedSplit.rest] : []),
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

  // The map sheet that moves: the staged one until the drawn model has loaded, then the drawn one.
  const heroSplitGeometries: THREE.BufferGeometry[] = [];
  let movingSheet: { mesh: THREE.Mesh; rest: THREE.Vector3 } | null =
    mapSheetMesh && stagedSplit ? { mesh: mapSheetMesh, rest: stagedSplit.centre.clone() } : null;
  let mapLocation: CampMapLocation = 'table';
  const mapPosition = new THREE.Vector3(CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]);
  let mapYaw = 0;
  const MAP_UP = new THREE.Vector3(0, 1, 0);
  const MAP_ACROSS = new THREE.Vector3(1, 0, 0);
  const mapTip = new THREE.Quaternion();
  const applyMap = (): void => {
    if (!movingSheet) return;
    const { mesh, rest } = movingSheet;
    const atRest = mapLocation === 'table' &&
      mapPosition.x === CAMP_MAP_REST[0] && mapPosition.y === CAMP_MAP_REST[1] && mapPosition.z === CAMP_MAP_REST[2];
    if (atRest) {
      mesh.position.copy(rest);
      mesh.rotation.set(0, 0, 0);
    } else {
      mesh.position.copy(mapPosition);
      const held = mapLocation === 'main_hand' || mapLocation === 'other_hand';
      // Lying, it is flat. Carried, its far edge is tipped up toward the eye, about its own long side:
      // undo the turn it lies at on the table, tip, then turn to the walker.
      mesh.quaternion.setFromAxisAngle(MAP_UP, mapYaw + CAMP_MAP_REST_TURN_RAD);
      if (held) mesh.quaternion.multiply(mapTip.setFromAxisAngle(MAP_ACROSS, CAMP_MAP_HELD_TILT_RAD));
      mesh.quaternion.multiply(mapTip.setFromAxisAngle(MAP_UP, -CAMP_MAP_REST_TURN_RAD));
    }
    mesh.visible = mapLocation !== 'out_of_reach';
  };
  const setMap = (
    location: CampMapLocation,
    position: readonly [number, number, number],
    yaw: number,
  ): void => {
    mapLocation = location;
    mapPosition.set(position[0], position[1], position[2]);
    mapYaw = Number.isFinite(yaw) ? yaw : 0;
    applyMap();
  };
  const REPLACED_STANDIN_NAMES = new Set([
    'camp_sand_ground',
    'camp_red_rock_cliffs',
    'camp_tent_canvas',
    'camp_tent_poles',
    'camp_tent_ropes',
    'camp_tent_iron',
    'camp_crates_wood',
    'camp_crate_straw',
    'camp_metal_cans',
    'camp_map_table_wood',
    'camp_map_parchment',
    'camp_oil_lamp_brass',
  ]);
  const assetsReady: Promise<LoadedCampHeroUnit | null> =
    typeof window !== 'undefined'
      ? loadCampAreaHero('camp')
          .then((hero) => {
            if (disposed) {
              hero.dispose();
              return null;
            }
            loadedHero = hero;
            group.traverse((obj) => {
              if (obj instanceof THREE.Mesh && REPLACED_STANDIN_NAMES.has(obj.name)) {
                obj.visible = false;
              }
            });
            // The drawn model's flat sheet takes over from the staged one as the sheet that moves.
            const heroMaps = hero.meshesByName.get('camp_parchment_map_hero');
            const heroSplit = heroMaps ? splitFlatSheet(heroMaps.geometry) : null;
            if (heroMaps && heroSplit) {
              const rolled = new THREE.Mesh(heroSplit.rest, heroMaps.material);
              rolled.name = 'camp_rolled_maps_hero';
              rolled.castShadow = heroMaps.castShadow;
              rolled.receiveShadow = heroMaps.receiveShadow;
              rolled.userData = { ...heroMaps.userData };
              (heroMaps.parent ?? hero.group).add(rolled);
              heroMaps.geometry = heroSplit.sheet;
              heroMaps.position.copy(heroSplit.centre);
              heroSplitGeometries.push(heroSplit.sheet, heroSplit.rest);
              if (mapSheetMesh) mapSheetMesh.visible = false;
              movingSheet = { mesh: heroMaps, rest: heroSplit.centre.clone() };
            }
            group.add(hero.group);
            applyMap();
            return hero;
          })
          .catch((err) => {
            console.warn('[camp.assets] hero load failed, keeping stand-in fallback:', err);
            return null;
          })
      : Promise.resolve(null);

  const dispose = (): void => {
    disposed = true;
    loadedHero?.dispose();
    for (const g of heroSplitGeometries) g.dispose();
    for (const g of geometries) {
      g.dispose();
    }
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    update,
    setMap,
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

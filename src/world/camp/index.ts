// Phase 4 builder for Area 1 (The dig camp).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.
// Staging in code, stand-in (userData.isStandIn = true, userData.standin = true, userData.unit = 'camp').

import * as THREE from 'three';
import { waitForSharedFlameMaps } from '../../hands/flameMaps';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import {
  buildDesertHazeGeometry,
  buildGroundShadowGeometry,
  buildOilLampFlameGeometry,
  countGeometryTriangles,
} from './geometry';
import { readCampMadeFile } from './madeFiles';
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
  CAMP_OPEN_CRATE,
  CAMP_TENT,
  CAMP_UNIT,
  type CampMapLocation,
  type CampTier,
} from './spec';
import { createCampTextureAtlas } from './textures';
import { CAMP_CRATE_LIDS, CAMP_CRATE_LID_REGIONS, CAMP_CRATE_SEEN_FROM } from './campCrates';
import { mountCrateLids, type MountedCrateLids } from './crateLids';
import {
  CAMP_ASSETS_BASE_URL,
  loadCampCanvasTent,
  loadCampClosedCrates,
  loadCampDesertPebbles,
  loadCampFlatMap,
  loadCampMapStones,
  loadCampMapTable,
  loadCampMetalCans,
  loadCampOilLamp,
  loadCampOpenCrate,
  loadCampRedRockCliffs,
  loadCampRolledMaps,
  loadCampSandDunes,
  loadCampShovel,
  loadCampSunShape,
  loadCampTentBarrel,
  setCampAssetNightBlend,
  type LoadedCampAsset,
  type LoadedCampHeroUnit,
  type LoadedCampPropAsset,
  type LoadedCampSandDunes,
} from './loader';

const DEG2RAD = Math.PI / 180;

export interface CampBuildOptions {
  readonly seed?: number;
  readonly tier?: CampTier;
  readonly onOpenCrateReady?: () => void;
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
  /** Shows each of the five closed crates shut or with its lid tipped back (`CAMP_CRATE_LIDS` order). */
  readonly setCrateLids: (open: readonly boolean[]) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => CampBudgetStats;
  readonly assetsReady: Promise<LoadedCampHeroUnit | null>;
  readonly isOpenCrateLoaded: () => boolean;
  readonly installSceneHook: () => void;
}

function tagCampMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  name: string,
  partId: string,
  castShadow = true,
  receiveShadow = true,
  isStandIn = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.userData = {
    isStandIn,
    standin: isStandIn,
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
  const urlTier =
    typeof window !== 'undefined' && typeof window.location?.search === 'string'
      ? new URLSearchParams(window.location.search).get('tier')
      : null;
  const loaderTier: CampTier =
    options.tier ?? (urlTier === 'film' ? 'film' : 'rough');
  const rng = new SeededRandom(seed);

  const atlas = createCampTextureAtlas(seed, tier);
  const materials = createCampMaterials(atlas, tier);

  // Build Rule 55 atmospheric, lighting, and particle-FX geometry only.
  // All 15 physical Dig Camp parts load exclusively from GLB + baked PBR maps (Rule 56).
  const terrain = buildGroundShadowGeometry(tier, rng);
  const lampFlame = buildOilLampFlameGeometry();
  const haze = buildDesertHazeGeometry(tier, rng);

  const group = new THREE.Group();
  group.name = `area_${CAMP_AREA_ID}_${CAMP_UNIT}`;
  group.userData = {
    isStandIn: false,
    standin: false,
    unit: CAMP_UNIT,
    areaId: CAMP_AREA_ID,
    seed,
    tier,
  };

  // Assemble Rule 55 atmospheric/lighting/FX meshes (7 total)
  const groundShadowMesh = tagCampMesh(
    terrain.groundShadow,
    materials.groundShadow,
    'camp_ground_shadows',
    'camp.ground-shadows',
    false,
    false,
    true,
  );
  groundShadowMesh.renderOrder = 1;
  let campPropsLoaded = false;
  groundShadowMesh.visible = false;

  // Animated oil lamp flame meshes positioned at CAMP_OIL_LAMP.firePoint
  const flameCoreMesh = tagCampMesh(
    lampFlame.flameCore,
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
  flameCoreMesh.visible = false;

  const flameOuterMesh = tagCampMesh(
    lampFlame.flameOuter,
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
  flameOuterMesh.visible = false;

  // Animated sunlit desert haze wisps, suspended dust motes, sunset sky & sunbeams
  const hazeMesh = tagCampMesh(
    haze.hazeRibbons,
    materials.desertHaze,
    'camp_desert_haze_wisps',
    'camp.desert-haze-wisps',
    false,
    false,
  );
  hazeMesh.renderOrder = 2;
  const motesMesh = tagCampMesh(
    haze.dustMotes,
    materials.dustMotes,
    'camp_sunlit_dust_motes',
    'camp.sunlit-dust-motes',
    false,
    false,
  );
  const sunsetSkyMesh = tagCampMesh(
    haze.sunsetSky,
    materials.sunsetSky,
    'camp_sunset_sky_backdrop',
    'camp.sunset-sky-backdrop',
    false,
    false,
  );
  const sunbeamsMesh = tagCampMesh(
    haze.sunbeams,
    materials.sunbeam,
    'camp_sunset_sunbeams',
    'camp.sunset-sunbeams',
    false,
    false,
  );
  sunbeamsMesh.renderOrder = 3;

  const meshes: THREE.Mesh[] = [
    groundShadowMesh,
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
  let campLampLoaded = typeof window === 'undefined';
  if (!campLampLoaded) {
    campLampLight.intensity = 0;
  }

  // Warm golden-ochre bounced morning rim light nestled at the canyon mouth for stronger depth separation
  const canyonRimBaseIntensity = 28.0;
  const canyonRimLight = new THREE.PointLight(0xff9838, canyonRimBaseIntensity, 17.5, 1.5);
  canyonRimLight.name = 'camp_canyon_mouth_rim_light';
  canyonRimLight.position.set(4.59, CAMP_BOUNDS.floorLevel + 3.8, 28.8);
  canyonRimLight.userData = { lightGroup: 'sun', unit: CAMP_UNIT, areaId: CAMP_AREA_ID };

  // Warm sunlit canyon-floor & inner-wall readability fill inside the distant canyon gap (S01)
  const canyonGapBaseIntensity = 14.0;
  const canyonGapLight = new THREE.PointLight(0xffb356, canyonGapBaseIntensity, 11.0, 1.8);
  canyonGapLight.name = 'camp_canyon_gap_depth_light';
  canyonGapLight.position.set(3.85, CAMP_BOUNDS.floorLevel + 2.2, 26.4);
  canyonGapLight.userData = { lightGroup: 'sun', unit: CAMP_UNIT, areaId: CAMP_AREA_ID };

  // Subtle warm sunlit canvas translucency & ridge/guy-rope rim catch on the tent (S01)
  const tentRimBaseIntensity = 3.4;
  const tentRimLight = new THREE.PointLight(0xffba5c, tentRimBaseIntensity, 4.8, 1.7);
  tentRimLight.name = 'camp_tent_ridge_rim_light';
  tentRimLight.position.set(
    CAMP_TENT.centre[0] + 1.55,
    CAMP_TENT.centre[1] + 1.65,
    CAMP_TENT.centre[2] - 0.35,
  );
  tentRimLight.userData = { lightGroup: 'sun', unit: CAMP_UNIT, areaId: CAMP_AREA_ID };

  // Warm sunset bounce onto the stacked closed crates, metal cans, and lower tent canvas hem (S01)
  const cratesBounceBaseIntensity = 2.6;
  const cratesBounceLight = new THREE.PointLight(0xffab4e, cratesBounceBaseIntensity, 3.4, 1.9);
  cratesBounceLight.name = 'camp_crates_sunset_bounce_light';
  cratesBounceLight.position.set(20.85, -0.15, 52.45);
  cratesBounceLight.userData = { lightGroup: 'sun', unit: CAMP_UNIT, areaId: CAMP_AREA_ID };

  // Low-angle warm morning sunlit rim & straw-bed catchlight raking across the foreground open crate tools (crowbar, torch & sun disc; S01)
  const crateRimBaseIntensity = 1.95;
  const crateRimLight = new THREE.PointLight(0xffcb74, crateRimBaseIntensity, 1.48, 2.0);
  crateRimLight.name = 'camp_crate_rim_catchlight';
  crateRimLight.position.set(
    CAMP_OPEN_CRATE.centre[0] + 0.34,
    CAMP_OPEN_CRATE.centre[1] + 0.48,
    CAMP_OPEN_CRATE.centre[2] - 0.18,
  );
  crateRimLight.userData = { lightGroup: 'sun', unit: CAMP_UNIT, areaId: CAMP_AREA_ID };

  group.add(sunLight);
  group.add(sunLight.target);
  group.add(skyLight);
  group.add(campLampLight);
  group.add(canyonRimLight);
  group.add(canyonGapLight);
  group.add(tentRimLight);
  group.add(cratesBounceLight);
  group.add(crateRimLight);

  const lights: THREE.Light[] = [
    sunLight,
    skyLight,
    campLampLight,
    canyonRimLight,
    canyonGapLight,
    tentRimLight,
    cratesBounceLight,
    crateRimLight,
  ];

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
  const baseDesertHazeOpacity = materials.desertHaze.opacity;
  const baseDustMotesOpacity = materials.dustMotes.opacity;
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
  let campSceneBeforeRender: THREE.Object3D['onBeforeRender'] | null = null;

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
    const dayWeight = Math.max(0, 1 - nightBlend);
    canyonRimLight.intensity = canyonRimBaseIntensity * dayWeight;
    canyonGapLight.intensity = canyonGapBaseIntensity * dayWeight;
    tentRimLight.intensity = tentRimBaseIntensity * dayWeight;
    cratesBounceLight.intensity = cratesBounceBaseIntensity * dayWeight;
    crateRimLight.intensity = crateRimBaseIntensity * dayWeight;
    materials.sunbeam.opacity = baseSunbeamOpacity * dayWeight;
    sunbeamsMesh.visible = nightBlend < 0.99;
    materials.desertHaze.opacity = baseDesertHazeOpacity * dayWeight;
    hazeMesh.visible = nightBlend < 0.99;
    materials.dustMotes.opacity = baseDustMotesOpacity * dayWeight;
    motesMesh.visible = nightBlend < 0.99;
    const showGroundShadows = campPropsLoaded && nightBlend < 0.05;
    groundShadowMesh.visible = showGroundShadows;
    groundShadowMesh.geometry.setDrawRange(0, showGroundShadows ? Infinity : 0);
    const useNightCliffs = nightBlend > 0.99;
    materials.sunsetSky.opacity = Math.max(0, 1 - nightBlend);
    sunsetSkyMesh.visible = !useNightCliffs;
    if (loadedCliffs) {
      for (const m of loadedCliffs.meshes) {
        m.castShadow = !useNightCliffs;
        m.renderOrder = useNightCliffs ? 5 : 0;
        m.receiveShadow = !useNightCliffs;
        if (m.name === 'camp_canyon_mouth_cheeks') {
          m.visible = !useNightCliffs;
        }
      }
      setCampAssetNightBlend(loadedCliffs, nightBlend);
    }
    if (loadedDesertPebbles) {
      setCampAssetNightBlend(loadedDesertPebbles, nightBlend);
    }
    if (loadedSandDunes?.mesh) {
      loadedSandDunes.mesh.receiveShadow = !useNightCliffs;
    }
    for (const asset of [
      loadedCanvasTent,
      loadedClosedCrates,
      loadedMapTable,
      loadedOpenCrate,
      loadedFlatMap,
      loadedOilLamp,
      loadedShovel,
      loadedMetalCans,
      loadedTentBarrel,
    ]) {
      if (asset) {
        for (const m of asset.meshes) {
          m.castShadow = !useNightCliffs;
        }
        setCampAssetNightBlend(asset, nightBlend);
      }
    }
    // Defer sun/sky lights completely to Escape's nightSky controller during night escape
    if (nightBlend > 0.0001 || !camera) return;
    // Never override explicit dark reading/still mode even when jumping from a live underground walk
    if (root.userData.readingTestLightingMode === 'dark') {
      prevAppliedSunIntensity = sunLight.intensity;
      prevAppliedSkyIntensity = skyLight.intensity;
      return;
    }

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
    const rawUg = root.userData.liveUndergroundLightBlend;
    const ug = typeof rawUg === 'number' && Number.isFinite(rawUg) ? Math.min(1, Math.max(0, rawUg)) : 0;
    if (ug > 0) {
      sunLight.intensity += (0.04 - sunLight.intensity) * ug;
      skyLight.intensity += (0.06 - skyLight.intensity) * ug;
    }
    const campRimScale = dayWeight * w * (1 - ug) * sunModeScale;
    canyonGapLight.intensity = canyonGapBaseIntensity * campRimScale;
    tentRimLight.intensity = tentRimBaseIntensity * campRimScale;
    cratesBounceLight.intensity = cratesBounceBaseIntensity * campRimScale;
    crateRimLight.intensity = crateRimBaseIntensity * campRimScale;
    prevAppliedSunIntensity = sunLight.intensity;
    prevAppliedSkyIntensity = skyLight.intensity;
    sunLight.updateMatrixWorld();
  };

  const hideDuplicateMapLantern = (camera?: THREE.Camera): void => {
    let root: THREE.Object3D = group;
    while (root.parent) root = root.parent;
    if (root === group) return;
    const dupLantern = root.getObjectByName('camp_map_table_journal_lantern');
    if (dupLantern && dupLantern.visible) {
      dupLantern.visible = false;
    }
    syncCampDaylightScope(root, camera);
    // Only hook an actual THREE.Scene (not an intermediate Group like blockout.root, whose
    // onBeforeRender WebGLRenderer never invokes), and re-hook if the engine replaced
    // scene.onBeforeRender after mounting blockout.root.
    if (
      root instanceof THREE.Scene &&
      (hookedScene !== root || root.onBeforeRender !== campSceneBeforeRender)
    ) {
      if (
        hookedScene &&
        prevSceneBeforeRender &&
        hookedScene.onBeforeRender === campSceneBeforeRender
      ) {
        hookedScene.onBeforeRender = prevSceneBeforeRender;
      }
      hookedScene = root;
      const prev = root.onBeforeRender;
      prevSceneBeforeRender = prev;
      campSceneBeforeRender = (renderer, scene, cam, geometry, material, grp) => {
        const dup = root.getObjectByName('camp_map_table_journal_lantern');
        if (dup && dup.visible) dup.visible = false;
        syncCampDaylightScope(root, cam);
        prev.call(root, renderer, scene, cam, geometry, material, grp);
      };
      root.onBeforeRender = campSceneBeforeRender;
    }
  };
  group.addEventListener('added', () => {
    hideDuplicateMapLantern();
  });
  groundShadowMesh.onBeforeRender = (_r, _s, camera) => {
    hideDuplicateMapLantern(camera);
  };

  let lastUpdateT = 0;
  const update = (t: number): void => {
    const safeT = Number.isFinite(t) ? t : 0;
    lastUpdateT = safeT;

    // Hide the duplicate unlit black hurricane lantern prop on the map table so only the single lit oil lamp renders (S01)
    hideDuplicateMapLantern();

    // 1. Oil lamp flame flicker (deterministic smooth noise from seed + t)
    const n1 = smoothNoise(seed, flickerStream, 0, safeT * primaryHz);
    const n2 = smoothNoise(seed, flickerStream, 1, safeT * secondaryHz);
    const flicker = 1 + (n1 * 0.65 + n2 * 0.35) * amplitude;
    campLampLight.intensity = campLampLoaded ? baseLampStrength * flicker : 0;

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
    terrain.groundShadow,
    lampFlame.flameCore,
    lampFlame.flameOuter,
    haze.hazeRibbons,
    haze.dustMotes,
    haze.sunsetSky,
    haze.sunbeams,
  ];

  let disposed = false;
  let openCrateLoaded = typeof window === 'undefined';
  let loadedMapStones: LoadedCampPropAsset | null = null;
  let loadedSandDunes: LoadedCampSandDunes | null = null;
  let loadedCliffs: LoadedCampAsset | null = null;
  let loadedSunShape: LoadedCampAsset | null = null;
  let loadedRolledMaps: LoadedCampAsset | null = null;
  let loadedMetalCans: LoadedCampAsset | null = null;
  let loadedTentBarrel: LoadedCampAsset | null = null;
  let loadedCanvasTent: LoadedCampAsset | null = null;
  let loadedClosedCrates: LoadedCampAsset | null = null;
  let loadedMapTable: LoadedCampAsset | null = null;
  let loadedOpenCrate: LoadedCampAsset | null = null;
  let loadedFlatMap: LoadedCampAsset | null = null;
  let loadedOilLamp: LoadedCampAsset | null = null;
  let loadedShovel: LoadedCampAsset | null = null;
  let loadedDesertPebbles: LoadedCampAsset | null = null;

  // The loose map: `camp_flat_map.glb` is the sheet alone, so its whole group moves. The group stands at the
  // origin with the sheet's centre at CAMP_MAP_REST; for any other pose the group is turned about that centre.
  let mapLocation: CampMapLocation = 'table';
  const mapPosition = new THREE.Vector3(CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]);
  let mapYaw = 0;
  const MAP_UP = new THREE.Vector3(0, 1, 0);
  const MAP_ACROSS = new THREE.Vector3(1, 0, 0);
  const mapRest = new THREE.Vector3(CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]);
  const mapTip = new THREE.Quaternion();
  const mapOffset = new THREE.Vector3();
  const applyMap = (): void => {
    if (!loadedFlatMap) return;
    const g = loadedFlatMap.group;
    const atRest = mapLocation === 'table' && mapPosition.equals(mapRest);
    if (atRest) {
      g.position.set(0, 0, 0);
      g.quaternion.identity();
    } else {
      const held = mapLocation === 'main_hand' || mapLocation === 'other_hand';
      // Lying, it is flat. Carried, its far edge is tipped up toward the eye, about its own long side:
      // undo the turn it lies at on the table, tip, then turn to the walker.
      g.quaternion.setFromAxisAngle(MAP_UP, mapYaw + CAMP_MAP_REST_TURN_RAD);
      if (held) g.quaternion.multiply(mapTip.setFromAxisAngle(MAP_ACROSS, CAMP_MAP_HELD_TILT_RAD));
      g.quaternion.multiply(mapTip.setFromAxisAngle(MAP_UP, -CAMP_MAP_REST_TURN_RAD));
      g.position.copy(mapPosition).sub(mapOffset.copy(mapRest).applyQuaternion(g.quaternion));
    }
    g.visible = mapLocation !== 'out_of_reach';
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

  // The closed crates' lids: shut, or tipped back once levered open with the pry bar.
  let crateLidsOpen: boolean[] = CAMP_CRATE_LIDS.map(() => false);
  let mountedCrateLids: MountedCrateLids | null = null;
  const applyCrateLids = (): void => {
    mountedCrateLids?.set(CAMP_CRATE_LID_REGIONS.map((r) => crateLidsOpen[r.index]));
  };
  const setCrateLids = (open: readonly boolean[]): void => {
    crateLidsOpen = CAMP_CRATE_LIDS.map((_, i) => Boolean(open[i]));
    applyCrateLids();
  };

  // Ruling 538pa: in live play a refused made file is asked again without end and `assetsReady` stays open.
  const stillWanted = (): boolean => !disposed;
  const assetsReady: Promise<LoadedCampHeroUnit | null> =
    typeof window !== 'undefined'
      ? Promise.all([
          readCampMadeFile(() => loadCampMapStones(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] map stones load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampSandDunes(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] sand dunes load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampRedRockCliffs(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] red-rock cliffs load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampSunShape(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] sun shape load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampRolledMaps(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] rolled maps load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampMetalCans(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] metal cans load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampTentBarrel(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] tent barrel load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampCanvasTent(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] canvas tent load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampClosedCrates(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] closed crates load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampMapTable(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] map table load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampOpenCrate(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] open crate load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampFlatMap(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] flat map load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampOilLamp(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] oil lamp load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampShovel(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] shovel load failed:', err);
            return null;
          }),
          readCampMadeFile(() => loadCampDesertPebbles(CAMP_ASSETS_BASE_URL, loaderTier), stillWanted).catch((err) => {
            console.warn('[camp.assets] desert pebbles load failed:', err);
            return null;
          }),
          waitForSharedFlameMaps(),
          atlas.groundShadowReady,
          materials.desertHazeReady,
          materials.sunbeamReady,
          materials.sunsetSkyReady,
          materials.dustMotesReady,
        ]).then(
          ([
            mapStones,
            sandDunes,
            cliffs,
            sunShape,
            rolledMaps,
            metalCans,
            tentBarrel,
            canvasTent,
            closedCrates,
            mapTable,
            openCrate,
            flatMap,
            oilLamp,
            shovel,
            desertPebbles,
            _flameMapsReady,
            _groundShadowReady,
            desertHazeLoaded,
            sunbeamLoaded,
            sunsetSkyLoaded,
            dustMotesLoaded,
          ]) => {
            if (disposed) {
              mapStones?.dispose();
              sandDunes?.dispose();
              cliffs?.dispose();
              sunShape?.dispose();
              rolledMaps?.dispose();
              metalCans?.dispose();
              tentBarrel?.dispose();
              canvasTent?.dispose();
              closedCrates?.dispose();
              mapTable?.dispose();
              openCrate?.dispose();
              flatMap?.dispose();
              oilLamp?.dispose();
              shovel?.dispose();
              desertPebbles?.dispose();
              return null;
            }
            if (mapStones) {
              loadedMapStones = mapStones;
              group.add(mapStones.group);
            }
            if (sandDunes) {
              loadedSandDunes = sandDunes;
              group.add(sandDunes.group);
            }
            if (cliffs) {
              loadedCliffs = cliffs;
              group.add(cliffs.group);
            }
            if (sunShape) {
              loadedSunShape = sunShape;
              group.add(sunShape.group);
            }
            if (rolledMaps) {
              loadedRolledMaps = rolledMaps;
              group.add(rolledMaps.group);
            }
            if (metalCans) {
              loadedMetalCans = metalCans;
              group.add(metalCans.group);
            }
            if (tentBarrel) {
              loadedTentBarrel = tentBarrel;
              group.add(tentBarrel.group);
            }
            if (canvasTent) {
              loadedCanvasTent = canvasTent;
              group.add(canvasTent.group);
            }
            if (closedCrates) {
              loadedClosedCrates = closedCrates;
              group.add(closedCrates.group);
              const crateMesh = closedCrates.meshes[0];
              if (crateMesh) {
                // The straw in an opened crate is the open crate's made straw, in its made material (Ruling 538rj):
                // without that model no straw is drawn.
                mountedCrateLids = mountCrateLids(
                  crateMesh,
                  CAMP_CRATE_LID_REGIONS,
                  CAMP_CRATE_LID_REGIONS.map((r) => r.id),
                  CAMP_CRATE_SEEN_FROM,
                  openCrate?.meshes[0] ?? null,
                );
                // With the asset's own meshes, so they follow its night look and its shadows.
                (closedCrates.meshes as THREE.Mesh[]).push(...mountedCrateLids.meshes);
                applyCrateLids();
              }
            }
            if (mapTable) {
              loadedMapTable = mapTable;
              group.add(mapTable.group);
            }
            if (openCrate) {
              loadedOpenCrate = openCrate;
              group.add(openCrate.group);
            }
            // Ruling 505m(2): release the crate-tool gate on settle (both success and failure/abort)
            // so if camp_open_crate.glb fails or aborts, the tools still appear and can be taken.
            openCrateLoaded = true;
            options.onOpenCrateReady?.();
            if (flatMap) {
              loadedFlatMap = flatMap;
              group.add(flatMap.group);
              applyMap();
            }
            if (oilLamp) {
              loadedOilLamp = oilLamp;
              group.add(oilLamp.group);
            }
            if (shovel) {
              loadedShovel = shovel;
              group.add(shovel.group);
            }
            if (desertPebbles) {
              loadedDesertPebbles = desertPebbles;
              group.add(desertPebbles.group);
            }
            const shadowCastersLoaded = Boolean(
              canvasTent &&
                closedCrates &&
                mapTable &&
                openCrate &&
                shovel &&
                metalCans &&
                tentBarrel,
            );
            if (shadowCastersLoaded) {
              campPropsLoaded = true;
              groundShadowMesh.userData.isStandIn = false;
              groundShadowMesh.userData.standin = false;
              groundShadowMesh.visible = true;
            }
            if (oilLamp && mapTable) {
              campLampLoaded = true;
              flameCoreMesh.visible = true;
              flameOuterMesh.visible = true;
              update(lastUpdateT);
            }
            if (desertHazeLoaded) {
              hazeMesh.userData.isStandIn = false;
              hazeMesh.userData.standin = false;
            }
            if (sunbeamLoaded) {
              sunbeamsMesh.userData.isStandIn = false;
              sunbeamsMesh.userData.standin = false;
            }
            if (sunsetSkyLoaded) {
              sunsetSkyMesh.userData.isStandIn = false;
              sunsetSkyMesh.userData.standin = false;
            }
            if (dustMotesLoaded) {
              motesMesh.userData.isStandIn = false;
              motesMesh.userData.standin = false;
            }
            hideDuplicateMapLantern();
            return null;
          },
        )
      : Promise.resolve().then(() => {
          if (!disposed) {
            hideDuplicateMapLantern();
          }
          return null;
        });

  const dispose = (): void => {
    disposed = true;
    if (
      hookedScene &&
      prevSceneBeforeRender &&
      hookedScene.onBeforeRender === campSceneBeforeRender
    ) {
      hookedScene.onBeforeRender = prevSceneBeforeRender;
    }
    hookedScene = null;
    prevSceneBeforeRender = null;
    campSceneBeforeRender = null;
    loadedMapStones?.dispose();
    loadedSandDunes?.dispose();
    loadedCliffs?.dispose();
    loadedSunShape?.dispose();
    loadedRolledMaps?.dispose();
    loadedMetalCans?.dispose();
    loadedTentBarrel?.dispose();
    loadedCanvasTent?.dispose();
    mountedCrateLids?.dispose();
    loadedClosedCrates?.dispose();
    loadedMapTable?.dispose();
    loadedOpenCrate?.dispose();
    loadedFlatMap?.dispose();
    loadedOilLamp?.dispose();
    loadedShovel?.dispose();
    loadedDesertPebbles?.dispose();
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
    setCrateLids,
    dispose,
    getBudgetStats: () => stats,
    assetsReady,
    isOpenCrateLoaded: () => openCrateLoaded,
    installSceneHook: () => hideDuplicateMapLantern(),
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

// Phase 4 unit builder for Area 3 (The entry ramp / descending entry corridor).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.
// Staging in code, stand-in (userData.isStandIn = true, userData.standin = true, userData.unit = 'ramp').

import * as THREE from 'three';
import { setTorchPlumeTime } from '../shared/softFlames';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { buildRampGeometry, countGeometryTriangles } from './geometry';
import { createRampMaterials } from './materials';
import {
  RAMP_AREA_ID,
  RAMP_BOUNDS,
  RAMP_BRAZIER,
  RAMP_BUDGET,
  RAMP_DEFAULT_SEED,
  RAMP_LIGHTING,
  RAMP_S03_FIRES_LIT,
  RAMP_SLOPE_COS,
  RAMP_SLOPE_SIN,
  RAMP_TRAP_STONE,
  RAMP_UNIT,
  RAMP_WALL_TORCHES,
  type RampBudgetStats,
  type RampTier,
} from './spec';
import { createRampTextureAtlas } from './textures';
import { loadCampAreaHero, type LoadedCampHeroUnit } from '../camp/loader';

export interface RampBuildOptions {
  readonly seed?: number;
  readonly tier?: RampTier;
  /** Initial lit state for [brazier, torchLeft1, torchRight1, torchLeft2] (defaults to S03 lit state). */
  readonly initialFiresLit?: readonly boolean[];
  /** Whether the top-of-ramp doorway daylight opening (group `openings`) is active (default true). */
  readonly daylightEnabled?: boolean;
}

export interface RampUnitResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.Light[];
  readonly daylightLight: THREE.SpotLight;
  readonly fireLights: THREE.PointLight[];
  readonly trapStoneMesh: THREE.Mesh;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => RampBudgetStats;
  readonly setFiresLit: (litFlags: readonly boolean[], timeS?: number) => void;
  readonly setDaylightStrength: (factor: number) => void;
  readonly setTrapPressed: (pressed01: number) => void;
  readonly assetsReady: Promise<LoadedCampHeroUnit | null>;
}

const FLICKER_STREAM_PRIMARY = hashString('ramp.fires.flicker.primary');
const FLICKER_STREAM_SECONDARY = hashString('ramp.fires.flicker.secondary');

/**
 * Builds the complete Phase 4 Entry Ramp (Area 3) unit.
 * 100% deterministic from `seed` and `tier`; stays well within budgets.rough.
 */
export function buildRampUnit(options: RampBuildOptions = {}): RampUnitResult {
  const seed = options.seed ?? RAMP_DEFAULT_SEED;
  const tier: RampTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createRampTextureAtlas(seed, tier);
  const materials = createRampMaterials(atlas);
  const geom = buildRampGeometry(materials, rng, tier);

  const group = new THREE.Group();
  group.name = `area_${RAMP_AREA_ID}_${RAMP_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    areaId: RAMP_AREA_ID,
    unit: RAMP_UNIT,
    tier,
    seed,
  };

  for (const m of geom.meshes) {
    group.add(m);
  }

  // Daylight opening at top of ramp (z = 0 doorway, group `openings`, warm-white 4600K)
  const daylightLight = new THREE.SpotLight(
    RAMP_LIGHTING.daylight.color,
    RAMP_LIGHTING.daylight.intensity,
    RAMP_LIGHTING.daylight.distance,
    Math.PI / 4,
    0.72,
    RAMP_LIGHTING.daylight.decay,
  );
  daylightLight.name = 'ramp_daylight_opening';
  daylightLight.position.set(
    RAMP_LIGHTING.daylight.sourcePosition[0],
    RAMP_LIGHTING.daylight.sourcePosition[1],
    RAMP_LIGHTING.daylight.sourcePosition[2],
  );
  daylightLight.target.position.set(
    RAMP_LIGHTING.daylight.targetPosition[0],
    RAMP_LIGHTING.daylight.targetPosition[1],
    RAMP_LIGHTING.daylight.targetPosition[2],
  );
  daylightLight.userData = {
    isStandIn: true,
    standin: true,
    areaId: RAMP_AREA_ID,
    unit: RAMP_UNIT,
    lightGroup: 'openings',
  };
  group.add(daylightLight, daylightLight.target);

  // Fixed fires (group `fires`): index 0 = tripod brazier, indices 1..3 = wall torches
  const fireSpecs = [
    {
      name: 'ramp_fire_brazier',
      firePoint: RAMP_BRAZIER.firePoint,
      color: RAMP_LIGHTING.brazier.color,
      baseIntensity: RAMP_LIGHTING.brazier.intensity,
      distance: RAMP_LIGHTING.brazier.distance,
      decay: RAMP_LIGHTING.brazier.decay,
      flameScale: 1.45,
    },
    ...RAMP_WALL_TORCHES.map((t) => ({
      name: `ramp_fire_${t.id}`,
      firePoint: t.firePoint,
      color: RAMP_LIGHTING.wallTorch.color,
      baseIntensity: RAMP_LIGHTING.wallTorch.intensity,
      distance: RAMP_LIGHTING.wallTorch.distance,
      decay: RAMP_LIGHTING.wallTorch.decay,
      flameScale: 1.0,
    })),
  ];

  const fireLights: THREE.PointLight[] = fireSpecs.map((spec) => {
    const light = new THREE.PointLight(spec.color, 0, spec.distance, spec.decay);
    light.name = spec.name;
    light.position.set(spec.firePoint[0], spec.firePoint[1], spec.firePoint[2]);
    light.visible = false;
    light.userData = {
      isStandIn: true,
      standin: true,
      areaId: RAMP_AREA_ID,
      unit: RAMP_UNIT,
      lightGroup: 'fires',
    };
    group.add(light);
    return light;
  });

  const lights: THREE.Light[] = [daylightLight, ...fireLights];

  // Mutable animation state (driven purely by explicit inputs + update(t))
  let firesLit: boolean[] = fireSpecs.map((_, i) =>
    Boolean((options.initialFiresLit ?? RAMP_S03_FIRES_LIT)[i]),
  );
  let daylightFactor = options.daylightEnabled === false ? 0 : 1;

  const dummyMat = new THREE.Matrix4();
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();

  const applyDaylight = (t: number): void => {
    const clamped = Math.max(0, Math.min(2, daylightFactor));
    daylightLight.visible = clamped > 0.001;
    daylightLight.intensity = RAMP_LIGHTING.daylight.intensity * clamped;
    geom.daylightShaftMesh.visible = clamped > 0.001;
    const shimmer = 0.94 + 0.06 * Math.sin(t * 0.8 + seed * 0.37);
    materials.daylightShaft.opacity = 0.14 * Math.min(1, clamped) * shimmer;
  };

  const applyFires = (t: number): void => {
    setTorchPlumeTime(materials, t);
    const { amplitude, primaryHz, secondaryHz } = RAMP_LIGHTING.flicker;

    for (let i = 0; i < fireSpecs.length; i++) {
      const spec = fireSpecs[i];
      const light = fireLights[i];
      const lit = firesLit[i];

      if (!lit) {
        geom.flameCores.setMatrixAt(i, zeroMat);
        geom.flameOuters.setMatrixAt(i, zeroMat);
        light.visible = false;
        light.intensity = 0;
        continue;
      }

      // Deterministic dual-frequency flicker matching config/look.json
      const n1 = smoothNoise(seed, FLICKER_STREAM_PRIMARY, i, t * primaryHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM_SECONDARY, i, t * secondaryHz);
      const flicker = 1.0 + n1 * amplitude + n2 * (amplitude * 0.5);

      light.visible = true;
      light.intensity = spec.baseIntensity * flicker;

      tmpEuler.set(n2 * 0.09, 0, n1 * 0.11);
      tmpQuat.setFromEuler(tmpEuler);

      const s = spec.flameScale;
      tmpPos.set(spec.firePoint[0], spec.firePoint[1] + 0.05 * s, spec.firePoint[2]);
      tmpScale.set((1.0 + n2 * 0.08) * s, flicker * s, (1.0 - n2 * 0.06) * s);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      geom.flameCores.setMatrixAt(i, dummyMat);

      tmpPos.set(spec.firePoint[0], spec.firePoint[1] + 0.12 * s, spec.firePoint[2]);
      tmpScale.set((1.0 + n1 * 0.12) * s, (1.0 + n1 * 0.2) * s, (1.0 + n2 * 0.1) * s);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      geom.flameOuters.setMatrixAt(i, dummyMat);
    }

    geom.flameCores.instanceMatrix.needsUpdate = true;
    geom.flameOuters.instanceMatrix.needsUpdate = true;

    // Brazier ember glow tracks brazier lit state
    const brazierLit = firesLit[0];
    if (brazierLit) {
      const emberPulse = 1.25 + 0.25 * smoothNoise(seed, FLICKER_STREAM_PRIMARY, 99, t * 3.1);
      materials.emberBed.emissiveIntensity = emberPulse;
    } else {
      materials.emberBed.emissiveIntensity = 0;
    }
  };

  const applyDustMotes = (t: number): void => {
    const seeds = geom.dustMoteSeeds;
    for (let i = 0; i < seeds.length; i++) {
      const m = seeds[i];
      const angle = m.phase + t * m.speed;
      const dx = Math.sin(angle) * 0.12;
      const dy = Math.cos(angle * 0.73) * 0.09;
      const dz = Math.sin(angle * 0.51 + 1.1) * 0.12;
      tmpPos.set(m.baseX + dx, m.baseY + dy, m.baseZ + dz);
      tmpEuler.set(0, angle * 0.4, 0);
      tmpQuat.setFromEuler(tmpEuler);
      tmpScale.set(m.scale, m.scale, m.scale);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      geom.dustMotes.setMatrixAt(i, dummyMat);
    }
    geom.dustMotes.instanceMatrix.needsUpdate = true;
  };

  const update = (t: number): void => {
    applyDaylight(t);
    applyFires(t);
    applyDustMotes(t);
  };

  const setFiresLit = (litFlags: readonly boolean[], timeS = 0): void => {
    firesLit = fireSpecs.map((_, i) => Boolean(litFlags[i]));
    applyFires(timeS);
  };

  const setDaylightStrength = (factor: number): void => {
    daylightFactor = factor;
    applyDaylight(0);
  };

  let disposed = false;
  let loadedHero: LoadedCampHeroUnit | null = null;
  let heroTrapStone: THREE.Mesh | null = null;
  const REPLACED_STANDIN_NAMES = new Set([
    'ramp_floor_limestone',
    'ramp_sand_drifts',
    'ramp_walls_painted',
    'ramp_trap_stone',
    'ramp_hardware_bronze',
  ]);
  const assetsReady: Promise<LoadedCampHeroUnit | null> =
    typeof window !== 'undefined'
      ? loadCampAreaHero('ramp')
          .then((hero) => {
            if (disposed) {
              hero.dispose();
              return null;
            }
            loadedHero = hero;
            heroTrapStone = hero.meshesByName.get('ramp_trap_stone_hero') ?? null;
            if (heroTrapStone) {
              heroTrapStone.position.copy(geom.trapStoneMesh.position);
            }
            group.traverse((obj) => {
              if (obj instanceof THREE.Mesh && REPLACED_STANDIN_NAMES.has(obj.name)) {
                obj.visible = false;
              }
            });
            group.add(hero.group);
            return hero;
          })
          .catch((err) => {
            console.warn('[ramp.assets] hero load failed, keeping stand-in fallback:', err);
            return null;
          })
      : Promise.resolve(null);

  const setTrapPressed = (pressed01: number): void => {
    const p = Math.max(0, Math.min(1, pressed01));
    const offset = p * RAMP_TRAP_STONE.pressDepthM;
    geom.trapStoneMesh.position.set(
      RAMP_TRAP_STONE.centre[0],
      RAMP_TRAP_STONE.centre[1] - offset * RAMP_SLOPE_COS,
      RAMP_TRAP_STONE.centre[2] + offset * RAMP_SLOPE_SIN,
    );
    if (heroTrapStone) {
      heroTrapStone.position.copy(geom.trapStoneMesh.position);
    }
  };

  // Initialize deterministic state at t = 0
  update(0);

  // Compute exact budget stats
  let triangles = 0;
  for (const m of geom.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    if (m instanceof THREE.InstancedMesh) {
      triangles += baseTris * m.count;
    } else {
      triangles += baseTris;
    }
  }

  const budgetStats: RampBudgetStats = {
    triangles,
    drawCalls: geom.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    meshes: geom.meshes.length,
  };

  const dispose = (): void => {
    disposed = true;
    loadedHero?.dispose();
    for (const d of geom.disposables) d.dispose();
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    meshes: geom.meshes,
    lights,
    daylightLight,
    fireLights,
    trapStoneMesh: geom.trapStoneMesh,
    update,
    dispose,
    getBudgetStats: () => budgetStats,
    setFiresLit,
    setDaylightStrength,
    setTrapPressed,
    assetsReady,
  };
}

export {
  RAMP_AREA_ID,
  RAMP_BOUNDS,
  RAMP_BUDGET,
  RAMP_DEFAULT_SEED,
  RAMP_S03_FIRES_LIT,
  RAMP_UNIT,
  type RampBudgetStats,
  type RampTier,
};

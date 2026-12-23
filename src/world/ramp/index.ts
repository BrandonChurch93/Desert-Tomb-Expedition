// Phase 4 unit builder for Area 3 (The entry ramp / descending entry corridor).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.
// Staging in code, stand-in (userData.isStandIn = true, userData.standin = true, userData.unit = 'ramp').

import * as THREE from 'three';
import { setTorchPlumeTime } from '../shared/softFlames';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { buildRampGeometry, countGeometryTriangles } from './geometry';
import { createRampMaterials } from './materials';
import { loadRampWallTorches, type LoadedRampWallTorches } from './wallTorchLoader';
import {
  RAMP_AREA_ID,
  RAMP_BOUNDS,
  RAMP_BRAZIER,
  RAMP_BUDGET,
  RAMP_DEFAULT_SEED,
  RAMP_LIGHTING,
  RAMP_S03_FIRES_LIT,
  RAMP_UNIT,
  RAMP_WALL_TORCHES,
  type RampBudgetStats,
  type RampTier,
} from './spec';
import { createRampTextureAtlas, createRampTextureAtlasAsync, type RampTextureAtlas } from './textures';
import {
  hideRampStaging,
  loadRampArchitecture,
  takeRampFallbacksOutOfScene,
  type LoadedRampArchitecture,
} from './loader';
import { createRampFlames, type RampFlamesRig } from './flame';
import { adoptRampDustMoteMade, loadRampDustMoteMade, type MadeMoteCard } from './dustMoteCard';
import { loadRampSmallScorpions, type RampSmallScorpionsHandle } from './smallScorpions';
import { loadRampDarts, type RampDartsHandle } from './darts';
import { loadSection, sectionLoadRetry } from '../../core/sectionLoadRetry';

/**
 * The name of the ramp's section in the scene's deferred loading (`src/scenes/blockoutCore.ts`, the group the
 * tomb's door waits on).
 */
export const RAMP_SECTION = 'ramp_corridors';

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
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => RampBudgetStats;
  readonly setFiresLit: (litFlags: readonly boolean[], timeS?: number) => void;
  readonly setDaylightStrength: (factor: number) => void;
  readonly setTrapPressed: (pressed01: number) => void;
  /**
   * The ramp's small scorpions run from the light (true) or sit where they were (false). The same call as the
   * Treasury unit's `setCreaturesScattered`; every pose is the Treasury's `computeSmallCreaturePose`.
   */
  readonly setCreaturesScattered: (scattered: boolean, atTime?: number) => void;
  /** When the scorpions began to run, in the unit's own seconds; `null` while they sit. Read by code, for proof. */
  readonly getCreatureScatterStartTime: () => number | null;
  /**
   * The darts of the wall trap: the unit time at which they left their holes, or `null` while none has (nothing is
   * drawn). From then each flies to the wall across and stays in it (`rampDartPose` in `./spec`).
   */
  readonly setDartsFired: (firedAtS: number | null) => void;
  /** The time last given to `setDartsFired`. Read by code, for proof. */
  readonly getDartsFiredAt: () => number | null;
  /**
   * The ramp made in Blender with its light baked (src/world/ramp/loader.ts), in work. Browser only: in Node and
   * Vitest this is `null` at once and the staging in code stands. Once loaded, the staging it replaces is hidden.
   * In live play it stays open while the made ramp's download is refused (`RAMP_SECTION`, Ruling 538ml item 2).
   */
  readonly bakedReady: Promise<LoadedRampArchitecture | null>;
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
  return assembleRampUnit(options, seed, tier, rng, atlas);
}

/**
 * Time-sliced counterpart to `buildRampUnit` (Ruling 538az Item 3):
 * yields between procedural PBR texture sets and before geometry assembly
 * so building Entry Ramp during background preload never stalls a playable frame.
 * Produces bit-for-bit identical textures, materials, geometry, and lights.
 */
export async function buildRampUnitAsync(
  options: RampBuildOptions = {},
  yieldFrame?: () => Promise<void>,
): Promise<RampUnitResult> {
  const seed = options.seed ?? RAMP_DEFAULT_SEED;
  const tier: RampTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);
  const atlas = yieldFrame
    ? await createRampTextureAtlasAsync(seed, tier, yieldFrame)
    : createRampTextureAtlas(seed, tier);
  if (yieldFrame) await yieldFrame();
  return assembleRampUnit(options, seed, tier, rng, atlas);
}

function assembleRampUnit(
  options: RampBuildOptions,
  seed: number,
  tier: RampTier,
  rng: SeededRandom,
  atlas: RampTextureAtlas,
): RampUnitResult {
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
  // The baked ramp, once it has loaded: its layers carry the fires' and the doorway's light, so the staging's own
  // lights for them are put out (their light would otherwise count twice).
  let baked: LoadedRampArchitecture | null = null;
  // With the baked ramp come sculpted flame tongues (src/world/ramp/flame.ts); the staging's cone flames are hidden.
  let flames: RampFlamesRig | null = null;
  let wallTorches: LoadedRampWallTorches | null = null;
  let madeMote: MadeMoteCard | null = null;
  let disposed = false;
  let lastTimeS = 0;
  let trapPressed01 = 0;
  let smallScorpions: RampSmallScorpionsHandle | null = null;
  let creatureScatterStartTime: number | null = null;
  let darts: RampDartsHandle | null = null;
  let dartsFiredAtS: number | null = null;
  const fireStrengths: number[] = fireSpecs.map(() => 0);
  const syncBaked = (): void => {
    if (wallTorches) {
      flames?.update([firesLit[0]], lastTimeS);
      wallTorches.update(firesLit.slice(1), fireStrengths.slice(1), lastTimeS);
    } else {
      flames?.update(firesLit, lastTimeS);
    }
    if (!baked) return;
    const day = Math.max(0, Math.min(2, daylightFactor));
    baked.setLight(fireStrengths, day);
    daylightLight.visible = false;
    daylightLight.intensity = 0;
    for (const light of fireLights) {
      light.visible = false;
      light.intensity = 0;
    }
  };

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
    // Once the baked ramp has loaded it brings its own shafts; the staging's stay hidden.
    geom.daylightShaftMesh.visible = !baked && clamped > 0.001;
    const shimmer = 0.94 + 0.06 * Math.sin(t * 0.8 + seed * 0.37);
    materials.daylightShaft.opacity = 0.14 * Math.min(1, clamped) * shimmer;
    syncBaked();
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
        fireStrengths[i] = 0;
        continue;
      }

      // Deterministic dual-frequency flicker matching config/look.json
      const n1 = smoothNoise(seed, FLICKER_STREAM_PRIMARY, i, t * primaryHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM_SECONDARY, i, t * secondaryHz);
      const flicker = 1.0 + n1 * amplitude + n2 * (amplitude * 0.5);

      light.visible = true;
      light.intensity = spec.baseIntensity * flicker;
      fireStrengths[i] = flicker;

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
      const emberPulse = 1.48 + 0.28 * smoothNoise(seed, FLICKER_STREAM_PRIMARY, 99, t * 3.1);
      baked?.setBrazierLit(true, emberPulse);
    } else {
      baked?.setBrazierLit(false, 0);
    }
    syncBaked();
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
    lastTimeS = t;
    applyDaylight(t);
    applyFires(t);
    applyDustMotes(t);
    smallScorpions?.update(t, creatureScatterStartTime);
    darts?.update(t, dartsFiredAtS);
  };

  const setDartsFired = (firedAtS: number | null): void => {
    if (firedAtS === dartsFiredAtS) return;
    dartsFiredAtS = firedAtS;
    darts?.update(lastTimeS, dartsFiredAtS);
  };

  const setCreaturesScattered = (scattered: boolean, atTime?: number): void => {
    const next = scattered ? (atTime ?? creatureScatterStartTime ?? lastTimeS) : null;
    if (next === creatureScatterStartTime) return;
    creatureScatterStartTime = next;
    smallScorpions?.update(lastTimeS, creatureScatterStartTime);
  };

  const setFiresLit = (litFlags: readonly boolean[], timeS = 0): void => {
    firesLit = fireSpecs.map((_, i) => Boolean(litFlags[i]));
    applyFires(timeS);
  };

  const setDaylightStrength = (factor: number): void => {
    daylightFactor = factor;
    applyDaylight(0);
  };

  const setTrapPressed = (pressed01: number): void => {
    const p = Math.max(0, Math.min(1, pressed01));
    trapPressed01 = p;
    baked?.setTrapPressed(p);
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

  // One try (capture, the film, tests) or tries without end (live play): read once, as the downloads start.
  const oneTry = sectionLoadRetry() === null;
  const bakedReady: Promise<LoadedRampArchitecture | null> =
    typeof window !== 'undefined'
      ? Promise.all([
          // In live play a refused download of the made ramp is tried again without end (Ruling 538ml item 2,
          // `src/core/sectionLoadRetry.ts`): this promise then stays open, the section stays not ready, the tomb's
          // door stays shut and the staging in code is never drawn in the made ramp's place. Elsewhere (capture,
          // the film, tests) it is one try, as before.
          loadSection(RAMP_SECTION, () => loadRampArchitecture()),
          loadRampWallTorches().catch(() => null),
          // The small scorpions share the Treasury's model; a failed read leaves the ramp standing without them.
          loadRampSmallScorpions().catch(() => null),
          // The darts are the built dart model, one per hole; a failed read leaves the trap working, undrawn.
          loadRampDarts().catch(() => null),
          // the made dust-mote card and its baked map; if they fail to load, the card made in code stands
          loadRampDustMoteMade().catch(() => null),
        ])
          .then(([loaded, loadedTorches, loadedScorpions, loadedDarts, loadedMote]) => {
            if (disposed) {
              loaded.dispose();
              loadedTorches?.dispose();
              loadedScorpions?.dispose();
              loadedDarts?.dispose();
              loadedMote?.geometry.dispose();
              loadedMote?.map.dispose();
              return null;
            }
            if (loadedMote) {
              madeMote = loadedMote;
              adoptRampDustMoteMade(geom.dustMotes, loadedMote);
            }
            baked = loaded;
            wallTorches = loadedTorches;
            smallScorpions = loadedScorpions;
            if (loadedScorpions) group.add(loadedScorpions.object);
            darts = loadedDarts;
            if (loadedDarts) group.add(loadedDarts.object);
            hideRampStaging(geom.meshes);
            group.add(loaded.group);
            if (loadedTorches) {
              group.add(loadedTorches.group);
            }
            const flameSpecsForRig = loadedTorches ? fireSpecs.slice(0, 1) : fireSpecs;
            flames = createRampFlames(
              flameSpecsForRig.map((spec, i) => ({
                name: spec.name.replace('ramp_fire_', ''),
                // the brazier's flame roots in its bowl, a torch's in its cup, a little under the fire point
                position: [spec.firePoint[0], spec.firePoint[1] - (i === 0 ? 0.13 : 0.05), spec.firePoint[2]] as const,
                width: i === 0 ? 1.12 : 0.68,
                height: i === 0 ? 0.88 : 0.48,
                gain: i === 0 ? 1.0 : 1.9,
              })),
              seed,
              loaded.brazierFlameGeometry,
            );
            geom.flameCores.visible = false;
            geom.flameOuters.visible = false;
            geom.flameCores.userData.hiddenBy = 'ramp.flames';
            geom.flameOuters.userData.hiddenBy = 'ramp.flames';
            group.add(flames.group);
            // Ruling 538rp (494rz): the cone flames, the webs in code and the hall's near wall leave the scene
            takeRampFallbacksOutOfScene(geom.meshes);
            loaded.setTrapPressed(trapPressed01);
            update(lastTimeS);
            return loaded;
          })
          .catch((err) => {
            // Ruling 538rp (494rz): there is no ramp in code to stand in the made ramp's place. On the one try of
            // capture, the film and tests a failed load is an error, said loudly. In live play the download is
            // asked again without end; it comes here only when the scene goes away while still refused.
            if (oneTry) {
              console.error(
                '[ramp.architecture] the made ramp failed to load; nothing made in code is drawn in its place:',
                err,
              );
            } else {
              console.warn('[ramp.architecture] the scene went away while the made ramp was still refused:', err);
            }
            if (!disposed) {
              hideRampStaging(geom.meshes);
              takeRampFallbacksOutOfScene(geom.meshes);
            }
            return null;
          })
      : Promise.resolve(null);

  const dispose = (): void => {
    disposed = true;
    baked?.dispose();
    wallTorches?.dispose();
    flames?.dispose();
    smallScorpions?.dispose();
    darts?.dispose();
    madeMote?.geometry.dispose();
    madeMote?.map.dispose();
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
    update,
    dispose,
    getBudgetStats: () => budgetStats,
    setFiresLit,
    setDaylightStrength,
    setTrapPressed,
    setCreaturesScattered,
    getCreatureScatterStartTime: () => creatureScatterStartTime,
    setDartsFired,
    getDartsFiredAt: () => dartsFiredAtS,
    bakedReady,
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

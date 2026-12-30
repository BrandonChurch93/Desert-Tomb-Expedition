// Phase 4 unit builder for Area 5 (The blade bridge / Chasm & Pendulum Bridge).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.
// Staging in code, stand-in (userData.isStandIn = true, userData.standin = true, userData.unit = 'bridge', areaId = '5').

import * as THREE from 'three';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import {
  buildBridgeGeometry,
  countGeometryTriangles,
  type BreakablePlankRig,
} from './geometry';
import { createBridgeMaterials } from './materials';
import { loadBridgeFarDoorGildedAsset } from './farDoorGildedLoader';
import { loadBridgeIronChainsAsset } from './ironChainsLoader';
import { loadBridgeSlabsAsset } from './slabsLoader';
import { loadBridgeOilBasinGutterAsset } from './oilBasinGutterLoader';
import { loadBridgePullChainAsset } from './pullChainLoader';
import { loadBridgeCobwebsAsset } from './cobwebsLoader';
import { loadBridgeEntryBrinkAsset } from './entryBrinkLoader';
import { loadBridgeBraziersFlamesAsset } from './braziersFlamesLoader';
import { loadBridgeFarPillarsPaintedAsset } from './farPillarsPaintedLoader';
import { loadBridgeDustMotesAsset } from './dustMotesLoader';
import { quietReAsk } from '../pillars/quietReAsk';
import {
  BRIDGE_AREA_ID,
  BRIDGE_BLADES,
  BRIDGE_BOUNDS,
  BRIDGE_BUDGET,
  BRIDGE_DECK_SPEC,
  BRIDGE_DEFAULT_SEED,
  BRIDGE_FIRES,
  BRIDGE_LIGHTING,
  BRIDGE_PLANKS,
  BRIDGE_S06_FIRES_LIT,
  BRIDGE_SOLIDS,
  BRIDGE_UNIT,
  type BridgeBudgetStats,
  type BridgeTier,
  BRIDGE_SMALL_SCORPIONS,
} from './spec';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { attachRoomSmallScorpions, ScatterClock, type RoomSmallScorpionsHandle } from '../smallLife/roomScorpions';
import { createBridgeTextureAtlas } from './textures';
import { createBridgeEnvMap } from './envMap';
import { createBridgeLitAir } from './air';
import { applyBridgeBlender, loadBridgeKeyroom, type BkApplied } from '../bridge_keyroom/loader';
import { applyBridgeBladeAsset, loadBridgeBladeAsset, type LoadedBridgeBladeAsset } from './bladesLoader';

export interface BridgeBuildOptions {
  readonly seed?: number;
  readonly tier?: BridgeTier;
  /** Initial lit state for bridge fires (defaults to S06 lit state). */
  readonly initialFiresLit?: readonly boolean[];
  /** Initial bridge deployment in [0, 1] (1 = level across chasm as in S06, 0 = hanging in shaft). */
  readonly initialDeployed?: number;
  /** Reads for the small scorpions' files; tests pass their own, the browser gets the default, false reads nothing. */
  readonly smallScorpionAssets?: BlenderAssetIo | false;
}

export interface PendulumBladeHandle {
  readonly id: string;
  readonly index: number;
  readonly z: number;
  readonly pivotGroup: THREE.Group;
  readonly bladeMesh: THREE.Mesh;
  readonly chainsMesh: THREE.Mesh;
  readonly getAngleRad: () => number;
  readonly getWorldBladeCentre: (out?: THREE.Vector3) => THREE.Vector3;
  readonly setDropped: (dropped01: number) => void;
}

export interface BreakableDeckController {
  readonly group: THREE.Group;
  readonly planks: readonly THREE.Mesh[];
  readonly setDeployed: (deployed01: number) => void;
  readonly getDeployed: () => number;
  readonly setCollapseProgress: (progress01: number) => void;
  readonly breakPlank: (index: number, dropProgress01: number) => void;
  readonly getPlankDrop: (index: number) => number;
  readonly reset: () => void;
}

export interface BridgeUnitResult {
  readonly group: THREE.Group;
  readonly blades: readonly PendulumBladeHandle[];
  readonly breakableDeck: BreakableDeckController;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => BridgeBudgetStats;
  readonly setFiresLit: (litFlags: readonly boolean[], timeS?: number) => void;
  /** One flag per small scorpion of BRIDGE_SMALL_SCORPIONS: true once it has run from the light. */
  readonly setSmallScorpionsScattered: (flags: readonly boolean[]) => void;
  /** The drawn small scorpions, or null until their files are read (and in Node, where nothing is read). */
  readonly getSmallScorpions: () => RoomSmallScorpionsHandle | null;
  /** Settles once the small scorpions are on (true) or are not to come (false). */
  readonly smallScorpionsReady: Promise<boolean>;
  /**
   * Settles once the Blender-made parts (public/assets/bridge_keyroom) are on: true if they were put on,
   * false if the unit stays as built in code (no window, a failed fetch, a missing node).
   */
  readonly blenderReady: Promise<boolean>;
}

const FLICKER_STREAM_PRIMARY = hashString('bridge.fires.flicker.primary');
const FLICKER_STREAM_SECONDARY = hashString('bridge.fires.flicker.secondary');

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/**
 * Builds the complete Phase 4 Chasm & Pendulum Bridge (Area 5) unit.
 * 100% deterministic from `seed` and `tier`; stays well within unit & project budgets.
 */
export function buildBridgeUnit(options: BridgeBuildOptions = {}): BridgeUnitResult {
  const seed = options.seed ?? BRIDGE_DEFAULT_SEED;
  const tier: BridgeTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createBridgeTextureAtlas(seed, tier);
  const envMap = createBridgeEnvMap();
  const materials = createBridgeMaterials(atlas, envMap);
  const geom = buildBridgeGeometry(materials, rng, tier);
  const litAir = createBridgeLitAir(seed);

  const group = new THREE.Group();
  group.name = `area_${BRIDGE_AREA_ID}_${BRIDGE_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    areaId: BRIDGE_AREA_ID,
    unit: BRIDGE_UNIT,
    tier,
    seed,
  };

  for (const m of geom.staticMeshes) {
    group.add(m);
  }
  group.add(geom.pullChainGroup);
  group.add(geom.deckGroup);
  for (const rig of geom.bladeRigs) {
    group.add(rig.pivotGroup);
  }
  group.add(geom.flameCores, geom.flameOuters, geom.dustMotes, litAir.mesh);

  // Point lights for fixed fires (group `fires` only — no daylight opening, no fill group)
  const fireLightMap: Array<THREE.PointLight | null> = BRIDGE_FIRES.map((spec) => {
    if (!spec.createsPointLight) return null;
    const light = new THREE.PointLight(spec.color, 0, spec.distance, spec.decay);
    light.name = `bridge_light_${spec.id}`;
    light.position.set(spec.firePoint[0], spec.firePoint[1], spec.firePoint[2]);
    light.visible = false;
    light.userData = {
      isStandIn: true,
      standin: true,
      areaId: BRIDGE_AREA_ID,
      unit: BRIDGE_UNIT,
      lightGroup: 'fires',
    };
    group.add(light);
    return light;
  });

  const lights: THREE.PointLight[] = fireLightMap.filter(
    (l): l is THREE.PointLight => l !== null,
  );

  // Mutable state controlled purely by explicit inputs + update(t)
  let firesLit: boolean[] = BRIDGE_FIRES.map((_, i) =>
    Boolean((options.initialFiresLit ?? BRIDGE_S06_FIRES_LIT)[i]),
  );
  let deployed01 = clamp01(options.initialDeployed ?? 1);
  const plankDrops: number[] = geom.deckPlanks.map(() => 0);
  const bladeDrops: number[] = geom.bladeRigs.map(() => 0);
  const bladeAngles: number[] = geom.bladeRigs.map(() => 0);

  const applyPlankTransform = (rig: BreakablePlankRig, drop01: number): void => {
    const d = clamp01(drop01);
    const [bx, by, bz] = rig.baseLocalPos;
    if (d <= 0) {
      rig.mesh.position.set(bx, by, bz);
      rig.mesh.rotation.set(0, 0, 0);
      return;
    }
    // Gravity drop into the 12 m chasm with deterministic tumble
    const fallY = -11.2 * d * d;
    rig.mesh.position.set(bx + rig.lateralDrift * d, by + fallY, bz);
    rig.mesh.rotation.set(
      rig.fallPitchSpeed * d * 1.4,
      rig.fallYawSpeed * d * 1.2,
      rig.fallRollSpeed * d * 1.3,
    );
  };

  const applyDeckDeployment = (): void => {
    // Deployed = 1 -> level (rotation.x = 0); Deployed = 0 -> hanging straight down in shaft (+PI/2)
    geom.deckGroup.rotation.x = (1 - deployed01) * (Math.PI * 0.5);
    // Pull chain translates 0.5 m down when pulled (deployed01 = 1)
    geom.pullChainGroup.position.y = BRIDGE_SOLIDS.pullChain.centre[1] - 0.5 * deployed01;
  };

  const breakableDeck: BreakableDeckController = {
    group: geom.deckGroup,
    planks: geom.deckPlanks.map((p) => p.mesh),
    setDeployed: (value: number) => {
      deployed01 = clamp01(value);
      applyDeckDeployment();
    },
    getDeployed: () => deployed01,
    setCollapseProgress: (progress01: number) => {
      const p = clamp01(progress01);
      const count = geom.deckPlanks.length;
      for (let i = 0; i < count; i++) {
        // Stagger collapse sequentially from plank 0 (near) to plank 4 (far)
        const start = (i / count) * 0.6;
        const localDrop = clamp01((p - start) / 0.4);
        plankDrops[i] = localDrop;
        applyPlankTransform(geom.deckPlanks[i], localDrop);
      }
    },
    breakPlank: (index: number, dropProgress01: number) => {
      if (index < 0 || index >= geom.deckPlanks.length) return;
      const d = clamp01(dropProgress01);
      plankDrops[index] = d;
      applyPlankTransform(geom.deckPlanks[index], d);
    },
    getPlankDrop: (index: number) => {
      if (index < 0 || index >= plankDrops.length) return 0;
      return plankDrops[index];
    },
    reset: () => {
      deployed01 = 1;
      applyDeckDeployment();
      for (let i = 0; i < geom.deckPlanks.length; i++) {
        plankDrops[i] = 0;
        applyPlankTransform(geom.deckPlanks[i], 0);
      }
    },
  };

  const applyBladeTransform = (index: number, t: number): void => {
    const rig = geom.bladeRigs[index];
    const spec = rig.spec;
    const drop = bladeDrops[index];
    const angle =
      spec.maxAngleRad * Math.sin(t * spec.angularFreqRadPerSec + spec.phaseOffsetRad);
    bladeAngles[index] = angle;

    rig.pivotGroup.rotation.z = angle * (1 - drop * 0.85);
    rig.pivotGroup.position.y = spec.pivotY - 12.2 * drop * drop;
  };

  const blades: PendulumBladeHandle[] = geom.bladeRigs.map((rig) => ({
    id: rig.spec.id,
    index: rig.spec.index,
    z: rig.spec.z,
    pivotGroup: rig.pivotGroup,
    bladeMesh: rig.bladeMesh,
    chainsMesh: rig.chainsMesh,
    getAngleRad: () => bladeAngles[rig.spec.index],
    getWorldBladeCentre: (out = new THREE.Vector3()) => {
      const a = bladeAngles[rig.spec.index];
      const drop = bladeDrops[rig.spec.index];
      const L = rig.spec.chainLength;
      const effAngle = a * (1 - drop * 0.85);
      const pivotY = rig.spec.pivotY - 12.2 * drop * drop;
      out.set(Math.sin(effAngle) * L, pivotY - Math.cos(effAngle) * L, rig.spec.z);
      return out;
    },
    setDropped: (dropped01: number) => {
      bladeDrops[rig.spec.index] = clamp01(dropped01);
      applyBladeTransform(rig.spec.index, lastTimeS);
    },
  }));

  const dummyMat = new THREE.Matrix4();
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();

  // Track Blender-loaded StandardMaterials so their fire-driven envMapIntensity updates in lockstep
  interface BkEnvEntry {
    readonly mat: THREE.MeshStandardMaterial;
    readonly baseIntensity: number;
  }
  const bkEnvEntries: BkEnvEntry[] = [];
  const bridgeFarFireUniform = { value: 0 };
  let lastFireFactor = 0;
  let builtEmberMat: THREE.MeshStandardMaterial | null = null;
  let builtSlabsMat: THREE.MeshStandardMaterial | null = null;
  let builtFarDoorMat: THREE.MeshStandardMaterial | null = null;
  let builtBladeMat: THREE.MeshStandardMaterial | null = null;
  let builtOilBasinStoneMat: THREE.MeshStandardMaterial | null = null;
  let builtPullChainMat: THREE.MeshStandardMaterial | null = null;

  const applyFires = (t: number): void => {
    const { amplitude, primaryHz, secondaryHz } = BRIDGE_LIGHTING.flicker;
    let anyLit = false;
    let farBowlsFactor = 0;
    let totalFireWeight = 0;

    for (let i = 0; i < BRIDGE_FIRES.length; i++) {
      const spec = BRIDGE_FIRES[i];
      const light = fireLightMap[i];
      const lit = firesLit[i];

      if (!lit) {
        geom.flameCores.setMatrixAt(i, zeroMat);
        geom.flameOuters.setMatrixAt(i, zeroMat);
        if (light) {
          light.visible = false;
          light.intensity = 0;
        }
        continue;
      }

      anyLit = true;
      const n1 = smoothNoise(seed, FLICKER_STREAM_PRIMARY, i, t * primaryHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM_SECONDARY, i, t * secondaryHz);
      const flicker = 1.0 + n1 * amplitude + n2 * (amplitude * 0.5);

      if (spec.kind === 'fireBowl') {
        farBowlsFactor += 0.5 * flicker;
        totalFireWeight += 0.35 * flicker;
      } else {
        totalFireWeight += 0.15 * flicker;
      }

      if (light) {
        light.visible = true;
        light.intensity = spec.intensity * flicker;
      }

      tmpEuler.set(n2 * 0.08, 0, n1 * 0.1);
      tmpQuat.setFromEuler(tmpEuler);

      const s = spec.flameScale;
      const bowlTall = spec.kind === 'fireBowl' ? 1.32 : 1.0;
      const bowlLift = spec.kind === 'fireBowl' ? 0.08 : 0.0;
      // Seat the oil-gutter flame cleanly inside the open trough (x in [-2.75, -2.58])
      // rather than on top of the front stone lip wall (x in [-2.58, -2.54]).
      const isGutter = spec.kind === 'oilGutter';
      const flameX = spec.firePoint[0] + (isGutter ? -0.105 : 0);
      const flameYBase = spec.firePoint[1] + (isGutter ? 0.03 : 0);
      const gutterXScale = isGutter ? 0.78 : 1.0;
      tmpPos.set(flameX, flameYBase + 0.05 * s + bowlLift, spec.firePoint[2]);
      tmpScale.set((1.0 + n2 * 0.08) * s * gutterXScale, flicker * s * bowlTall, (1.0 - n2 * 0.06) * s);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      geom.flameCores.setMatrixAt(i, dummyMat);

      tmpPos.set(flameX, flameYBase + 0.12 * s + bowlLift * 1.35, spec.firePoint[2]);
      tmpScale.set((1.0 + n1 * 0.12) * s * gutterXScale, (1.0 + n1 * 0.2) * s * bowlTall, (1.0 + n2 * 0.1) * s);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      geom.flameOuters.setMatrixAt(i, dummyMat);
    }

    geom.flameCores.instanceMatrix.needsUpdate = true;
    geom.flameOuters.instanceMatrix.needsUpdate = true;
    // Order 495da: three.js keeps an instanced mesh's bounding sphere from the first draw, leaves the mesh out of a view
    // that misses that sphere and sorts see-through meshes by its centre. Dropped here, the sphere is worked out again
    // from the places just written (as in the Hall of Pillars, Order 495cu a).
    // On the Bridge an unlit flame is written with no size, so a sphere kept from a first draw before the fires were lit
    // had no size either and the lit flames were left out of every view that missed the unit's origin.
    geom.flameCores.boundingSphere = null;
    geom.flameOuters.boundingSphere = null;

    lastFireFactor = anyLit ? Math.min(1.25, totalFireWeight) : 0;
    bridgeFarFireUniform.value = anyLit ? Math.min(1.25, farBowlsFactor) : 0;
    materials.setFireEnvScale(lastFireFactor);
    for (const entry of bkEnvEntries) {
      entry.mat.envMapIntensity = entry.baseIntensity * lastFireFactor;
    }
    if (builtSlabsMat) {
      builtSlabsMat.emissiveIntensity = 0.19 * lastFireFactor;
    }
    if (builtFarDoorMat) {
      builtFarDoorMat.emissiveIntensity = 0.14 * lastFireFactor;
    }
    if (builtBladeMat) {
      builtBladeMat.emissiveIntensity = 0.09 * lastFireFactor;
    }
    if (builtOilBasinStoneMat) {
      builtOilBasinStoneMat.emissiveIntensity = 0.035 * lastFireFactor;
    }
    if (builtPullChainMat) {
      builtPullChainMat.emissiveIntensity = 0.09 * lastFireFactor;
    }
    litAir.update(t, farBowlsFactor);
    geom.dustMotes.visible = anyLit;

    if (anyLit) {
      const pulse = 1.55 + 0.3 * smoothNoise(seed, FLICKER_STREAM_PRIMARY, 77, t * 3.1);
      materials.emberBed.emissiveIntensity = pulse;
      if (builtEmberMat) builtEmberMat.emissiveIntensity = pulse;
    } else {
      materials.emberBed.emissiveIntensity = 0;
      if (builtEmberMat) builtEmberMat.emissiveIntensity = 0;
    }
  };

  const applyDustMotes = (t: number): void => {
    const seeds = geom.dustMoteSeeds;
    for (let i = 0; i < seeds.length; i++) {
      const m = seeds[i];
      const angle = m.phase + t * m.speed;
      const dx = Math.sin(angle) * 0.14;
      const dy = Math.cos(angle * 0.71) * 0.11;
      const dz = Math.sin(angle * 0.53 + 0.9) * 0.12;
      tmpPos.set(m.baseX + dx, m.baseY + dy, m.baseZ + dz);
      tmpEuler.set(0, angle * 0.35, 0);
      tmpQuat.setFromEuler(tmpEuler);
      tmpScale.set(m.scale, m.scale, m.scale);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      geom.dustMotes.setMatrixAt(i, dummyMat);
    }
    geom.dustMotes.instanceMatrix.needsUpdate = true;
    // Order 495da: three.js keeps an instanced mesh's bounding sphere from the first draw, leaves the mesh out of a view
    // that misses that sphere and sorts see-through meshes by its centre. Dropped here, the sphere is worked out again
    // from the places just written (as in the Hall of Pillars, Order 495cu a).
    geom.dustMotes.boundingSphere = null;
  };

  let lastTimeS = 0;

  // Small scorpions on the two ledges (walk state table, area 5): the scatter times are kept from the first frame,
  // the mesh comes when its files are read.
  const smallScorpionClock = new ScatterClock(BRIDGE_SMALL_SCORPIONS.length);
  let smallScorpions: RoomSmallScorpionsHandle | null = null;

  const update = (t: number): void => {
    lastTimeS = t;
    smallScorpionClock.tick(t);
    smallScorpions?.update(t);
    for (let i = 0; i < geom.bladeRigs.length; i++) {
      applyBladeTransform(i, t);
    }
    applyFires(t);
    applyDustMotes(t);
  };

  const setFiresLit = (litFlags: readonly boolean[], timeS = lastTimeS): void => {
    firesLit = BRIDGE_FIRES.map((_, i) => Boolean(litFlags[i]));
    applyFires(timeS);
  };

  // Initialize deterministic state at t = 0
  applyDeckDeployment();
  update(0);

  // Compute exact budget stats (including litAir.mesh)
  const allMeshes: THREE.Mesh[] = [...geom.allMeshes, litAir.mesh];
  let triangles = 0;
  for (const m of allMeshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    if (m instanceof THREE.InstancedMesh) {
      triangles += baseTris * m.count;
    } else {
      triangles += baseTris;
    }
  }

  const budgetStats: BridgeBudgetStats = {
    triangles,
    drawCalls: allMeshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    meshes: allMeshes.length,
  };

  // In the browser the Blender-made shell, planks and blades are put on; any failure leaves the unit as it is.
  // (Gated on window, as the gallery's loaders, so the Node tests see the unit as built in code.)
  let disposed = false;
  let blender: BkApplied | null = null;
  const extraDisposables: Array<{ dispose: () => void }> = [];
  const savedBlades = blades.map((b) => ({
    mesh: b.bladeMesh,
    geometry: b.bladeMesh.geometry,
    material: b.bladeMesh.material,
  }));
  const savedPlanks = breakableDeck.planks.map((p) => ({
    mesh: p,
    geometry: p.geometry,
    material: p.material,
  }));

  let bladeAsset: LoadedBridgeBladeAsset | null = null;

  const blenderReady: Promise<boolean> =
    typeof window !== 'undefined'
      ? Promise.all([
          loadBridgeKeyroom(),
          loadBridgeBladeAsset(envMap).catch((err) => {
            console.warn('[bridge.blades] GLB/PBR load failed; keeping procedural blades:', err);
            return null;
          }),
        ])
          .then(([loaded, loadedBlades]) => {
            if (disposed) {
              loadedBlades?.dispose();
              return false;
            }
            blender = applyBridgeBlender(
              { group, meshes: geom.allMeshes, blades, breakableDeck },
              loaded.bridge,
              loaded.material,
            );
            // Apply built half-moon bronze blades GLB + WebP PBR maps (bridge.half-moon-bronze-blades)
            // or fall back to procedural sculpted blades if unavailable.
            if (loadedBlades) {
              bladeAsset = loadedBlades;
              applyBridgeBladeAsset(blades, loadedBlades);
              const bladeBaseEnv = 2.55;
              loadedBlades.material.envMapIntensity = bladeBaseEnv * lastFireFactor;
              loadedBlades.material.emissiveIntensity = 0.09 * lastFireFactor;
              bkEnvEntries.push({ mat: loadedBlades.material, baseIntensity: bladeBaseEnv });
              builtBladeMat = loadedBlades.material;
            } else {
              for (const sb of savedBlades) {
                sb.mesh.geometry = sb.geometry;
                sb.mesh.material = sb.material;
              }
            }
            for (const sp of savedPlanks) {
              sp.mesh.geometry = sp.geometry;
              sp.mesh.material = sp.material;
            }
            // Tune Blender chasm shell (walls & ledges) to cool weathered grey-buff stone with
            // vertical abyss darkening below y = -3.6 so the pit drops into pitch black as in S06
            const seenBkMats = new Set<THREE.Material>();
            const shellNode = group.getObjectByName('bk_bridge_shell');
            const bridgeLipUnlitFillUniform = { value: 0 };
            const lipLightPos = new THREE.Vector3();
            let lipCachedScene: THREE.Object3D | null = null;
            let lipCachedLights: THREE.PointLight[] = [];
            let lipCachedFrame = -1;
            const computeBridgeLipUnlitShare = (scene: THREE.Object3D, frame: number): number => {
              if (firesLit.some(Boolean)) return 0;
              if (lipCachedScene !== scene || lipCachedLights.length === 0 || (frame !== lipCachedFrame && frame - lipCachedFrame >= 30)) {
                lipCachedLights = [];
                scene.traverse((o) => {
                  if ((o as THREE.PointLight).isPointLight) lipCachedLights.push(o as THREE.PointLight);
                });
                lipCachedScene = scene;
                lipCachedFrame = frame;
              }
              let most = 0;
              for (const l of lipCachedLights) {
                if (!(l.intensity > 0)) continue;
                let vis = true;
                let cur: THREE.Object3D | null = l;
                while (cur) {
                  if (!cur.visible) { vis = false; break; }
                  cur = cur.parent;
                }
                if (!vis) continue;
                const lum = (0.2126 * l.color.r + 0.7152 * l.color.g + 0.0722 * l.color.b) * l.intensity;
                if (!(lum > 0)) continue;
                lipLightPos.setFromMatrixPosition(l.matrixWorld);
                if (lipLightPos.z >= -70.5 && lipLightPos.z <= -53.5) return 0;
                for (const ptZ of [-65.5, -66.5]) {
                  const dx = lipLightPos.x;
                  const dy = lipLightPos.y + 2.0;
                  const dz = lipLightPos.z - ptZ;
                  const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
                  let falloff = 1 / Math.max(Math.pow(d, l.decay), 0.01);
                  if (l.distance > 0) {
                    const t = Math.min(1, Math.max(0, 1 - Math.pow(d / l.distance, 4)));
                    falloff *= t * t;
                  }
                  const contrib = lum * falloff;
                  if (contrib > most) most = contrib;
                }
              }
              if (!(most < 0.3)) return 0;
              if (most <= 0.08) return 1;
              return (0.3 - most) / (0.3 - 0.08);
            };
            if (shellNode) {
              shellNode.traverse((o) => {
                const mesh = o as THREE.Mesh;
                if (!mesh.isMesh) return;
                const prevLipOnBeforeRender = mesh.onBeforeRender;
                mesh.onBeforeRender = (renderer, scene, camera, geometry, material, renderGroup): void => {
                  bridgeLipUnlitFillUniform.value = computeBridgeLipUnlitShare(scene, renderer.info.render.frame);
                  prevLipOnBeforeRender.call(mesh, renderer, scene, camera, geometry, material, renderGroup);
                };
                // Apply vertical pit-abyss + near-corner darkening vertex colors on a cloned shell geometry
                if (mesh.geometry) {
                  const g = mesh.geometry.clone();
                  extraDisposables.push(g);
                  const pos = g.getAttribute('position');
                  if (pos) {
                    const colors = new Float32Array(pos.count * 3);
                    const existing = g.getAttribute('color');
                    for (let i = 0; i < pos.count; i++) {
                      const vy = pos.getY(i);
                      const vz = pos.getZ(i);
                      // Pit descends smoothly through warm-shadowed stone courses from y >= -3.55 into deep abyss below y <= -6.2 (Merge 172 polish)
                      const pitFactor = vy >= -3.55 ? 1.0 : vy <= -6.2 ? 0.08 : 0.08 + 0.92 * Math.pow((vy - -6.2) / 2.65, 1.65);
                      // Subtle near-corner doorway jamb darkening (z > -55.5, wall height only so foreground entry floor stays lit)
                      const nearFactor = vz > -55.5 && vy > -3.35 ? 0.64 : 1.0;
                      const f = pitFactor * nearFactor;
                      const er = existing ? existing.getX(i) : 1.0;
                      const eg = existing ? existing.getY(i) : 1.0;
                      const eb = existing ? existing.getZ(i) : 1.0;
                      colors[i * 3] = er * f;
                      colors[i * 3 + 1] = eg * f;
                      colors[i * 3 + 2] = eb * f;
                    }
                    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
                  }
                  mesh.geometry = g;
                }
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                for (const rawMat of mats) {
                  if (!(rawMat instanceof THREE.MeshStandardMaterial) || seenBkMats.has(rawMat)) continue;
                  seenBkMats.add(rawMat);
                  const mat = rawMat.clone();
                  // Matte roughness=0.96 stone had negligible 0.04 envMapIntensity; omit PMREM cubeUV sampling to save fragment cost
                  mat.envMap = null;
                  mat.envMapIntensity = 0;
                  // Cooler dusty weathered ancient sandstone with strong multi-scale mottling, soot & mineral variation
                  // (matches S06's dusty rough-hewn sandstone masonry instead of uniform warm-tan brick wallpaper)
                  mat.color.setHex(0x9eaab6);
                  mat.roughness = 0.96;
                  mat.vertexColors = true;
                  mat.onBeforeCompile = (shader): void => {
                    shader.uniforms.uBridgeLipUnlitFill = bridgeLipUnlitFillUniform;
                    shader.uniforms.uBridgeFarFireShare = bridgeFarFireUniform;
                    shader.vertexShader = shader.vertexShader
                      .replace('#include <common>', '#include <common>\nvarying vec3 vBridgeWorldPos;')
                      .replace(
                        '#include <worldpos_vertex>',
                        '#include <worldpos_vertex>\nvBridgeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
                      );
                    shader.fragmentShader = shader.fragmentShader
                      .replace(
                        '#include <common>',
                        /* glsl */ `
                        #include <common>
                        varying vec3 vBridgeWorldPos;
                        uniform float uBridgeLipUnlitFill;
                        uniform float uBridgeFarFireShare;
                        float bkHash21(vec2 p) {
                          p = fract(p * vec2(123.34, 456.21));
                          p += dot(p, p + 45.32);
                          return fract(p.x * p.y);
                        }
                        float bkNoise2(vec2 p) {
                          vec2 i = floor(p);
                          vec2 f = fract(p);
                          vec2 u = f * f * (3.0 - 2.0 * f);
                          vec4 px = fract((i.xxxx + vec4(0.0, 1.0, 0.0, 1.0)) * 123.34);
                          vec4 py = fract((i.yyyy + vec4(0.0, 0.0, 1.0, 1.0)) * 456.21);
                          vec4 d = px * (px + 45.32) + py * (py + 45.32);
                          vec4 h = fract((px + d) * (py + d));
                          vec2 m = mix(h.xz, h.yw, u.x);
                          return mix(m.x, m.y, u.y);
                        }
                        `,
                      )
                      .replace(
                        '#include <map_fragment>',
                        /* glsl */ `
                        #include <map_fragment>
                        // World-space rough-hewn dusty sandstone weathering, soot staining & mineral grain (matches S06)
                        vec2 wallCoord = vec2(vBridgeWorldPos.z + vBridgeWorldPos.x * 0.85, vBridgeWorldPos.y);
                        float rowIdx = floor(wallCoord.y * 2.15);
                        float colCoord = wallCoord.x * 1.15 + mod(rowIdx, 2.0) * 0.47;
                        float colIdx = floor(colCoord);
                        float blockRand = bkHash21(vec2(colIdx, rowIdx));
                        float blockHueRand = bkHash21(vec2(colIdx + 19.3, rowIdx + 7.1));
                        float sideWallMask = smoothstep(2.15, 2.55, abs(vBridgeWorldPos.x));
                        float upperMidMask = sideWallMask * smoothstep(-2.85, -1.35, vBridgeWorldPos.y);
                        // Stronger weathered block-to-block tonal variation on upper side ashlar walls (Re-Judge 179 Gap 1)
                        float blockTone = mix(0.78 + blockRand * 0.34, 0.60 + blockRand * 0.68, upperMidMask);
                        float macroPatch = bkNoise2(wallCoord * 0.42) * 0.58 + bkNoise2(wallCoord * 1.18) * 0.42;
                        float fineDust = bkNoise2(wallCoord * 3.85);
                        float grimeStreak = bkNoise2(vec2(wallCoord.x * 2.1, wallCoord.y * 0.28));
                        // Side-wall ashlar block wear, spalled corners, dusty mortar ledges & brazier soot (only on side walls)
                        float edgeWear = 0.0;
                        float pitWear = 0.0;
                        float ledgeDust = 0.0;
                        float brazierSoot = 0.0;
                        float gutterSoot = 0.0;
                        float gutterFlamePlume = 0.0;
                        float gutterFlameStreak = 0.0;
                        float corniceStreak = 0.0;
                        float texMortarDeep = 0.0;
                        float texArrisLift = 0.0;
                        float farUpperMortar = 0.0;
                        float sideCornerAO = 0.0;
                        float bakedLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
                        if (sideWallMask > 0.001) {
                          // Deepen the baked ashlar texture's own mortar seams & lift stone arris faces without introducing a second grid
                          texMortarDeep = (1.0 - smoothstep(0.14, 0.44, bakedLuma)) * sideWallMask;
                          texArrisLift = smoothstep(0.45, 0.72, bakedLuma) * sideWallMask * (0.50 + 0.50 * macroPatch);
                          // Architectural corner AO where side walls meet the south entry jamb (z ~ -54.8) & far portal wall (z ~ -64.8)
                          float southCorner = smoothstep(-56.2, -54.7, vBridgeWorldPos.z);
                          float northCorner = 1.0 - smoothstep(-64.85, -63.45, vBridgeWorldPos.z);
                          sideCornerAO = clamp(max(southCorner * 0.44, northCorner * 0.34), 0.0, 0.50) * sideWallMask;
                          vec2 bFrac = vec2(fract(colCoord), fract(wallCoord.y * 2.15));
                          float edgeDist = min(min(bFrac.x, 1.0 - bFrac.x), min(bFrac.y, 1.0 - bFrac.y));
                          edgeWear = (1.0 - smoothstep(0.02, 0.17, edgeDist)) * smoothstep(0.28, 0.74, fineDust) * sideWallMask;
                          float finePit = bkNoise2(wallCoord * 11.4 + vec2(3.7, 1.9));
                          pitWear = (smoothstep(0.54, 0.86, fineDust * 0.56 + macroPatch * 0.28 + finePit * 0.16) * 0.72 + smoothstep(0.68, 0.90, finePit) * 0.42) * sideWallMask;
                          ledgeDust = (1.0 - smoothstep(0.0, 0.09, bFrac.y)) * sideWallMask * (0.4 + 0.6 * macroPatch);
                          // Subtle vertical soot & age streaking descending from upper ceiling cornice across far side-wall ashlar courses
                          float streakH = smoothstep(-2.45, 0.85, vBridgeWorldPos.y);
                          if (streakH > 0.001) {
                            float sBroad = bkNoise2(vec2(vBridgeWorldPos.z * 1.95 + 1.7, vBridgeWorldPos.y * 0.16));
                            float sFine = bkNoise2(vec2(vBridgeWorldPos.z * 5.60 + 4.3, vBridgeWorldPos.y * 0.34));
                            float sDrip = smoothstep(0.30, 0.78, sBroad * 0.64 + sFine * 0.36);
                            float jointDrip = 0.75 + 0.50 * (1.0 - smoothstep(0.0, 0.30, 1.0 - bFrac.y));
                            float farWallBoost = 0.64 + 0.36 * (1.0 - smoothstep(-64.5, -56.5, vBridgeWorldPos.z));
                            corniceStreak = clamp(sideWallMask * streakH * sDrip * jointDrip * farWallBoost, 0.0, 1.0);
                          }
                          float plumeHalfW = 0.78 + max(0.0, vBridgeWorldPos.y + 0.4) * 0.30;
                          float plumeDz = (vBridgeWorldPos.z + 63.95) / plumeHalfW;
                          float brazierY = smoothstep(-0.35, 0.85, vBridgeWorldPos.y) * (1.0 - smoothstep(1.8, 4.0, vBridgeWorldPos.y));
                          if (brazierY > 0.001) {
                            brazierSoot = sideWallMask * brazierY * exp(-plumeDz * plumeDz * 1.05) * (0.58 + 0.42 * grimeStreak);
                          }
                          if (vBridgeWorldPos.x < -2.2) {
                            float leftWall = 1.0 - smoothstep(-2.55, -2.2, vBridgeWorldPos.x);
                            gutterSoot = leftWall * smoothstep(-3.75, -3.15, vBridgeWorldPos.y) * (1.0 - smoothstep(-2.3, -1.15, vBridgeWorldPos.y)) * (0.55 + 0.45 * grimeStreak);
                            // Focused warm amber soot-streaked stone plume directly above the oil_gutter_left flame ([-2.56, -3.45, -59.75], Re-Judge 201 Gap 3)
                            float gPlumeW = 0.62 + max(0.0, vBridgeWorldPos.y + 3.55) * 0.40;
                            float gPlumeDz = (vBridgeWorldPos.z + 59.75) / gPlumeW;
                            float gPlumeY = smoothstep(-3.80, -3.48, vBridgeWorldPos.y) * (1.0 - smoothstep(-2.05, -0.75, vBridgeWorldPos.y));
                            gutterFlamePlume = leftWall * gPlumeY * exp(-gPlumeDz * gPlumeDz * 0.85);
                            if (gutterFlamePlume > 0.001) {
                              float gSootRaw = bkNoise2(vec2(vBridgeWorldPos.z * 4.2 + 1.7, vBridgeWorldPos.y * 0.46)) * 0.64 + grimeStreak * 0.36;
                              gutterFlameStreak = smoothstep(0.22, 0.78, gSootRaw);
                            }
                          }
                        }
                        // Dark soot staining on the stone ledges & back wall directly behind the two far braziers (x = +-2.1, z ~ -64.2)
                        float farBrazierSoot = 0.0;
                        if (vBridgeWorldPos.z < -63.1 && vBridgeWorldPos.y > -3.85 && vBridgeWorldPos.y < 1.5) {
                          float bxDist = abs(abs(vBridgeWorldPos.x) - 2.20);
                          if (bxDist < 1.25) {
                            float backWallMask = 1.0 - smoothstep(-64.55, -63.75, vBridgeWorldPos.z);
                            float plumeW = 0.56 + max(0.0, vBridgeWorldPos.y + 3.2) * 0.18;
                            float plumeX = bxDist / plumeW;
                            float backSootY = smoothstep(-3.75, -3.15, vBridgeWorldPos.y) * (1.0 - smoothstep(-1.10, 1.15, vBridgeWorldPos.y));
                            float backSoot = backWallMask * backSootY * exp(-plumeX * plumeX * 1.05) * (0.64 + 0.36 * grimeStreak);
                            float ledgeBandY = 1.0 - smoothstep(0.0, 0.34, abs(vBridgeWorldPos.y + 3.52));
                            float ledgeDz = (vBridgeWorldPos.z + 63.92) / 0.80;
                            float ledgeDx = bxDist / 0.82;
                            float ledgeScorch = ledgeBandY * exp(-(ledgeDx * ledgeDx + ledgeDz * ledgeDz) * 0.88) * (0.68 + 0.32 * macroPatch);
                            farBrazierSoot = clamp(backSoot * 0.95 + ledgeScorch * 0.96, 0.0, 1.0);
                          }
                        }
                        // Smoke/soot darkening toward upper vault & deeply shadowed lower chasm walls + smoky lower-near side-wall vignette behind foreground cobwebs (SR3 06 / Order 495fm)
                        float upperSoot = 1.0 - 0.28 * smoothstep(0.6, 4.2, vBridgeWorldPos.y) * (0.55 + 0.45 * grimeStreak);
                        float lowerNearShade = sideWallMask * smoothstep(-60.5, -56.0, vBridgeWorldPos.z) * (1.0 - smoothstep(-3.75, -1.55, vBridgeWorldPos.y)) * (0.68 + 0.32 * macroPatch);
                        float lowerAbyssPlunge = sideWallMask * (1.0 - smoothstep(-4.35, -3.15, vBridgeWorldPos.y));
                        float lowerWallReliefShade = sideWallMask * (1.0 - smoothstep(-3.55, -2.05, vBridgeWorldPos.y)) * (0.42 + 0.58 * macroPatch);
                        float lowerDamp = (1.0 - 0.34 * (1.0 - smoothstep(-3.6, -1.6, vBridgeWorldPos.y)) * (0.5 + 0.5 * macroPatch)) * (1.0 - 0.58 * lowerNearShade) * (1.0 - 0.68 * lowerAbyssPlunge) * (1.0 - 0.28 * lowerWallReliefShade);
                        // Chipped, dusty broken-stone chasm brink lip along near (z ~ -56.0) & far (z ~ -63.5) ledges (S06)
                        float brinkSpall = 0.0;
                        float brinkDust = 0.0;
                        if (abs(vBridgeWorldPos.y + 3.52) < 0.26) {
                          float nearBrink = 1.0 - smoothstep(0.0, 0.34, abs(vBridgeWorldPos.z + 56.0));
                          float farBrink = 1.0 - smoothstep(0.0, 0.34, abs(vBridgeWorldPos.z + 63.5));
                          float brinkMask = clamp(nearBrink + farBrink, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.26, abs(vBridgeWorldPos.y + 3.52)));
                          if (brinkMask > 0.001) {
                            float brinkChip = bkNoise2(vBridgeWorldPos.xz * 7.8) * 0.62 + bkNoise2(vBridgeWorldPos.xz * 18.5) * 0.38;
                            brinkSpall = smoothstep(0.46, 0.78, brinkChip) * brinkMask;
                            brinkDust = (1.0 - brinkSpall) * bkNoise2(vBridgeWorldPos.xz * 12.0 + vec2(2.3, 5.1)) * brinkMask;
                          }
                        }
                        float weather = blockTone * (0.68 + macroPatch * 0.52) * (0.82 + grimeStreak * 0.28) * (0.88 + fineDust * 0.24) * upperSoot * lowerDamp * (1.0 - brinkSpall * 0.42) * (1.0 - edgeWear * (0.38 + 0.14 * upperMidMask) - pitWear * (0.22 + 0.16 * upperMidMask));
                        // Dusty cool-buff to pale-limestone shift with per-block weathered mineral variation on upper side walls (SR3 06 / Order 495ha)
                        vec3 stoneTint = mix(vec3(0.68, 0.84, 1.12), vec3(0.94, 0.96, 1.02), blockRand * 0.65 + macroPatch * 0.35);
                        vec3 blockMineralTint = mix(vec3(0.84, 0.90, 1.02), vec3(1.12, 1.03, 0.90), blockHueRand);
                        stoneTint *= mix(vec3(1.0), blockMineralTint, upperMidMask * 0.72);
                        float upperSideWall = sideWallMask * smoothstep(-3.15, -2.05, vBridgeWorldPos.y);
                        float dustDesat = clamp(0.68 + 0.18 * fineDust + 0.22 * brinkDust + 0.16 * ledgeDust, 0.0, 0.95);
                        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(0.96, 1.00, 1.07), dustDesat);
                        diffuseColor.rgb *= stoneTint * weather * mix(vec3(1.0), vec3(1.26, 1.32, 1.44), upperSideWall);
                        // Restrained chisel-cut ashlar mortar seams & stone arris relief + corner junction AO (Order 495ha)
                        diffuseColor.rgb *= (1.0 - texMortarDeep * (0.26 + 0.08 * upperMidMask)) * (1.0 + texArrisLift * (0.24 + 0.10 * upperMidMask)) * (1.0 - sideCornerAO * 0.88);
                        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.38, 0.34, 0.31), clamp(brazierSoot * 0.72 + gutterSoot * 0.42, 0.0, 0.78));
                        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.30, 0.27, 0.25), corniceStreak * 0.58);
                        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.22, 0.19, 0.17), clamp(farBrazierSoot * 0.88, 0.0, 0.88));
                        // Tight wall-contact AO shadow behind the near-wall pulley bracket base flange (x ~ 2.72, y ~ -0.58, z ~ -55.6)
                        if (vBridgeWorldPos.x > 2.45 && vBridgeWorldPos.z > -56.15 && vBridgeWorldPos.z < -55.05 && vBridgeWorldPos.y > -1.15 && vBridgeWorldPos.y < 0.05) {
                          float bDy = (vBridgeWorldPos.y + 0.58) / 0.36;
                          float bDz = (vBridgeWorldPos.z + 55.60) / 0.24;
                          float bWallAO = exp(-(bDy * bDy + bDz * bDz) * 1.15) * smoothstep(2.45, 2.70, vBridgeWorldPos.x);
                          diffuseColor.rgb *= 1.0 - 0.58 * bWallAO;
                        }
                        // Crisp coursed ashlar relief, jamb-return AO & corner shadow depth on the reverse south wall flanking the Hall of Pillars doorway (Re-Judge 179 Gap 2)
                        float revWallMask = smoothstep(-54.45, -54.02, vBridgeWorldPos.z) * smoothstep(-3.55, -3.20, vBridgeWorldPos.y) * smoothstep(1.22, 1.38, abs(vBridgeWorldPos.x));
                        float revMortar = 0.0;
                        float revArris = 0.0;
                        float revJambAO = 0.0;
                        float revBlockVar = 1.0;
                        if (revWallMask > 0.001) {
                          float revRow = floor((vBridgeWorldPos.y + 3.55) * 1.65);
                          float revStagger = mod(revRow, 2.0) * 0.5;
                          vec2 revCell = vec2(vBridgeWorldPos.x * 1.25 + revStagger, (vBridgeWorldPos.y + 3.55) * 1.65);
                          vec2 revFrac = fract(revCell);
                          float revBlockHash = fract(sin(dot(floor(revCell), vec2(127.1, 311.7))) * 43758.5453);
                          float revMortarH = 1.0 - smoothstep(0.0, 0.085, min(revFrac.y, 1.0 - revFrac.y));
                          float revMortarV = 1.0 - smoothstep(0.0, 0.065, min(revFrac.x, 1.0 - revFrac.x));
                          revMortar = clamp(max(revMortarH, revMortarV * 0.88), 0.0, 1.0);
                          revArris = smoothstep(0.07, 0.15, revFrac.y) * (1.0 - smoothstep(0.15, 0.28, revFrac.y));
                          revJambAO = (1.0 - smoothstep(1.36, 1.82, abs(vBridgeWorldPos.x))) * 0.68;
                          float revCornerAO = smoothstep(2.35, 2.75, abs(vBridgeWorldPos.x)) * 0.56;
                          revBlockVar = 0.72 + 0.52 * revBlockHash;
                          diffuseColor.rgb *= mix(1.0, revBlockVar * (1.0 - revMortar * 0.74) * (1.0 + revArris * 0.28) * (1.0 - max(revJambAO, revCornerAO)), revWallMask);
                        }
                        // Architectural contact AO & upper ashlar mortar-recess depth on the far sandstone wall behind the gilded sun disc, portal architrave, and flanking columns (SR3 06 / Re-Judge 208 Gap 2)
                        if (vBridgeWorldPos.z < -64.45 && vBridgeWorldPos.y > -3.55) {
                          float farBackMask = 1.0 - smoothstep(-64.88, -64.45, vBridgeWorldPos.z);
                          float sunDist = length(vBridgeWorldPos.xy - vec2(0.0, -0.28));
                          float sunBackAO = (1.0 - smoothstep(0.42, 0.92, sunDist)) * 0.62;
                          float portalRimAO = (1.0 - smoothstep(0.95, 1.48, abs(vBridgeWorldPos.x))) * (1.0 - smoothstep(-0.78, -0.40, vBridgeWorldPos.y)) * 0.56;
                          float colDx = abs(abs(vBridgeWorldPos.x) - 1.66);
                          float colBackAO = (1.0 - smoothstep(0.32, 0.88, colDx)) * smoothstep(-3.55, -2.90, vBridgeWorldPos.y) * 0.68;
                          float archAO = clamp(max(max(sunBackAO, portalRimAO), colBackAO) * farBackMask, 0.0, 0.76);
                          float farUpperMask = farBackMask * smoothstep(-1.05, -0.45, vBridgeWorldPos.y);
                          if (farUpperMask > 0.001) {
                            farUpperMortar = (1.0 - smoothstep(0.14, 0.46, bakedLuma)) * farUpperMask;
                            float farUpperArris = smoothstep(0.44, 0.72, bakedLuma) * farUpperMask * (0.55 + 0.45 * macroPatch);
                            float farUpperBlock = mix(1.0, 0.76 + 0.48 * blockRand, farUpperMask * 0.62);
                            diffuseColor.rgb *= (1.0 - farUpperMortar * 0.68) * (1.0 + farUpperArris * 0.24) * farUpperBlock;
                          }
                          diffuseColor.rgb *= (1.0 - archAO);
                        }
                        // Stepped stone doorway reveal recession just past the far gilded threshold (z < -64.95):
                        // warm grazing firelight on the front lip (z > -65.25) stepping into deep shadow toward z = -65.95
                        if (vBridgeWorldPos.z < -64.95 && abs(vBridgeWorldPos.x) < 0.78 && vBridgeWorldPos.y < -1.12) {
                          float doorDepth = 1.0 - smoothstep(-65.95, -64.95, vBridgeWorldPos.z);
                          float doorFrame = (1.0 - smoothstep(0.58, 0.78, abs(vBridgeWorldPos.x))) * (1.0 - smoothstep(-1.32, -1.12, vBridgeWorldPos.y));
                          float frontLip = smoothstep(-65.30, -64.96, vBridgeWorldPos.z) * doorFrame;
                          diffuseColor.rgb = diffuseColor.rgb * mix(1.0, 0.24, doorDepth * doorFrame) + vec3(0.075, 0.042, 0.016) * frontLip;
                        }
                        // Recessed ashlar pit masonry courses & horizontal sedimentary strata below the deck, fading into chasm mist
                        float pitStrataBand = 0.0;
                        float pitBevelCatch = 0.0;
                        float pitEdgeWear = 0.0;
                        float pitMortarMask = 0.0;
                        if (vBridgeWorldPos.y < -3.48) {
                          float pitZone = 1.0 - smoothstep(-3.95, -3.50, vBridgeWorldPos.y);
                          float strataFade = smoothstep(-6.20, -3.85, vBridgeWorldPos.y);
                          float strataY = vBridgeWorldPos.y * 3.8 + sin(wallCoord.x * 0.85) * 0.18 + macroPatch * 0.55 + fineDust * 0.22;
                          float s1 = 0.5 + 0.5 * sin(strataY * 2.7);
                          float s2 = 0.5 + 0.5 * sin(strataY * 6.3 + 1.9);
                          float s3 = 0.5 + 0.5 * sin(strataY * 13.1 + 0.7);
                          float strataRaw = s1 * 0.55 + s2 * 0.30 + s3 * 0.15;
                          float bedding = 1.0 - smoothstep(0.0, 0.16, abs(fract(strataY * 0.42) - 0.5));
                          pitStrataBand = smoothstep(0.24, 0.84, strataRaw) * (1.0 - bedding * 0.55) * (0.55 + 0.45 * macroPatch);
                          // Running-bond recessed pit masonry courses (~0.44 m tall x 0.87 m wide) with mortar grooves & per-block tone variation
                          float pitRowCoord = (vBridgeWorldPos.y + 3.50) * -2.25;
                          float pitRow = floor(pitRowCoord);
                          float pitRowV = fract(pitRowCoord);
                          float pitHorizCoord = (vBridgeWorldPos.x + vBridgeWorldPos.z) * 1.15 + mod(pitRow, 2.0) * 0.5;
                          float pitCol = floor(pitHorizCoord);
                          float pitColU = fract(pitHorizCoord);
                          float pitHSeam = 1.0 - smoothstep(0.025, 0.085, min(pitRowV, 1.0 - pitRowV));
                          float pitVSeam = 1.0 - smoothstep(0.018, 0.062, min(pitColU, 1.0 - pitColU));
                          pitMortarMask = clamp(pitHSeam + pitVSeam * 0.85, 0.0, 1.0);
                          float pitBlockHash = fract(sin(pitRow * 12.9898 + pitCol * 78.233) * 43758.5453);
                          float pitBlockTone = 0.80 + 0.40 * pitBlockHash;
                          pitBevelCatch = (1.0 - smoothstep(0.04, 0.22, pitRowV)) * (1.0 - pitMortarMask) * (0.48 + 0.52 * pitBlockHash);
                          float pitSideArris = (1.0 - smoothstep(0.05, 0.16, min(pitColU, 1.0 - pitColU))) * (1.0 - pitMortarMask);
                          pitEdgeWear = clamp(pitBevelCatch * 0.58 + pitSideArris * 0.30, 0.0, 1.0) * (0.55 + 0.45 * fineDust);
                          vec3 strataCol = mix(vec3(0.14, 0.13, 0.14), vec3(0.42, 0.35, 0.26), pitStrataBand) * pitBlockTone;
                          strataCol *= (1.0 - pitMortarMask * 0.78);
                          strataCol += vec3(0.04, 0.032, 0.022) * pitEdgeWear * smoothstep(-4.15, -3.52, vBridgeWorldPos.y);
                          float pitAbyssDark = mix(0.16, 1.0, smoothstep(-5.55, -3.53, vBridgeWorldPos.y));
                          diffuseColor.rgb *= mix(vec3(1.0), strataCol, pitZone * strataFade * 0.78) * mix(1.0, pitAbyssDark, pitZone);
                        }
                        `,
                      )
                      .replace(
                        '#include <lights_fragment_end>',
                        `#include <lights_fragment_end>
                        // Compress close-range oil_gutter_left point-light blow-out into warm amber soot-streaked stone texture (Re-Judge 201 Gap 3)
                        if (gutterFlamePlume > 0.001) {
                          vec3 gDirect = reflectedLight.directDiffuse;
                          float gLuma = dot(gDirect, vec3(0.299, 0.587, 0.114));
                          vec3 gCompressed = gDirect / (1.0 + gLuma * 1.85);
                          float gSootDark = 1.0 - gutterFlameStreak * 0.48 - texMortarDeep * 0.34;
                          vec3 gAmberStone = gCompressed * vec3(1.12, 0.68, 0.28) * clamp(gSootDark, 0.32, 1.0);
                          reflectedLight.directDiffuse = mix(gDirect, gAmberStone, clamp(gutterFlamePlume * 0.94, 0.0, 0.94));
                          reflectedLight.directSpecular *= (1.0 - gutterFlamePlume * 0.78);
                        }
                        // Grade chasm pit & wall stone relief below the bridge deck smoothly into deep warm-shadowed abyss (Merge 172 polish)
                        if (vBridgeWorldPos.y < -3.53 && vBridgeWorldPos.z > -64.25) {
                          float pitDepthNorm = smoothstep(-5.50, -3.53, vBridgeWorldPos.y);
                          float pitLightFalloff = mix(0.06, 0.52, pitDepthNorm * pitDepthNorm);
                          float pitReliefCut = 1.0 - pitMortarMask * 0.52;
                          reflectedLight.directDiffuse *= pitLightFalloff * pitReliefCut;
                          reflectedLight.directSpecular *= pitLightFalloff * 0.35;
                          reflectedLight.indirectDiffuse *= mix(0.22, 0.68, pitDepthNorm);
                        }
                        `,
                      )
                      .replace(
                        '#include <emissivemap_fragment>',
                        `#include <emissivemap_fragment>
                        // Subtle warm upward portal glow spill on the far upper entablature behind the gilded columns (preserving mortar-recess depth)
                        if (vBridgeWorldPos.z < -64.1 && vBridgeWorldPos.y > 0.35 && vBridgeWorldPos.y < 3.4) {
                          float entBack = 1.0 - smoothstep(-64.75, -64.10, vBridgeWorldPos.z);
                          float entX = 1.0 - smoothstep(1.65, 2.85, abs(vBridgeWorldPos.x));
                          float entY = smoothstep(0.35, 1.15, vBridgeWorldPos.y) * (1.0 - smoothstep(1.35, 3.25, vBridgeWorldPos.y));
                          totalEmissiveRadiance += vec3(0.055, 0.036, 0.014) * entBack * entX * entY * (1.0 - farUpperMortar * 0.86);
                        }
                        // Restrained chasm-brink graze sinking immediately into velvety near-black abyss below the deck (SR3 06 / Order 495fm)
                        if (vBridgeWorldPos.y < -3.45) {
                          float rimBand = smoothstep(-3.88, -3.52, vBridgeWorldPos.y) * (1.0 - smoothstep(-3.55, -3.45, vBridgeWorldPos.y));
                          float chasmInterior = 1.0 - smoothstep(-57.6, -55.8, vBridgeWorldPos.z);
                          float farFireWarmth = 0.36 + 0.64 * (1.0 - smoothstep(-63.5, -58.0, vBridgeWorldPos.z));
                          totalEmissiveRadiance += diffuseColor.rgb * vec3(0.055, 0.032, 0.015) * rimBand * farFireWarmth * (0.48 + 0.52 * chasmInterior);
                          // Tight firelit sandstone catchlight only on the very top brink coping lip, plunging steeply into deep chasm shadow
                          float farPedestalZ = 1.0 - smoothstep(-63.75, -61.80, vBridgeWorldPos.z);
                          float nearPedestalZ = smoothstep(-57.80, -55.85, vBridgeWorldPos.z);
                          float pedestalDepth = smoothstep(-3.92, -3.52, vBridgeWorldPos.y) * (1.0 - smoothstep(-3.52, -3.45, vBridgeWorldPos.y));
                          float underBrazierX = 0.36 + 0.64 * smoothstep(0.70, 2.15, abs(vBridgeWorldPos.x));
                          float bridgeDeckShadow = 1.0 - (1.0 - smoothstep(0.55, 1.35, abs(vBridgeWorldPos.x))) * smoothstep(-4.85, -3.58, vBridgeWorldPos.y) * 0.78;
                          float nearBasinX = 0.50 + 0.50 * (1.0 - smoothstep(-2.45, 0.95, vBridgeWorldPos.x));
                          float courseCatch = (1.0 - pitMortarMask * 0.84) * (0.28 + 0.44 * pitBevelCatch + 0.20 * pitEdgeWear);
                          float copingLip = smoothstep(-3.68, -3.50, vBridgeWorldPos.y) * (1.0 - pitMortarMask * 0.65) * (1.0 - farBrazierSoot * 0.48);
                          float plinthStepEdge = smoothstep(-3.64, -3.51, vBridgeWorldPos.y) * (0.50 + 0.42 * pitBevelCatch) * (1.0 - pitMortarMask * 0.70) * smoothstep(0.95, 1.65, abs(vBridgeWorldPos.x));
                          vec3 pedestalBounce = vec3(0.028, 0.015, 0.006) * courseCatch + vec3(0.062, 0.034, 0.012) * copingLip + vec3(0.085, 0.048, 0.016) * plinthStepEdge;
                          float pedestalMask = clamp(farPedestalZ * underBrazierX * bridgeDeckShadow + nearPedestalZ * nearBasinX * 0.72, 0.0, 1.0);
                          totalEmissiveRadiance += (diffuseColor.rgb * 0.65 + vec3(0.012, 0.007, 0.003)) * pedestalBounce * pedestalDepth * pedestalMask;
                          // Subtle warm pit-haze gradient & shadowed upper masonry relief descending into the abyss (fires-driven, 0 when unlit, Merge 172 polish)
                          float strataDepth = (1.0 - smoothstep(-3.65, -3.50, vBridgeWorldPos.y)) * smoothstep(-5.65, -3.65, vBridgeWorldPos.y);
                          float deepFalloff = strataDepth * strataDepth;
                          float pitHazeY = smoothstep(-5.85, -3.62, vBridgeWorldPos.y) * (1.0 - smoothstep(-3.62, -3.48, vBridgeWorldPos.y));
                          vec3 strataGlow = mix(vec3(0.016, 0.009, 0.004), vec3(0.072, 0.042, 0.020), strataDepth);
                          float subtleStrata = 0.52 + 0.48 * pitStrataBand;
                          float masonryRelief = (1.0 - pitMortarMask * 0.80) + pitBevelCatch * 0.34 + pitEdgeWear * 0.18;
                          float fireDrive = clamp(uBridgeFarFireShare, 0.0, 1.0);
                          totalEmissiveRadiance += diffuseColor.rgb * strataGlow * subtleStrata * masonryRelief * (0.38 * strataDepth + 0.62 * deepFalloff) * bridgeDeckShadow * chasmInterior * (0.48 + 0.52 * farFireWarmth) * fireDrive;
                          // Soft warm-amber to deep-indigo chasm depth mist gradient clinging to the shaft walls below the deck (zero when fires unlit, Merge 174 & 175 polish)
                          float pitZGrad = 0.28 + 0.72 * (1.0 - smoothstep(-63.8, -56.6, vBridgeWorldPos.z));
                          float indigoBand = smoothstep(-7.60, -5.45, vBridgeWorldPos.y) * (1.0 - smoothstep(-4.95, -3.85, vBridgeWorldPos.y));
                          vec3 pitHazeCol = mix(vec3(0.0018, 0.0028, 0.0078), vec3(0.044, 0.023, 0.008), pitHazeY * pitHazeY);
                          totalEmissiveRadiance += pitHazeCol * pitHazeY * pitZGrad * (0.76 + 0.24 * (1.0 - pitMortarMask)) * (0.60 + 0.40 * bridgeDeckShadow) * chasmInterior * fireDrive;
                          totalEmissiveRadiance += vec3(0.0020, 0.0030, 0.0082) * indigoBand * (0.45 + 0.55 * pitZGrad) * chasmInterior * fireDrive;
                        }
                        // Smooth radially graded golden-amber brazier firelight bloom climbing the far wall & flanking sandstone side walls (driven by far fire bowls, 0 when unlit, Merge 173 & 175 polish)
                        vec3 farStone = mix(diffuseColor.rgb, vec3(0.58, 0.49, 0.36), 0.30) * (1.0 - max(texMortarDeep, farUpperMortar) * 0.26);
                        if (uBridgeFarFireShare > 0.001) {
                          vec3 dFar = vec3(abs(vBridgeWorldPos.x) - 2.15, (vBridgeWorldPos.y + 2.35) * 0.62, (vBridgeWorldPos.z + 63.85) * 0.42);
                          float farDist2 = dot(dFar, dFar);
                          float farCore = exp(-farDist2 * 0.38);
                          float farHalo = exp(-farDist2 * 0.10);
                          float farUpPlume = smoothstep(-3.48, -2.55, vBridgeWorldPos.y) * (1.0 - smoothstep(1.05, 3.60, vBridgeWorldPos.y));
                          float farGrad = (farCore * 1.32 + farHalo * 0.76) * farUpPlume * (1.0 - farBrazierSoot * 0.24);
                          vec3 farFireCol = mix(vec3(0.64, 0.35, 0.11), vec3(1.36, 0.78, 0.26), farCore);
                          totalEmissiveRadiance += farStone * farFireCol * farGrad * uBridgeFarFireShare;
                          // Warm golden halo spilling from the far sun-disc doorway onto its surrounding stone wall (0 when unlit)
                          if (vBridgeWorldPos.z < -63.6 && vBridgeWorldPos.y > -2.8 && vBridgeWorldPos.y < 3.4) {
                            vec3 dSun = vec3(vBridgeWorldPos.x * 0.56, (vBridgeWorldPos.y - 0.15) * 0.52, (vBridgeWorldPos.z + 64.95) * 0.85);
                            float sunHalo = exp(-dot(dSun, dSun) * 0.55) * (1.0 - max(texMortarDeep, farUpperMortar) * 0.42);
                            totalEmissiveRadiance += farStone * vec3(0.62, 0.40, 0.13) * sunHalo * uBridgeFarFireShare;
                          }
                          // Warm amber fire-bounce glow along the left oil-gutter wall & upper brink masonry (0 when unlit, Merge 175 polish)
                          if (vBridgeWorldPos.x < -1.45 && vBridgeWorldPos.z > -63.8 && vBridgeWorldPos.z < -55.4 && vBridgeWorldPos.y > -4.15 && vBridgeWorldPos.y < -1.55) {
                            float gutterYd = (vBridgeWorldPos.y + 3.15) * 1.35;
                            float gutterY = exp(-(gutterYd * gutterYd));
                            float gutterZ = smoothstep(-63.8, -61.2, vBridgeWorldPos.z) * (1.0 - smoothstep(-57.0, -55.4, vBridgeWorldPos.z));
                            float gutterX = (1.0 - smoothstep(-2.15, -1.45, vBridgeWorldPos.x));
                            totalEmissiveRadiance += diffuseColor.rgb * vec3(0.28, 0.145, 0.042) * gutterY * gutterZ * gutterX * (1.0 - texMortarDeep * 0.35) * uBridgeFarFireShare;
                          }
                          // Subtle cool-dusty sandstone chamber bounce across upper-mid side walls (fades into cool shadowed foreground corners, preserves deep chasm below y = -3.35)
                          if (sideWallMask > 0.001 && vBridgeWorldPos.y > -3.35) {
                            float dustyWallY = smoothstep(-3.30, -2.10, vBridgeWorldPos.y) * (1.0 - smoothstep(1.20, 3.80, vBridgeWorldPos.y));
                            float dustyWallZ = smoothstep(-64.2, -60.2, vBridgeWorldPos.z) * (1.0 - smoothstep(-58.2, -55.0, vBridgeWorldPos.z));
                            float dustyTone = 0.78 + 0.44 * blockRand;
                            totalEmissiveRadiance += diffuseColor.rgb * vec3(0.11, 0.102, 0.092) * sideWallMask * dustyWallY * dustyWallZ * dustyTone * (1.0 - texMortarDeep * 0.32) * uBridgeFarFireShare;
                          }
                        }
                        // Warm golden-amber brazier bounce across the far threshold stone slab between the twin fire bowls & painted columns (S06)
                        if (vBridgeWorldPos.z < -63.32 && vBridgeWorldPos.z > -65.15 && abs(vBridgeWorldPos.y + 3.52) < 0.22) {
                          float threshY = 1.0 - smoothstep(0.05, 0.22, abs(vBridgeWorldPos.y + 3.52));
                          float threshZ = smoothstep(-65.15, -64.78, vBridgeWorldPos.z) * (1.0 - smoothstep(-63.52, -63.32, vBridgeWorldPos.z));
                          float threshFlank = 0.58 + 0.42 * smoothstep(0.35, 1.95, abs(vBridgeWorldPos.x));
                          float threshDoorFade = 1.0 - (1.0 - smoothstep(-65.12, -64.86, vBridgeWorldPos.z)) * (1.0 - smoothstep(0.55, 0.85, abs(vBridgeWorldPos.x)));
                          float threshGrain = 0.80 + 0.20 * macroPatch;
                          vec3 threshGlow = mix(vec3(0.34, 0.185, 0.046), vec3(0.46, 0.255, 0.066), smoothstep(0.55, 2.05, abs(vBridgeWorldPos.x)));
                          totalEmissiveRadiance += (diffuseColor.rgb * 0.72 + vec3(0.09, 0.062, 0.028)) * threshGlow * threshY * threshZ * threshFlank * threshDoorFade * threshGrain * (1.0 - farBrazierSoot * 0.88);
                        }
                        // Order 495ey: darkest-state cool stone-patterned fill across the Portal 4 sill + 14 cm doorway lip (z in [-66.02, -64.86])
                        if (uBridgeLipUnlitFill > 0.0 && vBridgeWorldPos.z >= -66.02 && vBridgeWorldPos.z <= -64.86 && abs(vBridgeWorldPos.x) <= 0.85 && abs(vBridgeWorldPos.y + 3.52) < 0.22) {
                          float lipY = 1.0 - smoothstep(0.05, 0.22, abs(vBridgeWorldPos.y + 3.52));
                          float lipX = 1.0 - smoothstep(0.58, 0.85, abs(vBridgeWorldPos.x));
                          float lipZFade = 1.0 - smoothstep(-65.00, -64.86, vBridgeWorldPos.z);
                          float sillT = clamp((vBridgeWorldPos.z + 66.00) / 1.05, 0.0, 1.0);
                          float sillZGrade = mix(0.80, 0.18, sillT * sillT * sillT);
                          vec2 sillP = vBridgeWorldPos.xz;
                          float sillMottle = bkNoise2(sillP * 2.4 + vec2(3.1, 1.7)) * 0.55 + bkNoise2(sillP * 6.8 + vec2(7.3, 4.9)) * 0.45;
                          float sillSeamZ = 1.0 - smoothstep(0.0, 0.05, abs(fract(sillP.y * 2.0) - 0.5));
                          float sillSeamX = 1.0 - smoothstep(0.0, 0.05, abs(fract(sillP.x * 1.6 + 0.5) - 0.5));
                          float sillJoint = clamp(max(sillSeamZ, sillSeamX * 0.7), 0.0, 1.0);
                          float lipStonePat = mix(0.62, 1.38, sillMottle) * (1.0 - 0.24 * sillJoint);
                          totalEmissiveRadiance += vec3(0.0055, 0.007, 0.011) * (sillZGrade * lipStonePat * lipY * lipX * lipZFade * uBridgeLipUnlitFill);
                        }
                        // Smooth radially graded near-ledge oil-basin firelight bloom climbing the near side walls & entry archway flanks
                        // Preserve mortar-groove & reverse-wall ashlar block contrast instead of washing out with uniform smoothStone
                        if (vBridgeWorldPos.z > -60.5 && vBridgeWorldPos.y > -3.65 && vBridgeWorldPos.y < 3.15) {
                          vec3 dNear = vec3((vBridgeWorldPos.x + 2.30) * 0.64, (vBridgeWorldPos.y + 2.15) * 0.76, (vBridgeWorldPos.z + 55.25) * 0.62);
                          float nearDist2 = dot(dNear, dNear);
                          float nearCore = exp(-nearDist2 * 0.42);
                          float nearHalo = exp(-nearDist2 * 0.19);
                          float nearUpPlume = smoothstep(-3.65, -2.25, vBridgeWorldPos.y) * (1.0 - smoothstep(0.15, 2.55, vBridgeWorldPos.y));
                          float nearGrad = (nearCore * 0.62 + nearHalo * 0.30) * nearUpPlume * (1.0 - gutterSoot * 0.28);
                          vec3 nearFireCol = mix(vec3(0.38, 0.165, 0.038), vec3(0.66, 0.32, 0.084), nearCore);
                          vec3 nearStone = mix(diffuseColor.rgb, vec3(0.42, 0.33, 0.23), 0.18) * (1.0 - texMortarDeep * 0.54 - pitWear * 0.26);
                          float revRelief = mix(1.0, (1.0 - revMortar * 0.85) * (1.0 - revJambAO * 0.65) * revBlockVar, revWallMask);
                          totalEmissiveRadiance += nearStone * nearFireCol * nearGrad * revRelief;
                          if (revWallMask > 0.001) {
                            totalEmissiveRadiance += vec3(0.055, 0.036, 0.018) * revArris * (1.0 - revJambAO * 0.75) * revWallMask * nearUpPlume;
                          }
                        }
                        `,
                      );
                  };
                  mat.customProgramCacheKey = (): string => 'bridge_bk_sandstone_weather_v34_sidewall_pitting_bounce_falloff';
                  mat.needsUpdate = true;
                  if (Array.isArray(mesh.material)) {
                    const idx = mesh.material.indexOf(rawMat);
                    if (idx >= 0) mesh.material[idx] = mat;
                  } else {
                    mesh.material = mat;
                  }
                }
              });
            }
            // Restore crumbly foreground entry brink slabs (visible in S06).
            // bridge_cobwebs stays hidden until loadBridgeCobwebsAsset binds its RGBA silk map (Ruling 538jb B1).
            const entryBrinkMesh = geom.allMeshes.find((m) => m.name === 'bridge_entry_brink');
            if (entryBrinkMesh) entryBrinkMesh.visible = true;
            return true;
          })
          .catch((err) => {
            console.warn('[bridge.blender] load failed; the unit stays as built in code:', err);
            return false;
          })
          .then(async (shellOk) => {
            if (disposed) return shellOk;
            const farDoorMesh = allMeshes.find(
              (m): m is THREE.Mesh => m.name === 'bridge_far_door_gilded' && (m as THREE.Mesh).isMesh,
            );
            const stoneTarget = geom.allMeshes.find((m) => m.name === 'bridge_oil_basin_gutter');
            const emberTarget = geom.allMeshes.find((m) => m.name === 'bridge_ember_beds');
            const pullChainTarget = geom.allMeshes.find((m) => m.name === 'bridge_pull_chain');
            const ironHardwareTarget = geom.allMeshes.find((m) => m.name === 'bridge_iron_hardware');
            const chainTargets = geom.bladeRigs.map((rig) => rig.chainsMesh);
            const cobwebTarget = geom.allMeshes.find((m) => m.name === 'bridge_cobwebs');
            const entryBrinkTarget = geom.allMeshes.find((m) => m.name === 'bridge_entry_brink');
            const fireBowlTargets = [
              geom.allMeshes.find((m) => m.name === 'bridge_fire_bowls_bronze'),
              geom.allMeshes.find((m) => m.name === 'bridge_fire_bowls_standin'),
            ];
            const farPillarsPaintedTarget = geom.allMeshes.find(
              (m) => m.name === 'bridge_far_pillars_painted',
            );
            // The fire bowls with their flame picture, and the made dust-mote card with its baked map (part
            // bridge.dust-motes, Ruling 538mi item 5). Each is one ask that can be made again: if its files fail,
            // the part made in code stands, still counted as a stand-in, and in live play the files are asked for
            // again quietly (Ruling 538mt, ../pillars/quietReAsk.ts).
            const braziersFlamesOnce = async (): Promise<boolean> => {
              const made = await loadBridgeBraziersFlamesAsset(
                fireBowlTargets,
                geom.flameCores,
                geom.flameOuters,
                materials.fireBowlBronze,
                () => disposed,
              );
              if (made) for (const d of made.disposables) extraDisposables.push(d);
              return made !== null;
            };
            const dustMotesOnce = async (): Promise<boolean> => {
              const made = await loadBridgeDustMotesAsset(geom.dustMotes, () => disposed);
              if (made) for (const d of made.disposables) extraDisposables.push(d);
              return made !== null;
            };
            const [slabs, farDoorGilded, oilBasin, pullChain, ironChains, cobwebs, litAirOk, entryBrink, braziersFlames, farPillarsPainted, dustMotesMade] = await Promise.all([
              loadBridgeSlabsAsset(breakableDeck.planks, materials.bridgeDeck, () => disposed),
              loadBridgeFarDoorGildedAsset(farDoorMesh, materials.hammeredGold, () => disposed),
              loadBridgeOilBasinGutterAsset(
                stoneTarget,
                emberTarget,
                materials.oilGutterStone,
                materials.emberBed,
                () => disposed,
              ),
              loadBridgePullChainAsset(pullChainTarget, materials.forgedIron, () => disposed),
              loadBridgeIronChainsAsset(
                chainTargets,
                materials.forgedIron,
                () => disposed,
                ironHardwareTarget,
              ),
              loadBridgeCobwebsAsset(cobwebTarget, materials.cobweb, () => disposed),
              litAir.loadAsset(),
              loadBridgeEntryBrinkAsset(entryBrinkTarget, materials.entryBrink, () => disposed),
              braziersFlamesOnce(),
              loadBridgeFarPillarsPaintedAsset(
                farPillarsPaintedTarget,
                materials.paintedPillar,
                () => disposed,
              ),
              dustMotesOnce(),
            ]);
            if (slabs) {
              for (const d of slabs.disposables) {
                if (d !== slabs.material) extraDisposables.push(d);
              }
              const baseIntensity = tier === 'rough' ? 0 : 0.34;
              slabs.material.envMapIntensity = baseIntensity * lastFireFactor;
              slabs.material.emissiveIntensity = 0.19 * lastFireFactor;
              bkEnvEntries.push({ mat: slabs.material, baseIntensity });
              builtSlabsMat = slabs.material;
            }
            if (farDoorGilded) {
              for (const d of farDoorGilded.disposables) {
                if (d !== farDoorGilded.material) extraDisposables.push(d);
              }
              const baseIntensity = 1.55;
              farDoorGilded.material.envMapIntensity = baseIntensity * lastFireFactor;
              farDoorGilded.material.emissiveIntensity = 0.14 * lastFireFactor;
              bkEnvEntries.push({ mat: farDoorGilded.material, baseIntensity });
              builtFarDoorMat = farDoorGilded.material;
            }
            if (oilBasin) {
              for (const d of oilBasin.disposables) {
                if (d !== oilBasin.stoneMaterial) extraDisposables.push(d);
              }
              const baseIntensity = 0.28;
              oilBasin.stoneMaterial.envMapIntensity = baseIntensity * lastFireFactor;
              oilBasin.stoneMaterial.emissiveIntensity = 0.035 * lastFireFactor;
              bkEnvEntries.push({ mat: oilBasin.stoneMaterial, baseIntensity });
              builtOilBasinStoneMat = oilBasin.stoneMaterial;
              builtEmberMat = oilBasin.emberMaterial;
            }
            if (pullChain) {
              for (const d of pullChain.disposables) {
                if (d !== pullChain.material) extraDisposables.push(d);
              }
              const baseIntensity = 2.10;
              pullChain.material.envMapIntensity = baseIntensity * lastFireFactor;
              pullChain.material.emissiveIntensity = 0.09 * lastFireFactor;
              bkEnvEntries.push({ mat: pullChain.material, baseIntensity });
              builtPullChainMat = pullChain.material;
            }
            if (ironChains) {
              for (const d of ironChains.disposables) {
                if (d !== ironChains.material) extraDisposables.push(d);
              }
              const baseIntensity = 1.25;
              ironChains.material.envMapIntensity = baseIntensity * lastFireFactor;
              ironChains.material.emissiveIntensity = 0.06 * lastFireFactor;
              bkEnvEntries.push({ mat: ironChains.material, baseIntensity });
            }
            if (cobwebs) {
              for (const d of cobwebs.disposables) extraDisposables.push(d);
              materials.setFireEnvScale(lastFireFactor);
            }
            if (entryBrink) {
              for (const d of entryBrink.disposables) extraDisposables.push(d);
            }
            if (!braziersFlames) quietReAsk(braziersFlamesOnce, () => disposed);
            if (farPillarsPainted) {
              for (const d of farPillarsPainted.disposables) extraDisposables.push(d);
            }
            if (!dustMotesMade) quietReAsk(dustMotesOnce, () => disposed);
            return (
              shellOk ||
              slabs !== null ||
              farDoorGilded !== null ||
              oilBasin !== null ||
              pullChain !== null ||
              ironChains !== null ||
              cobwebs !== null ||
              litAirOk ||
              entryBrink !== null ||
              braziersFlames ||
              farPillarsPainted !== null
            );
          })
      : Promise.resolve(false);

  const smallScorpionsReady: Promise<boolean> = attachRoomSmallScorpions(
    group,
    { unit: BRIDGE_UNIT, areaId: BRIDGE_AREA_ID, specs: BRIDGE_SMALL_SCORPIONS },
    options.smallScorpionAssets === false ? null : (options.smallScorpionAssets ?? defaultBlenderAssetIo()),
    () => !disposed,
    smallScorpionClock,
  ).then((handle) => {
    smallScorpions = handle;
    return handle !== null;
  });

  const dispose = (): void => {
    disposed = true;
    smallScorpions?.dispose();
    smallScorpions = null;
    builtEmberMat = null;
    blender?.undo();
    blender = null;
    bladeAsset?.dispose();
    bladeAsset = null;
    for (const g of extraDisposables) g.dispose();
    extraDisposables.length = 0;
    for (const entry of bkEnvEntries) entry.mat.dispose();
    bkEnvEntries.length = 0;
    litAir.dispose();
    for (const d of geom.disposables) d.dispose();
    materials.dispose();
    envMap.dispose();
    atlas.dispose();
  };

  return {
    blenderReady,
    group,
    blades,
    breakableDeck,
    meshes: allMeshes,
    lights,
    update,
    dispose,
    getBudgetStats: () => budgetStats,
    setFiresLit,
    setSmallScorpionsScattered: (flags) => smallScorpionClock.set(flags),
    getSmallScorpions: () => smallScorpions,
    smallScorpionsReady,
  };
}

export {
  BRIDGE_AREA_ID,
  BRIDGE_BLADES,
  BRIDGE_BOUNDS,
  BRIDGE_BUDGET,
  BRIDGE_DECK_SPEC,
  BRIDGE_DEFAULT_SEED,
  BRIDGE_FIRES,
  BRIDGE_PLANKS,
  BRIDGE_S06_FIRES_LIT,
  BRIDGE_UNIT,
  type BridgeBudgetStats,
  type BridgeTier,
};

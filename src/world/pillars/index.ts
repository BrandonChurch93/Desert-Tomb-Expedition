// Phase 4 builder for Area 4 (The hall of pillars).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { isPartStandIn } from '../../parts/register';
import { buildPillarsGeometry, countGeometryTriangles, makeTransform } from './geometry';
import { createPillarsMaterials } from './materials';
import {
  PILLARS_AREA_ID,
  PILLARS_BOUNDS,
  PILLARS_BUDGET,
  PILLARS_DEFAULT_SEED,
  PILLARS_FAR_DOOR,
  PILLARS_LIGHTING,
  PILLARS_MIRROR_BEAM,
  pillarsFireRaceAlong,
  pillarsFireRaceBurn,
  PILLARS_OPENINGS,
  PILLARS_UNIT,
  type PillarsTier,
  PILLARS_SMALL_SCORPIONS,
} from './spec';
import { attachRoomSmallScorpions, ScatterClock, type RoomSmallScorpionsHandle } from '../smallLife/roomScorpions';
import { createPillarsTextureAtlas } from './textures';
import {
  attachBlenderAsset,
  defaultBlenderAssetIo,
  HALL_PILLARS_ASSET,
  type BlenderAssetIo,
  type LoadedBlenderAsset,
} from '../pillarsTreasury/blenderAssets';
import { loadHallTroughFlamesAsset } from './troughFlamesLoader';
import { HALL_MIRROR_BEAMS_PART_ID, loadHallMirrorBeamsAsset } from './mirrorBeamsLoader';
import { quietReAsk } from './quietReAsk';
import {
  loadSharedBridgeKeyroomStoneMaps,
  type BkSharedStoneMaps,
} from '../bridge_keyroom/loader';

const FLICKER_STREAM = hashString('pillars.oilTrough.flicker');

/**
 * Order 246: strip the three obsolete pre-Portal-1 doorway components baked into `hall_stonework.glb`
 * (`pillars_carved_stonework`) at the Entry Ramp -> Hall of Pillars threshold (`z in [-28.52, -28.00]`):
 *   - legacy threshold sill slab (`|x| <= 2.23`, `y in [-3.50, -3.445]`, `z in [-28.52, -28.00]`, 336 tris)
 *   - legacy left/right inner jamb posts (`|x| in [1.825, 1.935]`, `y in [-3.50, 0.16]`, `z in [-28.39, -28.13]`, 208 tris)
 * These superseded doorway pieces sat inside Portal 1 (`corridors_portals_major`) and caught the pale
 * stonework albedo + `uUnlitCue` emissive lift, reading as bright inner-jamb and sill light-leak seams
 * from both sides. All remaining Hall stonework (oil-trough curbs, column plinths, abaci, far door, oculus)
 * lies strictly at `z <= -28.99` and is untouched.
 */
export function stripObsoleteRampEntryStonework(geometry: THREE.BufferGeometry): number {
  const pos = geometry.getAttribute('position');
  if (!pos || pos.count === 0) return 0;
  const inObsoleteDoorway = (vi: number): boolean => {
    const ax = Math.abs(pos.getX(vi));
    const vy = pos.getY(vi);
    const vz = pos.getZ(vi);
    return ax <= 2.25 && vy >= -3.52 && vy <= 0.25 && vz >= -28.60 && vz <= -27.95;
  };
  const idx = geometry.getIndex();
  if (idx) {
    const src = idx.array;
    const kept: number[] = [];
    let stripped = 0;
    for (let t = 0; t + 2 < src.length; t += 3) {
      const a = src[t];
      const b = src[t + 1];
      const c = src[t + 2];
      if (inObsoleteDoorway(a) && inObsoleteDoorway(b) && inObsoleteDoorway(c)) {
        stripped++;
      } else {
        kept.push(a, b, c);
      }
    }
    if (stripped > 0) {
      const Arr = src instanceof Uint32Array ? Uint32Array : Uint16Array;
      geometry.setIndex(new THREE.BufferAttribute(new Arr(kept), 1));
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }
    return stripped;
  }
  let stripped = 0;
  for (let t = 0; t + 2 < pos.count; t += 3) {
    if (inObsoleteDoorway(t) && inObsoleteDoorway(t + 1) && inObsoleteDoorway(t + 2)) {
      const x = pos.getX(t);
      const y = pos.getY(t);
      const z = pos.getZ(t);
      pos.setXYZ(t + 1, x, y, z);
      pos.setXYZ(t + 2, x, y, z);
      stripped++;
    }
  }
  if (stripped > 0) {
    pos.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
  return stripped;
}

export interface PillarsBuildOptions {
  readonly seed?: number;
  readonly tier?: PillarsTier;
  /** Whether oil troughs, sconces, and braziers start lit (defaults to true for S04; set false for SP5 dark-start). */
  readonly troughsLit?: boolean;
  /** Whether the reflected mirror-to-seal beam and sun seal highlight are active (defaults to true for S04). */
  readonly beamActive?: boolean;
  /** Whether the roof hole uses escape moonlight instead of way-in daylight (defaults to false). */
  readonly escapeNight?: boolean;
  /** Reads for the Blender-built columns, lintels, floor and wall reliefs; false keeps the code-built unit. Default: the browser's own. */
  readonly blenderAssets?: BlenderAssetIo | false;
}

export interface PillarsBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly tier: PillarsTier;
}

/** World Z where the active Pillars far-door leaf collider holds the player while `bridge_keyroom` loads (Ruling 538eu). */
export const PILLARS_FAR_DOOR_HOLD_Z = -52.8;

/**
 * True when the Pillars far-door puzzle wants the leaves open (`farDoorOpenProgress > 0`)
 * but the next section (`bridge_keyroom`) is not yet ready, so the leaf collider holds the
 * player at `PILLARS_FAR_DOOR_HOLD_Z`. Clears to false as soon as the next section is ready
 * and the leaves open.
 */
export function isPillarsFarDoorWaitingForNextSection(
  farDoorOpenProgress: number,
  nextSectionReady: boolean,
): boolean {
  return farDoorOpenProgress > 0 && !nextSectionReady;
}

export interface PillarsUnitResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => PillarsBudgetStats;
  readonly setTroughsLit: (lit: boolean) => void;
  /**
   * How far the trough fire has raced round the hall, 0 to 1 (`pillarsOilFireProgress`); 1 when never set.
   * Each flame, sconce and trough light comes on as the fire reaches it (PILLARS_FIRE_RACE in spec.ts).
   */
  readonly setTroughFireProgress: (progress: number) => void;
  /** What is drawn of the race now: how high each flame stands (0 to 1, in flame-seed order) and each trough light. */
  readonly getTroughFireDrawn: () => { readonly flames: readonly number[]; readonly lights: readonly number[] };
  readonly setBeamActive: (active: boolean) => void;
  /**
   * How many legs of the mirror beam are drawn, 0 to 4, counted from the big near-right mirror (pillarsBeamLegs in
   * spec.ts). Never set: all four with `setBeamActive(true)`, none without, as before.
   */
  readonly setBeamLegs: (legs: number) => void;
  /** The legs of the mirror beam drawn now (0 in the escape night). */
  readonly getBeamLegsDrawn: () => number;
  readonly setFarDoorOpen: (progress: number) => void;
  readonly isFarDoorWaitingForNextSection: () => boolean;
  readonly setFarDoorWaitingForNextSection: (waiting: boolean) => void;
  readonly setMirrorAngle: (index: number, yawRad: number) => void;
  /** Per-mirror turned state (0 unturned, 1 turned) fed to the bronze & mirror face cue shaders. */
  readonly getMirrorsAlignedMask: () => readonly [number, number, number, number];
  readonly setEscapeNight: (isNight: boolean) => void;
  /** One flag per small scorpion of PILLARS_SMALL_SCORPIONS: true once it has run from the light. */
  readonly setSmallScorpionsScattered: (flags: readonly boolean[]) => void;
  /** The drawn small scorpions, or null until their files are read (and in Node, where nothing is read). */
  readonly getSmallScorpions: () => RoomSmallScorpionsHandle | null;
  /** Resolves true once the Blender-built asset stands in the group, false when the code-built unit stays (fallback). */
  readonly blenderReady: Promise<boolean>;
  readonly getBlenderAsset: () => LoadedBlenderAsset | null;
  /** Order 393: meshes first revealed when the oil troughs light or mirror beams activate. */
  readonly getOilLitWarmupTargets?: () => THREE.Object3D[];
}

/**
 * Builds the complete Phase 4 Hall of Pillars unit (Area 4).
 * 100% deterministic from `seed` and `tier`; staging in code (stand-in); well within rough-tier and unit budgets.
 */
export const PILLARS_FAR_DOOR_SURROUND_FALLBACK_NAME = 'pillars_far_door_surround';

/**
 * Removes the code-made far-door surround fallback from the scene once the made
 * `far_door_surround` mesh is mounted (Ruling 538rp / 494sj). The fallback stays
 * in `unit.meshes` so `dispose()` frees it as before.
 */
export function retireFarDoorSurroundFallback(group: THREE.Object3D): THREE.Object3D | null {
  const oldSurr = group.getObjectByName(PILLARS_FAR_DOOR_SURROUND_FALLBACK_NAME);
  if (oldSurr) {
    oldSurr.visible = false;
    oldSurr.removeFromParent();
  }
  return oldSurr ?? null;
}

export function buildPillarsUnit(options: PillarsBuildOptions = {}): PillarsUnitResult {
  const seed = options.seed ?? PILLARS_DEFAULT_SEED;
  const tier: PillarsTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createPillarsTextureAtlas(seed, tier);
  const materials = createPillarsMaterials(atlas);
  const built = buildPillarsGeometry(materials, rng, tier);

  const group = new THREE.Group();
  group.name = `area_${PILLARS_AREA_ID}_${PILLARS_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    unit: PILLARS_UNIT,
    areaId: PILLARS_AREA_ID,
  };

  group.add(built.farDoorLeftPivot, built.farDoorRightPivot);
  for (const pivot of built.mirrorHeadPivots) {
    group.add(pivot);
  }
  for (const m of built.meshes) {
    if (
      m.parent !== built.farDoorLeftPivot &&
      m.parent !== built.farDoorRightPivot &&
      !built.mirrorHeadPivots.includes(m.parent as THREE.Group)
    ) {
      group.add(m);
    }
  }

  // Light 0: Roof hole opening light (`openings` on way in, `night` moonlight in escape)
  const roofLight = new THREE.PointLight(
    PILLARS_LIGHTING.roofShaft.dayColor,
    PILLARS_LIGHTING.roofShaft.dayIntensity,
    PILLARS_LIGHTING.roofShaft.distance,
    PILLARS_LIGHTING.roofShaft.decay,
  );
  roofLight.name = 'pillars_roof_hole_light';
  roofLight.position.set(
    PILLARS_LIGHTING.roofShaft.origin[0],
    PILLARS_LIGHTING.roofShaft.origin[1] - 0.6,
    PILLARS_LIGHTING.roofShaft.origin[2],
  );
  roofLight.userData = {
    isStandIn: true,
    standin: true,
    unit: PILLARS_UNIT,
    areaId: PILLARS_AREA_ID,
    lightGroup: 'openings',
  };
  group.add(roofLight);

  // Lights 1..4: Warm flickering oil-trough lights (`fires.kinds.oilTrough` in config/look.json)
  const troughLights: THREE.PointLight[] = [];
  for (const spec of PILLARS_LIGHTING.troughFireLights) {
    const light = new THREE.PointLight(
      PILLARS_LIGHTING.troughLightColor,
      PILLARS_LIGHTING.troughBaseIntensity,
      PILLARS_LIGHTING.troughDistance,
      PILLARS_LIGHTING.troughDecay,
    );
    light.name = spec.id;
    light.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    light.userData = {
      isStandIn: true,
      standin: true,
      unit: PILLARS_UNIT,
      areaId: PILLARS_AREA_ID,
      lightGroup: 'fires',
    };
    group.add(light);
    troughLights.push(light);
  }

  const lights: THREE.PointLight[] = [roofLight, ...troughLights];

  let isTroughsLit = options.troughsLit ?? true;
  let troughFireProgress = 1;
  const flameAlong = built.flameSeeds.map((f) => pillarsFireRaceAlong(f.x, f.z));
  const lightAlong = PILLARS_LIGHTING.troughFireLights.map((spec) => pillarsFireRaceAlong(spec.pos[0], spec.pos[2]));
  const flameBurn = (i: number): number =>
    isTroughsLit ? pillarsFireRaceBurn(troughFireProgress, flameAlong[i]!) : 0;
  const lightBurn = (i: number): number =>
    isTroughsLit ? pillarsFireRaceBurn(troughFireProgress, lightAlong[i]!) : 0;
  let isBeamActive = options.beamActive ?? true;
  let beamLegs: number | null = null;
  const BEAM_LEGS = PILLARS_MIRROR_BEAM.heads.length;
  // the beam mesh is its four legs one after another, each with the same count of corners (geometry.ts)
  const beamCornersPerLeg = built.mirrorBeamMesh.geometry.getAttribute('position').count / BEAM_LEGS;
  // The beam's own part row from the start: made in code it is counted there as a stand-in (./mirrorBeamsLoader.ts).
  built.mirrorBeamMesh.userData.partId = HALL_MIRROR_BEAMS_PART_ID;
  const beamLegsDrawn = (): number => (isEscapeNight ? 0 : (beamLegs ?? (isBeamActive ? BEAM_LEGS : 0)));
  let isEscapeNight = options.escapeNight ?? false;
  const stoneworkNightUniform = { value: isEscapeNight ? 1.0 : 0.0 };
  let lastTime = 0;
  let farDoorOffset = 0;
  const updateSealLight = (t: number): void => {
    // The beam at the closed door is 0.24 m in radius. Once the two
    // meeting edges move beyond that footprint, no gold intercepts its light.
    const contact = 1 - THREE.MathUtils.smoothstep(farDoorOffset, 0, 0.24);
    materials.sunSealGold.emissiveIntensity = isBeamActive && !isEscapeNight
      ? contact * (3.95 + Math.sin(t * 2.4) * 0.08) : 0;
  };

  const tmpMatrix = new THREE.Matrix4();

  const applyLightingAndEffects = (t: number): void => {
    // Roof shaft: daylight on way in, dim cool moonlit aperture in escape (shaft, pools, motes faded out)
    stoneworkNightUniform.value = isEscapeNight ? 1.0 : 0.0;
    if (isEscapeNight) {
      roofLight.color.setHex(PILLARS_LIGHTING.roofShaft.nightColor);
      roofLight.intensity = PILLARS_LIGHTING.roofShaft.nightIntensity;
      materials.sunShaft.uniforms.uColor.value.setHex(PILLARS_LIGHTING.roofShaft.nightColor);
      materials.sunShaft.uniforms.uOpacity.value = 0.0;
      materials.dustMote.opacity = 0.0;
      built.sunShaftMesh.visible = false;
      built.dustMotesMesh.visible = false;
      materials.ceilingStone.emissiveIntensity = 0.0;
      materials.sunPoolUniform.value = 0.0;
    } else {
      roofLight.color.setHex(PILLARS_LIGHTING.roofShaft.dayColor);
      roofLight.intensity = PILLARS_LIGHTING.roofShaft.dayIntensity;
      materials.sunShaft.uniforms.uColor.value.setHex(0xffdba0);
      materials.sunShaft.uniforms.uOpacity.value = 0.68;
      materials.dustMote.opacity = 0.34;
      built.sunShaftMesh.visible = true;
      built.dustMotesMesh.visible = true;
      materials.ceilingStone.emissiveIntensity = 0.62;
      materials.sunPoolUniform.value = 1.0;
    }

    // Reflected mirror beam, sunlit mirror plates & gold sun seal highlight (only active when daylight is present and beamActive)
    const showBeam = isBeamActive && !isEscapeNight;
    const legsDrawn = beamLegsDrawn();
    built.mirrorBeamMesh.visible = legsDrawn > 0;
    built.mirrorBeamMesh.geometry.setDrawRange(0, legsDrawn * beamCornersPerLeg);
    materials.beamActiveUniform.value = showBeam ? 1.0 : 0.0;
    materials.polishedMirrorBronze.emissive.setHex(showBeam ? 0xfff8e2 : isEscapeNight ? 0x6a7890 : 0xd8a85c);
    materials.polishedMirrorBronze.emissiveIntensity = showBeam ? 2.95 : isEscapeNight ? 0.06 : 0.34;
    materials.farDoorSurround.emissiveIntensity = showBeam ? 1.05 : 0.0;
    updateSealLight(t);

    // Oil trough, sconce, and brazier fires
    built.flameCoreMesh.visible = isTroughsLit;
    built.flameOuterMesh.visible = isTroughsLit;
    materials.patinatedBronze.emissiveIntensity = isTroughsLit ? 0.03 : 0.0;
    const troughGlow = isTroughsLit ? Math.min(1, Math.max(0, troughFireProgress)) : 0.0;
    materials.darkOilBed.emissiveIntensity = 0.58 * troughGlow;
    materials.troughFireGlowUniform.value = troughGlow;
    // Diegetic first-time player cues (strictly 0.0 in the approved SR1 04 lit+beam state and in escape night):
    // 1. Before lighting the oil troughs: lift the dark near foreground and gleam the oil channels & curb lips.
    // 2. After lighting the oil troughs, before the mirror beam hits the Sun Seal: gently glint the 4 bronze mirrors.
    materials.unlitCueUniform.value = !isTroughsLit && !isEscapeNight ? 0.84 + 0.16 * Math.sin(t * 2.2) : 0.0;
    materials.mirrorCueUniform.value = isTroughsLit && !isBeamActive && !isEscapeNight ? 0.78 + 0.22 * Math.sin(t * 2.6) : 0.0;

    for (let i = 0; i < troughLights.length; i++) {
      const light = troughLights[i];
      // This line is as it was before the race was drawn: the race never shows or hides a light, so the count of
      // lights the page draws with (Ruling 500g b, src/scenes/constant-point-lights.test.ts) changes only when the
      // troughs are lit, as before. A light the fire has not reached yet has no strength.
      light.visible = isTroughsLit;
      const burn = lightBurn(i);
      if (burn <= 0) {
        light.intensity = 0;
        continue;
      }
      const n1 = smoothNoise(seed, FLICKER_STREAM, i * 2, t * PILLARS_LIGHTING.primaryFlickerHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM, i * 2 + 1, t * PILLARS_LIGHTING.secondaryFlickerHz);
      const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * PILLARS_LIGHTING.flickerAmplitude;
      light.intensity = PILLARS_LIGHTING.troughBaseIntensity * Math.max(0.65, flicker) * burn;
    }

    materials.flameCore.uniforms.uTime.value = t;
    materials.flameOuter.uniforms.uTime.value = t + 3.7;
    const bakedFlameTime = (built.flameCoreMesh.material as THREE.Material).userData?.uTime as { value: number } | undefined;
    if (bakedFlameTime) bakedFlameTime.value = t;
    materials.sunShaft.uniforms.uTime.value = t;
    materials.mirrorBeam.uniforms.uTime.value = t;

    if (isTroughsLit) {
      for (let i = 0; i < built.flameSeeds.length; i++) {
        const f = built.flameSeeds[i];
        const freq = 0.82 + ((f.phase * 0.3183) % 1.0) * 0.38;
        const wave = Math.sin(t * 9.6 * freq + f.phase) * 0.52 + Math.cos(t * 15.4 * freq + f.phase * 1.7) * 0.48;
        const swayX = Math.sin(t * 6.4 * freq + f.phase) * (f.isTrough ? 0.014 : 0.026);
        const swayZ = Math.cos(t * 5.6 * freq + f.phase * 1.3) * 0.024;
        // The race: a flame the fire has not reached is drawn at no size; it stands up as the fire comes to it.
        // Keep trough flame cards aligned along the oil channel (small yaw jitter) so they never poke through the stone lip (Order 203).
        const burn = flameBurn(i);
        const sy = f.scaleY * (f.isTrough ? 0.76 : 1.0) * (0.78 + wave * 0.34) * burn;
        const sx = f.scaleX * (f.isTrough ? 0.72 : 1.0) * (0.90 + wave * 0.12) * burn;
        const leanX = f.isTrough ? Math.sin(t * 4.5 * freq + f.phase * 1.9) * 0.07 : 0;
        const leanZ = f.isTrough ? Math.cos(t * 5.1 * freq + f.phase * 1.1) * 0.10 : 0;
        const yawCore = f.isTrough ? Math.sin(f.phase * 1.7) * 0.14 : f.phase;
        const yawOuter = f.isTrough ? Math.cos(f.phase * 1.3) * 0.18 : f.phase + 0.55;

        tmpMatrix.copy(makeTransform(f.x + swayX * 0.5, f.y, f.z + swayZ * 0.5, leanX * 0.6, yawCore, leanZ * 0.6, sx * 0.88, sy * 1.05, sx * 0.88));
        built.flameCoreMesh.setMatrixAt(i, tmpMatrix);

        const outerYOff = f.isTrough ? 0.015 : 0.09;
        const outerSx = sx * (f.isTrough ? 1.06 : 1.15);
        const outerSy = sy * (f.isTrough ? 0.98 : 1.12);
        tmpMatrix.copy(makeTransform(f.x + swayX, f.y + outerYOff, f.z + swayZ, leanX, yawOuter, leanZ, outerSx, outerSy, outerSx));
        built.flameOuterMesh.setMatrixAt(i, tmpMatrix);
      }
      built.flameCoreMesh.instanceMatrix.needsUpdate = true;
      built.flameOuterMesh.instanceMatrix.needsUpdate = true;
      // Order 495cu (a): three.js keeps an instanced mesh's bounding sphere from the first draw and sorts see-through
      // meshes by its centre, so the draw order hung on the tick a page happened to draw first. Dropped here, the
      // sphere is worked out again from the places just written (the same is done for the mirrors below).
      built.flameCoreMesh.boundingSphere = null;
      built.flameOuterMesh.boundingSphere = null;
    }

    // Floating dust motes drifting slowly through the sun shaft and firelight (day only)
    if (!isEscapeNight) {
      for (let i = 0; i < built.dustMoteSeeds.length; i++) {
        const m = built.dustMoteSeeds[i];
        const dx = Math.sin(t * m.speed + m.phase) * 0.14;
        const dy = Math.sin(t * m.speed * 0.65 + m.phase * 1.4) * 0.1;
        const dz = Math.cos(t * m.speed * 0.8 + m.phase) * 0.14;
        tmpMatrix.copy(
          makeTransform(m.baseX + dx, m.baseY + dy, m.baseZ + dz, 0, t * 0.25 + m.phase, 0, m.size, m.size, m.size),
        );
        built.dustMotesMesh.setMatrixAt(i, tmpMatrix);
      }
      built.dustMotesMesh.instanceMatrix.needsUpdate = true;
      built.dustMotesMesh.boundingSphere = null; // Order 495cu (a): as for the flames above
    }
  };

  // Small scorpions on the hall floor (walk state table, area 4): the scatter times are kept from the first frame,
  // the mesh comes when its files are read.
  const smallScorpionClock = new ScatterClock(PILLARS_SMALL_SCORPIONS.length);
  let smallScorpions: RoomSmallScorpionsHandle | null = null;

  const update = (t: number): void => {
    lastTime = t;
    applyLightingAndEffects(t);
    smallScorpionClock.tick(t);
    smallScorpions?.update(t);
  };

  // Order 393: pre-populate flame instance matrices at their real trough coordinates once at
  // construction (meshes remain visible=false until isTroughsLit=true) so 4x-MSAA XR pre-warming
  // uploads real InstancedBufferAttribute data and rasterizes fragments inside the Pillars frustum.
  for (let i = 0; i < built.flameSeeds.length; i++) {
    const f = built.flameSeeds[i];
    const sy = f.scaleY * (f.isTrough ? 0.76 : 1.0);
    const sx = f.scaleX * (f.isTrough ? 0.72 : 1.0);
    const yawCore = f.isTrough ? Math.sin(f.phase * 1.7) * 0.14 : f.phase;
    const yawOuter = f.isTrough ? Math.cos(f.phase * 1.3) * 0.18 : f.phase + 0.55;
    tmpMatrix.copy(makeTransform(f.x, f.y, f.z, 0, yawCore, 0, sx * 0.88, sy * 1.05, sx * 0.88));
    built.flameCoreMesh.setMatrixAt(i, tmpMatrix);
    const outerYOff = f.isTrough ? 0.015 : 0.09;
    tmpMatrix.copy(makeTransform(f.x, f.y + outerYOff, f.z, 0, yawOuter, 0, sx * 1.06, sy * 0.98, sx * 1.06));
    built.flameOuterMesh.setMatrixAt(i, tmpMatrix);
  }
  built.flameCoreMesh.instanceMatrix.needsUpdate = true;
  built.flameOuterMesh.instanceMatrix.needsUpdate = true;

  // Initialize deterministic t = 0 state
  update(0);

  let triangles = 0;
  for (const m of built.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    triangles += m instanceof THREE.InstancedMesh ? baseTris * m.count : baseTris;
  }

  const textureBytes = atlas.totalBytes + materials.textureBytes;
  const budgetStats: PillarsBudgetStats = {
    triangles,
    drawCalls: built.meshes.length,
    textureBytes,
    textureMb: Number((textureBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    tier,
  };

  const setTroughsLit = (lit: boolean): void => {
    isTroughsLit = lit;
    applyLightingAndEffects(lastTime);
  };

  const setTroughFireProgress = (progress: number): void => {
    const next = Math.min(1, Math.max(0, progress));
    if (next === troughFireProgress) return;
    troughFireProgress = next;
    applyLightingAndEffects(lastTime);
  };

  const getTroughFireDrawn = (): { readonly flames: readonly number[]; readonly lights: readonly number[] } => ({
    flames: built.flameSeeds.map((_, i) => flameBurn(i)),
    lights: troughLights.map((_, i) => lightBurn(i)),
  });

  const setBeamActive = (active: boolean): void => {
    isBeamActive = active;
    applyLightingAndEffects(lastTime);
  };

  const setBeamLegs = (legs: number): void => {
    const next = Math.max(0, Math.min(BEAM_LEGS, Math.floor(legs)));
    if (next === beamLegs) return;
    beamLegs = next;
    applyLightingAndEffects(lastTime);
  };

  let sealLeftObj = built.farDoorLeftPivot.getObjectByName('pillars_sun_seal_left');
  let sealRightObj = built.farDoorRightPivot.getObjectByName('pillars_sun_seal_right');
  const sealBaseZ = PILLARS_FAR_DOOR.sealCentre[2] - PILLARS_FAR_DOOR.leafLeftCentre[2];

  let farDoorWaitingForNextSection = false;

  const setFarDoorOpen = (progress: number): void => {
    const clamped = Math.max(0, Math.min(1, progress));
    if (clamped >= 0.85) farDoorWaitingForNextSection = false;
    const offset = clamped * PILLARS_FAR_DOOR.slideDistanceM;
    farDoorOffset = offset;
    updateSealLight(lastTime);
    built.farDoorLeftPivot.position.x = PILLARS_FAR_DOOR.leafLeftCentre[0] - offset;
    built.farDoorRightPivot.position.x = PILLARS_FAR_DOOR.leafRightCentre[0] + offset;
    // Tuck retracted seal halves inside the door leaf pocket in both Z (-27 cm) and X (3 cm inward from
    // the inner meeting edge) when open so neither the curved dome nor the flat seam pokes or z-fights
    // on the leaf faces in either stereo eye
    const sealZ = sealBaseZ - 0.27 * clamped;
    const sealHalfX = PILLARS_FAR_DOOR.leafSize[0] * 0.5 - 0.03 * clamped;
    if (sealLeftObj) {
      sealLeftObj.position.x = sealHalfX;
      sealLeftObj.position.z = sealZ;
    }
    if (sealRightObj) {
      sealRightObj.position.x = -sealHalfX;
      sealRightObj.position.z = sealZ;
    }
  };

  const setMirrorAngle = (index: number, yawRad: number): void => {
    if (index >= 0 && index < 4) {
      materials.mirrorAlignedUniform.value.setComponent(index, Math.abs(yawRad) > 1e-4 ? 1.0 : 0.0);
    }
    const pivot = built.mirrorHeadPivots[index];
    if (pivot && pivot.rotation.y !== yawRad) {
      pivot.rotation.y = yawRad;
      const sc = pivot.scale.x;
      pivot.updateMatrix();
      built.mirrorBezelsMesh.setMatrixAt(index, pivot.matrix);
      built.mirrorFacesMesh.setMatrixAt(index, makeTransform(pivot.position.x, pivot.position.y, pivot.position.z, 0, yawRad, 0, sc, sc, 1));
      built.mirrorBezelsMesh.instanceMatrix.needsUpdate = true;
      built.mirrorFacesMesh.instanceMatrix.needsUpdate = true;
      built.mirrorBezelsMesh.boundingBox = null;
      built.mirrorBezelsMesh.boundingSphere = null;
      built.mirrorFacesMesh.boundingBox = null;
      built.mirrorFacesMesh.boundingSphere = null;
    }
  };

  const setEscapeNight = (isNight: boolean): void => {
    isEscapeNight = isNight;
    applyLightingAndEffects(lastTime);
  };


  let blenderAsset: LoadedBlenderAsset | null = null;
  let hallWallsObject: THREE.Object3D | null = null;
  const hallWallsDisposables: Array<{ dispose: () => void }> = [];
  let stoneworkDispose: (() => void) | null = null;
  let disposed = false;
  const blenderIo = options.blenderAssets === false ? null : (options.blenderAssets ?? defaultBlenderAssetIo());

  const useSharedStoneMaps = options.blenderAssets === undefined;
  const loadHallWalls = async (io: BlenderAssetIo | null): Promise<boolean> => {
    if (!io) return false;
    try {
      let wallsGlb: THREE.Object3D;
      let blocksAlbedo: THREE.Texture;
      let blocksNormal: THREE.Texture;
      let blocksOrm: THREE.Texture;
      let slabAlbedo: THREE.Texture;
      let slabNormal: THREE.Texture;
      let slabOrm: THREE.Texture;
      let wallMask: THREE.Texture;
      let ceilMask: THREE.Texture;
      let sharedStone: BkSharedStoneMaps | null = null;

      if (useSharedStoneMaps) {
        [wallsGlb, sharedStone, wallMask, ceilMask] = await Promise.all([
          io.loadGlb('/assets/pillars_treasury/hall_walls.glb'),
          loadSharedBridgeKeyroomStoneMaps(),
          io.loadTexture('/assets/pillars_treasury/hall_walls_soot_mask.png'),
          io.loadTexture('/assets/pillars_treasury/hall_ceiling_mask.png'),
        ]);
        blocksAlbedo = sharedStone.blocks.albedo;
        blocksNormal = sharedStone.blocks.normal;
        blocksOrm = sharedStone.blocks.orm;
        slabAlbedo = sharedStone.slab.albedo;
        slabNormal = sharedStone.slab.normal;
        slabOrm = sharedStone.slab.orm;
      } else {
        [
          wallsGlb,
          blocksAlbedo,
          blocksNormal,
          blocksOrm,
          slabAlbedo,
          slabNormal,
          slabOrm,
          wallMask,
          ceilMask,
        ] = await Promise.all([
          io.loadGlb('/assets/pillars_treasury/hall_walls.glb'),
          io.loadTexture('/assets/bridge_keyroom/blocks_albedo.png'),
          io.loadTexture('/assets/bridge_keyroom/blocks_normal.png'),
          io.loadTexture('/assets/bridge_keyroom/blocks_orm.png'),
          io.loadTexture('/assets/bridge_keyroom/slab_albedo.png'),
          io.loadTexture('/assets/bridge_keyroom/slab_normal.png'),
          io.loadTexture('/assets/bridge_keyroom/slab_orm.png'),
          io.loadTexture('/assets/pillars_treasury/hall_walls_soot_mask.png'),
          io.loadTexture('/assets/pillars_treasury/hall_ceiling_mask.png'),
        ]);
      }

      const ownedTex = sharedStone
        ? [wallMask, ceilMask]
        : [
            blocksAlbedo,
            blocksNormal,
            blocksOrm,
            slabAlbedo,
            slabNormal,
            slabOrm,
            wallMask,
            ceilMask,
          ];
      if (disposed) {
        sharedStone?.release();
        for (const t of ownedTex) t.dispose();
        wallsGlb.traverse((n) => {
          if (n instanceof THREE.Mesh) n.geometry.dispose();
        });
        return false;
      }
      if (!sharedStone) {
        for (const t of [blocksAlbedo, blocksNormal, blocksOrm, slabAlbedo, slabNormal, slabOrm]) {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.flipY = false;
          t.anisotropy = 8;
        }
        blocksAlbedo.colorSpace = THREE.SRGBColorSpace;
        slabAlbedo.colorSpace = THREE.SRGBColorSpace;
        for (const t of [blocksNormal, blocksOrm, slabNormal, slabOrm]) {
          t.colorSpace = THREE.NoColorSpace;
        }
        blocksOrm.channel = 0;
        slabOrm.channel = 0;
      }
      for (const t of [wallMask, ceilMask]) {
        t.wrapS = THREE.ClampToEdgeWrapping;
        t.wrapT = THREE.ClampToEdgeWrapping;
        t.flipY = false;
        t.colorSpace = THREE.NoColorSpace;
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.magFilter = THREE.LinearFilter;
      }

      materials.sandstoneWallRelief.map = blocksAlbedo;
      materials.sandstoneWallRelief.normalMap = blocksNormal;
      materials.sandstoneWallRelief.roughnessMap = blocksOrm;
      materials.sandstoneWallRelief.aoMap = blocksOrm;
      materials.wallMaskUniform.value = wallMask;
      materials.sandstoneWallRelief.needsUpdate = true;

      materials.ceilingStone.map = slabAlbedo;
      materials.ceilingStone.normalMap = slabNormal;
      materials.ceilingStone.roughnessMap = slabOrm;
      materials.ceilingStone.aoMap = slabOrm;
      materials.ceilMaskUniform.value = ceilMask;
      materials.ceilingStone.needsUpdate = true;

      const wallsStandIn = isPartStandIn('pillars.sandstone-block-walls');
      wallsGlb.name = 'pillars_hall_walls_glb';
      wallsGlb.updateMatrixWorld(true);
      const rootInv = new THREE.Matrix4().copy(wallsGlb.matrixWorld).invert();
      const wallMeshes: THREE.Mesh[] = [];
      wallsGlb.traverse((n) => {
        if (!(n instanceof THREE.Mesh)) return;
        hallWallsDisposables.push(n.geometry);
        if (n.name === 'hall_ceiling_stone') {
          n.material = materials.ceilingStone;
          n.userData.surfaceRole = 'ceiling';
          n.userData.partId = 'pillars.sandstone-block-walls';
          n.userData.standIn = wallsStandIn;
          n.castShadow = false;
          n.receiveShadow = false;
        } else {
          n.material = materials.sandstoneWallRelief;
          n.userData.surfaceRole = 'wall';
          n.userData.partId = 'pillars.sandstone-block-walls';
          n.userData.standIn = wallsStandIn;
          n.castShadow = false;
          n.receiveShadow = false;
          wallMeshes.push(n);
        }
      });
      // Order 399: merge static wall meshes sharing `sandstoneWallRelief` into one draw call
      // without changing geometry, UVs, or shading.
      if (wallMeshes.length > 1) {
        const baked: THREE.BufferGeometry[] = [];
        const rel = new THREE.Matrix4();
        let canMerge = true;
        for (const wm of wallMeshes) {
          const g = wm.geometry.clone();
          rel.multiplyMatrices(rootInv, wm.matrixWorld);
          g.applyMatrix4(rel);
          baked.push(g);
        }
        const merged = canMerge ? mergeGeometries(baked, false) : null;
        for (const g of baked) g.dispose();
        if (merged) {
          for (const wm of wallMeshes) wm.parent?.remove(wm);
          const mergedMesh = new THREE.Mesh(merged, materials.sandstoneWallRelief);
          mergedMesh.name = 'hall_walls_merged';
          mergedMesh.userData.surfaceRole = 'wall';
          mergedMesh.userData.partId = 'pillars.sandstone-block-walls';
          mergedMesh.userData.standIn = wallsStandIn;
          mergedMesh.castShadow = false;
          mergedMesh.receiveShadow = false;
          hallWallsDisposables.push(merged);
          wallsGlb.add(mergedMesh);
        }
      }
      if (sharedStone) {
        const releaseStone = sharedStone.release;
        hallWallsDisposables.push({ dispose: releaseStone });
      }
      for (const t of ownedTex) hallWallsDisposables.push(t);
      group.add(wallsGlb);
      hallWallsObject = wallsGlb;
      return true;
    } catch {
      return false;
    }
  };

  const loadHallStonework = async (io: BlenderAssetIo | null): Promise<void> => {
    if (!io || typeof document === 'undefined') return;
    const base = '/assets/pillars_treasury';
    // Ruling 538op: made here, before any file is asked for, so that this material's id is always lower than
    // the id of the pillars' material (which is made when that asset's files arrive). three.js draws opaque
    // meshes in the order of their materials' ids; the stonework and the pillars lie within millimetres of each
    // other in places, so the order of arrival of the files reached pixels. Now the stonework is always first.
    const mat = new THREE.MeshStandardMaterial({
      name: 'hall_stonework_baked_pbr',
      bumpScale: 0.085,
      color: 0xd8dce0,
      roughness: 0.86,
      metalness: 0.03,
      vertexColors: true,
    });
    let matUsed = false;
    try {
      const [sceneObj, albedo, rough, bump] = await Promise.all([
        io.loadGlb(`${base}/hall_stonework.glb`),
        io.loadTexture(`${base}/hall_stonework_albedo.png`),
        io.loadTexture(`${base}/hall_stonework_roughness.png`),
        io.loadTexture(`${base}/hall_stonework_bump.png`),
      ]);
      const maps = [albedo, rough, bump];
      if (disposed) {
        for (const t of maps) t.dispose();
        sceneObj.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) m.geometry?.dispose();
        });
        mat.dispose();
        return;
      }
      albedo.colorSpace = THREE.SRGBColorSpace;
      rough.colorSpace = THREE.NoColorSpace;
      bump.colorSpace = THREE.NoColorSpace;
      for (const t of maps) {
        t.flipY = false;
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.needsUpdate = true;
      }
      materials.carvedSandstone.map = albedo;
      materials.carvedSandstone.roughnessMap = rough;
      materials.carvedSandstone.bumpMap = bump;
      materials.carvedSandstone.bumpScale = 0.045;
      materials.carvedSandstone.needsUpdate = true;
      mat.map = albedo;
      mat.roughnessMap = rough;
      mat.bumpMap = bump;
      matUsed = true;
      // The 192 skylight-disc vertices (y > 5.55) carry baked HDR daylight vertex colors
      // (up to [16.2, 14.8, 12.4]). In escape night (uNightBlend = 1), attenuate those
      // vertices to a dim, cool, moonlit aperture while leaving daytime and y <= 5.55 untouched.
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uNightBlend = stoneworkNightUniform;
        shader.uniforms.uTroughFireGlow = materials.troughFireGlowUniform;
        shader.uniforms.uSunPoolIntensity = materials.sunPoolUniform;
        shader.uniforms.uUnlitCue = materials.unlitCueUniform;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform float uNightBlend;\nvarying float vOculusMask;\nvarying vec3 vStoneWorldPos;\nvarying vec3 vStoneWorldNorm;',
          )
          .replace(
            '#include <worldpos_vertex>',
            '#include <worldpos_vertex>\nvStoneWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvStoneWorldNorm = normalize(mat3(modelMatrix) * objectNormal);',
          )
          .replace(
            '#include <color_vertex>',
            `#include <color_vertex>
            vOculusMask = step(5.55, position.y);
            #if defined( USE_COLOR_ALPHA ) || defined( USE_COLOR )
            if (vOculusMask > 0.5 && uNightBlend > 0.0) {
              vColor.rgb = mix(vColor.rgb, vec3(0.20, 0.28, 0.44), uNightBlend);
            }
            #endif`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform float uNightBlend;\nuniform float uTroughFireGlow;\nuniform float uSunPoolIntensity;\nuniform float uUnlitCue;\nvarying float vOculusMask;\nvarying vec3 vStoneWorldPos;\nvarying vec3 vStoneWorldNorm;',
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            if (vOculusMask > 0.5 && uNightBlend > 0.0) {
              totalEmissiveRadiance += vec3(0.035, 0.060, 0.115) * uNightBlend;
            }
            // Warm torchlight bounce hugging oil-trough stone curbs and column base plinths (strictly zero when unlit)
            if (vOculusMask < 0.5 && uTroughFireGlow > 0.001 && vStoneWorldPos.y < -1.85 && abs(vStoneWorldPos.x) > 1.85) {
              float _sZ = smoothstep(-51.8, -49.8, vStoneWorldPos.z) * (1.0 - smoothstep(-29.0, -27.8, vStoneWorldPos.z));
              float _sGap = (vStoneWorldPos.x > 0.0)
                ? (1.0 - smoothstep(-40.55, -40.05, vStoneWorldPos.z) * (1.0 - smoothstep(-39.45, -38.95, vStoneWorldPos.z)))
                : 1.0;
              vec3 _sn = normalize(vStoneWorldNorm);
              // Top beveled curb ledges + inward/outward faces adjacent to trough flames at x = +-2.55, y = -2.35
              float _topLip = smoothstep(0.35, 0.90, _sn.y) * smoothstep(-3.05, -2.55, vStoneWorldPos.y);
              float _sideGraz = (1.0 - abs(_sn.y)) * smoothstep(-3.38, -2.55, vStoneWorldPos.y) * (1.0 - smoothstep(-2.45, -1.90, vStoneWorldPos.y));
              float _plinthBand = smoothstep(2.70, 3.15, abs(vStoneWorldPos.x)) * smoothstep(-3.45, -2.75, vStoneWorldPos.y);
              float _foreScale = mix(0.58, 1.22, smoothstep(-47.5, -30.5, vStoneWorldPos.z));
              vec3 _stoneBase = max(diffuseColor.rgb, vec3(0.045, 0.036, 0.026));
              float _fireFactor = (_topLip * 0.78 + _sideGraz * 0.42 + _plinthBand * 0.56) * _sZ * _sGap * _foreScale;
              totalEmissiveRadiance += _stoneBase * vec3(1.05, 0.48, 0.11) * _fireFactor * uTroughFireGlow;
            }
            // Subtle deep-aisle atmospheric separation on far plinths & curbs
            if (vOculusMask < 0.5 && uSunPoolIntensity > 0.001 && vStoneWorldPos.z < -41.0) {
              float _stoneDepth = (1.0 - smoothstep(-52.2, -41.0, vStoneWorldPos.z));
              totalEmissiveRadiance += vec3(0.015, 0.020, 0.034) * _stoneDepth * uSunPoolIntensity;
            }
            // Unlit arrival foreground lift & warm curb-lip cue guiding a first-time player to the oil troughs (0 when lit or night)
            if (vOculusMask < 0.5 && uUnlitCue > 0.001 && vStoneWorldPos.y < -1.55) {
              float _nearStone = smoothstep(-40.5, -28.0, vStoneWorldPos.z);
              vec3 _snU = normalize(vStoneWorldNorm);
              float _curbLipCue = smoothstep(0.42, 0.92, _snU.y) * smoothstep(-3.02, -2.56, vStoneWorldPos.y)
                * smoothstep(1.90, 2.35, abs(vStoneWorldPos.x)) * (1.0 - smoothstep(2.75, 3.05, abs(vStoneWorldPos.x)));
              vec3 _stoneBaseU = max(diffuseColor.rgb, vec3(0.048, 0.038, 0.026));
              totalEmissiveRadiance += (_stoneBaseU * vec3(0.36, 0.27, 0.16) * _nearStone
                + vec3(0.46, 0.26, 0.08) * _curbLipCue * (0.45 + 0.55 * _nearStone)) * uUnlitCue;
            }`,
          );
      };
      mat.customProgramCacheKey = () => 'pillars-hall-stonework-v3';
      const geoms: THREE.BufferGeometry[] = [];
      sceneObj.name = 'pillars_carved_stonework_asset';
      sceneObj.traverse((o) => {
        o.userData = {
          ...o.userData,
          unit: PILLARS_UNIT,
          areaId: PILLARS_AREA_ID,
          kind: 'blender-asset',
          partId: 'pillars.carved-stonework',
          standin: false,
          isStandIn: false,
        };
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const origMats = Array.isArray(m.material) ? m.material : [m.material];
        for (const om of origMats) om?.dispose?.();
        m.material = mat;
        m.castShadow = false;
        m.receiveShadow = true;
        stripObsoleteRampEntryStonework(m.geometry);
        geoms.push(m.geometry);
      });
      group.add(sceneObj);
      stoneworkDispose = () => {
        if (materials.carvedSandstone.map === albedo) materials.carvedSandstone.map = null;
        if (materials.carvedSandstone.roughnessMap === rough) materials.carvedSandstone.roughnessMap = null;
        if (materials.carvedSandstone.bumpMap === bump) materials.carvedSandstone.bumpMap = null;
        group.remove(sceneObj);
        for (const g of geoms) g.dispose();
        for (const t of maps) t.dispose();
        mat.dispose();
      };
    } catch {
      if (!matUsed) mat.dispose();
      // Under custom mock-IO unit tests that only serve hall_pillars, leave stonework absent cleanly.
    }
  };

  const extraDisposables: Array<() => void> = [];

  const loadHallFarDoor = async (io: BlenderAssetIo | null): Promise<void> => {
    if (!io) return;
    try {
      const [
        doorGlb,
        surrAlbedo,
        surrEmissive,
        surrBump,
        slabAlbedo,
        slabBump,
        sealAlbedo,
      ] = await Promise.all([
        io.loadGlb('/assets/pillars_treasury/hall_far_door.glb'),
        io.loadTexture('/assets/pillars_treasury/hall_far_door_surround_albedo.png'),
        io.loadTexture('/assets/pillars_treasury/hall_far_door_surround_emissive.png'),
        io.loadTexture('/assets/pillars_treasury/hall_far_door_surround_bump.png'),
        io.loadTexture('/assets/pillars_treasury/hall_far_door_slab_albedo.png'),
        io.loadTexture('/assets/pillars_treasury/hall_far_door_slab_bump.png'),
        io.loadTexture('/assets/pillars_treasury/hall_sun_seal_albedo.png'),
      ]);
      const allTex = [surrAlbedo, surrEmissive, surrBump, slabAlbedo, slabBump, sealAlbedo];
      if (disposed) {
        for (const t of allTex) t.dispose();
        doorGlb.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); });
        return;
      }
      for (const t of [surrAlbedo, surrEmissive, slabAlbedo, sealAlbedo]) {
        t.colorSpace = THREE.SRGBColorSpace;
        t.flipY = false;
      }
      for (const t of [surrBump, slabBump]) {
        t.colorSpace = THREE.NoColorSpace;
        t.flipY = false;
      }
      sealAlbedo.wrapS = sealAlbedo.wrapT = THREE.RepeatWrapping;

      materials.farDoorSurround.map = surrAlbedo;
      materials.farDoorSurround.emissiveMap = surrEmissive;
      materials.farDoorSurround.bumpMap = surrBump;
      materials.farDoorSurround.needsUpdate = true;

      materials.sunSealGold.map = sealAlbedo;
      materials.sunSealGold.emissiveMap = sealAlbedo;
      materials.sunSealGold.needsUpdate = true;

      const slabMat = new THREE.MeshStandardMaterial({
        name: 'pillars_far_door_slab_baked',
        map: slabAlbedo,
        bumpMap: slabBump,
        bumpScale: 0.042,
        roughness: 0.86,
        metalness: 0.02,
      });
      slabMat.onBeforeCompile = (shader) => {
        shader.uniforms.uSunPoolIntensity = materials.sunPoolUniform;
        shader.uniforms.uBeamActive = materials.beamActiveUniform;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vSlabWorldPos;')
          .replace(
            '#include <worldpos_vertex>',
            '#include <worldpos_vertex>\nvSlabWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uSunPoolIntensity;\nuniform float uBeamActive;\nvarying vec3 vSlabWorldPos;')
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            if (uSunPoolIntensity > 0.001) {
              // Dusty warm-sandstone daylight atmospheric lift on the far door leaves (SR1 04; 0 in escape night)
              float _slabVign = mix(0.76, 1.05, smoothstep(-3.4, -0.6, vSlabWorldPos.y)) * (1.0 - smoothstep(1.2, 2.5, vSlabWorldPos.y) * 0.24);
              vec3 _slabBase = max(diffuseColor.rgb, vec3(0.055, 0.046, 0.035));
              totalEmissiveRadiance += (_slabBase * vec3(0.34, 0.28, 0.21) + vec3(0.014, 0.011, 0.008)) * _slabVign * uSunPoolIntensity;
              if (uBeamActive > 0.001) {
                // Warm radial golden solar bloom radiating from the Sun Seal onto the dusty stone door leaves (SR1 04)
                float _rSeal = length(vSlabWorldPos.xy - vec2(0.0, -0.50));
                float _nearGlow = 1.0 / (1.0 + _rSeal * _rSeal * 2.40);
                float _broadGlow = 1.0 / (1.0 + _rSeal * _rSeal * 0.45);
                totalEmissiveRadiance += (vec3(0.42, 0.30, 0.12) * _nearGlow + _slabBase * vec3(0.32, 0.23, 0.11) * _broadGlow) * uBeamActive;
              }
            }`,
          );
      };
      slabMat.customProgramCacheKey = () => 'pillars-far-door-slab-haze-v1';

      const byName = new Map<string, THREE.Mesh>();
      const geoms: THREE.BufferGeometry[] = [];
      doorGlb.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const orig = Array.isArray(m.material) ? m.material : [m.material];
        for (const om of orig) om?.dispose?.();
        geoms.push(m.geometry);
        byName.set(m.name, m);
      });

      const added: Array<{ parent: THREE.Object3D; child: THREE.Object3D }> = [];
      const tagBaked = (m: THREE.Mesh, name: string) => {
        m.name = name;
        m.userData = {
          unit: PILLARS_UNIT,
          areaId: PILLARS_AREA_ID,
          kind: 'blender-asset',
          partId: 'pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame',
          standin: false,
          isStandIn: false,
        };
      };

      const surrMesh = byName.get('far_door_surround');
      if (surrMesh) {
        surrMesh.material = materials.farDoorSurround;
        surrMesh.receiveShadow = true;
        tagBaked(surrMesh, 'pillars_far_door_surround_baked');
        retireFarDoorSurroundFallback(group);
        group.add(surrMesh);
        added.push({ parent: group, child: surrMesh });
      }

      const sealRelY = PILLARS_FAR_DOOR.sealCentre[1] - PILLARS_FAR_DOOR.leafLeftCentre[1];
      const leafL = byName.get('far_door_left_leaf') ?? byName.get('far_door_leaf_left');
      const leafR = byName.get('far_door_right_leaf') ?? byName.get('far_door_leaf_right');
      const sealL = byName.get('sun_seal_left');
      const sealR = byName.get('sun_seal_right');

      if (leafL) {
        leafL.material = slabMat;
        leafL.castShadow = true;
        leafL.receiveShadow = true;
        tagBaked(leafL, 'pillars_far_door_left_leaf_baked');
        built.farDoorLeftPivot.userData.bakedDoorLeafLoaded = true;
        for (const c of built.farDoorLeftPivot.children) {
          if (c.name === 'pillars_far_door_left_leaf' || c.name === 'hero_gilded_tomb_door_pillars_left') c.visible = false;
        }
        built.farDoorLeftPivot.add(leafL);
        added.push({ parent: built.farDoorLeftPivot, child: leafL });
      }
      if (leafR) {
        leafR.material = slabMat;
        leafR.castShadow = true;
        leafR.receiveShadow = true;
        // Mirror on X so the baked sun-seal halo and meeting seam face symmetrically inward at x = 0.
        leafR.scale.set(-1, 1, 1);
        tagBaked(leafR, 'pillars_far_door_right_leaf_baked');
        built.farDoorRightPivot.userData.bakedDoorLeafLoaded = true;
        for (const c of built.farDoorRightPivot.children) {
          if (c.name === 'pillars_far_door_right_leaf' || c.name === 'hero_gilded_tomb_door_pillars_right') c.visible = false;
        }
        built.farDoorRightPivot.add(leafR);
        added.push({ parent: built.farDoorRightPivot, child: leafR });
      }
      const curOpenClamped = Math.max(0, Math.min(1, farDoorOffset / PILLARS_FAR_DOOR.slideDistanceM));
      const curSealZ = sealBaseZ - 0.27 * curOpenClamped;
      const curSealHalfX = PILLARS_FAR_DOOR.leafSize[0] * 0.5 - 0.03 * curOpenClamped;
      if (sealL) {
        sealL.material = materials.sunSealGold;
        tagBaked(sealL, 'pillars_sun_seal_left_baked');
        sealL.position.set(curSealHalfX, sealRelY, curSealZ);
        const oldSL = built.farDoorLeftPivot.getObjectByName('pillars_sun_seal_left');
        if (oldSL) oldSL.visible = false;
        built.farDoorLeftPivot.add(sealL);
        sealLeftObj = sealL;
        added.push({ parent: built.farDoorLeftPivot, child: sealL });
      }
      if (sealR) {
        sealR.material = materials.sunSealGold;
        tagBaked(sealR, 'pillars_sun_seal_right_baked');
        sealR.position.set(-curSealHalfX, sealRelY, curSealZ);
        const oldSR = built.farDoorRightPivot.getObjectByName('pillars_sun_seal_right');
        if (oldSR) oldSR.visible = false;
        built.farDoorRightPivot.add(sealR);
        sealRightObj = sealR;
        added.push({ parent: built.farDoorRightPivot, child: sealR });
      }

      extraDisposables.push(() => {
        for (const { parent, child } of added) parent.remove(child);
        for (const g of geoms) g.dispose();
        for (const t of allTex) t.dispose();
        slabMat.dispose();
      });
    } catch {
      // Under custom mock-IO unit tests that only serve hall_pillars, leave code fallback intact.
    }
  };

  const loadHallMirrorsProps = async (io: BlenderAssetIo | null): Promise<void> => {
    if (!io) return;
    try {
      const [
        propsGlb,
        bzAlbedo,
        bzRough,
        bzBump,
        faceAlbedo,
        faceEmissive,
        ironAlbedo,
        ironRough,
        ironBump,
      ] = await Promise.all([
        io.loadGlb('/assets/pillars_treasury/hall_mirrors_props.glb'),
        io.loadTexture('/assets/pillars_treasury/hall_bronze_albedo.png'),
        io.loadTexture('/assets/pillars_treasury/hall_bronze_roughness.png'),
        io.loadTexture('/assets/pillars_treasury/hall_bronze_bump.png'),
        io.loadTexture('/assets/pillars_treasury/hall_mirror_face_albedo.png'),
        io.loadTexture('/assets/pillars_treasury/hall_mirror_face_emissive.png'),
        io.loadTexture('/assets/bridge_keyroom/bridge_iron_chains_albedo.webp'),
        io.loadTexture('/assets/bridge_keyroom/bridge_iron_chains_roughness.webp'),
        io.loadTexture('/assets/bridge_keyroom/bridge_iron_chains_bump.webp'),
      ]);
      const allTex = [bzAlbedo, bzRough, bzBump, faceAlbedo, faceEmissive, ironAlbedo, ironRough, ironBump];
      if (disposed) {
        for (const t of allTex) t.dispose();
        propsGlb.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); });
        return;
      }
      for (const t of [bzAlbedo, bzRough, bzBump, ironAlbedo, ironRough, ironBump]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(2, 2);
        t.flipY = false;
      }
      bzAlbedo.colorSpace = THREE.SRGBColorSpace;
      bzRough.colorSpace = THREE.NoColorSpace;
      bzBump.colorSpace = THREE.NoColorSpace;
      ironAlbedo.colorSpace = THREE.SRGBColorSpace;
      ironRough.colorSpace = THREE.NoColorSpace;
      ironBump.colorSpace = THREE.NoColorSpace;
      for (const t of [faceAlbedo, faceEmissive]) {
        t.colorSpace = THREE.SRGBColorSpace;
        t.flipY = false;
      }

      materials.patinatedBronze.map = bzAlbedo;
      materials.patinatedBronze.roughnessMap = bzRough;
      materials.patinatedBronze.bumpMap = bzBump;
      materials.patinatedBronze.needsUpdate = true;

      materials.polishedMirrorBronze.map = faceAlbedo;
      materials.polishedMirrorBronze.emissiveMap = faceEmissive;
      materials.polishedMirrorBronze.needsUpdate = true;

      materials.forgedIron.color.setHex(0xb8aea2);
      materials.forgedIron.map = ironAlbedo;
      materials.forgedIron.roughnessMap = ironRough;
      materials.forgedIron.roughness = 0.88;
      materials.forgedIron.bumpMap = ironBump;
      materials.forgedIron.bumpScale = 0.035;
      materials.forgedIron.needsUpdate = true;

      const byName = new Map<string, THREE.Mesh>();
      const geoms: THREE.BufferGeometry[] = [];
      propsGlb.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const orig = Array.isArray(m.material) ? m.material : [m.material];
        for (const om of orig) om?.dispose?.();
        geoms.push(m.geometry);
        byName.set(m.name, m);
      });

      const bezelSrc = byName.get('mirror_bezel_unit');
      if (bezelSrc) {
        built.mirrorBezelsMesh.geometry = bezelSrc.geometry;
        built.mirrorBezelsMesh.userData = {
          ...built.mirrorBezelsMesh.userData,
          partId: 'pillars.bronze-mirrors-on-stands',
          standin: false,
          isStandIn: false,
        };
      }
      const faceSrc = byName.get('mirror_face_unit');
      if (faceSrc) {
        built.mirrorFacesMesh.geometry = faceSrc.geometry;
        built.mirrorFacesMesh.userData = {
          ...built.mirrorFacesMesh.userData,
          partId: 'pillars.bronze-mirrors-on-stands',
          standin: false,
          isStandIn: false,
        };
      }

      const added: THREE.Object3D[] = [];
      const stands = byName.get('mirror_stands_and_sconce_cups');
      if (stands) {
        stands.name = 'pillars_bronze_stands_baked';
        stands.material = materials.patinatedBronze;
        stands.userData = {
          unit: PILLARS_UNIT, areaId: PILLARS_AREA_ID, kind: 'blender-asset',
          partId: 'pillars.bronze-mirrors-on-stands', standin: false, isStandIn: false,
        };
        const oldStands = group.getObjectByName('pillars_bronze_stands_and_braziers');
        if (oldStands) oldStands.visible = false;
        group.add(stands);
        added.push(stands);
      }
      const sconces = byName.get('iron_sconces');
      if (sconces) {
        sconces.name = 'pillars_iron_sconces_baked';
        sconces.material = materials.forgedIron;
        sconces.userData = {
          unit: PILLARS_UNIT, areaId: PILLARS_AREA_ID, kind: 'blender-asset',
          partId: 'pillars.bronze-mirrors-on-stands', standin: false, isStandIn: false,
        };
        const oldIron = group.getObjectByName('pillars_iron_sconces');
        if (oldIron) oldIron.visible = false;
        group.add(sconces);
        added.push(sconces);
      }

      extraDisposables.push(() => {
        if (materials.forgedIron.map === ironAlbedo) materials.forgedIron.map = null;
        if (materials.forgedIron.roughnessMap === ironRough) materials.forgedIron.roughnessMap = null;
        if (materials.forgedIron.bumpMap === ironBump) materials.forgedIron.bumpMap = null;
        for (const c of added) group.remove(c);
        for (const g of geoms) g.dispose();
        for (const t of allTex) t.dispose();
      });
    } catch {
      // Leave code fallback intact under custom mock-IO tests.
    }
  };

  const loadHallOilBeds = async (io: BlenderAssetIo | null): Promise<void> => {
    if (!io) return;
    try {
      const [oilGlb, oilEmissive, oilRough] = await Promise.all([
        io.loadGlb('/assets/pillars_treasury/hall_oil_beds.glb'),
        io.loadTexture('/assets/pillars_treasury/hall_oil_bed_emissive.png'),
        io.loadTexture('/assets/pillars_treasury/hall_oil_bed_roughness.png'),
      ]);
      const allTex = [oilEmissive, oilRough];
      if (disposed) {
        for (const t of allTex) t.dispose();
        oilGlb.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); });
        return;
      }
      oilEmissive.colorSpace = THREE.SRGBColorSpace;
      oilEmissive.flipY = false;
      oilRough.colorSpace = THREE.NoColorSpace;
      oilRough.flipY = false;

      materials.darkOilBed.emissiveMap = oilEmissive;
      materials.darkOilBed.roughnessMap = oilRough;
      materials.darkOilBed.needsUpdate = true;

      const byName = new Map<string, THREE.Mesh>();
      const geoms: THREE.BufferGeometry[] = [];
      oilGlb.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const orig = Array.isArray(m.material) ? m.material : [m.material];
        for (const om of orig) om?.dispose?.();
        geoms.push(m.geometry);
        byName.set(m.name, m);
      });

      const added: THREE.Object3D[] = [];
      const oilMesh = byName.get('oil_beds');
      if (oilMesh) {
        oilMesh.name = 'pillars_oil_beds_baked';
        oilMesh.material = materials.darkOilBed;
        oilMesh.userData = {
          unit: PILLARS_UNIT, areaId: PILLARS_AREA_ID, kind: 'blender-asset',
          partId: 'pillars.oil-troughs', standin: false, isStandIn: false,
        };
        const oldOil = group.getObjectByName('pillars_oil_beds');
        if (oldOil) oldOil.visible = false;
        group.add(oilMesh);
        added.push(oilMesh);
      }
      const sandMesh = byName.get('sand_drifts');
      if (sandMesh) {
        sandMesh.name = 'pillars_sand_drifts_baked';
        sandMesh.material = materials.sandDrift;
        sandMesh.userData = {
          unit: PILLARS_UNIT, areaId: PILLARS_AREA_ID, kind: 'blender-asset',
          partId: 'pillars.oil-troughs', standin: false, isStandIn: false,
        };
        const oldSand = group.getObjectByName('pillars_sand_drifts');
        if (oldSand) oldSand.visible = false;
        group.add(sandMesh);
        added.push(sandMesh);
      }
      const debrisSrc = byName.get('floor_debris_unit');
      const oldDebris = group.getObjectByName('pillars_floor_debris') as THREE.InstancedMesh | undefined;
      if (debrisSrc && oldDebris && oldDebris.isInstancedMesh) {
        oldDebris.geometry = debrisSrc.geometry;
        oldDebris.userData = { ...oldDebris.userData, standin: false, isStandIn: false };
      }

      extraDisposables.push(() => {
        for (const c of added) group.remove(c);
        for (const g of geoms) g.dispose();
        for (const t of allTex) t.dispose();
      });
    } catch {
      // Leave code fallback intact under custom mock-IO tests.
    }
  };

  const loadHallSunShaft = async (io: BlenderAssetIo | null): Promise<void> => {
    if (!io) return;
    try {
      const [shaftGlb, shaftAlpha, dustAtlas] = await Promise.all([
        io.loadGlb('/assets/pillars_treasury/hall_sun_shaft.glb'),
        io.loadTexture('/assets/pillars_treasury/hall_sun_shaft_alpha.png'),
        io.loadTexture('/assets/pillars_treasury/hall_sun_dust_atlas.png'),
      ]);
      const allTex = [shaftAlpha, dustAtlas];
      if (disposed) {
        for (const t of allTex) t.dispose();
        shaftGlb.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); });
        return;
      }
      shaftAlpha.wrapS = THREE.RepeatWrapping;
      shaftAlpha.wrapT = THREE.ClampToEdgeWrapping;
      shaftAlpha.colorSpace = THREE.NoColorSpace;
      shaftAlpha.flipY = false;
      shaftAlpha.needsUpdate = true;

      dustAtlas.wrapS = dustAtlas.wrapT = THREE.ClampToEdgeWrapping;
      dustAtlas.colorSpace = THREE.SRGBColorSpace;
      dustAtlas.flipY = false;
      dustAtlas.needsUpdate = true;

      materials.sunShaft.uniforms.uAlphaMap.value = shaftAlpha;
      materials.sunShaft.uniforms.uHasAlphaMap.value = 1.0;
      materials.dustMote.map = dustAtlas;
      materials.dustMote.needsUpdate = true;

      const byName = new Map<string, THREE.Mesh>();
      const geoms: THREE.BufferGeometry[] = [];
      shaftGlb.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh) return;
        const m = o as THREE.Mesh;
        const orig = Array.isArray(m.material) ? m.material : [m.material];
        for (const om of orig) om?.dispose?.();
        geoms.push(m.geometry);
        byName.set(m.name, m);
      });

      const shaftMesh = byName.get('sun_shaft_cone');
      if (shaftMesh) {
        built.sunShaftMesh.geometry = shaftMesh.geometry;
        built.sunShaftMesh.userData = {
          ...built.sunShaftMesh.userData,
          kind: 'blender-asset',
          partId: 'pillars.hole-in-the-roof-with-its-sun-shaft',
          standin: false,
          isStandIn: false,
        };
      }

      const moteSrc = byName.get('dust_mote_unit');
      if (moteSrc && built.dustMotesMesh.isInstancedMesh) {
        built.dustMotesMesh.geometry = moteSrc.geometry;
        built.dustMotesMesh.userData = {
          ...built.dustMotesMesh.userData,
          kind: 'blender-asset',
          partId: 'pillars.hole-in-the-roof-with-its-sun-shaft',
          standin: false,
          isStandIn: false,
        };
      }

      extraDisposables.push(() => {
        materials.sunShaft.uniforms.uAlphaMap.value = null;
        materials.sunShaft.uniforms.uHasAlphaMap.value = 0.0;
        materials.dustMote.map = null;
        for (const g of geoms) g.dispose();
        for (const t of allTex) t.dispose();
      });
    } catch {
      // Leave code fallback intact under custom mock-IO tests.
    }
  };

  const loadHallSurfaceMaps = async (io: BlenderAssetIo | null): Promise<void> => {
    if (!io) return;
    try {
      const [sandDriftMap, cobwebMap] = await Promise.all([
        io.loadTexture('/assets/pillars_treasury/hall_sand_drift_albedo.png'),
        io.loadTexture('/assets/pillars_treasury/hall_cobweb_albedo.png'),
      ]);
      const allTex = [sandDriftMap, cobwebMap];
      if (disposed) {
        for (const t of allTex) t.dispose();
        return;
      }
      for (const tex of allTex) {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.flipY = true;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = !(tex as THREE.CompressedTexture).isCompressedTexture;
        tex.needsUpdate = true;
      }
      materials.sandDrift.map = sandDriftMap;
      materials.sandDrift.opacity = 1.0;
      materials.sandDrift.needsUpdate = true;
      materials.cobweb.map = cobwebMap;
      materials.cobweb.opacity = 0.68;
      materials.cobweb.needsUpdate = true;

      extraDisposables.push(() => {
        materials.sandDrift.map = null;
        materials.cobweb.map = null;
        for (const t of allTex) t.dispose();
      });
    } catch {
      // Leave transparent placeholder intact under custom mock-IO tests.
    }
  };

  // The trough flames, the Blade Bridge way (Ruling 538mj item 3): the baked flame picture takes the place of the
  // two code-drawn plume materials. A failed read leaves the code-drawn flames, still flagged as stand-ins.
  const loadHallTroughFlames = async (io: BlenderAssetIo | null): Promise<void> => {
    if (!io) return;
    const once = async (): Promise<boolean> => {
      const loaded = await loadHallTroughFlamesAsset(
        built.flameCoreMesh,
        built.flameOuterMesh,
        (url) => io.loadTexture(url),
        () => disposed,
      );
      if (loaded) extraDisposables.push(loaded.dispose);
      return loaded !== null;
    };
    if (!(await once())) quietReAsk(once, () => disposed); // Ruling 538mt: asked again quietly in live play
  };

  // The beams between the mirrors as a made mesh and a baked map (part pillars.mirror-beams, Ruling 538mi).
  // A failed read leaves the legs made in code, still flagged as a stand-in.
  const loadHallMirrorBeams = async (io: BlenderAssetIo | null): Promise<void> => {
    if (!io) return;
    const once = async (): Promise<boolean> => {
      const loaded = await loadHallMirrorBeamsAsset(built.mirrorBeamMesh, materials.mirrorBeam, io, () => disposed);
      if (loaded) extraDisposables.push(loaded.dispose);
      return loaded !== null;
    };
    if (!(await once())) quietReAsk(once, () => disposed);
  };

  const blenderReady = Promise.all([
    attachBlenderAsset(group, HALL_PILLARS_ASSET, blenderIo).then((asset) => {
      if (asset && disposed) {
        asset.dispose();
        blenderAsset = null;
        return false;
      }
      if (asset) {
        // Warm curb fire-trough glow/bounce onto the lower foreground gilded pillar shafts
        // in the lit/showcase state (strictly gated by troughFireGlowUniform so unlit walk states stay dark).
        const prevOnBeforeCompile = asset.material.onBeforeCompile;
        asset.material.onBeforeCompile = (shader, renderer) => {
          prevOnBeforeCompile?.call(asset.material, shader, renderer);
          shader.uniforms.uTroughFireGlow = materials.troughFireGlowUniform;
          shader.uniforms.uSunPoolIntensity = materials.sunPoolUniform;
          shader.uniforms.uUnlitCue = materials.unlitCueUniform;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vHpWorldPos;\nvarying vec3 vHpWorldNorm;')
            .replace(
              '#include <worldpos_vertex>',
              '#include <worldpos_vertex>\nvHpWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvHpWorldNorm = normalize(mat3(modelMatrix) * objectNormal);',
            );
          shader.fragmentShader = shader.fragmentShader
            .replace(
              '#include <common>',
              '#include <common>\nuniform float uTroughFireGlow;\nuniform float uSunPoolIntensity;\nuniform float uUnlitCue;\nvarying vec3 vHpWorldPos;\nvarying vec3 vHpWorldNorm;',
            )
            .replace(
              '#include <color_fragment>',
              `#include <color_fragment>
              // Column shaft & lotus-capital carving relief contrast (deepen dark carved grooves & crisp hammered-gold ridges; SR1 04)
              if (abs(vHpWorldPos.x) > 2.4 && vHpWorldPos.y > -3.30) {
                float _lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
                float _carveZone = max(smoothstep(1.65, 2.55, vHpWorldPos.y), 1.0 - smoothstep(-0.35, 0.85, vHpWorldPos.y));
                float _grooveContrast = mix(0.74, 1.10, smoothstep(0.05, 0.34, _lum));
                diffuseColor.rgb *= mix(1.0, _grooveContrast, _carveZone * 0.78);
              }
              // Subtle warm-amber to deep-indigo atmospheric depth gradient along high lotus capitals down the colonnade
              if (uSunPoolIntensity > 0.001 && abs(vHpWorldPos.x) > 2.4 && vHpWorldPos.y > 1.85) {
                float _capH = smoothstep(1.85, 4.45, vHpWorldPos.y);
                float _capDepth = (1.0 - smoothstep(-50.5, -34.5, vHpWorldPos.z));
                diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.64, 0.70, 0.96), _capH * _capDepth * 0.48 * uSunPoolIntensity);
              }`,
            )
            .replace(
              '#include <emissivemap_fragment>',
              `#include <emissivemap_fragment>
              if (uSunPoolIntensity > 0.001 && abs(vHpWorldPos.x) > 2.4 && vHpWorldPos.y > -3.20) {
                // Crisp hammered-gold ridge specular catchlight from oculus on column shafts & lotus capitals
                vec3 _cn = normalize(vHpWorldNorm);
                vec3 _cv = normalize(cameraPosition - vHpWorldPos);
                vec3 _ocDir = normalize(vec3(-0.32, 0.76, -0.56));
                float _ridgeSpec = pow(clamp(dot(_cn, normalize(_cv + _ocDir)), 0.0, 1.0), 18.0);
                float _goldRidge = smoothstep(1.18, 1.54, diffuseColor.r / max(diffuseColor.b, 0.015)) * smoothstep(0.08, 0.22, diffuseColor.g);
                float _foreCarve = mix(0.45, 1.0, smoothstep(-47.0, -31.5, vHpWorldPos.z));
                totalEmissiveRadiance += diffuseColor.rgb * vec3(0.52, 0.38, 0.14) * _ridgeSpec * _goldRidge * _foreCarve * uSunPoolIntensity;
                // Deep-aisle atmospheric separation on far colonnade shafts
                if (vHpWorldPos.z < -39.5) {
                  float _farColSep = (1.0 - smoothstep(-51.5, -39.5, vHpWorldPos.z));
                  float _notHighCap = 1.0 - smoothstep(1.85, 4.0, vHpWorldPos.y) * 0.55;
                  totalEmissiveRadiance += vec3(0.018, 0.022, 0.038) * _farColSep * _notHighCap * uSunPoolIntensity;
                }
              }
              if (uSunPoolIntensity > 0.001 && abs(vHpWorldPos.x) > 2.4 && vHpWorldPos.y > 1.85) {
                float _capH = smoothstep(1.85, 4.45, vHpWorldPos.y);
                float _capDepth = (1.0 - smoothstep(-50.5, -34.5, vHpWorldPos.z));
                vec3 _capAtmo = mix(vec3(0.028, 0.018, 0.005), vec3(0.022, 0.034, 0.074), _capDepth);
                totalEmissiveRadiance += _capAtmo * _capH * (0.35 + 0.65 * _capDepth) * uSunPoolIntensity;
              }
              if (uTroughFireGlow > 0.001 && abs(vHpWorldPos.x) > 2.65 && vHpWorldPos.y > -3.32 && vHpWorldPos.y < 0.75) {
                float _shaftMask = smoothstep(2.65, 3.05, abs(vHpWorldPos.x));
                float _curbH = smoothstep(-3.32, -2.50, vHpWorldPos.y) * (1.0 - smoothstep(-2.05, 0.65, vHpWorldPos.y));
                float _lowBand = smoothstep(-3.30, -2.50, vHpWorldPos.y) * (1.0 - smoothstep(-2.15, -0.35, vHpWorldPos.y));
                float _foreBoost = mix(0.58, 1.26, smoothstep(-46.0, -30.5, vHpWorldPos.z));
                vec3 _n = normalize(vHpWorldNorm);
                vec3 _vDir = normalize(cameraPosition - vHpWorldPos);
                // Trough flames sit inward at x = +-2.55, y = -2.35; keep cylindrical chiaroscuro on the far side of each column
                vec3 _toTrough = normalize(vec3(-sign(vHpWorldPos.x) * 0.88, -0.44, 0.16));
                float _fireDot = clamp(dot(_n, _toTrough), 0.0, 1.0);
                float _fireWrap = pow(_fireDot, 1.25) * 0.86 + 0.14;
                float _fireGrazing = pow(1.0 - clamp(abs(dot(_n, _vDir)), 0.0, 1.0), 1.85) * 0.28 * _fireDot;
                float _goldMask = smoothstep(1.18, 1.54, diffuseColor.r / max(diffuseColor.b, 0.015)) * smoothstep(0.08, 0.22, diffuseColor.g);
                vec3 _shaftBase = max(diffuseColor.rgb, vec3(0.042, 0.030, 0.015));
                vec3 _goldFire = vec3(0.92, 0.46, 0.10) * (_curbH * (_fireWrap + _fireGrazing)) * _goldMask;
                vec3 _reliefFire = vec3(0.68, 0.30, 0.07) * (_lowBand * _fireWrap) * (1.0 - _goldMask * 0.60);
                totalEmissiveRadiance += _shaftBase * (_goldFire + _reliefFire) * _shaftMask * _foreBoost * uTroughFireGlow;
              }
              if (uSunPoolIntensity > 0.001 && abs(vHpWorldPos.x) > 2.55 && vHpWorldPos.y > -1.45 && vHpWorldPos.y < 3.05) {
                // Luminous hammered-gold vertical mid-shaft specular sheen catching overhead oculus daylight (SR1 04; 0 in escape night)
                float _midGoldBand = smoothstep(-1.45, -0.35, vHpWorldPos.y) * (1.0 - smoothstep(2.10, 3.05, vHpWorldPos.y));
                float _goldMaskS = smoothstep(1.16, 1.52, diffuseColor.r / max(diffuseColor.b, 0.015)) * smoothstep(0.08, 0.22, diffuseColor.g);
                vec3 _nS = normalize(vHpWorldNorm);
                vec3 _vDirS = normalize(cameraPosition - vHpWorldPos);
                vec3 _sunKeyDir = normalize(vec3(-sign(vHpWorldPos.x) * 0.62, 0.56, 0.55));
                vec3 _halfGold = normalize(_vDirS + _sunKeyDir);
                float _goldSpec = pow(clamp(dot(_nS, _halfGold), 0.0, 1.0), 18.0) * 0.72;
                float _goldBroad = pow(clamp(dot(_nS, _sunKeyDir), 0.0, 1.0), 2.4) * 0.13;
                float _foreGold = mix(0.55, 1.10, smoothstep(-47.0, -31.0, vHpWorldPos.z));
                totalEmissiveRadiance += diffuseColor.rgb * vec3(1.00, 0.74, 0.26)
                  * (_goldSpec + _goldBroad) * _midGoldBand * _goldMaskS * _foreGold * uSunPoolIntensity;
              }
              if (uUnlitCue > 0.001 && abs(vHpWorldPos.x) > 2.45) {
                // Unlit arrival foreground lift so near columns stay readable instead of dark silhouettes (0 when lit or night)
                float _nearCol = smoothstep(-40.5, -28.5, vHpWorldPos.z);
                vec3 _nU = normalize(vHpWorldNorm);
                float _aisleFacing = clamp(dot(_nU, normalize(vec3(-sign(vHpWorldPos.x) * 0.78, 0.25, 0.58))), 0.0, 1.0) * 0.75 + 0.25;
                totalEmissiveRadiance += max(diffuseColor.rgb, vec3(0.045, 0.036, 0.022)) * vec3(0.42, 0.32, 0.18) * _nearCol * _aisleFacing * uUnlitCue;
              }`,
            );
        };
        asset.material.customProgramCacheKey = () => 'pillars-glb-trough-fire-bounce-v5';
        asset.material.needsUpdate = true;
      }
      blenderAsset = asset;
      return blenderAsset !== null;
    }),
    loadHallWalls(blenderIo),
    loadHallStonework(blenderIo),
    loadHallFarDoor(blenderIo),
    loadHallMirrorsProps(blenderIo),
    loadHallOilBeds(blenderIo),
    loadHallSunShaft(blenderIo),
    loadHallSurfaceMaps(blenderIo),
    loadHallTroughFlames(blenderIo),
    loadHallMirrorBeams(blenderIo),
    attachRoomSmallScorpions(
      group,
      { unit: PILLARS_UNIT, areaId: PILLARS_AREA_ID, specs: PILLARS_SMALL_SCORPIONS },
      blenderIo,
      () => !disposed,
      smallScorpionClock,
    ).then((handle) => {
      smallScorpions = handle;
      return handle !== null;
    }),
  ]).then(([pillarsOk]) => pillarsOk);

  const dispose = (): void => {
    disposed = true;
    smallScorpions?.dispose();
    smallScorpions = null;
    for (const fn of extraDisposables) fn();
    extraDisposables.length = 0;
    stoneworkDispose?.();
    stoneworkDispose = null;
    blenderAsset?.dispose();
    blenderAsset = null;
    if (hallWallsObject) {
      group.remove(hallWallsObject);
      hallWallsObject = null;
    }
    for (const d of hallWallsDisposables) d.dispose();
    hallWallsDisposables.length = 0;
    for (const d of built.disposables) d.dispose();
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    meshes: built.meshes,
    lights,
    update,
    dispose,
    getBudgetStats: () => ({ ...budgetStats }),
    setTroughsLit,
    setTroughFireProgress,
    getTroughFireDrawn,
    setBeamActive,
    setBeamLegs,
    getBeamLegsDrawn: beamLegsDrawn,
    setFarDoorOpen,
    isFarDoorWaitingForNextSection: () => farDoorWaitingForNextSection,
    setFarDoorWaitingForNextSection: (waiting: boolean) => {
      farDoorWaitingForNextSection = Boolean(waiting);
    },
    setMirrorAngle,
    getMirrorsAlignedMask: () => {
      const v = materials.mirrorAlignedUniform.value;
      return [v.x, v.y, v.z, v.w] as const;
    },
    setEscapeNight,
    setSmallScorpionsScattered: (flags) => smallScorpionClock.set(flags),
    getSmallScorpions: () => smallScorpions,
    blenderReady,
    getBlenderAsset: () => blenderAsset,
    getOilLitWarmupTargets: () => [built.flameCoreMesh, built.flameOuterMesh, built.mirrorBeamMesh],
  };
}

export {
  PILLARS_AREA_ID,
  PILLARS_BOUNDS,
  PILLARS_BUDGET,
  PILLARS_DEFAULT_SEED,
  PILLARS_FAR_DOOR,
  PILLARS_OPENINGS,
  PILLARS_UNIT,
  type PillarsTier,
};

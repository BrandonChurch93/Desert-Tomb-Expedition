// Phase 4 unit builder for Area 5 (The blade bridge / Chasm & Pendulum Bridge).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.
// Staging in code, stand-in (userData.isStandIn = true, userData.standin = true, userData.unit = 'bridge', areaId = '5').

import * as THREE from 'three';
import { setTorchPlumeTime } from '../shared/softFlames';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import {
  buildBridgeGeometry,
  countGeometryTriangles,
  type BreakablePlankRig,
} from './geometry';
import { createBridgeMaterials } from './materials';
import {
  BRIDGE_AREA_ID,
  BRIDGE_BLADES,
  BRIDGE_BOUNDS,
  BRIDGE_BUDGET,
  BRIDGE_DECK_SPEC,
  BRIDGE_DEFAULT_SEED,
  BRIDGE_FIRES,
  BRIDGE_FIT_CAMERA,
  BRIDGE_LIGHTING,
  BRIDGE_PLANKS,
  BRIDGE_S06_FIRES_LIT,
  BRIDGE_SOLIDS,
  BRIDGE_UNIT,
  type BridgeBudgetStats,
  type BridgeTier,
} from './spec';
import { createBridgeTextureAtlas } from './textures';
import { createBridgeEnvMap } from './envMap';
import { createBridgeEnvCapture } from './envCapture';
import { createBridgeLitAir } from './air';
import { applyBridgeBlender, loadBridgeKeyroom, type BkApplied } from '../bridge_keyroom/loader';

export interface BridgeBuildOptions {
  readonly seed?: number;
  readonly tier?: BridgeTier;
  /** Initial lit state for bridge fires (defaults to S06 lit state). */
  readonly initialFiresLit?: readonly boolean[];
  /** Initial bridge deployment in [0, 1] (1 = level across chasm as in S06, 0 = hanging in shaft). */
  readonly initialDeployed?: number;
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
  const envCapture = typeof window !== 'undefined' ? createBridgeEnvCapture() : null;
  if (envCapture) {
    envCapture.registerMaterial(materials.bladeBronze, 0.94);
    envCapture.registerMaterial(materials.hammeredGold, 0.90);
    envCapture.registerMaterial(materials.fireBowlBronze, 1.95);
    envCapture.registerMaterial(materials.forgedIron, 0.90);
  }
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
    group.add(rig.pivotGroup, rig.chainsMesh);
  }
  group.add(geom.flameCores, geom.flameOuters, geom.dustMotes, litAir.mesh);
  if (envCapture) {
    group.add(envCapture.firePointsGroup);
  }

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

  // Pale overhead daylight/dust shaft from S06's ceiling slot: illuminates golden far wall & grey deck without clipping white (R25)
  const shaftOverheadLight = new THREE.SpotLight(0xfff6e8, 54.0, 22.0, 0.72, 0.92, 1.30);
  shaftOverheadLight.name = 'bridge_shaft_overhead_light';
  shaftOverheadLight.position.set(0.0, 4.35, -64.1);
  shaftOverheadLight.target.position.set(0.0, -3.45, -61.2);
  shaftOverheadLight.userData = {
    isStandIn: true,
    standin: true,
    areaId: BRIDGE_AREA_ID,
    unit: BRIDGE_UNIT,
    lightGroup: 'daylight',
  };
  shaftOverheadLight.target.userData = {
    isStandIn: true,
    standin: true,
    areaId: BRIDGE_AREA_ID,
    unit: BRIDGE_UNIT,
  };
  group.add(shaftOverheadLight, shaftOverheadLight.target);

  // Gentle neutral-cool hemisphere bounce so shadowed stone at frame sides & front ledge reads as dark grey-brown, NOT orange (R25 Item 1)
  const coolStoneBounce = new THREE.HemisphereLight(0xe4e8ee, 0x3c3834, 0.85);
  coolStoneBounce.name = 'bridge_stone_ambient_bounce';
  coolStoneBounce.userData = {
    isStandIn: true,
    standin: true,
    areaId: BRIDGE_AREA_ID,
    unit: BRIDGE_UNIT,
    lightGroup: 'daylight',
  };
  group.add(coolStoneBounce);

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

  // Extra roll about the hanging bar in step with the swing so an outer blade reaches 33.0 deg total tilt at full swing (S06: 30-35 deg).
  // Verified clearance at 33.0 deg: walls +0.0735 m (vs +0.0219 m unrolled), deck +0.0050 m (unchanged), walker +0.310 m (vs +0.226 m).
  const BLADE_TARGET_MAX_TILT_RAD = (33.0 * Math.PI) / 180;
  const chainTmpPos = new THREE.Vector3();
  const chainTmpQuat = new THREE.Quaternion();
  const chainTmpScale = new THREE.Vector3();
  const chainTmpEuler = new THREE.Euler();
  const chainTmpMat = new THREE.Matrix4();

  const applyBladeTransform = (index: number, t: number): void => {
    const rig = geom.bladeRigs[index];
    const spec = rig.spec;
    const drop = bladeDrops[index];
    const angle =
      spec.maxAngleRad * Math.sin(t * spec.angularFreqRadPerSec + spec.phaseOffsetRad);
    bladeAngles[index] = angle;

    const effAngle = angle * (1 - drop * 0.85);
    const swingFrac = spec.maxAngleRad > 1e-5 ? effAngle / spec.maxAngleRad : 0;
    const extraRoll = (BLADE_TARGET_MAX_TILT_RAD - spec.maxAngleRad) * swingFrac;
    const totalTilt = effAngle + extraRoll;
    const dropY = spec.pivotY - 12.2 * drop * drop;

    rig.pivotGroup.rotation.z = effAngle;
    rig.pivotGroup.position.y = dropY;
    rig.rollGroup.rotation.z = extraRoll;
    rig.chainsMesh.position.y = dropY;

    // Position the two independent forged-iron chains from their ceiling anchors (+/-0.14, -0.05) to the rolled shackle rings (+/-0.56, +0.130)
    const barDist = spec.chainLength - rig.topY;
    const barX = barDist * Math.sin(effAngle);
    const barY = -barDist * Math.cos(effAngle);
    const ct = Math.cos(totalTilt);
    const st = Math.sin(totalTilt);

    for (let ci = 0; ci < 2; ci++) {
      const side = ci === 0 ? -1 : 1;
      const topX = side * 0.14;
      const topAnchorY = -0.05;
      const localSx = side * 0.56;
      const localSy = 0.130;
      const sx = barX + localSx * ct - localSy * st;
      const sy = barY + localSx * st + localSy * ct;
      const dx = sx - topX;
      const dy = sy - topAnchorY;
      const dist = Math.hypot(dx, dy);
      const chainAngle = Math.atan2(dx, -dy);

      chainTmpPos.set(topX, topAnchorY, 0);
      chainTmpEuler.set(0, 0, chainAngle);
      chainTmpQuat.setFromEuler(chainTmpEuler);
      chainTmpScale.set(1, dist / rig.baseChainLen, 1);
      chainTmpMat.compose(chainTmpPos, chainTmpQuat, chainTmpScale);
      rig.chainsMesh.setMatrixAt(ci, chainTmpMat);
    }
    rig.chainsMesh.instanceMatrix.needsUpdate = true;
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
  let lastFireFactor = 0;

  const applyFires = (t: number): void => {
    setTorchPlumeTime(materials, t);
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
      const isBowl = spec.kind === 'fireBowl';
      // Compact blazing flames sitting cleanly inside the bronze bowls (rim at y = -2.47 m -> ~10-12% of frame height, S06)
      const yLift = isBowl ? 0.36 : spec.kind === 'oilGutter' ? 0.02 : -0.02;
      const widthMul = isBowl ? 0.68 : 0.62;
      const heightMul = isBowl ? 0.62 : 0.60;
      const coreBoost = isBowl ? 0.88 : 0.72;
      tmpPos.set(spec.firePoint[0], spec.firePoint[1] + yLift, spec.firePoint[2]);
      tmpScale.set(
        (1.0 + n2 * 0.08) * s * widthMul * coreBoost,
        flicker * s * heightMul * coreBoost,
        (1.0 - n2 * 0.06) * s * widthMul * coreBoost,
      );
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      geom.flameCores.setMatrixAt(i, dummyMat);

      tmpPos.set(spec.firePoint[0], spec.firePoint[1] + yLift - 0.02, spec.firePoint[2]);
      tmpScale.set((1.0 + n1 * 0.10) * s * widthMul, (1.0 + n1 * 0.16) * s * heightMul, (1.0 + n2 * 0.08) * s * widthMul);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      geom.flameOuters.setMatrixAt(i, dummyMat);
    }

    geom.flameCores.instanceMatrix.needsUpdate = true;
    geom.flameOuters.instanceMatrix.needsUpdate = true;
    if (materials.flameCore.uniforms.uTime) materials.flameCore.uniforms.uTime.value = t;
    if (materials.flameOuter.uniforms.uTime) materials.flameOuter.uniforms.uTime.value = t;

    // Keep our sculpted three-legged bronze fire bowls unobstructed by overlapping hero brazier dishes
    const heroLeft = group.getObjectByName('hero_brazier_bridge_left');
    if (heroLeft && heroLeft.visible) heroLeft.visible = false;
    const heroRight = group.getObjectByName('hero_brazier_bridge_right');
    if (heroRight && heroRight.visible) heroRight.visible = false;

    lastFireFactor = anyLit ? Math.min(1.25, totalFireWeight) : 0;
    materials.setFireEnvScale(lastFireFactor);
    if (envCapture) {
      envCapture.setLitFires(
        BRIDGE_FIRES.map((f) => f.firePoint),
        firesLit,
      );
      envCapture.setFireScale(lastFireFactor);
    }
    for (const entry of bkEnvEntries) {
      entry.mat.envMapIntensity = entry.baseIntensity * lastFireFactor;
    }
    litAir.update(t, farBowlsFactor);
    geom.dustMotes.visible = anyLit;

    if (anyLit) {
      const pulse = 1.55 + 0.3 * smoothNoise(seed, FLICKER_STREAM_PRIMARY, 77, t * 3.1);
      materials.emberBed.emissiveIntensity = pulse;
    } else {
      materials.emberBed.emissiveIntensity = 0;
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
  };

  // --- Grey clay switch (Round 6: form inspection in neutral matte grey) ---------------------------------
  // Switched only by `globalThis.__DTE_BRIDGE_CLAY__ = true` during clay still capture; film never sets it.
  const clayMaterial = new THREE.MeshStandardMaterial({
    name: 'bridge_clay',
    color: 0x808080,
    roughness: 0.88,
    metalness: 0.0,
  });
  // Neutral front key light used ONLY during grey-clay inspection so blade fronts & bevels read clearly
  const clayKeyLight = new THREE.PointLight(0xffffff, 0, 14, 1.4);
  clayKeyLight.name = 'bridge_clay_key_light';
  clayKeyLight.position.set(0.0, -1.8, -55.2);
  clayKeyLight.visible = false;
  group.add(clayKeyLight);
  const clayKept = new Map<
    THREE.Mesh,
    { material: THREE.Material | THREE.Material[]; visible: boolean }
  >();
  let clayOn = false;
  const isClayEffect = (m: THREE.Material | THREE.Material[]): boolean => {
    const one = Array.isArray(m) ? m[0] : m;
    if (!one || one.blending !== THREE.NormalBlending || one instanceof THREE.ShaderMaterial) {
      return true;
    }
    return one.transparent && (!one.depthWrite || one.opacity < 1);
  };
  const keepClay = (): void => {
    const want =
      (globalThis as { __DTE_BRIDGE_CLAY__?: boolean }).__DTE_BRIDGE_CLAY__ === true;
    if (!want && !clayOn) return;
    if (!want) {
      for (const [mesh, kept] of clayKept) {
        mesh.material = kept.material;
        mesh.visible = kept.visible;
      }
      clayKept.clear();
      clayOn = false;
      clayKeyLight.visible = false;
      clayKeyLight.intensity = 0;
      shaftOverheadLight.color.setHex(0xf5f0e6);
      for (let i = 0; i < BRIDGE_FIRES.length; i++) {
        const l = fireLightMap[i];
        if (l) l.color.setHex(BRIDGE_FIRES[i].color);
      }
      return;
    }
    clayOn = true;
    clayKeyLight.visible = true;
    clayKeyLight.intensity = 9.5;
    shaftOverheadLight.color.setRGB(0.90, 0.90, 0.90);
    for (const l of lights) l.color.setRGB(0.88, 0.88, 0.88);
    const applyClayTo = (root: THREE.Object3D): void => {
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || obj.material === clayMaterial) return;
        if (isClayEffect(obj.material)) {
          if (!clayKept.has(obj)) clayKept.set(obj, { material: obj.material, visible: obj.visible });
          obj.visible = false;
          return;
        }
        const kept = clayKept.get(obj);
        clayKept.set(obj, { material: obj.material, visible: kept ? kept.visible : obj.visible });
        obj.material = clayMaterial;
      });
    };
    applyClayTo(group);
    // Also grey-clay the adjacent near door posts (pillars_stonework) during clay form inspection
    if (group.parent) {
      const jambMesh = group.parent.getObjectByName('pillars_stonework');
      if (jambMesh) applyClayTo(jambMesh);
    }
  };

  let lastTimeS = 0;

  const update = (t: number): void => {
    const tOverride = (globalThis as { __DTE_BRIDGE_TIME_OVERRIDE__?: number })
      .__DTE_BRIDGE_TIME_OVERRIDE__;
    const evalT = typeof tOverride === 'number' ? tOverride : t;
    lastTimeS = evalT;
    for (let i = 0; i < geom.bladeRigs.length; i++) {
      applyBladeTransform(i, evalT);
    }
    applyFires(evalT);
    applyDustMotes(evalT);
    keepClay();
  };

  const setFiresLit = (litFlags: readonly boolean[], timeS = lastTimeS): void => {
    firesLit = BRIDGE_FIRES.map((_, i) => Boolean(litFlags[i]));
    applyFires(timeS);
  };

  // Initialize deterministic state at t = 0
  applyDeckDeployment();
  update(0);
  if (geom.bladeRigs[0]) {
    geom.bladeRigs[0].bladeMesh.onBeforeRender = (renderer, scene, camera) => {
      if (envCapture?.isCapturing()) return;
      const tOverride = (globalThis as { __DTE_BRIDGE_TIME_OVERRIDE__?: number })
        .__DTE_BRIDGE_TIME_OVERRIDE__;
      if (typeof tOverride === 'number' && Math.abs(tOverride - lastTimeS) > 1e-6) {
        lastTimeS = tOverride;
        for (let i = 0; i < geom.bladeRigs.length; i++) {
          applyBladeTransform(i, tOverride);
          geom.bladeRigs[i].pivotGroup.updateMatrixWorld(true);
        }
      }
      keepClay();
      if (envCapture && !clayOn) {
        envCapture.update(renderer, scene, camera);
      }
    };
  }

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
  const extraDisposables: THREE.BufferGeometry[] = [];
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

  const blenderReady: Promise<boolean> =
    typeof window !== 'undefined'
      ? loadBridgeKeyroom()
          .then((loaded) => {
            if (disposed) return false;
            blender = applyBridgeBlender(
              { group, meshes: geom.allMeshes, blades, breakableDeck },
              loaded.bridge,
              loaded.material,
            );
            // Restore Round 2 sculpted aged-bronze blades (heavy spine bar, shackle rings, 13 relief rays)
            // and level rough-hewn stone bridge slabs with 0.12 m gaps over the black pit
            for (const sb of savedBlades) {
              sb.mesh.geometry = sb.geometry;
              sb.mesh.material = sb.material;
            }
            for (const sp of savedPlanks) {
              sp.mesh.geometry = sp.geometry;
              sp.mesh.material = sp.material;
            }
            // Keep our Round 7 3D stepped small-course sandstone walls, pit masonry, ledges, and far wall visible
            // instead of bk_bridge_shell's smooth grey walls and flat black pit liner
            const shellNode = group.getObjectByName('bk_bridge_shell');
            if (shellNode) shellNode.visible = false;
            for (const keepName of [
              'bridge_chasm_walls',
              'bridge_shaft_void',
              'bridge_ledges_stone',
              'bridge_far_wall_stone',
              'bridge_ceiling_stone',
              'bridge_cobwebs',
            ]) {
              const m = geom.allMeshes.find((x) => x.name === keepName);
              if (m) m.visible = true;
            }
            keepClay();
            return true;
          })
          .catch((err) => {
            console.warn('[bridge.blender] load failed; the unit stays as built in code:', err);
            return false;
          })
      : Promise.resolve(false);

  const dispose = (): void => {
    disposed = true;
    blender?.undo();
    blender = null;
    for (const g of extraDisposables) g.dispose();
    extraDisposables.length = 0;
    for (const entry of bkEnvEntries) entry.mat.dispose();
    bkEnvEntries.length = 0;
    litAir.dispose();
    envCapture?.dispose();
    for (const d of geom.disposables) d.dispose();
    materials.dispose();
    clayMaterial.dispose();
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
  BRIDGE_FIT_CAMERA,
  BRIDGE_PLANKS,
  BRIDGE_S06_FIRES_LIT,
  BRIDGE_UNIT,
  type BridgeBudgetStats,
  type BridgeTier,
};

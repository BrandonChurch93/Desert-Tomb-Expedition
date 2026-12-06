// Phase 4 builder for Area 4 (The hall of pillars).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { buildPillarsGeometry, countGeometryTriangles, makeTransform } from './geometry';
import { createPillarsMaterials } from './materials';
import {
  PILLARS_AREA_ID,
  PILLARS_BOUNDS,
  PILLARS_BUDGET,
  PILLARS_DEFAULT_SEED,
  PILLARS_FAR_DOOR,
  PILLARS_LIGHTING,
  PILLARS_OPENINGS,
  PILLARS_UNIT,
  type PillarsTier,
} from './spec';
import { createPillarsTextureAtlas } from './textures';
import {
  attachBlenderAsset,
  defaultBlenderAssetIo,
  HALL_PILLARS_ASSET,
  type BlenderAssetIo,
  type LoadedBlenderAsset,
} from '../pillarsTreasury/blenderAssets';

const FLICKER_STREAM = hashString('pillars.oilTrough.flicker');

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

export interface PillarsUnitResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => PillarsBudgetStats;
  readonly setTroughsLit: (lit: boolean) => void;
  readonly setBeamActive: (active: boolean) => void;
  readonly setFarDoorOpen: (progress: number) => void;
  readonly setMirrorAngle: (index: number, yawRad: number) => void;
  readonly setEscapeNight: (isNight: boolean) => void;
  /** Resolves true once the Blender-built asset stands in the group, false when the code-built unit stays (fallback). */
  readonly blenderReady: Promise<boolean>;
  readonly getBlenderAsset: () => LoadedBlenderAsset | null;
}

/**
 * Builds the complete Phase 4 Hall of Pillars unit (Area 4).
 * 100% deterministic from `seed` and `tier`; staging in code (stand-in); well within rough-tier and unit budgets.
 */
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
  let isBeamActive = options.beamActive ?? true;
  let isEscapeNight = options.escapeNight ?? false;
  let farDoorOpenProgress = 0;
  let lastTime = 0;

  // Live room reflection probe for the 4 bronze mirrors (captured once per lighting-state change; 0 extra steady-state draws)
  const envRenderTarget = new THREE.WebGLCubeRenderTarget(128, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const envCamera = new THREE.CubeCamera(0.25, 48, envRenderTarget);
  envCamera.name = 'pillars_mirror_env_camera';
  envCamera.position.set(0, -1.65, -36.5);
  group.add(envCamera);
  let envDirty = true;
  let capturingEnv = false;

  built.mirrorFacesMesh.onBeforeRender = (renderer, scene) => {
    if (!envDirty || capturingEnv) return;
    capturingEnv = true;
    const prevFacesVis = built.mirrorFacesMesh.visible;
    const prevBezelsVis = built.mirrorBezelsMesh.visible;
    built.mirrorFacesMesh.visible = false;
    built.mirrorBezelsMesh.visible = false;
    try {
      envCamera.update(renderer, scene);
      materials.polishedMirrorBronze.envMap = envRenderTarget.texture;
      materials.burnishedMirrorRim.envMap = envRenderTarget.texture;
      materials.sunSealGold.envMap = envRenderTarget.texture;
      materials.polishedMirrorBronze.needsUpdate = true;
      materials.burnishedMirrorRim.needsUpdate = true;
      materials.sunSealGold.needsUpdate = true;
      envDirty = false;
    } finally {
      built.mirrorFacesMesh.visible = prevFacesVis;
      built.mirrorBezelsMesh.visible = prevBezelsVis;
      capturingEnv = false;
    }
  };

  const tmpMatrix = new THREE.Matrix4();

  const applyLightingAndEffects = (t: number): void => {
    // Roof shaft: daylight on way in, cool weak moonlight in escape
    if (isEscapeNight) {
      roofLight.color.setHex(PILLARS_LIGHTING.roofShaft.nightColor);
      roofLight.intensity = PILLARS_LIGHTING.roofShaft.nightIntensity;
      materials.sunShaft.uniforms.uColor.value.setHex(PILLARS_LIGHTING.roofShaft.nightColor);
      materials.sunShaft.uniforms.uOpacity.value = 0.06;
    } else {
      roofLight.color.setHex(PILLARS_LIGHTING.roofShaft.dayColor);
      roofLight.intensity = PILLARS_LIGHTING.roofShaft.dayIntensity;
      materials.sunShaft.uniforms.uColor.value.setHex(PILLARS_LIGHTING.roofShaft.dayColor);
      materials.sunShaft.uniforms.uOpacity.value = 0.17;
    }

    // Reflected mirror beam, bronze mirrors & gold sun seal highlight (only active when daylight is present and beamActive)
    const showBeam = isBeamActive && !isEscapeNight;
    built.mirrorBeamMesh.visible = showBeam;
    built.sealHitGlowMesh.visible = showBeam && farDoorOpenProgress < 0.05;
    const sealPulse = showBeam ? 0.38 + Math.sin(t * 2.4) * 0.04 : 0.0;
    materials.sunSealGold.emissiveIntensity = sealPulse;
    // Mirrors read as physical polished bronze reflecting the room + sun glint (never self-lit white lamps)
    materials.polishedMirrorBronze.emissiveIntensity = showBeam ? 0.06 : 0.0;
    materials.burnishedMirrorRim.emissiveIntensity = 0.0;

    // Oil trough, sconce, and brazier fires
    built.flameCoreMesh.visible = isTroughsLit;
    built.flameOuterMesh.visible = isTroughsLit;

    for (let i = 0; i < troughLights.length; i++) {
      const light = troughLights[i];
      light.visible = isTroughsLit;
      if (!isTroughsLit) {
        light.intensity = 0;
        continue;
      }
      const n1 = smoothNoise(seed, FLICKER_STREAM, i * 2, t * PILLARS_LIGHTING.primaryFlickerHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM, i * 2 + 1, t * PILLARS_LIGHTING.secondaryFlickerHz);
      const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * PILLARS_LIGHTING.flickerAmplitude;
      light.intensity = PILLARS_LIGHTING.troughBaseIntensity * Math.max(0.65, flicker);
    }

    materials.flameCore.uniforms.uTime.value = t;
    materials.flameOuter.uniforms.uTime.value = t + 3.7;
    materials.sunShaft.uniforms.uTime.value = t;
    materials.mirrorBeam.uniforms.uTime.value = t;

    if (isTroughsLit) {
      for (let i = 0; i < built.flameSeeds.length; i++) {
        const f = built.flameSeeds[i];
        const wave = Math.sin(t * 9.5 + f.phase) * 0.5 + Math.cos(t * 15.2 + f.phase * 1.7) * 0.5;
        const swayX = Math.sin(t * 6.8 + f.phase) * 0.022;
        const swayZ = Math.cos(t * 5.9 + f.phase * 1.3) * 0.022;
        const sy = f.scaleY * (0.86 + wave * 0.24);
        const sx = f.scaleX * (0.94 + wave * 0.08);

        tmpMatrix.copy(makeTransform(f.x + swayX * 0.5, f.y, f.z + swayZ * 0.5, 0, f.phase, 0, sx, sy, sx));
        built.flameCoreMesh.setMatrixAt(i, tmpMatrix);

        tmpMatrix.copy(makeTransform(f.x + swayX, f.y + 0.09, f.z + swayZ, 0, f.phase + 0.5, 0, sx * 1.15, sy * 1.12, sx * 1.15));
        built.flameOuterMesh.setMatrixAt(i, tmpMatrix);
      }
      built.flameCoreMesh.instanceMatrix.needsUpdate = true;
      built.flameOuterMesh.instanceMatrix.needsUpdate = true;
    }

    // Floating dust motes drifting slowly through the sun shaft and firelight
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
  };

  const update = (t: number): void => {
    lastTime = t;
    applyLightingAndEffects(t);
  };

  // Initialize deterministic t = 0 state
  update(0);

  let triangles = 0;
  for (const m of built.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    triangles += m instanceof THREE.InstancedMesh ? baseTris * m.count : baseTris;
  }

  const budgetStats: PillarsBudgetStats = {
    triangles,
    drawCalls: built.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    tier,
  };

  const setTroughsLit = (lit: boolean): void => {
    if (isTroughsLit !== lit) envDirty = true;
    isTroughsLit = lit;
    applyLightingAndEffects(lastTime);
  };

  const setBeamActive = (active: boolean): void => {
    if (isBeamActive !== active) envDirty = true;
    isBeamActive = active;
    applyLightingAndEffects(lastTime);
  };

  const setFarDoorOpen = (progress: number): void => {
    const clamped = Math.max(0, Math.min(1, progress));
    farDoorOpenProgress = clamped;
    const offset = clamped * PILLARS_FAR_DOOR.slideDistanceM;
    built.farDoorLeftPivot.position.x = PILLARS_FAR_DOOR.leafLeftCentre[0] - offset;
    built.farDoorRightPivot.position.x = PILLARS_FAR_DOOR.leafRightCentre[0] + offset;
    built.sealHitGlowMesh.visible = isBeamActive && !isEscapeNight && farDoorOpenProgress < 0.05;
  };

  const setMirrorAngle = (index: number, yawRad: number): void => {
    const pivot = built.mirrorHeadPivots[index];
    if (pivot) {
      pivot.rotation.y = yawRad;
    }
    const base = built.mirrorInstanceBases[index];
    if (base) {
      tmpMatrix.copy(makeTransform(base.x, base.y, base.z, 0, yawRad, 0, base.scale, base.scale, base.scale));
      built.mirrorBezelsMesh.setMatrixAt(index, tmpMatrix);
      built.mirrorFacesMesh.setMatrixAt(index, tmpMatrix);
      built.mirrorBezelsMesh.instanceMatrix.needsUpdate = true;
      built.mirrorFacesMesh.instanceMatrix.needsUpdate = true;
      built.mirrorBezelsMesh.boundingSphere = null;
      built.mirrorBezelsMesh.boundingBox = null;
      built.mirrorFacesMesh.boundingSphere = null;
      built.mirrorFacesMesh.boundingBox = null;
    }
  };

  const setEscapeNight = (isNight: boolean): void => {
    if (isEscapeNight !== isNight) envDirty = true;
    isEscapeNight = isNight;
    applyLightingAndEffects(lastTime);
  };

  let blenderAsset: LoadedBlenderAsset | null = null;
  let disposed = false;
  const blenderIo = options.blenderAssets === false ? null : (options.blenderAssets ?? defaultBlenderAssetIo());
  const blenderReady = attachBlenderAsset(group, HALL_PILLARS_ASSET, blenderIo).then((asset) => {
    if (asset && disposed) asset.dispose();
    blenderAsset = disposed ? null : asset;
    return blenderAsset !== null;
  });

  const dispose = (): void => {
    disposed = true;
    blenderAsset?.dispose();
    blenderAsset = null;
    envRenderTarget.dispose();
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
    setBeamActive,
    setFarDoorOpen,
    setMirrorAngle,
    setEscapeNight,
    blenderReady,
    getBlenderAsset: () => blenderAsset,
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

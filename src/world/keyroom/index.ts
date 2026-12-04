// Phase 4 builder for Area 6 (The key room / Spiked Ceiling).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { setTorchPlumeTime } from '../shared/softFlames';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { buildKeyroomGeometry, countGeometryTriangles, makeTransform } from './geometry';
import { createKeyroomMaterials } from './materials';
import {
  KEYROOM_AREA_ID,
  KEYROOM_BOUNDS,
  KEYROOM_BUDGET,
  KEYROOM_DEFAULT_SEED,
  KEYROOM_DOORS,
  KEYROOM_GEAR_RECESS,
  KEYROOM_PEDESTAL,
  KEYROOM_SPIKED_CEILING,
  KEYROOM_TORCHES,
  KEYROOM_TORCH_LIGHT,
  KEYROOM_UNIT,
  type KeyroomTier,
} from './spec';
import { createKeyroomTextureAtlas } from './textures';

const FLICKER_STREAM = hashString('keyroom.torches.flicker');

export interface KeyroomBuildOptions {
  readonly seed?: number;
  readonly tier?: KeyroomTier;
  /** Whether the two wall torches start lit (defaults to true for S07 inspection; set false for SP5 dark start). */
  readonly torchesLit?: boolean;
  /** Initial spiked ceiling underside height Y in metres (defaults to rest -0.5; use -1.2 for S07 state). */
  readonly initialCeilingY?: number;
}

export interface KeyroomBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly tier: KeyroomTier;
}

export interface KeyroomUnitResult {
  readonly group: THREE.Group;
  readonly spikedCeiling: THREE.Group;
  readonly keyPedestal: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly setCeilingHeight: (y: number) => void;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => KeyroomBudgetStats;
  readonly setTorchesLit: (lit: boolean) => void;
  readonly setDoorsShut: (entryShut: boolean, exitShut: boolean) => void;
  readonly setKeyTaken: (taken: boolean) => void;
}

/**
 * Builds the complete Phase 4 Key Room / Spiked Ceiling unit (Area 6).
 * 100% deterministic from `seed` and `tier`; staging in code (stand-in); well within rough-tier budgets.
 */
export function buildKeyroomUnit(options: KeyroomBuildOptions = {}): KeyroomUnitResult {
  const seed = options.seed ?? KEYROOM_DEFAULT_SEED;
  const tier: KeyroomTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createKeyroomTextureAtlas(seed, tier);
  const materials = createKeyroomMaterials(atlas);
  const built = buildKeyroomGeometry(materials, rng, tier);

  const group = new THREE.Group();
  group.name = `area_${KEYROOM_AREA_ID}_${KEYROOM_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    areaId: KEYROOM_AREA_ID,
    unit: KEYROOM_UNIT,
  };

  group.add(built.spikedCeiling);
  group.add(built.keyPedestal);
  for (const m of built.meshes) {
    if (m.parent !== built.spikedCeiling && m.parent !== built.keyPedestal) {
      group.add(m);
    }
  }

  // Two warm flickering wall torch PointLights (config/look.json fires.kinds.wallTorch)
  const lights: THREE.PointLight[] = [];
  for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
    const spec = KEYROOM_TORCHES[i];
    const light = new THREE.PointLight(
      KEYROOM_TORCH_LIGHT.color,
      KEYROOM_TORCH_LIGHT.baseIntensity,
      KEYROOM_TORCH_LIGHT.distance,
      KEYROOM_TORCH_LIGHT.decay,
    );
    light.name = `${spec.id}_light`;
    light.position.set(spec.flamePos[0], spec.flamePos[1], spec.flamePos[2]);
    light.userData = {
      isStandIn: true,
      standin: true,
      areaId: KEYROOM_AREA_ID,
      unit: KEYROOM_UNIT,
    };
    group.add(light);
    lights.push(light);
  }

  let areTorchesLit = options.torchesLit ?? true;
  let currentCeilingY: number = KEYROOM_SPIKED_CEILING.restUndersideY;
  let lastTime = 0;
  const tmpMatrix = new THREE.Matrix4();

  const setCeilingHeight = (y: number): void => {
    const clamped = Math.max(
      KEYROOM_SPIKED_CEILING.minUndersideY,
      Math.min(KEYROOM_SPIKED_CEILING.restUndersideY, y),
    );
    currentCeilingY = clamped;
    built.spikedCeiling.position.y = clamped;

    const descentM = KEYROOM_SPIKED_CEILING.restUndersideY - clamped;
    // Counterweights rise inversely along their vertical guide rods as the slab descends
    built.counterweightsMesh.position.y = -2.9 + descentM * 0.78;
    // Interlocking bronze gears counter-rotate proportionally to slab travel
    const largeAngle = descentM * 2.5;
    built.largeGearMesh.rotation.x = largeAngle;
    built.smallGearMesh.rotation.x = -largeAngle * (KEYROOM_GEAR_RECESS.largeGearDiameter / KEYROOM_GEAR_RECESS.smallGearDiameter);
  };

  const applyTorchState = (t: number): void => {
    setTorchPlumeTime(materials, t);
    for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
      const spec = KEYROOM_TORCHES[i];
      const light = lights[i];
      const coreMesh = built.flameCoreMeshes[i];
      const outerMesh = built.flameOuterMeshes[i];

      light.visible = areTorchesLit;
      coreMesh.visible = areTorchesLit;
      outerMesh.visible = areTorchesLit;

      if (!areTorchesLit) {
        light.intensity = 0;
        continue;
      }

      const n1 = smoothNoise(seed, FLICKER_STREAM, i * 2, t * KEYROOM_TORCH_LIGHT.primaryFlickerHz);
      const n2 = smoothNoise(seed, FLICKER_STREAM, i * 2 + 1, t * KEYROOM_TORCH_LIGHT.secondaryFlickerHz);
      const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * KEYROOM_TORCH_LIGHT.flickerAmplitude;
      light.intensity = KEYROOM_TORCH_LIGHT.baseIntensity * Math.max(0.65, flicker);

      const swayX = n2 * 0.012;
      const swayZ = n1 * 0.012;
      const scaleY = 0.92 + (flicker - 1.0) * 1.1;

      coreMesh.scale.set(1.0, scaleY, 1.0);
      coreMesh.position.set(
        spec.flamePos[0] + swayX * 0.5,
        spec.flamePos[1] + 0.04,
        spec.flamePos[2] + swayZ * 0.5,
      );
      outerMesh.scale.set(1.0 + (flicker - 1.0) * 0.4, scaleY * 1.05, 1.0 + (flicker - 1.0) * 0.4);
      outerMesh.position.set(
        spec.flamePos[0] + swayX,
        spec.flamePos[1] + 0.08,
        spec.flamePos[2] + swayZ,
      );
    }
    built.dustSheetsMesh.visible = areTorchesLit;
    built.dustMotesMesh.visible = areTorchesLit;
  };

  const update = (t: number): void => {
    lastTime = t;
    applyTorchState(t);

    if (areTorchesLit) {
      const topY = Math.max(KEYROOM_BOUNDS.floorLevel + 0.4, currentCeilingY + 0.15);
      const bottomY = KEYROOM_BOUNDS.floorLevel + 0.05;
      const spanY = Math.max(0.35, topY - bottomY);

      for (let i = 0; i < built.dustMoteSeeds.length; i++) {
        const m = built.dustMoteSeeds[i];
        let x: number;
        let y: number;
        let z: number;

        if (m.isFallingSheet) {
          // Continuous falling sand stream pouring from the slab edges to the floor
          const rawOffset = (t * m.fallSpeed + m.driftPhase) % spanY;
          const posOffset = rawOffset < 0 ? rawOffset + spanY : rawOffset;
          y = topY - posOffset;
          x = m.baseX + Math.sin(t * 1.4 + m.driftPhase) * 0.035;
          z = m.baseZ + Math.cos(t * 1.1 + m.driftPhase) * 0.035;
        } else {
          // Slow drifting air motes caught in the warm wall-torch light
          x = m.baseX + Math.sin(t * m.fallSpeed * 3.2 + m.driftPhase) * 0.08;
          y = m.baseY + Math.sin(t * m.fallSpeed * 2.1 + m.driftPhase * 1.3) * 0.06;
          z = m.baseZ + Math.cos(t * m.fallSpeed * 2.7 + m.driftPhase) * 0.08;
        }

        tmpMatrix.copy(
          makeTransform(x, y, z, 0, t * 0.4 + m.driftPhase, 0, m.size, m.size, m.size),
        );
        built.dustMotesMesh.setMatrixAt(i, tmpMatrix);
      }
      built.dustMotesMesh.instanceMatrix.needsUpdate = true;
    }
  };

  // Initialize deterministic state
  setCeilingHeight(options.initialCeilingY ?? KEYROOM_SPIKED_CEILING.restUndersideY);
  update(0);

  let triangles = 0;
  for (const m of built.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    triangles += m instanceof THREE.InstancedMesh ? baseTris * m.count : baseTris;
  }

  const budgetStats: KeyroomBudgetStats = {
    triangles,
    drawCalls: built.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    tier,
  };

  const setTorchesLit = (lit: boolean): void => {
    areTorchesLit = lit;
    applyTorchState(lastTime);
  };

  const setDoorsShut = (entryShut: boolean, exitShut: boolean): void => {
    built.entryDoorMesh.position.y = entryShut
      ? KEYROOM_DOORS.entry.shutCenterY
      : KEYROOM_DOORS.entry.openCenterY;
    built.exitDoorMesh.position.y = exitShut
      ? KEYROOM_DOORS.exit.shutCenterY
      : KEYROOM_DOORS.exit.openCenterY;
  };

  const setKeyTaken = (taken: boolean): void => {
    built.keyMesh.visible = !taken;
  };

  const dispose = (): void => {
    for (const d of built.disposables) d.dispose();
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    spikedCeiling: built.spikedCeiling,
    keyPedestal: built.keyPedestal,
    meshes: built.meshes,
    lights,
    setCeilingHeight,
    update,
    dispose,
    getBudgetStats: () => ({ ...budgetStats }),
    setTorchesLit,
    setDoorsShut,
    setKeyTaken,
  };
}

export {
  KEYROOM_AREA_ID,
  KEYROOM_BOUNDS,
  KEYROOM_BUDGET,
  KEYROOM_DEFAULT_SEED,
  KEYROOM_DOORS,
  KEYROOM_PEDESTAL,
  KEYROOM_SPIKED_CEILING,
  KEYROOM_TORCHES,
  KEYROOM_UNIT,
  type KeyroomTier,
};

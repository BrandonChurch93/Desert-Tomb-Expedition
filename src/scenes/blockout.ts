// Eagerly-wired BlockoutScene wrapper for synchronous Node tests and offline gate scripts.
// The browser runtime (src/core/engine.ts) imports BlockoutSceneCore directly from ./blockoutCore
// so the 10 behind-the-door area modules + scorpion are code-split and loaded on demand via
// dynamic import() with 3 retries on failed fetch (Ruling 511b Option 1).

import type * as THREE from 'three';
import { buildRampUnit } from '../world/ramp';
import { hideCorridorsStaging, loadCorridors } from '../world/corridors/corridorsLoader';
import { buildPillarsUnit } from '../world/pillars';
import { buildTreasuryUnit } from '../world/treasury';
import { loadAndAttachHeroMechanisms } from '../world/mechanisms/mechanismLoader';
import { buildBridgeUnit } from '../world/bridge';
import { buildKeyroomUnit } from '../world/keyroom';
import { buildGalleryLookSample } from '../world/gallery';
import { buildBurialUnit } from '../world/burial';
import { buildEscapeUnit } from '../world/escape';
import { ScorpionRig } from '../creatures/scorpion';
import {
  BlockoutSceneCore,
  ALL_UNIT_IDS,
  DOOR_HOLD_SPECS,
  PURE_CODE_BUILT_PART_IDS,
  type AllUnitId,
  type AreaBlockout,
  type DeferredLoadGroupStatus,
  type DoorHoldSpec,
  type DoorHoldStat,
  type MechanismVisualRefs,
  type Phase4SceneSummary,
  type UnitStandInSummary,
  type WorldUnitId,
} from './blockoutCore';
import type {
  AreaModuleRetryOptions,
  EagerAreaModules,
  LazyAreaModuleLoaders,
} from './areaModuleLoader';

const EAGER_AREA_MODULES: EagerAreaModules = {
  ramp: { buildRampUnit },
  corridors: { loadCorridors, hideCorridorsStaging },
  pillars: { buildPillarsUnit },
  treasury: { buildTreasuryUnit },
  bridge: { buildBridgeUnit },
  keyroom: { buildKeyroomUnit },
  mechanisms: { loadAndAttachHeroMechanisms },
  gallery: { buildGalleryLookSample },
  burial: { buildBurialUnit },
  escape: { buildEscapeUnit },
  scorpion: { ScorpionRig },
};

export {
  BlockoutSceneCore,
  ALL_UNIT_IDS,
  DOOR_HOLD_SPECS,
  PURE_CODE_BUILT_PART_IDS,
  type AllUnitId,
  type AreaBlockout,
  type DeferredLoadGroupStatus,
  type DoorHoldSpec,
  type DoorHoldStat,
  type MechanismVisualRefs,
  type Phase4SceneSummary,
  type UnitStandInSummary,
  type WorldUnitId,
};

export class BlockoutScene extends BlockoutSceneCore {
  constructor(
    seed = 1,
    figureTier: 'rough' | 'preview' | 'film' = 'rough',
    deferInterior = false,
    prepareDeferredObject?: (obj: THREE.Object3D) => Promise<void>,
    eagerModules: Partial<EagerAreaModules> = EAGER_AREA_MODULES,
    lazyLoaders?: Partial<LazyAreaModuleLoaders>,
    retryOptions?: AreaModuleRetryOptions,
  ) {
    super(
      seed,
      figureTier,
      deferInterior,
      prepareDeferredObject,
      eagerModules,
      lazyLoaders,
      retryOptions,
    );
  }
}

import type { buildRampUnit, buildRampUnitAsync } from '../world/ramp';
import type { hideCorridorsStaging, loadCorridors } from '../world/corridors/corridorsLoader';
import type { buildPillarsUnit } from '../world/pillars';
import type { buildTreasuryUnit } from '../world/treasury';
import type { buildBridgeUnit } from '../world/bridge';
import type { buildKeyroomUnit } from '../world/keyroom';
import type { loadAndAttachHeroMechanisms } from '../world/mechanisms/mechanismLoader';
import type { buildGalleryLookSample } from '../world/gallery';
import type { buildBurialUnit } from '../world/burial';
import type { buildEscapeUnit } from '../world/escape';
import type { ScorpionRig } from '../creatures/scorpion';

export interface EagerAreaModules {
  ramp: {
    buildRampUnit: typeof buildRampUnit;
    buildRampUnitAsync?: typeof buildRampUnitAsync;
  };
  corridors: {
    loadCorridors: typeof loadCorridors;
    hideCorridorsStaging: typeof hideCorridorsStaging;
  };
  pillars: { buildPillarsUnit: typeof buildPillarsUnit };
  treasury: { buildTreasuryUnit: typeof buildTreasuryUnit };
  bridge: { buildBridgeUnit: typeof buildBridgeUnit };
  keyroom: { buildKeyroomUnit: typeof buildKeyroomUnit };
  mechanisms: { loadAndAttachHeroMechanisms: typeof loadAndAttachHeroMechanisms };
  gallery: { buildGalleryLookSample: typeof buildGalleryLookSample };
  burial: { buildBurialUnit: typeof buildBurialUnit };
  escape: { buildEscapeUnit: typeof buildEscapeUnit };
  scorpion: { ScorpionRig: typeof ScorpionRig };
}

export type LazyAreaModuleKey = keyof EagerAreaModules;

export type LazyAreaModuleLoaders = {
  [K in LazyAreaModuleKey]: () => Promise<EagerAreaModules[K]>;
};

export interface AreaModuleRetryOptions {
  /** Number of retries after the initial attempt (Ruling 511b Option 1: 3 retries). */
  maxRetries?: number;
  /** Base backoff delay in ms before retry #1 (doubles each retry). */
  baseDelayMs?: number;
  /** Optional custom sleep function for deterministic tests. */
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number): Promise<void> =>
  ms <= 0 ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Dynamically loads an interior area module with up to `maxRetries` (default 3) retries on a
 * failed fetch. Rethrows the final error if all retries fail so the caller keeps the door shut.
 */
export async function importAreaModuleWithRetry<T>(
  label: string,
  loader: () => Promise<T>,
  opts: AreaModuleRetryOptions = {},
): Promise<T> {
  const maxRetries = opts.maxRetries ?? 3;
  const baseDelayMs = opts.baseDelayMs ?? 250;
  const sleep = opts.sleep ?? defaultSleep;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await loader();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        const delayMs = baseDelayMs * Math.pow(2, attempt);
        console.warn(
          `[blockout] area module "${label}" fetch failed (attempt ${attempt + 1}/${maxRetries + 1}); retrying in ${delayMs} ms`,
          err,
        );
        await sleep(delayMs);
      }
    }
  }
  throw lastError;
}

/**
 * Default Vite code-split dynamic `import()` loaders for the 10 behind-the-door area modules
 * (plus the giant scorpion rig). None of these are statically imported by the live entry bundle.
 */
export const DEFAULT_LAZY_AREA_LOADERS: LazyAreaModuleLoaders = {
  ramp: () => import('../world/ramp'),
  corridors: () => import('../world/corridors/corridorsLoader'),
  pillars: () => import('../world/pillars'),
  treasury: () => import('../world/treasury'),
  bridge: () => import('../world/bridge'),
  keyroom: () => import('../world/keyroom'),
  mechanisms: () => import('../world/mechanisms/mechanismLoader'),
  gallery: () => import('../world/gallery'),
  burial: () => import('../world/burial'),
  escape: () => import('../world/escape'),
  scorpion: () => import('../creatures/scorpion'),
};

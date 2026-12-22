/**
 * Lightweight world-dressing helper for the Blender-authored Tomb Props & Relics Kit.
 *
 * Places `canopic_jar`, `urn_terracotta`, `offering_bowl`, `scarab_relic`, and
 * `camp_journal_lantern` cleanly on verified flat surfaces derived from `world/layout.json`
 * and unit specs:
 * - Area 1 (Dig Camp): folding trestle map table top (y = -0.45 m)
 * - Area 4a (Treasury): limestone floor (y = -3.50 m) & offering pedestal ledge (y = -2.55 m)
 * - Area 8 (Burial Chamber): flanking upper dais corners (y = -3.00 m), clear of the
 *   sarcophagus and its sliding lid path.
 *
 * Safe in headless Node/Vitest environments: browser mounting only runs when `window` exists.
 */

import * as THREE from 'three';
import { loadSection, sectionLoadRetry } from '../../core/sectionLoadRetry';
import { isPartStandIn, resolveObjectPartId, syncStandInFlags } from '../../parts/register';
import { TREASURY_PEDESTAL } from '../treasury/spec';
import { BURIAL_DAIS } from '../burial/spec';
import {
  loadTombProp,
  type LoadedTombProp,
  type TombPropId,
} from './loader';

export type WorldDressingPropId = Exclude<TombPropId, 'brush'>;

export interface WorldPropPlacement {
  readonly id: string;
  readonly propId: WorldDressingPropId;
  readonly area: 'treasury' | 'burial';
  readonly surface: string;
  /** World-space position where the prop's Y=0 base rests flush on the supporting flat surface. */
  readonly position: readonly [number, number, number];
  /** Yaw rotation around +Y in radians. */
  readonly rotationY: number;
  /** Uniform scale multiplier (1.0 = authored metric scale). */
  readonly scale: number;
}

const TREASURY_FLOOR_Y = -3.5;
const TREASURY_PEDESTAL_TOP_Y = Number(
  (TREASURY_PEDESTAL.baseCentre[1] + TREASURY_PEDESTAL.height).toFixed(4),
); // -2.55 m
const BURIAL_DAIS_TOP_Y = BURIAL_DAIS.platformTopY; // -3.0 m

export const WORLD_PROP_PLACEMENTS: readonly WorldPropPlacement[] = [
  // Area 4a — Treasury: pedestal ledge corner + open limestone floor pockets
  {
    id: 'treasury_pedestal_scarab',
    propId: 'scarab_relic',
    area: 'treasury',
    surface: 'treasury.pedestal.top',
    position: [
      Number((TREASURY_PEDESTAL.baseCentre[0] + 0.21).toFixed(4)),
      TREASURY_PEDESTAL_TOP_Y,
      Number((TREASURY_PEDESTAL.baseCentre[2] + 0.19).toFixed(4)),
    ],
    rotationY: -0.55,
    scale: 1.0,
  },
  {
    id: 'treasury_floor_offering_bowl',
    propId: 'offering_bowl',
    area: 'treasury',
    surface: 'treasury.floor',
    position: [7.98, TREASURY_FLOOR_Y, -38.82],
    rotationY: 0.42,
    scale: 1.0,
  },
  {
    id: 'treasury_floor_urn_terracotta',
    propId: 'urn_terracotta',
    area: 'treasury',
    surface: 'treasury.floor',
    position: [10.55, TREASURY_FLOOR_Y, -38.45],
    rotationY: -0.68,
    scale: 1.0,
  },

  // Area 8 — Burial Chamber: flanking upper dais corners (clear of sarcophagus & sliding lid)
  {
    id: 'burial_dais_fl_canopic_jar',
    propId: 'canopic_jar',
    area: 'burial',
    surface: 'burial.dais.upper_platform',
    position: [-1.48, BURIAL_DAIS_TOP_Y, -108.38],
    rotationY: 0.35,
    scale: 1.0,
  },
  {
    id: 'burial_dais_fr_canopic_jar',
    propId: 'canopic_jar',
    area: 'burial',
    surface: 'burial.dais.upper_platform',
    position: [1.48, BURIAL_DAIS_TOP_Y, -108.38],
    rotationY: -0.35,
    scale: 1.0,
  },
  {
    id: 'burial_dais_bl_offering_bowl',
    propId: 'offering_bowl',
    area: 'burial',
    surface: 'burial.dais.upper_platform',
    position: [-1.42, BURIAL_DAIS_TOP_Y, -111.35],
    rotationY: 0.6,
    scale: 1.0,
  },
  {
    id: 'burial_dais_br_urn_terracotta',
    propId: 'urn_terracotta',
    area: 'burial',
    surface: 'burial.dais.upper_platform',
    position: [1.42, BURIAL_DAIS_TOP_Y, -111.35],
    rotationY: -0.5,
    scale: 1.0,
  },
] as const;

export interface DressWorldPropsOptions {
  readonly baseUrl?: string;
  readonly placements?: readonly WorldPropPlacement[];
  readonly isDisposed?: () => boolean;
  /** Optional prop loader override for deterministic unit tests; defaults to `loadTombProp`. */
  readonly loadProp?: (id: TombPropId) => Promise<LoadedTombProp>;
}

export interface DressedWorldProps {
  readonly group: THREE.Group;
  readonly placements: readonly WorldPropPlacement[];
  readonly dispose: () => void;
}

/**
 * Loads each referenced Blender prop once and mounts all configured world placements
 * onto `parent`. Safe no-op in headless Node/Vitest environments.
 */
export async function dressWorldWithPropsInBrowser(
  parent: THREE.Object3D,
  options: DressWorldPropsOptions = {},
): Promise<DressedWorldProps | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return null;
  }
  const placements = options.placements ?? WORLD_PROP_PLACEMENTS;
  const uniqueIds = Array.from(new Set(placements.map((p) => p.propId)));
  const loadProp = options.loadProp ?? loadTombProp;
  const retryActive = sectionLoadRetry() !== null;

  const loadedMap = new Map<WorldDressingPropId, LoadedTombProp>();
  try {
    await Promise.all(
      uniqueIds.map(async (propId) => {
        if (retryActive) {
          // Live play (Ruling 538pa): retry refused prop downloads via loadSection without end so the
          // section's door stays shut and nothing partial or code-made is drawn while a file is refused.
          const asset = await loadSection(`props:${propId}`, () => loadProp(propId));
          loadedMap.set(propId, asset);
          return;
        }
        try {
          const asset = await loadSection(`props:${propId}`, () => loadProp(propId));
          loadedMap.set(propId, asset);
        } catch (err) {
          console.warn(`[props.dressWorld] failed to load ${propId}:`, err);
        }
      }),
    );
  } catch (err) {
    for (const asset of loadedMap.values()) asset.dispose();
    throw err;
  }

  if (options.isDisposed?.()) {
    for (const asset of loadedMap.values()) asset.dispose();
    return null;
  }

  const group = new THREE.Group();
  group.name = 'world_props_dressing';
  group.userData = { unit: 'props', builtBy: 'blender' };

  for (const placement of placements) {
    const template = loadedMap.get(placement.propId);
    if (!template) continue;
    const instance = template.group.clone(true);
    instance.name = placement.id;
    instance.position.set(placement.position[0], placement.position[1], placement.position[2]);
    instance.rotation.set(0, placement.rotationY, 0);
    instance.scale.setScalar(placement.scale);
    const resolved = resolveObjectPartId(instance, `tomb_prop_${placement.propId}`);
    const standin = isPartStandIn(resolved);
    instance.userData = {
      ...instance.userData,
      placementId: placement.id,
      area: placement.area,
      surface: placement.surface,
      ...(resolved ? { partId: resolved } : {}),
      isStandIn: standin,
      standin,
    };
    group.add(instance);
  }
  syncStandInFlags(group);

  parent.add(group);

  return {
    group,
    placements,
    dispose: () => {
      if (group.parent) group.parent.remove(group);
      for (const asset of loadedMap.values()) asset.dispose();
    },
  };
}

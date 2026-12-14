/**
 * Rough-tier distance-switched LOD manager for Gallery kings (Trial 149).
 *
 * - Film and preview tiers ALWAYS keep the full geometry (0 px impact).
 * - On rough tier, each registered king switches between its full BufferGeometry
 *   and decimated low BufferGeometry based on world-space camera distance with a
 *   hysteresis band [switchToFullM, switchToLowM] so it cannot flicker at the boundary.
 * - Swaps mesh.geometry in place on the existing Mesh/Material -> 0 extra draw calls
 *   and 0 extra shader programs.
 */
import * as THREE from 'three';

export interface KingLodEntry {
  readonly id: string;
  readonly mesh: THREE.Mesh;
  readonly fullGeom: THREE.BufferGeometry;
  readonly lowGeom: THREE.BufferGeometry;
  readonly worldCenter: THREE.Vector3;
  readonly switchToLowM: number;
  readonly switchToFullM: number;
  isLow: boolean;
  lastDistM: number;
}

export type KingLodMode = 'auto' | 'full' | 'low';

let activeTier = 'rough';
let lodMode: KingLodMode = 'auto';
const entries: KingLodEntry[] = [];
const _camPos = new THREE.Vector3();

function applyGeom(entry: KingLodEntry, useLow: boolean): void {
  if (entry.isLow === useLow) return;
  entry.isLow = useLow;
  entry.mesh.geometry = useLow ? entry.lowGeom : entry.fullGeom;
}

export function registerKingLod(opts: {
  id: string;
  mesh: THREE.Mesh;
  fullGeom: THREE.BufferGeometry;
  lowGeom: THREE.BufferGeometry;
  worldCenter: readonly [number, number, number];
  switchToLowM: number;
  switchToFullM: number;
}): () => void {
  const entry: KingLodEntry = {
    id: opts.id,
    mesh: opts.mesh,
    fullGeom: opts.fullGeom,
    lowGeom: opts.lowGeom,
    worldCenter: new THREE.Vector3(opts.worldCenter[0], opts.worldCenter[1], opts.worldCenter[2]),
    switchToLowM: opts.switchToLowM,
    switchToFullM: opts.switchToFullM,
    isLow: false,
    lastDistM: 0,
  };
  entries.push(entry);
  return () => {
    const idx = entries.indexOf(entry);
    if (idx >= 0) entries.splice(idx, 1);
  };
}

export function setKingLodTier(tier: string): void {
  activeTier = tier;
  if (activeTier !== 'rough') {
    for (const entry of entries) applyGeom(entry, false);
  }
}

export function setKingLodMode(mode: KingLodMode): void {
  lodMode = mode;
  if (mode === 'full') {
    for (const entry of entries) applyGeom(entry, false);
  } else if (mode === 'low' && activeTier === 'rough') {
    for (const entry of entries) applyGeom(entry, true);
  }
}

export function updateKingLods(camera: THREE.Camera): void {
  if (entries.length === 0) return;

  if (activeTier !== 'rough' || lodMode === 'full') {
    for (const entry of entries) applyGeom(entry, false);
    return;
  }

  camera.getWorldPosition(_camPos);

  if (lodMode === 'low') {
    for (const entry of entries) {
      entry.lastDistM = _camPos.distanceTo(entry.worldCenter);
      applyGeom(entry, true);
    }
    return;
  }

  for (const entry of entries) {
    const dist = _camPos.distanceTo(entry.worldCenter);
    entry.lastDistM = dist;
    if (!entry.isLow && dist >= entry.switchToLowM) {
      applyGeom(entry, true);
    } else if (entry.isLow && dist <= entry.switchToFullM) {
      applyGeom(entry, false);
    }
  }
}

export function getKingLodSnapshot(): Array<{
  id: string;
  tier: string;
  mode: KingLodMode;
  isLow: boolean;
  distM: number;
  switchToLowM: number;
  switchToFullM: number;
}> {
  return entries.map((e) => ({
    id: e.id,
    tier: activeTier,
    mode: lodMode,
    isLow: e.isLow,
    distM: Number(e.lastDistM.toFixed(3)),
    switchToLowM: e.switchToLowM,
    switchToFullM: e.switchToFullM,
  }));
}

if (typeof window !== 'undefined') {
  const w = window as unknown as Record<string, unknown>;
  w.__DTE_KING_LOD_STATE__ = getKingLodSnapshot;
  w.__DTE_KING_LOD_SET_MODE__ = setKingLodMode;
}

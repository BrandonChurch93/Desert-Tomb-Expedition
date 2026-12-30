/**
 * Order 420: One shared target picker for interaction prompts and E / trigger actions.
 *
 * Both `liveInteractionPrompts` and `interactLive` (`pressLive`) in `src/walk/live-step.ts`
 * delegate target selection here so what the prompt names is guaranteed to be what E or the
 * controller trigger does, and desktop prompts only appear for targets in the player's view.
 */
import type { ToolId, Vec3 } from '../hands/tools';
import { keyRoomSide } from '../scenes/colliders';
import { BURIAL_FIRE_TROUGHS, BURIAL_SARCOPHAGUS } from '../world/burial/spec';
import { GALLERY_TORCHES, type GalleryTorchSpec } from '../world/gallery/spec';
import { KEYROOM_TORCHES } from '../world/keyroom/spec';
import { PILLARS_MIRRORS, PILLARS_OIL_TROUGHS } from '../world/pillars/spec';
import {
  RAMP_AREA_ID,
  RAMP_BRAZIER,
  RAMP_TRAP_STONE,
  RAMP_WALL_TORCHES,
  isOnRampTrapStone,
} from '../world/ramp/spec';
import { isToolWithWalker } from './state-table';
import { canDesktopStrikeScorpion, chooseDesktopGalleryTarget } from './desktopEncounter';
import type { FullWalkState } from './simulation';

function withinPillarsOilReach(x: number, z: number): boolean {
  if (z <= -28.0 && Math.abs(x) <= 5.4) {
    for (const t of PILLARS_OIL_TROUGHS) {
      const halfX = t.size[0] * 0.5;
      const halfZ = t.size[2] * 0.5;
      const cx = Math.max(t.centre[0] - halfX, Math.min(t.centre[0] + halfX, x));
      const cz = Math.max(t.centre[2] - halfZ, Math.min(t.centre[2] + halfZ, z));
      if (Math.hypot(cx - x, cz - z) < 2.2) return true;
    }
  }
  return Math.hypot(0 - x, -29.8 - z) < 3.4;
}

function isNearBurialOilChannel(x: number, z: number): boolean {
  if (Math.hypot(-0.25 - x, -105.375 - z) < 3.8) return true;
  for (const t of Object.values(BURIAL_FIRE_TROUGHS)) {
    const dx = Math.max(0, Math.abs(x - t.centre[0]) - t.size[0] * 0.5);
    const dz = Math.max(0, Math.abs(z - t.centre[2]) - t.size[2] * 0.5);
    if (Math.hypot(dx, dz) <= 2.4) return true;
  }
  return false;
}

function isNearBurialSarcophagus(x: number, z: number, sarcophagusUnlocked: boolean): boolean {
  return (
    Math.hypot(0 - x, -109.6 - z) < 3.8 ||
    Math.hypot(-1.312 - x, -110.5 - z) < 3.5 ||
    Math.hypot(1.312 - x, -110.5 - z) < 3.5 ||
    (!sarcophagusUnlocked && Math.hypot(0 - x, -108.5 - z) <= 3.5)
  );
}

/**
 * Horizontal half-angle of the desktop forward view cone (~68 deg).
 * Covers a 16:9 desktop camera with margin for prop width and Gallery centre-aisle pillar torches
 * (~66 deg at 1.5 m approach), while rejecting off-screen / behind-the-shoulder targets like the
 * Entry Ramp brazier at (-0.59, -5.71) (72.5-99 deg off-axis, Order 420 F04).
 */
export const DESKTOP_VIEW_HALF_ANGLE_RAD = (68 * Math.PI) / 180;
const DESKTOP_VIEW_MIN_COS = Math.cos(DESKTOP_VIEW_HALF_ANGLE_RAD);

/** Tight horizontal overlap radius (m) where the walker is standing directly on the target; kept <= 0.45 m so props behind the walker's back never steal prompts (Order 420 F04/F07). */
export const DESKTOP_CLOSE_PROXIMITY_M = 0.45;

/**
 * Horizontal reach for lighting a Gallery wall torch by desktop E/click (Order 420).
 * Pillars sit at x = ±3.4 m spaced 3.5 m apart; 3.8 m lets a player walking down the centre aisle
 * (x = 0) see and light all 16 wall torches as they approach each bay (~66 deg, ~3.72 m) without
 * reaching across to neighboring bays.
 */
export const GALLERY_TORCH_REACH_M = 3.8;

/** Reach (horizontal) for lighting Ramp brazier and wall torches on desktop. */
export const PICKER_RAMP_FIRE_LIGHT_REACH_M = 2.6;
/** Reach (horizontal) for pressing the Ramp dart-trap raised stone with the pry bar. */
export const PICKER_RAMP_TRAP_PRYBAR_REACH_M = 2.6;
/** Reach (horizontal) for Hall of Pillars mirrors. */
export const PICKER_PILLARS_MIRROR_REACH_M = 2.2;
/** Reach (horizontal) for Key Room wall torches on desktop. */
export const PICKER_KEYROOM_WALL_TORCH_REACH_M = 2.85;
/** Reach (horizontal) for desktop tool pickups (including Key Room pedestal key). */
export const PICKER_DESKTOP_PICKUP_REACH_M = 3.2;

export type InteractionTargetKind =
  | 'camp_lamp'
  | 'camp_map'
  | 'tool_pickup'
  | 'camp_crate'
  | 'front_door_seal'
  | 'ramp_brazier'
  | 'ramp_wall_torch'
  | 'ramp_trap_stone'
  | 'pillars_oil'
  | 'pillars_mirror'
  | 'treasury_chest'
  | 'treasury_jewel'
  | 'treasury_wall'
  | 'treasury_prop'
  | 'bridge_chain'
  | 'bridge_oil'
  | 'keyroom_wall_torch'
  | 'keyroom_key'
  | 'keyroom_gears_jam'
  | 'keyroom_gears_pull'
  | 'gallery_scorpion'
  | 'gallery_wall_torch'
  | 'burial_oil'
  | 'burial_sarcophagus_unlock'
  | 'burial_sarcophagus_lid'
  | 'burial_mask';

export interface PickedInteractionTarget {
  kind: InteractionTargetKind;
  thing: ToolId;
  worldPosition: Vec3;
  distanceM: number;
  index?: number;
  toolId?: ToolId;
  propId?: string;
  promptText: string;
}

export interface PickTargetOptions {
  inSession: boolean;
  by?: { hand: 'main' | 'other'; at: Vec3; useOnly?: boolean; headHeightM?: number };
  eyeHeightM?: number;
  canTakeCampCrateTools?: () => boolean;
  canTakeTool?: (id: ToolId) => boolean;
  canStartEscape?: () => boolean;
}

function walkerHasCarriedLitTorch(state: FullWalkState): boolean {
  const torch = state.tools.inventory.torch;
  if (!torch.lit) return false;
  if (torch.location === 'main_hand' || torch.location === 'other_hand') return true;
  return torch.location === 'rides_at' && state.tools.torchHolderId === null;
}

function walkerHasHeldLitTorch(state: FullWalkState): boolean {
  const torch = state.tools.inventory.torch;
  return torch.lit && (torch.location === 'main_hand' || torch.location === 'other_hand');
}

function rampWalkerHasFlame(state: FullWalkState): boolean {
  const t = state.tools.inventory.torch;
  if (!t.lit) return false;
  if (t.location === 'main_hand' || t.location === 'other_hand') return true;
  return t.location === 'rides_at' && !state.tools.torchHolderId;
}

/**
 * Returns true when `targetPos` lies within the walker's horizontal forward view cone
 * (angle from walker.yaw <= maxAngleRad), or within `DESKTOP_CLOSE_PROXIMITY_M` when standing
 * directly against it. Used on desktop to suppress off-screen prompts (Order 420 F04).
 */
export function isTargetInWalkerView(
  walker: { x: number; z: number; yaw: number },
  targetPos: readonly [number, number] | readonly [number, number, number],
  maxAngleRad = DESKTOP_VIEW_HALF_ANGLE_RAD,
): boolean {
  const tx = targetPos[0];
  const tz = targetPos.length === 3 ? targetPos[2] : targetPos[1];
  const dx = tx - walker.x;
  const dz = tz - walker.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= DESKTOP_CLOSE_PROXIMITY_M) return true;
  const fx = -Math.sin(walker.yaw);
  const fz = -Math.cos(walker.yaw);
  const cosAngle = (dx * fx + dz * fz) / dist;
  const minCos = maxAngleRad === DESKTOP_VIEW_HALF_ANGLE_RAD ? DESKTOP_VIEW_MIN_COS : Math.cos(maxAngleRad);
  return cosAngle >= minCos;
}

/**
 * Finds the nearest unlit Gallery wall torch within `maxDistM`, optionally requiring
 * that it lie in the walker's forward view cone (desktop).
 */
export function findNearestUnlitGalleryTorchInView(
  walker: { x: number; z: number; yaw: number },
  litFlags: readonly boolean[],
  maxDistM: number,
  requireInView: boolean,
): GalleryTorchSpec | null {
  let best: GalleryTorchSpec | null = null;
  let bestDist = maxDistM;
  for (const t of GALLERY_TORCHES) {
    if (litFlags[t.index]) continue;
    const d = Math.hypot(walker.x - t.x, walker.z - t.z);
    if (d > bestDist) continue;
    if (requireInView && !isTargetInWalkerView(walker, [t.x, t.z])) continue;
    bestDist = d;
    best = t;
  }
  return best;
}

/**
 * Shared target picker for Area 3 (Entry Ramp): picks the single nearest in-reach (and on desktop,
 * in-view) ramp target among brazier, wall torches, and raised dart-trap stone.
 */
export function pickRampTarget(
  state: FullWalkState,
  inSession: boolean,
): PickedInteractionTarget | null {
  const m = state.mechanisms;
  if (state.areaId !== RAMP_AREA_ID || m.escapeActive) return null;
  const w = state.walker;
  const dist2d = (x: number, z: number) => Math.hypot(x - w.x, z - w.z);
  const hasFlame = rampWalkerHasFlame(state);

  let best: PickedInteractionTarget | null = null;
  const consider = (candidate: PickedInteractionTarget, reach: number) => {
    if (candidate.distanceM > reach) return;
    if (!inSession && !isTargetInWalkerView(w, candidate.worldPosition)) return;
    if (!best || candidate.distanceM < best.distanceM) {
      best = candidate;
    }
  };

  if (hasFlame && !m.rampBrazierLit) {
    const [bx, , bz] = RAMP_BRAZIER.centre;
    consider(
      {
        kind: 'ramp_brazier',
        thing: 'torch',
        worldPosition: [bx, RAMP_BRAZIER.firePoint[1], bz],
        distanceM: dist2d(bx, bz),
        promptText: 'E: Light brazier',
      },
      PICKER_RAMP_FIRE_LIGHT_REACH_M,
    );
  }

  if (hasFlame) {
    RAMP_WALL_TORCHES.forEach((t, i) => {
      if (m.rampWallTorchesLit[i]) return;
      consider(
        {
          kind: 'ramp_wall_torch',
          thing: 'torch',
          index: i,
          worldPosition: [t.centre[0], t.firePoint[1], t.centre[2]],
          distanceM: dist2d(t.centre[0], t.centre[2]),
          promptText: 'E: Light wall torch',
        },
        PICKER_RAMP_FIRE_LIGHT_REACH_M,
      );
    });
  }

  if (!m.dartStonePressed && isToolWithWalker(state.tools.inventory.prybar, false) && !isOnRampTrapStone(w.x, w.z)) {
    const [sx, sy, sz] = RAMP_TRAP_STONE.centre;
    consider(
      {
        kind: 'ramp_trap_stone',
        thing: 'prybar',
        worldPosition: [sx, sy + 0.55, sz],
        distanceM: dist2d(sx, sz),
        promptText: 'E: Press stone with pry bar',
      },
      PICKER_RAMP_TRAP_PRYBAR_REACH_M,
    );
  }

  return best;
}

/**
 * Shared target picker for Area 5 (Blade Bridge) on desktop: picks between the pull chain
 * and the oil basin (nearest in-view, in-reach).
 */
export function pickBridgeDesktopTarget(state: FullWalkState): PickedInteractionTarget | null {
  if (state.areaId !== '5') return null;
  const w = state.walker;
  const m = state.mechanisms;
  const dist2d = (x: number, z: number) => Math.hypot(x - w.x, z - w.z);
  const basinPos: Vec3 = [-1.75, -2.5, -55.2];
  const chainPos: Vec3 = [1.8, -2.0, -55.4];
  const basinDist = dist2d(basinPos[0], basinPos[2]);
  const chainDist = dist2d(chainPos[0], chainPos[2]);

  const canLightBasin =
    !m.bridgeOilBasinLit &&
    walkerHasHeldLitTorch(state) &&
    basinDist < 3.5;
  const canPullChain =
    !m.bridgeChainPulled &&
    chainDist < 3.5;

  if (canPullChain && (!canLightBasin || chainDist < basinDist)) {
    return {
      kind: 'bridge_chain',
      thing: 'prybar',
      worldPosition: chainPos,
      distanceM: chainDist,
      promptText: 'E: Pull bridge chain',
    };
  }
  if (canLightBasin) {
    return {
      kind: 'bridge_oil',
      thing: 'torch',
      worldPosition: basinPos,
      distanceM: basinDist,
      promptText: 'E: Light oil basin',
    };
  }
  return null;
}

/**
 * Shared target picker for Area 6 (Key Room) on desktop (Order 420 F07):
 * Resolves pedestal tomb key vs wall torches vs gears jam vs post-jam pry bar pull in one place,
 * so "E: Take the tomb key" NEVER lights a wall torch and "E: Light wall torch" ALWAYS lights the torch.
 */
export function pickKeyRoomDesktopTarget(
  state: FullWalkState,
  eyeHeightM = 1.65,
  takePrybarText = 'E: Take pry bar — doors stay open',
): PickedInteractionTarget | null {
  if (state.areaId !== '6') return null;
  const w = state.walker;
  const m = state.mechanisms;
  const dist2d = (x: number, z: number) => Math.hypot(x - w.x, z - w.z);

  // 1. Active trap: jamming gears takes top priority when in reach
  if (m.keyRoomTrapActive && !m.keyRoomGearsJammed) {
    const d = dist2d(-1.9, -68.8);
    if (d < 3.5) {
      return {
        kind: 'keyroom_gears_jam',
        thing: 'prybar',
        worldPosition: [-1.9, -2.0, -68.8],
        distanceM: d,
        promptText: 'E: Jam gears with pry bar',
      };
    }
  }

  // 2. Post-jam: pulling wedged pry bar free once doors are fully open
  if (
    m.keyRoomGearsJammed &&
    m.keyRoomDoorsLockedOpen &&
    m.keyRoomDoorDropProgress <= 0 &&
    state.tools.inventory.prybar.location === 'gear_recess'
  ) {
    const d = dist2d(-1.9, -68.8);
    if (d < 3.5) {
      return {
        kind: 'keyroom_gears_pull',
        thing: 'prybar',
        worldPosition: [-1.9, -2.0, -68.8],
        distanceM: d,
        promptText: takePrybarText,
      };
    }
  }

  // 3. Inside Key Room: compete pedestal tomb key vs unlit wall torches using ONE shared rule (F07)
  if (keyRoomSide(w.z) !== 1) return null;

  const keyOnPedestal = state.tools.inventory.key.location === 'pedestal';
  const kp = state.tools.positions.key;
  const keyDist = dist2d(kp[0], kp[2]);
  const keyInReach = keyOnPedestal && keyDist <= PICKER_DESKTOP_PICKUP_REACH_M;
  const keyInView = keyInReach && isTargetInWalkerView(w, kp);

  let bestTorchIdx = -1;
  let bestTorchDist = PICKER_KEYROOM_WALL_TORCH_REACH_M;
  if (!m.escapeActive && walkerHasHeldLitTorch(state)) {
    for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
      if (m.keyRoomWallTorchesLit[i]) continue;
      const flame = KEYROOM_TORCHES[i].flamePos;
      const d = dist2d(flame[0], flame[2]);
      if (d > bestTorchDist) continue;
      if (!isTargetInWalkerView(w, flame)) continue;
      bestTorchDist = d;
      bestTorchIdx = i;
    }
  }

  const torchCandidate: PickedInteractionTarget | null =
    bestTorchIdx >= 0
      ? {
          kind: 'keyroom_wall_torch',
          thing: 'torch',
          index: bestTorchIdx,
          worldPosition: [
            KEYROOM_TORCHES[bestTorchIdx].flamePos[0],
            Math.min(KEYROOM_TORCHES[bestTorchIdx].flamePos[1], w.y + eyeHeightM + 0.05),
            KEYROOM_TORCHES[bestTorchIdx].flamePos[2],
          ],
          distanceM: bestTorchDist,
          promptText: 'E: Light wall torch',
        }
      : null;

  const keyCandidate: PickedInteractionTarget | null = keyInView
    ? {
        kind: 'keyroom_key',
        thing: 'key',
        toolId: 'key',
        worldPosition: [kp[0], kp[1] + 0.35, kp[2]],
        distanceM: keyDist,
        promptText: 'E: Take the tomb key',
      }
    : null;

  if (torchCandidate && keyCandidate) {
    // Both are in view and in reach: pick the closer one (if torch is strictly closer, light torch;
    // otherwise take key). Both prompt and E use this exact same branch!
    return torchCandidate.distanceM < keyCandidate.distanceM ? torchCandidate : keyCandidate;
  }
  if (torchCandidate) return torchCandidate;
  if (keyCandidate) return keyCandidate;

  return null;
}

/**
 * Shared target picker for Area 7 (Gallery of Kings) on desktop (Order 420 + Ruling 538tg + Order 303):
 * Picks between giant scorpion strike and the 16 wall torches so prompt and E never disagree,
 * and all 16 wall torches prompt from the centre aisle as the player approaches them.
 */
export function pickGalleryDesktopTarget(
  state: FullWalkState,
  eyeHeightM = 1.65,
  strikePromptText = 'E: Strike scorpion with pry bar',
): PickedInteractionTarget | null {
  if (state.areaId !== '7') return null;
  const w = state.walker;
  const m = state.mechanisms;
  const scorpionActive = m.scorpionEmerged && !m.scorpionDefeated && !m.escapeActive;
  const carriedLitTorch = walkerHasCarriedLitTorch(state);

  const makeTorchTarget = (t: GalleryTorchSpec): PickedInteractionTarget => ({
    kind: 'gallery_wall_torch',
    thing: 'torch',
    index: t.index,
    worldPosition: [t.x, Math.min(t.firePoint[1], w.y + eyeHeightM + 0.05), t.z],
    distanceM: Math.hypot(w.x - t.x, w.z - t.z),
    promptText: 'E: Light wall torch',
  });

  if (scorpionActive) {
    // Ruling 538tg: delegate to chooseDesktopGalleryTarget first so DesktopEncounter.use,
    // liveInteractionPrompts, and interactLive always agree 100% at pillar 8/9 spots.
    const encChoice = chooseDesktopGalleryTarget(state);
    if (encChoice.kind === 'torch') {
      return makeTorchTarget(encChoice.torch);
    }

    if (canDesktopStrikeScorpion(state)) {
      const sp = m.scorpionPosition;
      return {
        kind: 'gallery_scorpion',
        thing: 'prybar',
        worldPosition: [sp[0], sp[1] + 0.9, sp[2]],
        distanceM: Math.hypot(sp[0] - w.x, sp[2] - w.z),
        promptText: strikePromptText,
      };
    }
  }

  // Outside active scorpion strike: nearest unlit wall torch in view and within reach
  if (!m.escapeActive && carriedLitTorch) {
    const nearest = findNearestUnlitGalleryTorchInView(w, m.galleryTorchesLit, GALLERY_TORCH_REACH_M, true);
    if (nearest) return makeTorchTarget(nearest);
  }

  return null;
}

/**
 * Shared target picker for Area 4 (Hall of Pillars) on desktop: oil troughs and 4 mirrors.
 */
export function pickPillarsDesktopTarget(state: FullWalkState): PickedInteractionTarget | null {
  const w = state.walker;
  const m = state.mechanisms;
  if (!m.pillarsOilLit && walkerHasHeldLitTorch(state) && withinPillarsOilReach(w.x, w.z)) {
    return {
      kind: 'pillars_oil',
      thing: 'torch',
      worldPosition: [0, -2.6, -29.8],
      distanceM: Math.hypot(-w.x, -29.8 - w.z),
      promptText: 'E: Light oil troughs',
    };
  }
  if (state.areaId === '4' && m.pillarsOilLit && !m.sunBeamHitsSeal) {
    let bestIdx = -1;
    let bestDist = PICKER_PILLARS_MIRROR_REACH_M;
    PILLARS_MIRRORS.forEach((mr, i) => {
      if (m.mirrorsAligned[i]) return;
      const d = Math.hypot(mr.centre[0] - w.x, mr.centre[2] - w.z);
      if (d <= bestDist && isTargetInWalkerView(w, mr.centre)) {
        bestDist = d;
        bestIdx = i;
      }
    });
    if (bestIdx >= 0) {
      const mr = PILLARS_MIRRORS[bestIdx];
      return {
        kind: 'pillars_mirror',
        thing: 'prybar',
        index: bestIdx,
        worldPosition: [mr.centre[0], mr.centre[1] + 0.3, mr.centre[2]],
        distanceM: bestDist,
        promptText: 'E: Turn mirror',
      };
    }
  }
  return null;
}

/**
 * Shared target picker for Area 8 (Burial Chamber) on desktop: oil channel, sarcophagus unlock,
 * sarcophagus lid slide, and golden mask lift.
 */
export function pickBurialDesktopTarget(state: FullWalkState): PickedInteractionTarget | null {
  const w = state.walker;
  const m = state.mechanisms;
  const atBurialEntrance =
    state.areaId === '8' || (state.areaId === '7' && Math.abs(w.x) <= 1.25 && w.z <= -102.5);
  if (atBurialEntrance && !m.burialOilLit && walkerHasHeldLitTorch(state) && isNearBurialOilChannel(w.x, w.z)) {
    return {
      kind: 'burial_oil',
      thing: 'torch',
      worldPosition: [-0.25, -2.5, -105.375],
      distanceM: Math.hypot(-0.25 - w.x, -105.375 - w.z),
      promptText: 'E: Light oil channel',
    };
  }
  if (state.areaId === '8' && m.burialOilLit && isNearBurialSarcophagus(w.x, w.z, m.sarcophagusUnlocked)) {
    const sc = BURIAL_SARCOPHAGUS.boxCentre;
    if (!m.sarcophagusUnlocked) {
      return {
        kind: 'burial_sarcophagus_unlock',
        thing: 'key',
        worldPosition: [sc[0], sc[1] + 0.5, sc[2]],
        distanceM: Math.hypot(sc[0] - w.x, sc[2] - w.z),
        promptText: 'E: Unlock sarcophagus',
      };
    }
    if (m.sarcophagusLidOpenProgress === 0) {
      return {
        kind: 'burial_sarcophagus_lid',
        thing: 'key',
        worldPosition: [sc[0], sc[1] + 0.5, sc[2]],
        distanceM: Math.hypot(sc[0] - w.x, sc[2] - w.z),
        promptText: 'E: Slide sarcophagus lid',
      };
    }
    if (m.sarcophagusLidOpenProgress >= 0.85 && !m.maskLifted && state.tools.inventory.mask.location === 'sarcophagus') {
      const mp = state.tools.positions.mask;
      return {
        kind: 'burial_mask',
        thing: 'mask',
        toolId: 'mask',
        worldPosition: [mp[0], mp[1] + 0.35, mp[2]],
        distanceM: Math.hypot(mp[0] - w.x, mp[2] - w.z),
        promptText: 'E: Lift golden mask',
      };
    }
  }
  return null;
}

/**
 * Single entry point for picking the primary area interaction target across Areas 3-8.
 * Used by both `liveInteractionPrompts` and `interactLive` (`pressLive`) and available to
 * `/root/treasury_unit_builder`'s hand-to-action routing table.
 */
export function pickPrimaryInteractionTarget(
  state: FullWalkState,
  opts: PickTargetOptions,
): PickedInteractionTarget | null {
  const eyeHeightM = opts.eyeHeightM ?? 1.65;
  if (state.areaId === RAMP_AREA_ID) {
    return pickRampTarget(state, opts.inSession);
  }
  if (!opts.inSession) {
    const pillars = pickPillarsDesktopTarget(state);
    if (pillars) return pillars;
    if (state.areaId === '5') return pickBridgeDesktopTarget(state);
    if (state.areaId === '6') return pickKeyRoomDesktopTarget(state, eyeHeightM);
    if (state.areaId === '7') {
      const gallery = pickGalleryDesktopTarget(state, eyeHeightM);
      if (gallery) return gallery;
      return pickBurialDesktopTarget(state);
    }
    if (state.areaId === '8') return pickBurialDesktopTarget(state);
  }
  return null;
}

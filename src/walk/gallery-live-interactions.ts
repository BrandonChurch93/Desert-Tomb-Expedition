// Separable live Area 7 (Gallery of Kings & Giant Scorpion) interaction rules for desktop and headset sessions.
// Plugs into interactLive() in src/walk/live-step.ts without touching input bindings, lighting, audio, or the visual rig.
// Layout positions come from world/layout.json via GALLERY_BOUNDS, GALLERY_TORCHES, and SCORPION_FIGHT_POS;
// reach, facing, and swing-cooldown thresholds below are explicitly builder-chosen (not kit values).

import { GALLERY_BOUNDS, GALLERY_TORCHES, type GalleryTorchSpec } from '../world/gallery/spec';
import type { Vec3 } from './state-table';
import type { WalkSimulation } from './simulation';
import type { LiveHand } from './live-step';

/**
 * Builder-chosen desktop horizontal reach (m) to light a single gallery wall sconce.
 * Strictly less than half the 3.5 m layout pillar spacing (1.75 m) so a press can never reach
 * neighbouring sconces, while covering the 0.80 m distance from layout path stops [±2.6, -3.5, z]
 * to sconces at [±3.4, -1.5, z]. Not a kit value.
 */
export const GALLERY_TORCH_DESKTOP_REACH_M = 1.6;

/**
 * Builder-chosen 3D reach (m) from a tracked hand holding a lit torch to a gallery wall sconce's
 * vertical shaft/flame span (y in [-1.95, -1.0] at [±3.4, z]). Not a kit value.
 */
export const GALLERY_TORCH_HAND_REACH_M = 0.65;

/**
 * Builder-chosen desktop horizontal reach (m) from walker position to m.scorpionPosition for a pry-bar strike.
 * Covers the 2.80 m horizontal distance from layout fight point [0, -3.5, -96.0] to SCORPION_FIGHT_POS [0, -2.9, -98.8],
 * while rejecting strikes from z = -94.85 (3.95 m) or right pillar 7 [2.6, -94.85] (4.73 m). Not a kit value.
 */
export const SCORPION_STRIKE_DESKTOP_REACH_M = 3.2;

/**
 * Builder-chosen 3D reach (m) from a tracked hand holding the pry bar to m.scorpionPosition,
 * accounting for the stated ~3.0 m scorpion body span. Not a kit value.
 */
export const SCORPION_STRIKE_HAND_REACH_M = 2.2;

/**
 * Builder-chosen minimum horizontal forward dot product for a desktop pry-bar strike (cos 60 deg = 0.5).
 * Prevents striking the scorpion while facing sideways or away. Not a kit value.
 */
export const SCORPION_STRIKE_MIN_FACING_DOT = 0.5;

/**
 * Builder-chosen swing cooldown (seconds) written to MechanismState.scorpionStrikeCooldownS after a valid hit
 * (30 ticks at 60 Hz) to prevent 0-tick spam defeats. Not a kit value.
 */
export const SCORPION_STRIKE_COOLDOWN_S = 0.5;

const SCONCE_SHAFT_MIN_Y = -1.95;
const SCONCE_FLAME_MAX_Y = -1.0;

function isInsideGalleryBounds(pos: Vec3): boolean {
  return (
    pos[0] >= GALLERY_BOUNDS.min[0] &&
    pos[0] <= GALLERY_BOUNDS.max[0] &&
    pos[1] >= GALLERY_BOUNDS.min[1] &&
    pos[1] <= GALLERY_BOUNDS.max[1] &&
    pos[2] >= GALLERY_BOUNDS.min[2] &&
    pos[2] <= GALLERY_BOUNDS.max[2]
  );
}

function horizontalFacingDot(walkerYaw: number, fromX: number, fromZ: number, toX: number, toZ: number): number {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-6) return 1;
  const fwdX = -Math.sin(walkerYaw);
  const fwdZ = -Math.cos(walkerYaw);
  return (fwdX * dx + fwdZ * dz) / dist;
}

function sconceDistance(torch: GalleryTorchSpec, walkerPos: Vec3, by?: LiveHand): number {
  if (by) {
    const clampedY = Math.max(SCONCE_SHAFT_MIN_Y, Math.min(SCONCE_FLAME_MAX_Y, by.at[1]));
    return Math.hypot(torch.x - by.at[0], clampedY - by.at[1], torch.z - by.at[2]);
  }
  return Math.hypot(torch.x - walkerPos[0], torch.z - walkerPos[2]);
}

function findNearestUnlitTorchInReach(
  litFlags: readonly boolean[],
  walkerPos: Vec3,
  by?: LiveHand,
): { torch: GalleryTorchSpec; dist: number } | null {
  const reach = by ? GALLERY_TORCH_HAND_REACH_M : GALLERY_TORCH_DESKTOP_REACH_M;
  let best: { torch: GalleryTorchSpec; dist: number } | null = null;
  for (const torch of GALLERY_TORCHES) {
    if (litFlags[torch.index]) continue;
    const dist = sconceDistance(torch, walkerPos, by);
    if (dist <= reach && (!best || dist < best.dist)) {
      best = { torch, dist };
    }
  }
  return best;
}

function isHoldingLitTorchInActiveHand(sim: WalkSimulation, by?: LiveHand): boolean {
  const torch = sim.state.tools.inventory.torch;
  if (!torch.lit) return false;
  if (by) {
    const expected = by.hand === 'main' ? 'main_hand' : 'other_hand';
    return torch.location === expected;
  }
  return torch.location === 'main_hand' || torch.location === 'other_hand';
}

function isHoldingPrybarInActiveHand(sim: WalkSimulation, by?: LiveHand): boolean {
  const prybar = sim.state.tools.inventory.prybar;
  if (by) {
    const expected = by.hand === 'main' ? 'main_hand' : 'other_hand';
    return prybar.location === expected;
  }
  return prybar.location === 'main_hand' || prybar.location === 'other_hand';
}

function prybarBlockedDetail(sim: WalkSimulation, by?: LiveHand): string {
  const loc = sim.state.tools.inventory.prybar.location;
  if (loc === 'rides_at') {
    return 'Pry bar is stowed on belt loop; hold the pry bar in hand to strike the scorpion';
  }
  if (by && (loc === 'main_hand' || loc === 'other_hand')) {
    return `Pry bar is in ${loc}, not the ${by.hand} hand`;
  }
  return 'Requires holding the pry bar in hand to strike the scorpion';
}

function isScorpionInStrikeEnvelope(sim: WalkSimulation, by?: LiveHand): { inEnvelope: boolean; facingDot: number } {
  const m = sim.state.mechanisms;
  if (!m.scorpionEmerged || m.scorpionDefeated) {
    return { inEnvelope: false, facingDot: -1 };
  }
  const w = sim.state.walker;
  const [sx, sy, sz] = m.scorpionPosition;
  const dx = sx - w.x;
  const dz = sz - w.z;
  const facingDot = horizontalFacingDot(w.yaw, w.x, w.z, sx, sz);

  if (by) {
    const handDist = Math.hypot(sx - by.at[0], sy - by.at[1], sz - by.at[2]);
    if (handDist > SCORPION_STRIKE_HAND_REACH_M) {
      return { inEnvelope: false, facingDot };
    }
    // Hand must reach forward toward the scorpion side of the walker, not behind the walker's back.
    const handForwardDot = (by.at[0] - w.x) * dx + (by.at[2] - w.z) * dz;
    if (handForwardDot <= 0) {
      return { inEnvelope: false, facingDot };
    }
    return { inEnvelope: true, facingDot };
  }

  const horizDist = Math.hypot(dx, dz);
  if (horizDist > SCORPION_STRIKE_DESKTOP_REACH_M) {
    return { inEnvelope: false, facingDot };
  }
  if (facingDot < SCORPION_STRIKE_MIN_FACING_DOT) {
    return { inEnvelope: false, facingDot };
  }
  return { inEnvelope: true, facingDot };
}

function resolveGalleryTorch(
  sim: WalkSimulation,
  torch: GalleryTorchSpec,
  by?: LiveHand,
): { action: string; detail: string } {
  if (!isHoldingLitTorchInActiveHand(sim, by)) {
    return {
      action: 'gallery_torch_blocked',
      detail: 'Requires a lit torch in the active hand to light a gallery wall sconce',
    };
  }
  const s = sim.state;
  s.mechanisms.galleryTorchesLit[torch.index] = true;
  if (s.stateId === 'keyroom_unlocked' || s.stateId === 'gallery_entry') {
    s.stateId = 'gallery_approaching';
  }
  return {
    action: 'light_gallery_torch',
    detail: `Lit gallery wall sconce (${torch.side} pillar ${torch.pillarNumber})`,
  };
}

function resolveScorpionStrike(sim: WalkSimulation, by?: LiveHand): { action: string; detail: string } {
  if (!isHoldingPrybarInActiveHand(sim, by)) {
    return {
      action: 'scorpion_strike_blocked',
      detail: prybarBlockedDetail(sim, by),
    };
  }
  const s = sim.state;
  const m = s.mechanisms;
  if (m.scorpionStrikeCooldownS > 0) {
    return {
      action: 'scorpion_strike_cooldown',
      detail: 'Pry bar swing still recovering',
    };
  }
  m.scorpionHitsTaken += 1;
  m.scorpionStrikeCooldownS = SCORPION_STRIKE_COOLDOWN_S;
  if (m.scorpionHitsTaken >= m.scorpionHitsRequired) {
    m.scorpionDefeated = true;
    s.stateId = 'gallery_scorpion_defeated';
    return {
      action: 'defeat_scorpion',
      detail: `Defeated giant scorpion after ${m.scorpionHitsTaken}/${m.scorpionHitsRequired} pry bar hits`,
    };
  }
  s.stateId = 'gallery_scorpion_fight';
  return {
    action: 'strike_scorpion',
    detail: `Struck giant scorpion with pry bar (${m.scorpionHitsTaken}/${m.scorpionHitsRequired})`,
  };
}

/**
 * Evaluates live Area 7 (Gallery of Kings) interactions:
 * 1. Lighting a single wall sconce in reach with a held lit torch (SP18; never lights neighbours).
 * 2. Striking the emerged giant scorpion with a held pry bar when timing, range, direction, and cooldown pass.
 * Returns null if the walker is outside Area 7 or neither target is in its valid envelope.
 */
export function tryInteractGalleryLive(
  sim: WalkSimulation,
  by?: LiveHand,
): { action: string; detail: string } | null {
  const s = sim.state;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  if (!isInsideGalleryBounds(pos)) return null;

  const torchCandidate = findNearestUnlitTorchInReach(s.mechanisms.galleryTorchesLit, pos, by);
  const scorpionCheck = isScorpionInStrikeEnvelope(sim, by);

  if (torchCandidate && scorpionCheck.inEnvelope) {
    if (by) {
      if (isHoldingPrybarInActiveHand(sim, by)) return resolveScorpionStrike(sim, by);
      if (isHoldingLitTorchInActiveHand(sim, by)) return resolveGalleryTorch(sim, torchCandidate.torch, by);
    } else {
      const torchDot = horizontalFacingDot(
        s.walker.yaw,
        pos[0],
        pos[2],
        torchCandidate.torch.x,
        torchCandidate.torch.z,
      );
      if (scorpionCheck.facingDot > torchDot) {
        return resolveScorpionStrike(sim, by);
      }
      return resolveGalleryTorch(sim, torchCandidate.torch, by);
    }
  }

  if (torchCandidate) {
    return resolveGalleryTorch(sim, torchCandidate.torch, by);
  }
  if (scorpionCheck.inEnvelope) {
    return resolveScorpionStrike(sim, by);
  }
  return null;
}

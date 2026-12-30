/**
 * Ruling 538ui (Job 494ww): remembered golden mask lift across the escape gate.
 *
 * When a lift press is refused ONLY because `canStartEscape()` is false, we remember
 * that one pending lift per `WalkSimulation` and execute it automatically on the first
 * tick the gate opens, provided:
 *   (a) squeeze or pinch (`mode === 'grip'`): the same hand is still closed and still
 *       passes the reach test;
 *   (b) controller trigger (`mode === 'trigger'`) or desktop key (`mode === 'key'`):
 *       the walker still passes the same reach and aim test and no more than 20 s of
 *       game time (`state.elapsedSeconds`, never wall clock) have passed.
 *
 * Letting go, leaving reach/aim, > 20 s of game time, restart/lower tick, or any
 * lift/location change drops the pending lift immediately.
 */

import type { FullWalkState, WalkSimulation } from '../../walk/simulation';
import { stepToolSystem, type Vec3 } from '../../hands/tools';
import { burialMaskHandReach } from './maskGrabReach';
import { pointsAtBurialMask, type LiveHand, type LiveInteractOptions } from '../../walk/live-step';

export const PENDING_MASK_LIFT_WINDOW_S = 20;

export type PendingMaskLiftMode = 'grip' | 'trigger' | 'key';

export interface PendingMaskLift {
  mode: PendingMaskLiftMode;
  reachKind: 'hand' | 'walker';
  hand?: 'main' | 'other';
  handKind?: 'controller' | 'hand';
  recordedTick: number;
  recordedElapsedS: number;
  canStartEscape: () => boolean;
}

const pendingBySim = new WeakMap<WalkSimulation, PendingMaskLift>();

function walkerNearSarcophagus(s: FullWalkState): boolean {
  if (s.areaId !== '8' || !s.mechanisms.burialOilLit) return false;
  const w = s.walker;
  return (
    Math.hypot(w.x - 0, w.z - -109.6) < 3.8 ||
    Math.hypot(w.x - -1.312, w.z - -110.5) < 3.5 ||
    Math.hypot(w.x - 1.312, w.z - -110.5) < 3.5
  );
}

function canLiftNow(s: FullWalkState, pending: PendingMaskLift): boolean {
  if (s.mechanisms.maskLifted) return false;
  if (s.tools.inventory.mask.location !== 'sarcophagus') return false;
  if (s.mechanisms.sarcophagusLidOpenProgress < 0.85) return false;
  if (s.tick < pending.recordedTick) return false;
  return true;
}

function executeLift(sim: WalkSimulation, eyeHeightM: number, hand?: 'main' | 'other'): { action: 'lift_mask'; detail: string } {
  pendingBySim.delete(sim);
  const s = sim.state;
  const w = s.walker;
  const pos: Vec3 = [w.x, w.y, w.z];
  const isBright = s.areaId === '1' || s.areaId === '2' || s.mechanisms.burialOilLit;
  sim.performAction({ kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start', hand });
  s.tools.doorSealMessages = [];
  stepToolSystem(s.tools, 0, pos, eyeHeightM, isBright);
  return { action: 'lift_mask', detail: 'Lifted golden burial mask — escape begins' };
}

export function clearPendingMaskLift(sim: WalkSimulation): void {
  pendingBySim.delete(sim);
}

export function rememberPendingMaskLift(
  sim: WalkSimulation,
  by: LiveHand | undefined,
  opts: LiveInteractOptions | undefined,
  reachKind: 'hand' | 'walker',
): void {
  const s = sim.state;
  if (!opts?.canStartEscape || s.mechanisms.maskLifted || s.tools.inventory.mask.location !== 'sarcophagus') {
    pendingBySim.delete(sim);
    return;
  }
  const mode: PendingMaskLiftMode = !by ? 'key' : by.useOnly ? 'trigger' : 'grip';
  pendingBySim.set(sim, {
    mode,
    reachKind,
    hand: by?.hand,
    handKind: by?.handKind,
    recordedTick: s.tick,
    recordedElapsedS: s.elapsedSeconds,
    canStartEscape: opts.canStartEscape,
  });
}

/** Called once per tick inside `stepLiveTicks` for remembered desktop-key (`E`) lifts. */
export function tryFirePendingDesktopMaskLift(sim: WalkSimulation, eyeHeightM: number): { action: 'lift_mask'; detail: string } | null {
  const pending = pendingBySim.get(sim);
  if (!pending) return null;
  const s = sim.state;
  if (!canLiftNow(s, pending)) {
    pendingBySim.delete(sim);
    return null;
  }
  if (pending.mode !== 'key') return null;
  if (s.elapsedSeconds - pending.recordedElapsedS > PENDING_MASK_LIFT_WINDOW_S) {
    pendingBySim.delete(sim);
    return null;
  }
  const w = s.walker;
  const mp = s.tools.positions.mask;
  const withinDesktopMaskReach = Math.hypot(w.x - mp[0], w.y + eyeHeightM * 0.5 - mp[1], w.z - mp[2]) <= 3.2;
  if (!walkerNearSarcophagus(s) && !withinDesktopMaskReach) {
    pendingBySim.delete(sim);
    return null;
  }
  if (!pending.canStartEscape()) return null;
  return executeLift(sim, eyeHeightM);
}

/** Called in `stepSessionFrame` before the events loop for remembered headset grip/pinch and controller trigger lifts. */
export function tryFirePendingSessionMaskLift(
  sim: WalkSimulation,
  eyeHeightM: number,
  closed: { main: boolean; other: boolean },
  handWorldAt: (slot: 'main' | 'other') => Vec3 | null,
  handForwardAt: (slot: 'main' | 'other') => Vec3 | undefined,
  interactOpts?: LiveInteractOptions,
): { hand: 'main' | 'other'; kind: 'grab' | 'use'; at: Vec3; action: 'lift_mask'; detail: string } | null {
  const pending = pendingBySim.get(sim);
  if (!pending) return null;
  const s = sim.state;
  if (!canLiftNow(s, pending)) {
    pendingBySim.delete(sim);
    return null;
  }
  if (pending.mode === 'key' || !pending.hand) return null;

  const hand = pending.hand;
  const at = handWorldAt(hand);
  const canStart = interactOpts?.canStartEscape ?? pending.canStartEscape;

  if (pending.mode === 'grip') {
    if (!closed[hand] || !at) {
      pendingBySim.delete(sim);
      return null;
    }
    const handInReach = burialMaskHandReach(
      at,
      s.tools.positions.mask,
      s.mechanisms.sarcophagusLidOpenProgress,
      s.tools.inventory.mask.location,
    ).inReach;
    const inReach = pending.reachKind === 'hand' ? handInReach : handInReach || walkerNearSarcophagus(s);
    if (!inReach) {
      pendingBySim.delete(sim);
      return null;
    }
    if (!canStart()) return null;
    const res = executeLift(sim, eyeHeightM, hand);
    return { hand, kind: 'grab', at, ...res };
  }

  // Controller trigger (`mode === 'trigger'`)
  if (s.elapsedSeconds - pending.recordedElapsedS > PENDING_MASK_LIFT_WINDOW_S) {
    pendingBySim.delete(sim);
    return null;
  }
  if (!walkerNearSarcophagus(s) || !at) {
    pendingBySim.delete(sim);
    return null;
  }
  const forward = handForwardAt(hand);
  if (
    pending.handKind === 'controller' &&
    !pointsAtBurialMask(s, { hand, at, useOnly: true, handKind: 'controller', forward })
  ) {
    pendingBySim.delete(sim);
    return null;
  }
  if (!canStart()) return null;
  const res = executeLift(sim, eyeHeightM, hand);
  return { hand, kind: 'use', at, ...res };
}

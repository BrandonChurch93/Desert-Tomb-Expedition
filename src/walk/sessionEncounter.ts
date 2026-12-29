// A session's pry-bar strike: the bar in the wearer's hand touches the creature while that hand moves fast enough.
// The touch is the desktop swing's own test, triangles against triangles (desktopEncounter.ts); the swing is the
// wearer's arm. No wall clock and no chance: the same samples end in the same state. Nothing here is a headset's number.
import { Box3, Matrix4, type Object3D } from 'three';
import type { Vec3 } from '../hands/tools';
import { bounds, forCollision, meshes } from './desktopEncounter';
import type { WalkSimulation } from './simulation';

/** Builder's number with no key in `config/showcase.json`. */
export const SESSION_SWING_MIN_MPS = 1.2;
/** As the desktop's recoil (desktopEncounter.ts, 0.55 s): no second hit counts before it is over. */
export const SESSION_HIT_RECOVER_S = 0.55;

/** True or false, or null where the bar or the creature has no visible hero mesh to touch with. */
export function barTouches(bar: Object3D, creature: Object3D): boolean | null {
  bar.updateWorldMatrix(true, true);
  creature.updateWorldMatrix(true, true);
  const bars = meshes(bar, (m) => m.userData.heroTool === true && m.userData.toolId === 'prybar');
  const parts = meshes(creature, (m) => m.userData.heroAsset === 'blender_scorpion_r1');
  if (!bars.length || !parts.length) return null;
  const barBox = new Box3(), partBox = new Box3(), relative = new Matrix4();
  for (const b of bars) {
    bounds(b, barBox);
    for (const p of parts) {
      if (!bounds(p, partBox).intersectsBox(barBox)) continue;
      relative.copy(p.matrixWorld).invert().multiply(b.matrixWorld);
      if (forCollision(p.geometry).tree.intersectsGeometry(forCollision(b.geometry).geometry, relative)) return true;
    }
  }
  return false;
}

export class SessionEncounter {
  /** The bar's hand in the session's floor space at the last stepped frame. */
  private last: Vec3 | null = null;
  private touching: boolean | null = null;
  private readyTick = -Infinity;
  reset(): void { this.last = null; this.touching = null; this.readyTick = -Infinity; }

  /**
   * Once in each stepped frame, after its ticks. `handLocal` is the bar's hand in the session's floor space, or
   * null when no tracked hand holds the bar. `touch` is asked only while a strike could count.
   */
  step(sim: WalkSimulation, handLocal: Vec3 | null, ticks: number, touch: () => boolean | null): 'hit' | 'defeated' | null {
    const s = sim.state, m = s.mechanisms;
    const prev = this.last, was = this.touching;
    this.last = handLocal ? [handLocal[0], handLocal[1], handLocal[2]] : null;
    if (!handLocal || ticks <= 0 || s.areaId !== '7' || !m.scorpionEmerged || m.scorpionDefeated || m.escapeActive) {
      this.touching = null;
      return null;
    }
    const now = touch();
    this.touching = now;
    // Order 254: allow fast point-blank swings even when the bar already overlaps the scorpion
    // (touching, between claws, beside body), while still rejecting first samples, missing meshes,
    // slow/resting hands, and any second hit inside the recoil window.
    if (now !== true || was === null || !prev || s.tick < this.readyTick) return null;
    const speed = (Math.hypot(handLocal[0] - prev[0], handLocal[1] - prev[1], handLocal[2] - prev[2]) * s.tickHz) / ticks;
    if (speed < SESSION_SWING_MIN_MPS) return null;
    if (!sim.performAction({ kind: 'action', action: 'strike_scorpion' })) return null;
    this.readyTick = s.tick + Math.round(SESSION_HIT_RECOVER_S * s.tickHz);
    if (!m.scorpionDefeated) return 'hit';
    sim.performAction({ kind: 'action', action: 'transition_state', targetStateId: 'gallery_scorpion_defeated' });
    return 'defeated';
  }
}

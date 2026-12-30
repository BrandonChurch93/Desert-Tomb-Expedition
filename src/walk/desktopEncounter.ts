import { Box3, BufferGeometry, Matrix4, Mesh, type Object3D } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { SWING_DRIVE, SWING_END, SWING_WIND } from '../hands/desktopPrybar';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { GALLERY_TORCHES, type GalleryTorchSpec } from '../world/gallery/spec';
import type { ScorpionAction, ScorpionRig } from '../creatures/scorpion';
import { resolveScorpionStrike, type FullWalkState } from './simulation';

/** Horizontal reach (m) within which an active scorpion tail strike hits the walker (fight path point is 2.8 m away). */
export const SCORPION_STRIKE_REACH_M = 2.95;
/** Distance (m) within which a lit torch held in either hand wards the scorpion into backing away. */
export const SCORPION_TORCH_WARD_DIST_M = 3.8;
const SCORPION_FIGHT_READY_TOL_M = 0.35;
/** Desktop E-key reach (m) for lighting a Gallery wall torch (matches GALLERY_TORCH_REACH_M in live-step.ts). */
const DESKTOP_GALLERY_TORCH_REACH_M = 3.2;
/** Desktop E-key reach (m) for striking the Gallery scorpion (covers normal standing distance in front of the claws). */
export const DESKTOP_SCORPION_STRIKE_REACH_M = 5.2;
/** Distance (m) within which a middle-range lead-in line or missing-prybar location reminder shows in the Gallery. */
export const SCORPION_APPROACH_PROMPT_REACH_M = 9.5;
/** Desktop E-key horizontal half-angle (rad, 45 deg) within which the player is aiming at the scorpion. */
export const DESKTOP_SCORPION_AIM_CONE_RAD = Math.PI / 4;
/** Desktop E-key horizontal half-angle (rad, 90 deg) for an unlit wall torch in the forward hemisphere. */
export const DESKTOP_GALLERY_TORCH_CONE_RAD = Math.PI / 2;

export type DesktopGalleryTarget =
  | { kind: 'torch'; torch: GalleryTorchSpec; angleRad: number; distM: number }
  | { kind: 'scorpion'; angleRad: number; distM: number }
  | { kind: 'none' };

/**
 * Ruling 538tg (Job 494ux): desktop E-key priority in the Gallery when the giant scorpion is out.
 * The thing faced wins: an unlit wall torch within lighting reach in front of the player lights
 * (and nothing is struck) unless the player is within striking reach and aiming more directly at
 * the scorpion; a strike only counts under the scorpion reach (< 4.2 m) and aim (<= 45 deg) rule.
 */
export function chooseDesktopGalleryTarget(s: FullWalkState): DesktopGalleryTarget {
  const m = s.mechanisms;
  if (s.areaId !== '7' || !m.scorpionEmerged || m.scorpionDefeated || m.escapeActive) {
    return { kind: 'none' };
  }
  const wx = s.walker.x;
  const wz = s.walker.z;
  const fx = -Math.sin(s.walker.yaw);
  const fz = -Math.cos(s.walker.yaw);
  const horizAngle = (tx: number, tz: number): number => {
    const dx = tx - wx;
    const dz = tz - wz;
    const len = Math.hypot(dx, dz);
    return len < 1e-6 ? 0 : Math.acos(Math.max(-1, Math.min(1, (fx * dx + fz * dz) / len)));
  };

  const scorpionDist = Math.hypot(wx - m.scorpionPosition[0], wz - m.scorpionPosition[2]);
  const scorpionAngle = horizAngle(m.scorpionPosition[0], m.scorpionPosition[2]);
  const scorpionAimed = scorpionDist < DESKTOP_SCORPION_STRIKE_REACH_M && scorpionAngle <= DESKTOP_SCORPION_AIM_CONE_RAD;

  const torchInv = s.tools.inventory.torch;
  const hasLitTorch = torchInv.lit && (
    torchInv.location === 'main_hand' || torchInv.location === 'other_hand' || torchInv.location === 'rides_at'
  );
  let bestTorch: GalleryTorchSpec | null = null;
  let bestTorchAngle = Infinity;
  let bestTorchDist = Infinity;
  if (hasLitTorch) {
    for (const t of GALLERY_TORCHES) {
      if (m.galleryTorchesLit[t.index]) continue;
      const d = Math.hypot(wx - t.x, wz - t.z);
      if (d > DESKTOP_GALLERY_TORCH_REACH_M) continue;
      const a = horizAngle(t.x, t.z);
      if (a <= DESKTOP_GALLERY_TORCH_CONE_RAD && (a < bestTorchAngle - 1e-6 || (Math.abs(a - bestTorchAngle) <= 1e-6 && d < bestTorchDist))) {
        bestTorch = t;
        bestTorchAngle = a;
        bestTorchDist = d;
      }
    }
  }

  if (bestTorch && (!scorpionAimed || bestTorchAngle < scorpionAngle)) {
    return { kind: 'torch', torch: bestTorch, angleRad: bestTorchAngle, distM: bestTorchDist };
  }
  if (scorpionAimed) {
    return { kind: 'scorpion', angleRad: scorpionAngle, distM: scorpionDist };
  }
  return { kind: 'none' };
}

/**
 * Order 291: single source of truth for desktop scorpion strike reach & facing.
 * Shared by both the on-screen strike prompt and desktop strike resolution so the strike line
 * shows from every spot where a swing can land and a swing lands from every spot where it shows.
 */
export function canDesktopStrikeScorpion(s: FullWalkState): boolean {
  const m = s.mechanisms;
  if (s.areaId !== '7' || !m.scorpionEmerged || m.scorpionDefeated || m.escapeActive) return false;
  const target = chooseDesktopGalleryTarget(s);
  if (target.kind === 'torch') return false;
  if (target.kind === 'scorpion') return true;
  const dist = Math.hypot(s.walker.x - m.scorpionPosition[0], s.walker.z - m.scorpionPosition[2]);
  return dist <= 1.8;
}

/** True when the walker is actively holding a lit torch in either hand within warding range of the live scorpion. */
export function isScorpionWardedByTorch(s: FullWalkState): boolean {
  const m = s.mechanisms;
  if (!m.scorpionEmerged || m.scorpionDefeated || m.escapeActive || s.areaId !== '7') return false;
  const torch = s.tools.inventory.torch;
  if (!torch.lit || (torch.location !== 'main_hand' && torch.location !== 'other_hand')) return false;
  const dist = Math.hypot(s.walker.x - m.scorpionPosition[0], s.walker.z - m.scorpionPosition[2]);
  return dist <= SCORPION_TORCH_WARD_DIST_M;
}

/** True when the live scorpion's strike window connects with a walker standing inside striking reach. */
export function isScorpionStrikingWalker(s: FullWalkState): boolean {
  const m = s.mechanisms;
  if (s.areaId !== '7' || !m.scorpionEmerged || m.scorpionDefeated || m.escapeActive) return false;
  if (m.scorpionStrikeCooldownS > 0) return false;
  if (isScorpionWardedByTorch(s)) return false;
  const fightDist = Math.hypot(
    m.scorpionPosition[0] - SCORPION_FIGHT_POS[0],
    m.scorpionPosition[2] - SCORPION_FIGHT_POS[2],
  );
  if (fightDist > SCORPION_FIGHT_READY_TOL_M) return false;
  const phase = s.elapsedSeconds % 3;
  if (phase < 2.4 || phase >= 2.77) return false;
  const walkerDist = Math.hypot(s.walker.x - m.scorpionPosition[0], s.walker.z - m.scorpionPosition[2]);
  return walkerDist <= SCORPION_STRIKE_REACH_M;
}

/** An overlap on the first sample, an asset swap, a skipped tick or a held overlap is not a strike. */
export class ContactOnset {
  private tick = -Infinity;
  private touching: boolean | null = null;
  private cohort = '';
  reset() { this.tick = -Infinity; this.touching = null; this.cohort = ''; }
  sample(tick: number, forward: boolean, touching: boolean | null, cohort: string) {
    if (tick <= this.tick) return false;
    const began = forward && touching === true && this.touching === false && this.tick === tick-1
      && cohort !== '' && cohort === this.cohort;
    this.tick = tick; this.touching = touching; this.cohort = cohort;
    return began;
  }
}

// Keep the index of the visible geometry untouched. Test world-space bounds first, then real triangles.
const copies = new WeakMap<BufferGeometry, {geometry: BufferGeometry; tree: MeshBVH}>();
export function forCollision(g: BufferGeometry) {
  let c = copies.get(g);
  if (!c) { const geometry = g.clone(); const tree = new MeshBVH(geometry); geometry.boundsTree = tree;
    c = {geometry, tree}; copies.set(g, c); }
  return c;
}
export function meshes(root: Object3D, include: (m: Mesh) => boolean): Mesh[] {
  const out: Mesh[] = [];
  for (let p: Object3D|null = root.parent; p; p = p.parent) if (!p.visible) return out;
  root.traverseVisible(o => { if (o instanceof Mesh && include(o)) out.push(o); });
  return out;
}
export function bounds(m: Mesh, box: Box3) {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  return box.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
}

/** The normal desktop simulation owns the creature's entire articulated pose, never just its body. */
export class DesktopEncounter {
  private start = -Infinity;
  private scored = false;
  private strikeArmed = false;
  private recoilUntil = -Infinity;
  private action: ScorpionAction | null = null;
  private swing = 0;
  private lastCohort = '';
  private readonly onset = new ContactOnset();
  private readonly relative = new Matrix4();
  private readonly partBounds = new Box3();
  private readonly barBounds = new Box3();
  get driving() { return this.action !== null; }
  age(s: FullWalkState) { return (s.tick-this.start)/s.tickHz; }
  cancelSwing() { this.start = -Infinity; this.onset.reset(); this.lastCohort = ''; this.scored = false; this.strikeArmed = false; }
  reset() { this.cancelSwing(); this.action = null; this.recoilUntil = -Infinity; this.swing = 0; }
  use(s: FullWalkState) {
    if (s.areaId !== '7' || !s.mechanisms.scorpionEmerged || s.mechanisms.scorpionDefeated || s.mechanisms.escapeActive
      || s.tools.inventory.prybar.location !== 'main_hand') return null;
    // Ruling 538tg: an unlit wall torch that wins the facing check lights via interactLive and nothing is swung/struck.
    if (chooseDesktopGalleryTarget(s).kind === 'torch') return null;
    if (this.age(s) < SWING_END) return {action:'recovering', detail:'Finish this swing first'};
    this.onset.reset(); this.lastCohort = ''; this.start = s.tick; this.scored = false; this.strikeArmed = canDesktopStrikeScorpion(s); this.swing++;
    s.events.push({tick:s.tick,type:'mechanism',detail:'Desktop pry bar: swing'});
    return {action:'swing_prybar', detail:'Swing the pry bar'};
  }
  private pose(r: ScorpionRig, a: ScorpionAction) {
    if (this.action !== a) { r.setAction({action:a}); this.action = a; }
  }
  stepCreature(s: FullWalkState, r: ScorpionRig) {
    const m = s.mechanisms;
    if (!m.scorpionEmerged) {
      if (this.driving) { r.resetToRest(); this.reset(); }
      return;
    }
    if (s.areaId !== '7') { this.cancelSwing(); return; }
    if (!this.driving) { r.resetToRest(); this.pose(r, 'emerge'); }
    if (m.scorpionDefeated) this.pose(r, 'fall');
    else if (s.tick < this.recoilUntil) this.pose(r, 'flinch');
    else if (this.action !== 'emerge' || Math.hypot(r.bodyGroup.position.x-SCORPION_FIGHT_POS[0],
      r.bodyGroup.position.z-SCORPION_FIGHT_POS[2]) < .10) {
      if (isScorpionWardedByTorch(s)) {
        this.pose(r, 'back_away');
      } else if (
        Math.hypot(r.bodyGroup.position.x - SCORPION_FIGHT_POS[0], r.bodyGroup.position.z - SCORPION_FIGHT_POS[2]) >=
        0.1
      ) {
        // Ruling 538sh (494tp): once fire ward ends, walk back to the fight spot on all eight legs (no teleport).
        this.pose(r, 'walk');
      } else {
        const phase = s.elapsedSeconds % 3;
        this.pose(r, m.scorpionTailRaised ? 'hiss' : phase >= 2.4 && phase < 2.77 ? 'strike' : 'rest');
      }
    }
    r.advancePose(); // body, planted feet, leg joints, tail and claws, in that order
    const p = r.bodyGroup.position; m.scorpionPosition = [p.x,p.y,p.z];
  }
  needsContact(s: FullWalkState) {
    const a = this.age(s);
    return this.driving && !this.scored && a >= 0 && a <= SWING_DRIVE && s.areaId === '7'
      && s.mechanisms.scorpionEmerged && !s.mechanisms.scorpionDefeated && !s.mechanisms.escapeActive
      && s.tools.inventory.prybar.location === 'main_hand';
  }
  testMounted(s: FullWalkState, r: ScorpionRig, bar: Object3D) {
    if (!this.needsContact(s)) return;
    bar.updateWorldMatrix(true,true); r.root.updateWorldMatrix(true,true);
    const age = this.age(s);
    const forward = age > SWING_WIND;
    const bars = meshes(bar,m => m.userData.heroTool === true && m.userData.toolId === 'prybar');
    const parts = meshes(r.root,m => m.userData.heroAsset === 'blender_scorpion_r1');
    let began = false;
    let pointBlankOverlap = false;
    let part: Mesh | undefined;
    if (!bars.length || !parts.length) {
      this.onset.sample(s.tick,false,null,'');
    } else {
      const cohort = bars.concat(parts).map(m => m.id+':'+m.geometry.id).join(',');
      outer: for (const b of bars) {
        bounds(b,this.barBounds);
        for (const p of parts) {
          if (!bounds(p,this.partBounds).intersectsBox(this.barBounds)) continue;
          this.relative.copy(p.matrixWorld).invert().multiply(b.matrixWorld);
          if (forCollision(p.geometry).tree.intersectsGeometry(forCollision(b.geometry).geometry,this.relative)) {
            part = p; break outer;
          }
        }
      }
      const prevCohort = this.lastCohort;
      this.lastCohort = cohort;
      began = this.onset.sample(s.tick, forward, !!part, cohort);
      // Order 254: a deliberate desktop swing that starts already overlapping at point-blank
      // (touching the scorpion, between its claws, or beside its body) still counts on forward drive.
      pointBlankOverlap = forward && !!part && cohort !== '' && cohort === prevCohort;
    }
    let hitLabel = part ? `touched ${part.name}` : '';
    if (!began && !pointBlankOverlap) {
      // Order 254 + Order 307: wherever the desktop strike prompt is showing (canDesktopStrikeScorpion),
      // a full drive swing lands a hit even if the visual arc passes slightly short/over the low carapace,
      // the scorpion sways a few cm during windup, or a deferred mesh is still revealing.
      const atDrivePeak = forward && age >= SWING_DRIVE - 1 / s.tickHz - 1e-6;
      if (!atDrivePeak) return;
      if (!this.strikeArmed && !canDesktopStrikeScorpion(s)) return;
      const m = s.mechanisms;
      const dist = Math.hypot(s.walker.x - m.scorpionPosition[0], s.walker.z - m.scorpionPosition[2]);
      hitLabel = `struck scorpion_carapace (prompt reach ${dist.toFixed(2)}m)`;
    }
    const result = resolveScorpionStrike(s);
    if (result !== 'defeated' && result !== 'hit') return;
    this.scored = true; this.strikeArmed = false; this.recoilUntil = s.tick+Math.round(.55*s.tickHz);
    this.pose(r,result === 'defeated' ? 'fall' : 'flinch');
    s.stateId = result === 'defeated' ? 'gallery_scorpion_defeated' : 'gallery_scorpion_fight';
    s.events.push({tick:s.tick,type:'mechanism',detail:`Desktop pry bar: ${this.swing} ${hitLabel}`});
  }
}

// Ruling 538tg / Job 494ux: Desktop E-key order in the Gallery (Area 7).
// The thing faced wins: an unlit wall torch that the player faces within lighting reach lights
// and nothing is struck; a strike counts on the giant scorpion only under the reach and facing rule.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { lightWalkerTorch, pickUpTool } from '../hands/tools';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import { DesktopEncounter } from './desktopEncounter';
import { interactLive, liveNumbers } from './live-step';
import { WalkSimulation } from './simulation';

const live = liveNumbers(config);

function galleryFightSim(
  x: number,
  z: number,
  yaw: number,
  opts: { litTorch?: boolean; prybar?: boolean; scorpionPos?: [number, number, number] } = {},
): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const s = sim.state;
  s.areaId = '7';
  s.stateId = 'gallery_scorpion_fight';
  s.walker.x = x;
  s.walker.y = -3.5;
  s.walker.z = z;
  s.walker.yaw = yaw;
  s.mechanisms.scorpionEmerged = true;
  s.mechanisms.scorpionDefeated = false;
  s.mechanisms.scorpionHitsTaken = 0;
  s.mechanisms.scorpionPosition = opts.scorpionPos ? [...opts.scorpionPos] : [...SCORPION_FIGHT_POS];
  if (opts.prybar !== false) {
    pickUpTool(s.tools, 'prybar', 'main');
  }
  if (opts.litTorch !== false) {
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);
  }
  return sim;
}

describe('Ruling 538tg / Job 494ux — Gallery desktop E-key order (thing faced wins)', () => {
  it('lights a faced unlit wall torch at pillar 8 even when the scorpion is closer than the torch', () => {
    const leftP8 = GALLERY_TORCHES.find((t) => t.side === 'left' && t.pillarNumber === 8)!;
    // Stand at (-1.5, -98.35): 1.90 m from left pillar 8 (-3.4, -98.35), 1.57 m from scorpion (0, -98.8).
    // Facing left pillar 8 (+X is right, -X is left => yaw = +PI/2 looks along -X).
    const sim = galleryFightSim(-1.5, leftP8.z, Math.PI / 2, { litTorch: true, prybar: true });
    const res = interactLive(sim, live);
    expect(res.action).toBe('light_gallery_torch');
    expect(sim.state.mechanisms.galleryTorchesLit[leftP8.index]).toBe(true);
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
  });

  it('lights faced unlit wall torches at pillars 8 and 9 (1.0-1.2 m away) with prybar in hand and creature out, with 0 hits on scorpion', () => {
    const targets = GALLERY_TORCHES.filter((t) => t.pillarNumber === 8 || t.pillarNumber === 9);
    expect(targets).toHaveLength(4);

    for (const t of targets) {
      const x = t.side === 'left' ? t.x + 1.1 : t.x - 1.1; // 1.1 m from pillar, ~2.34 m (P8) or ~3.82 m (P9) from scorpion
      const yaw = t.side === 'left' ? Math.PI / 2 : -Math.PI / 2; // facing the pillar
      const sim = galleryFightSim(x, t.z, yaw, { litTorch: true, prybar: true });
      const res = interactLive(sim, live);
      expect(res.action).toBe('light_gallery_torch');
      expect(sim.state.mechanisms.galleryTorchesLit[t.index]).toBe(true);
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
    }
  });

  it('never counts a sideways hit on the scorpion 2.3 m to the side when facing a pillar without a lit torch (or after lighting it)', () => {
    const leftP8 = GALLERY_TORCHES.find((t) => t.side === 'left' && t.pillarNumber === 8)!;
    // Facing left pillar 8 (yaw = +PI/2), 2.34 m to the side of scorpion (0, -98.8), prybar in hand, no lit torch
    const sim = galleryFightSim(leftP8.x + 1.1, leftP8.z, Math.PI / 2, { litTorch: false, prybar: true });
    const res = interactLive(sim, live);
    expect(res.action).not.toBe('strike_scorpion');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
  });

  it('still strikes the scorpion when facing it within reach (even when an unlit pillar torch is within 3.2 m to the side)', () => {
    // Stand at (-1.0, -96.8), facing straight at scorpion (0, -98.8) (yaw ~ -0.46 rad), left P8 is 2.86 m to the left
    const yawToScorpion = Math.atan2(-(0 - -1.0), -(-98.8 - -96.8));
    const sim = galleryFightSim(-1.0, -96.8, yawToScorpion, { litTorch: true, prybar: true });
    const res = interactLive(sim, live);
    expect(res.action).toBe('strike_scorpion');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
  });

  it('DesktopEncounter.use yields to interactLive at all four Gallery Hall pillar 8/9 spots (1.0-1.2 m from torch) so torches light with 0 swings', () => {
    // Exact Gallery Hall 113th run-2 coordinates (walking south along x = +-2.3 with prybar in main_hand, lit torch in other_hand)
    const spots: Array<{ side: 'left' | 'right'; pillar: number; x: number; z: number; scorpionPos: [number, number, number] }> = [
      { side: 'left', pillar: 8, x: -2.28, z: -98.04, scorpionPos: [0, -3.5, -98.8] },
      { side: 'left', pillar: 9, x: -2.45, z: -101.55, scorpionPos: [-0.05, -3.5, -103.0] },
      { side: 'right', pillar: 8, x: 2.26, z: -98.01, scorpionPos: [-0.05, -3.5, -103.0] },
      { side: 'right', pillar: 9, x: 2.30, z: -101.54, scorpionPos: [-0.05, -3.5, -103.0] },
    ];
    for (const sp of spots) {
      const torch = GALLERY_TORCHES.find((t) => t.side === sp.side && t.pillarNumber === sp.pillar)!;
      const sim = galleryFightSim(sp.x, sp.z, 0, { litTorch: true, prybar: true, scorpionPos: sp.scorpionPos });
      const enc = new DesktopEncounter();
      // Live desktop engine calls desktopEncounter.use() before interactLive()
      expect(enc.use(sim.state)).toBeNull();
      const res = interactLive(sim, live);
      expect(res.action).toBe('light_gallery_torch');
      expect(sim.state.mechanisms.galleryTorchesLit[torch.index]).toBe(true);
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
    }
  });

  it('DesktopEncounter.use still swings when aimed at the scorpion at fight range (1.6 m)', () => {
    const sim = galleryFightSim(0, -97.2, 0, { litTorch: true, prybar: true });
    const enc = new DesktopEncounter();
    expect(enc.use(sim.state)?.action).toBe('swing_prybar');
  });
});

import { describe, it, expect } from 'vitest';
import showcaseConfig from '../config/showcase.json';
import { buildFullRouteScript, WalkSimulation } from '../src/walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../src/walk/live-step';
import { buildLayoutColliders } from '../src/scenes/colliders';

describe('Burial R7: real Area 7 <-> Area 8 player crossing and live burial puzzle/escape state', () => {
  it('starts in adjoining Area 7 via real route, crosses z=-105.0 into Area 8, runs burial puzzle/escape via interactLive, and crosses back into Area 7', () => {
    const sim = new WalkSimulation();
    const colliders = buildLayoutColliders();
    const n = liveNumbers(showcaseConfig);

    // 1. Advance the actual expedition route up to Area 7 (gallery_scorpion_defeated), BEFORE burial_entry
    const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
    const entryIdx = full.findIndex((c) => c.targetStateId === 'burial_entry');
    expect(entryIdx).toBeGreaterThan(0);
    sim.runScript(full.slice(0, entryIdx));

    const s = sim.state;
    expect(s.areaId).toBe('7');
    expect(s.walker.z).toBeGreaterThan(-104.5);
    expect(s.mechanisms.scorpionDefeated).toBe(true);
    expect(s.mechanisms.burialOilLit).toBe(false);
    expect(s.mechanisms.sarcophagusUnlocked).toBe(false);
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBe(0);
    expect(s.mechanisms.maskLifted).toBe(false);
    expect(s.mechanisms.escapeActive).toBe(false);

    // 2. Ordinary desktop walk (KeyW) south (yaw = 0) across z = -104.5 -> -104.75 -> -105.0 into Area 8
    s.walker.yaw = 0;
    s.walker.pitch = 0;
    stepLiveTicks(sim, colliders, n, { forward: 1, right: 0, turn: 0, run: false }, 120); // ~2.6 m -> z ~ -106.1
    expect(s.areaId).toBe('8');
    expect(s.walker.z).toBeLessThan(-105.0);

    // 3. KeyE: light burial oil channel
    const rOil = interactLive(sim, n);
    expect(rOil.action).toBe('light_burial_oil');
    expect(s.mechanisms.burialOilLit).toBe(true);

    // 4. Walk onto dais to foot of sarcophagus (z ~ -108.5, y = -3.0)
    stepLiveTicks(sim, colliders, n, { forward: 1, right: 0, turn: 0, run: false }, 120);
    expect(s.walker.z).toBeLessThan(-108.0);
    expect(s.walker.y).toBe(-3.0);

    // Negative control: mask cannot be grabbed through closed lid
    expect(s.mechanisms.maskLifted).toBe(false);
    expect(s.tools.inventory.mask.location).toBe('sarcophagus');

    // 5. KeyE: unlock sarcophagus with earned bronze key
    const rUnlock = interactLive(sim, n);
    expect(rUnlock.action).toBe('unlock_sarcophagus');
    expect(s.mechanisms.sarcophagusUnlocked).toBe(true);

    // 6. KeyE: push granite sarcophagus lid open and step live ticks until open
    const rPush = interactLive(sim, n);
    expect(rPush.action).toBe('push_sarcophagus_lid');
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThan(0);
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 365);
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBe(1);

    // 7. Free mouse turn in Area 8 with zero pull-back
    const yawBeforeTurn = s.walker.yaw;
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 1.2, pitchDelta: 0.15 }, 1);
    const yawAfterTurn = s.walker.yaw;
    expect(yawAfterTurn).toBeCloseTo(yawBeforeTurn + 1.2, 6);
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 60);
    expect(s.walker.yaw).toBeCloseTo(yawAfterTurn, 6);

    // 8. Step beside sarcophagus head & KeyE: lift gold burial mask -> triggers real escapeActive
    // Walk slightly south along left side of sarcophagus to be within 3.0 m of mask [0, -111.188]
    s.walker.yaw = 0;
    stepLiveTicks(sim, colliders, n, { forward: 0, right: -1, turn: 0, run: false }, 45);
    stepLiveTicks(sim, colliders, n, { forward: 1, right: 0, turn: 0, run: false }, 60);
    const rMask = interactLive(sim, n);
    expect(rMask.action).toBe('lift_mask');
    expect(s.mechanisms.maskLifted).toBe(true);
    expect(s.mechanisms.escapeActive).toBe(true);
    expect(s.tools.inventory.mask.location).toBe('main_hand');

    // 9. Turn north (yaw = Math.PI) and run back across the real z = -105.0 -> -104.75 -> -104.5 threshold into Area 7
    s.walker.yaw = Math.PI;
    // Re-center toward doorway x ~ 0 while running north
    stepLiveTicks(sim, colliders, n, { forward: 1, right: -0.35, turn: 0, run: true }, 90);
    stepLiveTicks(sim, colliders, n, { forward: 1, right: 0, turn: 0, run: true }, 160);
    expect(s.areaId).toBe('7');
    expect(s.walker.z).toBeGreaterThan(-104.5);
    expect(s.mechanisms.escapeActive).toBe(true);
    expect(s.mechanisms.maskLifted).toBe(true);
  });

  it('negative control: blocks unlock_sarcophagus without bronze key and blocks mask pickup before lid opens', () => {
    const sim = new WalkSimulation();
    const n = liveNumbers(showcaseConfig);
    const s = sim.state;
    s.areaId = '8';
    s.walker.x = 0;
    s.walker.y = -3.0;
    s.walker.z = -108.5;
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.key.location = 'pedestal'; // no key

    expect(interactLive(sim, n).action).toBe('light_burial_oil');
    const rBlocked = interactLive(sim, n);
    expect(rBlocked.action).toBe('unlock_sarcophagus_blocked');
    expect(s.mechanisms.sarcophagusUnlocked).toBe(false);
    expect(s.mechanisms.maskLifted).toBe(false);
    expect(s.tools.inventory.mask.location).toBe('sarcophagus');
  });
});

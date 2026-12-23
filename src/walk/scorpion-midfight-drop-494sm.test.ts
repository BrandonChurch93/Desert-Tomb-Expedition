import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { pickUpTool } from '../hands/tools';
import { buildLayoutColliders, syncScorpionCollider } from '../scenes/colliders';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { dropHeldLive, interactLive, liveNumbers } from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from './session-input';
import { WalkSimulation } from './simulation';

const live = liveNumbers(showcaseConfig);
const sessCfg = sessionNumbers(showcaseConfig);
const qId: [number, number, number, number] = [0, 0, 0, 1];

function setupMidFight(x: number, z: number) {
  const sim = new WalkSimulation(showcaseConfig.seed, 60);
  const colliders = buildLayoutColliders();
  sim.state.areaId = '7';
  sim.state.stateId = 'gallery_scorpion_fight';
  sim.state.walker.x = x;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = z;
  sim.state.walker.yaw = 0;
  sim.state.walker.eyeY = -3.5 + showcaseConfig.walk.eyeHeightM;
  pickUpTool(sim.state.tools, 'prybar');
  sim.state.tools.inventory.prybar.location = 'main_hand';
  sim.state.mechanisms.scorpionEmerged = true;
  sim.state.mechanisms.scorpionDefeated = false;
  sim.state.mechanisms.scorpionHitsTaken = 1;
  sim.state.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
  syncScorpionCollider(colliders, true, false, false, SCORPION_FIGHT_POS);
  return { sim, colliders };
}

describe('494sm: mid-fight pry bar let-go stays reachable in all three input modes', () => {
  for (const kind of ['controller', 'hand'] as const) {
    it(`never marks prybar unreachable when released inside Giant scorpion fight blocker (${kind})`, () => {
      const { sim, colliders } = setupMidFight(0, -97.1);
      const st = newSessionRigState();
      const mkSample = (rightPos: [number, number, number], grip: number): SessionSample => ({
        head: { position: [0, 1.6, 0], quaternion: qId },
        left: { kind, position: [-0.3, 1.0, -0.3], quaternion: qId, pinch: 0, squeeze: 0, stick: [0, 0], stickPressed: false },
        right: {
          kind,
          position: rightPos,
          quaternion: qId,
          pinch: kind === 'hand' ? grip : 0,
          squeeze: kind === 'controller' ? grip : 0,
          stick: [0, 0],
          stickPressed: false,
        },
      });

      // Prime grip while hand is extended into Giant scorpion fight blocker (world z = -98.05, y = -2.6)
      stepSessionFrame(sim, colliders, live, sessCfg, st, mkSample([0, 0.9, -0.95], 1), 2);
      const hitsBeforeDrop = sim.state.mechanisms.scorpionHitsTaken;
      // Release mid-swing
      const rel = stepSessionFrame(sim, colliders, live, sessCfg, st, mkSample([0, 0.9, -0.95], 0), 2);
      expect(rel.actions[0]?.action).toBe('drop');
      expect(sim.state.tools.inventory.prybar.location).toBe('ground');

      const rest = sim.state.tools.positions.prybar;
      // Rests on Gallery floor (-3.5 + 0.08 = -3.42) on the walker's side of the scorpion blocker (z >= -97.7)
      expect(rest[1]).toBeCloseTo(-3.42, 2);
      expect(rest[2]).toBeGreaterThanOrEqual(-97.7);

      // Fight carries on with prior hit count intact
      expect(sim.state.mechanisms.scorpionEmerged).toBe(true);
      expect(sim.state.mechanisms.scorpionDefeated).toBe(false);
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(hitsBeforeDrop);

      // Re-take prybar from where it came to rest
      const pickLocal: [number, number, number] = [
        rest[0] - sim.state.walker.x,
        Math.max(0.08, rest[1] - sim.state.walker.y),
        rest[2] - sim.state.walker.z,
      ];
      const pick = stepSessionFrame(sim, colliders, live, sessCfg, st, mkSample(pickLocal, 1), 2);
      expect(pick.actions[0]?.action).toBe('pickup');
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');

      // Player can still land the remaining hits and win
      while (!sim.state.mechanisms.scorpionDefeated) {
        expect(sim.performAction({ kind: 'action', action: 'strike_scorpion' })).toBe(true);
      }
      expect(sim.state.mechanisms.scorpionDefeated).toBe(true);
    });
  }

  it('desktop keys Q drop against Giant scorpion fight blocker lands on gallery floor and is re-takable', () => {
    const { sim, colliders } = setupMidFight(0, -97.25);
    const dropped = dropHeldLive(sim, colliders, live);
    expect(dropped.action).toBe('drop');
    expect(sim.state.tools.inventory.prybar.location).toBe('ground');
    expect(sim.state.tools.positions.prybar[1]).toBeCloseTo(-3.42, 2);
    expect(sim.state.tools.positions.prybar[2]).toBeGreaterThanOrEqual(-97.7);
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);

    const picked = interactLive(sim, live);
    expect(picked.action).toBe('pickup');
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
  });
});

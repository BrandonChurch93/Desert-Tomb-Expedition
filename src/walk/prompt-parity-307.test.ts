import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PerspectiveCamera } from 'three';
import { buildLayoutColliders } from '../scenes/colliders';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { ScorpionRig } from '../creatures/scorpion';
import { buildExplorerHandsPair } from '../hands/models';
import { buildPryBar } from '../hands/tools';
import { SWING_END, withDesktopPrybar } from '../hands/desktopPrybar';
import {
  canDesktopStrikeScorpion,
  DESKTOP_SCORPION_STRIKE_REACH_M,
  DesktopEncounter,
} from './desktopEncounter';
import {
  formatSessionInteractionPrompt,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  SCORPION_CONTROLLER_STRIKE_TEXT,
  SCORPION_HAND_STRIKE_TEXT,
  stepLiveTicks,
  withinPillarsTroughReach,
  type LiveMoveInput,
} from './live-step';
import { WalkSimulation } from './simulation';

const ROOT = resolve(import.meta.dirname, '../..');
const config = JSON.parse(readFileSync(resolve(ROOT, 'config/showcase.json'), 'utf8'));
const live = liveNumbers(config);
const colliders = buildLayoutColliders();
const IDLE_INPUT: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

describe('Order 307 — desktop prompt and E-key parity (Gallery scorpion + Hall of Pillars oil troughs)', () => {
  it('Gallery scorpion: wherever "E: Strike scorpion with pry bar" shows, one press of E lands a hit even at the outer prompt edge or with sway; outside it shows move-closer and misses; headset strike line stays inside strike reach', () => {
    // 1. Desktop outer prompt edge (just inside DESKTOP_SCORPION_STRIKE_REACH_M):
    //    even if the scorpion sways slightly back during windup or its hero mesh is not yet visible,
    //    the swing started while the strike prompt is showing must land a hit.
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const s = sim.state;
    s.areaId = '7';
    s.stateId = 'gallery_scorpion_fight';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.eyeY = -3.5 + live.eyeHeightM;
    s.walker.z = SCORPION_FIGHT_POS[2] + DESKTOP_SCORPION_STRIKE_REACH_M - 0.04; // 5.16 m
    s.walker.yaw = 0;
    s.walker.pitch = 0;
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
    s.tools.inventory.prybar.location = 'main_hand';

    expect(canDesktopStrikeScorpion(s)).toBe(true);
    const inReachPrompts = liveInteractionPrompts(s, live.eyeHeightM, false).map((p) => p.text);
    expect(inReachPrompts).toContain('E: Strike scorpion with pry bar');

    const rig = new ScorpionRig(config.seed);
    const pair = buildExplorerHandsPair({ seed: config.seed });
    const bar = buildPryBar({ seed: config.seed });
    const camera = new PerspectiveCamera(75, 16 / 9, 0.05, 300);
    const encounter = new DesktopEncounter();
    try {
      // Unrevealed hero mesh + scorpion swaying 0.08 m farther back after E press
      rig.root.visible = false;
      const swing = encounter.use(s);
      expect(swing?.action).toBe('swing_prybar');

      const totalTicks = Math.ceil((SWING_END + 0.05) * config.clock.tickHz);
      for (let i = 0; i < totalTicks; i++) {
        stepLiveTicks(sim, colliders, live, IDLE_INPUT, 1, () => {
          encounter.stepCreature(s, rig);
          // Simulate slight backward sway crossing the 5.2 m boundary during windup
          s.mechanisms.scorpionPosition = [SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[1], SCORPION_FIGHT_POS[2] - 0.08];
          camera.position.set(s.walker.x, s.walker.eyeY, s.walker.z);
          camera.rotation.set(0, s.walker.yaw, 0, 'YXZ');
          camera.updateMatrixWorld(true);
          if (encounter.needsContact(s)) {
            withDesktopPrybar(camera, pair, bar.root, () => encounter.testMounted(s, rig, bar.root), encounter.age(s));
          }
        });
      }
      expect(s.mechanisms.scorpionHitsTaken).toBe(1);

      // 2. Outside strike reach (6.0 m): shows move-closer line, NOT strike line, and a swing does NOT hit.
      s.walker.z = SCORPION_FIGHT_POS[2] + 6.0;
      s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
      expect(canDesktopStrikeScorpion(s)).toBe(false);
      const farPrompts = liveInteractionPrompts(s, live.eyeHeightM, false).map((p) => p.text);
      expect(farPrompts).not.toContain('E: Strike scorpion with pry bar');
      expect(farPrompts).toContain('Move closer and strike with the pry bar');

      const farSwing = encounter.use(s);
      expect(farSwing?.action).toBe('swing_prybar');
      for (let i = 0; i < totalTicks; i++) {
        stepLiveTicks(sim, colliders, live, IDLE_INPUT, 1, () => {
          encounter.stepCreature(s, rig);
          s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
          if (encounter.needsContact(s)) {
            withDesktopPrybar(camera, pair, bar.root, () => encounter.testMounted(s, rig, bar.root), encounter.age(s));
          }
        });
      }
      expect(s.mechanisms.scorpionHitsTaken).toBe(1);

      // 3. Headset (controllers and tracked hands): strike prompt shows at <= 3.5 m (inside 4.2 m strike reach),
      //    and move-closer shows outside 3.5 m up to 9.5 m.
      s.walker.z = SCORPION_FIGHT_POS[2] + 3.4;
      const xrIn = liveInteractionPrompts(s, live.eyeHeightM, true);
      expect(xrIn.map((p) => p.text)).toContain(SCORPION_CONTROLLER_STRIKE_TEXT);
      expect(xrIn.map((p) => formatSessionInteractionPrompt(p, true, 'hand').text)).toContain(SCORPION_HAND_STRIKE_TEXT);
      s.walker.z = SCORPION_FIGHT_POS[2] + 4.5;
      const xrOutPrompts = liveInteractionPrompts(s, live.eyeHeightM, true).map((p) => p.text);
      expect(xrOutPrompts).not.toContain(SCORPION_CONTROLLER_STRIKE_TEXT);
      expect(xrOutPrompts).toContain('Move closer and strike with the pry bar');
    } finally {
      rig.dispose();
      pair.dispose();
      bar.dispose();
    }
  });

  it('Hall of Pillars oil troughs: desktop prompt and E work along both troughs including both far ends (facing hall or rim) while center aisle and Treasury stay out of reach', () => {
    const spots: readonly (readonly [string, number, number, number])[] = [
      // Right oil trough far end (standing beside rim, facing down the hall and facing the rim)
      ['right far end, facing down hall', 1.25, -51.5, 0],
      ['right far end, facing rim', 1.25, -51.5, -Math.PI / 2],
      ['right very far end beside door jamb', 1.35, -52.5, -Math.PI / 2],
      ['right far beside small mirror', 1.35, -45.0, -Math.PI / 2],
      ['right near end', 1.25, -31.0, -Math.PI / 2],
      // Left oil trough both ends
      ['left far end, facing down hall', -1.25, -51.5, 0],
      ['left far end, facing rim', -1.25, -51.5, Math.PI / 2],
      ['left very far end beside door jamb', -1.35, -52.5, Math.PI / 2],
      ['left near end', -1.25, -31.0, Math.PI / 2],
    ];

    for (const [label, x, z, yaw] of spots) {
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.areaId = '4';
      sim.state.walker.x = x;
      sim.state.walker.y = -3.5;
      sim.state.walker.z = z;
      sim.state.walker.yaw = yaw;
      sim.state.tools.inventory.torch.location = 'main_hand';
      sim.state.tools.inventory.torch.lit = true;
      sim.state.mechanisms.pillarsOilLit = false;

      expect(withinPillarsTroughReach(x, z), label).toBe(true);
      const prompts = liveInteractionPrompts(sim.state, live.eyeHeightM, false).map((p) => p.text);
      expect(prompts, `${label}: prompt`).toContain('E: Light oil trough');
      const res = interactLive(sim, live);
      expect(res.action, `${label}: E lights trough`).toBe('light_pillars_oil');
      expect(sim.state.mechanisms.pillarsOilLit, `${label}: pillarsOilLit`).toBe(true);
    }

    // Center aisle and Treasury remain out of reach
    expect(withinPillarsTroughReach(0.0, -45.0)).toBe(false);
    expect(withinPillarsTroughReach(0.0, -51.5)).toBe(false);
    expect(withinPillarsTroughReach(5.2, -39.75)).toBe(false);
  });
});

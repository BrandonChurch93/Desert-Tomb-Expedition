// Ruling 538rx: Tracked-hands hint wording for the Entry Ramp pressure stone.
// Desktop keeps "E: Press stone with pry bar", controllers keep "Press stone with pry bar",
// and tracked hands show RAMP_STONE_HAND_HINT_TEXT ("Belt pry bar and pinch to press stone.").

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WalkSimulation } from '../walk/simulation';
import {
  LIVE_REACH_AS_BUILT,
  RAMP_STONE_HAND_HINT_TEXT,
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
} from '../walk/live-step';
import { RAMP_AREA_ID, RAMP_TRAP_STONE } from '../world/ramp/spec';

function makeRampWalkerState(dx: number, dz: number, opts?: { pressed?: boolean; prybarOnBelt?: boolean }) {
  const sim = new WalkSimulation();
  const s = sim.state;
  const [sx, sy, sz] = RAMP_TRAP_STONE.centre;
  s.areaId = RAMP_AREA_ID;
  s.walker.x = sx + dx;
  s.walker.y = sy;
  s.walker.z = sz + dz;
  s.tools.inventory.prybar.location = opts?.prybarOnBelt ? 'rides_at' : 'other_hand';
  s.mechanisms.dartStonePressed = Boolean(opts?.pressed);
  s.mechanisms.escapeActive = false;
  return s;
}

function formattedPrompts(
  state: ReturnType<typeof makeRampWalkerState>,
  eye: number,
  inSession: boolean,
  inputKind: 'controller' | 'hand',
): string[] {
  return liveInteractionPrompts(state, eye, inSession, LIVE_REACH_AS_BUILT)
    .map((m) => formatSessionInteractionPrompt(m, inSession, inputKind))
    .map((m) => m.text);
}

describe('Ruling 538rx: Entry Ramp pressure stone hint wording across three input modes', () => {
  it('shows tracked-hands belt-and-pinch hint only for tracked hands while preserving desktop and controller wording', () => {
    const state = makeRampWalkerState(0, 1.5);
    const eye = 1.65;

    const desktop = formattedPrompts(state, eye, false, 'controller');
    const controller = formattedPrompts(state, eye, true, 'controller');
    const trackedHand = formattedPrompts(state, eye, true, 'hand');

    expect(desktop).toContain('E: Press stone with pry bar');
    expect(controller).toContain('Press stone with pry bar');
    expect(trackedHand).toContain(RAMP_STONE_HAND_HINT_TEXT);
    expect(RAMP_STONE_HAND_HINT_TEXT).toBe('Belt pry bar and pinch to press stone.');
    expect(trackedHand).not.toContain('E: Press stone with pry bar');
    expect(trackedHand).not.toContain('Press stone with pry bar');
  });

  it('shows the tracked-hands hint up to 2.00 m (with pry bar in hand or on belt) and hides once pressed, outside reach, or on stone', () => {
    const eye = 1.65;

    const atBelt = makeRampWalkerState(0, 1.99, { prybarOnBelt: true });
    expect(formattedPrompts(atBelt, eye, true, 'hand')).toContain(RAMP_STONE_HAND_HINT_TEXT);

    const pressed = makeRampWalkerState(0, 1.5, { pressed: true });
    expect(formattedPrompts(pressed, eye, true, 'hand')).not.toContain(RAMP_STONE_HAND_HINT_TEXT);

    const tooFar = makeRampWalkerState(0, 2.05);
    expect(formattedPrompts(tooFar, eye, true, 'hand')).not.toContain(RAMP_STONE_HAND_HINT_TEXT);

    const onStone = makeRampWalkerState(0, 0);
    expect(formattedPrompts(onStone, eye, true, 'hand')).not.toContain(RAMP_STONE_HAND_HINT_TEXT);
  });

  it('preserves the 4-arg liveInteractionPrompts call and maps formatSessionInteractionPrompt in Engine.syncBlockoutVisuals', () => {
    const engineSrc = readFileSync(new URL('../core/engine.ts', import.meta.url), 'utf8');
    expect(engineSrc).toContain(
      'liveInteractionPrompts(s, this.config.walk.eyeHeightM, this.inSession, this.liveReach).map((msg) => formatSessionInteractionPrompt(msg, this.inSession, this.sessionInputKind))',
    );
  });
});

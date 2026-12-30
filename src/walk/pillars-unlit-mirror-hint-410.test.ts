import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { WalkSimulation } from './simulation';
import {
  PILLARS_UNLIT_MIRROR_HINT_TEXT,
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
  liveNumbers,
} from './live-step';

const ROOT = resolve(import.meta.dirname, '../..');
const config = JSON.parse(readFileSync(resolve(ROOT, 'config/showcase.json'), 'utf8'));
const live = liveNumbers(config);

function promptLines(
  s: WalkSimulation['state'],
  mode: 'desktop' | 'controller' | 'hand',
): string[] {
  const inSession = mode !== 'desktop';
  const kind = mode === 'hand' ? 'hand' : 'controller';
  return liveInteractionPrompts(s, live.eyeHeightM, inSession, live).map(
    (msg) => formatSessionInteractionPrompt(msg, inSession, kind).text,
  );
}

describe('Order 410: Hall of Pillars unlit-oil mirror hint', () => {
  it('tells the player to light the oil troughs first when approaching a mirror before oil is lit, then switches to Turn mirror once lit', () => {
    const sim = new WalkSimulation(config);
    const s = sim.state;
    const mirror = PILLARS_MIRRORS[3]!; // mirror_right_far [2.0, -2.7, -44.993]
    s.areaId = '4';
    // Center aisle beside mirror_right_far: inside mirror reach (1.8 m <= 2.8 m), outside oil-trough reach
    s.walker.x = 0.2;
    s.walker.y = -3.5;
    s.walker.z = mirror.centre[2];
    s.walker.yaw = -Math.PI * 0.5;
    s.mechanisms.pillarsOilLit = false;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;

    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      expect(promptLines(s, mode), `unlit at mirror with lit torch (${mode})`).toEqual([
        PILLARS_UNLIT_MIRROR_HINT_TEXT,
      ]);
    }

    // Also when torch is belted (e.g. returning from Treasury after using pry bar / brush)
    s.tools.inventory.torch.location = 'rides_at';
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      expect(promptLines(s, mode), `unlit at mirror with belted torch (${mode})`).toEqual([
        PILLARS_UNLIT_MIRROR_HINT_TEXT,
      ]);
    }

    // Away from mirrors (at far door z = -51.0): still empty
    s.walker.x = 0;
    s.walker.z = -51.0;
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      expect(promptLines(s, mode), `unlit away from mirrors (${mode})`).toEqual([]);
    }

    // Escape active at mirror: does not show
    s.walker.x = 0.2;
    s.walker.z = mirror.centre[2];
    s.mechanisms.escapeActive = true;
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      expect(promptLines(s, mode), `escape active (${mode})`).toEqual([]);
    }

    // Once oil is lit: switches to Turn mirror prompt
    s.mechanisms.escapeActive = false;
    s.mechanisms.pillarsOilLit = true;
    expect(promptLines(s, 'desktop')).toEqual(['E: Turn mirror']);
    expect(promptLines(s, 'controller')).toEqual(['Squeeze to turn mirror']);
    expect(promptLines(s, 'hand')).toEqual(['Pinch to turn mirror']);
  });
});

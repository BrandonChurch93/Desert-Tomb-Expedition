import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { WalkSimulation } from './simulation';
import {
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
  liveNumbers,
  pillarsMirrorHintText,
} from './live-step';

const ROOT = resolve(import.meta.dirname, '../..');
const config = JSON.parse(readFileSync(resolve(ROOT, 'config/showcase.json'), 'utf8'));
const live = liveNumbers(config);

function makePillarsState(aligned: [boolean, boolean, boolean, boolean], x = 0, z = -51.0) {
  const sim = new WalkSimulation(config);
  const s = sim.state;
  s.areaId = '4';
  s.walker.x = x;
  s.walker.y = -3.5;
  s.walker.z = z;
  s.walker.yaw = 0;
  s.mechanisms.pillarsOilLit = true;
  s.mechanisms.mirrorsAligned = [...aligned];
  s.mechanisms.sunBeamHitsSeal = aligned.every(Boolean);
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.prybar.location = 'main_hand';
  return s;
}

function promptLines(s: ReturnType<typeof makePillarsState>, mode: 'desktop' | 'controller' | 'hand'): string[] {
  const inSession = mode !== 'desktop';
  const kind = mode === 'hand' ? 'hand' : 'controller';
  return liveInteractionPrompts(s, live.eyeHeightM, inSession, live).map(
    (msg) => formatSessionInteractionPrompt(msg, inSession, kind).text,
  );
}

describe('Order 322: Hall of Pillars passive mirror-count hint', () => {
  it('shows the passive mirror-count line for 1..3 of 4 mirrors across desktop, controllers, and tracked hands only when no unturned mirror or active prompt is in reach, and clears at 0, 4, unlit, or outside area 4', () => {
    // 0 of 4: chosen not to show before any mirror is turned
    expect(pillarsMirrorHintText(0, 4)).toBeNull();
    const s0 = makePillarsState([false, false, false, false]);
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      expect(promptLines(s0, mode), `0 of 4 (${mode})`).toEqual([]);
    }

    // 1, 2, 3 of 4 away from all mirrors: exact same passive line across desktop, controllers, and tracked hands
    const cases: Array<{ aligned: [boolean, boolean, boolean, boolean]; expected: string }> = [
      { aligned: [true, false, false, false], expected: 'Mirrors turned: 1 of 4. Three are still dark.' },
      { aligned: [true, true, false, false], expected: 'Mirrors turned: 2 of 4. Two are still dark.' },
      { aligned: [true, true, true, false], expected: 'Mirrors turned: 3 of 4. One is still dark.' },
    ];
    for (const { aligned, expected } of cases) {
      const s = makePillarsState(aligned);
      for (const mode of ['desktop', 'controller', 'hand'] as const) {
        expect(promptLines(s, mode), `${expected} (${mode})`).toEqual([expected]);
      }
    }

    // In reach of the unturned 4th mirror: active Turn mirror line stays, passive hint does not replace it
    const [m3x, , m3z] = PILLARS_MIRRORS[3].centre;
    const sNearMirror = makePillarsState([true, true, true, false], m3x - 1.0, m3z);
    expect(promptLines(sNearMirror, 'desktop')).toEqual(['E: Turn mirror']);
    expect(promptLines(sNearMirror, 'controller')).toEqual(['Squeeze to turn mirror']);
    expect(promptLines(sNearMirror, 'hand')).toEqual(['Pinch to turn mirror']);

    // When another active prompt is shown (e.g. Q: Stand torch in holder), passive hint yields to it
    const sNearHolder = makePillarsState([true, true, true, false], 5.6, -39.75);
    const holderPrompts = promptLines(sNearHolder, 'desktop');
    expect(holderPrompts).toContain('Q: Stand torch in holder');
    expect(holderPrompts.some((t) => t.startsWith('Mirrors turned:'))).toBe(false);

    // All 4 turned (sunBeamHitsSeal true): gone
    expect(pillarsMirrorHintText(4, 4)).toBeNull();
    const s4 = makePillarsState([true, true, true, true]);
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      expect(promptLines(s4, mode), `4 of 4 (${mode})`).toEqual([]);
    }

    // Unlit troughs: gone
    const sUnlit = makePillarsState([true, true, true, false]);
    sUnlit.mechanisms.pillarsOilLit = false;
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      expect(promptLines(sUnlit, mode), `unlit (${mode})`).toEqual([]);
    }

    // Outside area '4': gone
    for (const areaId of ['3', '4a', '5'] as const) {
      const sOut = makePillarsState([true, true, true, false]);
      sOut.areaId = areaId;
      for (const mode of ['desktop', 'controller', 'hand'] as const) {
        expect(
          promptLines(sOut, mode).some((t) => t.startsWith('Mirrors turned:')),
          `area ${areaId} (${mode})`,
        ).toBe(false);
      }
    }
  });
});

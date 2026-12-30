import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import { DESKTOP_SCORPION_STRIKE_REACH_M } from './desktopEncounter';
import { WalkSimulation } from './simulation';
import {
  KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT,
  SCORPION_DESKTOP_STRIKE_TEXT,
  SCORPION_PRYBAR_IN_GEARS_TEXT,
  formatSessionInteractionPrompt,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
} from './live-step';

const ROOT = resolve(import.meta.dirname, '../..');
const config = JSON.parse(readFileSync(resolve(ROOT, 'config/showcase.json'), 'utf8'));
const live = liveNumbers(config);

function promptLines(s: WalkSimulation['state'], mode: 'desktop' | 'controller' | 'hand'): string[] {
  const inSession = mode !== 'desktop';
  const kind = mode === 'hand' ? 'hand' : 'controller';
  return liveInteractionPrompts(s, live.eyeHeightM, inSession, live).map(
    (msg) => formatSessionInteractionPrompt(msg, inSession, kind).text,
  );
}

describe('Order 330: Gallery wall-torch prompt outranks pry-bar reminder', () => {
  it('shows the wall-torch line instead of the pry-bar reminder beside the first left unlit Gallery wall torch across desktop, controllers, and tracked hands, and keeps both scorpion no-regress cases', () => {
    const firstLeft = GALLERY_TORCHES[0]; // left pillar 2: (-3.4, -1.5, -77.35)
    expect(firstLeft.side).toBe('left');

    // 1. Exact Tester state: area '7', beside first left unlit wall torch, lit torch in left hand, pry bar in gears
    const sim = new WalkSimulation(config);
    const s = sim.state;
    s.areaId = '7';
    s.walker.x = -1.6;
    s.walker.y = -3.5;
    s.walker.z = -75.6; // >= -76.0 (pry-bar reminder zone) and 2.51 m from firstLeft (<= 3.2 m)
    s.walker.yaw = 0;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'gear_recess';
    s.mechanisms.keyRoomGearsJammed = true;
    s.mechanisms.keyRoomDoorsLockedOpen = true;
    s.mechanisms.keyRoomDoorDropProgress = 0;

    expect(promptLines(s, 'desktop')).toEqual(['E: Light wall torch']);
    expect(promptLines(s, 'controller')).toEqual(['Pull trigger or touch torch to wall torch.']);
    expect(promptLines(s, 'hand')).toEqual(['Touch torch to wall torch.']);

    // Pressing E lights that wall torch, and once nothing else is usable at that spot, the pry-bar reminder shows
    const res = interactLive(sim, live);
    expect(res.action).toBe('light_gallery_torch');
    expect(s.mechanisms.galleryTorchesLit[firstLeft.index]).toBe(true);
    expect(promptLines(s, 'desktop')).toEqual([KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT]);
    expect(promptLines(s, 'controller')).toEqual([KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT]);
    expect(promptLines(s, 'hand')).toEqual([KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT]);

    // 2. No-regress: scorpion emerged, pry bar in Key Room gears -> shows where the pry bar is
    const simGears = new WalkSimulation(config);
    const sg = simGears.state;
    sg.areaId = '7';
    sg.walker.x = 0;
    sg.walker.y = -3.5;
    sg.walker.z = SCORPION_FIGHT_POS[2] + 5.0;
    sg.walker.yaw = 0;
    sg.tools.inventory.torch.location = 'other_hand';
    sg.tools.inventory.torch.lit = true;
    sg.tools.inventory.prybar.location = 'gear_recess';
    sg.mechanisms.galleryTorchesLit = new Array(16).fill(true);
    sg.mechanisms.scorpionEmerged = true;
    sg.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      expect(promptLines(sg, mode), `scorpion gears (${mode})`).toContain(SCORPION_PRYBAR_IN_GEARS_TEXT);
    }

    // 3. No-regress: scorpion emerged, pry bar in hand at the outer edge of desktop strike reach -> strike line shows
    const simEdge = new WalkSimulation(config);
    const se = simEdge.state;
    se.areaId = '7';
    se.walker.x = 0;
    se.walker.y = -3.5;
    se.walker.z = SCORPION_FIGHT_POS[2] + DESKTOP_SCORPION_STRIKE_REACH_M - 0.04;
    se.walker.yaw = 0;
    se.tools.inventory.torch.location = 'other_hand';
    se.tools.inventory.torch.lit = true;
    se.tools.inventory.prybar.location = 'main_hand';
    se.mechanisms.galleryTorchesLit = new Array(16).fill(true);
    se.mechanisms.scorpionEmerged = true;
    se.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
    expect(promptLines(se, 'desktop')).toContain(SCORPION_DESKTOP_STRIKE_TEXT);
  });
});

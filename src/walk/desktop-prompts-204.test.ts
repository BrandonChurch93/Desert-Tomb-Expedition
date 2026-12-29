import { describe, expect, it, vi } from 'vitest';
import { WalkSimulation } from './simulation';
import {
  liveInteractionPrompts,
  LIVE_REACH_AS_BUILT,
  SCORPION_CONTROLLER_STRIKE_TEXT,
  SCORPION_DESKTOP_STRIKE_TEXT,
  SCORPION_DESKTOP_TORCH_SWITCH_TEXT,
} from './live-step';
import { bindDesktopControls } from '../ui/desktop-controls';

describe('Order 204 + 210: desktop floating prompts reach, centering, and controls toggle', () => {
  it('shows E: Strike scorpion on desktop across full 4.2 m strike reach while leaving headset at 3.5 m', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '7';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.z = -82.0;
    s.walker.yaw = 0;
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionPosition = [0, -2.5, -85.8]; // 3.8 m away
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    const desktopTorchOnly = liveInteractionPrompts(s, 1.65, false, LIVE_REACH_AS_BUILT);
    const torchSwitch = desktopTorchOnly.find((p) => p.text === SCORPION_DESKTOP_TORCH_SWITCH_TEXT);
    expect(torchSwitch).toBeDefined();
    expect(torchSwitch!.walkerDistanceM).toBeLessThanOrEqual(1.25);

    s.tools.inventory.prybar.location = 'main_hand';
    const desktop = liveInteractionPrompts(s, 1.65, false, LIVE_REACH_AS_BUILT);
    const strike = desktop.find((p) => p.text === SCORPION_DESKTOP_STRIKE_TEXT);
    expect(strike).toBeDefined();
    expect(strike!.walkerDistanceM).toBeLessThanOrEqual(1.25);

    // Headset prompt stays at <= 3.5 m (unchanged after Order 195)
    const headset = liveInteractionPrompts(s, 1.65, true, LIVE_REACH_AS_BUILT);
    expect(headset.some((p) => p.text === SCORPION_CONTROLLER_STRIKE_TEXT)).toBe(false);
  });

  it('centers desktop prompts for Pillars mirrors, Blade Bridge basin/chain, Sarcophagus, and Key Room holder within <= 1.25 m', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.walker.y = -3.5;
    s.walker.yaw = 0;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;

    // Area 4 mirror at 1.9 m
    s.areaId = '4';
    s.mechanisms.pillarsOilLit = true;
    s.walker.x = 0.5;
    s.walker.z = -31.2;
    const mirrorPrompt = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Turn mirror');
    expect(mirrorPrompt).toBeDefined();
    expect(mirrorPrompt!.walkerDistanceM).toBeLessThanOrEqual(1.25);
    expect(mirrorPrompt!.worldPosition[0]).toBeCloseTo(s.walker.x, 3);

    // Area 5 Blade Bridge oil basin & chain at ~3.0 m (> 2.5 m TAKE_PROMPT_REACH_M, < 3.5 m working reach)
    s.areaId = '5';
    s.walker.x = 0;
    s.walker.z = -52.8;
    const bridgePrompts = liveInteractionPrompts(s, 1.65, false);
    const basin = bridgePrompts.find((p) => p.text === 'E: Light oil basin');
    const chain = bridgePrompts.find((p) => p.text === 'E: Pull bridge chain');
    expect(basin).toBeDefined();
    expect(chain).toBeDefined();
    expect(basin!.walkerDistanceM).toBeLessThanOrEqual(1.25);
    expect(chain!.walkerDistanceM).toBeLessThanOrEqual(1.25);
    expect(basin!.worldPosition[1]).not.toBeCloseTo(chain!.worldPosition[1], 2);

    // Area 8 Sarcophagus unlock, lid push, and mask lift at 3.4 m (< 3.8 m working reach)
    s.areaId = '8';
    s.mechanisms.burialOilLit = true;
    s.walker.x = 0;
    s.walker.z = -106.2;
    s.mechanisms.sarcophagusUnlocked = false;
    s.tools.inventory.key.location = 'rides_at';
    const unlock = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Unlock sarcophagus');
    expect(unlock).toBeDefined();
    expect(unlock!.walkerDistanceM).toBeLessThanOrEqual(1.25);

    s.mechanisms.sarcophagusUnlocked = true;
    s.mechanisms.sarcophagusLidOpenProgress = 0;
    const lid = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Push sarcophagus lid');
    expect(lid).toBeDefined();
    expect(lid!.walkerDistanceM).toBeLessThanOrEqual(1.25);

    s.mechanisms.sarcophagusLidOpenProgress = 1;
    const mask = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Lift golden mask');
    expect(mask).toBeDefined();
    expect(mask!.walkerDistanceM).toBeLessThanOrEqual(1.25);

    // Area 6 Key Room "Q: Stand torch in holder" centered on camera forward (never clipped off right edge)
    s.areaId = '6';
    s.walker.x = 0;
    s.walker.z = -66.2;
    const holder = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'Q: Stand torch in holder');
    expect(holder).toBeDefined();
    expect(holder!.walkerDistanceM).toBeLessThanOrEqual(1.25);
    expect(holder!.worldPosition[0]).toBeCloseTo(0, 3);
  });

  it('shows desktop floating prompts at Camp supply crate, Camp lantern, and Tomb Door Sun Disc recess (Order 210)', () => {
    const sim = new WalkSimulation();
    const s = sim.state;

    // Camp supply crate: Sun Disc prompt names satchel
    s.areaId = '1';
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.prybar.location = 'rides_at';
    s.walker.x = s.tools.positions.disc[0];
    s.walker.z = s.tools.positions.disc[2] + 1.2;
    const discPrompt = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Take sun disc (to satchel)');
    expect(discPrompt).toBeDefined();
    expect(discPrompt!.walkerDistanceM).toBeLessThanOrEqual(1.25);
    expect(liveInteractionPrompts(s, 1.65, true)).toEqual([]);

    // Camp lantern with unlit held torch
    s.tools.inventory.disc.location = 'rides_at';
    s.tools.inventory.torch.lit = false;
    s.walker.x = 24.36;
    s.walker.z = 53.0;
    const lampPrompt = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Light torch at lantern');
    expect(lampPrompt).toBeDefined();
    expect(lampPrompt!.walkerDistanceM).toBeLessThanOrEqual(1.25);

    // Tomb Door Sun Disc recess (with lit torch so Order 232's unlit-torch reminder does not appear)
    s.tools.inventory.torch.lit = true;
    s.areaId = '2';
    s.walker.x = 0;
    s.walker.z = 2.5;
    s.mechanisms.doorSunDiscTurned = false;
    const doorPrompt = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Fit sun disc in door');
    expect(doorPrompt).toBeDefined();
    expect(doorPrompt!.walkerDistanceM).toBeLessThanOrEqual(1.25);
    expect(liveInteractionPrompts(s, 1.65, true)).toEqual([]);
  });

  it('toggles controls hint on KeyH without firing dismissNote', () => {
    const listeners = new Map<string, (e: any) => void>();
    const fakeCanvas = {
      ownerDocument: { pointerLockElement: null },
      addEventListener: vi.fn(),
    } as unknown as HTMLCanvasElement;
    const fakeWin = {
      addEventListener: (type: string, fn: (e: any) => void) => listeners.set(type, fn),
    } as unknown as Window;
    const dismissNote = vi.fn();
    const toggleHelp = vi.fn();
    bindDesktopControls(fakeCanvas, fakeWin, new Set(), {
      dismissNote,
      toggleHelp,
      use: vi.fn(),
      drop: vi.fn(),
      look: vi.fn(),
    });

    listeners.get('keydown')?.({ code: 'KeyH', repeat: false });
    expect(toggleHelp).toHaveBeenCalledTimes(1);
    expect(dismissNote).not.toHaveBeenCalled();

    listeners.get('keydown')?.({ code: 'KeyW', repeat: false });
    expect(dismissNote).toHaveBeenCalledTimes(1);
  });
});

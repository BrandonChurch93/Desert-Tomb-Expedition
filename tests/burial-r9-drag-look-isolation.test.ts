import { describe, expect, it } from 'vitest';
import showcaseConfig from '../config/showcase.json';
import { createDragClickGuard, DRAG_CLICK_SUPPRESS_PX } from '../src/ui/drag-click-guard';
import { WalkSimulation } from '../src/walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../src/walk/live-step';
import { buildLayoutColliders, type BoxCollider } from '../src/scenes/colliders';
import { pickUpTool, holsterTool } from '../src/hands/tools';
import type { LiveNumbers } from '../src/walk/live-step';
import type { ShowcaseConfig } from '../src/core/config';

function makeLiveSim(): { sim: WalkSimulation; live: LiveNumbers; colliders: BoxCollider[] } {
  const cfg = showcaseConfig as unknown as ShowcaseConfig;
  const sim = new WalkSimulation(cfg);
  const live = liveNumbers(cfg);
  const colliders = buildLayoutColliders();
  return { sim, live, colliders };
}

function makeOpenSarcophagusSim(): { sim: WalkSimulation; live: LiveNumbers; colliders: BoxCollider[] } {
  const { sim, live, colliders } = makeLiveSim();
  const s = sim.state;
  pickUpTool(s.tools, 'torch', 'other');
  s.tools.inventory.torch.lit = true;
  pickUpTool(s.tools, 'key', 'main');
  holsterTool(s.tools, 'key');
  s.walker.x = -1.312;
  s.walker.y = -3.0;
  s.walker.eyeY = -1.35;
  s.walker.z = -110.25;
  s.walker.yaw = -0.95;
  s.walker.pitch = -0.58;
  s.areaId = '8';
  s.mechanisms.burialOilLit = true;
  s.mechanisms.sarcophagusUnlocked = true;
  s.mechanisms.sarcophagusLidOpenProgress = 1;
  s.mechanisms.maskLifted = false;
  s.mechanisms.escapeActive = false;
  return { sim, live, colliders };
}

/** Mirrors src/main.ts live canvas mouse + KeyE dispatch using createDragClickGuard. */
function makeDesktopHarness(sim: WalkSimulation, live: LiveNumbers, colliders: BoxCollider[]) {
  const guard = createDragClickGuard();
  let pointerLocked = false;
  let yawDelta = 0;
  let pitchDelta = 0;

  const flushLook = (ticks = 1) => {
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, yawDelta, pitchDelta }, ticks);
    yawDelta = 0;
    pitchDelta = 0;
  };

  return {
    setPointerLocked(v: boolean) { pointerLocked = v; },
    mouseDown() { guard.onMouseDown(); },
    mouseMove(dx: number, dy: number) {
      guard.onMouseMove(dx, dy, pointerLocked);
      if (pointerLocked || guard.isDragging()) {
        yawDelta -= dx * 0.0025;
        pitchDelta -= dy * 0.0025;
      }
      flushLook(1);
    },
    mouseUp() { guard.onMouseUp(); },
    canvasClick(): { action: string; detail: string } | null {
      if (guard.consumeClickSuppression()) return null;
      return interactLive(sim, live);
    },
    pressKeyE(): { action: string; detail: string } {
      return interactLive(sim, live);
    },
    idleTicks(ticks: number) {
      stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 }, ticks);
    },
  };
}

describe('Burial R9/R10 mouse drag vs click, KeyE, and unrelated nearby interactions', () => {
  it('unit: suppresses trailing click after unlocked drag >= threshold and resets cleanly', () => {
    const g = createDragClickGuard();
    g.onMouseDown();
    expect(g.isDragging()).toBe(true);
    g.onMouseMove(-20, -4, false);
    g.onMouseUp();
    expect(g.isDragging()).toBe(false);
    expect(g.consumeClickSuppression()).toBe(true);
    expect(g.consumeClickSuppression()).toBe(false);
  });

  it('unit: allows stationary click, sub-threshold tremor, off-canvas drag recovery, and pointer-locked click', () => {
    const g = createDragClickGuard();
    // Sub-threshold tremor
    g.onMouseDown();
    g.onMouseMove(1, 1, false);
    expect(Math.hypot(1, 1)).toBeLessThan(DRAG_CLICK_SUPPRESS_PX);
    g.onMouseUp();
    expect(g.consumeClickSuppression()).toBe(false);

    // Off-canvas mouseup (no canvas click fires) followed by a later deliberate click
    g.onMouseDown();
    g.onMouseMove(-50, 0, false);
    g.onMouseUp();
    g.onMouseDown();
    g.onMouseUp();
    expect(g.consumeClickSuppression()).toBe(false);

    // Pointer-locked look + click
    g.onMouseDown();
    g.onMouseMove(-100, 0, true);
    g.onMouseUp();
    expect(g.consumeClickSuppression()).toBe(false);
  });

  it('drag at open sarcophagus rotates yaw/pitch freely with 0 drift and does NOT pick up mask or change lid', () => {
    const { sim, live, colliders } = makeOpenSarcophagusSim();
    const h = makeDesktopHarness(sim, live, colliders);
    const yawBefore = sim.state.walker.yaw;
    const pitchBefore = sim.state.walker.pitch;

    h.mouseDown();
    for (let i = 0; i < 24; i++) h.mouseMove(-17.5, -80 / 24);
    h.mouseUp();
    const clickRes = h.canvasClick();

    expect(clickRes).toBeNull();
    expect(sim.state.walker.yaw - yawBefore).toBeCloseTo(1.05, 5);
    expect(sim.state.walker.pitch - pitchBefore).toBeCloseTo(0.20, 5);
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBe(1);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
    expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');
    expect(sim.state.mechanisms.escapeActive).toBe(false);

    const yawAfterDrag = sim.state.walker.yaw;
    const pitchAfterDrag = sim.state.walker.pitch;
    h.idleTicks(30);
    expect(sim.state.walker.yaw).toBe(yawAfterDrag);
    expect(sim.state.walker.pitch).toBe(pitchAfterDrag);
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBe(1);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
  });

  it('deliberate stationary click at open sarcophagus still picks up mask', () => {
    const { sim, live, colliders } = makeOpenSarcophagusSim();
    const h = makeDesktopHarness(sim, live, colliders);
    h.mouseDown();
    h.mouseUp();
    const res = h.canvasClick();

    expect(res?.action).toBe('lift_mask');
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
    expect(sim.state.mechanisms.escapeActive).toBe(true);
  });

  it('deliberate KeyE at open sarcophagus still picks up mask even right after a look drag', () => {
    const { sim, live, colliders } = makeOpenSarcophagusSim();
    const h = makeDesktopHarness(sim, live, colliders);
    h.mouseDown();
    h.mouseMove(-120, 0);
    h.mouseUp();
    expect(h.canvasClick()).toBeNull();
    expect(sim.state.mechanisms.maskLifted).toBe(false);

    const res = h.pressKeyE();
    expect(res.action).toBe('lift_mask');
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);
  });

  it('unrelated nearby interaction (Area 1 camp tool pickup + oil lamp lighting) is preserved and drag-safe', () => {
    const { sim, live, colliders } = makeLiveSim();
    const h = makeDesktopHarness(sim, live, colliders);

    // Stand directly beside the unlit torch on the Area 1 supply crate
    const torchPos = sim.state.tools.positions.torch;
    sim.state.walker.x = torchPos[0];
    sim.state.walker.z = torchPos[2];

    // Look drag near crate must NOT accidentally pick up the torch
    h.mouseDown();
    h.mouseMove(-80, 10);
    h.mouseUp();
    expect(h.canvasClick()).toBeNull();
    expect(sim.state.tools.inventory.torch.location).toBe('camp_crate');

    // Deliberate stationary click picks up the torch from the crate
    h.mouseDown();
    h.mouseUp();
    const pickup = h.canvasClick();
    expect(pickup?.action).toBe('pickup');
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');

    // Move to the far side of the camp oil lamp (within 3.0 m of lamp, > 3.2 m from crate tools) and light the torch via KeyE
    sim.state.walker.x = 26.5;
    sim.state.walker.z = 51.2;
    const light = h.pressKeyE();
    expect(light.action).toBe('light_torch');
    expect(sim.state.tools.inventory.torch.lit).toBe(true);
  });
});

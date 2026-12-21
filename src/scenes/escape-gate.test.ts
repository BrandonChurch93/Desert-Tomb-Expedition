import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BlockoutScene, DOOR_HOLD_SPECS } from './blockout';
import { interactLive, liveNumbers } from '../walk/live-step';
import { newSessionRigState, stepSessionFrame } from '../walk/session-input';
import { WalkSimulation } from '../walk/simulation';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);

function prepareSarcophagusLidOpen(): WalkSimulation {
  const sim = new WalkSimulation(showcaseConfig.seed);
  const s = sim.state;
  const nums = liveNumbers(showcaseConfig);
  s.areaId = '8';
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.key.location = 'rides_at';
  s.walker.x = -0.25;
  s.walker.y = -3.5;
  s.walker.z = -105.4;
  interactLive(sim, nums); // light_burial_oil
  s.walker.x = 0;
  s.walker.y = -3.0;
  s.walker.z = -108.5;
  interactLive(sim, nums); // unlock_sarcophagus
  s.walker.x = -1.3;
  s.walker.z = -110.25;
  interactLive(sim, nums); // push_sarcophagus_lid
  for (let i = 0; i < 420; i++) sim.stepOneTick();
  return sim;
}

describe('Ruling 496f Mechanism 1: burial/escape split, escape start gate, and setback/re-entry paths', () => {
  it('(3a) splits burial_escape into tracked burial and escape groups with burial ahead of gallery_kings_far', () => {
    const scene = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      const ids = scene.getDeferredLoadStatus().map((g) => g.id);
      expect(ids).toContain('burial');
      expect(ids).toContain('escape');
      expect(ids).not.toContain('burial_escape');

      const door5 = DOOR_HOLD_SPECS.find((d) => d.id === 'door5_burial_seal');
      expect(door5).toBeDefined();
      expect(door5?.requiredGroups).toEqual(['gallery_scorpion', 'burial']);

      const order = BlockoutScene.WALK_PREFETCH_ORDER;
      expect(order.indexOf('burial')).toBe(order.indexOf('gallery_scorpion') + 1);
      expect(order.indexOf('burial')).toBeLessThan(order.indexOf('gallery_kings_far'));
      expect(order.indexOf('escape')).toBeGreaterThan(order.indexOf('burial'));

      expect(scene.isEscapeReady()).toBe(false);
    } finally {
      scene.dispose();
    }
  });

  it('(3a) refuses to start escape via interactLive while any escape asset is unloaded, then succeeds once ready', () => {
    const sim = prepareSarcophagusLidOpen();
    const nums = liveNumbers(showcaseConfig);
    let escapeReady = false;
    let blockedCalls = 0;

    // 1. Direct mask-pickup path (walker within 3.2 m of mask in sarcophagus)
    const blocked1 = interactLive(sim, nums, undefined, {
      canStartEscape: () => escapeReady,
      onEscapeBlocked: () => { blockedCalls += 1; },
    });
    expect(blocked1.action).toBe('lift_mask_waiting');
    expect(blockedCalls).toBe(1);
    expect(sim.state.mechanisms.escapeActive).toBe(false);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
    expect(sim.state.stateId).not.toBe('escape_burial_start');
    expect(sim.state.tools.doorSealMessages.length).toBeGreaterThan(0);

    // 2. Sarcophagus use-only path (skipping direct tool pickup)
    const blocked2 = interactLive(sim, nums, { hand: 'main', at: [-1.3, -2.5, -110.25], useOnly: true }, {
      canStartEscape: () => escapeReady,
      onEscapeBlocked: () => { blockedCalls += 1; },
    });
    expect(blocked2.action).toBe('lift_mask_waiting');
    expect(blockedCalls).toBe(2);
    expect(sim.state.mechanisms.escapeActive).toBe(false);
    expect(sim.state.mechanisms.maskLifted).toBe(false);

    // 3. Once escape group is ready, mask lift succeeds cleanly and clears the waiting message
    escapeReady = true;
    const lifted = interactLive(sim, nums, undefined, {
      canStartEscape: () => escapeReady,
      onEscapeBlocked: () => { blockedCalls += 1; },
    });
    expect(lifted.action).toBe('lift_mask');
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.stateId).toBe('escape_burial_start');
    expect(sim.state.tools.doorSealMessages).toEqual([]);
  });

  it('(3a) refuses to start escape via XR stepSessionFrame while escape is unloaded, then succeeds once ready', () => {
    const sim = prepareSarcophagusLidOpen();
    const nums = liveNumbers(showcaseConfig);
    const st = newSessionRigState();
    const sessionNums = {
      turn: 'snap' as const,
      tickHz: 60,
      snapDegrees: 30,
      smoothDegreesPerSecond: 90,
      deadzone: 0.2,
      stickThreshold: 0.5,
      pressAt: 0.5,
      releaseAt: 0.3,
    };
    const maskPos = sim.state.tools.positions.mask;
    const w = sim.state.walker;
    const localMask: [number, number, number] = [maskPos[0] - w.x, maskPos[1] - w.y, maskPos[2] - w.z];

    let escapeReady = false;
    const sampleGrab = {
      head: { position: [0, nums.eyeHeightM, 0] as [number, number, number], quaternion: [0, 0, 0, 1] as const },
      left: null,
      right: {
        kind: 'controller' as const,
        position: localMask,
        quaternion: [0, 0, 0, 1] as const,
        stick: [0, 0] as const,
        trigger: 0,
        squeeze: 1,
        pinch: 0,
        stickPressed: false,
      },
    };
    const rBlocked = stepSessionFrame(sim, [], nums, sessionNums, st, sampleGrab, 1, undefined, {
      canStartEscape: () => escapeReady,
    });
    expect(rBlocked.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(false);

    // Release squeeze, mark escape ready, then grab again
    const sampleRelease = {
      ...sampleGrab,
      right: { ...sampleGrab.right, squeeze: 0 },
    };
    stepSessionFrame(sim, [], nums, sessionNums, st, sampleRelease, 1, undefined, {
      canStartEscape: () => escapeReady,
    });
    escapeReady = true;
    const rReady = stepSessionFrame(sim, [], nums, sessionNums, st, sampleGrab, 1, undefined, {
      canStartEscape: () => escapeReady,
    });
    expect(rReady.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.stateId).toBe('escape_burial_start');
  });

  it('(3c) Door 5 holds until gallery_scorpion + burial are ready, opens without waiting on escape/gallery_kings_far, and passes re-entry + outward escape cleanly', () => {
    const scene = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      // Unloaded burial -> Door 5 clamps inward crossing at -103.5
      expect(scene.clampWalkerZForDoorHolds(-103.0, -104.2, 16.67)).toBe(-103.5);

      // Mark gallery_scorpion and burial ready while escape and gallery_kings_far remain unloaded
      const internal = scene as unknown as {
        deferredGroups: Map<string, { status: { ready: boolean; readyAtMs: number | null } }>;
      };
      internal.deferredGroups.get('gallery_scorpion')!.status.ready = true;
      internal.deferredGroups.get('burial')!.status.ready = true;
      expect(scene.isEscapeReady()).toBe(false);

      // Door 5 opens with 0 additional hold even though escape & gallery_kings_far are still unloaded
      const holdBefore = scene.getDoorHoldStats().find((s) => s.id === 'door5_burial_seal')!.holdMs;
      expect(scene.clampWalkerZForDoorHolds(-103.0, -104.2, 16.67)).toBe(-104.2);

      // Re-entry across Door 5 after a gallery setback (e.g. sb_gallery_scorpion) costs 0 ms
      expect(scene.clampWalkerZForDoorHolds(-103.0, -104.5, 16.67)).toBe(-104.5);
      const holdAfterReentry = scene.getDoorHoldStats().find((s) => s.id === 'door5_burial_seal')!.holdMs;
      expect(holdAfterReentry).toBe(holdBefore);

      // Outward escape crossing (+z) across Door 5 (and after sb_escape_gallery at -104.5) is never clamped
      expect(scene.clampWalkerZForDoorHolds(-104.5, -102.5, 16.67)).toBe(-102.5);

      // Once escape finishes alone, isEscapeReady() stays false until gallery_kings_far is also ready (Ruling 538ep Task 2b)
      internal.deferredGroups.get('escape')!.status.ready = true;
      expect(scene.isEscapeReady()).toBe(false);
      internal.deferredGroups.get('gallery_kings_far')!.status.ready = true;
      expect(scene.isEscapeReady()).toBe(true);
    } finally {
      scene.dispose();
    }
  });

  it('(3c) all 7 escape setbacks return to valid escape checkpoints with mask held and escape active', () => {
    const escapeSetbacks = [
      { id: 'sb_escape_burial', expectedReturn: 'escape_burial_start' },
      { id: 'sb_escape_gallery', expectedReturn: 'escape_gallery_start' },
      { id: 'sb_escape_keyroom', expectedReturn: 'escape_keyroom_start' },
      { id: 'sb_escape_bridge_sand', expectedReturn: 'escape_bridge_start' },
      { id: 'sb_escape_bridge_fall', expectedReturn: 'escape_bridge_start' },
      { id: 'sb_escape_pillars', expectedReturn: 'escape_pillars_start' },
      { id: 'sb_escape_ramp', expectedReturn: 'escape_ramp_start' },
    ] as const;

    const sim = prepareSarcophagusLidOpen();
    const nums = liveNumbers(showcaseConfig);
    expect(interactLive(sim, nums, undefined, { canStartEscape: () => true }).action).toBe('lift_mask');
    expect(sim.state.mechanisms.escapeActive).toBe(true);

    const internal = sim as unknown as { triggerSetBack: (id: string) => void };
    for (const sb of escapeSetbacks) {
      internal.triggerSetBack(sb.id);
      expect(sim.state.stateId).toBe(sb.expectedReturn);
      expect(sim.state.mechanisms.escapeActive).toBe(true);
      expect(sim.state.mechanisms.maskLifted).toBe(true);
    }
  });

  it('(4) Ruling 498f: escape finishes before gallery_kings_far starts so small escape files never queue behind the 14.8 MB far-kings pack', () => {
    const scene = new BlockoutScene(1, 'rough', true);
    try {
      const internal = scene as unknown as {
        deferredGroups: Map<string, { status: { ready: boolean; triggered: boolean } }>;
        triggerGroupById: (id: string, z: number | null) => Promise<void>;
      };
      const triggeredOrder: string[] = [];
      internal.triggerGroupById = (id: string) => {
        triggeredOrder.push(id);
        return Promise.resolve();
      };

      // Burial is ready, escape is NOT yet ready -> z <= -95 triggers escape only, NOT gallery_kings_far
      internal.deferredGroups.get('burial')!.status.ready = true;
      internal.deferredGroups.get('escape')!.status.ready = false;
      scene.ensureUnitsForZ(-95.5);
      expect(triggeredOrder).toContain('escape');
      expect(triggeredOrder).not.toContain('gallery_kings_far');

      // Inside Burial Chamber while escape still loading -> still does NOT trigger gallery_kings_far
      triggeredOrder.length = 0;
      scene.ensureUnitsForZ(-104.5);
      expect(triggeredOrder).toContain('escape');
      expect(triggeredOrder).not.toContain('gallery_kings_far');

      // Once escape is ready -> z <= -95 triggers gallery_kings_far
      triggeredOrder.length = 0;
      internal.deferredGroups.get('escape')!.status.ready = true;
      scene.ensureUnitsForZ(-95.5);
      expect(triggeredOrder).toContain('gallery_kings_far');
    } finally {
      scene.dispose();
    }
  });

  it('(5) Ruling 538ep Task 2b: escape start waits for gallery_kings_far (late-arrival proof on desktop + headset) while keeping Ruling 498f load order unchanged', () => {
    const scene = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      const internal = scene as unknown as {
        deferredGroups: Map<string, { status: { ready: boolean; triggered: boolean } }>;
        triggerGroupById: (id: string, z: number | null) => Promise<void>;
      };
      const triggered: string[] = [];
      internal.triggerGroupById = (id: string) => {
        triggered.push(id);
        return Promise.resolve();
      };

      // While escape is NOT ready, ensureEscapeLoading triggers only escape (never gallery_kings_far)
      scene.ensureEscapeLoading(-110.25);
      expect(triggered).toEqual(['escape']);
      expect(scene.isEscapeReady()).toBe(false);

      // Late-arrival scenario: escape finishes, but gallery_kings_far is still loading
      triggered.length = 0;
      internal.deferredGroups.get('escape')!.status.ready = true;
      internal.deferredGroups.get('gallery_kings_far')!.status.ready = false;
      expect(scene.isEscapeReady()).toBe(false);

      const nums = liveNumbers(showcaseConfig);

      // Desktop live path: lift_mask waits while gallery_kings_far is unready and kicks gallery_kings_far
      const simDesktop = prepareSarcophagusLidOpen();
      const desktopBlocked = interactLive(simDesktop, nums, undefined, {
        canStartEscape: () => scene.isEscapeReady(),
        onEscapeBlocked: () => scene.ensureEscapeLoading(-110.25),
      });
      expect(desktopBlocked.action).toBe('lift_mask_waiting');
      expect(simDesktop.state.mechanisms.escapeActive).toBe(false);
      expect(simDesktop.state.mechanisms.maskLifted).toBe(false);
      expect(triggered).toContain('gallery_kings_far');

      // Headset XR path: controller grab at mask ALSO waits while gallery_kings_far is unready
      const simHeadset = prepareSarcophagusLidOpen();
      const st = newSessionRigState();
      const sessionNums = {
        turn: 'snap' as const,
        tickHz: 60,
        snapDegrees: 30,
        smoothDegreesPerSecond: 90,
        deadzone: 0.2,
        stickThreshold: 0.5,
        pressAt: 0.5,
        releaseAt: 0.3,
      };
      const maskPos = simHeadset.state.tools.positions.mask;
      const w = simHeadset.state.walker;
      const localMask: [number, number, number] = [maskPos[0] - w.x, maskPos[1] - w.y, maskPos[2] - w.z];
      const sampleGrab = {
        head: { position: [0, nums.eyeHeightM, 0] as [number, number, number], quaternion: [0, 0, 0, 1] as const },
        left: null,
        right: {
          kind: 'controller' as const,
          position: localMask,
          quaternion: [0, 0, 0, 1] as const,
          stick: [0, 0] as const,
          trigger: 0,
          squeeze: 1,
          pinch: 0,
          stickPressed: false,
        },
      };
      const xrBlocked = stepSessionFrame(simHeadset, [], nums, sessionNums, st, sampleGrab, 1, undefined, {
        canStartEscape: () => scene.isEscapeReady(),
        onEscapeBlocked: () => scene.ensureEscapeLoading(-110.25),
      });
      expect(xrBlocked.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);
      expect(simHeadset.state.mechanisms.escapeActive).toBe(false);

      // Late arrival completes: gallery_kings_far becomes ready -> both desktop and headset release cleanly
      internal.deferredGroups.get('gallery_kings_far')!.status.ready = true;
      expect(scene.isEscapeReady()).toBe(true);

      const desktopLifted = interactLive(simDesktop, nums, undefined, {
        canStartEscape: () => scene.isEscapeReady(),
        onEscapeBlocked: () => scene.ensureEscapeLoading(-110.25),
      });
      expect(desktopLifted.action).toBe('lift_mask');
      expect(simDesktop.state.mechanisms.escapeActive).toBe(true);
      expect(simDesktop.state.stateId).toBe('escape_burial_start');

      stepSessionFrame(
        simHeadset,
        [],
        nums,
        sessionNums,
        st,
        { ...sampleGrab, right: { ...sampleGrab.right, squeeze: 0 } },
        1,
        undefined,
        { canStartEscape: () => scene.isEscapeReady() },
      );
      const xrLifted = stepSessionFrame(simHeadset, [], nums, sessionNums, st, sampleGrab, 1, undefined, {
        canStartEscape: () => scene.isEscapeReady(),
      });
      expect(xrLifted.actions.some((a) => a.action === 'lift_mask')).toBe(true);
      expect(simHeadset.state.mechanisms.escapeActive).toBe(true);
      expect(simHeadset.state.stateId).toBe('escape_burial_start');
    } finally {
      scene.dispose();
    }
  });
});

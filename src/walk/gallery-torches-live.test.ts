// SP5 / SP18: Ordinary-play Gallery of Kings wall torch lighting on desktop (interactLive) and XR (hand touch).
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { buildLayoutColliders } from '../scenes/colliders';
import { dropTool, lightWalkerTorch, pickUpTool } from '../hands/tools';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import { WalkSimulation } from './simulation';
import {
  GALLERY_TORCH_REACH_M,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';

const live = liveNumbers(config);
const session = sessionNumbers(config);
const colliders = buildLayoutColliders();

function makeHand(over: Partial<SessionHandSample> = {}): SessionHandSample {
  return {
    kind: 'controller',
    position: [0, 1.2, -0.3],
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
    ...over,
  };
}

function makeSample(over: Partial<SessionSample> = {}): SessionSample {
  return {
    head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
    left: makeHand({ position: [-0.2, 1.2, -0.3] }),
    right: makeHand({ position: [0.2, 1.2, -0.3] }),
    ...over,
  };
}

/** Places a fresh WalkSimulation at an Area 7 spot with the walker carrying (optionally lit) torch. */
function gallerySim(x: number, z: number, opts: { carryTorch?: boolean; lit?: boolean } = {}): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  sim.state.areaId = '7';
  sim.state.stateId = 'gallery_entry';
  sim.state.walker.x = x;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = z;
  sim.state.walker.yaw = 0;
  if (opts.carryTorch !== false) {
    pickUpTool(sim.state.tools, 'torch', 'other');
    if (opts.lit) lightWalkerTorch(sim.state.tools);
  }
  return sim;
}

describe('Gallery of Kings wall torches — ordinary play (SP5 / SP18)', () => {
  it('never lights a wall torch by itself or with an unlit / dropped torch', () => {
    const t0 = GALLERY_TORCHES[0];
    const sim = gallerySim(t0.x + 1.5, t0.z, { carryTorch: true, lit: false });

    // Stepping ticks alone never lights any wall torch
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 30);
    expect(sim.state.mechanisms.galleryTorchesLit.every((v) => !v)).toBe(true);

    // Desktop interact with unlit torch does not light
    const rUnlit = interactLive(sim, live);
    expect(rUnlit.action).not.toBe('light_gallery_torch');
    expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(false);
    expect(liveInteractionPrompts(sim.state, live.eyeHeightM).some((p) => p.text.includes('wall torch'))).toBe(false);

    // Lighting torch then dropping it on the floor prevents lighting from afar
    lightWalkerTorch(sim.state.tools);
    dropTool(sim.state.tools, 'torch', [t0.x + 1.5, -3.5, t0.z]);
    expect(liveInteractionPrompts(sim.state, live.eyeHeightM).some((p) => p.text.includes('wall torch'))).toBe(false);
  });

  it('lights the nearest unlit wall torch via desktop interactLive and updates prompt', () => {
    const t0 = GALLERY_TORCHES[0]; // left pillar 2: x = -3.4
    const sim = gallerySim(t0.x + 2.0, t0.z + 1.2, { carryTorch: true, lit: true });

    const beforePrompts = liveInteractionPrompts(sim.state, live.eyeHeightM);
    expect(beforePrompts.some((p) => p.text === 'E: Light wall torch')).toBe(true);

    const res = interactLive(sim, live);
    expect(res.action).toBe('light_gallery_torch');
    expect(sim.state.mechanisms.galleryTorchesLit[t0.index]).toBe(true);
    expect(sim.state.mechanisms.galleryTorchesLit.filter(Boolean)).toHaveLength(1);

    // Once lit, no prompt for that same torch
    const afterPrompts = liveInteractionPrompts(sim.state, live.eyeHeightM);
    expect(afterPrompts.some((p) => p.text === 'E: Light wall torch')).toBe(false);
  });

  it('triggers giant scorpion emergence when right pillar 7 (index 13) is lit in ordinary play', () => {
    const rightPillar7 = GALLERY_TORCHES[13];
    expect(rightPillar7.side).toBe('right');
    expect(rightPillar7.pillarNumber).toBe(7);

    // Stand approaching right pillar 7 (in view, z = -89.2, well south of the z <= -94.85 walk trigger)
    const sim = gallerySim(rightPillar7.x - 1.5, rightPillar7.z + 1.2, { carryTorch: true, lit: true });
    expect(sim.state.mechanisms.scorpionEmerged).toBe(false);

    const res = interactLive(sim, live);
    expect(res.action).toBe('light_gallery_torch');
    expect(sim.state.mechanisms.galleryTorchesLit[13]).toBe(true);

    // Next simulation tick runs stepMechanisms and emerges the scorpion
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1);
    expect(sim.state.mechanisms.scorpionEmerged).toBe(true);
  });

  it('lights a wall torch in XR by touching its flame point with the hand holding the lit torch', () => {
    const t8 = GALLERY_TORCHES[8]; // right pillar 2: x = 3.4, firePoint y = -1.0 (2.5 m above floor -3.5)
    const sim = gallerySim(t8.x - 0.6, t8.z, { carryTorch: true, lit: true });
    const rig = newSessionRigState();

    // Torch is in other_hand (left). Reach left hand to t8.firePoint (dx = +0.6, y = 2.5 above floor, dz = 0).
    const frame = stepSessionFrame(
      sim,
      colliders,
      live,
      session,
      rig,
      makeSample({
        left: makeHand({ position: [0.6, 2.45, 0], squeeze: 0, pinch: 0 }),
      }),
      1,
    );

    expect(frame.actions.some((a) => a.action === 'light_gallery_torch' && a.hand === 'other')).toBe(true);
    expect(sim.state.mechanisms.galleryTorchesLit[t8.index]).toBe(true);
  });

  it('allows lighting all 16 wall torches and keeps them lit across a scorpion set-back (SP18)', () => {
    const sim = gallerySim(0, -72, { carryTorch: true, lit: true });

    for (const t of GALLERY_TORCHES) {
      sim.state.walker.x = t.side === 'left' ? t.x + 1.2 : t.x - 1.2;
      sim.state.walker.z = t.z + 1.0;
      sim.state.walker.yaw = 0;
      const r = interactLive(sim, live);
      expect(r.action).toBe('light_gallery_torch');
      expect(sim.state.mechanisms.galleryTorchesLit[t.index]).toBe(true);
    }
    expect(sim.state.mechanisms.galleryTorchesLit.every(Boolean)).toBe(true);

    // Scorpion set-back resets the walker to gallery entry but keeps every lit wall torch lit
    sim.performAction({ kind: 'action', action: 'take_scorpion_hit' });
    expect(sim.state.mechanisms.galleryTorchesLit.every(Boolean)).toBe(true);
  });
});

// Focused tests for Status 180 live Area 7 (Gallery of Kings & Giant Scorpion) interactions.
// Covers:
//   - Single wall-sconce lighting with held lit torch (never lights neighbours)
//   - Failed reach, out-of-room bounds, unlit/dropped/holder torch, wrong VR hand, repeated press
//   - Right pillar 7 (index 13) lighting triggering scorpion emergence
//   - Lawful Area 6 key pickup -> gear jam -> pry-bar hand state (SP16) entering Area 7
//   - Scorpion encounter timing (pre-emergence / post-defeat), range, direction, stowed bar,
//     wrong tool/hand, swing cooldown on repeated presses, defeat persistence on Area 8 return,
//     set-back persistence (lit torches stay lit, scorpion resets), and sconce-vs-scorpion disambiguation.

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import {
  dropTool,
  holsterTool,
  lightWalkerTorch,
  pickUpTool,
  placeTorchInHolder,
} from '../hands/tools';
import { BlockoutScene } from '../scenes/blockout';
import { floorHeightAt } from '../scenes/colliders';
import { SCORPION_FIGHT_POS, SCORPION_TRIGGER_Z } from '../scenes/mechanisms';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import {
  GALLERY_TORCH_DESKTOP_REACH_M,
  GALLERY_TORCH_HAND_REACH_M,
  SCORPION_STRIKE_COOLDOWN_S,
  SCORPION_STRIKE_DESKTOP_REACH_M,
  SCORPION_STRIKE_HAND_REACH_M,
} from './gallery-live-interactions';
import { interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from './live-step';
import { WalkSimulation } from './simulation';

const LIVE = liveNumbers(showcaseConfig);
const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

function placeWalker(sim: WalkSimulation, x: number, z: number, yaw = 0, areaId = '7'): void {
  const y = floorHeightAt(x, z);
  sim.state.walker.x = x;
  sim.state.walker.y = y;
  sim.state.walker.z = z;
  sim.state.walker.eyeY = y + LIVE.eyeHeightM;
  sim.state.walker.yaw = yaw;
  sim.state.areaId = areaId;
}

function equipLawfulGalleryTools(sim: WalkSimulation): void {
  pickUpTool(sim.state.tools, 'torch', 'other');
  lightWalkerTorch(sim.state.tools);
  pickUpTool(sim.state.tools, 'prybar', 'main');
}

function litTorchIndices(sim: WalkSimulation): number[] {
  return sim.state.mechanisms.galleryTorchesLit
    .map((lit, idx) => (lit ? idx : -1))
    .filter((idx) => idx >= 0);
}

describe('Area 7 live gallery wall sconces (SP18)', () => {
  it('lights only the chosen wall sconce when reached with a held lit torch, never its neighbours', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      equipLawfulGalleryTools(sim);

      // Stand at planned path stop for left pillar 4 (index 2: [-3.4, -1.5, -84.35]) -> 0.80 m away
      const left4 = GALLERY_TORCHES[2];
      placeWalker(sim, -2.6, left4.z, Math.PI / 2, '7');
      const res = interactLive(sim, LIVE);
      expect(res.action).toBe('light_gallery_torch');
      expect(litTorchIndices(sim)).toEqual([2]);
      // Verify neighbours left 3 (1), left 5 (3), and opposite right 4 (10) remain unlit
      expect(sim.state.mechanisms.galleryTorchesLit[1]).toBe(false);
      expect(sim.state.mechanisms.galleryTorchesLit[3]).toBe(false);
      expect(sim.state.mechanisms.galleryTorchesLit[10]).toBe(false);

      // Visual sync reflects exact single lit sconce
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(scene.galleryUnit.lights[2].intensity).toBeGreaterThan(0);
      expect(scene.galleryUnit.lights[1].intensity).toBe(0);
      expect(scene.galleryUnit.lights[3].intensity).toBe(0);
      expect(scene.galleryUnit.lights[10].intensity).toBe(0);

      // Repeated press at the already-lit sconce does not re-light or ignite neighbours
      expect(interactLive(sim, LIVE).action).toBe('none');
      expect(litTorchIndices(sim)).toEqual([2]);
    } finally {
      scene.dispose();
    }
  });

  it('rejects failed reach (aisle centre, out-of-reach distance, outside Area 7 bounds, VR hand out of reach)', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    equipLawfulGalleryTools(sim);
    const left2 = GALLERY_TORCHES[0]; // [-3.4, -1.5, -77.35]

    // 1. Aisle centre (x = 0 -> 3.4 m away)
    placeWalker(sim, 0, left2.z, Math.PI / 2, '7');
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(litTorchIndices(sim)).toEqual([]);

    // 2. Just outside desktop reach (1.6 m -> 1.75 m away)
    placeWalker(sim, left2.x + GALLERY_TORCH_DESKTOP_REACH_M + 0.15, left2.z, Math.PI / 2, '7');
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(litTorchIndices(sim)).toEqual([]);

    // 3. Outside Area 7 bounds (0.2 m outside west wall at x = -4.6, only 1.2 m from left pillar 2 — would be in reach without bounds check)
    placeWalker(sim, -4.6, left2.z, -Math.PI / 2, '7');
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(litTorchIndices(sim)).toEqual([]);

    // 4. Tracked VR hand holding lit torch (other hand) outside 3D hand reach (0.65 m)
    placeWalker(sim, -2.6, left2.z, Math.PI / 2, '7');
    expect(
      interactLive(sim, LIVE, {
        hand: 'other',
        at: [left2.x + GALLERY_TORCH_HAND_REACH_M + 0.2, -1.5, left2.z],
        useOnly: true,
      }).action,
    ).toBe('none');
    expect(litTorchIndices(sim)).toEqual([]);

    // 5. Tracked VR hand holding lit torch within 3D hand reach lights ONLY left pillar 2
    expect(
      interactLive(sim, LIVE, {
        hand: 'other',
        at: [left2.x + 0.3, -1.3, left2.z],
        useOnly: true,
      }).action,
    ).toBe('light_gallery_torch');
    expect(litTorchIndices(sim)).toEqual([0]);
  });

  it('blocks sconce lighting for unlit torch, dropped/holder torch, or wrong VR hand', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const right3 = GALLERY_TORCHES[9]; // [3.4, -1.5, -80.85]
    placeWalker(sim, 2.6, right3.z, -Math.PI / 2, '7');

    // 1. No torch in hand (still at camp crate)
    expect(interactLive(sim, LIVE).action).toBe('gallery_torch_blocked');
    expect(litTorchIndices(sim)).toEqual([]);

    // 2. Unlit torch in hand
    pickUpTool(sim.state.tools, 'torch', 'other');
    expect(interactLive(sim, LIVE).action).toBe('gallery_torch_blocked');
    expect(litTorchIndices(sim)).toEqual([]);

    // 3. Lit torch placed in Area 7 iron holder (not in hand)
    lightWalkerTorch(sim.state.tools);
    placeTorchInHolder(sim.state.tools, 'holder_gallery');
    expect(interactLive(sim, LIVE).action).toBe('gallery_torch_blocked');
    expect(litTorchIndices(sim)).toEqual([]);

    // 4. Lit torch dropped on ground
    dropTool(sim.state.tools, 'torch', [2.6, -3.42, right3.z]);
    expect(interactLive(sim, LIVE, { hand: 'other', at: [right3.x - 0.2, -1.3, right3.z], useOnly: true }).action).toBe(
      'gallery_torch_blocked',
    );
    expect(litTorchIndices(sim)).toEqual([]);

    // 5. VR wrong hand: lit torch is in 'other_hand', prybar in 'main_hand', press with 'main' hand
    pickUpTool(sim.state.tools, 'torch', 'other');
    pickUpTool(sim.state.tools, 'prybar', 'main');
    expect(
      interactLive(sim, LIVE, { hand: 'main', at: [right3.x - 0.2, -1.3, right3.z], useOnly: true }).action,
    ).toBe('gallery_torch_blocked');
    expect(litTorchIndices(sim)).toEqual([]);
  });

  it('triggers scorpion emergence when right pillar 7 (index 13) is lit even before passing z = -94.85', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    equipLawfulGalleryTools(sim);
    const right7 = GALLERY_TORCHES[13]; // [3.4, -1.5, -94.85]

    // Stand north-ward of trigger line? No, south of trigger line (z = -94.3 > -94.85) within 1.6 m of right 7
    placeWalker(sim, 2.6, -94.3, -Math.PI / 2, '7');
    stepLiveTicks(sim, [], LIVE, STILL, 1);
    expect(sim.state.mechanisms.scorpionEmerged).toBe(false);

    const res = interactLive(sim, LIVE);
    expect(res.action).toBe('light_gallery_torch');
    expect(litTorchIndices(sim)).toEqual([13]);

    stepLiveTicks(sim, [], LIVE, STILL, 1);
    expect(sim.state.mechanisms.scorpionEmerged).toBe(true);
    expect(sim.state.mechanisms.scorpionPosition).toEqual([...SCORPION_FIGHT_POS]);
  });
});

describe('Lawful Area 6 key/jam pry-bar inventory state into Area 7 (SP16)', () => {
  it('restores prybar to main_hand after taking the key and jamming the gears while keeping lit torch in other_hand', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    // Lawful tools carried from camp: lit torch in other_hand, prybar in main_hand
    equipLawfulGalleryTools(sim);
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');

    // Step 1: Take pedestal key inside Area 6 -> key pickup holsters prybar to rides_at, then key holsters to rides_at
    placeWalker(sim, -0.5, -67.2, 0, '6');
    expect(interactLive(sim, LIVE).action).toBe('pickup');
    expect(sim.state.mechanisms.keyTaken).toBe(true);
    expect(sim.state.mechanisms.keyRoomTrapActive).toBe(true);
    expect(sim.state.tools.inventory.key.location).toBe('rides_at');
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    expect(sim.state.tools.inventory.torch.lit).toBe(true);

    // Step 2: Jam bronze gears in left recess [-1.9, -68.8] -> SP16 frees prybar into main_hand
    placeWalker(sim, -1.9, -68.8, Math.PI / 2, '6');
    expect(interactLive(sim, LIVE).action).toBe('jam_gears');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(sim.state.stateId).toBe('keyroom_unlocked');
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    expect(sim.state.tools.inventory.torch.lit).toBe(true);
    expect(sim.state.tools.inventory.key.location).toBe('rides_at');
  });
});

describe('Area 7 live giant scorpion encounter (timing, range, direction, tool/hand/stowed, cooldown, persistence)', () => {
  it('enforces encounter timing (cannot strike before emergence), range, and facing direction', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    equipLawfulGalleryTools(sim);

    // 1. Before emergence: even at z = -94.5 facing -z, scorpion has not emerged yet -> none
    placeWalker(sim, 0, -94.5, 0, '7');
    expect(sim.state.mechanisms.scorpionEmerged).toBe(false);
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);

    // 2. Trigger emergence by passing SCORPION_TRIGGER_Z (-94.85)
    placeWalker(sim, 0, SCORPION_TRIGGER_Z - 0.05, 0, '7');
    stepLiveTicks(sim, [], LIVE, STILL, 1);
    expect(sim.state.mechanisms.scorpionEmerged).toBe(true);

    // 3. Failed desktop reach: at z = -94.9 (3.90 m from SCORPION_FIGHT_POS -98.8, > 3.2 m)
    expect(Math.abs(SCORPION_FIGHT_POS[2] - sim.state.walker.z)).toBeGreaterThan(SCORPION_STRIKE_DESKTOP_REACH_M);
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);

    // 4. Failed desktop direction: at layout fight point [0, -96.0] (2.80 m, in range) facing away or sideways
    placeWalker(sim, 0, -96.0, Math.PI, '7'); // facing +z (back turned)
    expect(interactLive(sim, LIVE).action).toBe('none');
    placeWalker(sim, 0, -96.0, Math.PI / 2, '7'); // facing -x (sideways)
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);

    // 5. Failed VR hand reach & behind-back direction
    placeWalker(sim, 0, -96.0, 0, '7');
    expect(
      interactLive(sim, LIVE, {
        hand: 'main',
        at: [0, -2.5, SCORPION_FIGHT_POS[2] + SCORPION_STRIKE_HAND_REACH_M + 0.3],
        useOnly: true,
      }).action,
    ).toBe('none');
    expect(
      interactLive(sim, LIVE, {
        hand: 'main',
        at: [0, -2.5, -95.5], // behind walker relative to scorpion at -98.8
        useOnly: true,
      }).action,
    ).toBe('none');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
  });

  it('blocks strikes with stowed prybar, dropped prybar, or wrong VR hand', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    equipLawfulGalleryTools(sim);
    placeWalker(sim, 0, -96.0, 0, '7');
    stepLiveTicks(sim, [], LIVE, STILL, 1);
    expect(sim.state.mechanisms.scorpionEmerged).toBe(true);

    // 1. Stowed prybar on belt loop (rides_at) -> blocked
    holsterTool(sim.state.tools, 'prybar');
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
    const stowedRes = interactLive(sim, LIVE);
    expect(stowedRes.action).toBe('scorpion_strike_blocked');
    expect(stowedRes.detail).toMatch(/stowed/i);
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);

    // 2. Dropped prybar on ground (holding only lit torch) -> blocked
    dropTool(sim.state.tools, 'prybar', [0, -3.42, -92.0]);
    const droppedRes = interactLive(sim, LIVE);
    expect(droppedRes.action).toBe('scorpion_strike_blocked');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);

    // 3. VR wrong hand: prybar in main_hand, lit torch in other_hand, pressing use with 'other' hand -> blocked
    pickUpTool(sim.state.tools, 'prybar', 'main');
    const wrongHandRes = interactLive(sim, LIVE, {
      hand: 'other',
      at: [0, -2.5, -97.2],
      useOnly: true,
    });
    expect(wrongHandRes.action).toBe('scorpion_strike_blocked');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
  });

  it('enforces swing cooldown on repeated actions, defeats on required hits, and persists across return and setback', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      equipLawfulGalleryTools(sim);
      // Light left pillar 2 first to verify torch persistence
      placeWalker(sim, -2.6, GALLERY_TORCHES[0].z, Math.PI / 2, '7');
      expect(interactLive(sim, LIVE).action).toBe('light_gallery_torch');
      expect(litTorchIndices(sim)).toEqual([0]);

      // Trigger emergence and stand at layout fight point [0, -96.0] facing -z
      placeWalker(sim, 0, -96.0, 0, '7');
      stepLiveTicks(sim, [], LIVE, STILL, 1);
      expect(sim.state.mechanisms.scorpionEmerged).toBe(true);

      // Hit 1 lands cleanly and starts cooldown
      const hit1 = interactLive(sim, LIVE);
      expect(hit1.action).toBe('strike_scorpion');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
      expect(sim.state.mechanisms.scorpionStrikeCooldownS).toBeCloseTo(SCORPION_STRIKE_COOLDOWN_S, 6);

      // Immediate repeated press during cooldown is rejected without adding a hit
      expect(interactLive(sim, LIVE).action).toBe('scorpion_strike_cooldown');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);

      // Verify set-back resets scorpion whole while keeping lit torches lit
      sim.triggerSetBack('sb_gallery_scorpion');
      expect(sim.state.mechanisms.scorpionEmerged).toBe(false);
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
      expect(sim.state.mechanisms.scorpionDefeated).toBe(false);
      expect(sim.state.walker.z).toBeCloseTo(-70.2, 3);
      expect(litTorchIndices(sim)).toEqual([0]);

      // Re-engage, land all required hits with cooldown ticks between each
      placeWalker(sim, 0, -96.0, 0, '7');
      stepLiveTicks(sim, [], LIVE, STILL, 1);
      const required = sim.state.mechanisms.scorpionHitsRequired;
      for (let h = 1; h <= required; h++) {
        const res = interactLive(sim, LIVE);
        expect(res.action).toBe(h === required ? 'defeat_scorpion' : 'strike_scorpion');
        expect(sim.state.mechanisms.scorpionHitsTaken).toBe(h);
        if (h < required) {
          stepLiveTicks(sim, [], LIVE, STILL, Math.ceil(SCORPION_STRIKE_COOLDOWN_S * LIVE.tickHz) + 1);
        }
      }
      expect(sim.state.mechanisms.scorpionDefeated).toBe(true);
      expect(sim.state.stateId).toBe('gallery_scorpion_defeated');

      // Repeated presses after defeat do nothing and add no extra hits
      stepLiveTicks(sim, [], LIVE, STILL, 40);
      expect(interactLive(sim, LIVE).action).toBe('none');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(required);

      // Walk into Area 8 (Burial Chamber) and return to Area 7: defeat and lit torches persist
      placeWalker(sim, 0, -106.0, 0, '8');
      stepLiveTicks(sim, [], LIVE, STILL, 10);
      placeWalker(sim, 0, -96.0, 0, '7');
      stepLiveTicks(sim, [], LIVE, STILL, 10);
      expect(sim.state.mechanisms.scorpionDefeated).toBe(true);
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(required);
      expect(litTorchIndices(sim)).toEqual([0]);
      expect(interactLive(sim, LIVE).action).toBe('none');

      // BlockoutScene visual sync matches defeated state & single lit torch
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(scene.galleryUnit.lights[0].intensity).toBeGreaterThan(0);
      expect(scene.galleryUnit.lights[1].intensity).toBe(0);
    } finally {
      scene.dispose();
    }
  });

  it('disambiguates sconce vs emerged scorpion near pillar 8 by facing direction on desktop', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    equipLawfulGalleryTools(sim);
    const left8 = GALLERY_TORCHES[6]; // [-3.4, -1.5, -98.35]

    // Stand at [-2.6, -98.35]: 0.80 m from left pillar 8 sconce (-x) and 2.64 m from scorpion at [0, -98.8] (+x)
    placeWalker(sim, -2.6, left8.z, -Math.PI / 2, '7'); // facing +x toward scorpion
    stepLiveTicks(sim, [], LIVE, STILL, 1);
    expect(sim.state.mechanisms.scorpionEmerged).toBe(true);

    // Facing +x toward scorpion strikes scorpion without lighting the wall sconce behind us
    expect(interactLive(sim, LIVE).action).toBe('strike_scorpion');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
    expect(litTorchIndices(sim)).toEqual([]);

    // Turn to face -x toward left pillar 8 sconce -> lights ONLY left pillar 8 sconce
    sim.state.walker.yaw = Math.PI / 2;
    expect(interactLive(sim, LIVE).action).toBe('light_gallery_torch');
    expect(litTorchIndices(sim)).toEqual([6]);
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
  });
});

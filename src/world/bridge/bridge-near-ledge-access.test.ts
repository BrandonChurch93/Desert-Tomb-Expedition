// Deterministic regression tests for Area 5 (Blade Bridge) near-ledge live access:
// pull chain and oil basin reach, inventory gating, drawn-vs-collision agreement,
// and untouched neighbour controls (independent of Area 4).
//
// State exposure (explicitly labeled):
// - All tests seed the walker's starting pose at Area 5 near ledge (and inventory for
//   the lit-torch checks) because this branch is independent of Area 4's live door patch.
// - Transitions from the near ledge (oil basin lighting, chain pull, 6.0 s deck swing,
//   shaft setback before swing, and stepping onto the deployed span) are reached via
//   live interactLive() + stepLiveTicks() + BlockoutScene.syncFromMechanisms().

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import showcaseConfig from '../../../config/showcase.json';
import { BlockoutScene } from '../../scenes/blockout';
import { fallsIntoBridgeShaft, floorHeightAt, onBridgeDeck } from '../../scenes/colliders';
import { lightWalkerTorch, pickUpTool } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import {
  BRIDGE_OIL_BASIN_DESKTOP_REACH_M,
  BRIDGE_OIL_BASIN_HAND_REACH_M,
  BRIDGE_PULL_CHAIN_DESKTOP_REACH_M,
  BRIDGE_PULL_CHAIN_HAND_REACH_M,
  interactLive,
  liveNumbers,
  stepLiveTicks,
  type LiveMoveInput,
} from '../../walk/live-step';
import { PILLARS_MIRRORS } from '../pillars/spec';
import { BRIDGE_SOLIDS } from './spec';

const LIVE = liveNumbers(showcaseConfig);
const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

function makeSeededNearLedge(
  x = 0,
  z = -55.0,
  opts: { holdTorch?: boolean; lightTorch?: boolean } = {},
): { sim: WalkSimulation; scene: BlockoutScene } {
  const sim = new WalkSimulation(1, LIVE.tickHz);
  const scene = new BlockoutScene(1);
  sim.state.walker.x = x;
  sim.state.walker.z = z;
  sim.state.walker.y = floorHeightAt(x, z);
  sim.state.walker.eyeY = sim.state.walker.y + LIVE.eyeHeightM;
  sim.state.areaId = '5';
  sim.state.stateId = 'bridge_near_ledge';
  if (opts.holdTorch) {
    pickUpTool(sim.state.tools, 'torch', 'main');
    if (opts.lightTorch) {
      lightWalkerTorch(sim.state.tools);
    }
  }
  scene.syncFromMechanisms(sim.state.mechanisms);
  return { sim, scene };
}

function getBridgeFireLights(scene: BlockoutScene): THREE.PointLight[] {
  const lights: THREE.PointLight[] = [];
  scene.bridgeUnit.group.traverse((obj) => {
    if (obj instanceof THREE.PointLight) lights.push(obj);
  });
  return lights;
}

describe('Area 5 near-ledge live pull chain and oil-basin access', () => {
  it('enforces room bounds, reach, and lit-torch inventory rules for the oil basin and pull chain (seeded near-ledge poses)', () => {
    const { sim, scene } = makeSeededNearLedge(0, -55.2, { holdTorch: true, lightTorch: true });
    try {
      // 1. Centreline [0, -55.2] is out of desktop reach for both oil basin (2.3 m) and pull chain (2.24 m)
      expect(Math.hypot(BRIDGE_SOLIDS.oilBasin.centre[0] - 0, BRIDGE_SOLIDS.oilBasin.centre[2] - -55.2)).toBeGreaterThan(
        BRIDGE_OIL_BASIN_DESKTOP_REACH_M,
      );
      expect(Math.hypot(BRIDGE_SOLIDS.pullChain.centre[0] - 0, BRIDGE_SOLIDS.pullChain.centre[2] - -55.2)).toBeGreaterThan(
        BRIDGE_PULL_CHAIN_DESKTOP_REACH_M,
      );
      expect(interactLive(sim, LIVE).action).toBe('none');

      // 2. Outside Area 5 bounds (Area 4 doorway side z = -53.8) cannot interact even if close in X
      sim.state.walker.x = -2.0;
      sim.state.walker.z = -53.8;
      sim.state.areaId = '4';
      expect(interactLive(sim, LIVE).action).toBe('none');

      // 3. Inside Area 5 at oil basin [-1.75, -55.2] WITHOUT torch -> bridge_oil_blocked
      const noTorch = makeSeededNearLedge(-1.75, -55.2, { holdTorch: false });
      try {
        expect(interactLive(noTorch.sim, LIVE).action).toBe('bridge_oil_blocked');
        expect(noTorch.sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
        expect(noTorch.sim.state.mechanisms.bridgeFarBowlsLit).toBe(false);
      } finally {
        noTorch.scene.dispose();
      }

      // 4. Inside Area 5 at oil basin [-1.75, -55.2] WITH UNLIT torch -> bridge_oil_blocked
      const unlitTorch = makeSeededNearLedge(-1.75, -55.2, { holdTorch: true, lightTorch: false });
      try {
        expect(interactLive(unlitTorch.sim, LIVE).action).toBe('bridge_oil_blocked');
        expect(unlitTorch.sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
      } finally {
        unlitTorch.scene.dispose();
      }

      // 5. Inside Area 5 at oil basin with lit torch in main_hand:
      //    - Tracked hand out of 0.65 m reach returns none
      //    - Wrong tracked hand (other_hand) returns bridge_oil_blocked
      //    - Right tracked hand (main_hand) within 0.65 m lights oil basin & far bowls
      sim.state.walker.x = -1.75;
      sim.state.walker.z = -55.2;
      sim.state.areaId = '5';
      const basin = BRIDGE_SOLIDS.oilBasin.centre;
      expect(
        interactLive(sim, LIVE, {
          hand: 'main',
          at: [basin[0] + BRIDGE_OIL_BASIN_HAND_REACH_M + 0.25, basin[1], basin[2]],
        }).action,
      ).toBe('none');
      expect(
        interactLive(sim, LIVE, {
          hand: 'other',
          at: [basin[0] + 0.2, basin[1], basin[2]],
        }).action,
      ).toBe('bridge_oil_blocked');

      const lightsBefore = getBridgeFireLights(scene);
      expect(lightsBefore.length).toBeGreaterThan(0);
      expect(lightsBefore.every((l) => !l.visible && l.intensity === 0)).toBe(true);

      const litRes = interactLive(sim, LIVE, {
        hand: 'main',
        at: [basin[0] + 0.2, basin[1], basin[2]],
      });
      expect(litRes.action).toBe('light_bridge_oil');
      expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);
      expect(sim.state.mechanisms.bridgeFarBowlsLit).toBe(true);
      expect(sim.state.mechanisms.bridgeChainPulled).toBe(false);
      expect(sim.state.stateId).toBe('bridge_lit');

      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(lightsBefore.some((l) => l.visible && l.intensity > 0)).toBe(true);
    } finally {
      scene.dispose();
    }
  });

  it('allows pulling the chain with empty hands (without auto-lighting oil) and keeps bridge deck visual + shaft collision in agreement across 0 -> 0.5 -> 1.0', () => {
    // Seeded at near ledge with NO tools (empty hands, dark room)
    const { sim, scene } = makeSeededNearLedge(0, -55.0, { holdTorch: false });
    try {
      const deckGroup = scene.bridgeUnit.breakableDeck.group;
      const pullChainGroup = scene.bridgeUnit.group.getObjectByName('bridge_pull_chain_group')!;

      // Before chain pull: deck hangs vertically (+PI/2), chain at rest (-2.0), shaft unwalkable
      expect(sim.state.mechanisms.bridgeSwingProgress).toBe(0);
      expect(deckGroup.rotation.x).toBeCloseTo(Math.PI * 0.5, 5);
      expect(pullChainGroup.position.y).toBeCloseTo(BRIDGE_SOLIDS.pullChain.centre[1], 5);
      expect(onBridgeDeck(0, -57.0, 0)).toBe(false);
      expect(fallsIntoBridgeShaft(0, -57.0, 0)).toBe(true);

      // Stepping forward off near ledge before pulling chain triggers sb_bridge_fall setback to [0, -3.5, -55.0]
      sim.state.walker.x = 0;
      sim.state.walker.z = -55.8;
      sim.state.walker.yaw = 0; // faces -Z
      for (let i = 0; i < 30 && sim.state.danger.setBackCount === 0; i++) {
        stepLiveTicks(sim, scene.colliders, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 1);
      }
      expect(sim.state.danger.setBackCount).toBe(1);
      expect(sim.state.walker.z).toBeCloseTo(-55.0, 3);

      // Move to authored pull chain stop [1.8, -55.4]: tracked hand out of 0.60 m reach fails; desktop press succeeds
      sim.state.walker.x = 1.8;
      sim.state.walker.z = -55.4;
      const chain = BRIDGE_SOLIDS.pullChain.centre;
      expect(
        interactLive(sim, LIVE, {
          hand: 'main',
          at: [chain[0] - (BRIDGE_PULL_CHAIN_HAND_REACH_M + 0.25), -2.2, chain[2]],
        }).action,
      ).toBe('none');

      const pullRes = interactLive(sim, LIVE);
      expect(pullRes.action).toBe('pull_bridge_chain');
      expect(sim.state.mechanisms.bridgeChainPulled).toBe(true);
      expect(sim.state.stateId).toBe('bridge_extended');
      // Pulling the chain must NOT cheat-light the oil basin or far bowls
      expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
      expect(sim.state.mechanisms.bridgeFarBowlsLit).toBe(false);

      // Mid-swing at 3.0 s (180 ticks): progress ~0.5, deck at PI/4, chain halfway down, shaft STILL unwalkable
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 180);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.bridgeSwingProgress).toBeCloseTo(0.5, 2);
      expect(deckGroup.rotation.x).toBeCloseTo(Math.PI * 0.25, 2);
      expect(pullChainGroup.position.y).toBeCloseTo(BRIDGE_SOLIDS.pullChain.centre[1] - 0.25, 2);
      expect(onBridgeDeck(0, -57.0, sim.state.mechanisms.bridgeSwingProgress)).toBe(false);
      expect(fallsIntoBridgeShaft(0, -57.0, sim.state.mechanisms.bridgeSwingProgress)).toBe(true);

      // Full swing at 6.0 s (181 more ticks = 361 total): progress === 1, deck level (0 rad), chain pulled -0.5 m
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);
      expect(deckGroup.rotation.x).toBeCloseTo(0, 5);
      expect(pullChainGroup.position.y).toBeCloseTo(BRIDGE_SOLIDS.pullChain.centre[1] - 0.5, 5);
      expect(onBridgeDeck(0, -57.0, 1)).toBe(true);
      expect(fallsIntoBridgeShaft(0, -57.0, 1)).toBe(false);
      // Off the lateral edge (|x| > 0.8) still falls into shaft
      expect(fallsIntoBridgeShaft(1.0, -57.0, 1)).toBe(true);

      // Live step from near ledge [0, -55.5] straight onto the deployed span z < -56.5 succeeds with 0 new setbacks
      const setbacksBeforeWalk = sim.state.danger.setBackCount;
      sim.state.walker.x = 0;
      sim.state.walker.z = -55.5;
      sim.state.walker.yaw = 0;
      stepLiveTicks(sim, scene.colliders, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 60);
      expect(sim.state.danger.setBackCount).toBe(setbacksBeforeWalk);
      expect(sim.state.walker.z).toBeLessThan(-56.5);
    } finally {
      scene.dispose();
    }
  });

  it('keeps neighbour controls (Area 4 pillars and Area 6 key room) completely untouched', () => {
    const { sim, scene } = makeSeededNearLedge(-1.75, -55.2, { holdTorch: true, lightTorch: true });
    try {
      expect(interactLive(sim, LIVE).action).toBe('light_bridge_oil');
      sim.state.walker.x = 1.8;
      sim.state.walker.z = -55.4;
      expect(interactLive(sim, LIVE).action).toBe('pull_bridge_chain');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 361);
      scene.syncFromMechanisms(sim.state.mechanisms);

      // Area 4 untouched (and Area 4 mirror interact remains absent on this independent branch)
      expect(sim.state.mechanisms.mirrorsAligned).toEqual([false, false, false, false]);
      expect(sim.state.mechanisms.sunBeamHitsSeal).toBe(false);
      expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBe(0);
      sim.state.walker.x = PILLARS_MIRRORS[0].centre[0] - 0.8;
      sim.state.walker.z = PILLARS_MIRRORS[0].centre[2];
      sim.state.areaId = '4';
      expect(interactLive(sim, LIVE).action).toBe('none');

      // Area 6 untouched
      expect(sim.state.mechanisms.keyTaken).toBe(false);
      expect(sim.state.mechanisms.keyRoomTrapActive).toBe(false);
      expect(sim.state.mechanisms.keyRoomDoorsDropped).toBe(false);
      expect(sim.state.mechanisms.keyRoomCeilingDropM).toBe(0);
      expect(sim.state.mechanisms.keyRoomWallTorchesLit).toEqual([false, false]);
    } finally {
      scene.dispose();
    }
  });
});

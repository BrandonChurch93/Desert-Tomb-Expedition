import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BlockoutSceneCore } from '../scenes/blockoutCore';
import { WalkSimulation } from '../walk/simulation';
import { buildLayoutColliders } from '../scenes/colliders';
import { interactLive, liveNumbers, TREASURY_CHEST_INTERACT_POS } from '../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../walk/session-input';
import showcaseConfig from '../../config/showcase.json';
import { holsterTool, pickUpTool } from './tools';
import { withDesktopJewel, withDesktopPrybar } from './desktopPrybar';
import { HERO_TOOL_SPECS, upgradeToolRootWithHero } from './heroLoader';

function makeTreasurySim(): WalkSimulation {
  const sim = new WalkSimulation(showcaseConfig.seed);
  sim.state.areaId = '4a';
  sim.state.walker.x = TREASURY_CHEST_INTERACT_POS[0] - 0.55;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = TREASURY_CHEST_INTERACT_POS[2];
  sim.state.walker.yaw = -Math.PI / 2;
  sim.state.mechanisms.treasuryChestOpened = true;
  sim.state.mechanisms.treasuryJewelTaken = false;
  pickUpTool(sim.state.tools, 'prybar', 'main');
  holsterTool(sim.state.tools, 'prybar');
  return sim;
}

function makeSessionSample(
  kind: 'controller' | 'hand',
  rightLocal: [number, number, number],
  active: boolean,
): SessionSample {
  const makeSide = (pos: [number, number, number], down: boolean): SessionHandSample => ({
    kind,
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: kind === 'controller' && down ? 1 : 0,
    pinch: kind === 'hand' && down ? 1 : 0,
    stick: [0, 0],
    stickPressed: false,
  });
  return {
    head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
    left: makeSide([-0.25, 1.0, -0.2], false),
    right: makeSide(rightLocal, active),
  };
}

describe('494sq — Treasury gold scorpion jewel mounted in hand three ways (desktop, controllers, tracked hands)', () => {
  it('1. desktop: take_treasury_jewel is final, mounts jewel in right hand (or left alongside prybar), and restores cleanly', () => {
    const sim = makeTreasurySim();
    const live = liveNumbers(showcaseConfig);
    const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
    try {
      expect(scene.jewelMesh).toBeDefined();
      expect(scene.jewelMesh.name).toBe('tool_jewel');
      expect(scene.jewelMesh.visible).toBe(false);
      // Zero code-made stand-in meshes inside jewelMesh
      let meshCount = 0;
      scene.jewelMesh.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) meshCount++;
      });
      expect(meshCount).toBe(0);

      // Take jewel on desktop
      const r1 = interactLive(sim, live);
      expect(r1.action).toBe('take_treasury_jewel');
      expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);

      // Finality: repeated press does not re-take or undo
      const r2 = interactLive(sim, live);
      expect(r2.action).not.toBe('take_treasury_jewel');
      expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);

      scene.syncFromMechanisms(sim.state.mechanisms);
      scene.syncTools(sim.state.tools);

      const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
      cam.position.set(sim.state.walker.x, sim.state.walker.y + 1.6, sim.state.walker.z);

      // Desktop with right hand free -> jewel mounted in right.toolMount during draw
      let sawRightMounted = false;
      withDesktopJewel(cam, scene.handsPair, scene.jewelMesh, () => {
        sawRightMounted =
          scene.handsPair.root.visible &&
          scene.handsPair.right.root.visible &&
          scene.jewelMesh.parent === scene.handsPair.right.toolMount &&
          scene.jewelMesh.visible;
      });
      expect(sawRightMounted).toBe(true);
      expect(scene.jewelMesh.parent).toBe(scene.toolsGroup);
      expect(scene.jewelMesh.visible).toBe(false);

      // Desktop with prybar in right hand -> prybar on right.toolMount, jewel on left.toolMount during draw
      const bar = scene.toolMeshes.get('prybar')!;
      let sawBothMounted = false;
      withDesktopPrybar(
        cam,
        scene.handsPair,
        bar,
        () => {
          sawBothMounted =
            scene.handsPair.root.visible &&
            scene.handsPair.right.root.visible &&
            scene.handsPair.left.root.visible &&
            bar.parent === scene.handsPair.right.toolMount &&
            scene.jewelMesh.parent === scene.handsPair.left.toolMount &&
            scene.jewelMesh.visible;
        },
        Infinity,
        scene.jewelMesh,
      );
      expect(sawBothMounted).toBe(true);
      expect(scene.jewelMesh.parent).toBe(scene.toolsGroup);
      expect(bar.parent).toBe(scene.toolsGroup);
    } finally {
      scene.dispose();
    }
  });

  for (const kind of ['controller', 'hand'] as const) {
    it(`2. ${kind}: deliberate ${kind === 'controller' ? 'squeeze' : 'pinch'} takes jewel (final) and mounts jewelMesh on the active hand toolMount`, () => {
      const colliders = buildLayoutColliders();
      const live = liveNumbers(showcaseConfig);
      const sn = sessionNumbers(showcaseConfig);
      const sim = makeTreasurySim();
      const st = newSessionRigState();
      const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
      try {
        const chestLocal: [number, number, number] = [
          TREASURY_CHEST_INTERACT_POS[0] - sim.state.walker.x,
          TREASURY_CHEST_INTERACT_POS[1] - sim.state.walker.y,
          TREASURY_CHEST_INTERACT_POS[2] - sim.state.walker.z,
        ];
        // Yaw = -PI/2 rotates local (+x, +z) -> world (+z, -x), so set walker.yaw = 0 for direct local offset
        sim.state.walker.yaw = 0;

        // Frame 1: hand open near chest
        stepSessionFrame(sim, colliders, live, sn, st, makeSessionSample(kind, chestLocal, false), 1);
        expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);

        // Frame 2: deliberate squeeze/pinch closes -> take_treasury_jewel
        const takeOut = stepSessionFrame(sim, colliders, live, sn, st, makeSessionSample(kind, chestLocal, true), 1);
        expect(takeOut.actions.some((a) => a.action === 'take_treasury_jewel')).toBe(true);
        expect(sim.state.mechanisms.treasuryJewelTaken).toBe(true);

        // Sync with hands visible (session active) -> mounts on right.toolMount when main_hand is empty
        scene.handsPair.root.visible = true;
        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.syncTools(sim.state.tools);
        expect(scene.jewelMesh.parent).toBe(scene.handsPair.right.toolMount);
        expect(scene.jewelMesh.visible).toBe(true);

        // When main_hand holds prybar and other_hand is free -> moves cleanly to left.toolMount
        pickUpTool(sim.state.tools, 'prybar', 'main');
        scene.syncTools(sim.state.tools);
        expect(scene.jewelMesh.parent).toBe(scene.handsPair.left.toolMount);
        expect(scene.jewelMesh.visible).toBe(true);
      } finally {
        scene.dispose();
      }
    });
  }

  it('3. heroLoader upgrades scene.jewelMesh with the scarab_relic hero spec', () => {
    const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
    try {
      const spec = HERO_TOOL_SPECS.find((s) => s.id === 'jewel')!;
      expect(spec).toBeDefined();
      const fakeHeroRoot = new THREE.Group();
      fakeHeroRoot.name = 'hero_tool_jewel';
      const mat = new THREE.MeshStandardMaterial({ color: 0xd4af37 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), mat);
      fakeHeroRoot.add(mesh);
      upgradeToolRootWithHero(scene.jewelMesh, {
        spec,
        root: fakeHeroRoot,
        material: mat,
        dispose: () => {
          mesh.geometry.dispose();
          mat.dispose();
        },
      });
      expect(scene.jewelMesh.userData.heroToolUpgraded).toBe(true);
      expect(scene.jewelMesh.getObjectByName('hero_tool_jewel')).toBe(fakeHeroRoot);
    } finally {
      scene.dispose();
    }
  });
});

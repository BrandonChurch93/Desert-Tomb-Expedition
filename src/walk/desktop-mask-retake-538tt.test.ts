/**
 * Ruling 538tt: Desktop KeyE lift, KeyQ set-down (sarcophagus and ground), gate block while the mask
 * is set down, KeyE re-take through the live isHeroToolDrawn/canTakeTool gate, and mask carried on
 * to escape_canyon_mouth with withDesktopMask drawing the made hero_tool_mask.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { BlockoutSceneCore } from '../scenes/blockoutCore';
import { WalkSimulation } from './simulation';
import { buildLayoutColliders } from '../scenes/colliders';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from './live-step';
import { withDesktopMask } from '../hands/desktopPrybar';
import { isHeroToolDrawn } from '../hands/heroLoader';
import showcaseConfig from '../../config/showcase.json';

const NUMS = liveNumbers(showcaseConfig);

const PRE_LIFT_MECH = {
  doorSealBrushed: true,
  doorSunDiscFitted: true,
  doorSunDiscTurned: true,
  tombDoorOpenProgress: 1,
  pillarsFarDoorOpenProgress: 1,
  bridgeSwingProgress: 1,
  keyRoomGearsJammed: true,
  keyRoomDoorsDropped: false,
  keyRoomDoorsLockedOpen: true,
  keyRoomDoorDropProgress: 0,
  burialOilLit: true,
  burialOilFireProgress: 1,
  scorpionDefeated: true,
  sarcophagusUnlocked: true,
  sarcophagusLidOpenProgress: 1,
};

const WAYPOINTS = [
  { name: 'burial_exit_start',      x: -1.0,  z: -109.0, tol: 0.7 },
  { name: 'burial_doorway',         x:  0.0,  z: -105.0, tol: 0.6 },
  { name: 'burial_threshold_clear', x:  0.0,  z: -103.5, tol: 0.8 },
  { name: 'gallery_dodge_west',     x: -1.8,  z: -101.5, tol: 0.8 },
  { name: 'gallery_past_rubble',    x: -1.8,  z:  -99.5, tol: 0.8 },
  { name: 'gallery_east_gap',       x:  1.0,  z:  -96.5, tol: 0.8 },
  { name: 'gallery_south_exit',     x: -1.2,  z:  -88.0, tol: 0.9 },
  { name: 'keyroom_center',         x:  0.0,  z:  -74.0, tol: 0.8 },
  { name: 'bridge_south_entry',     x:  0.0,  z:  -64.0, tol: 0.35 },
  { name: 'bridge_north_exit',      x:  0.0,  z:  -52.0, tol: 0.9 },
  { name: 'pillars_center',         x:  0.0,  z:  -38.0, tol: 0.8 },
  { name: 'hall_north_exit',        x:  0.0,  z:  -27.5, tol: 1.0 },
  { name: 'ramp_mid',               x:  0.0,  z:  -12.0, tol: 0.8 },
  { name: 'entry_ramp_exit',        x:  0.0,  z:    2.5, tol: 1.0 },
  { name: 'outer_court',            x:  0.0,  z:    9.0, tol: 1.0 },
  { name: 'outer_passage',          x:  0.0,  z:   22.0, tol: 1.0 },
  { name: 'canyon_mouth_finish',    x:  4.589, z:  29.5, tol: 0.6 },
];

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r < -Math.PI) r += 2 * Math.PI;
  return r;
}

function upgradeMaskToHero(scene: BlockoutSceneCore): THREE.Object3D {
  const mask = scene.toolMeshes.get('mask')!;
  mask.clear();
  mask.userData.heroToolUpgraded = true;
  const heroMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.12), new THREE.MeshStandardMaterial());
  heroMesh.name = 'hero_tool_mask';
  heroMesh.userData.standin = false;
  heroMesh.userData.isStandIn = false;
  mask.add(heroMesh);
  return mask;
}

describe('Ruling 538tt: desktop KeyE lift, KeyQ set-down, gate block, KeyE re-take, and carry to canyon mouth', () => {
  it('case burial in blockoutCore.ts upgrades tool_mask in browser and awaits maskToolP', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/scenes/blockoutCore.ts'), 'utf8');
    expect(src).toMatch(/case 'burial':[\s\S]{0,900}upgradeBlockoutToolsInBrowser\(this\.toolMeshes,\s*\{[\s\S]{0,120}toolIds:\s*\['mask'\]/);
    expect(src).toMatch(/case 'burial':[\s\S]{0,1200}await Promise\.all\([\s\S]{0,300}maskToolP/);
  });

  it('desktop KeyE lift -> KeyQ set-down on sarcophagus -> gate block -> KeyE re-take -> KeyQ ground drop -> KeyE re-take -> carry to canyon mouth', () => {
    const sim = new WalkSimulation(showcaseConfig.seed, 60);
    const colliders = buildLayoutColliders();
    const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
    try {
      const mask = upgradeMaskToHero(scene);
      expect(isHeroToolDrawn(mask)).toBe(true);
      const canTakeTool = (id: string) =>
        id === 'mask' ? isHeroToolDrawn(scene.toolMeshes.get('mask')) : true;

      const st = sim.state;
      Object.assign(st.mechanisms, PRE_LIFT_MECH);
      st.walker.x = -1.2;
      st.walker.y = -3.0;
      st.walker.z = -109.6;
      st.walker.yaw = Math.PI / 2;
      st.areaId = '8';

      // 1. KeyE lift from open sarcophagus
      const liftRes = interactLive(sim, NUMS, undefined, { canTakeTool });
      expect(liftRes.action).toBe('lift_mask');
      expect(st.mechanisms.escapeActive).toBe(true);
      expect(st.mechanisms.maskLifted).toBe(true);
      expect(st.tools.inventory.mask.location).toBe('main_hand');

      // 2. KeyQ set-down on sarcophagus stone
      const setDownRes = dropHeldLive(sim, colliders, NUMS);
      expect(setDownRes.action).toBe('set_down_mask');
      expect(st.tools.inventory.mask.location).toBe('sarcophagus');

      // 3. KeyE re-take from sarcophagus through the live canTakeTool(isHeroToolDrawn) gate
      const retakeRes = interactLive(sim, NUMS, undefined, { canTakeTool });
      expect(retakeRes.action).toBe('pickup');
      expect(st.tools.inventory.mask.location).toBe('main_hand');

      // 4. Carry mask on to canyon mouth approach, verifying withDesktopMask draws hero_tool_mask at every room
      const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
      const maxTurnPerStep = ((NUMS.smoothDegreesPerSecond * Math.PI) / 180) * (4 / 60);

      for (const wp of WAYPOINTS.slice(0, -1)) {
        let reached = false;
        for (let step = 0; step < 500; step++) {
          if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) { reached = true; break; }
          const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
          const err = wrapAngle(targetYaw - st.walker.yaw);
          const turn = Math.max(-1, Math.min(1, -err / maxTurnPerStep));
          const forward = Math.abs(err) < 0.65 ? 1 : 0;
          for (const c of colliders) {
            if (c.escapeOnly) {
              c.active = /^Heap of boulders where the door was/i.test(c.name)
                ? st.mechanisms.escapeActive && st.mechanisms.escapeTombFrontCollapseProgress >= 0.85
                : st.mechanisms.escapeActive;
            } else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
              c.active = st.mechanisms.tombDoorOpenProgress < 0.85;
            } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
              c.active = st.mechanisms.pillarsFarDoorOpenProgress < 0.85;
            } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
              c.active = st.mechanisms.keyRoomDoorDropProgress > 0.15;
            } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
              c.active = !st.mechanisms.maskLifted;
            }
          }
          stepLiveTicks(sim, colliders, NUMS, { forward, right: 0, turn, run: true }, 4);
        }
        expect(reached, `failed to reach ${wp.name}`).toBe(true);
        expect(st.tools.inventory.mask.location).toBe('main_hand');

        scene.syncFromMechanisms(st.mechanisms);
        scene.syncTools(st.tools);
        cam.position.set(st.walker.x, st.walker.y + NUMS.eyeHeightM, st.walker.z);
        cam.updateMatrixWorld(true);

        let drawnHeroInHand = false;
        withDesktopMask(cam, scene.handsPair, mask, () => {
          drawnHeroInHand =
            scene.handsPair.root.visible &&
            scene.handsPair.right.root.visible &&
            mask.visible &&
            mask.parent === scene.handsPair.right.toolMount &&
            isHeroToolDrawn(mask);
        });
        expect(drawnHeroInHand, `hero mask not drawn in hand at ${wp.name}`).toBe(true);
      }

      // 5. KeyQ drop on ground just before canyon mouth gate -> cross z >= 28.5 (gate block!) -> KeyE re-take -> cross z >= 28.5 -> escape_canyon_mouth
      st.walker.x = 4.0;
      st.walker.y = 0;
      st.walker.z = 27.5;
      st.walker.yaw = Math.PI;
      const groundDropRes = dropHeldLive(sim, colliders, NUMS);
      expect(groundDropRes.action).toBe('drop');
      expect(st.tools.inventory.mask.location).toBe('ground');

      st.walker.z = 29.0;
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 2);
      expect(st.stateId).not.toBe('escape_canyon_mouth');

      st.walker.z = 27.8;
      const retakeGroundRes = interactLive(sim, NUMS, undefined, { canTakeTool });
      expect(retakeGroundRes.action).toBe('pickup');
      expect(st.tools.inventory.mask.location).toBe('main_hand');

      st.walker.z = 29.2;
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 2);
      expect(st.stateId).toBe('escape_canyon_mouth');
    } finally {
      scene.dispose();
    }
  });

  it('canyon-mouth gate stays blocked while mask is set down on sarcophagus stone', () => {
    const sim = new WalkSimulation(showcaseConfig.seed, 60);
    const colliders = buildLayoutColliders();
    const st = sim.state;
    Object.assign(st.mechanisms, PRE_LIFT_MECH);
    st.walker.x = -1.2;
    st.walker.y = -3.0;
    st.walker.z = -109.6;
    st.walker.yaw = Math.PI / 2;
    st.areaId = '8';

    expect(interactLive(sim, NUMS).action).toBe('lift_mask');
    expect(dropHeldLive(sim, colliders, NUMS).action).toBe('set_down_mask');
    expect(st.tools.inventory.mask.location).toBe('sarcophagus');

    st.walker.x = 4.5;
    st.walker.y = 0;
    st.walker.z = 29.5;
    stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 2);
    expect(st.stateId).not.toBe('escape_canyon_mouth');
  });
});

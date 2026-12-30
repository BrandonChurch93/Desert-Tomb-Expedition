import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { WalkSimulation } from './simulation';
import {
  FRONT_DOOR_MISSING_DISC_TEXT,
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
  liveNumbers,
} from './live-step';
import {
  MESSAGE_VISUAL_STYLE,
  createFloatingWordSprite,
  fitFloatingWordSpriteToCamera,
  restoreFloatingWordSpriteScale,
} from '../hands/tools';

describe('Order 336: Tomb Front missing-disc clue & close-range desktop prompt fit', () => {
  const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
  const nums = liveNumbers(config);

  function simAtFrontDoor(): WalkSimulation {
    const sim = new WalkSimulation(config);
    sim.state.areaId = '2';
    sim.state.walker.x = 0;
    sim.state.walker.y = 0;
    sim.state.walker.z = 2.6;
    sim.state.walker.yaw = 0;
    return sim;
  }

  it('shows the Dig Camp sun-disc clue at the closed Tomb Front door on desktop, controllers, and hands when the disc is missing', () => {
    const sim = simAtFrontDoor();
    expect(sim.state.tools.inventory.disc.location).toBe('camp_crate');

    const desktop = liveInteractionPrompts(sim.state, nums.eyeHeightM, false, nums).map((p) => p.text);
    const controller = liveInteractionPrompts(sim.state, nums.eyeHeightM, true, nums)
      .map((p) => formatSessionInteractionPrompt(p, true, 'controller').text);
    const hand = liveInteractionPrompts(sim.state, nums.eyeHeightM, true, nums)
      .map((p) => formatSessionInteractionPrompt(p, true, 'hand').text);

    expect(desktop).toContain(FRONT_DOOR_MISSING_DISC_TEXT);
    expect(controller).toContain(FRONT_DOOR_MISSING_DISC_TEXT);
    expect(hand).toContain(FRONT_DOOR_MISSING_DISC_TEXT);
  });

  it('hides the missing-disc clue once the sun disc is carried or the Tomb Front door is open', () => {
    const simCarried = simAtFrontDoor();
    simCarried.state.tools.inventory.disc.location = 'rides_at';
    expect(liveInteractionPrompts(simCarried.state, nums.eyeHeightM, false, nums).map((p) => p.text))
      .not.toContain(FRONT_DOOR_MISSING_DISC_TEXT);
    expect(liveInteractionPrompts(simCarried.state, nums.eyeHeightM, true, nums).map((p) => p.text))
      .not.toContain(FRONT_DOOR_MISSING_DISC_TEXT);

    const simHeld = simAtFrontDoor();
    simHeld.state.tools.inventory.disc.location = 'main_hand';
    expect(liveInteractionPrompts(simHeld.state, nums.eyeHeightM, false, nums).map((p) => p.text))
      .not.toContain(FRONT_DOOR_MISSING_DISC_TEXT);

    const simOpen = simAtFrontDoor();
    simOpen.state.mechanisms.tombDoorOpenProgress = 0.25;
    expect(liveInteractionPrompts(simOpen.state, nums.eyeHeightM, false, nums).map((p) => p.text))
      .not.toContain(FRONT_DOOR_MISSING_DISC_TEXT);
    expect(liveInteractionPrompts(simOpen.state, nums.eyeHeightM, true, nums).map((p) => p.text))
      .not.toContain(FRONT_DOOR_MISSING_DISC_TEXT);
  });

  it('scales wide floating prompts to fit inside the desktop camera view at close range and restores exact base scale for XR', () => {
    const sprite = createFloatingWordSprite({
      thing: 'prybar',
      kind: 'take',
      text: 'E: Take pry bar — doors stay open',
      worldPosition: [0, 1.6, -0.4],
      atReadingDistance: true,
      strongShadow: true,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: 0.4,
      opacity: 1,
    });
    // Simulate a wide desktop prompt strip (~1.12 m wide x 0.14 m tall, matching browser Gelasio measurement).
    sprite.scale.set(1.12, 0.14, 1);
    sprite.userData.baseWorldScale = [1.12, 0.14];

    const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 100);
    cam.position.set(0, 1.6, 0);
    cam.lookAt(0, 1.6, -1);
    cam.updateMatrixWorld(true);

    // Close range (0.4 m): viewWidth is ~0.79 m, so 1.12 m sprite must shrink to fit inside 84% of viewWidth.
    const closeScale = fitFloatingWordSpriteToCamera(sprite, cam);
    const viewWClose = 2 * 0.4 * Math.tan(THREE.MathUtils.degToRad(29)) * (16 / 9);
    expect(closeScale).toBeLessThan(1);
    expect(sprite.scale.x).toBeLessThanOrEqual(0.84 * viewWClose + 1e-6);
    expect(sprite.scale.x / sprite.scale.y).toBeCloseTo(1.12 / 0.14, 5);

    // Normal reading distance (1.25 m): fits comfortably with scale === 1.
    sprite.position.set(0, 1.6, -1.25);
    const normalScale = fitFloatingWordSpriteToCamera(sprite, cam);
    expect(normalScale).toBe(1);
    expect(sprite.scale.x).toBeCloseTo(1.12, 5);
    expect(sprite.scale.y).toBeCloseTo(0.14, 5);

    // Restore base scale for XR eye draw after a close-range desktop clamp.
    sprite.position.set(0, 1.6, -0.4);
    fitFloatingWordSpriteToCamera(sprite, cam);
    restoreFloatingWordSpriteScale(sprite);
    expect(sprite.scale.x).toBeCloseTo(1.12, 5);
    expect(sprite.scale.y).toBeCloseTo(0.14, 5);
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildLayoutColliders,
  KEY_ROOM_SLABS,
  keyRoomSlabCentreY,
  resolveHorizontalCollision,
  type BoxCollider,
} from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import {
  dropHeldLive,
  interactLive,
  KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from '../../walk/live-step';
import { pickUpTool } from '../../hands/tools';

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const LIVE = liveNumbers(config);
const BODY_R = config.walk.bodyWidthM * 0.5; // 0.20 m
const EYE_H = config.walk.eyeHeightM; // 1.65 m
const FLOOR_Y = -3.5;

function setFarSlabDrop(colliders: BoxCollider[], dropProgress: number): void {
  const farSpec = KEY_ROOM_SLABS[1];
  const farSolid = colliders.find((c) => c.areaId === '6' && /^Far door slab/i.test(c.name))!;
  farSolid.centre[1] = keyRoomSlabCentreY(farSpec, dropProgress);
  farSolid.active = true;
}

describe('Order 421 — Key Room first-visit findings (F06 far door stop + F08 post-jam pry bar priority)', () => {
  it('F06: walking straight at the closed far door (x = 0.02) stops cleanly at z = -69.62 with full doorframe clearance, and passes when open', () => {
    const colliders = buildLayoutColliders();
    setFarSlabDrop(colliders, 1);

    // Walk toward the closed far door along x = 0.02 (exact F06 repro)
    let x = 0.02;
    let z = -68.8;
    for (let i = 0; i < 60; i++) {
      const res = resolveHorizontalCollision(x, FLOOR_Y, z - 0.05, BODY_R, EYE_H, colliders, { x, z });
      x = res.x;
      z = res.z;
    }

    // Stops cleanly at z = -69.62 (0.28 m in front of carved doorframe at -69.898; never reaches -69.80)
    expect(z).toBeCloseTo(-69.62, 3);
    expect(z).toBeGreaterThan(-69.70);

    // Once open (dropProgress = 0), walking straight through passes cleanly into Area 7 Gallery
    setFarSlabDrop(colliders, 0);
    for (let i = 0; i < 50; i++) {
      const res = resolveHorizontalCollision(x, FLOOR_Y, z - 0.05, BODY_R, EYE_H, colliders, { x, z });
      x = res.x;
      z = res.z;
    }
    expect(z).toBeLessThan(-71.0);
  });

  it('F08: after jamming gears, Q: Stand torch in holder never hijacks the prompt, E: Take pry bar — doors stay open is first, and Q/E never loops', () => {
    const sim = new WalkSimulation(config.seed);
    const colliders = buildLayoutColliders();
    const s = sim.state;

    // Position inside Key Room overlapping BOTH west gear reach (< 3.5 m of [-1.9, -68.8])
    // AND holder_keyroom desktop reach (< 1.8 m of [1.25, -66.8]): at (-0.1, -67.5),
    // dist to gears = 2.22 m < 3.5 m, dist to holder_keyroom = 1.52 m < 1.8 m.
    s.areaId = '6';
    s.walker.x = -0.1;
    s.walker.y = FLOOR_Y;
    s.walker.z = -67.5;
    s.walker.yaw = 0;
    s.mechanisms.keyTaken = true;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomDoorDropProgress = 1;
    s.mechanisms.keyRoomDoorsLockedOpen = false;
    s.mechanisms.keyRoomGearsJammed = false;
    s.mechanisms.keyRoomWallTorchesLit = [true, true];
    s.tools.inventory.key.location = 'rides_at';
    s.tools.inventory.key.everPickedUp = true;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.torch.everPickedUp = true;
    pickUpTool(s.tools, 'prybar', 'main');

    // 1. Jam gears with E
    const jam = interactLive(sim, LIVE);
    expect(jam.action).toBe('jam_gears');
    expect(s.tools.inventory.prybar.location).toBe('gear_recess');
    expect(s.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);

    // 2. Mid-lift: 'Q: Stand torch in holder' must NOT hijack the prompt
    stepLiveTicks(sim, colliders, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 30);
    expect(s.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);
    const liftPrompts = liveInteractionPrompts(s, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
    expect(liftPrompts).not.toContain('Q: Stand torch in holder');

    // 3. Finish lift: 'E: Take pry bar — doors stay open' is FIRST (prompts[0])
    stepLiveTicks(sim, colliders, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 210);
    expect(s.mechanisms.keyRoomDoorDropProgress).toBe(0);
    const readyPrompts = liveInteractionPrompts(s, LIVE.eyeHeightM, false, LIVE);
    expect(readyPrompts.length).toBeGreaterThan(0);
    expect(readyPrompts[0].text).toBe(KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT);
    expect(readyPrompts.map((p) => p.text)).not.toContain('Q: Stand torch in holder');

    // 4. Even if the player stands the torch in holder_keyroom with Q, E still pulls the pry bar
    //    (never looping Q -> stand torch -> E -> take torch -> Q -> stand torch)
    const standRes = dropHeldLive(sim, colliders, LIVE);
    expect(standRes.action).toBe('place_in_holder');
    expect(s.tools.torchHolderId).toBe('holder_keyroom');

    const promptsWithTorchInHolder = liveInteractionPrompts(s, LIVE.eyeHeightM, false, LIVE);
    expect(promptsWithTorchInHolder[0].text).toBe(KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT);
    expect(promptsWithTorchInHolder.map((p) => p.text)).not.toContain('E: Take torch');

    const pullRes = interactLive(sim, LIVE);
    expect(pullRes.action).toBe('pull_prybar_from_gears');
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
    expect(s.tools.torchHolderId).toBe('holder_keyroom');

    // 5. After taking the pry bar back, E cleanly takes the torch back out of holder_keyroom
    const afterPullPrompts = liveInteractionPrompts(s, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
    expect(afterPullPrompts).toContain('E: Take torch');
    const takeTorchRes = interactLive(sim, LIVE);
    expect(takeTorchRes.action).toBe('pickup');
    expect(s.tools.torchHolderId).toBeNull();
  });
});

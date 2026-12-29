import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from './simulation';
import { dropHeldLive, interactLive, liveInteractionPrompts, liveNumbers, ridingToolWorldPosition, stepLiveTicks, toggleSatchelKeyLive } from './live-step';
import { buildLayoutColliders } from '../scenes/colliders';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);
const nums = liveNumbers(showcaseConfig);

describe('live E actions across the whole expedition', () => {
  it('Area 4 Hall of Pillars: lights oil trough, aligns mirrors, opens far door, and shows prompts', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '4';
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    s.walker.x = -1.9; s.walker.y = -3.5; s.walker.z = -29.6;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('oil trough'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('light_pillars_oil');
    expect(s.mechanisms.pillarsOilLit).toBe(true);

    // One press by the far door, with no mirror turned, does nothing: the beam needs all four mirrors.
    s.walker.x = 0; s.walker.z = -51.8;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('mirror'))).toBe(false);
    expect(interactLive(sim, nums).action).toBe('none');
    expect(s.mechanisms.mirrorsAligned).toEqual([false, false, false, false]);

    // Each of the four mirrors on its stand (world/layout.json area 4) takes its own press, in any order.
    const stands: ReadonlyArray<readonly [number, number, number]> = [
      [1.4, -44.7, 3],
      [1.4, -32.0, 0],
      [-1.3, -37.7, 1],
    ];
    for (const [x, z, index] of stands) {
      s.walker.x = x; s.walker.z = z;
      expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text === 'E: Turn mirror')).toBe(true);
      expect(interactLive(sim, nums).action).toBe('align_mirror');
      expect(s.mechanisms.mirrorsAligned[index]).toBe(true);
      // A second press at a mirror already turned turns nothing else.
      expect(interactLive(sim, nums).action).toBe('none');
      expect(s.mechanisms.sunBeamHitsSeal).toBe(false);
    }
    expect(s.mechanisms.pillarsFarDoorOpenProgress).toBe(0);

    s.walker.x = 1.4; s.walker.z = -38.1;
    expect(interactLive(sim, nums).action).toBe('align_four_mirrors');
    expect(s.mechanisms.mirrorsAligned).toEqual([true, true, true, true]);
    expect(s.mechanisms.sunBeamHitsSeal).toBe(true);
    for (let i = 0; i < 240; i++) sim.stepOneTick();
    expect(s.mechanisms.pillarsFarDoorOpenProgress).toBeGreaterThanOrEqual(0.99);
  });

  it('Area 5 Blade Bridge: lights oil basin and pulls bridge chain to swing bridge into place', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '5';
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    s.walker.x = -1.75; s.walker.y = -3.5; s.walker.z = -55.2;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('oil basin'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('light_bridge_oil');
    expect(s.mechanisms.bridgeOilBasinLit).toBe(true);

    s.walker.x = 1.8; s.walker.z = -55.4;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('bridge chain'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('pull_bridge_chain');
    expect(s.mechanisms.bridgeChainPulled).toBe(true);
    for (let i = 0; i < 660; i++) sim.stepOneTick();
    expect(s.mechanisms.bridgeSwingProgress).toBeGreaterThanOrEqual(0.99);
  });

  it('Area 6 Key Room: picking up key triggers trap and pry bar jams gears', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = -0.5; s.walker.y = -3.5; s.walker.z = -67.2;

    expect(interactLive(sim, nums).action).toBe('take_key');
    expect(s.mechanisms.keyRoomTrapActive).toBe(true);
    expect(s.mechanisms.keyRoomDoorsDropped).toBe(true);
    expect(s.tools.inventory.key.location).toBe('rides_at');

    // Without prybar, jamming gears is blocked
    s.walker.x = -1.9; s.walker.z = -68.8;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('Jam gears'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('jam_gears_blocked');

    // With prybar, jamming gears unlocks room
    s.tools.inventory.prybar.location = 'main_hand';
    expect(interactLive(sim, nums).action).toBe('jam_gears');
    expect(s.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(s.mechanisms.keyRoomDoorsLockedOpen).toBe(true);
  });

  it('Area 7 Gallery: pry-bar hits via interactLive defeat giant scorpion', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '7';
    s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -95.0;
    sim.stepOneTick();
    expect(s.mechanisms.scorpionEmerged).toBe(true);

    s.walker.x = s.mechanisms.scorpionPosition[0];
    s.walker.z = s.mechanisms.scorpionPosition[2] + 1.5;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('pry bar is back in the camp crate'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('strike_scorpion_blocked');

    s.tools.inventory.prybar.location = 'main_hand';
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.toLowerCase().includes('strike scorpion'))).toBe(true);
    for (let i = 0; i < 6 && !s.mechanisms.scorpionDefeated; i++) {
      expect(interactLive(sim, nums).action).toBe('strike_scorpion');
    }
    expect(s.mechanisms.scorpionDefeated).toBe(true);
    expect(s.stateId).toBe('gallery_scorpion_defeated');
  });

  it('Area 8 & 9 Burial + Escape: oil, key unlock, lid push, mask lift, and canyon mouth finish', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    const colliders = buildLayoutColliders();
    s.areaId = '8';
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    s.walker.x = -0.25; s.walker.y = -3.5; s.walker.z = -105.4;
    expect(interactLive(sim, nums).action).toBe('light_burial_oil');
    expect(s.mechanisms.burialOilLit).toBe(true);

    s.walker.x = 0; s.walker.y = -3.0; s.walker.z = -108.5;
    expect(interactLive(sim, nums).action).toBe('unlock_sarcophagus_blocked');
    s.tools.inventory.key.location = 'rides_at';
    expect(interactLive(sim, nums).action).toBe('unlock_sarcophagus');
    expect(s.mechanisms.sarcophagusUnlocked).toBe(true);

    s.walker.x = -1.3; s.walker.z = -110.25;
    expect(interactLive(sim, nums).action).toBe('push_sarcophagus_lid');
    for (let i = 0; i < 420; i++) sim.stepOneTick();
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(0.99);

    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('golden mask'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('lift_mask');
    expect(s.mechanisms.escapeActive).toBe(true);
    expect(s.tools.inventory.mask.location).toBe('main_hand');

    // Stepping out through canyon mouth (z >= 28.5) completes escape
    s.walker.x = 4.6; s.walker.y = -1.2; s.walker.z = 28.0; s.walker.yaw = Math.PI;
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: true }, 30);
    expect(s.walker.z).toBeGreaterThanOrEqual(28.5);
    expect(s.stateId).toBe('escape_canyon_mouth');
  });

  it('lights Burial Chamber oil channel from the Area 7 doorway entrance [0.23, -3.5, -103.22] but not through the solid wall (Ruling 538mh)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '7';
    s.mechanisms.scorpionDefeated = true;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    // Behind the solid Gallery end wall (left of doorway opening x in [-1.1, +1.1]): cannot light Burial oil channel
    s.walker.x = -2.5; s.walker.y = -3.5; s.walker.z = -103.5;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('oil channel'))).toBe(false);
    expect(interactLive(sim, nums).action).not.toBe('light_burial_oil');
    expect(s.mechanisms.burialOilLit).toBe(false);

    // Standing at the Burial Chamber entrance [0.23, -3.5, -103.22]: prompt shows and KeyE lights oil channel
    s.walker.x = 0.23; s.walker.y = -3.5; s.walker.z = -103.22;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text === 'E: Light oil channel')).toBe(true);
    expect(interactLive(sim, nums).action).toBe('light_burial_oil');
    expect(s.mechanisms.burialOilLit).toBe(true);
  });

  it('shows the prompts in a headset session with no control named (Ruling 538lz)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;

    // Spot 1: Key Room gear recess with trap active
    s.areaId = '6';
    s.walker.x = -1.05; s.walker.y = -3.5; s.walker.z = -68.5;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomGearsJammed = false;
    expect(liveInteractionPrompts(s, nums.eyeHeightM, false).some((p) => p.text === 'E: Jam gears with pry bar')).toBe(true);
    expect(liveInteractionPrompts(s, nums.eyeHeightM, true).map((p) => p.text)).toEqual(['Jam gears with pry bar']);

    // Spot 2: Bridge chain before pull
    s.areaId = '5';
    s.walker.x = 0.6; s.walker.y = -3.5; s.walker.z = -55.4;
    s.mechanisms.bridgeChainPulled = false;
    expect(liveInteractionPrompts(s, nums.eyeHeightM, false).some((p) => p.text === 'E: Pull bridge chain')).toBe(true);
    expect(liveInteractionPrompts(s, nums.eyeHeightM, true).map((p) => p.text)).toEqual(['Pull bridge chain']);

    // Engine passes this.inSession to liveInteractionPrompts in syncBlockoutVisuals
    const engineSrc = readFileSync(new URL('../core/engine.ts', import.meta.url), 'utf8');
    expect(engineSrc).toContain('liveInteractionPrompts(s, promptEyeHeightM, this.inSession, this.liveReach)');
  });

  it('desktop K key takes, holsters, drops, and uses the satchel key without dropping a lit torch', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    const colliders = buildLayoutColliders();

    // Key still on pedestal in Area 6 -> K reports not in satchel
    expect(toggleSatchelKeyLive(sim, nums).action).toBe('none');

    // Torch held in main_hand, key riding in satchel
    s.areaId = '7';
    s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -85;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.key.location = 'rides_at';
    s.tools.inventory.key.everPickedUp = true;

    // First K takes key out of satchel into main_hand and shifts lit torch safely to other_hand
    expect(toggleSatchelKeyLive(sim, nums).action).toBe('take_key_from_satchel');
    expect(s.tools.inventory.key.location).toBe('main_hand');
    expect(s.tools.inventory.torch.location).toBe('other_hand');
    expect(s.tools.inventory.torch.lit).toBe(true);

    // Second K outside Area 8 returns key to satchel
    expect(toggleSatchelKeyLive(sim, nums).action).toBe('holster_key');
    expect(s.tools.inventory.key.location).toBe('rides_at');

    // In Area 8 beside locked sarcophagus, K takes key from satchel and unlocks sarcophagus directly
    s.areaId = '8';
    s.walker.x = 0; s.walker.y = -3.0; s.walker.z = -108.5;
    expect(toggleSatchelKeyLive(sim, nums).action).toBe('unlock_sarcophagus');
    expect(s.mechanisms.sarcophagusUnlocked).toBe(true);
    expect(s.tools.inventory.key.location).toBe('main_hand');

    // Q drops the held key cleanly on desktop
    expect(dropHeldLive(sim, colliders, nums).action).toBe('drop');
    expect(s.tools.inventory.key.location).toBe('ground');
  });

  it('headset left-hip satchel reach pulls tomb key directly even while pry bar, disc, and brush are riding', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    const colliders = buildLayoutColliders();
    s.areaId = '8';
    s.mechanisms.burialOilLit = true;
    s.walker.x = 0; s.walker.y = -3.0; s.walker.z = -108.5; s.walker.yaw = 0;

    for (const id of ['prybar', 'disc', 'brush', 'key'] as const) {
      s.tools.inventory[id].location = 'rides_at';
      s.tools.inventory[id].everPickedUp = true;
    }

    // Reaching to the left-hip satchel slot grabs key directly (not blocked behind prybar/brush)
    const keySlot = ridingToolWorldPosition(s.walker, 'key', [s.walker.x, s.walker.y + 0.9, s.walker.z]);
    const grab = interactLive(sim, nums, { hand: 'other', at: [keySlot[0] - 0.05, keySlot[1], keySlot[2]] });
    expect(grab.action).toBe('pickup');
    expect(s.tools.inventory.key.location).toBe('other_hand');
    expect(s.tools.inventory.prybar.location).toBe('rides_at');
    expect(s.tools.inventory.brush.location).toBe('rides_at');

    // Headset hand with key unlocks the sarcophagus via trigger/useOnly
    const unlock = interactLive(sim, nums, { hand: 'other', at: [0, -2.0, -109.2], useOnly: true });
    expect(unlock.action).toBe('unlock_sarcophagus');
    expect(s.mechanisms.sarcophagusUnlocked).toBe(true);

    // Releasing key back at its left-hip satchel slot holsters it cleanly
    const holster = dropHeldLive(sim, colliders, nums, { hand: 'other', at: keySlot });
    expect(holster.action).toBe('holster');
    expect(s.tools.inventory.key.location).toBe('rides_at');
  });
});

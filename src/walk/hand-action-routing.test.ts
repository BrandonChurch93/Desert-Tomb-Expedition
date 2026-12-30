import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { stepToolSystem, type ToolId } from '../hands/tools';
import { buildLayoutColliders } from '../scenes/colliders';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import { KEYROOM_TORCHES } from '../world/keyroom/spec';
import { RAMP_BRAZIER, RAMP_TRAP_STONE, RAMP_WALL_TORCHES } from '../world/ramp/spec';
import {
  BELT_TASK_PRIORITY_TABLE,
  HAND_ACTION_ROUTING_TABLE,
  handMatchesAction,
  heldToolInHand,
  pickBeltToolForTask,
  shouldKeepHeldOnTapRelease,
} from './hand-action-routing';
import { interactLive, liveNumbers } from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from './session-input';
import { WalkSimulation } from './simulation';

const LIVE = liveNumbers(showcaseConfig);
const SESSION = sessionNumbers(showcaseConfig);
const COLLIDERS = buildLayoutColliders();
const IDENTITY_Q = [0, 0, 0, 1] as const;

function beltTools(sim: WalkSimulation, ids: readonly ToolId[], torchLit = true): void {
  const s = sim.state;
  for (const id of ids) {
    s.tools.inventory[id].location = 'rides_at';
    s.tools.inventory[id].everPickedUp = true;
  }
  s.tools.inventory.torch.lit = torchLit;
  stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, false);
}

function grabWaist(sim: WalkSimulation, hand: 'main' | 'other' = 'main') {
  const s = sim.state;
  return interactLive(sim, LIVE, {
    hand,
    at: [s.walker.x, s.walker.y + 0.9, s.walker.z],
    handKind: 'controller',
  });
}

describe('Order 425: unified hand-to-action routing and belt-grab table (Areas 1–10)', () => {
  it('table integrity: covers all Areas 1–10 with consistent tool roles and 214 tap-pinch keep-held rules', () => {
    const expectedAreas = ['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9', '10'];
    const routingAreas = new Set(HAND_ACTION_ROUTING_TABLE.flatMap((r) => r.areas));
    const beltAreas = new Set(BELT_TASK_PRIORITY_TABLE.map((r) => r.areaId));
    for (const a of expectedAreas) {
      expect(routingAreas.has(a), `routing table missing area ${a}`).toBe(true);
      expect(beltAreas.has(a), `belt table missing area ${a}`).toBe(true);
    }

    for (const row of HAND_ACTION_ROUTING_TABLE) {
      if (row.tool === 'torch') expect(row.role).toBe('light');
      if (row.tool === 'prybar') expect(['strike', 'lever']).toContain(row.role);
      if (row.tool === 'key') expect(['unlock', 'carry']).toContain(row.role);
      if (row.tool === 'mask' || row.tool === 'jewel') expect(row.role).toBe('carry');
    }

    // 214 tap-pinch keep-held rules preserved + extended
    expect(shouldKeepHeldOnTapRelease('lift_mask')).toBe(true);
    expect(shouldKeepHeldOnTapRelease('unlock_sarcophagus')).toBe(true);
    expect(shouldKeepHeldOnTapRelease('push_sarcophagus_lid')).toBe(true);
    expect(shouldKeepHeldOnTapRelease('light_burial_oil')).toBe(true);
    expect(shouldKeepHeldOnTapRelease('pull_bridge_chain')).toBe(true);
    expect(shouldKeepHeldOnTapRelease('light_bridge_oil')).toBe(true);
    expect(shouldKeepHeldOnTapRelease('light_keyroom_torch')).toBe(true);
    expect(shouldKeepHeldOnTapRelease('light_pillars_oil')).toBe(true);
    expect(shouldKeepHeldOnTapRelease('light_ramp_brazier')).toBe(true);
    // 214 regression fix (8e19de3ae): keep false so 494sm / 494tp drop-on-release still works
    expect(shouldKeepHeldOnTapRelease('strike_scorpion')).toBe(false);
    expect(shouldKeepHeldOnTapRelease('light_gallery_torch')).toBe(false);
  });

  it('Area 1 (Dig Camp): belt returns prybar for shut crates, then unlit torch for camp lamp', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '1';
    s.walker.x = 20; s.walker.y = -0.5; s.walker.z = 50;
    s.mechanisms.campCrateLidsOpen = [false, false, false, false];
    beltTools(sim, ['torch', 'prybar', 'brush'], false);

    const r1 = grabWaist(sim, 'main');
    expect(r1.action).toBe('pickup');
    expect(s.tools.inventory.prybar.location).toBe('main_hand');

    // Once crates are opened, unlit torch wins on belt grab
    s.mechanisms.campCrateLidsOpen = [true, true, true, true];
    s.tools.inventory.prybar.location = 'rides_at';
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, true);
    const r2 = grabWaist(sim, 'other');
    expect(r2.action).toBe('pickup');
    expect(s.tools.inventory.torch.location).toBe('other_hand');
  });

  it('Area 2 (Tomb Front): belt returns brush before brushing seal, then sun disc after brushing', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '2';
    s.walker.x = 0; s.walker.y = -0.5; s.walker.z = 4.0;
    s.mechanisms.doorSunDiscTurned = false;
    s.mechanisms.doorSealBrushed = false;
    beltTools(sim, ['torch', 'prybar', 'brush', 'disc'], true);

    const r1 = grabWaist(sim, 'main');
    expect(r1.action).toBe('pickup');
    expect(s.tools.inventory.brush.location).toBe('main_hand');

    s.mechanisms.doorSealBrushed = true;
    s.tools.inventory.brush.location = 'rides_at';
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, true);
    const r2 = grabWaist(sim, 'main');
    expect(r2.action).toBe('pickup');
    expect(s.tools.inventory.disc.location).toBe('main_hand');
  });

  it('Area 3 (Entry Ramp): prybar hand presses dart stone while lit torch hand lights brazier/wall torch; belt matches task', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '3';
    // Stand within reach of both a ramp wall torch and the dart trap stone
    const wallTorch = RAMP_WALL_TORCHES[1];
    s.walker.x = (wallTorch.centre[0] + RAMP_TRAP_STONE.centre[0]) * 0.5 + 0.5;
    s.walker.y = -2.0;
    s.walker.z = RAMP_TRAP_STONE.centre[2] + 1.1;
    s.mechanisms.rampBrazierLit = true;
    s.mechanisms.dartStonePressed = false;
    s.mechanisms.rampWallTorchesLit = [true, false, false];
    s.tools.inventory.prybar.location = 'main_hand';
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    // Pulling the prybar hand's trigger presses the dart stone (even if wall torch is in reach)
    const pryRes = interactLive(sim, LIVE, {
      hand: 'main',
      at: [s.walker.x + 0.2, s.walker.y + 1.2, s.walker.z - 0.4],
      useOnly: true,
      handKind: 'controller',
    });
    expect(pryRes.action).toBe('press_dart_stone_prybar');
    expect(s.mechanisms.dartStonePressed).toBe(true);

    // Pulling the lit torch hand's trigger near a ramp wall torch lights the wall torch
    s.walker.x = wallTorch.centre[0] - 0.6;
    s.walker.z = wallTorch.centre[2];
    const torchRes = interactLive(sim, LIVE, {
      hand: 'other',
      at: [wallTorch.centre[0], wallTorch.centre[1], wallTorch.centre[2]],
      useOnly: true,
      handKind: 'controller',
    });
    expect(torchRes.action).toBe('light_ramp_wall_torch');

    // Belt priority: unlit brazier -> torch; lit brazier + unpressed stone -> prybar
    s.mechanisms.rampBrazierLit = false;
    s.mechanisms.dartStonePressed = false;
    beltTools(sim, ['prybar', 'torch'], true);
    expect(pickBeltToolForTask(s, [{ id: 'prybar', distanceM: 0 }, { id: 'torch', distanceM: 0 }])).toBe('torch');
    s.mechanisms.rampBrazierLit = true;
    expect(pickBeltToolForTask(s, [{ id: 'prybar', distanceM: 0 }, { id: 'torch', distanceM: 0 }])).toBe('prybar');
    expect(RAMP_BRAZIER.centre.length).toBe(3);
  });

  it('Area 4 (Hall of Pillars): belt returns lit torch when oil troughs are unlit', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '4';
    s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -36.0;
    s.mechanisms.pillarsOilLit = false;
    beltTools(sim, ['prybar', 'brush', 'torch'], true);

    const res = grabWaist(sim, 'other');
    expect(res.action).toBe('pickup');
    expect(s.tools.inventory.torch.location).toBe('other_hand');
  });

  it('Area 4a (Treasury): belt returns prybar for unopened chest, then brush for relief wall; jewel is carried', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '4a';
    s.walker.x = 8.5; s.walker.y = -3.5; s.walker.z = -40.0;
    s.mechanisms.treasuryChestOpened = false;
    s.mechanisms.treasuryWallBrushed = false;
    beltTools(sim, ['torch', 'brush', 'prybar'], true);

    const r1 = grabWaist(sim, 'main');
    expect(r1.action).toBe('pickup');
    expect(s.tools.inventory.prybar.location).toBe('main_hand');

    s.mechanisms.treasuryChestOpened = true;
    s.tools.inventory.prybar.location = 'rides_at';
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, false);
    const r2 = grabWaist(sim, 'main');
    expect(r2.action).toBe('pickup');
    expect(s.tools.inventory.brush.location).toBe('main_hand');
  });

  it('Area 5 (Blade Bridge): belt returns lit torch when oil basin is unlit', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '5';
    s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -55.0;
    s.mechanisms.bridgeOilBasinLit = false;
    beltTools(sim, ['prybar', 'brush', 'torch'], true);

    const res = grabWaist(sim, 'other');
    expect(res.action).toBe('pickup');
    expect(s.tools.inventory.torch.location).toBe('other_hand');
  });

  it('Area 6 (Key Room): prybar hand jams gears instead of lighting wall torch; torch hand lights wall torch; belt returns prybar during trap', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = -1.6; s.walker.y = -3.5; s.walker.z = -68.8;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomGearsJammed = false;
    s.mechanisms.keyRoomWallTorchesLit = [false, false];
    s.tools.inventory.key.location = 'rides_at';
    s.tools.inventory.prybar.location = 'main_hand';
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    // Pry-bar hand trigger near gears + unlit west wall torch -> jams gears!
    const jamRes = interactLive(sim, LIVE, {
      hand: 'main',
      at: [-2.2, -2.0, -68.9],
      useOnly: true,
      handKind: 'controller',
    });
    expect(jamRes.action).toBe('jam_gears');
    expect(s.mechanisms.keyRoomGearsJammed).toBe(true);

    // Torch hand trigger near unlit right wall torch (after pulling prybar back) -> lights wall torch!
    const rightTorch = KEYROOM_TORCHES[1];
    s.tools.inventory.prybar.location = 'main_hand';
    s.walker.x = rightTorch.flamePos[0] - 0.5;
    s.walker.z = rightTorch.flamePos[2];
    const torchRes = interactLive(sim, LIVE, {
      hand: 'other',
      at: [rightTorch.flamePos[0], rightTorch.flamePos[1], rightTorch.flamePos[2]],
      useOnly: true,
      handKind: 'controller',
    });
    expect(torchRes.action).toBe('light_keyroom_torch');

    // Belt grab during trap prefers prybar over key/torch
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomGearsJammed = false;
    beltTools(sim, ['key', 'torch', 'prybar'], true);
    const beltRes = grabWaist(sim, 'main');
    expect(beltRes.action).toBe('pickup');
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
  });

  it('Area 7 (Gallery): prybar hand strikes Scorpion while torch hand lights nearby wall torch; belt returns prybar during fight', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    const pillarTorch = GALLERY_TORCHES[14];
    s.areaId = '7';
    s.walker.x = pillarTorch.x + 1.4;
    s.walker.y = -3.5;
    s.walker.z = pillarTorch.z;
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.scorpionPosition = [s.walker.x + 0.5, -3.5, s.walker.z - 1.1]; // closer than wall torch!
    s.mechanisms.galleryTorchesLit = GALLERY_TORCHES.map(() => false);
    s.tools.inventory.prybar.location = 'main_hand';
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    // Torch hand trigger lights wall torch instead of striking scorpion!
    const torchRes = interactLive(sim, LIVE, {
      hand: 'other',
      at: [s.walker.x - 0.3, s.walker.y + 1.3, s.walker.z],
      useOnly: true,
      handKind: 'controller',
    });
    expect(torchRes.action).toBe('light_gallery_torch');

    // Reset wall torch to unlit and make wall torch closer than scorpion -> prybar hand still strikes scorpion!
    s.mechanisms.galleryTorchesLit[pillarTorch.index] = false;
    s.mechanisms.scorpionPosition = [s.walker.x, -3.5, s.walker.z - 2.6];
    const strikeRes = interactLive(sim, LIVE, {
      hand: 'main',
      at: [s.walker.x + 0.25, s.walker.y + 1.25, s.walker.z - 0.4],
      useOnly: true,
      handKind: 'controller',
    });
    expect(strikeRes.action).toBe('strike_scorpion');
    expect(s.mechanisms.galleryTorchesLit[pillarTorch.index]).toBe(false);

    // Belt grab during Scorpion fight returns prybar
    beltTools(sim, ['key', 'torch', 'prybar'], true);
    expect(pickBeltToolForTask(s, [{ id: 'key', distanceM: 0.1 }, { id: 'torch', distanceM: 0 }, { id: 'prybar', distanceM: 0 }])).toBe('prybar');
  });

  it('Area 8 (Burial Chamber): belt progresses torch -> key -> prybar, and tap-pinch release keeps held tools', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '8';
    s.walker.x = 0; s.walker.y = -3.0; s.walker.z = -105.4;
    s.mechanisms.burialOilLit = false;
    s.mechanisms.sarcophagusUnlocked = false;
    s.mechanisms.sarcophagusLidOpenProgress = 0;
    beltTools(sim, ['prybar', 'key', 'torch'], true);

    // Step 1: oil unlit -> belt returns lit torch
    expect(pickBeltToolForTask(s, [{ id: 'prybar', distanceM: 0 }, { id: 'key', distanceM: 0.17 }, { id: 'torch', distanceM: 0 }])).toBe('torch');

    // Step 2: oil lit, locked -> belt returns key
    s.mechanisms.burialOilLit = true;
    expect(pickBeltToolForTask(s, [{ id: 'prybar', distanceM: 0 }, { id: 'key', distanceM: 0.17 }, { id: 'torch', distanceM: 0 }])).toBe('key');

    // Step 3: unlocked, lid shut -> belt returns prybar
    s.mechanisms.sarcophagusUnlocked = true;
    expect(pickBeltToolForTask(s, [{ id: 'prybar', distanceM: 0 }, { id: 'key', distanceM: 0.17 }, { id: 'torch', distanceM: 0 }])).toBe('prybar');

    // Tap-pinch release after light_burial_oil keeps lit torch in hand via unified table
    s.mechanisms.burialOilLit = false;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    const rig = newSessionRigState();
    const idle: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: IDENTITY_Q },
      left: { kind: 'hand', position: [-0.25, 1.15, -0.35], quaternion: IDENTITY_Q, squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      right: { kind: 'hand', position: [0.25, 1.15, -0.35], quaternion: IDENTITY_Q, squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
    };
    stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, idle, 1);
    const pinch: SessionSample = {
      ...idle,
      left: { ...idle.left!, pinch: 1 },
    };
    const rPinch = stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, pinch, 1);
    expect(rPinch.actions.some((a) => a.action === 'light_burial_oil')).toBe(true);
    stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, idle, 1);
    expect(s.tools.inventory.torch.location).toBe('other_hand');
  });

  it('Areas 9–10 (Night Escape & Canyon Mouth): mask is carried and belt prefers mask then lit torch', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.mechanisms.escapeActive = true;
    s.tools.inventory.mask.location = 'main_hand';
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    expect(heldToolInHand(s, 'main')).toBe('mask');
    expect(handMatchesAction(s, 'main', 'carry_mask_escape')).toBe(true);

    for (const areaId of ['9', '10'] as const) {
      s.areaId = areaId;
      expect(pickBeltToolForTask(s, [{ id: 'prybar', distanceM: 0 }, { id: 'torch', distanceM: 0 }, { id: 'mask', distanceM: 0 }])).toBe('mask');
      expect(pickBeltToolForTask(s, [{ id: 'prybar', distanceM: 0 }, { id: 'torch', distanceM: 0 }])).toBe('torch');
    }
  });
});

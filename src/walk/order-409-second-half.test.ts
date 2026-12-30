import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import { stepToolSystem } from '../hands/tools';
import { interactLive, liveNumbers } from './live-step';
import { GALLERY_TORCHES } from '../world/gallery/spec';

const nums = liveNumbers(showcaseConfig);

describe('Order 409: second-half first-time-player controller fixes (Key Room belt grab + Scorpion pry-bar hand trigger)', () => {
  it('Key Room trap: reaching to right hip while both key and pry bar are belted pulls the pry bar, not the tomb key', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = -1.15;
    s.walker.y = -3.5;
    s.walker.z = -68.72;
    s.walker.yaw = Math.PI / 2;
    s.walker.eyeY = -3.5 + nums.eyeHeightM;
    s.mechanisms.keyTaken = true;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomGearsJammed = false;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'rides_at';
    s.tools.inventory.prybar.everPickedUp = true;
    s.tools.inventory.key.location = 'rides_at';
    s.tools.inventory.key.everPickedUp = true;
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], nums.eyeHeightM, false);

    // Right hip position (exact spot where tomb key rides at +0.18 m to the right)
    const res = interactLive(sim, nums, {
      hand: 'main',
      at: [s.walker.x, s.walker.y + 0.9, s.walker.z - 0.18],
    });
    expect(res.action).toBe('pickup');
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
    expect(s.tools.inventory.key.location).toBe('rides_at');
  });

  it('Gallery Scorpion fight: pulling trigger on the pry-bar hand strikes the Scorpion even when an unlit wall torch is closer', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    const pillarTorch = GALLERY_TORCHES[14]; // left pillar 8 near Scorpion
    s.areaId = '7';
    s.walker.x = pillarTorch.x + 1.2; // ~1.2 m from wall torch
    s.walker.y = -3.5;
    s.walker.z = pillarTorch.z;
    s.walker.eyeY = -3.5 + nums.eyeHeightM;
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.scorpionPosition = [s.walker.x + 1.9, -3.5, s.walker.z - 0.5]; // ~1.96 m away (further than wall torch, inside strike range)
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'main_hand';
    s.tools.inventory.prybar.everPickedUp = true;

    // Right (pry-bar) hand trigger strikes the Scorpion, not the wall torch
    const strikeRes = interactLive(sim, nums, {
      hand: 'main',
      at: [s.walker.x + 0.3, s.walker.y + 1.2, s.walker.z - 0.2],
      useOnly: true,
    });
    expect(strikeRes.action).toBe('strike_scorpion');
    expect(s.mechanisms.galleryTorchesLit[pillarTorch.index]).toBe(false);

    // Left (torch) hand trigger still lights the closer wall torch
    const torchRes = interactLive(sim, nums, {
      hand: 'other',
      at: [s.walker.x - 0.3, s.walker.y + 1.2, s.walker.z],
      useOnly: true,
    });
    expect(torchRes.action).toBe('light_gallery_torch');
    expect(s.mechanisms.galleryTorchesLit[pillarTorch.index]).toBe(true);
  });
});

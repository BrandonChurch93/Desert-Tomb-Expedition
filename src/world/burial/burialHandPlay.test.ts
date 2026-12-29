import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { IRON_TORCH_HOLDERS } from '../../hands/tools';
import { dropHeldLive, interactLive, liveInteractionPrompts, liveNumbers } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';
import { BURIAL_MASK } from './spec';

describe('Area 8 Burial hand-play: carried lit torch gate and full headset session flow', () => {
  const nums = liveNumbers(showcaseConfig);
  const holder = IRON_TORCH_HOLDERS.find((h) => h.id === 'holder_sarcophagus')!;

  it('requires a carried lit torch in hand to light the Burial oil channel (never lights from a torch left behind)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '8';
    s.walker.x = -0.25;
    s.walker.y = -3.5;
    s.walker.z = -105.4;

    // Lit torch left on the ground back in Gallery: cannot light Burial oil channel and shows no prompt
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.torch.location = 'ground';
    s.tools.positions.torch = [0, -3.5, -80];
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('oil channel'))).toBe(false);
    expect(interactLive(sim, nums).action).not.toBe('light_burial_oil');
    expect(s.mechanisms.burialOilLit).toBe(false);

    // Same from Area 7 doorway threshold when lit torch is left in a holder elsewhere
    s.areaId = '7';
    s.walker.x = 0.23;
    s.walker.z = -103.22;
    s.tools.inventory.torch.location = 'rides_at';
    s.tools.torchHolderId = 'holder_gallery';
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('oil channel'))).toBe(false);
    expect(interactLive(sim, nums).action).not.toBe('light_burial_oil');
    expect(s.mechanisms.burialOilLit).toBe(false);

    // Carrying the lit torch in hand lights the oil channel cleanly
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.torchHolderId = null;
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text === 'E: Light oil channel')).toBe(true);
    expect(interactLive(sim, nums).action).toBe('light_burial_oil');
    expect(s.mechanisms.burialOilLit).toBe(true);
  });

  it('completes Area 8 Burial start to finish via headset hands (oil, key, holder_sarcophagus, lid, escape-gated mask lift, torch recovery)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    const m = s.mechanisms;
    s.areaId = '8';
    s.tools.inventory.prybar.location = 'main_hand';
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    // 1. Enter dark Burial Chamber and light oil channel with headset hand; session prompts name no key
    s.walker.x = -0.25;
    s.walker.y = -3.5;
    s.walker.z = -105.4;
    const darkPrompts = liveInteractionPrompts(s, nums.eyeHeightM, true).map((p) => p.text);
    expect(darkPrompts).toContain('Light oil channel');
    for (const t of darkPrompts) expect(t).not.toMatch(/^[EQ]: /);

    const oilRes = interactLive(sim, nums, { hand: 'other', at: [-0.25, -2.5, -105.4], useOnly: true });
    expect(oilRes.action).toBe('light_burial_oil');
    expect(m.burialOilLit).toBe(true);

    // 2. Foot of sarcophagus: blocked without key, unlocked once key rides in satchel
    s.walker.x = 0;
    s.walker.y = -3.0;
    s.walker.z = -108.5;
    const lockPrompts = liveInteractionPrompts(s, nums.eyeHeightM, true).map((p) => p.text);
    expect(lockPrompts).toContain('Locked. You need the tomb key from the Key Room');
    for (const t of lockPrompts) expect(t).not.toMatch(/^[EQ]: /);

    expect(
      interactLive(sim, nums, { hand: 'main', at: [0, -2.5, -108.85], useOnly: true }).action,
    ).toBe('unlock_sarcophagus_blocked');
    s.tools.inventory.key.location = 'rides_at';
    expect(liveInteractionPrompts(s, nums.eyeHeightM, true).map((p) => p.text)).toContain('Unlock sarcophagus');
    expect(
      interactLive(sim, nums, { hand: 'main', at: [0, -2.5, -108.85], useOnly: true }).action,
    ).toBe('unlock_sarcophagus');
    expect(m.sarcophagusUnlocked).toBe(true);

    // 3. Beside sarcophagus: place lit torch into holder_sarcophagus via headset hand release
    s.walker.x = -1.312;
    s.walker.y = -3.0;
    s.walker.z = -110.25;
    const placeRes = dropHeldLive(sim, [], nums, {
      hand: 'other',
      at: [holder.position[0], holder.position[1], holder.position[2]],
    });
    expect(placeRes.action).toBe('place_in_holder');
    expect(s.tools.inventory.torch.location).toBe('rides_at');
    expect(s.tools.torchHolderId).toBe('holder_sarcophagus');

    // 4. Push sarcophagus lid, verify mid-slide guard, wait until open (>= 0.85)
    const lidPrompts = liveInteractionPrompts(s, nums.eyeHeightM, true).map((p) => p.text);
    expect(lidPrompts).toContain('Push sarcophagus lid');
    for (const t of lidPrompts) expect(t).not.toMatch(/^[EQ]: /);

    expect(
      interactLive(sim, nums, { hand: 'main', at: [-0.75, -2.1, -110.25], useOnly: true }).action,
    ).toBe('push_sarcophagus_lid');
    expect(
      interactLive(sim, nums, { hand: 'main', at: [-0.75, -2.1, -110.25], useOnly: true }).action,
    ).toBe('sarcophagus_lid_sliding');
    for (let i = 0; i < 420; i++) sim.stepOneTick();
    expect(m.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(0.85);

    // 5. Lift golden burial mask via headset hand squeeze reaching BURIAL_MASK.centre (with escape asset gate)
    s.walker.z = -111.0;
    const maskPrompts = liveInteractionPrompts(s, nums.eyeHeightM, true).map((p) => p.text);
    expect(maskPrompts).toContain('Lift golden mask');
    for (const t of maskPrompts) expect(t).not.toMatch(/^[EQ]: /);

    let blockedCalls = 0;
    const waitRes = interactLive(
      sim,
      nums,
      { hand: 'main', at: [BURIAL_MASK.centre[0], BURIAL_MASK.centre[1] + 0.1, BURIAL_MASK.centre[2]], useOnly: false },
      { canStartEscape: () => false, onEscapeBlocked: () => { blockedCalls++; } },
    );
    expect(waitRes.action).toBe('lift_mask_waiting');
    expect(blockedCalls).toBe(1);
    expect(m.maskLifted).toBe(false);

    const liftRes = interactLive(
      sim,
      nums,
      { hand: 'main', at: [BURIAL_MASK.centre[0], BURIAL_MASK.centre[1] + 0.1, BURIAL_MASK.centre[2]], useOnly: false },
      { canStartEscape: () => true },
    );
    expect(liftRes.action).toBe('lift_mask');
    expect(m.maskLifted).toBe(true);
    expect(m.escapeActive).toBe(true);
    expect(s.tools.inventory.mask.location).toBe('main_hand');
    expect(s.tools.inventory.prybar.location).toBe('rides_at');

    // 6. Take lit torch back from holder_sarcophagus with other hand squeeze during escape
    s.walker.z = -110.25;
    const takeTorch = interactLive(sim, nums, {
      hand: 'other',
      at: [holder.position[0], holder.position[1], holder.position[2]],
      useOnly: false,
    });
    expect(takeTorch.action).toBe('pickup');
    expect(s.tools.inventory.torch.location).toBe('other_hand');
    expect(s.tools.torchHolderId).toBeNull();
  });
});

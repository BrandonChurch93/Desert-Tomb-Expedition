/**
 * Job 494up: Desktop Q at an iron torch holder stands the torch even when the camp map
 * (or another carried tool) is held; elsewhere Q lays the map first; controller and
 * tracked-hand release at a holder is unchanged.
 */
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { IRON_TORCH_HOLDERS, pickUpTool, type ToolId } from '../../hands/tools';
import { buildLayoutColliders, floorHeightAt } from '../../scenes/colliders';
import { dropHeldLive, liveInteractionPrompts, liveNumbers } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';

const LIVE = liveNumbers(config);
const COLLIDERS = buildLayoutColliders();

function makeWalkerAt(x: number, z: number, areaId: string): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const y = floorHeightAt(x, z);
  sim.state.areaId = areaId;
  sim.state.walker.x = x;
  sim.state.walker.y = y;
  sim.state.walker.z = z;
  sim.state.walker.eyeY = y + LIVE.eyeHeightM;
  sim.state.walker.yaw = 0;
  sim.state.walker.pitch = 0;
  pickUpTool(sim.state.tools, 'torch', 'other');
  sim.state.tools.inventory.torch.lit = true;
  return sim;
}

describe('Job 494up: desktop Q at iron torch holders with camp map and other carried items', () => {
  it('stands the torch and keeps the camp map at all 9 iron torch holders on desktop, then drops the map on second Q', () => {
    for (const holder of IRON_TORCH_HOLDERS) {
      const [hx, , hz] = holder.position;
      const sim = makeWalkerAt(hx, hz, holder.areaId);
      sim.state.mechanisms.campMapLocation = 'main_hand';

      const prompts = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
      expect(prompts, `${holder.id} should show holder prompt`).toContain('Q: Stand torch in holder');

      const r1 = dropHeldLive(sim, COLLIDERS, LIVE);
      expect(r1.action, `${holder.id} first Q`).toBe('place_in_holder');
      expect(sim.state.tools.torchHolderId, `${holder.id} torchHolderId`).toBe(holder.id);
      expect(sim.state.mechanisms.campMapLocation, `${holder.id} keeps camp map`).toBe('main_hand');

      const r2 = dropHeldLive(sim, COLLIDERS, LIVE);
      expect(r2.action, `${holder.id} second Q drops map`).toBe('drop');
      expect(sim.state.mechanisms.campMapLocation, `${holder.id} map on ground`).toBe('ground');
      expect(sim.state.tools.torchHolderId, `${holder.id} torch stays in holder`).toBe(holder.id);
    }
  });

  it('drops the camp map first on desktop when away from all iron torch holders (open Treasury floor)', () => {
    const sim = makeWalkerAt(7.7, -39.75, '4a');
    sim.state.mechanisms.campMapLocation = 'main_hand';

    const prompts = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
    expect(prompts).not.toContain('Q: Stand torch in holder');

    const r1 = dropHeldLive(sim, COLLIDERS, LIVE);
    expect(r1.action).toBe('drop');
    expect(r1.detail).toBe('Dropped map');
    expect(sim.state.mechanisms.campMapLocation).toBe('ground');
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    expect(sim.state.tools.torchHolderId).toBeNull();
  });

  it('stands the torch and keeps any other main_hand tool (prybar, disc, brush, key, mask) at holder_treasury_entry', () => {
    const holder = IRON_TORCH_HOLDERS.find((h) => h.id === 'holder_treasury_entry')!;
    const tools: ToolId[] = ['prybar', 'disc', 'brush', 'key', 'mask'];
    for (const toolId of tools) {
      const sim = makeWalkerAt(6.35, -39.0, '4a');
      pickUpTool(sim.state.tools, toolId, 'main');

      const prompts = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
      expect(prompts).toContain('Q: Stand torch in holder');

      const r = dropHeldLive(sim, COLLIDERS, LIVE);
      expect(r.action, `with ${toolId}`).toBe('place_in_holder');
      expect(sim.state.tools.torchHolderId, `with ${toolId}`).toBe(holder.id);
      expect(sim.state.tools.inventory[toolId].location, `${toolId} stays in main_hand`).toBe('main_hand');
    }
  });

  it('preserves controller and tracked-hand release at iron holders with camp map carried in the other hand', () => {
    for (const handKind of ['controller', 'hand'] as const) {
      for (const holder of IRON_TORCH_HOLDERS) {
        const [hx, hy, hz] = holder.position;

        // Releasing torch hand (other) at holder places torch and keeps camp map in main_hand
        const simTorch = makeWalkerAt(hx, hz, holder.areaId);
        simTorch.state.mechanisms.campMapLocation = 'main_hand';
        const rTorch = dropHeldLive(simTorch, COLLIDERS, LIVE, {
          hand: 'other',
          at: [hx, hy, hz],
          handKind,
        });
        expect(rTorch.action, `${handKind} ${holder.id} torch release`).toBe('place_in_holder');
        expect(simTorch.state.tools.torchHolderId, `${handKind} ${holder.id}`).toBe(holder.id);
        expect(simTorch.state.mechanisms.campMapLocation).toBe('main_hand');

        // Releasing map hand (main) at holder drops camp map and keeps torch in other_hand
        const simMap = makeWalkerAt(hx, hz, holder.areaId);
        simMap.state.mechanisms.campMapLocation = 'main_hand';
        const rMap = dropHeldLive(simMap, COLLIDERS, LIVE, {
          hand: 'main',
          at: [hx, hy, hz],
          handKind,
        });
        expect(rMap.action, `${handKind} ${holder.id} map release`).toBe('drop');
        expect(simMap.state.mechanisms.campMapLocation).toBe('ground');
        expect(simMap.state.tools.inventory.torch.location).toBe('other_hand');
        expect(simMap.state.tools.torchHolderId).toBeNull();
      }
    }
  });
});

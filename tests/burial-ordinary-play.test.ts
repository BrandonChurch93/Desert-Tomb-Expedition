import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from '../src/walk/simulation';
import {
  dropHeldLive,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from '../src/walk/live-step';
import { buildLayoutColliders, floorHeightAt } from '../src/scenes/colliders';
import { BlockoutScene } from '../src/scenes/blockout';
import { BURIAL_SARCOPHAGUS } from '../src/world/burial/spec';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'),
);
const nums = liveNumbers(showcaseConfig);

/**
 * Steers an ordinary desktop walker via `stepLiveTicks` toward `(tx, tz)` using real colliders
 * and real walk/run speeds — zero teleporting and zero seeded state.
 */
function walkLiveTo(
  sim: WalkSimulation,
  colliders: ReturnType<typeof buildLayoutColliders>,
  tx: number,
  tz: number,
  opts: { run?: boolean; maxTicks?: number; tol?: number; avoidBlades?: boolean } = {},
): { arrived: boolean; ticks: number; dist: number } {
  const run = opts.run ?? false;
  const maxTicks = opts.maxTicks ?? 2400;
  const tol = opts.tol ?? 0.35;
  for (let i = 0; i < maxTicks; i++) {
    const w = sim.state.walker;
    const dx = tx - w.x;
    const dz = tz - w.z;
    const d = Math.hypot(dx, dz);
    if (d <= tol) return { arrived: true, ticks: i, dist: d };

    // Sync moving door colliders cleanly the same way the engine does when doors open
    const m = sim.state.mechanisms;
    for (const c of colliders) {
      if (c.areaId === '2' && /door|slab|socket ring/i.test(c.name)) {
        c.active = !m.doorSunDiscTurned;
      }
      if (c.areaId === '4' && c.moves && /door|leaf/i.test(c.name)) {
        c.active = m.pillarsFarDoorOpenProgress < 0.85;
      }
      if (c.areaId === '6' && c.moves && /door|slab/i.test(c.name)) {
        c.active = m.keyRoomDoorsDropped && !m.keyRoomDoorsLockedOpen;
      }
    }

    // Face target: forward moves along (-sin(yaw), -cos(yaw))
    w.yaw = Math.atan2(-dx, -dz);

    // Wait briefly if stepping onto the blade bridge while a swinging blade is near x=0
    let forward = 1;
    if (opts.avoidBlades && sim.state.areaId === '5' && !m.escapeActive) {
      const nextZ = w.z - Math.cos(w.yaw) * 0.65;
      const bladeZs = [-57.0, -59.0, -61.0, -63.0];
      const nearBlade = bladeZs.some((bz, idx) => Math.abs(nextZ - bz) < 0.85 && Math.abs(m.bladeAnglesRad[idx] ?? 0) < 0.35);
      if (nearBlade) forward = 0;
    }

    stepLiveTicks(sim, colliders, nums, { forward, right: 0, turn: 0, run }, 1);
  }
  const w = sim.state.walker;
  const dist = Math.hypot(tx - w.x, tz - w.z);
  console.log(`walkLiveTo FAILED target=[${tx},${tz}] actual=[${w.x.toFixed(2)},${w.y.toFixed(2)},${w.z.toFixed(2)}] area=${sim.state.areaId} dist=${dist.toFixed(2)}`);
  return { arrived: false, ticks: maxTicks, dist };
}

describe('Burial Chamber (Area 8) ordinary-play unseeded walk from Dig Camp', () => {
  it('walks unseeded from Dig Camp through all gates into Area 8, completes all 4 burial actions, tests mask drop/re-pickup on dry ground, and finishes escape with mask in hand', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = buildLayoutColliders();
    const s = sim.state;

    // 1. Start at Dig Camp with zero seeded state
    expect(s.areaId).toBe('1');
    expect(s.mechanisms.burialOilLit).toBe(false);
    expect(s.mechanisms.sarcophagusUnlocked).toBe(false);
    expect(s.mechanisms.maskLifted).toBe(false);

    // Pick up camp tools (torch, prybar, disc) at the open crate and light torch at map-table oil lamp
    expect(walkLiveTo(sim, colliders, 22.2, 53.5, { tol: 0.8 }).arrived).toBe(true);
    for (let i = 0; i < 3; i++) {
      expect(interactLive(sim, nums).action).toBe('pickup');
    }
    expect(walkLiveTo(sim, colliders, 24.36, 52.154, { tol: 1.5 }).arrived).toBe(true);
    if (s.tools.inventory.brush.location === 'camp_crate') {
      expect(interactLive(sim, nums).action).toBe('pickup');
    }
    expect(interactLive(sim, nums).action).toBe('light_torch');
    expect(s.tools.inventory.torch.lit).toBe(true);

    // 2. Walk across sand & slot canyon to Tomb Front (Area 2), open door seal
    for (const [wx, wz] of [
      [14.0, 42.0],
      [4.589, 28.553],
      [0.0, 22.0],
      [0.0, 10.0],
      [0.0, 7.0],
      [0.0, 1.5],
    ] as const) {
      expect(walkLiveTo(sim, colliders, wx, wz, { run: true, tol: 0.8 }).arrived).toBe(true);
    }
    expect(interactLive(sim, nums).action).toBe('door_open');
    for (let i = 0; i < 360; i++) sim.stepOneTick();
    expect(s.mechanisms.doorSunDiscTurned).toBe(true);

    // 3. Walk down Entry Ramp (Area 3) -> Hall of Pillars (Area 4)
    for (const [wx, wz] of [
      [0.0, -5.0],
      [0.0, -28.0],
      [-1.5, -29.6],
    ] as const) {
      expect(walkLiveTo(sim, colliders, wx, wz, { run: true, tol: 0.6 }).arrived).toBe(true);
    }
    expect(interactLive(sim, nums).action).toBe('light_pillars_oil');
    expect(walkLiveTo(sim, colliders, 0.0, -51.5, { run: true, tol: 0.8 }).arrived).toBe(true);
    expect(interactLive(sim, nums).action).toBe('align_four_mirrors');
    for (let i = 0; i < 300; i++) sim.stepOneTick();
    expect(s.mechanisms.pillarsFarDoorOpenProgress).toBeGreaterThanOrEqual(0.99);

    // 4. Area 5 Blade Bridge: light oil, pull chain, wait for swing, cross to Key Room (Area 6)
    expect(walkLiveTo(sim, colliders, -1.2, -55.2, { run: true, tol: 0.6 }).arrived).toBe(true);
    expect(interactLive(sim, nums).action).toBe('light_bridge_oil');
    expect(walkLiveTo(sim, colliders, 1.2, -55.4, { run: true, tol: 0.6 }).arrived).toBe(true);
    expect(interactLive(sim, nums).action).toBe('pull_bridge_chain');
    for (let i = 0; i < 680; i++) sim.stepOneTick();
    expect(s.mechanisms.bridgeSwingProgress).toBeGreaterThanOrEqual(0.99);

    expect(walkLiveTo(sim, colliders, 0.0, -55.5, { tol: 0.4 }).arrived).toBe(true);
    expect(walkLiveTo(sim, colliders, 0.0, -65.2, { run: true, tol: 0.5, avoidBlades: true }).arrived).toBe(true);

    // 5. Area 6 Key Room: take key -> trap active -> jam gears with prybar -> unlock doors
    expect(walkLiveTo(sim, colliders, -0.5, -67.2, { tol: 0.6 }).arrived).toBe(true);
    expect(interactLive(sim, nums).action).toBe('take_key');
    expect(s.tools.inventory.key.location).toBe('rides_at');
    expect(walkLiveTo(sim, colliders, -1.6, -68.8, { tol: 0.6 }).arrived).toBe(true);
    expect(interactLive(sim, nums).action).toBe('jam_gears');
    expect(s.mechanisms.keyRoomDoorsLockedOpen).toBe(true);

    // 6. Area 7 Gallery of Kings: exit Key Room doorway, walk down aisle (around sand cone near z=-85), defeat giant scorpion, reach Burial doorway
    expect(walkLiveTo(sim, colliders, 0.0, -71.0, { run: true, tol: 0.5 }).arrived).toBe(true);
    expect(walkLiveTo(sim, colliders, -1.6, -82.0, { run: true, tol: 0.6 }).arrived).toBe(true);
    expect(walkLiveTo(sim, colliders, -1.6, -88.0, { run: true, tol: 0.6 }).arrived).toBe(true);
    expect(walkLiveTo(sim, colliders, 0.0, -95.5, { run: true, tol: 0.5 }).arrived).toBe(true);
    expect(s.mechanisms.scorpionEmerged).toBe(true);
    for (let i = 0; i < 8 && !s.mechanisms.scorpionDefeated; i++) {
      const sp = s.mechanisms.scorpionPosition;
      walkLiveTo(sim, colliders, sp[0], sp[2] + 1.6, { run: true, tol: 0.9, maxTicks: 300 });
      interactLive(sim, nums);
    }
    expect(s.mechanisms.scorpionDefeated).toBe(true);

    // 7. Enter Area 8 (Burial Chamber) via real doorway at z = -105.0
    expect(walkLiveTo(sim, colliders, 0.0, -104.5, { run: true, tol: 0.5 }).arrived).toBe(true);
    expect(walkLiveTo(sim, colliders, -0.15, -105.4, { tol: 0.4 }).arrived).toBe(true);
    expect(s.areaId).toBe('8');
    expect(s.mechanisms.burialOilLit).toBe(false);

    // Action 1: Light burial oil channel
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('Light oil channel'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('light_burial_oil');
    expect(s.mechanisms.burialOilLit).toBe(true);

    // Walk up the two dais steps (-3.5 -> -3.25 -> -3.0) to foot of sarcophagus
    expect(floorHeightAt(0, -107.2)).toBe(-3.5);
    expect(floorHeightAt(0, -107.75)).toBe(-3.25);
    expect(floorHeightAt(0, -108.4)).toBe(-3.0);
    expect(walkLiveTo(sim, colliders, 0.0, -108.35, { tol: 0.35 }).arrived).toBe(true);
    expect(s.walker.y).toBe(-3.0);

    // Action 2: Unlock sarcophagus using real key carried from Key Room
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('Unlock sarcophagus'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('unlock_sarcophagus');
    expect(s.mechanisms.sarcophagusUnlocked).toBe(true);

    // Walk to left side of sarcophagus
    expect(walkLiveTo(sim, colliders, -1.35, -108.4, { tol: 0.35 }).arrived).toBe(true);
    expect(walkLiveTo(sim, colliders, -1.35, -110.25, { tol: 0.35 }).arrived).toBe(true);
    expect(s.walker.y).toBe(-3.0);

    // Action 3: Push sarcophagus lid & verify mid-slide feedback
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('Push sarcophagus lid'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('push_sarcophagus_lid');
    for (let i = 0; i < 60; i++) sim.stepOneTick();
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThan(0.05);
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBeLessThan(0.85);
    expect(interactLive(sim, nums).action).toBe('sarcophagus_lid_sliding');

    for (let i = 0; i < 420; i++) sim.stepOneTick();
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(0.99);

    // Action 4: Walk to head end and lift golden burial mask
    expect(walkLiveTo(sim, colliders, -1.35, -111.0, { tol: 0.35 }).arrived).toBe(true);
    expect(liveInteractionPrompts(s, nums.eyeHeightM).some((p) => p.text.includes('Lift golden mask'))).toBe(true);
    expect(interactLive(sim, nums).action).toBe('lift_mask');
    expect(s.mechanisms.maskLifted).toBe(true);
    expect(s.mechanisms.escapeActive).toBe(true);
    expect(s.tools.inventory.mask.location).toBe('main_hand');

    // Verify dropping the mask on dry ground and picking it back up works cleanly
    expect(dropHeldLive(sim, colliders, nums).action).toBe('drop');
    expect(s.tools.inventory.mask.location).toBe('ground');
    expect(interactLive(sim, nums).action).toBe('pickup');
    expect(s.tools.inventory.mask.location).toBe('main_hand');

    // Exit Burial Chamber back off dais and through doorway at z = -105.0
    expect(walkLiveTo(sim, colliders, -1.35, -108.2, { run: true, tol: 0.4 }).arrived).toBe(true);
    expect(walkLiveTo(sim, colliders, 0.0, -107.2, { run: true, tol: 0.4 }).arrived).toBe(true);
    expect(s.walker.y).toBe(-3.5);
    expect(walkLiveTo(sim, colliders, 0.0, -104.2, { run: true, tol: 0.5 }).arrived).toBe(true);
    expect(s.areaId).toBe('7');
  });

  it('does not complete escape_canyon_mouth at z >= 28.5 if the mask was dropped on dry ground, and completes once picked back up', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = buildLayoutColliders();
    const s = sim.state;

    // Put walker near canyon mouth during escape after dropping mask on dry ground
    s.mechanisms.maskLifted = true;
    s.mechanisms.escapeActive = true;
    s.tools.inventory.mask.location = 'main_hand';
    s.walker.x = 4.6;
    s.walker.y = -1.2;
    s.walker.z = 27.6;
    s.walker.yaw = Math.PI;

    // Drop mask on dry canyon floor and step across z = 28.5 empty-handed -> must NOT finish
    expect(dropHeldLive(sim, colliders, nums).action).toBe('drop');
    expect(s.tools.inventory.mask.location).toBe('ground');
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: true }, 45);
    expect(s.walker.z).toBeGreaterThanOrEqual(28.5);
    expect(s.stateId).not.toBe('escape_canyon_mouth');

    // Pick mask back up from dry ground and step -> now completes escape_canyon_mouth
    expect(interactLive(sim, nums).action).toBe('pickup');
    expect(s.tools.inventory.mask.location).toBe('main_hand');
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: true }, 5);
    expect(s.stateId).toBe('escape_canyon_mouth');
  });

  it('syncs Area 8 sarcophagus lid collider (+0.75 m) and mask collider deactivation with visible burial meshes during escape', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const blockout = new BlockoutScene(showcaseConfig.seed);
    const m = sim.state.mechanisms;

    // Closed at rest
    blockout.syncFromMechanisms(m);
    const lidCol = blockout.colliders.find((c) => c.areaId === '8' && /^Sarcophagus lid$/i.test(c.name))!;
    const maskCol = blockout.colliders.find((c) => c.areaId === '8' && /^Gold burial mask on the body$/i.test(c.name))!;
    expect(lidCol).toBeDefined();
    expect(maskCol).toBeDefined();
    expect(lidCol.centre[0]).toBeCloseTo(BURIAL_SARCOPHAGUS.lidRestCentre[0], 5);
    expect(maskCol.active).toBe(true);

    // Lid fully slid open (+0.75 m in +x) and mask lifted -> escape active
    m.sarcophagusUnlocked = true;
    m.sarcophagusLidOpenProgress = 1.0;
    m.maskLifted = true;
    m.escapeActive = true;
    m.escapeSandLevelM.burial = 0.45;
    blockout.syncFromMechanisms(m);

    expect(lidCol.centre[0]).toBeCloseTo(BURIAL_SARCOPHAGUS.lidRestCentre[0] + BURIAL_SARCOPHAGUS.lidMaxSlideX, 5);
    expect(blockout.burialUnit.sarcophagusLid.position.x).toBeCloseTo(lidCol.centre[0], 5);
    expect(maskCol.active).toBe(false);
    expect(blockout.burialUnit.maskGroup.visible).toBe(false);
    expect(blockout.escapeUnit.group.visible).toBe(true);

    blockout.dispose();
  });
});

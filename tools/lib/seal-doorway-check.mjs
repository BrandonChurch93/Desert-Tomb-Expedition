#!/usr/bin/env node
// Gate check for the Area 2 door-seal doorway using the live page's exact solids
// (BlockoutScene.syncFromMechanisms + stepLiveTicks + resolveHorizontalCollision).
// Fails when any solid in the doorway remains active after the door slab lowers
// (tombDoorOpenProgress === 1) and stops a walker moving from z = 1.1 into Area 3 (z <= -0.5).

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const THIS_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(THIS_DIR, '..', '..');

export async function checkSealDoorwayWalk(root = DEFAULT_ROOT, config = null) {
  const cfg = config ?? JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
  const server = await createServer({
    root,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });

  try {
    const [{ BlockoutScene }, { resolveHorizontalCollision }, { WalkSimulation }, { liveNumbers, stepLiveTicks }] =
      await Promise.all([
        server.ssrLoadModule('/src/scenes/blockout.ts'),
        server.ssrLoadModule('/src/scenes/colliders.ts'),
        server.ssrLoadModule('/src/walk/simulation.ts'),
        server.ssrLoadModule('/src/walk/live-step.ts'),
      ]);

    const sim = new WalkSimulation(cfg.seed);
    sim.runScript([
      { kind: 'move_to', to: [22.987, -1.2, 54.946] },
      { kind: 'action', action: 'take_tool', toolId: 'torch' },
      { kind: 'action', action: 'take_tool', toolId: 'prybar' },
      { kind: 'action', action: 'take_tool', toolId: 'disc' },
      { kind: 'action', action: 'holster_tool', toolId: 'disc' },
      { kind: 'action', action: 'light_torch' },
      { kind: 'move_to', to: [0, -0.1, 1.1], targetStateId: 'front_door_seal' },
      { kind: 'action', action: 'place_torch_holder', holderId: 'holder_door_seal' },
      { kind: 'action', action: 'holster_tool', toolId: 'prybar' },
      { kind: 'action', action: 'brush_door_seal', targetStateId: 'front_seal_cleared' },
      { kind: 'action', action: 'fit_and_turn_sun_disc', targetStateId: 'front_door_open' },
      { kind: 'wait', seconds: 8 },
    ]);

    const openProgress = sim.state.mechanisms.tombDoorOpenProgress;
    if (openProgress < 1) {
      return {
        ok: false,
        openProgress,
        startZ: sim.state.walker.z,
        finalZ: sim.state.walker.z,
        areaId: sim.state.areaId,
        blockers: [],
        line: `seal doorway live-solids walk: door slab did not open (tombDoorOpenProgress=${openProgress.toFixed(3)})`,
      };
    }

    const blockout = new BlockoutScene(cfg.seed);
    try {
      const live = liveNumbers(cfg);
      const startZ = sim.state.walker.z;
      const targetZ = -0.5;
      sim.state.walker.yaw = 0; // face -z, straight through the doorway at x = 0
      blockout.syncFromMechanisms(sim.state.mechanisms);

      const blockers = new Set();
      let ticks = 0;
      const maxTicks = 180; // 3 s @ 60 Hz (~3.9 m at 1.3 m/s)
      for (; ticks < maxTicks && sim.state.walker.z > targetZ; ticks++) {
        const prevZ = sim.state.walker.z;
        stepLiveTicks(sim, blockout.colliders, live, { forward: 1, right: 0, turn: 0, run: false }, 1);
        blockout.syncFromMechanisms(sim.state.mechanisms);
        if (Math.abs(sim.state.walker.z - prevZ) < 1e-4) {
          const probe = resolveHorizontalCollision(
            sim.state.walker.x,
            sim.state.walker.y,
            sim.state.walker.z - live.walkSpeedMps / live.tickHz,
            live.bodyWidthM * 0.5,
            live.eyeHeightM,
            blockout.colliders,
          );
          for (const name of probe.collidedWith) blockers.add(name);
        }
      }

      const finalZ = sim.state.walker.z;
      const areaId = sim.state.areaId;
      const blockerList = [...blockers];
      const ok = finalZ <= targetZ && areaId === '3';
      const line = ok
        ? `seal doorway live-solids walk green: with slab down (tombDoorOpenProgress=${openProgress.toFixed(2)}), walker crossed from z ${startZ.toFixed(3)} to z ${finalZ.toFixed(3)} (area ${areaId}) in ${ticks} ticks with 0 blockers`
        : `seal doorway live-solids walk blocked: with slab down (tombDoorOpenProgress=${openProgress.toFixed(2)}), walker started at z ${startZ.toFixed(3)} and stopped at z ${finalZ.toFixed(3)} (area ${areaId}, target z <= ${targetZ.toFixed(3)}) held by [${blockerList.join(', ') || 'unknown'}]`;

      return { ok, openProgress, startZ, finalZ, areaId, ticks, blockers: blockerList, line };
    } finally {
      blockout.dispose();
    }
  } finally {
    await server.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const res = await checkSealDoorwayWalk();
  console.log(`${res.ok ? 'PASS' : 'FAIL'}  ${res.line}`);
  process.exit(res.ok ? 0 : 1);
}

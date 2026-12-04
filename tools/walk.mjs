#!/usr/bin/env node
// npm run walk / node tools/walk.mjs (kit/05-ARCHITECTURE.md, The helper commands;
// kit/08-BUILD-ORDER.md, Phase 2, step 3).
//
// Runs the deterministic headless walk simulation with no drawing:
//   1. Full-route scripted input sequence from Area 1 (dig camp) to Area 9 (stars outside),
//      reporting ending state, total ticks, and duration in seconds/minutes.
//   2. Scripted obstacle-collision sequences for every set-back cause in config/showcase.json
//      danger.causes (12 causes), proving each returns the walker to the exact configured
//      set-back position and state before its obstacle.
//   3. Door-seal way-forward gate proof: blocked until all three tools in messages.items are
//      with the walker, and opens when the torch stands in the door-seal iron holder.
//
// Optional: --inputs <path.json> runs a custom WalkScriptCommand[] JSON file.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'out', 'work', 'walk');
const config = JSON.parse(readFileSync(join(ROOT, 'config', 'showcase.json'), 'utf8'));

function parseInputsArg() {
  const idx = process.argv.indexOf('--inputs');
  if (idx >= 0 && process.argv[idx + 1]) return resolve(process.argv[idx + 1]);
  return null;
}

function posEqual(a, b, eps = 1e-4) {
  return (
    Math.abs(a[0] - b[0]) <= eps &&
    Math.abs(a[1] - b[1]) <= eps &&
    Math.abs(a[2] - b[2]) <= eps
  );
}

const server = await createServer({
  root: ROOT,
  logLevel: 'silent',
  server: { middlewareMode: true },
  appType: 'custom',
});

let failed = false;
const fail = (msg) => {
  failed = true;
  console.error(`FAIL  ${msg}`);
};
const pass = (msg) => {
  console.log(`PASS  ${msg}`);
};

try {
  const simMod = await server.ssrLoadModule('/src/walk/simulation.ts');
  const tableMod = await server.ssrLoadModule('/src/walk/state-table.ts');
  const { WalkSimulation, buildFullRouteScript, buildObstacleSetBackScript, runEscapeStep2Suite } = simMod;
  const { WALK_STATE_TABLE, allSetBacks, stateIndexMap } = tableMod;

  const customInputsPath = parseInputsArg();
  if (customInputsPath) {
    const customCommands = JSON.parse(readFileSync(customInputsPath, 'utf8'));
    const sim = new WalkSimulation(config.seed);
    const summary = sim.runScript(customCommands);
    console.log(`CUSTOM WALK (${customInputsPath})`);
    console.log(`  endStateId: ${summary.endStateId} (finished=${summary.finished})`);
    console.log(`  totalTicks: ${summary.totalTicks} (${summary.durationSeconds.toFixed(2)} s / ${summary.durationMinutes.toFixed(2)} min)`);
    console.log(`  visitedAreas: ${summary.visitedAreas.join(', ')}`);
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(join(OUT_DIR, 'custom-report.json'), JSON.stringify(summary, null, 2) + '\n');
    process.exit(summary.finished ? 0 : 1);
  }

  // 1. Full-route scripted input sequence (Area 1 -> Area 9, including Area 4a treasury)
  const fullSim = new WalkSimulation(config.seed);
  const fullSummary = fullSim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
  const fullMins = Math.floor(fullSummary.durationSeconds / 60);
  const fullRemS = (fullSummary.durationSeconds - fullMins * 60).toFixed(1).padStart(4, '0');

  if (fullSummary.finished && fullSummary.endStateId === WALK_STATE_TABLE.endStateId) {
    pass(
      `Full route reached ${fullSummary.endStateId} | ticks: ${fullSummary.totalTicks} | duration: ${fullSummary.durationSeconds.toFixed(2)} s (${fullSummary.durationMinutes.toFixed(2)} min, ${fullMins}m ${fullRemS}s) | areas: [${fullSummary.visitedAreas.join(', ')}]`,
    );
  } else {
    fail(`Full route did not reach ${WALK_STATE_TABLE.endStateId} (ended at ${fullSummary.endStateId})`);
  }

  // 2. All 12 set-back obstacles in config/showcase.json danger.causes
  const setBacks = allSetBacks(WALK_STATE_TABLE);
  const idxMap = stateIndexMap(WALK_STATE_TABLE);
  const setBackReports = [];

  if (setBacks.length !== config.danger.causes.length) {
    fail(`Expected ${config.danger.causes.length} set-backs, found ${setBacks.length}`);
  }

  for (const sb of setBacks) {
    const sim = new WalkSimulation(config.seed);
    const script = buildObstacleSetBackScript(sb.id);
    const res = sim.runScript(script);
    const last = sim.state.danger.lastSetBack;
    const actualPos = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
    const fromIdx = idxMap.get(sb.fromStateId);
    const retIdx = idxMap.get(sb.returnStateId);

    const okCause = last && last.id === sb.id && last.cause === sb.cause && last.cue === sb.cue;
    const okState = sim.state.stateId === sb.returnStateId && retIdx < fromIdx;
    const okPos = posEqual(actualPos, sb.setBackPosition);
    const okRules = sim.state.danger.healthBar === false && sim.state.danger.gameOver === false;

    setBackReports.push({
      id: sb.id,
      cause: sb.cause,
      cue: sb.cue,
      returnStateId: sim.state.stateId,
      expectedReturnStateId: sb.returnStateId,
      position: actualPos,
      expectedPosition: sb.setBackPosition,
      ticks: res.totalTicks,
      passed: Boolean(okCause && okState && okPos && okRules),
    });

    if (okCause && okState && okPos && okRules) {
      pass(
        `Set-back ${sb.id} ("${sb.cause}") -> state ${sim.state.stateId} @ [${actualPos.join(', ')}] (cue ${sb.cue}, returnCue ${sb.returnCue})`,
      );
    } else {
      fail(
        `Set-back ${sb.id} mismatch: got state=${sim.state.stateId} pos=[${actualPos.join(', ')}] cause=${last?.id ?? 'none'} (expected state=${sb.returnStateId} pos=[${sb.setBackPosition.join(', ')}])`,
      );
    }
  }

  // 3. Door-seal way-forward gate proof
  // 3a. Blocked when camp tools are left behind
  const gateBlockedSim = new WalkSimulation(config.seed);
  gateBlockedSim.runScript([
    { kind: 'move_to', to: [4.589, -1.2, 28.553], targetStateId: 'front_canyon_entry' },
    { kind: 'move_to', to: [0, -0.1, 1.1], targetStateId: 'front_door_seal' },
    { kind: 'action', action: 'brush_door_seal', targetStateId: 'front_seal_cleared' },
    { kind: 'action', action: 'fit_and_turn_sun_disc' },
  ]);
  const blockedCheck = gateBlockedSim.state.lastDoorSealCheck;
  if (
    blockedCheck &&
    blockedCheck.allowed === false &&
    blockedCheck.missingTools.length === 3 &&
    gateBlockedSim.state.mechanisms.doorSunDiscTurned === false
  ) {
    pass(
      `Door-seal gate blocked when tools missing: [${blockedCheck.missingTools.join(', ')}] -> messages: ${blockedCheck.messages.map((m) => `"${m.text}"`).join(' | ')}`,
    );
  } else {
    fail('Door-seal gate failed to block when camp tools were left behind');
  }

  // 3b. Opens when all three tools in messages.items are with walker, with torch in door-seal iron holder
  const gateOpenSim = new WalkSimulation(config.seed);
  gateOpenSim.runScript([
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
  const openCheck = gateOpenSim.state.lastDoorSealCheck;
  if (
    openCheck &&
    openCheck.allowed === true &&
    gateOpenSim.state.tools.inventory.torch.location === 'door_seal_holder' &&
    gateOpenSim.state.mechanisms.doorSunDiscTurned === true &&
    gateOpenSim.state.mechanisms.tombDoorOpenProgress === 1
  ) {
    pass(
      'Door-seal gate opened with torch standing in door-seal iron holder, pry bar on belt loop, and sun disc fitted',
    );
  } else {
    fail('Door-seal gate failed to open when all tools were with walker (torch in door-seal holder)');
  }

  // 4. Escape step-2 suite (kit/08-BUILD-ORDER.md, Phase 4, step 2; kit/07-QUALITY-BAR.md):
  //    - 6 rooms x 3 scripted walkers (stops, turns back, 0.25x walkSpeedMps)
  //    - Bridge span x 2 walkers (stops, turns back -> falls with stone)
  //    - 5 doorways (pass next room's point, turn back into room behind, stop -> caught, set back to passed point)
  //    - Near-ledge turn-back shaft fall after passing hall of pillars' point
  //    - Outside doorway stop (never caught; tomb front collapsed behind)
  //    - 0.10x walkSpeedMps walker (never caught)
  const escapeSuite = runEscapeStep2Suite(config.seed);
  for (const c of escapeSuite.cases) {
    if (c.passed) {
      pass(`Escape [${c.id}] (${c.room} / ${c.behavior}): ${c.detail}`);
    } else {
      fail(`Escape [${c.id}] (${c.room} / ${c.behavior}): ${c.detail}`);
    }
  }

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(
    join(OUT_DIR, 'report.json'),
    JSON.stringify(
      {
        fullRoute: fullSummary,
        setBacks: setBackReports,
        doorSealGate: {
          blockedMissingTools: blockedCheck?.missingTools ?? [],
          openedWithTorchInHolder: Boolean(openCheck?.allowed),
        },
        escapeStep2Suite: escapeSuite,
      },
      null,
      2,
    ) + '\n',
  );
} finally {
  await server.close();
}

process.exit(failed ? 1 : 0);

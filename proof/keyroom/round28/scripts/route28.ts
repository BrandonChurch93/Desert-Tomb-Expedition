// Round 28, git-ignored. Node only, nothing drawn. The film autopilot's route (includeTreasury: true, as Engine.reset() queues it)
// against the take's route (includeTreasury: false): the tools at the three samples.
import { WalkSimulation, buildFullRouteScript, takeSnapshotOf, type EscapeTakeSnapshot } from '../../../src/walk/simulation';
import { ALL_TOOL_IDS } from '../../../src/hands/tools';
const line = (s: EscapeTakeSnapshot) => `tick ${s.tick}, z ${s.z.toFixed(3)}: ` + ALL_TOOL_IDS.map((id) => `${id} ${s.tools.inventory[id].location}${id === 'torch' ? (s.tools.inventory[id].lit ? ' lit' : ' unlit') : ''}`).join(', ') + `; torch holder ${s.tools.torchHolderId}`;
for (const includeTreasury of [false, true]) {
  let inward: EscapeTakeSnapshot | null = null, lift: EscapeTakeSnapshot | null = null, ret: EscapeTakeSnapshot | null = null; let n = 0; const hands = new Set<string>();
  const sim = new WalkSimulation(1922, 60);
  sim.onTick = (s) => {
    if (!s.mechanisms.escapeActive) { if (!inward && s.areaId === '6') inward = takeSnapshotOf(s); return; }
    n++; if (!lift) lift = takeSnapshotOf(s); if (!ret && s.walker.z >= -75.9) ret = takeSnapshotOf(s);
    hands.add(ALL_TOOL_IDS.filter((id) => /_hand$/.test(s.tools.inventory[id].location)).map((id) => `${id} ${s.tools.inventory[id].location}`).join(', '));
  };
  sim.runScript(buildFullRouteScript({ includeTreasury, escapeRun: true }));
  console.log(`\nroute with includeTreasury ${includeTreasury}: ${n} escape ticks; in a hand through the escape: ${[...hands].join(' / ')}`);
  console.log(`  inward       ${line(inward!)}`); console.log(`  after lift   ${line(lift!)}`); console.log(`  key return   ${line(ret!)}`);
}

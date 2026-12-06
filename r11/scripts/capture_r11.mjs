import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { openSession, writePng } from '../../../tools/lib/session.mjs';

const tag = process.argv[2] || 'main-fc16811d';
const outDir = path.resolve('out/work/r11', tag);
fs.mkdirSync(outDir, { recursive: true });

const WIDTH = 1280;
const HEIGHT = 720;

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

async function advanceUntil(session, predicate, maxTicks = 26000, chunk = 60) {
  let st = await session.call('state');
  let stepped = 0;
  while (!predicate(st) && stepped < maxTicks) {
    await session.call('step', chunk);
    stepped += chunk;
    st = await session.call('state');
  }
  return st;
}

async function inspectEquipment(session) {
  const st = await session.call('state');
  const inv = await session.call('meshInventory');
  const equipMeshes = (inv || [])
    .filter((m) => /torch|prybar|hand|flame|disc|relic/i.test(`${m.name} ${m.part ?? ''} ${m.unit ?? ''}`))
    .map((m) => ({
      name: m.name,
      unit: m.unit,
      part: m.part,
      visible: m.visible,
    }));
  const torch = st.tools?.inventory?.torch ?? null;
  const prybar = st.tools?.inventory?.prybar ?? null;
  const torchPos = st.tools?.positions?.torch ?? null;
  const w = st.walker;
  const torchDistToWalkerM = torchPos
    ? Number(Math.hypot(torchPos[0] - w.x, torchPos[1] - w.eyeY, torchPos[2] - w.z).toFixed(3))
    : null;
  return {
    toolsInventory: {
      torch,
      prybar,
      disc: st.tools?.inventory?.disc ?? null,
      torchHolderId: st.tools?.torchHolderId ?? null,
    },
    torchWorldPos: torchPos ? torchPos.map((v) => Number(v.toFixed(3))) : null,
    torchDistToWalkerM,
    torchHeldInHand: torch?.location === 'main_hand' || torch?.location === 'other_hand',
    torchAtWallHolder: torch?.location === 'rides_at' && st.tools?.torchHolderId !== null,
    matchingWorldMeshes: equipMeshes.length,
  };
}

async function captureView(session, name) {
  const drawRes = await session.call('draw');
  const rgba = await session.pixels();
  const st = await session.call('state');
  const vis = await session.call('roomVisibility');
  const equip = await inspectEquipment(session);
  const fpath = path.join(outDir, `${tag}-${name}.png`);
  writePng(fpath, rgba);
  const bytes = fs.statSync(fpath).size;
  const sha256 = sha256File(fpath);
  return {
    name,
    file: path.basename(fpath),
    tick: st.tick,
    simTimeS: Number((st.tick / 60).toFixed(4)),
    walkerPos: [
      Number(st.walker.x.toFixed(4)),
      Number(st.walker.y.toFixed(4)),
      Number(st.walker.z.toFixed(4)),
    ],
    eyeY: Number(st.walker.eyeY.toFixed(4)),
    yaw: Number(st.walker.yaw.toFixed(4)),
    areaId: st.areaId,
    escapeActive: Boolean(st.mechanisms?.escapeActive),
    doorOpenProgress: Number((st.mechanisms?.pillarsFarDoorOpenProgress ?? 0).toFixed(4)),
    drawCalls: drawRes?.drawCalls ?? null,
    roomVisibility: vis,
    equipment: equip,
    bytes,
    sha256,
  };
}

const views = {};
const allConsoleLines = [];

// Pass 1: Continuous WalkSimulation player views (inward + escape lookback), strictly ONE render process
{
  const session = await openSession({ scene: 'blockout', width: WIDTH, height: HEIGHT, tier: 'rough' });
  try {
    await session.call('setHandsMounted', true, 0);

    // 1. Inward walk near entrance of Area 4 (z <= -33.5, center aisle, carried torch in other_hand)
    await advanceUntil(session, (st) => st.walker.z <= -33.5 && Math.abs(st.walker.x) < 2.0 && !st.mechanisms.escapeActive, 14000, 60);
    views['inward-walk-near'] = await captureView(session, 'inward-walk-near');

    // 2. Inward walk mid-hall (z <= -40.5, center aisle walking past nearest painted columns & oil troughs)
    await advanceUntil(session, (st) => st.walker.z <= -40.5 && Math.abs(st.walker.x) < 2.2 && !st.mechanisms.escapeActive, 8000, 30);
    views['inward-walk-mid'] = await captureView(session, 'inward-walk-mid');

    // 3. Real escape-start looking back into Hall of Pillars from Bridge doorway (z >= -57.0)
    await advanceUntil(session, (st) => st.mechanisms.escapeActive && st.walker.z >= -57.0, 20000, 60);
    views['escape-start'] = await captureView(session, 'escape-start');

    // 4. Real escape lookback inside Area 4 colonnade (z >= -50.5, looking back toward entrance)
    await advanceUntil(session, (st) => st.mechanisms.escapeActive && st.walker.z >= -50.5, 2000, 5);
    views['escape-hall-lookback'] = await captureView(session, 'escape-hall-lookback');

    allConsoleLines.push(...(session.consoleLines || []));
  } finally {
    await session.close();
  }
}

// Pass 2 (sequential, still strictly ONE render process at a time): Matched S04-like film view
// Captured at tick ~8760 (troughs lit, sunlight shaft active, far sun-disc door intact, no escape sandstorm)
{
  const session = await openSession({ scene: 'blockout', width: WIDTH, height: HEIGHT, tier: 'rough' });
  try {
    await advanceUntil(session, (st) => st.walker.z <= -33.5 && !st.mechanisms.escapeActive, 14000, 60);
    await session.call('setHandsMounted', false, 0);
    await session.call('setCamera', [0, -1.65, -28.8], [0, -0.95, -53.0], 50);
    views['s04-film-matched'] = await captureView(session, 's04-film-matched');
    allConsoleLines.push(...(session.consoleLines || []));
  } finally {
    await session.close();
  }
}

const errors = allConsoleLines.filter((l) => /error|exception|uncaught|failed/i.test(String(l)));
const outJson = { tag, resolution: `${WIDTH}x${HEIGHT}`, tier: 'rough', views, consoleLines: allConsoleLines, errors };
fs.writeFileSync(path.join(outDir, `${tag}-metrics.json`), JSON.stringify(outJson, null, 2) + '\n');

console.log(JSON.stringify({
  tag,
  views: Object.fromEntries(Object.entries(views).map(([k, v]) => [k, {
    tick: v.tick,
    pos: v.walkerPos,
    drawCalls: v.drawCalls,
    torchLoc: v.equipment.toolsInventory.torch?.location,
    torchHolderId: v.equipment.toolsInventory.torchHolderId,
    torchDistM: v.equipment.torchDistToWalkerM,
    sha256: v.sha256.slice(0, 12),
  }])),
  errors: errors.length,
}, null, 2));

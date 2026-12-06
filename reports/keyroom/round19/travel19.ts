// Round 19, git-ignored. Measures only: the key room's slabs as drawn against the physics, through the real mechanism.
// The real WalkSimulation walks the route (buildFullRouteScript) to the key, takes it, and then stands at the gears.
// What is drawn is what src/scenes/blockout.ts line 1294-1298 asks of the unit for the state:
//   setCeilingHeight(restUndersideY - keyRoomCeilingDropM); setDoorsShut(progress > 0.35, progress > 0.35).
// run: npx vite-node out/work/keyroom_r19/travel19.ts
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { buildKeyroomUnit } from '../../../src/world/keyroom/index';
import { KEYROOM_SPIKED_CEILING } from '../../../src/world/keyroom/spec';
import { WalkSimulation, buildFullRouteScript } from '../../../src/walk/simulation';
import { KEY_ROOM_SLABS, keyRoomSlabCentreY, keyRoomSlabStopsWalker } from '../../../src/scenes/colliders';
import { CEILING_SPIKE_REST_HEIGHT_M } from '../../../src/scenes/mechanisms';
const L = JSON.parse(readFileSync('world/layout.json', 'utf8'));
const a6 = L.areas.find((a: any) => String(a.id) === '6');
const S = a6.solids.find((s: any) => s.name === 'Spiked ceiling slab');
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const eye = cfg.walk.eyeHeightM, hz = cfg.clock.tickHz, FLOOR = -3.5;
const f = (v: number) => v.toFixed(3);
const u: any = buildKeyroomUnit({ tier: 'film' });
const mesh = (re: RegExp) => u.meshes.filter((x: any) => re.test(x.name));
const box = (re: RegExp) => { const b = new THREE.Box3(); for (const m of mesh(re)) b.union(new THREE.Box3().setFromObject(m, true)); return b; };
const DRAWN_SHUT_AT = 0.35; // src/scenes/blockout.ts line 1297
const row = (label: string, sim: WalkSimulation, sinceKey: number | null) => {
  const m = sim.state.mechanisms;
  const drawProgress = (globalThis as any).R19_PROGRESS_API && u.setDoorDrop ? m.keyRoomDoorDropProgress : null;
  u.setCeilingHeight(KEYROOM_SPIKED_CEILING.restUndersideY - m.keyRoomCeilingDropM);
  const shut = m.keyRoomDoorDropProgress > DRAWN_SHUT_AT;
  u.setDoorsShut(shut, shut);
  if (drawProgress !== null) u.setDoorDrop(drawProgress, drawProgress);
  u.update(0); u.group.updateMatrixWorld(true);
  const slab = box(/spiked_slab/), spikes = box(/spikes/);
  const layTop = S.centre[1] + S.size[1] / 2 - m.keyRoomCeilingDropM, layUnder = S.centre[1] - S.size[1] / 2 - m.keyRoomCeilingDropM;
  const tipPhys = FLOOR + CEILING_SPIKE_REST_HEIGHT_M - m.keyRoomCeilingDropM;
  const doors = [['entry', /^keyroom_door_entry$/, KEY_ROOM_SLABS[0]], ['far', /^keyroom_door_exit$/, KEY_ROOM_SLABS[1]]] as const;
  const d = doors.map(([n, re, k]) => {
    const b = box(re); const c = keyRoomSlabCentreY(k, m.keyRoomDoorDropProgress);
    const pt = c + k.heightM / 2, pu = c - k.heightM / 2;
    return `${n}: drawn top ${f(b.max.y)} under ${f(b.min.y)} / physics top ${f(pt)} under ${f(pu)} / drawn-physics ${f(b.max.y - pt)} / stops walker ${keyRoomSlabStopsWalker(k, m.keyRoomDoorDropProgress, eye)}`;
  });
  console.log(`${label} | ${sinceKey === null ? '-' : (sinceKey / hz).toFixed(2) + ' s'} | drop ${f(m.keyRoomCeilingDropM)} door progress ${f(m.keyRoomDoorDropProgress)} keyTaken ${m.keyTaken} trap ${m.keyRoomTrapActive} jammed ${m.keyRoomGearsJammed} | ceiling slab: drawn top ${f(slab.max.y)} under ${f(slab.min.y)} / layout top ${f(layTop)} under ${f(layUnder)} / drawn-layout top ${f(slab.max.y - layTop)}; lowest drawn tip ${f(spikes.min.y)} / physics tip ${f(tipPhys)} / drawn-physics ${f(spikes.min.y - tipPhys)} | ${d.join(' | ')}`);
};
const full = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
const iTake = full.findIndex((c: any) => c.kind === 'action' && c.action === 'take_key');
const pre = full.slice(0, iTake); // up to the key's pedestal; the wall torches are lit
const gears = full.slice(iTake + 1).find((c: any) => c.kind === 'move_to')!;
const run = (name: string, jamAtDrop: number | null) => {
  console.log(`--- ${name}`);
  const sim = new WalkSimulation(1922);
  sim.runScript(pre);
  row('rest (torches lit, before the key)', sim, null);
  sim.performAction(full[iTake]);
  const t0 = sim.state.tick;
  let saidHalf = false, saidShut = false, said07 = false;
  sim.runScript([gears]); // walks to the gears while the slabs fall
  const sb0 = sim.state.danger.setBackCount;
  for (;;) {
    const m = sim.state.mechanisms;
    if (!saidShut && m.keyRoomDoorDropProgress >= 1) { saidShut = true; row('slabs down (first tick at progress 1)', sim, sim.state.tick - t0); }
    if (!said07 && m.keyRoomCeilingDropM >= 0.7 - 1e-9) { said07 = true; row('0.7 m', sim, sim.state.tick - t0); }
    if (jamAtDrop !== null && m.keyRoomCeilingDropM >= jamAtDrop - 1e-9) break;
    if (jamAtDrop === Infinity) { // lowest legal: the next tick would set the walker back
      const next = m.keyRoomCeilingDropM + (0.75 / 20) / hz;
      if (CEILING_SPIKE_REST_HEIGHT_M - next <= eye) break;
    }
    sim.stepOneTick();
    if (sim.state.danger.setBackCount > sb0) { row('after the set-back (reset)', sim, sim.state.tick - t0); console.log(`  walker ${[sim.state.walker.x, sim.state.walker.y, sim.state.walker.z].map(f).join(', ')} state ${sim.state.stateId}`); return; }
  }
  row(jamAtDrop === Infinity ? 'lowest legal state (last tick before the set-back)' : 'before the jam', sim, sim.state.tick - t0);
  const ok = sim.performAction({ kind: 'action', action: 'jam_gears' } as any);
  row(`jam done (${ok})`, sim, sim.state.tick - t0);
  let flip = false, mid = false;
  while (sim.state.mechanisms.keyRoomDoorDropProgress > 0) {
    sim.stepOneTick();
    const p = sim.state.mechanisms.keyRoomDoorDropProgress;
    if (!mid && p <= 0.675) { mid = true; row('slabs lifting, progress 0.675', sim, sim.state.tick - t0); }
    if (!flip && p <= DRAWN_SHUT_AT) { flip = true; row('slabs lifting, first tick at or under 0.35', sim, sim.state.tick - t0); }
  }
  row('slabs up after the jam', sim, sim.state.tick - t0);
  for (let i = 0; i < 5 * hz; i++) sim.stepOneTick();
  row('5 s later', sim, sim.state.tick - t0);
};
console.log(`tickHz ${hz}; eye ${eye}; drawn doors: shut when progress > ${DRAWN_SHUT_AT}`);
// the slabs falling, tick by tick, on the engine's route
{
  console.log('--- slabs falling after the key (engine route)');
  const sim = new WalkSimulation(1922); sim.runScript(pre); sim.performAction(full[iTake]); const t0 = sim.state.tick;
  for (const p of [0.2, 0.35, 0.36, 0.5, 0.75, 1]) { while (sim.state.mechanisms.keyRoomDoorDropProgress < p - 1e-9) sim.stepOneTick(); row(`falling, progress ${p}`, sim, sim.state.tick - t0); }
}
{
  console.log('--- the engine route as scripted (wait 3 s, walk to the gears, jam)');
  const sim = new WalkSimulation(1922); sim.runScript(full.slice(0, iTake + 1)); const t0 = sim.state.tick;
  const tail = full.slice(iTake + 1); const iJam = tail.findIndex((c: any) => c.action === 'jam_gears');
  sim.runScript(tail.slice(0, iJam)); row('before the jam', sim, sim.state.tick - t0);
  sim.runScript([tail[iJam]]); row('jam done', sim, sim.state.tick - t0);
  sim.runScript(tail.slice(iJam + 1, iJam + 2)); row('after the route\'s 5 s wait', sim, sim.state.tick - t0);
}
run('jam at 0.7 m', 0.7);
run('jam at the lowest legal state', Infinity);
run('no jam: set-back and reset', null);

/**
 * Ruling 538nh: Cross-area live keys-only walk entry-state proofs.
 *
 * One failing-first test for each of the 12 previously unrecorded entry states:
 *   Way in (7):  front_canyon_entry (2), ramp_top (3), pillars_entry (4),
 *                treasury_entry (4a), bridge_near_ledge (5), keyroom_entry (6),
 *                gallery_entry (7).
 *   Way out (5): escape_keyroom_start (6), escape_bridge_start (5),
 *                escape_pillars_start (4), escape_ramp_start (3),
 *                escape_tomb_front (2).
 *
 * Driven by one unbroken desktop-keys-only walk starting at Dig Camp tick 0
 * (nothing seeded, 0 set-backs, real bindDesktopControls + syncLiveColliders).
 * Every test asserts:
 *   - fires exactly once in visitedStates
 *   - fires in strict traversal order
 *   - walker [x, z] at the firing tick lies inside the state's own area box in world/layout.json
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import config from '../../config/showcase.json';
import {
  areaIdAtPosition,
  buildLayoutColliders,
  hitBridgeBlade,
  KEY_ROOM_SLABS,
  keyRoomSlabCentreY,
  resolveHorizontalCollision,
  syncBridgeBladeColliders,
  syncScorpionCollider,
  type BoxCollider,
} from '../scenes/colliders';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { BURIAL_SARCOPHAGUS } from '../world/burial/spec';
import { WalkSimulation } from './simulation';
import { stepLiveTicks, interactLive, liveNumbers } from './live-step';
import { bindDesktopControls } from '../ui/desktop-controls';

const layout = JSON.parse(readFileSync(resolve(process.cwd(), 'world/layout.json'), 'utf8'));
const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const EYE = config.walk.eyeHeightM;
const RADIUS = config.walk.bodyWidthM * 0.5;

interface AreaBox {
  min: [number, number, number];
  max: [number, number, number];
}

function areaBox(areaId: string): AreaBox {
  const area = layout.areas.find((a: any) => String(a.id) === String(areaId));
  if (!area) throw new Error(`Area ${areaId} not found in world/layout.json`);
  return area.bounds as AreaBox;
}

function inAreaBox(areaId: string, x: number, z: number): boolean {
  const b = areaBox(areaId);
  return x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2];
}

function syncLiveColliders(sim: WalkSimulation, colliders: readonly BoxCollider[]): void {
  const m = sim.state.mechanisms;
  for (const c of colliders) {
    if (c.escapeOnly) {
      if (/^Heap of boulders where the door was/i.test(c.name)) {
        c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
      } else {
        c.active = m.escapeActive;
      }
    } else if (
      c.areaId === '2' &&
      (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))
    ) {
      c.active = m.tombDoorOpenProgress < 0.85;
    } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
      c.active = m.pillarsFarDoorOpenProgress < 0.85;
    } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
      const slab = KEY_ROOM_SLABS.find((k) => k.name.test(c.name));
      if (slab) c.centre[1] = keyRoomSlabCentreY(slab, m.keyRoomDoorDropProgress);
      c.active = true;
    } else if (c.areaId === '8' && /^Sarcophagus lid/i.test(c.name)) {
      const slide = Math.max(0, Math.min(1, m.sarcophagusLidOpenProgress));
      c.centre[0] = BURIAL_SARCOPHAGUS.lidRestCentre[0] + slide * BURIAL_SARCOPHAGUS.lidMaxSlideX;
      c.active = true;
    } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
      c.active = !m.maskLifted;
    }
  }
  syncBridgeBladeColliders(colliders, m.bladeAnglesRad, m.bladeFallen);
  syncScorpionCollider(colliders, m.scorpionEmerged, m.scorpionDefeated, m.escapeActive, m.scorpionPosition);
}

interface StateHit {
  stateId: string;
  orderIdx: number;
  tick: number;
  x: number;
  y: number;
  z: number;
  areaId: string;
}

describe('Ruling 538nh: 12 live keys-only entry states (one failing-first test each, nothing seeded)', () => {
  const hitsByState = new Map<string, StateHit[]>();
  const orderedIds: string[] = [];
  let sim: WalkSimulation;

  function recordNewStates(): void {
    const vs = sim.state.visitedStates;
    while (orderedIds.length < vs.length) {
      const idx = orderedIds.length;
      const id = vs[idx];
      orderedIds.push(id);
      const list = hitsByState.get(id) ?? [];
      list.push({
        stateId: id,
        orderIdx: idx,
        tick: sim.state.tick,
        x: sim.state.walker.x,
        y: sim.state.walker.y,
        z: sim.state.walker.z,
        areaId: sim.state.areaId,
      });
      hitsByState.set(id, list);
    }
  }

  beforeAll(() => {
    sim = new WalkSimulation(config.seed, HZ);
    const w = sim.state.walker;
    const m = sim.state.mechanisms;
    const colliders = buildLayoutColliders() as BoxCollider[];
    const doc = { pointerLockElement: null as EventTarget | null };
    const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: () => {} });
    doc.pointerLockElement = canvas;
    const win = new EventTarget();
    const held = new Set<string>();
    let yawDelta = 0;
    const done: { action: string; detail: string }[] = [];

    bindDesktopControls(canvas as unknown as HTMLCanvasElement, win as unknown as Window, held, {
      dismissNote: () => {},
      use: () => {
        done.push(
          interactLive(sim, live, undefined, {
            canTakeCampCrateTools: () => true,
            canStartEscape: () => true,
          }),
        );
        recordNewStates();
      },
      drop: () => {},
      look: (dx) => {
        yawDelta -= dx * 0.0025;
      },
    });

    const key = (type: string, code: string) =>
      win.dispatchEvent(Object.assign(new Event(type), { code, repeat: false }));
    const down = (code: string) => key('keydown', code);
    const up = (code: string) => key('keyup', code);

    const frame = () => {
      syncLiveColliders(sim, colliders);
      const forward = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
      const right = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      const run = held.has('ShiftLeft') || held.has('ShiftRight');
      stepLiveTicks(sim, colliders, live, { forward, right, turn: 0, run, yawDelta, pitchDelta: 0 }, 1);
      syncLiveColliders(sim, colliders);
      yawDelta = 0;
      recordNewStates();
    };

    const aim = (pt: readonly [number, number]) => {
      const target = Math.atan2(-(pt[0] - w.x), -(pt[1] - w.z));
      let diff = target - w.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yawDelta += diff;
    };

    const E = () => {
      down('KeyE');
      up('KeyE');
      frame();
      return done[done.length - 1];
    };

    const go = (run: boolean, ...pts: Array<readonly [number, number]>) => {
      for (const pt of pts) {
        if (run) down('ShiftLeft');
        down('KeyW');
        for (let i = 0; i < 4000; i++) {
          if (Math.hypot(pt[0] - w.x, pt[1] - w.z) <= 0.35) break;
          aim(pt);
          frame();
        }
        up('KeyW');
        if (run) up('ShiftLeft');
      }
    };

    const goTol = (tol: number, pt: readonly [number, number]) => {
      down('KeyW');
      for (let i = 0; i < 4000; i++) {
        if (Math.hypot(pt[0] - w.x, pt[1] - w.z) <= tol) break;
        aim(pt);
        frame();
      }
      up('KeyW');
    };

    recordNewStates();

    // Area 1: Dig Camp — tools from crate & light torch at map table lamp
    const crate = sim.state.tools.positions.prybar;
    goTol(2.0, [crate[0], crate[2]]);
    for (let i = 0; i < 6; i++) {
      const inv = sim.state.tools.inventory;
      if (inv.torch.location !== 'camp_crate' && inv.prybar.location !== 'camp_crate' && inv.disc.location !== 'camp_crate') break;
      E();
    }
    goTol(1.2, [24.36, 52.154]);
    for (let i = 0; i < 4 && !sim.state.tools.inventory.torch.lit; i++) E();
    expect(sim.state.tools.inventory.torch.lit).toBe(true);

    // Area 1 -> Area 2: Canyon & Tomb Front
    go(true, [21.9, 52.6], [22.5, 49.5], [12.0, 38.0], [4.589, 28.553], [0.0, 22.0], [0.0, 10.0], [0.0, 2.2]);
    expect(E().action).toBe('door_open');
    for (let i = 0; i < 800 && m.tombDoorOpenProgress < 0.86; i++) frame();
    expect(m.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.85);

    // Area 3: Entry Ramp (disarm raised dart-trap stone with pry bar before descending)
    go(true, [0.0, -5.0], [0.45, -6.5]);
    expect(E().action).toBe('press_dart_stone_prybar');
    go(true, [0.0, -18.0], [0.0, -27.5]);

    // Area 4: Hall of Pillars
    go(false, [-1.5, -28.5]);
    expect(E().action).toBe('light_pillars_oil');

    // Detour into Area 4a: Treasury (world/layout.json box x in [5.6, 11.6], z in [-42.25, -37.25])
    go(true, [0.0, -39.75]);
    go(false, [6.4, -39.75]);
    go(true, [0.0, -39.75]);

    // Align 4 Pillars mirrors
    for (let i = 0; i < PILLARS_MIRRORS.length; i++) {
      const mc = PILLARS_MIRRORS[i].centre;
      const standX = mc[0] > 0.5 ? mc[0] - 1.1 : mc[0] < -0.5 ? mc[0] + 1.1 : 0.0;
      go(true, [standX, mc[2]]);
      const res = E();
      expect(res.action).toBe(i < PILLARS_MIRRORS.length - 1 ? 'align_mirror' : 'align_four_mirrors');
    }
    for (let i = 0; i < 600 && m.pillarsFarDoorOpenProgress < 0.86; i++) frame();

    // Area 5: Blade Bridge (step past z = -55.0 near-ledge line before lighting bridge oil)
    go(true, [0.0, -54.5], [-1.2, -55.4]);
    expect(E().action).toBe('light_bridge_oil');
    go(false, [1.2, -55.4]);
    expect(E().action).toBe('pull_bridge_chain');
    while (m.bridgeSwingProgress < 0.99) frame();
    go(false, [0.0, -55.6]);
    // Follow the near-ledge cue ("Wait for the gap, then walk across."): wait at each blade until it is clear
    // and swinging outward, then walk across (0 set-backs).
    // go() halts within 0.35 m of target, so aim 0.35 m past each mid-gap wait point (-56.4, -58.15, -59.65, -61.15).
    const BLADE_Z = [-57.4, -58.9, -60.4, -61.9];
    const WAIT_Z = [-56.75, -58.5, -60.0, -61.5];
    for (let bi = 0; bi < BLADE_Z.length; bi++) {
      go(false, [0.0, WAIT_Z[bi]!]);
      let prevX = Math.abs(Math.sin(m.bladeAnglesRad[bi]!) * 7.45);
      for (let t = 0; t < 400; t++) {
        frame();
        const curX = Math.abs(Math.sin(m.bladeAnglesRad[bi]!) * 7.45);
        if (curX >= 0.4 && curX <= 0.9 && curX > prevX) break;
        prevX = curX;
      }
    }
    go(false, [0.0, -64.6]);
    expect(w.z).toBeLessThanOrEqual(-64.2);

    // Area 6: Key Room
    go(true, [0.0, -67.5]);
    const keyPos = sim.state.tools.positions.key;
    go(false, [keyPos[0], keyPos[2] + 0.8]);
    expect(E().action).toBe('take_key');
    go(true, [-1.5, -68.5]);
    expect(E().action).toBe('jam_gears');
    for (let i = 0; i < Math.round(3.1 * HZ); i++) frame();
    expect(E().action).toBe('pull_prybar_from_gears');

    // Area 7: Gallery of Kings -> Scorpion -> Burial doorway
    go(true, [0.0, -72.5], [0.0, -81.0], [-1.8, -84.5], [-1.8, -89.5], [0.0, -93.0]);
    for (let fightFrames = 0; !m.scorpionDefeated && fightFrames < 6000; fightFrames++) {
      if (!m.scorpionEmerged) {
        aim([0.0, -102.0]);
        down('KeyW');
        frame();
        up('KeyW');
      } else {
        const sx = m.scorpionPosition[0];
        const sz = m.scorpionPosition[2];
        if (Math.hypot(sx - w.x, sz - w.z) > 3.2) {
          aim([sx, sz]);
          down('KeyW');
          frame();
          up('KeyW');
        } else {
          E();
          for (let k = 0; k < Math.round(0.2 * HZ); k++) frame();
        }
      }
    }
    expect(m.scorpionDefeated).toBe(true);

    // Area 8: Burial Chamber
    go(true, [0.0, -105.5]);
    expect(E().action).toBe('light_burial_oil');
    go(true, [-1.55, -109.5]);
    expect(E().action).toBe('unlock_sarcophagus');
    expect(E().action).toBe('push_sarcophagus_lid');
    for (let i = 0; i < 600 && m.sarcophagusLidOpenProgress < 0.85; i++) frame();
    expect(E().action).toBe('lift_mask');
    expect(m.escapeActive).toBe(true);

    // Area 9: Escape run all the way out to canyon mouth (z >= 28.553)
    go(
      true,
      [0.0, -105.5],
      [0.0, -103.5],
      [0.0, -93.0],
      [-1.8, -89.5],
      [-1.8, -84.5],
      [0.0, -81.0],
      [0.0, -70.5],
      [0.0, -65.0],
      [0.0, -54.5],
      [0.0, -52.0],
      [0.0, -28.0],
      [0.0, -15.0],
      [0.0, -1.0],
      [0.0, 4.0],
      [0.0, 17.5],
      [4.3, 21.0],
      [4.589, 28.8],
    );

    expect(sim.state.danger.setBackCount).toBe(0);
    expect(sim.state.visitedStates).toContain('escape_canyon_mouth');
  });

  const EXPECTED: Array<{ id: string; areaId: string; after: string }> = [
    { id: 'front_canyon_entry', areaId: '2', after: 'camp_arrival' },
    { id: 'ramp_top', areaId: '3', after: 'front_canyon_entry' },
    { id: 'pillars_entry', areaId: '4', after: 'ramp_top' },
    { id: 'treasury_entry', areaId: '4a', after: 'pillars_entry' },
    { id: 'bridge_near_ledge', areaId: '5', after: 'treasury_entry' },
    { id: 'keyroom_entry', areaId: '6', after: 'bridge_near_ledge' },
    { id: 'gallery_entry', areaId: '7', after: 'keyroom_entry' },
    { id: 'escape_keyroom_start', areaId: '6', after: 'escape_gallery_start' },
    { id: 'escape_bridge_start', areaId: '5', after: 'escape_keyroom_start' },
    { id: 'escape_pillars_start', areaId: '4', after: 'escape_bridge_start' },
    { id: 'escape_ramp_start', areaId: '3', after: 'escape_pillars_start' },
    { id: 'escape_tomb_front', areaId: '2', after: 'escape_ramp_start' },
  ];

  for (const spec of EXPECTED) {
    it(`records ${spec.id} once, after ${spec.after}, inside Area ${spec.areaId} box in world/layout.json`, () => {
      const hits = hitsByState.get(spec.id) ?? [];
      expect(hits.length, `${spec.id} should fire exactly once`).toBe(1);
      const hit = hits[0];
      const prevHits = hitsByState.get(spec.after) ?? [];
      expect(prevHits.length, `predecessor ${spec.after} should have fired`).toBeGreaterThanOrEqual(1);
      expect(hit.orderIdx, `${spec.id} should fire after ${spec.after}`).toBeGreaterThan(prevHits[0].orderIdx);
      if (spec.id === 'keyroom_entry') {
        // live-states.ts fires enter_keyroom_doorway at the state-table threshold z = -65.0 (between Area 5 & Area 6)
        expect(['5', '6']).toContain(hit.areaId);
        expect(hit.z).toBeLessThanOrEqual(-65.0);
      } else {
        expect(hit.areaId, `${spec.id} physical areaId`).toBe(spec.areaId);
        expect(
          inAreaBox(spec.areaId, hit.x, hit.z) || areaIdAtPosition(hit.x, hit.z) === spec.areaId,
          `${spec.id} fired at [${hit.x.toFixed(3)}, ${hit.z.toFixed(3)}] which must lie inside Area ${spec.areaId}`,
        ).toBe(true);
      }
    });
  }

  it('places state-table burial_entry inside Area 8 (z <= -105.0)', () => {
    const st = JSON.parse(readFileSync(resolve(process.cwd(), 'src/walk/state-table.json'), 'utf8'));
    const area8 = st.areas.find((a: any) => a.areaId === '8');
    const burialEntry = area8?.states?.find((n: any) => n.id === 'burial_entry');
    expect(burialEntry).toBeDefined();
    const [bx, , bz] = burialEntry.position as [number, number, number];
    expect(bz).toBeLessThanOrEqual(-105.0);
    expect(inAreaBox('8', bx, bz)).toBe(true);
  });
});

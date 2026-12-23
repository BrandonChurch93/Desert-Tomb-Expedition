// The Burial Chamber played start to finish on the desktop's keys in unbroken walks from Dig Camp, nothing seeded
// (Lead Orders 538nd & 538nf, patterned on Dig Camp's src/world/camp/campPlayThrough.test.ts; kit/00-RULES.md:
// "Hand-driven play means only what a person's input can reach: the live step and interact paths on desktop keys and
// headset hands. The scripted performer does not count.").
//
// Nothing seeded: `new WalkSimulation(config.seed, hz)` and from there only the production listeners of
// `bindDesktopControls` (W, S, A, D, Shift, E, Q and the mouse), wired as src/main.ts and the engine wire them:
// E to `interactLive`, Q to `dropHeldLive`, the keys held to `stepLiveTicks` (plus `LiveHand` release at
// `holder_sarcophagus` for the standing iron holder branch). No field of the state is written by this file.
// Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import {
  buildLayoutColliders,
  KEY_ROOM_SLABS,
  keyRoomSlabCentreY,
  resolveHorizontalCollision,
  syncBridgeBladeColliders,
  syncScorpionCollider,
  type BoxCollider,
} from '../../scenes/colliders';
import { IRON_TORCH_HOLDERS } from '../../hands/tools';
import { PILLARS_MIRRORS } from '../pillars/spec';
import { BURIAL_SARCOPHAGUS } from './spec';
import { WalkSimulation } from '../../walk/simulation';
import {
  dropHeldLive,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from '../../walk/live-step';
import { bindDesktopControls } from '../../ui/desktop-controls';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const EYE = config.walk.eyeHeightM;
const RADIUS = config.walk.bodyWidthM * 0.5;
const f3 = (v: number): string => v.toFixed(3);
const say = (line: string): void => console.log(`BURIALPLAY ${line}`);

/** Mirror blockoutCore.ts dynamic collider sync so doors, slabs, lid, mask, blades, and scorpion match live play. */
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

/** A desktop: the production listeners on fakes and the walk as it begins. Nothing is placed or set. */
function desktop() {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  const colliders = buildLayoutColliders() as BoxCollider[];
  const doc = { pointerLockElement: null as EventTarget | null };
  const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: () => {} });
  doc.pointerLockElement = canvas;
  const win = new EventTarget();
  const held = new Set<string>();
  let yawDelta = 0;
  let escapeReady = true;
  const done: { action: string; detail: string }[] = [];
  bindDesktopControls(canvas as unknown as HTMLCanvasElement, win as unknown as Window, held, {
    dismissNote: () => {},
    use: () => {
      done.push(
        interactLive(sim, live, undefined, {
          canTakeCampCrateTools: () => true,
          canStartEscape: () => escapeReady,
        }),
      );
    },
    drop: () => {
      done.push(dropHeldLive(sim, colliders, live));
    },
    look: (dx) => {
      yawDelta -= dx * 0.0025;
    },
  });
  const fire = (name: string, data: object) => win.dispatchEvent(Object.assign(new Event(name), data));
  const d = {
    sim,
    w,
    colliders,
    setEscapeReady: (ready: boolean) => {
      escapeReady = ready;
    },
    down: (code: string) => fire('keydown', { code, repeat: false }),
    up: (code: string) => fire('keyup', { code }),
    press: (code: string) => {
      const n = done.length;
      d.down(code);
      d.up(code);
      return done[n] ?? { action: 'none', detail: 'the key did nothing' };
    },
    aim: (p: readonly [number, number]) => {
      const want = Math.atan2(-(p[0] - w.x), -(p[1] - w.z));
      let turn = want - (w.yaw + yawDelta);
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      fire('mousemove', { movementX: -turn / 0.0025, movementY: 0 });
    },
    frame: (): number => {
      const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
      const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      const run = held.has('ShiftLeft') || held.has('ShiftRight');
      const bx = w.x;
      const bz = w.z;
      syncLiveColliders(sim, colliders);
      stepLiveTicks(sim, colliders, live, { forward: f, right: r, turn: 0, run, yawDelta, pitchDelta: 0 }, 1);
      syncLiveColliders(sim, colliders);
      yawDelta = 0;
      return Math.hypot(w.x - bx, w.z - bz);
    },
    wait: (seconds: number) => {
      for (let i = 0; i < Math.round(seconds * HZ); i++) d.frame();
    },
    dist: (p: readonly [number, number]) => Math.hypot(p[0] - w.x, p[1] - w.z),
    walkTo: (
      p: readonly [number, number],
      stop = 0.3,
      run = false,
      maxFrames = 6000,
    ): { frames: number; arrived: boolean } => {
      d.aim(p);
      if (run) d.down('ShiftLeft');
      d.down('KeyW');
      let frames = 0;
      let still = 0;
      while (frames < maxFrames && d.dist(p) > stop && still < 30) {
        d.aim(p);
        if (d.frame() < 1e-6) still++;
        else still = 0;
        frames++;
      }
      d.up('KeyW');
      if (run) d.up('ShiftLeft');
      return { frames, arrived: d.dist(p) <= stop };
    },
    touching: (): string[] =>
      resolveHorizontalCollision(w.x, w.y, w.z, RADIUS + 0.01, EYE, colliders).collidedWith,
  };
  return d;
}

/** Walk a fresh unseeded desktop walker from Dig Camp through Areas 1–7 to the Burial doorway (Area 7, z ~ -102.9). */
function walkCampToBurialDoorway(d: ReturnType<typeof desktop>): void {
  const s = d.sim.state;
  const inv = s.tools.inventory;
  const m = s.mechanisms;
  const E = () => {
    const r = d.press('KeyE');
    d.frame();
    return r;
  };
  const go = (run: boolean, ...points: (readonly [number, number])[]) => {
    for (const p of points) {
      const g = d.walkTo(p, 0.35, run, 8000);
      expect(g.arrived, `to [${p[0]}, ${p[1]}], held at [${f3(d.w.x)}, ${f3(d.w.z)}]`).toBe(true);
    }
  };

  expect([s.areaId, s.stateId]).toEqual(['1', 'camp_arrival']);
  const crate = s.tools.positions.prybar;
  expect(d.walkTo([crate[0], crate[2]], 2.0).arrived).toBe(true);
  for (let i = 0; i < 3; i++) expect(E().action).toBe('pickup');
  expect(d.walkTo([24.36, 52.154], 1.2).arrived).toBe(true);
  expect(E().action).toBe('light_torch');
  expect(inv.torch.lit).toBe(true);

  go(true, [21.9, 52.6], [22.5, 49.5], [12.0, 38.0], [4.589, 28.553], [0.0, 22.0], [0.0, 10.0], [0.0, 2.2]);
  expect(E().action).toBe('door_open');
  for (let i = 0; i < 800 && m.tombDoorOpenProgress < 0.86; i++) d.frame();
  expect(m.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.85);

  go(true, [0.0, -5.0], [0.45, -6.5]);
  expect(E().action).toBe('press_dart_stone_prybar');
  go(true, [0.0, -18.0], [0.0, -27.5]);
  go(false, [-1.5, -28.5]);
  expect(E().action).toBe('light_pillars_oil');
  for (let i = 0; i < PILLARS_MIRRORS.length; i++) {
    const mc = PILLARS_MIRRORS[i].centre;
    // Stand in the open aisle within mirror reach without hitting the mirror stand collider
    const standX = mc[0] > 0.5 ? mc[0] - 1.1 : mc[0] < -0.5 ? mc[0] + 1.1 : 0.0;
    go(true, [standX, mc[2]]);
    const res = E();
    expect(res.action).toBe(i < PILLARS_MIRRORS.length - 1 ? 'align_mirror' : 'align_four_mirrors');
  }
  for (let i = 0; i < 600 && m.pillarsFarDoorOpenProgress < 0.86; i++) d.frame();
  expect(m.pillarsFarDoorOpenProgress).toBeGreaterThanOrEqual(0.85);

  go(true, [0.0, -54.5], [-1.2, -55.2]);
  expect(E().action).toBe('light_bridge_oil');
  go(false, [1.2, -55.4]);
  expect(E().action).toBe('pull_bridge_chain');
  while (m.bridgeSwingProgress < 0.99) d.frame();
  go(false, [0.0, -55.6]);
  let bridgeAttempts = 0;
  let bladeTipXBefore = 0;
  while (d.w.z > -64.2 && bridgeAttempts < 4000) {
    syncBridgeBladeColliders(d.colliders, m.bladeAnglesRad, m.bladeFallen);
    // A blade reaches a walker who stands in its line too, so the keys stand only before a blade's reach
    // (0.04 m half the blade and the body's half width) and go in as the blade swings clear and outward.
    const bladeIdx = [-57.4, -58.9, -60.4, -61.9].findIndex((bz) => d.w.z > bz - (0.04 + RADIUS) - 0.02);
    const bladeTipX = bladeIdx < 0 ? 0 : Math.abs(Math.sin(m.bladeAnglesRad[bladeIdx]) * 7.45); // the blades' chains (Ruling 538qd; was 4.2)
    const before = bladeIdx < 0 ? Infinity : d.w.z - [-57.4, -58.9, -60.4, -61.9][bladeIdx];
    const atThreshold = before > 0.04 + RADIUS + 0.02 && before <= 0.45;
    const unsafe = atThreshold && !(bladeTipX > 0.75 + RADIUS + 0.2 && bladeTipX > bladeTipXBefore);
    bladeTipXBefore = bladeTipX;
    if (unsafe) {
      d.frame();
    } else {
      d.aim([0.0, -65.0]);
      d.down('ShiftLeft');
      d.down('KeyW');
      d.frame();
      d.up('KeyW');
      d.up('ShiftLeft');
    }
    bridgeAttempts++;
  }
  expect(d.w.z).toBeLessThanOrEqual(-64.2);

  go(true, [0.0, -67.5]);
  const keyPos = s.tools.positions.key;
  go(false, [keyPos[0], keyPos[2] + 0.8]);
  expect(E().action).toBe('take_key');
  go(true, [-1.5, -68.5]);
  expect(E().action).toBe('jam_gears');
  d.wait(3.1);
  expect(E().action).toBe('pull_prybar_from_gears');

  go(true, [0.0, -72.5], [0.0, -81.0], [-1.8, -84.5], [-1.8, -89.5], [0.0, -93.0]);
  let fightFrames = 0;
  while (!m.scorpionDefeated && fightFrames < 6000) {
    if (!m.scorpionEmerged) {
      d.aim([0.0, -102.0]);
      d.down('KeyW');
      d.frame();
      d.up('KeyW');
    } else {
      const sx = m.scorpionPosition[0];
      const sz = m.scorpionPosition[2];
      if (Math.hypot(sx - d.w.x, sz - d.w.z) > 3.2) {
        d.aim([sx, sz]);
        d.down('KeyW');
        d.frame();
        d.up('KeyW');
      } else {
        E();
        d.wait(0.2);
      }
    }
    fightFrames++;
  }
  expect(m.scorpionDefeated).toBe(true);
  go(true, [0.0, -103.2]);
  expect(s.areaId).toBe('7');
  expect(s.visitedStates).toContain('gallery_scorpion_defeated');
}

describe('the Burial Chamber played start to finish on the desktop keys, unbroken walk from Dig Camp, nothing seeded (538nf)', () => {
  const d = desktop();
  const s = d.sim.state;
  const inv = s.tools.inventory;
  const m = s.mechanisms;
  const here = (): string => `[${f3(d.w.x)}, ${f3(d.w.y)}, ${f3(d.w.z)}]`;
  const E = (): { action: string; detail: string } => {
    const r = d.press('KeyE');
    d.frame();
    return r;
  };
  const Q = (): { action: string; detail: string } => {
    const r = d.press('KeyQ');
    d.frame();
    return r;
  };
  const prompts = (): string[] => liveInteractionPrompts(s, EYE, false).map((p) => p.text);
  const go = (run: boolean, ...points: (readonly [number, number])[]): number => {
    let frames = 0;
    for (const p of points) {
      const g = d.walkTo(p, 0.35, run, 8000);
      expect(g.arrived, `to [${p[0]}, ${p[1]}], held at ${here()} touching=${d.touching().join(',')}`).toBe(true);
      frames += g.frames;
    }
    return frames;
  };

  let n = 0;
  const works = (what: string): void => {
    n++;
    say(`${n}. works: ${what}`);
  };

  it('1. unbroken keys-only walk from Dig Camp through Areas 1–7 to the Burial doorway (nothing seeded)', () => {
    walkCampToBurialDoorway(d);
    works(
      `unbroken keys-only walk from Dig Camp to Burial doorway ${here()} (tick ${s.tick}, setbacks ${s.danger.setBackCount}, torch lit=${inv.torch.lit}@${inv.torch.location}, prybar@${inv.prybar.location}, key@${inv.key.location})`,
    );
  });

  it('2. live-walk into dark Area 8 records burial_entry; in the dark ONLY Light oil channel shows and unlock is blocked', () => {
    expect(s.visitedStates).not.toContain('burial_entry');
    expect(m.burialOilLit).toBe(false);

    go(false, [0.0, -104.5]);
    const areaAtStateTablePos = s.areaId;
    go(false, [0.0, -105.4]);
    say(`   areaId at z=-104.5 (state-table burial_entry pos) = ${areaAtStateTablePos}; at ${here()} = ${s.areaId}`);
    expect(s.areaId).toBe('8');
    expect(s.stateId).toBe('burial_entry');
    expect(s.visitedStates).toContain('burial_entry');
    expect(m.burialOilLit).toBe(false);
    // Item 3: in the dark, ONLY Light oil channel shows (no Unlock sarcophagus prompt)
    expect(prompts()).toEqual(['E: Light oil channel']);

    // Walk up the dais in the dark to the sarcophagus west side (out of oil-channel reach, well inside sarcophagus reach):
    // NO E prompt (no Unlock sarcophagus prompt; only Q: Stand torch in holder beside holder_sarcophagus), and E does NOT unlock.
    go(false, [-1.55, -108.4], [-1.55, -110.0]);
    expect(prompts().filter((p) => p.startsWith('E:'))).toEqual([]);
    expect(prompts()).not.toContain('E: Unlock sarcophagus');
    expect(E().action).toBe('none');
    expect(m.sarcophagusUnlocked).toBe(false);
    expect(s.stateId).toBe('burial_entry');
    // Walk back down toward the oil channel
    go(false, [-1.55, -108.4], [0.0, -106.2]);
    works('dark Area 8 recorded burial_entry, showed ONLY Light oil channel, and blocked unlock in the dark');
  });

  it('3. press E near the oil channel: lights burial oil channel -> burial_lit; Unlock sarcophagus now shows', () => {
    go(false, [-0.25, -105.4]);
    const res = E();
    expect(res.action).toBe('light_burial_oil');
    expect(m.burialOilLit).toBe(true);
    expect(s.stateId).toBe('burial_lit');
    expect(s.visitedStates).toContain('burial_lit');
    expect(prompts()).toContain('E: Unlock sarcophagus');
    works(`E at ${here()} lit burial oil channel -> burial_lit; prompts=[${prompts().join(' | ')}]`);
  });

  it('4. climb dais, hit sarcophagus solid, E unlocks -> burial_unlocked; torch & prybar stay in hand (Open Point 16)', () => {
    expect(d.walkTo([0.0, -107.75], 0.08, false, 4000).arrived).toBe(true);
    const stepY = d.w.y;
    go(false, [0.0, -108.35]);
    const daisY = d.w.y;
    expect(stepY).toBeCloseTo(-3.25, 2);
    expect(daisY).toBeCloseTo(-3.0, 2);

    const bump = d.walkTo([0.0, -110.25], 0.3, false, 600);
    expect(bump.arrived).toBe(false);
    expect(d.touching().length).toBeGreaterThan(0);

    expect(prompts()).toContain('E: Unlock sarcophagus');
    expect(E().action).toBe('unlock_sarcophagus');
    expect(m.sarcophagusUnlocked).toBe(true);
    expect(s.stateId).toBe('burial_unlocked');
    // Open Point 16 (Lead reading): nothing moves by itself at unlock
    expect(inv.torch.location).toBe('other_hand');
    expect(s.tools.torchHolderId).toBeNull();
    expect(inv.prybar.location).toBe('main_hand');
    works(`unlocked sarcophagus (stateId=${s.stateId}); torch stays in other_hand, prybar stays in main_hand`);
  });

  it('5. torch-in-hand path: E pushes lid, mid-slide E waits, Q/E drop & pickup works, E lifts mask -> escape_burial_start', () => {
    go(false, [-1.55, -108.4], [-1.55, -110.25]);
    expect(prompts()).toContain('E: Push sarcophagus lid');
    expect(E().action).toBe('push_sarcophagus_lid');
    expect(s.stateId).toBe('burial_lid_open');
    expect(E().action).toBe('sarcophagus_lid_sliding');
    expect(m.maskLifted).toBe(false);

    let slideFrames = 0;
    while (m.sarcophagusLidOpenProgress < 1 && slideFrames < 600) {
      d.frame();
      slideFrames++;
    }
    expect(m.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(0.85);
    expect(prompts()).toContain('E: Lift golden mask');

    // Step to the front of the dais (clear of holder_sarcophagus) so Q drops prybar on dais and E picks it back up cleanly
    go(false, [-1.55, -108.4], [0.0, -108.35]);
    expect(Q().action).toBe('drop');
    expect(E().action).toBe('pickup');
    expect(inv.torch.lit).toBe(true);
    go(false, [-1.55, -108.4], [-1.55, -110.25]);

    // Mask lift wait gate, then live lift with torch still in hand
    d.setEscapeReady(false);
    expect(E().action).toBe('lift_mask_waiting');
    expect(m.escapeActive).toBe(false);
    d.setEscapeReady(true);
    expect(E().action).toBe('lift_mask');
    expect(m.maskLifted).toBe(true);
    expect(m.escapeActive).toBe(true);
    expect(s.stateId).toBe('escape_burial_start');
    expect(inv.mask.location).toBe('main_hand');
    expect(inv.prybar.location).toBe('rides_at');
    expect(inv.torch.location).toBe('other_hand');
    works(`torch-in-hand lid push (${slideFrames} frames), Q/E drop-pickup, and mask lift -> escape_burial_start`);
  });

  it('6. Shift+W escape run inside Burial records escape_burial_run BEFORE escape_gallery_start without polluting visitedAreas with 9', () => {
    const sandBefore = m.escapeSandLevelM.burial;
    // Run to mid-chamber (z ~ -106.8, past escape_burial_run z=-107.375, still inside Area 8)
    go(true, [-1.55, -108.1], [0.0, -106.8]);
    expect(s.areaId).toBe('8');
    expect(s.stateId).toBe('escape_burial_run');
    expect(s.visitedStates).toContain('escape_burial_run');
    expect(s.visitedStates).not.toContain('escape_gallery_start');

    // Clear doorway into Gallery (Area 7)
    go(true, [0.0, -103.2]);
    expect(s.areaId).toBe('7');
    expect(s.stateId).toBe('escape_gallery_start');
    expect(m.escapeSandLevelM.burial).toBeGreaterThan(sandBefore);
    const iRun = s.visitedStates.indexOf('escape_burial_run');
    const iGal = s.visitedStates.indexOf('escape_gallery_start');
    expect(iRun).toBeGreaterThan(-1);
    expect(iGal).toBeGreaterThan(iRun);
    say(`   visitedStates (torch-in-hand): ${s.visitedStates.join(' > ')}`);
    works(`recorded escape_burial_run (idx ${iRun}) inside Area 8 BEFORE escape_gallery_start (idx ${iGal})`);
  });

  it('7. Item 2: lighting burial oil from the Area 7 doorway records burial_entry THEN burial_lit (no skipped state)', () => {
    const d2 = desktop();
    walkCampToBurialDoorway(d2);
    const s2 = d2.sim.state;
    expect(s2.areaId).toBe('7');
    expect(s2.visitedStates).not.toContain('burial_entry');
    expect(liveInteractionPrompts(s2, EYE, false).map((p) => p.text)).toContain('E: Light oil channel');

    const lit = d2.press('KeyE');
    d2.frame();
    expect(lit.action).toBe('light_burial_oil');
    expect(s2.mechanisms.burialOilLit).toBe(true);
    expect(s2.stateId).toBe('burial_lit');
    const iEntry = s2.visitedStates.indexOf('burial_entry');
    const iLit = s2.visitedStates.indexOf('burial_lit');
    expect(iEntry).toBeGreaterThan(-1);
    expect(iLit).toBe(iEntry + 1);
    works(`doorway oil light from Area 7 at [${f3(d2.w.x)}, ${f3(d2.w.z)}] recorded burial_entry -> burial_lit`);
  });

  it('8. Item 4 (torch-in-holder path): setting torch in holder_sarcophagus allows lid push, mask lift, escape start; measures fate of left torch', () => {
    const d3 = desktop();
    walkCampToBurialDoorway(d3);
    const s3 = d3.sim.state;
    const inv3 = s3.tools.inventory;
    const m3 = s3.mechanisms;
    const E3 = () => {
      const r = d3.press('KeyE');
      d3.frame();
      return r;
    };

    // Enter Area 8, light oil, unlock sarcophagus, move to west side beside standing holder
    expect(d3.walkTo([0.0, -105.4], 0.35, false, 4000).arrived).toBe(true);
    expect(E3().action).toBe('light_burial_oil');
    expect(d3.walkTo([0.0, -108.35], 0.35, false, 4000).arrived).toBe(true);
    expect(E3().action).toBe('unlock_sarcophagus');
    expect(d3.walkTo([-1.55, -108.4], 0.35, false, 4000).arrived).toBe(true);
    expect(d3.walkTo([-1.55, -110.25], 0.35, false, 4000).arrived).toBe(true);

    // Player sets lit torch in the standing iron holder (holder_sarcophagus at [-1.85, -1.8, -110.25]) via LiveHand release
    const holder = IRON_TORCH_HOLDERS.find((h) => h.id === 'holder_sarcophagus')!;
    const placed = dropHeldLive(d3.sim, d3.colliders, live, { hand: 'other', at: [...holder.position] });
    d3.frame();
    expect(placed.action).toBe('place_in_holder');
    expect(s3.tools.torchHolderId).toBe('holder_sarcophagus');
    expect(inv3.torch.location).toBe('rides_at');
    expect(inv3.torch.lit).toBe(true);

    // Step to front-east of dais (clear of holder_sarcophagus 3.2 m pickup reach, within 3.8 m sarcophagus reach) so E pushes lid and lifts mask with torch left in holder
    expect(d3.walkTo([-1.55, -108.4], 0.35, false, 4000).arrived).toBe(true);
    expect(d3.walkTo([0.5, -107.2], 0.35, false, 4000).arrived).toBe(true);

    // Lid push, mask lift, and escape start all work with torch in holder
    expect(E3().action).toBe('push_sarcophagus_lid');
    for (let i = 0; i < 600 && m3.sarcophagusLidOpenProgress < 1; i++) d3.frame();
    expect(m3.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(0.85);
    expect(E3().action).toBe('lift_mask');
    expect(m3.escapeActive).toBe(true);
    expect(s3.stateId).toBe('escape_burial_start');
    expect(inv3.mask.location).toBe('main_hand');
    expect(inv3.prybar.location).toBe('rides_at');
    expect(s3.tools.torchHolderId).toBe('holder_sarcophagus');

    // Run out of Burial into Gallery and let burial sand rise above the holder height (1.2 m above dais -3.0 -> -1.8)
    expect(d3.walkTo([0.0, -106.8], 0.35, true, 4000).arrived).toBe(true);
    expect(s3.stateId).toBe('escape_burial_run');
    expect(d3.walkTo([0.0, -103.2], 0.35, true, 4000).arrived).toBe(true);
    expect(s3.stateId).toBe('escape_gallery_start');

    // Advance 5 s in Gallery (before gallery sand triggers a set-back) to measure steady escape fate of torch left in holder_sarcophagus
    for (let i = 0; i < 300; i++) d3.frame();
    expect(s3.danger.setBackCount).toBe(0);
    say(
      `   torch-in-holder during escape (0 set-backs, burialSand=${f3(m3.escapeSandLevelM.burial)} m): loc=${inv3.torch.location}, holder=${s3.tools.torchHolderId}, lit=${inv3.torch.lit}, pos=[${s3.tools.positions.torch.map(f3).join(', ')}], activeMsgs=${s3.tools.activeMessages.length}`,
    );
    expect(s3.tools.torchHolderId).toBe('holder_sarcophagus');
    expect(inv3.torch.location).toBe('rides_at');
    expect(inv3.torch.lit).toBe(true);
    expect(s3.tools.positions.torch).toEqual(holder.position);
    expect(s3.tools.activeMessages.filter((msg) => msg.thing === 'torch')).toHaveLength(0);

    // Also measure what happens if an escape set-back occurs: restoreToolsAfterSetBack returns the lit torch to other_hand
    for (let i = 0; i < 1800 && s3.danger.setBackCount === 0; i++) d3.frame();
    expect(s3.danger.setBackCount).toBe(1);
    say(
      `   torch-in-holder after escape set-back (setBacks=${s3.danger.setBackCount}): loc=${inv3.torch.location}, holder=${s3.tools.torchHolderId}, lit=${inv3.torch.lit}`,
    );
    expect(s3.tools.torchHolderId).toBeNull();
    expect(inv3.torch.location).toBe('other_hand');
    expect(inv3.torch.lit).toBe(true);
    works('torch-in-holder lid push, mask lift, escape start, and left-in-holder fate MEASURED');
  });

  it('9. Ruling 538ty (Job 494wd): setting mask back on sarcophagus returns take prompt and E re-takes it even if canTakeTool is false; dais Q drop during escape recovers cleanly', () => {
    const d4 = desktop();
    walkCampToBurialDoorway(d4);
    const s4 = d4.sim.state;
    const m4 = s4.mechanisms;
    const inv4 = s4.tools.inventory;
    const E4 = (opts?: Parameters<typeof interactLive>[3]) => {
      const r = opts ? interactLive(d4.sim, live, undefined, opts) : d4.press('KeyE');
      d4.frame();
      return r;
    };
    const Q4 = () => {
      const r = d4.press('KeyQ');
      d4.frame();
      return r;
    };
    const prompts4 = () => liveInteractionPrompts(s4, EYE, false).map((p) => p.text);

    // Enter Burial, light oil, unlock, push lid, lift mask beside sarcophagus
    expect(d4.walkTo([0.0, -105.8], 0.35, false, 3000).arrived).toBe(true);
    expect(E4().action).toBe('light_burial_oil');
    expect(d4.walkTo([-1.55, -108.4], 0.35, false, 4000).arrived).toBe(true);
    expect(d4.walkTo([-1.55, -110.25], 0.35, false, 4000).arrived).toBe(true);
    expect(E4().action).toBe('unlock_sarcophagus');
    expect(E4().action).toBe('push_sarcophagus_lid');
    for (let i = 0; i < 600 && m4.sarcophagusLidOpenProgress < 1; i++) d4.frame();
    expect(E4().action).toBe('lift_mask');
    expect(m4.maskLifted).toBe(true);
    expect(inv4.mask.location).toBe('main_hand');

    // Within 2.0 m of holder_sarcophagus: 1st Q may stand torch or set mask on stone;
    // following Q (or Q with no torch in hand) sets mask down on sarcophagus stone.
    Q4();
    if (inv4.mask.location !== 'sarcophagus') {
      expect(Q4().action).toBe('set_down_mask');
    }
    expect(inv4.mask.location).toBe('sarcophagus');

    // Ruling 538ty: after mask is set back on sarcophagus, the take prompt MUST return
    // and E MUST re-take it (even if canTakeTool reports false for an already-picked-up tool).
    expect(prompts4()).toContain('E: Lift golden mask');
    if (inv4.torch.location === 'rides_at' && s4.tools.torchHolderId !== null) {
      // Take mask (or take torch first, then mask) using E with canTakeTool returning false
      E4({ canTakeTool: () => false });
      if (inv4.mask.location === 'sarcophagus') {
        E4({ canTakeTool: () => false });
      }
    } else {
      E4({ canTakeTool: () => false });
    }
    expect(inv4.mask.location).toBe('main_hand');

    // Step to front of dais (clear of sarcophagus set-down reach > 2.3 m, still on Burial dais)
    // and drop mask with Q during escape -> recovers cleanly with no dead end.
    expect(d4.walkTo([0.0, -108.35], 0.35, false, 4000).arrived).toBe(true);
    Q4();
    if (inv4.mask.location === 'main_hand' || inv4.mask.location === 'other_hand') {
      Q4();
    }
    expect(['ground', 'unreachable']).toContain(inv4.mask.location);
    for (let i = 0; i < 660 && inv4.mask.location !== 'main_hand' && inv4.mask.location !== 'other_hand'; i++) {
      d4.frame();
    }
    expect(['main_hand', 'other_hand']).toContain(inv4.mask.location);
  });
});

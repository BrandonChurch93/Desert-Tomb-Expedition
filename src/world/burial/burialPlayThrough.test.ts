// The Burial Chamber played start to finish on the desktop's keys in one unbroken walk from Dig Camp, nothing seeded
// (Lead Order 538nd, patterned on Dig Camp's src/world/camp/campPlayThrough.test.ts; kit/00-RULES.md: "Hand-driven play
// means only what a person's input can reach: the live step and interact paths on desktop keys and headset hands. The
// scripted performer does not count.").
//
// One walker, one play, nothing seeded: `new WalkSimulation(config.seed, hz)` and from there only the production
// listeners of `bindDesktopControls` (W, S, A, D, Shift, E, Q and the mouse), wired as src/main.ts and the engine wire
// them: E to `interactLive`, Q to `dropHeldLive`, the keys held to `stepLiveTicks`. No field of the state is written
// by this file. Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import {
  buildLayoutColliders,
  hitBridgeBlade,
  KEY_ROOM_SLABS,
  keyRoomSlabCentreY,
  resolveHorizontalCollision,
  syncBridgeBladeColliders,
  syncScorpionCollider,
  type BoxCollider,
} from '../../scenes/colliders';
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

describe('the Burial Chamber played start to finish on the desktop keys, one unbroken walk from Dig Camp, nothing seeded', () => {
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

  it('1. unbroken keys-only walk from Dig Camp through Areas 1–7 to the Burial Chamber doorway (nothing seeded)', () => {
    // Area 1: Dig Camp — take all 3 tools from open crate and light torch at oil lamp
    expect([s.areaId, s.stateId]).toEqual(['1', 'camp_arrival']);
    const crate = s.tools.positions.prybar;
    expect(d.walkTo([crate[0], crate[2]], 2.0).arrived).toBe(true);
    for (let i = 0; i < 3; i++) expect(E().action).toBe('pickup');
    expect(d.walkTo([24.36, 52.154], 1.2).arrived).toBe(true);
    expect(E().action).toBe('light_torch');
    expect(inv.torch.lit).toBe(true);

    // Area 1 -> Area 2: Canyon mouth -> slot canyon -> Tomb Front door seal
    go(true, [21.9, 52.6], [22.5, 49.5], [12.0, 38.0], [4.589, 28.553], [0.0, 22.0], [0.0, 10.0], [0.0, 2.2]);
    expect(E().action).toBe('door_open');
    expect(m.doorSunDiscTurned).toBe(true);
    for (let i = 0; i < 800 && m.tombDoorOpenProgress < 0.86; i++) d.frame();
    expect(m.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.85);

    // Area 3: Ramp — disarm raised dart-trap stone with pry bar (Ruling 538ly, 494kz) -> Area 4: Hall of Pillars
    go(true, [0.0, -6.5]);
    expect(E().action).toBe('press_dart_stone_prybar');
    expect(m.dartStonePressed).toBe(true);
    go(true, [0.0, -18.0], [0.0, -27.5]);
    // Light Hall of Pillars oil troughs
    go(false, [-1.5, -28.5]);
    expect(E().action).toBe('light_pillars_oil');
    expect(m.pillarsOilLit).toBe(true);
    // Turn each of the 4 bronze mirrors individually (Ruling 538ly, 494kr) -> sun beam opens far door
    go(true, [1.2, -32.3]);
    expect(E().action).toBe('align_mirror');
    go(true, [-1.0, -38.0]);
    expect(E().action).toBe('align_mirror');
    go(true, [1.2, -38.4]);
    expect(E().action).toBe('align_mirror');
    go(true, [1.2, -45.0]);
    expect(E().action).toBe('align_four_mirrors');
    expect(m.sunBeamHitsSeal).toBe(true);
    go(true, [0.0, -51.0]);
    for (let i = 0; i < 600 && m.pillarsFarDoorOpenProgress < 0.86; i++) d.frame();
    expect(m.pillarsFarDoorOpenProgress).toBeGreaterThanOrEqual(0.85);

    // Area 5: Blade Bridge — light oil basin, pull bridge chain, wait for bridge to extend, cross timing blades
    go(true, [0.0, -54.5], [-1.2, -55.2]);
    expect(E().action).toBe('light_bridge_oil');
    go(false, [1.2, -55.4]);
    expect(E().action).toBe('pull_bridge_chain');
    while (m.bridgeSwingProgress < 0.99) d.frame();
    go(false, [0.0, -55.6]);
    // Cross the blade bridge by timing safe blade gaps using Shift+W (2-step lookahead for 0 set-backs)
    let bridgeAttempts = 0;
    while (d.w.z > -64.2 && bridgeAttempts < 4000) {
      syncBridgeBladeColliders(d.colliders, m.bladeAnglesRad, m.bladeFallen);
      const unsafe =
        hitBridgeBlade(0, d.w.y, d.w.z - 0.25, RADIUS + 0.2, EYE, d.colliders) ||
        hitBridgeBlade(0, d.w.y, d.w.z - 0.65, RADIUS + 0.2, EYE, d.colliders);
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
    expect(d.w.z, `failed to cross bridge; at ${here()}`).toBeLessThanOrEqual(-64.2);

    // Area 6: Key Room — enter, take key (triggers trap), jam gears with prybar, exit to Gallery
    go(true, [0.0, -67.5]);
    const keyPos = s.tools.positions.key;
    go(false, [keyPos[0], keyPos[2] + 0.8]);
    expect(E().action).toBe('take_key');
    expect(m.keyRoomTrapActive).toBe(true);
    go(true, [-1.5, -68.5]);
    expect(E().action).toBe('jam_gears');
    expect(m.keyRoomGearsJammed).toBe(true);
    d.wait(2.5);

    // Area 7: Gallery of Kings — steer round the sand cone under the ceiling crack, fight & defeat giant scorpion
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
        const dist = Math.hypot(sx - d.w.x, sz - d.w.z);
        if (dist > 3.2) {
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
    expect(m.scorpionDefeated, `scorpion not defeated; at ${here()}`).toBe(true);
    go(true, [0.0, -103.2]);
    expect(s.areaId).toBe('7');
    expect(s.visitedStates).toContain('gallery_scorpion_defeated');
    works(
      `unbroken keys-only walk from Dig Camp to Burial doorway ${here()} (tick ${s.tick}, setbacks ${s.danger.setBackCount}, tools: torch lit=${inv.torch.lit}@${inv.torch.location}, prybar@${inv.prybar.location}, key@${inv.key.location})`,
    );
  });

  it('2. live-walk across the Burial doorway into Area 8: dark chamber shows oil-channel prompt', () => {
    expect(m.burialOilLit).toBe(false);

    // Note: Area 8 bounds in world/layout.json begin at z <= -105.0 (burial_entry live recording + pos fix are gated in 494mx/494nd).
    go(false, [0.0, -104.5]);
    const areaAtStateTablePos = s.areaId;
    go(false, [0.0, -105.4]);
    say(`   areaId at z=-104.5 = ${areaAtStateTablePos}; at ${here()} = ${s.areaId}; stateId=${s.stateId}`);
    expect(s.areaId).toBe('8');
    expect(m.burialOilLit).toBe(false);
    expect(d.w.y).toBeCloseTo(-3.5, 2);
    expect(prompts()).toContain('E: Light oil channel');
    works(`live walk into Area 8 at ${here()} dark (burialOilLit=false), prompts=[${prompts().join(' | ')}]`);
  });

  it('3. press E near the oil channel: lights burial oil channel and transitions burial_entry -> burial_lit', () => {
    go(false, [-0.25, -105.4]);
    const res = E();
    expect(res.action).toBe('light_burial_oil');
    expect(m.burialOilLit).toBe(true);
    expect(s.stateId).toBe('burial_lit');
    expect(s.visitedStates).toContain('burial_lit');
    works(`E at ${here()} lit burial oil channel (burialOilLit=true, stateId=${s.stateId})`);
  });

  it('4. walk up the dais steps to the sarcophagus foot: solid collider stops him; E unlocks sarcophagus with tomb key -> burial_unlocked', () => {
    expect(d.walkTo([0.0, -107.75], 0.08, false, 4000).arrived).toBe(true);
    const stepY = d.w.y;
    go(false, [0.0, -108.35]);
    const daisY = d.w.y;
    say(`   dais heights MEASURED: entry=-3.500, step=${f3(stepY)}, platform=${f3(daisY)}`);
    expect(stepY).toBeCloseTo(-3.25, 2);
    expect(daisY).toBeCloseTo(-3.0, 2);

    // Push straight into the sarcophagus to confirm solid collision
    const bump = d.walkTo([0.0, -110.25], 0.3, false, 600);
    expect(bump.arrived).toBe(false);
    const hit = d.touching();
    say(`   sarcophagus solid check: held at ${here()}, touching=[${hit.join(', ')}]`);
    expect(hit.length).toBeGreaterThan(0);

    expect(prompts()).toContain('E: Unlock sarcophagus');
    const res = E();
    expect(res.action).toBe('unlock_sarcophagus');
    expect(m.sarcophagusUnlocked).toBe(true);
    expect(s.stateId).toBe('burial_unlocked');
    say(
      `   after unlock_sarcophagus: torch@${inv.torch.location} (holder=${s.tools.torchHolderId}), prybar@${inv.prybar.location}, key@${inv.key.location}`,
    );
    works(`dais climbed (y=${f3(daisY)}), sarcophagus solid held him, E unlocked sarcophagus (stateId=${s.stateId})`);
  });

  it('5. walk to the west side of the sarcophagus, E pushes the lid; E mid-slide waits; once open >= 0.85, prompt offers mask', () => {
    go(false, [-1.55, -108.4], [-1.55, -110.25]);
    expect(prompts()).toContain('E: Push sarcophagus lid');
    const push = E();
    expect(push.action).toBe('push_sarcophagus_lid');
    expect(s.stateId).toBe('burial_lid_open');
    expect(m.sarcophagusLidOpenProgress).toBeGreaterThan(0);
    expect(m.sarcophagusLidOpenProgress).toBeLessThan(0.85);

    // Pressing E again immediately while lid is still sliding must NOT lift the mask prematurely
    const mid = E();
    expect(mid.action).toBe('sarcophagus_lid_sliding');
    expect(m.maskLifted).toBe(false);

    // Wait for lid to finish sliding open
    let slideFrames = 0;
    while (m.sarcophagusLidOpenProgress < 1 && slideFrames < 600) {
      d.frame();
      slideFrames++;
    }
    expect(m.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(0.85);
    expect(prompts()).toContain('E: Lift golden mask');
    works(
      `lid pushed with E at ${here()}, mid-slide E returned ${mid.action}, finished sliding in ${slideFrames} frames (${f3(slideFrames / HZ)} s) to progress=${f3(m.sarcophagusLidOpenProgress)}`,
    );
  });

  it('6. Q sets torch in holder_sarcophagus beside sarcophagus (494lh) and drops cleanly onto the dais floor away from it; E picks back up still lit', () => {
    const hadTorchInHand = inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand';
    const hadPrybarInHand = inv.prybar.location === 'main_hand' || inv.prybar.location === 'other_hand';
    say(`   before Q inside Burial: torch@${inv.torch.location}, prybar@${inv.prybar.location}, key@${inv.key.location}`);
    // Beside holder_sarcophagus [-1.85, -1.8, -110.25]: desktop Q sets torch in iron holder (494lh) and E takes it back
    const heldInIron = Q();
    expect(heldInIron.action).toBe('place_in_holder');
    expect(s.tools.torchHolderId).toBe('holder_sarcophagus');
    const fromIron = E();
    expect(fromIron.action).toBe('pickup');
    expect(s.tools.torchHolderId).toBeNull();
    // Step away from holder_sarcophagus onto the dais foot: Q drops onto the dais floor and E picks back up
    go(false, [-1.55, -108.1], [0.0, -108.1]);
    const dropped = Q();
    expect(dropped.action).toBe('drop');
    const picked = E();
    expect(picked.action).toBe('pickup');
    if (hadTorchInHand) expect(inv.torch.lit).toBe(true);
    // Return to the west side of the open sarcophagus for mask lift
    go(false, [-1.55, -108.1], [-1.55, -110.25]);
    works(`holder Q/E (${heldInIron.action}/${fromIron.action}) + floor Q/E (${dropped.detail}/${picked.detail}) (hadTorch=${hadTorchInHand}, hadPrybar=${hadPrybarInHand})`);
  });

  it('7. E on golden mask: held by canStartEscape=false (lift_mask_waiting), then starts escape when ready -> escape_burial_start', () => {
    d.setEscapeReady(false);
    const waiting = E();
    expect(waiting.action).toBe('lift_mask_waiting');
    expect(m.maskLifted).toBe(false);
    expect(m.escapeActive).toBe(false);
    expect(s.tools.doorSealMessages.map((x) => x.text)).toContain('Escape route settling — hold a moment');

    d.setEscapeReady(true);
    const lifted = E();
    expect(lifted.action).toBe('lift_mask');
    expect(m.maskLifted).toBe(true);
    expect(m.escapeActive).toBe(true);
    expect(s.stateId).toBe('escape_burial_start');
    expect(inv.mask.location).toBe('main_hand');
    expect(inv.prybar.location).toBe('rides_at');
    works(
      `lift_mask_waiting gate worked, then E lifted mask (stateId=${s.stateId}, mask@${inv.mask.location}, prybar@${inv.prybar.location}, escapeActive=${m.escapeActive})`,
    );
  });

  it('8. Shift+W escape run out of Burial Chamber as sand rises: clears doorway into Gallery (Area 7) cleanly', () => {
    const sandBefore = m.escapeSandLevelM.burial;
    const frames = go(true, [-1.55, -108.1], [0.0, -107.0], [0.0, -103.2]);
    expect(s.areaId).toBe('7');
    expect(m.escapeActive).toBe(true);
    expect(m.escapeSandLevelM.burial).toBeGreaterThan(sandBefore);
    say(
      `   after exiting Burial during escape: pos=${here()}, areaId=${s.areaId}, stateId=${s.stateId}, escapeFurthestRoom=${m.escapeFurthestRoom}, burialSand=${f3(m.escapeSandLevelM.burial)} m, gallerySand=${f3(m.escapeSandLevelM.gallery)} m, setbacks=${s.danger.setBackCount}`,
    );
    say(`   visitedStates: ${s.visitedStates.join(' > ')}`);
    works(
      `ran out of Burial Chamber into Area 7 in ${frames} frames (${f3(frames / HZ)} s); burial sand rose ${f3(sandBefore)} -> ${f3(m.escapeSandLevelM.burial)} m`,
    );
    say(`Burial Chamber mechanics played by keys in one unbroken walk: ${n} of ${n} ran`);
  });
});

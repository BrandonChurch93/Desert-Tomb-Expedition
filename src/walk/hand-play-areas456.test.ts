// Hand-driven play of the Hall of Pillars, the Blade Bridge, the Key Room and their leg of the escape (Ruling 538ly, item 4).
// The route's script only brings the walker to the room's door (no state is set by hand here); from there every step,
// turn and press goes through the live tick: stepLiveTicks, interactLive, dropHeldLive (desktop keys, headset hands).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation, buildFullRouteScript } from './simulation';
import { dropHeldLive, interactLive, liveInteractionPrompts, liveNumbers, stepLiveTicks, type LiveHand } from './live-step';
import { buildLayoutColliders, KEY_ROOM_SLABS, keyRoomSlabCentreY, type BoxCollider } from '../scenes/colliders';
import * as THREE from 'three';
import { buildPillarsUnit } from '../world/pillars';
import {
  PILLARS_FAR_DOOR, PILLARS_MIRRORS, PILLARS_MIRROR_BEAM, PILLARS_SMALL_SCORPIONS, pillarsBeamLegs, pillarsMirrorAlignedYaw,
} from '../world/pillars/spec';
import { BRIDGE_SMALL_SCORPIONS, bridgeFiresLitFlags } from '../world/bridge/spec';
import { BRIDGE_GUTTER_FIRE_SECONDS } from '../scenes/mechanisms';
import { SMALL_SCORPION_LIGHT_REACH_M } from '../world/smallLife/scatter';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const n = liveNumbers(config);
const HZ = n.tickHz;

/** The same lines as src/scenes/blockoutCore.ts 2909-2936 (the page's collider sync), with every asset group ready. */
function syncColliders(colliders: BoxCollider[], sim: WalkSimulation): void {
  const m = sim.state.mechanisms;
  for (const c of colliders) {
    if (c.escapeOnly) {
      c.active = /^Heap of boulders where the door was/i.test(c.name)
        ? m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85 : m.escapeActive;
    } else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = m.tombDoorOpenProgress < 0.85;
    } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
      c.active = m.pillarsFarDoorOpenProgress < 0.85;
    } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
      const slab = KEY_ROOM_SLABS.find((k) => k.name.test(c.name));
      if (slab) c.centre[1] = keyRoomSlabCentreY(slab, m.keyRoomDoorDropProgress);
      c.active = true;
    }
  }
}

class Hand {
  sim: WalkSimulation; colliders: BoxCollider[];
  constructor(upTo?: string) {
    this.sim = new WalkSimulation(config.seed);
    this.colliders = buildLayoutColliders();
    if (upTo) this.script(undefined, upTo);
  }
  /** Scripted arrival only: the route's commands after `fromState` (or from the start) up to and including `toState`. */
  script(fromState: string | undefined, toState: string): void {
    const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
    const a = fromState ? full.findIndex((c) => c.targetStateId === fromState) + 1 : 0;
    const b = full.findIndex((c, i) => i >= a && c.targetStateId === toState);
    if (b < 0) throw new Error(`no ${toState}`);
    this.sim.runScript(full.slice(a, b + 1));
    syncColliders(this.colliders, this.sim);
  }
  get s() { return this.sim.state; }
  get m() { return this.sim.state.mechanisms; }
  get w() { return this.sim.state.walker; }
  pos(): [number, number, number] { return [+this.w.x.toFixed(3), +this.w.y.toFixed(3), +this.w.z.toFixed(3)]; }
  step(input: { forward?: number; right?: number; run?: boolean; yawDelta?: number }, ticks = 1): void {
    for (let i = 0; i < ticks; i++) {
      stepLiveTicks(this.sim, this.colliders, n, { forward: input.forward ?? 0, right: input.right ?? 0, turn: 0, run: Boolean(input.run), yawDelta: i === 0 ? input.yawDelta : undefined }, 1);
      syncColliders(this.colliders, this.sim);
    }
  }
  wait(seconds: number): void { this.step({}, Math.round(seconds * HZ)); }
  face(x: number, z: number): void {
    const yaw = Math.atan2(-(x - this.w.x), -(z - this.w.z));
    stepLiveTicks(this.sim, this.colliders, n, { forward: 0, right: 0, turn: 0, run: false, yawDelta: yaw - this.w.yaw }, 0);
  }
  /** Mouse turns to the point, the forward key is held: stops at the point, at a set-back, or when held still by a solid. */
  walkTo(x: number, z: number, run = false, maxSeconds = 60): { reached: boolean; setBack: string | null; ticks: number; at: number[] } {
    const sb0 = this.s.danger.setBackCount;
    let still = 0, t = 0;
    for (; t < maxSeconds * HZ; t++) {
      const d = Math.hypot(x - this.w.x, z - this.w.z);
      if (d < 0.03) return { reached: true, setBack: null, ticks: t, at: this.pos() };
      this.face(x, z);
      const px = this.w.x, pz = this.w.z;
      this.step({ forward: 1, run });
      if (this.s.danger.setBackCount !== sb0) return { reached: false, setBack: this.s.danger.lastSetBack!.id, ticks: t + 1, at: this.pos() };
      still = Math.hypot(this.w.x - px, this.w.z - pz) < 1e-5 ? still + 1 : 0;
      if (still > 30) break;
    }
    return { reached: false, setBack: null, ticks: t, at: this.pos() };
  }
  press(by?: LiveHand): string { const r = interactLive(this.sim, n, by); syncColliders(this.colliders, this.sim); return r.action; }
  drop(by?: LiveHand): string { const r = dropHeldLive(this.sim, this.colliders, n, by); return `${r.action}: ${r.detail}`; }
  tools(): Record<string, string> {
    const o: Record<string, string> = {};
    for (const [k, v] of Object.entries(this.s.tools.inventory)) o[k] = (v as any).location + ((v as any).lit ? '(lit)' : '');
    return o;
  }
  prompts(): string[] { return liveInteractionPrompts(this.s, n.eyeHeightM).map((p) => p.text); }
}


/** Where a walker stands to turn each mirror: 0.6 m to the aisle side of its centre in world/layout.json (index, x, z). */
const MIRROR_STANDS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1.4, -32.04], [1, -1.27, -37.7], [2, 1.4, -38.08], [3, 1.4, -44.69],
];
const atPoint = (h: Hand, x: number, z: number, tol = 0.05) => Math.hypot(h.w.x - x, h.w.z - z) < tol;
const waitForSetBack = (c: Hand, max = 40): number => {
  const sb0 = c.s.danger.setBackCount; let secs = 0;
  while (c.s.danger.setBackCount === sb0 && secs < max) { c.wait(0.1); secs += 0.1; }
  return secs;
};

describe('hand-driven play: Hall of Pillars (area 4)', () => {
  it('lights the troughs with the lit torch, and the fire has run round in 6 s', () => {
    const h = new Hand('pillars_entry');
    expect(h.tools().torch).toBe('other_hand(lit)');
    expect(h.prompts()).toContain('E: Light oil trough');
    expect(h.walkTo(-1.6, -29.6).reached).toBe(true);
    expect(h.press()).toBe('light_pillars_oil');
    expect(h.s.stateId).toBe('pillars_lit');
    h.wait(6.05);
    expect(h.m.pillarsOilFireProgress).toBe(1);
  });
  it('a headset hand lights the troughs by a grip or a trigger', () => {
    for (const useOnly of [false, true]) {
      const v = new Hand('pillars_entry'); v.walkTo(-1.6, -29.6);
      expect(v.press({ hand: 'main', at: [v.w.x - 0.4, v.w.y + 1.0, v.w.z], useOnly })).toBe('light_pillars_oil');
    }
  });
  it('with the troughs unlit no mirror turns: the table has the troughs first', () => {
    const h = new Hand('pillars_entry');
    // In mirror reach along the centre aisle (past the entry trough), no prompt shows and E does nothing.
    for (const [, , z] of MIRROR_STANDS) {
      if (z > -33) continue;
      expect(h.walkTo(0, z).reached).toBe(true);
      expect(h.prompts()).toEqual([]);
      expect(h.press()).toBe('none');
    }
    // Even standing right at each mirror stand beside the unlit troughs, E: Turn mirror never shows.
    for (const [, x, z] of MIRROR_STANDS) {
      expect(h.walkTo(x, z).reached).toBe(true);
      expect(h.prompts()).not.toContain('E: Turn mirror');
    }
    expect(h.m.mirrorsAligned).toEqual([false, false, false, false]);
    expect(h.s.stateId).toBe('pillars_entry');
    // back to the trough, light it, and the mirror by it now turns
    h.walkTo(0, -30); h.walkTo(-1.6, -29.6);
    expect(h.press()).toBe('light_pillars_oil');
    h.walkTo(1.4, -32.04);
    expect(h.press()).toBe('align_mirror');
  });
  it('one press by the far door turns no mirror and opens nothing', () => {
    const h = new Hand('pillars_entry');
    h.walkTo(-1.6, -29.6); h.press(); h.walkTo(0, -30);
    h.walkTo(0, -52.5);
    expect(h.prompts()).toEqual([]);
    expect(h.press()).toBe('none');
    expect(h.m.mirrorsAligned).toEqual([false, false, false, false]);
    h.wait(4);
    expect(h.m.pillarsFarDoorOpenProgress).toBe(0);
  });
  it('each of the four mirrors takes its own press at its own stand; the door opens 3 s after the fourth', () => {
    const h = new Hand('pillars_entry');
    h.walkTo(-1.6, -29.6); h.press();
    const turned: number[] = [];
    for (const [i, x, z] of MIRROR_STANDS) {
      // Order 236: standing in the aisle level with mirrors 1 and 4 now shows the prompt; far back at the entry does not.
      if (i === 0) { h.walkTo(-0.4, -28.2); expect(h.prompts()).toEqual([]); expect(h.press()).toBe('none'); }
      if (i === 0 || i === 3) { h.walkTo(-0.4, z); expect(h.prompts()).toContain('E: Turn mirror'); }
      expect(h.walkTo(x, z).reached).toBe(true);
      expect(h.prompts()).toContain('E: Turn mirror');
      expect(h.press()).toBe(i === 3 ? 'align_four_mirrors' : 'align_mirror');
      turned.push(h.m.mirrorsAligned.filter(Boolean).length);
      expect(h.m.mirrorsAligned[i]).toBe(true);
      expect(h.m.sunBeamHitsSeal).toBe(i === 3);
      if (i !== 3) { expect(h.press()).toBe('none'); expect(h.m.pillarsFarDoorOpenProgress).toBe(0); }
    }
    expect(turned).toEqual([1, 2, 3, 4]);
    expect(h.s.stateId).toBe('pillars_mirrors_aligned');
    h.wait(3.05);
    expect(h.m.pillarsFarDoorOpenProgress).toBe(1);
    expect(h.walkTo(0, -55).reached).toBe(true);
    expect(h.s.areaId).toBe('5');
  });
  it('a headset hand turns a mirror by a grip or a trigger', () => {
    for (const useOnly of [false, true]) {
      const v = new Hand('pillars_entry'); v.walkTo(-1.6, -29.6); v.press(); v.walkTo(1.4, -32.04);
      expect(v.press({ hand: 'main', at: [v.w.x + 0.4, v.w.y + 1.0, v.w.z - 0.2], useOnly })).toBe('align_mirror');
      expect(v.m.mirrorsAligned).toEqual([true, false, false, false]);
    }
  });
  it('the shut far door stops the walker; the side room doorway is open', () => {
    const h = new Hand('pillars_entry');
    const r = h.walkTo(0, -54.5);
    expect(r.reached).toBe(false);
    expect(h.w.z).toBeGreaterThan(-52.9);
    const t = new Hand('pillars_entry'); t.walkTo(0, -39.75);
    expect(t.walkTo(5.6, -39.75).reached).toBe(true);
    expect(t.s.areaId).toBe('4a');
  });
});

describe('hand-driven play: the mirror turn and the beam as drawn by the hall (walk state table line 141)', () => {
  type Unit = ReturnType<typeof buildPillarsUnit>;
  /** The same lines as src/scenes/blockoutCore.ts (area 4: beam, far door, mirrors), with the bridge room ready. */
  const draw = (u: Unit, h: Hand, t: number): void => {
    const m = h.m;
    u.setTroughsLit(m.pillarsOilLit); u.setTroughFireProgress(m.pillarsOilFireProgress);
    u.setBeamActive(m.sunBeamHitsSeal); u.setBeamLegs(pillarsBeamLegs(m.mirrorsAligned));
    u.setFarDoorOpen(m.pillarsFarDoorOpenProgress);
    for (let i = 0; i < 4; i++) u.setMirrorAngle(i, m.mirrorsAligned[i] ? pillarsMirrorAlignedYaw(i) : 0);
    u.setEscapeNight(m.escapeActive);
    u.update(t);
  };
  const beamMesh = (u: Unit) => u.group.getObjectByName('pillars_mirror_beams') as THREE.Mesh;
  /** Legs of the beam the mesh draws now: 0 when hidden, else its draw range over the corners of one leg. */
  const legsInMesh = (u: Unit): number => {
    const b = beamMesh(u);
    return b.visible ? b.geometry.drawRange.count / (b.geometry.getAttribute('position').count / 4) : 0;
  };
  /** Which way the drawn plate of mirror `i` faces (degrees about the stand), read from the mesh's own instance. */
  const plateYawDeg = (u: Unit, i: number): number => {
    const faces = u.group.getObjectByName('pillars_mirror_faces') as THREE.InstancedMesh;
    const mat = new THREE.Matrix4(); faces.getMatrixAt(i, mat);
    const z = new THREE.Vector3().setFromMatrixColumn(mat, 2);
    return (Math.atan2(z.x, z.z) * 180) / Math.PI;
  };
  const sealGlow = (u: Unit): number =>
    ((u.group.getObjectByName('pillars_sun_seal_left') as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity;
  const litHall = (): Hand => { const h = new Hand('pillars_entry'); h.walkTo(-1.6, -29.6); h.press(); return h; };
  const turn = (h: Hand, i: number): string => { const [, x, z] = MIRROR_STANDS[i]!; h.walkTo(x, z); return h.press(); };
  const build = (): Unit => buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: false, beamActive: false, blenderAssets: false });
  const ALIGNED_DEG = [-153.9, 65.0, -132.1, -82.5];

  it('a turned mirror faces half way between the light coming in and the light going out (yaw)', () => {
    const pts: number[][] = [[0.0, 5.45, -40.0], ...PILLARS_MIRROR_BEAM.heads.map((p) => [...p]), [...PILLARS_MIRROR_BEAM.sealHit]];
    const tiltDeg: number[] = [];
    for (let i = 0; i < 4; i++) {
      const yaw = pillarsMirrorAlignedYaw(i);
      expect((yaw * 180) / Math.PI).toBeCloseTo(ALIGNED_DEG[i]!, 1);
      const din = new THREE.Vector3(...pts[i + 1]!).sub(new THREE.Vector3(...pts[i]!)).normalize();
      const dout = new THREE.Vector3(...pts[i + 2]!).sub(new THREE.Vector3(...pts[i + 1]!)).normalize();
      const need = dout.clone().sub(din).normalize();
      const plate = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      // level with the floor the plate is true; what is left is the up-and-down tilt, which a stand does not draw
      expect(Math.atan2(need.x, need.z)).toBeCloseTo(yaw, 6);
      tiltDeg.push(+((plate.angleTo(need) * 180) / Math.PI).toFixed(1));
      // the beam's point on the mirror is on its stand's own line
      expect(Math.hypot(pts[i + 1]![0]! - PILLARS_MIRRORS[i]!.centre[0], pts[i + 1]![2]! - PILLARS_MIRRORS[i]!.centre[2])).toBeLessThan(0.001);
    }
    expect(tiltDeg).toEqual([21.9, 0.1, 0.1, 15.3]);
    expect(Math.hypot(PILLARS_MIRROR_BEAM.sealHit[0] - PILLARS_FAR_DOOR.sealCentre[0], PILLARS_MIRROR_BEAM.sealHit[1] - PILLARS_FAR_DOOR.sealCentre[1])).toBeLessThan(0.001);
  });
  it('legs of the beam: leg k is lit when mirrors 0 to k are all turned', () => {
    expect(pillarsBeamLegs([false, false, false, false])).toBe(0);
    expect(pillarsBeamLegs([true, false, false, false])).toBe(1);
    expect(pillarsBeamLegs([false, true, true, true])).toBe(0);
    expect(pillarsBeamLegs([true, true, false, true])).toBe(2);
    expect(pillarsBeamLegs([true, true, true, true])).toBe(4);
  });
  it('turned in the order of the light, each press turns its own drawn mirror and the beam jumps one mirror on', () => {
    const h = litHall(); const u = build();
    try {
      draw(u, h, 0);
      expect(legsInMesh(u)).toBe(0);
      for (let i = 0; i < 4; i++) expect(plateYawDeg(u, i)).toBeCloseTo(0, 3);
      for (let i = 0; i < 4; i++) {
        expect(turn(h, i)).toBe(i === 3 ? 'align_four_mirrors' : 'align_mirror');
        draw(u, h, 1 + i);
        for (let k = 0; k < 4; k++) expect(plateYawDeg(u, k)).toBeCloseTo(k <= i ? ALIGNED_DEG[k]! : 0, 1);
        expect(legsInMesh(u)).toBe(i + 1);
        expect(u.getBeamLegsDrawn()).toBe(i + 1);
        expect(sealGlow(u) > 0).toBe(i === 3); // the seal glows only with the beam on it
      }
    } finally { u.dispose(); }
  });
  it('turned out of order, the beam waits at the first mirror not yet turned', () => {
    const h = litHall(); const u = build();
    try {
      const seen: number[] = [];
      for (const i of [3, 1, 0, 2]) {
        expect(turn(h, i)).toBe(i === 2 ? 'align_four_mirrors' : 'align_mirror');
        draw(u, h, 1);
        expect(plateYawDeg(u, i)).toBeCloseTo(ALIGNED_DEG[i]!, 1);
        seen.push(legsInMesh(u));
      }
      expect(seen).toEqual([0, 0, 2, 4]);
      expect(sealGlow(u)).toBeGreaterThan(0);
    } finally { u.dispose(); }
  });
  it('the drawn door leaves slide 1.4 m each in 3 s from the fourth turn, and the seal\'s glow goes as they part', () => {
    const h = litHall(); const u = build();
    try {
      for (let i = 0; i < 4; i++) turn(h, i);
      const left = u.group.getObjectByName('pillars_far_door_left_pivot')!;
      const right = u.group.getObjectByName('pillars_far_door_right_pivot')!;
      const x0 = [PILLARS_FAR_DOOR.leafLeftCentre[0], PILLARS_FAR_DOOR.leafRightCentre[0]];
      draw(u, h, 0);
      // the press is itself one tick: the leaves have moved 1.4 m / 180
      expect(x0[0]! - left.position.x).toBeCloseTo(1.4 / 180, 4); expect(right.position.x - x0[1]!).toBeCloseTo(1.4 / 180, 4);
      const glow0 = sealGlow(u); expect(glow0).toBeGreaterThan(1);
      h.wait(1.5); draw(u, h, 1.5);
      expect(x0[0]! - left.position.x).toBeCloseTo(0.7, 1); expect(right.position.x - x0[1]!).toBeCloseTo(0.7, 1);
      expect(sealGlow(u)).toBe(0);
      h.wait(1.55); draw(u, h, 3.05);
      expect(h.m.pillarsFarDoorOpenProgress).toBe(1);
      expect(x0[0]! - left.position.x).toBeCloseTo(PILLARS_FAR_DOOR.slideDistanceM, 5);
      expect(right.position.x - x0[1]!).toBeCloseTo(1.4, 5);
      expect(legsInMesh(u)).toBe(4); // the beam still runs through the open door's place
    } finally { u.dispose(); }
  });
  it('in the escape night no leg of the beam is drawn; old callers that only switch the beam get all four or none', () => {
    const u = build();
    try {
      u.setBeamActive(true); u.update(0); expect(legsInMesh(u)).toBe(4);
      u.setBeamActive(false); u.update(0); expect(legsInMesh(u)).toBe(0);
      u.setBeamLegs(3); u.update(0); expect(legsInMesh(u)).toBe(3);
      u.setEscapeNight(true); u.update(0); expect(legsInMesh(u)).toBe(0); expect(u.getBeamLegsDrawn()).toBe(0);
    } finally { u.dispose(); }
  });
});

describe('hand-driven play: Blade Bridge (area 5)', () => {
  const runSeconds = BRIDGE_GUTTER_FIRE_SECONDS;
  const mk = () => { const h = new Hand('pillars_mirrors_aligned'); h.wait(3.1); h.walkTo(0, -55); return h; };
  const ready = () => { const c = mk(); c.walkTo(-1.75, -55.2); c.press(); c.walkTo(1.6, -55.2); c.press(); c.wait(6.1); c.walkTo(0, -55.9); return c; };
  it('walks through the open far door to the near ledge', () => {
    const h = mk();
    expect(atPoint(h, 0, -55)).toBe(true);
    expect(h.s.areaId).toBe('5');
    expect(h.prompts()).toEqual(['E: Light oil basin', 'E: Pull bridge chain']);
  });
  it('a step off the ledge with no bridge is a fall: back at the near ledge, tools kept', () => {
    const f = mk(); const r = f.walkTo(0, -57);
    expect(r.setBack).toBe('sb_bridge_fall');
    expect(f.pos()).toEqual([0, -3.5, -55]);
    expect(f.s.stateId).toBe('bridge_near_ledge');
    expect(f.tools().prybar).toBe('main_hand');
    expect(f.s.danger.flashRemainingSeconds).toBeGreaterThan(0.4);
  });
  it('lights the basin, pulls the chain while the fire still runs, and the bridge is level 6 s later', () => {
    const h = mk();
    h.walkTo(-1.75, -55.2);
    expect(h.press()).toBe('light_bridge_oil');
    expect([h.m.bridgeOilBasinLit, h.m.bridgeFarBowlsLit, h.s.stateId]).toEqual([true, false, 'bridge_lit']);
    h.walkTo(1.6, -55.2);
    expect(h.press()).toBe('pull_bridge_chain');
    expect(h.s.stateId).toBe('bridge_extended');
    h.wait(3); expect(h.m.bridgeSwingProgress).toBeLessThan(1);
    h.wait(3.1); expect(h.m.bridgeSwingProgress).toBe(1);
  });
  it('the gutter fire: 4 s from the basin to the two far bowls, as world/layout.json has it', () => {
    // the layout's own number, read from the walker's stop at the basin
    const layout = readFileSync(new URL('../../world/layout.json', import.meta.url), 'utf8');
    const said = /fire runs along the left wall to the two bowls (\d+(?:\.\d+)?) s/.exec(layout);
    expect(said).not.toBeNull();
    const runS = Number(said![1]);
    expect(runS).toBe(4);
    expect(BRIDGE_GUTTER_FIRE_SECONDS).toBe(runS);

    const h = mk();
    // unlit: no fire runs, however long the wait
    h.wait(6);
    expect([h.m.bridgeOilBasinLit, h.m.bridgeGutterFireProgress, h.m.bridgeFarBowlsLit]).toEqual([false, 0, false]);
    h.walkTo(-1.75, -55.2);
    const tick0 = h.s.tick;
    expect(h.press()).toBe('light_bridge_oil');
    // the press is itself one tick of the game
    let ticks = h.s.tick - tick0;
    expect(ticks).toBe(1);
    expect([h.m.bridgeOilBasinLit, h.m.bridgeFarBowlsLit]).toEqual([true, false]);
    expect(h.m.bridgeGutterFireProgress).toBeCloseTo(1 / (runS * HZ), 9);
    // one tick at a time: when the gutter's flame takes, when the bowls take, and that the fire only runs forward
    let gutterFlameAt = -1, last = 0;
    const far = BRIDGE_SMALL_SCORPIONS.length - 1;
    while (!h.m.bridgeFarBowlsLit && ticks < 10 * HZ) {
      h.step({}); ticks++;
      expect(h.m.bridgeGutterFireProgress).toBeGreaterThanOrEqual(last);
      last = h.m.bridgeGutterFireProgress;
      const drawn = bridgeFiresLitFlags(h.m.bridgeOilBasinLit, h.m.bridgeGutterFireProgress, h.m.bridgeFarBowlsLit);
      expect(drawn[0]).toBe(true);
      expect([drawn[2], drawn[3]]).toEqual([h.m.bridgeFarBowlsLit, h.m.bridgeFarBowlsLit]);
      if (gutterFlameAt < 0 && drawn[1]) gutterFlameAt = ticks;
      // the scorpion on the far ledge stays out until the bowls take
      expect(h.m.bridgeSmallScorpionsScattered[far]).toBe(h.m.bridgeFarBowlsLit);
    }
    expect(Math.abs(ticks / HZ - runS)).toBeLessThanOrEqual(1 / HZ + 1e-9);
    expect(h.m.bridgeGutterFireProgress).toBe(1);
    expect(gutterFlameAt / HZ).toBeGreaterThan(1.9);
    expect(gutterFlameAt / HZ).toBeLessThan(2.2);
    expect(bridgeFiresLitFlags(true, 1, true)).toEqual([true, true, true, true]);
    // they stay lit
    h.wait(5);
    expect([h.m.bridgeOilBasinLit, h.m.bridgeGutterFireProgress, h.m.bridgeFarBowlsLit]).toEqual([true, 1, true]);
  });
  it('the gutter fire keeps running through a fall and a pull of the chain; a view staged with the bowls lit shows the whole run', () => {
    const h = mk();
    h.walkTo(-1.75, -55.2);
    expect(h.press()).toBe('light_bridge_oil');
    const t0 = h.s.tick;
    h.walkTo(1.6, -55.2);
    expect(h.press()).toBe('pull_bridge_chain');
    // off the ledge with the bridge still swinging: a fall
    const r = h.walkTo(1.6, -57.5);
    expect(r.setBack).toBe('sb_bridge_fall');
    expect(h.m.bridgeOilBasinLit).toBe(true);
    const sinceS = (h.s.tick - t0) / HZ;
    expect(sinceS).toBeLessThan(runSeconds);
    expect(h.m.bridgeFarBowlsLit).toBe(false);
    expect(h.m.bridgeGutterFireProgress).toBeCloseTo(sinceS / runSeconds, 2);
    h.wait(runSeconds - sinceS + 0.05);
    expect([h.m.bridgeGutterFireProgress, h.m.bridgeFarBowlsLit]).toEqual([1, true]);

    // staged: bowls set lit by hand (as the still views do), one tick
    const v = mk();
    v.m.bridgeOilBasinLit = true; v.m.bridgeFarBowlsLit = true;
    expect(bridgeFiresLitFlags(true, v.m.bridgeGutterFireProgress, true)).toEqual([true, true, true, true]);
    v.step({});
    expect(v.m.bridgeGutterFireProgress).toBe(1);
  });
  it('pulls the chain in the dark from the right end of the ledge', () => {
    const d = mk(); d.walkTo(2.2, -55.2);
    expect(d.press()).toBe('pull_bridge_chain');
    expect(d.m.bridgeOilBasinLit).toBe(false);
  });
  it('a step onto the bridge while it still swings is a fall', () => {
    const g = mk(); g.walkTo(2.2, -55.2); g.press(); g.wait(1.5); g.walkTo(0, -55.9);
    expect(g.walkTo(0, -57).setBack).toBe('sb_bridge_fall');
  });
  it('crossing: some starts walk through clean, some meet a blade; a blade sends the walker back and the bridge and fires stay', () => {
    let clear = 0, hit = 0; let hitOne: Hand | null = null; let clearOne: Hand | null = null;
    for (let k = 0; k < 45; k += 3) {
      const c = ready(); c.wait(k / 10);
      const r = c.walkTo(0, -63.5);
      if (r.reached) { clear++; clearOne ??= c; } else { hit++; expect(r.setBack).toBe('sb_bridge_blade'); hitOne ??= c; }
    }
    expect(clear).toBeGreaterThan(0);
    expect(hit).toBeGreaterThan(0);
    const b = hitOne!;
    expect(b.pos()).toEqual([0, -3.5, -55]);
    expect([b.m.bridgeSwingProgress, b.m.bridgeChainPulled, b.m.bridgeOilBasinLit, b.m.bridgeFarBowlsLit]).toEqual([1, true, true, true]);
    expect([b.s.danger.lastSetBack!.cue, b.s.danger.lastSetBack!.returnCue]).toEqual(['U03', 'U06']);
    expect(b.tools().torch).toBe('other_hand(lit)');
    // the far ledge, then the key room's doorway
    const c = clearOne!;
    expect(c.walkTo(0, -66.4).reached).toBe(true);
    expect(c.s.areaId).toBe('6');
  });
  it('a step off the side of the level bridge is a fall', () => {
    const s = ready(); s.walkTo(0, -56.6);
    expect(s.walkTo(1.5, -56.6).setBack).toBe('sb_bridge_fall');
    expect(s.s.danger.lastSetBack!.cue).toBe('U05');
    expect(s.m.bridgeSwingProgress).toBe(1);
  });
  it('a tool let go over the shaft is out of reach and rides again after 8 s', () => {
    const t = mk(); t.walkTo(0, -55.7); t.face(0, -60);
    expect(t.drop()).toContain('drop_unreachable');
    t.wait(7.9); expect(t.tools().prybar).toBe('unreachable');
    t.wait(0.2); expect(t.tools().prybar).toBe('rides_at');
  });
});

describe('hand-driven play: Key Room (area 6)', () => {
  const mk = () => new Hand('bridge_far_ledge');
  const trapped = () => { const h = mk(); h.walkTo(0, -66.4); h.walkTo(-0.5, -67.2); expect(h.press()).toBe('take_key'); return h; };
  it('the key is taken by a press, the slabs shut in 1 s and stop the walker both ways', () => {
    const h = trapped();
    expect([h.m.keyRoomTrapActive, h.s.stateId, h.tools().key]).toEqual([true, 'keyroom_trap_active', 'rides_at']);
    // The key room's iron holder (`holder_keyroom`, [1.25, -66.8]) is within the 1.8 m desktop reach of this spot
    // and the torch is in a hand, so the let-go key's prompt shows beside the gears' prompt. Tomb Front seal
    // candidate's line (494lh re-cut): the iron holders answer the desktop keys.
    expect(h.prompts()).toEqual(['Q: Stand torch in holder', 'E: Jam gears with pry bar']);
    h.wait(1.05);
    expect(h.m.keyRoomDoorDropProgress).toBe(1);
    expect(h.walkTo(0, -65.0).reached).toBe(false); expect(h.w.z).toBeLessThan(-66.0);
    expect(h.walkTo(0, -70.6).reached).toBe(false); expect(h.w.z).toBeGreaterThan(-70.0);
  });
  it('the ceiling catches a walker who waits 35 s; the room is as first found and can be tried again', () => {
    const c = trapped();
    const secs = waitForSetBack(c);
    expect(secs).toBeGreaterThan(34.5); expect(secs).toBeLessThan(35.5);
    expect(c.s.danger.lastSetBack!.id).toBe('sb_keyroom_ceiling');
    expect([c.s.danger.lastSetBack!.cue, c.s.danger.lastSetBack!.returnCue]).toEqual(['U04', 'U06']);
    expect(c.pos()).toEqual([0, -3.5, -65]);
    expect(c.s.stateId).toBe('keyroom_entry');
    expect([c.tools().key, c.tools().prybar, c.tools().torch]).toEqual(['pedestal', 'rides_at', 'other_hand(lit)']);
    expect([c.m.keyRoomDoorDropProgress, c.m.keyRoomCeilingDropM, c.m.keyRoomTrapActive, c.m.keyRoomGearsJammed]).toEqual([0, 0, false, false]);
    expect(c.walkTo(-0.5, -67.2).reached).toBe(true);
    expect(c.press()).toBe('take_key');
  });
  it('the pry bar in the gears stops the ceiling, lifts both slabs in 3 s and comes back to the hand; the way on and the way back are open', () => {
    const h = trapped();
    expect(h.walkTo(-1.9, -68.8).reached).toBe(true);
    expect(h.press()).toBe('jam_gears');
    expect([h.m.keyRoomGearsJammed, h.m.keyRoomDoorsLockedOpen, h.s.stateId, h.tools().prybar]).toEqual([true, true, 'keyroom_unlocked', 'gear_recess']);
    const ceil = h.m.keyRoomCeilingDropM;
    h.wait(3.1);
    expect(h.m.keyRoomDoorDropProgress).toBe(0);
    expect(h.press()).toBe('pull_prybar_from_gears');
    expect([h.m.keyRoomGearsJammed, h.tools().prybar]).toEqual([false, 'main_hand']);
    expect(h.m.keyRoomCeilingDropM).toBe(ceil);
    expect(h.walkTo(0, -70.6).reached).toBe(true); expect(h.s.areaId).toBe('7');
    expect(h.walkTo(0, -65.0).reached).toBe(true); expect(h.s.areaId).toBe('5');
  });
  it('a pry bar left on the far ledge is behind the dropped slab: no jam until it rides again 8 s later', () => {
    const np = mk(); np.face(0, -60); np.drop();
    np.walkTo(0, -66.4); np.walkTo(-0.5, -67.2);
    expect(np.press()).toBe('take_key');
    np.walkTo(-1.9, -68.8);
    expect(np.press()).toBe('jam_gears_blocked');
    np.wait(1.1); expect(np.tools().prybar).toBe('unreachable');
    np.wait(8.0); expect(np.tools().prybar).toBe('rides_at');
    expect(np.press()).toBe('jam_gears');
  });
  it('a headset hand takes the key with a grip at the key, not with a trigger and not from 0.5 m off; a grip at range no longer jams the gears (Ruling 538tw)', () => {
    const v = mk(); v.walkTo(0, -66.4); v.walkTo(-0.5, -67.3);
    const keyAt = [...v.s.tools.positions.key] as [number, number, number];
    expect(Math.hypot(keyAt[0] - v.w.x, keyAt[2] - v.w.z)).toBeLessThan(0.8);
    expect(v.press({ hand: 'main', at: keyAt, useOnly: true })).toBe('none');
    expect(v.press({ hand: 'main', at: [keyAt[0], keyAt[1] + 0.5, keyAt[2]] })).toBe('none');
    expect(v.press({ hand: 'main', at: keyAt })).toBe('take_key');
    v.walkTo(-1.9, -68.8);
    // Ruling 538tw (job 494wb): with the pry bar on the belt a headset grip at range no longer jams the gears.
    expect(v.press({ hand: 'main', at: [v.w.x - 0.5, v.w.y + 1.2, v.w.z] })).not.toBe('jam_gears');
    expect([v.m.keyRoomGearsJammed, v.tools().prybar]).toEqual([false, 'rides_at']);
  });
});

describe('hand-driven play: the key message (walk state table line 239, config messages.neededLater)', () => {
  const said = (config.messages.neededLater as Array<{ thing: string; dropped: string }>).find((i) => i.thing === 'key')!.dropped;
  const { dropSeconds, dropFarM, returnSeconds, readDistanceM } = config.messages as Record<string, number>;
  type Words = { thing: string; kind: string; text: string; atReadingDistance: boolean; opacity?: number; worldPosition: number[] };
  const keyWords = (h: Hand): Words[] => (h.s.tools.activeMessages as unknown as Words[]).filter((w) => w.thing === 'key');
  const main = (h: Hand, dx: number, dy: number, dz: number): LiveHand => ({ hand: 'main', at: [h.w.x + dx, h.w.y + dy, h.w.z + dz] });
  /** The hand at the place where things ride on the walker (0.9 m above the floor under him). */
  const atRide = (h: Hand): LiveHand => main(h, 0, 0.9, 0);
  /**
   * The walker with the key in the main hand, by presses and hands only: key taken, gears jammed, slabs up. A hand at
   * the riding place takes what rides there in a set order (pry bar, brush, key), so the pry bar and the brush are
   * laid on the floor first.
   */
  const keyInHand = (): Hand => {
    const h = new Hand('bridge_far_ledge');
    h.walkTo(0, -66.4); h.walkTo(-0.5, -67.2);
    expect(h.press()).toBe('take_key');
    h.walkTo(-1.9, -68.8);
    expect(h.press()).toBe('jam_gears');
    h.wait(3.1);
    expect(h.press()).toBe('pull_prybar_from_gears');
    // clear of the pedestal (centre [-0.6, -68], 0.8 across)
    expect(h.walkTo(0.2, -69.2).reached).toBe(true);
    expect(h.tools()).toMatchObject({ torch: 'other_hand(lit)', prybar: 'main_hand', brush: 'rides_at', key: 'rides_at' });
    expect(h.drop(main(h, 0.6, 0.4, 0.3))).toBe('drop: Dropped prybar');
    expect(h.press(atRide(h))).toBe('pickup');
    expect(h.tools().brush).toBe('main_hand');
    expect(h.drop(main(h, -0.6, 0.4, -0.3))).toBe('drop: Dropped brush');
    expect(h.press(atRide(h))).toBe('pickup');
    expect(h.tools().key).toBe('main_hand');
    return h;
  };

  it('the numbers and the words are the config\'s: 3 s, 4 m, 8 s, 1.5 m, "Pick up the key."', () => {
    expect([said, dropSeconds, dropFarM, returnSeconds, readDistanceM]).toEqual(['Pick up the key.', 3, 4, 8, 1.5]);
  });
  it('no words while the key rides or is held; let go on the floor, the words stand above it from 3 s on', () => {
    const h = keyInHand();
    expect(keyWords(h)).toEqual([]);
    expect(h.drop(main(h, 0.5, 0.4, -0.2))).toBe('drop: Dropped key');
    expect(h.tools().key).toBe('ground');
    const keyAt = [...h.s.tools.positions.key];
    let ticks = 0;
    while (keyWords(h).length === 0 && ticks < 10 * HZ) { h.step({}); ticks++; }
    expect(ticks / HZ).toBeGreaterThanOrEqual(dropSeconds);
    expect(ticks / HZ).toBeLessThanOrEqual(dropSeconds + 2 / HZ);
    const words = keyWords(h);
    expect(words.length).toBe(1);
    expect([words[0].kind, words[0].text, words[0].atReadingDistance]).toEqual(['dropped_above', said, false]);
    // above the key, on its own spot
    expect(Math.hypot(words[0].worldPosition[0] - keyAt[0], words[0].worldPosition[2] - keyAt[2])).toBeLessThan(0.05);
    expect(words[0].worldPosition[1] - keyAt[1]).toBeGreaterThan(0.3);
    // they stay while the walker stands by
    h.wait(10);
    expect(keyWords(h).map((w) => w.kind)).toEqual(['dropped_above']);
    expect(h.tools().key).toBe('ground');
  });
  it('past 4 m the words come once at reading distance, stand, fade and are gone; back within 4 m they stand above the key; a hand takes the key and they go', () => {
    const h = keyInHand();
    h.drop(main(h, 0.5, 0.4, -0.2));
    const keyAt = [...h.s.tools.positions.key];
    h.wait(dropSeconds + 0.1);
    expect(keyWords(h).map((w) => w.kind)).toEqual(['dropped_above']);
    // on through the far doorway, one tick at a time
    let farFrom = -1, farTo = -1, firstFarDist = 0, eyeToWords = 0; const opacities: number[] = [];
    for (let t = 0; t < 14 * HZ; t++) {
      h.face(0, -85); h.step({ forward: t < 5.5 * HZ ? 1 : 0 });
      const words = keyWords(h);
      const dist = Math.hypot(h.w.x - keyAt[0], h.w.y - keyAt[1], h.w.z - keyAt[2]);
      if (words.length && words[0].kind === 'dropped_far_once') {
        if (farFrom < 0) {
          farFrom = t; firstFarDist = dist;
          expect(words[0].text).toBe(said);
          expect(words[0].atReadingDistance).toBe(true);
          const p = words[0].worldPosition;
          eyeToWords = Math.hypot(p[0] - h.w.x, p[1] - (h.w.y + n.eyeHeightM), p[2] - h.w.z);
        }
        opacities.push(words[0].opacity ?? 1);
        expect(farTo).toBe(-1); // once only
      } else if (farFrom >= 0 && farTo < 0) {
        farTo = t;
      }
      if (dist <= dropFarM) expect(words.map((w) => w.kind)).toEqual(['dropped_above']);
      if (farTo >= 0) expect(words).toEqual([]);
    }
    expect(firstFarDist).toBeGreaterThan(dropFarM);
    expect(firstFarDist).toBeLessThan(dropFarM + 0.05);
    expect(eyeToWords).toBeGreaterThan(readDistanceM - 0.2);
    expect(eyeToWords).toBeLessThan(readDistanceM + 0.2);
    expect((farTo - farFrom) / HZ).toBeGreaterThan(2.9);
    expect((farTo - farFrom) / HZ).toBeLessThan(3.1);
    expect(opacities[0]).toBe(1);
    expect(opacities[opacities.length - 1]).toBeLessThan(0.1);
    expect(h.s.areaId).toBe('7');
    // back to the key
    expect(h.walkTo(0, -69.6).reached).toBe(true);
    expect(keyWords(h).map((w) => [w.kind, w.text])).toEqual([['dropped_above', said]]);
    expect(h.press({ hand: 'main', at: [keyAt[0], keyAt[1], keyAt[2]] })).toBe('pickup');
    expect(h.tools().key).toBe('main_hand');
    expect(keyWords(h)).toEqual([]);
    expect(h.drop(atRide(h))).toBe('holster: key rides on the walker');
    expect(h.tools().key).toBe('rides_at');
    h.wait(5);
    expect(keyWords(h)).toEqual([]);
  });
  it('desktop keys: the press takes the key back from the floor within 3.2 m, and the words go', () => {
    const h = keyInHand();
    h.drop(main(h, 0.5, 0.4, -0.2));
    h.wait(dropSeconds + 0.1);
    expect(keyWords(h).length).toBe(1);
    // the pry bar and the brush lie nearer the walker's back; the press takes the nearest thing first. Since the
    // join 494kq a press with the lit torch within 2.0 m of an unlit key room wall torch lights that torch first
    // (the Key Room's rule, `keyRoomWallTorchInReach`): there are two, so at most two such presses come before.
    const taken: string[] = [];
    for (let k = 0; k < 5 && h.tools().key === 'ground'; k++) {
      const a = h.press();
      taken.push(a);
      if (a === 'pickup' && h.tools().key === 'ground') h.drop(main(h, 0, 0.9, 0));
    }
    expect(taken.every((a) => a === 'pickup' || a === 'light_keyroom_torch')).toBe(true);
    expect(taken.filter((a) => a === 'light_keyroom_torch').length).toBeLessThanOrEqual(2);
    expect(taken[taken.length - 1]).toBe('pickup');
    expect(h.tools().key).not.toBe('ground');
    expect(keyWords(h)).toEqual([]);
  });
  it('the key let go into the wall is out of reach: no words, and it rides in the satchel again after 8 s', () => {
    const h = keyInHand();
    expect(h.walkTo(0.95, -68.2).reached).toBe(true);
    const r = h.drop(main(h, 0.7, 1.0, 0));
    expect(r).toContain('drop_unreachable');
    expect(h.tools().key).toBe('unreachable');
    let ticks = 0;
    while (h.tools().key === 'unreachable' && ticks < 20 * HZ) { h.step({}); ticks++; expect(keyWords(h)).toEqual([]); }
    expect(ticks / HZ).toBeGreaterThanOrEqual(returnSeconds);
    expect(ticks / HZ).toBeLessThanOrEqual(returnSeconds + 2 / HZ);
    expect(h.tools().key).toBe('rides_at');
    h.wait(5);
    expect(keyWords(h)).toEqual([]);
  });
});

describe('hand-driven play: the escape through the Key Room, the Blade Bridge and the Hall of Pillars', () => {
  const mk = () => new Hand('escape_keyroom_start');
  it('running or walking straight out is never caught: blades fall ahead, the span goes behind, three columns are counted', () => {
    for (const run of [true, false]) {
      const h = mk();
      expect([h.m.keyRoomDoorDropProgress, h.m.pillarsFarDoorOpenProgress, h.m.bridgeSwingProgress, h.tools().mask]).toEqual([0, 1, 1, 'main_hand']);
      for (const z of [-68, -65, -64]) expect(h.walkTo(0, z, run).reached).toBe(true);
      expect(h.m.bladeFallen[3]).toBe(true);
      expect(h.walkTo(0, -59.5, run).reached).toBe(true);
      expect(h.m.bladeFallen).toEqual([true, true, true, true]);
      expect(h.walkTo(0, -53, run).reached).toBe(true);
      expect(h.m.escapeBridgeSegmentsBroken).toBe(5);
      expect(h.walkTo(0, -28, run, 120).reached).toBe(true);
      expect(h.m.escapePillarsFallen).toBe(3);
      expect(h.s.danger.setBackCount).toBe(0);
      expect(h.s.danger.fallingPieceHits.length).toBe(0);
    }
  });
  it('key room: a walker who stops is caught by the sand and set back to the far door; the doors stay open', () => {
    const k = mk(); k.walkTo(0, -68, true);
    const secs = waitForSetBack(k);
    expect(secs).toBeGreaterThan(17); expect(secs).toBeLessThan(21);
    expect(k.s.danger.lastSetBack!.id).toBe('sb_escape_keyroom');
    expect(k.pos()).toEqual([0, -3.5, -70]);
    expect([k.m.keyRoomDoorDropProgress, k.tools().mask]).toEqual([0, 'main_hand']);
    expect(k.m.escapeSandLevelM.keyroom).toBeLessThan(0.05);
    expect(k.walkTo(0, -65, true).reached).toBe(true);
  });
  it('bridge room: sand on the far ledge, a stop on the span, a turn back and a step off the side all set back to the far-ledge door with the bridge whole', () => {
    const l = mk(); l.walkTo(0, -65, true); l.walkTo(0, -64.2, true);
    waitForSetBack(l);
    expect(l.s.danger.lastSetBack!.id).toBe('sb_escape_bridge_sand');
    expect(l.pos()).toEqual([0, -3.5, -65]);
    const sp = mk(); sp.walkTo(0, -65, true); sp.walkTo(0, -60, true);
    expect(sp.m.escapeBridgeSegmentsBroken).toBeGreaterThan(0);
    const secs = waitForSetBack(sp);
    expect(secs).toBeGreaterThan(2.4); expect(secs).toBeLessThan(2.8);
    expect([sp.s.danger.lastSetBack!.id, sp.s.danger.lastSetBack!.cue]).toEqual(['sb_escape_bridge_fall', 'U05']);
    expect(sp.pos()).toEqual([0, -3.5, -65]);
    expect([sp.m.escapeBridgeSegmentsBroken, sp.m.bladeFallen, sp.tools().mask]).toEqual([0, [false, false, false, false], 'main_hand']);
    const tb = mk(); tb.walkTo(0, -65, true); tb.walkTo(0, -59, true);
    expect(tb.walkTo(0, -63.4, true).setBack).toBe('sb_escape_bridge_fall');
    const os = mk(); os.walkTo(0, -65, true); os.walkTo(0, -60, true);
    expect(os.walkTo(1.6, -59.9, true).setBack).toBe('sb_escape_bridge_fall');
  });
  it('hall: a walker who stops is caught and set back to the far door with the column count at 0; back to the shaft is the same set-back', () => {
    const p = mk(); p.walkTo(0, -65, true); p.walkTo(0, -53, true); p.walkTo(0, -40, true);
    expect(p.m.escapePillarsFallen).toBe(2);
    const secs = waitForSetBack(p);
    expect(secs).toBeGreaterThan(18); expect(secs).toBeLessThan(21);
    expect(p.s.danger.lastSetBack!.id).toBe('sb_escape_pillars');
    expect(p.pos()).toEqual([0, -3.5, -53]);
    expect([p.m.escapePillarsFallen, p.m.escapeBridgeSegmentsBroken, p.tools().mask]).toEqual([0, 5, 'main_hand']);
    const b = mk(); b.walkTo(0, -65, true); b.walkTo(0, -52, true);
    expect(b.walkTo(0, -57, true).setBack).toBe('sb_escape_pillars');
  });
});

describe('hand-driven play: small scorpions of the hall and the bridge room (walk state table: scatter away from walker\'s light)', () => {
  const bits = (flags: readonly boolean[]) => flags.map((f) => (f ? 1 : 0)).join('');
  const nearest = (h: Hand, specs: ReadonlyArray<{ homePos: readonly number[] }>, i: number) =>
    Math.hypot(h.w.x - specs[i].homePos[0], h.w.z - specs[i].homePos[2]);

  it('hall, troughs unlit: each one stays out until the walker\'s lit torch is within reach of it, then runs; none comes back', () => {
    const h = new Hand('pillars_entry');
    expect(h.tools().torch).toBe('other_hand(lit)');
    expect(bits(h.m.pillarsSmallScorpionsScattered)).toBe('0000');
    const seen: string[] = ['0000'];
    const ranAt: number[] = [];
    // down the middle of the aisle, one tick at a time
    for (let t = 0; t < 40 * HZ && h.w.z > -52; t++) {
      h.face(0, -52.5); h.step({ forward: 1 });
      const now = bits(h.m.pillarsSmallScorpionsScattered);
      if (now !== seen[seen.length - 1]) {
        seen.push(now);
        const i = [...now].findIndex((c, k) => c === '1' && seen[seen.length - 2][k] === '0');
        ranAt[i] = nearest(h, PILLARS_SMALL_SCORPIONS, i);
      }
    }
    expect(seen).toEqual(['0000', '1000', '1100', '1110', '1111']);
    for (const d of ranAt) {
      expect(d).toBeLessThanOrEqual(SMALL_SCORPION_LIGHT_REACH_M);
      expect(d).toBeGreaterThan(SMALL_SCORPION_LIGHT_REACH_M - 0.05); // one tick's walk is 0.022 m
    }
    expect(h.m.pillarsOilLit).toBe(false);
    // back to the entry: they stay in the dark
    h.walkTo(0, -29);
    expect(bits(h.m.pillarsSmallScorpionsScattered)).toBe('1111');
    expect(bits(h.m.bridgeSmallScorpionsScattered)).toBe('000');
  });
  it('hall, troughs lit from the entry: the fire sends them off one after another as it runs round the hall', () => {
    const h = new Hand('pillars_entry');
    h.walkTo(-1.6, -29.6);
    expect(bits(h.m.pillarsSmallScorpionsScattered)).toBe('0000'); // the nearest is 3.8 m off
    expect(h.press()).toBe('light_pillars_oil');
    const seen: string[] = []; const atS: number[] = [];
    for (let t = 0; t <= 6.2 * HZ; t++) {
      h.wait(1 / HZ);
      const now = bits(h.m.pillarsSmallScorpionsScattered);
      if (now !== seen[seen.length - 1]) { seen.push(now); atS.push(t / HZ); }
    }
    // down the left trough (scorpions 1 and 3), across the far end, back up the right trough (4, then 2)
    expect(seen).toEqual(['0000', '1000', '1010', '1011', '1111']);
    expect(atS[1]).toBeGreaterThan(0.3);
    expect(atS[2]).toBeLessThan(2.6);    // the left trough burns whole by 2.6 s
    expect(atS[3]).toBeGreaterThan(3.1); // the right trough starts after 3.1 s
    expect(atS[4]).toBeLessThan(6);
  });
  it('bridge room: the two on the near ledge run as the walker\'s torch comes through the door; the one on the far ledge runs when the bowls take fire', () => {
    const h = new Hand('pillars_mirrors_aligned'); h.wait(3.1);
    h.walkTo(0, -52.5);
    expect(h.s.areaId).toBe('4');
    expect(bits(h.m.bridgeSmallScorpionsScattered)).toBe('000');
    h.walkTo(0, -55);
    expect(h.s.areaId).toBe('5');
    expect(bits(h.m.bridgeSmallScorpionsScattered)).toBe('110');
    expect(nearest(h, BRIDGE_SMALL_SCORPIONS, 2)).toBeGreaterThan(SMALL_SCORPION_LIGHT_REACH_M);
    h.walkTo(-1.75, -54.9);
    expect(h.press()).toBe('light_bridge_oil');
    h.wait(4.1);
    expect(h.m.bridgeFarBowlsLit).toBe(true);
    expect(bits(h.m.bridgeSmallScorpionsScattered)).toBe('111');
  });
  it('bridge room, basin left unlit: the one on the far ledge runs only when the walker\'s torch reaches it; a fall or a blade brings none back', () => {
    const h = new Hand('pillars_mirrors_aligned'); h.wait(3.1); h.walkTo(0, -55);
    h.walkTo(2.2, -55.1);
    expect(h.press()).toBe('pull_bridge_chain');
    h.wait(6.2);
    expect(h.m.bridgeOilBasinLit).toBe(false);
    expect(bits(h.m.bridgeSmallScorpionsScattered)).toBe('110');
    // a step off the ledge beside the bridge: a fall, back on the near ledge
    const sb0 = h.s.danger.setBackCount;
    h.walkTo(1.9, -57.5);
    expect(h.s.danger.setBackCount).toBe(sb0 + 1);
    expect(bits(h.m.bridgeSmallScorpionsScattered)).toBe('110');
    // across, as many tries as the blades ask for
    let across = false;
    for (let k = 0; k < 12 && !across; k++) {
      h.walkTo(0, -55.5); h.wait(0.37 * k);
      let far = false;
      for (let t = 0; t < 12 * HZ; t++) {
        const before = h.s.danger.setBackCount;
        h.face(0, -64.2); h.step({ forward: 1 });
        if (h.s.danger.setBackCount !== before) break;
        if (!far && h.w.z < -58 && h.w.z > -60) expect(bits(h.m.bridgeSmallScorpionsScattered)).toBe('110');
        if (h.w.z < -63.8) { across = true; break; }
        far = h.w.z < -60;
      }
    }
    expect(across).toBe(true);
    expect(bits(h.m.bridgeSmallScorpionsScattered)).toBe('111');
  });
});

describe('hand-driven play: one walk from the hall\'s entry to the gallery door', () => {
  it('troughs, four mirrors, far door, basin, chain, bridge, key, gears and both slabs, by live steps and presses only', () => {
    const h = new Hand('pillars_entry');
    h.walkTo(-1.6, -29.6); expect(h.press()).toBe('light_pillars_oil');
    for (const [, x, z] of MIRROR_STANDS) { expect(h.walkTo(x, z).reached).toBe(true); h.press(); }
    expect(h.m.sunBeamHitsSeal).toBe(true);
    h.walkTo(0, -50); h.wait(3.05);
    expect(h.walkTo(0, -55).reached).toBe(true);
    h.walkTo(-1.75, -55.2); expect(h.press()).toBe('light_bridge_oil');
    h.walkTo(1.6, -55.2); expect(h.press()).toBe('pull_bridge_chain');
    h.wait(6.1);
    let tries = 0; let across = false;
    while (!across && tries < 12) {
      tries++;
      h.walkTo(0, -55.9);
      across = h.walkTo(0, -63.5).reached;
      if (!across) { expect(h.s.danger.lastSetBack!.id).toBe('sb_bridge_blade'); h.wait(0.5 * tries); } // Ruling 538qd, the blades swing 1.75 m: 0.5 s more each try (was 0.4 s)
    }
    expect(across).toBe(true);
    expect(tries).toBeLessThan(6);
    expect(h.walkTo(0, -66.4).reached).toBe(true);
    h.walkTo(-0.5, -67.2); expect(h.press()).toBe('take_key');
    h.walkTo(-1.9, -68.8); expect(h.press()).toBe('jam_gears');
    h.wait(3.1);
    expect(h.press()).toBe('pull_prybar_from_gears');
    expect(h.walkTo(0, -70.6).reached).toBe(true);
    expect(h.s.areaId).toBe('7');
    expect([h.tools().key, h.tools().prybar, h.tools().torch]).toEqual(['rides_at', 'main_hand', 'other_hand(lit)']);
  });
});

import { describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import { SOUND_PACK_INDEX, hasPackCue } from './packs';
import { SoundEngine } from './soundEngine';
import { SoundEventRouter, footstepCueForState } from './soundEvents';

function makeSim() {
  return new WalkSimulation(showcaseConfig.seed);
}

describe('Ruling 538nx/538rc/538uf + Stop 2: live-game sound packs & event routing (174 cues)', () => {
  it('audio/packs.json holds all 174 live-game cues in multi-sound packs under 6,000,000 B', () => {
    expect(SOUND_PACK_INDEX.cueCount).toBe(174);
    expect(SOUND_PACK_INDEX.totalBytes).toBeLessThan(6_000_000);
    expect(Object.keys(SOUND_PACK_INDEX.packs).length).toBeGreaterThanOrEqual(2);
    for (const pack of Object.values(SOUND_PACK_INDEX.packs)) {
      // kit/12-SOUND.md §10: no single-sound packs
      expect(pack.cueCount).toBeGreaterThanOrEqual(2);
      expect(pack.bytes).toBeGreaterThan(0);
    }
    expect(hasPackCue('U01')).toBe(false);
    expect(hasPackCue('U02')).toBe(false);
    for (const id of ['A01', 'A05', 'A07', 'A10', 'A15', 'A16', 'A17', 'A22', 'C02', 'C07', 'C08', 'E01', 'E08', 'E11', 'F05', 'F09', 'M08', 'M14', 'M16', 'M17', 'M30', 'M31', 'P09', 'P19', 'P24', 'U05']) {
      expect(hasPackCue(id)).toBe(true);
    }
  });

  it('plays footsteps once per stepLengthM on each surface and stays silent when idle', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    // Standing still emits zero footsteps
    const idleRes = router.step(prev, sim.snapshot());
    expect(idleRes.plays.filter((p) => p.reason === 'footstep')).toHaveLength(0);

    // Walk 0.75 m on camp wooden boards (x=22, z=53) -> F03 once
    sim.state.walker.x = 22.0;
    sim.state.walker.z = 53.0;
    prev = sim.snapshot();
    sim.state.walker.z = 52.25;
    const step1 = router.step(prev, sim.snapshot());
    expect(step1.plays.filter((p) => p.reason === 'footstep').map((p) => p.cue)).toEqual(['F03']);

    // Same frame repeated -> zero footsteps (plays once, not twice)
    const repeat = router.step(sim.snapshot(), sim.snapshot());
    expect(repeat.plays.filter((p) => p.reason === 'footstep')).toHaveLength(0);

    // Verify surface routing across areas (including F05 sand-on-stone and F09 running on stone)
    sim.state.areaId = '1'; sim.state.walker.x = 12; sim.state.walker.z = 45;
    expect(footstepCueForState(sim.state)).toBe('F01');
    sim.state.areaId = '2';
    expect(footstepCueForState(sim.state)).toBe('F02');
    sim.state.areaId = '3';
    expect(footstepCueForState(sim.state)).toBe('F05');
    sim.state.areaId = '4';
    expect(footstepCueForState(sim.state)).toBe('F04');
    sim.state.areaId = '5';
    expect(footstepCueForState(sim.state)).toBe('F06');
    sim.state.areaId = '8';
    expect(footstepCueForState(sim.state)).toBe('F07');
    sim.state.areaId = '4'; sim.state.mechanisms.escapeActive = true;
    expect(footstepCueForState(sim.state)).toBe('F09');
    sim.state.areaId = '3'; sim.state.mechanisms.escapeActive = true;
    expect(footstepCueForState(sim.state)).toBe('F10');
  });

  it('plays each tool, pick-up, fire, creature, mechanism, and escape event exactly once at the right transition', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    const expectOnce = (mutate: () => void, expectedCue: string) => {
      prev = sim.snapshot();
      mutate();
      const next = sim.snapshot();
      const hit = router.step(prev, next);
      expect(hit.plays.map((p) => p.cue)).toContain(expectedCue);
      // Stepping again with no further transition must NOT replay the one-shot cue
      const after = router.step(next, next);
      expect(after.plays.map((p) => p.cue)).not.toContain(expectedCue);
    };

    expectOnce(() => { sim.state.tools.inventory.prybar.location = 'main_hand'; }, 'H01');
    expectOnce(() => { sim.state.tools.inventory.torch.location = 'other_hand'; }, 'H23');
    expectOnce(() => { sim.state.tools.inventory.torch.lit = true; }, 'H15');
    expectOnce(() => { sim.state.tools.inventory.torch.location = 'door_seal_holder'; }, 'H19');
    expectOnce(() => { sim.state.tools.inventory.torch.location = 'main_hand'; }, 'H20');
    expectOnce(() => { sim.state.tools.inventory.disc.location = 'rides_at'; }, 'P04');
    expectOnce(() => { sim.state.mechanisms.campMapLocation = 'main_hand'; }, 'P01');
    expectOnce(() => { sim.state.mechanisms.campClosedCratesOpened = 1; }, 'H09');
    expectOnce(() => { sim.state.mechanisms.doorSunDiscFitted = true; }, 'M01');
    expectOnce(() => { sim.state.mechanisms.doorSunDiscTurned = true; }, 'M02');
    expectOnce(() => { sim.state.mechanisms.tombDoorOpenProgress = 0.2; }, 'M04');
    expectOnce(() => { sim.state.mechanisms.tombDoorOpenProgress = 1.0; }, 'M06');
    expectOnce(() => { sim.state.mechanisms.rampBrazierLit = true; }, 'H18');
    expectOnce(() => { sim.state.mechanisms.rampWallTorchesLit[0] = true; }, 'H17');
    expectOnce(() => { sim.state.mechanisms.dartStonePressed = true; }, 'M08');
    expectOnce(() => { sim.state.mechanisms.dartsFired = true; }, 'M09');
    expectOnce(() => { sim.state.mechanisms.pillarsOilLit = true; }, 'M28');
    expectOnce(() => { sim.state.mechanisms.mirrorsAligned[0] = true; }, 'M11');
    expectOnce(() => { sim.state.mechanisms.pillarsFarDoorOpenProgress = 0.1; }, 'M14');
    expectOnce(() => { sim.state.mechanisms.treasurySmallCreaturesScattered = true; }, 'C02');
    expectOnce(() => { sim.state.mechanisms.treasuryChestOpened = true; }, 'H10');
    expectOnce(() => { sim.state.mechanisms.treasuryJewelTaken = true; }, 'P19');
    expectOnce(() => { sim.state.mechanisms.treasuryWallBrushed = true; }, 'H26');
    expectOnce(() => { sim.state.mechanisms.bridgeChainPulled = true; }, 'M15');
    expectOnce(() => { sim.state.mechanisms.bridgeSwingProgress = 0.2; }, 'M16');
    expectOnce(() => { sim.state.mechanisms.bridgeSwingProgress = 1.0; }, 'M17');
    expectOnce(() => { sim.state.mechanisms.keyTaken = true; }, 'P24');
    expectOnce(() => { sim.state.mechanisms.keyRoomTrapActive = true; }, 'M23');
    expectOnce(() => { sim.state.mechanisms.keyRoomDoorsDropped = true; }, 'M22');
    expectOnce(() => { sim.state.mechanisms.keyRoomDoorsLockedOpen = true; }, 'M26');
    expectOnce(() => { sim.state.mechanisms.keyRoomGearsJammed = true; }, 'M24');
    expectOnce(() => { sim.state.mechanisms.keyRoomGearsJammed = false; }, 'M35');
    expectOnce(() => { sim.state.mechanisms.scorpionEmerged = true; }, 'C03');
    expectOnce(() => { sim.state.mechanisms.scorpionTailRaised = true; }, 'C05');
    expectOnce(() => { sim.state.mechanisms.scorpionTailRaised = false; }, 'C09');
    expectOnce(() => { sim.state.mechanisms.scorpionHitsTaken = 1; }, 'H08');
    expectOnce(() => { sim.state.mechanisms.scorpionHitsTaken = 2; }, 'C10');
    expectOnce(() => { sim.state.mechanisms.scorpionDefeated = true; }, 'C12');
    expectOnce(() => { sim.state.mechanisms.rampSmallCreaturesScattered = true; }, 'C01');
    expectOnce(() => { sim.state.mechanisms.sarcophagusUnlocked = true; }, 'M31');
    expectOnce(() => { sim.state.mechanisms.sarcophagusLidOpenProgress = 0.1; }, 'M32');
    expectOnce(() => { sim.state.mechanisms.sarcophagusLidOpenProgress = 0.8; }, 'M33');
    expectOnce(() => { sim.state.mechanisms.sarcophagusLidOpenProgress = 1.0; }, 'M36');
    expectOnce(() => { sim.state.mechanisms.maskLifted = true; }, 'P25');
    expectOnce(() => { sim.state.mechanisms.escapeActive = true; }, 'E03');
    expectOnce(() => { sim.state.mechanisms.escapeKingsToppled = 1; }, 'E07');
    expectOnce(() => { sim.state.mechanisms.escapePillarsFallen = 1; }, 'E10');
    expectOnce(() => { sim.state.mechanisms.bladeFallen[0] = true; }, 'E08');
    expectOnce(() => { sim.state.mechanisms.escapeTombFrontCollapseProgress = 0.2; }, 'E13');
  });

  it('plays set-back cues (U03/U05) and return cue (U06) once, and never plays U01/U02 for messages', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    // Chasm fall set-back -> U05
    sim.state.danger.setBackCount = 1;
    sim.state.danger.flashRemainingSeconds = 0.5;
    sim.state.danger.lastSetBack = {
      id: 'bridge_fall',
      cause: 'a fall',
      unit: 'bridge',
      cue: 'U05',
      returnCue: 'U06',
      fromStateId: 'bridge_crossing',
      returnStateId: 'bridge_entry',
      setBackPosition: [0, -3.5, -52],
      tick: 10,
    };
    const r1 = router.step(prev, sim.snapshot());
    expect(r1.plays.map((p) => p.cue)).toEqual(['U05']);

    // Return when flash ends -> U06 once
    prev = sim.snapshot();
    sim.state.danger.flashRemainingSeconds = 0;
    const r2 = router.step(prev, sim.snapshot());
    expect(r2.plays.map((p) => p.cue)).toEqual(['U06']);

    // Pick-up message appearing emits ZERO sound (messages.sound === 'none')
    prev = sim.snapshot();
    sim.state.tools.activeMessages.push({
      id: 'msg1',
      text: 'Pry bar',
      worldPosition: [0, 1.5, 0],
      remainingSeconds: 3,
      fixedToScreen: false,
      sound: 'none',
    } as never);
    const r3 = router.step(prev, sim.snapshot());
    expect(r3.plays).toHaveLength(0);
  });

  it('activates area beds and moving mechanism loops only while active', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    sim.state.areaId = '1';
    const r0 = router.step(null, sim.snapshot());
    expect(r0.loops.map((l) => l.cue)).toContain('A01');
    expect(r0.loops.map((l) => l.cue)).toContain('A05');

    let prev = sim.snapshot();
    sim.state.areaId = '2';
    sim.state.tools.inventory.torch.lit = true;
    sim.state.tools.inventory.torch.location = 'main_hand';
    sim.state.mechanisms.tombDoorOpenProgress = 0.5;
    const r1 = router.step(prev, sim.snapshot());
    const cues1 = r1.loops.map((l) => l.cue);
    expect(cues1).toContain('A04');
    expect(cues1).toContain('A07');
    expect(cues1).toContain('M05');
    expect(cues1).not.toContain('A01');

    // Key room active trap -> A16 + A17 (M24 is the pry-bar-jams-gears one-shot, not a ceiling loop)
    prev = sim.snapshot();
    sim.state.areaId = '6';
    sim.state.mechanisms.tombDoorOpenProgress = 1.0;
    sim.state.mechanisms.keyRoomTrapActive = true;
    sim.state.mechanisms.keyRoomCeilingDropM = 0.4;
    const r2 = router.step(prev, sim.snapshot());
    const cues2 = r2.loops.map((l) => l.cue);
    expect(cues2).toContain('A16');
    expect(cues2).toContain('A17');
    expect(cues2).not.toContain('M24');
    expect(cues2).not.toContain('A04');

    // Escape night desert back at camp -> A22
    prev = sim.snapshot();
    sim.state.areaId = '1';
    sim.state.mechanisms.escapeActive = true;
    const r3 = router.step(prev, sim.snapshot());
    expect(r3.loops.map((l) => l.cue)).toContain('A22');
  });

  it('Ruling 538rb: routes pry-bar swing (H04), scorpion footfalls (C04), and crushed set-back (U04)', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    // Pry-bar swing without hitting scorpion -> H04 (not H01 crate lift)
    sim.state.events.push({ tick: 1, elapsedSeconds: 0.1, detail: 'Desktop pry bar: swing' } as never);
    const rSwing = router.step(prev, sim.snapshot());
    expect(rSwing.plays.map((p) => p.cue)).toContain('H04');
    expect(rSwing.plays.map((p) => p.cue)).not.toContain('H01');

    // Scorpion walking while emerged -> C04 footfalls
    prev = sim.snapshot();
    sim.state.mechanisms.scorpionEmerged = true;
    sim.state.mechanisms.scorpionPosition = [0, -3.5, -80];
    prev = sim.snapshot();
    router.step(prev, prev);
    sim.state.mechanisms.scorpionPosition = [0, -3.5, -79.0];
    const rScorpWalk = router.step(prev, sim.snapshot());
    expect(rScorpWalk.plays.map((p) => p.cue)).toContain('C04');

    // Crushed set-back -> U04
    prev = sim.snapshot();
    sim.state.danger.setBackCount = 1;
    sim.state.danger.lastSetBack = {
      id: 'ceiling_crush',
      cause: 'crushed',
      unit: 'keyroom',
      cue: 'U04',
      returnCue: 'U06',
      fromStateId: 'keyroom_trap',
      returnStateId: 'keyroom_entry',
      setBackPosition: [0, -3.5, -66],
      tick: 20,
    };
    const rCrush = router.step(prev, sim.snapshot());
    expect(rCrush.plays.map((p) => p.cue)).toEqual(['U04']);
  });

  it('Ruling 538rc: routes all 11 new Must SFX, all 9 new Must beds, plus H16/P26/P27', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    const expectPlay = (mutate: () => void, cue: string) => {
      prev = sim.snapshot();
      mutate();
      const res = router.step(prev, sim.snapshot());
      expect(res.plays.map((p) => p.cue)).toContain(cue);
    };

    // H02 / H03 (pry bar belt loop), H16 (torch moved through air), P29 (satchel), P26/P27 (mask set down/dropped)
    sim.state.tools.inventory.prybar.location = 'main_hand';
    expectPlay(() => { sim.state.tools.inventory.prybar.location = 'rides_at'; }, 'H02');
    expectPlay(() => { sim.state.tools.inventory.prybar.location = 'main_hand'; }, 'H03');

    sim.state.tools.inventory.torch.location = 'main_hand';
    sim.state.tools.inventory.torch.lit = true;
    expectPlay(() => { sim.state.walker.yaw += 0.6; }, 'H16');

    expectPlay(() => { sim.state.tools.inventory.disc.location = 'rides_at'; }, 'P29');
    sim.state.tools.inventory.mask.location = 'main_hand';
    expectPlay(() => { sim.state.tools.inventory.mask.location = 'sarcophagus'; }, 'P26');
    sim.state.tools.inventory.mask.location = 'main_hand';
    expectPlay(() => { sim.state.tools.inventory.mask.location = 'ground'; }, 'P27');

    // Remaining new Must SFX: M03, M12, P16, M25, H24, E04, E09, E14
    expectPlay(() => { sim.state.mechanisms.doorSunDiscTurned = true; }, 'M03');
    expectPlay(() => { sim.state.mechanisms.mirrorsAligned[0] = true; }, 'M12');
    expectPlay(() => { sim.state.mechanisms.treasuryJewelTaken = true; }, 'P16');
    expectPlay(() => { sim.state.mechanisms.keyRoomGearsJammed = true; }, 'M25');
    sim.state.mechanisms.scorpionEmerged = true;
    expectPlay(() => { sim.state.mechanisms.scorpionHitsTaken = 1; }, 'H24');
    expectPlay(() => { sim.state.mechanisms.escapeActive = true; }, 'E04');
    expectPlay(() => { sim.state.mechanisms.bladeFallen[0] = true; }, 'E09');
    sim.state.mechanisms.escapeTombFrontCollapseProgress = 0.5;
    expectPlay(() => { sim.state.mechanisms.escapeTombFrontCollapseProgress = 1.0; }, 'E14');

    // All 9 new Must beds: A02, A03, A06, A09, A11, A14, A18, A20, A21
    const loopsFor = (mutate: () => void) => {
      prev = sim.snapshot();
      mutate();
      return router.step(prev, sim.snapshot()).loops.map((l) => l.cue);
    };
    expect(loopsFor(() => { sim.state.areaId = '1'; })).toContain('A02');
    expect(loopsFor(() => { sim.state.areaId = '2'; })).toContain('A03');
    expect(loopsFor(() => { sim.state.areaId = '3'; sim.state.mechanisms.rampBrazierLit = true; sim.state.mechanisms.escapeActive = true; }))
      .toEqual(expect.arrayContaining(['A06', 'A09', 'A18', 'A20', 'A21']));
    expect(loopsFor(() => { sim.state.areaId = '4'; sim.state.mechanisms.pillarsOilLit = true; }))
      .toEqual(expect.arrayContaining(['A06', 'A11']));
    expect(loopsFor(() => { sim.state.areaId = '5'; }))
      .toEqual(expect.arrayContaining(['A06', 'A14']));
  });

  it('Ruling 538ro: SoundEngine prefetches all 4 packs on unlock() and replays queued first shots once decoded', async () => {
    const fetchedUrls: string[] = [];
    const startedShots: Array<{ offset: number; duration?: number }> = [];
    const resolvers: Array<() => void> = [];

    const origWindow = (globalThis as Record<string, unknown>).window;
    const origFetch = globalThis.fetch;

    class FakeAudioContext {
      state: AudioContextState = 'running';
      currentTime = 0;
      destination = {};
      listener = {};
      resume = async () => { this.state = 'running'; };
      close = async () => {};
      createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; }
      createPanner() {
        return {
          panningModel: '', distanceModel: '', refDistance: 1, maxDistance: 10, rolloffFactor: 1,
          positionX: { setValueAtTime() {} }, positionY: { setValueAtTime() {} }, positionZ: { setValueAtTime() {} },
          connect() {}, disconnect() {},
        };
      }
      createBufferSource() {
        return {
          buffer: null, loop: false, loopStart: 0, loopEnd: 0, playbackRate: { value: 1 },
          connect() {}, disconnect() {}, stop() {},
          start(_when?: number, offset = 0, duration?: number) {
            if (!this.loop) startedShots.push({ offset, duration });
          },
        };
      }
      decodeAudioData() {
        return new Promise((resolve) => {
          resolvers.push(() => resolve({ duration: 200, numberOfChannels: 1, sampleRate: 48000 }));
        });
      }
    }

    (globalThis as Record<string, unknown>).window = {
      AudioContext: FakeAudioContext,
      addEventListener() {},
      removeEventListener() {},
    };
    globalThis.fetch = (async (url: string | URL | Request) => {
      fetchedUrls.push(String(url));
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response;
    }) as typeof fetch;

    try {
      const engine = new SoundEngine({ seed: showcaseConfig.seed, enabled: false });
      await engine.unlock();
      // All 4 packs prefetched strictly after unlock() (user gesture)
      expect(fetchedUrls.length).toBe(Object.keys(SOUND_PACK_INDEX.packs).length);

      // Trigger a one-shot cue BEFORE packs finish decoding
      const sim = makeSim();
      const cam = new PerspectiveCamera();
      const prev = sim.snapshot();
      engine.step(null, prev, cam);
      sim.state.mechanisms.doorSunDiscTurned = true;
      engine.step(prev, sim.snapshot(), cam);
      expect(startedShots.length).toBe(0);

      // Finish decoding all packs -> queued first shots flush and play
      await new Promise((r) => setTimeout(r, 10));
      expect(resolvers.length).toBe(Object.keys(SOUND_PACK_INDEX.packs).length);
      for (const r of resolvers) r();
      await new Promise((r) => setTimeout(r, 10));
      expect(startedShots.length).toBeGreaterThanOrEqual(2);
      expect(engine.status().loadedPacks.sort()).toEqual(Object.keys(SOUND_PACK_INDEX.packs).sort());
      engine.dispose();
    } finally {
      (globalThis as Record<string, unknown>).window = origWindow;
      globalThis.fetch = origFetch;
    }
  });
});

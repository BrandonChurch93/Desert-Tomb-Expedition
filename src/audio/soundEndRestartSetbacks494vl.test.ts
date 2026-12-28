// Job 494vl: sound at the end of the game, after a restart from the end, and after each set-back
// from src/walk/state-table.json — verifying the cue log and Web Audio sound graph state.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import showcaseConfig from '../../config/showcase.json';
import packsData from '../../audio/packs.json';
import stateTable from '../walk/state-table.json';
import { holsterTool, pickUpTool } from '../hands/tools';
import { WalkSimulation, type FullWalkState } from '../walk/simulation';
import { SoundEngine } from './soundEngine';

interface MockSourceRecord {
  id: number;
  loop: boolean;
  loopStart: number;
  loopEnd: number;
  offset: number;
  duration: number | undefined;
  stopped: boolean;
  cue: string;
}

const takeLookup: Array<{ cue: string; startS: number; durationS: number }> = [];
for (const [cue, info] of Object.entries(
  packsData.cues as Record<string, { pack: string; takes: Array<{ startS: number; durationS: number }> }>,
)) {
  for (const t of info.takes) takeLookup.push({ cue, startS: t.startS, durationS: t.durationS });
}

function matchCue(loop: boolean, startS: number, durationS: number | undefined): string {
  const hits = takeLookup.filter(
    (t) => Math.abs(t.startS - startS) < 0.015 && (durationS === undefined || Math.abs(t.durationS - durationS) < 0.05),
  );
  if (hits.length === 1) return hits[0].cue;
  if (hits.length > 1) return hits.map((h) => h.cue).join('/');
  return `unknown(${loop ? 'loop' : 'shot'}:${startS.toFixed(2)},${durationS?.toFixed(2)})`;
}

const origWindow = (globalThis as { window?: unknown }).window;

function installMockAudio() {
  const sources: MockSourceRecord[] = [];
  let nextId = 1;
  class FakeParam {
    value = 1;
    setValueAtTime(v: number) {
      this.value = v;
    }
  }
  class FakeNode {
    gain = new FakeParam();
    positionX = new FakeParam();
    positionY = new FakeParam();
    positionZ = new FakeParam();
    connect() {}
    disconnect() {}
  }
  class FakeBufferSource extends FakeNode {
    buffer: { duration: number } | null = null;
    loop = false;
    loopStart = 0;
    loopEnd = 0;
    playbackRate = new FakeParam();
    private rec: MockSourceRecord | null = null;
    start(_when = 0, offset = 0, duration?: number) {
      const s = this.loop ? this.loopStart : offset;
      const d = duration ?? (this.loop ? this.loopEnd - this.loopStart : undefined);
      this.rec = {
        id: nextId++,
        loop: this.loop,
        loopStart: this.loopStart,
        loopEnd: this.loopEnd,
        offset,
        duration,
        stopped: false,
        cue: matchCue(this.loop, s, d),
      };
      sources.push(this.rec);
    }
    stop() {
      if (this.rec) this.rec.stopped = true;
    }
  }
  class FakeAudioContext {
    state = 'running';
    currentTime = 0;
    destination = new FakeNode();
    listener = {
      positionX: new FakeParam(),
      positionY: new FakeParam(),
      positionZ: new FakeParam(),
      forwardX: new FakeParam(),
      forwardY: new FakeParam(),
      forwardZ: new FakeParam(),
      upX: new FakeParam(),
      upY: new FakeParam(),
      upZ: new FakeParam(),
    };
    createGain() {
      return new FakeNode();
    }
    createPanner() {
      return new FakeNode();
    }
    createBufferSource() {
      return new FakeBufferSource();
    }
    async resume() {
      this.state = 'running';
    }
    async close() {
      this.state = 'closed';
    }
    async decodeAudioData() {
      return { duration: (packsData.packs as Record<string, { durationS: number }>).pack_beds.durationS };
    }
  }
  (globalThis as { window?: unknown }).window = {
    AudioContext: FakeAudioContext,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  return {
    sources,
    activeLoopCues: () => sources.filter((s) => s.loop && !s.stopped).map((s) => s.cue),
    shots: () => sources.filter((s) => !s.loop).map((s) => s.cue),
    clearShots: () => {
      for (let i = sources.length - 1; i >= 0; i--) if (!sources[i].loop) sources.splice(i, 1);
    },
  };
}

function makeLoadedSoundEngine() {
  const mock = installMockAudio();
  const engine = new SoundEngine({ seed: showcaseConfig.seed, enabled: false });
  const bufs = (engine as unknown as { buffers: Map<string, { duration: number }> }).buffers;
  for (const [packName, meta] of Object.entries(packsData.packs as Record<string, { durationS: number }>)) {
    bufs.set(packName, { duration: meta.durationS });
  }
  void engine.unlock();
  return { engine, mock };
}

afterEach(() => {
  (globalThis as { window?: unknown }).window = origWindow;
});

const cam = new THREE.PerspectiveCamera();

describe('Job 494vl: sound at end of game, after restart, and after each set-back', () => {
  it('switches bed_camp_wind from night A22 to day A01 on restart, fires 0 spurious shots, and re-arms ambient life & one-shots', () => {
    const { engine, mock } = makeLoadedSoundEngine();
    const sim = new WalkSimulation(showcaseConfig.seed, showcaseConfig.clock.tickHz);
    let prev: FullWalkState | null = null;
    const step = (s: FullWalkState) => {
      engine.step(prev, s, cam);
      prev = s;
    };

    // Seeded end-of-game state: escape_canyon_mouth at z = 30 (outside), mask held, disc & key in satchel, gears jammed
    sim.state.tick = 24000;
    sim.state.elapsedSeconds = 400;
    sim.state.areaId = '9';
    sim.state.stateId = 'escape_canyon_mouth';
    sim.state.walker.x = 0;
    sim.state.walker.y = 0;
    sim.state.walker.z = 30;
    sim.state.mechanisms.escapeActive = true;
    sim.state.mechanisms.maskLifted = true;
    sim.state.mechanisms.keyRoomGearsJammed = true;
    sim.state.mechanisms.escapeTombFrontCollapseProgress = 1;
    pickUpTool(sim.state.tools, 'mask', 'main');
    holsterTool(sim.state.tools, 'disc');
    holsterTool(sim.state.tools, 'key');
    step(sim.snapshot());
    sim.stepOneTick();
    step(sim.snapshot());

    // At canyon mouth end: night bed A22 plays once; no escape beds (A18-A21) remain
    expect(mock.activeLoopCues()).toEqual(['A22']);

    // Walk into night camp (Area 1, escapeActive=true): A22 + A02 + A05 play once
    sim.state.areaId = '1';
    sim.state.walker.x = 22;
    sim.state.walker.z = 53;
    sim.stepOneTick();
    step(sim.snapshot());
    expect([...mock.activeLoopCues()].sort()).toEqual(['A02', 'A05', 'A22']);

    // Simulate Engine.restartAtEnd() -> fresh WalkSimulation at camp_arrival (tick=0, elapsedSeconds=0)
    mock.clearShots();
    const fresh = new WalkSimulation(showcaseConfig.seed, showcaseConfig.clock.tickHz);
    step(fresh.snapshot());

    // Day camp beds start once (A01, A02, A05); night wind A22 MUST stop; zero duplicates
    const afterRestartLoops = [...mock.activeLoopCues()].sort();
    expect(afterRestartLoops).toEqual(['A01', 'A02', 'A05']);
    expect(afterRestartLoops).not.toContain('A22');
    // Zero spurious one-shots (no P26 mask_set_down, no P29 satchel_item, no M35 prybar_pulled_from_gears)
    expect(mock.shots()).toEqual([]);

    // Ambient life & one-shots are re-armed after restart
    const router = (engine as unknown as { router: { nextLifeAtS: number; ceilingWindingAnnounced: boolean } }).router;
    expect(router.nextLifeAtS).toBeLessThan(30);
    expect(router.ceilingWindingAnnounced).toBe(false);

    // One-shot cues fire again on the restarted playthrough (e.g. picking up prybar from camp crate -> H01)
    pickUpTool(fresh.state.tools, 'prybar', 'main');
    fresh.stepOneTick();
    step(fresh.snapshot());
    expect(mock.shots()).toContain('H01');
  });

  it('keeps beds single, stops trap loops, fires 0 spurious tool cues, and re-arms cues across all 12 state-table set-backs', () => {
    const allSetBacks: Array<{ id: string; cue: string; returnCue: string }> = [];
    for (const a of stateTable.areas) {
      for (const sb of a.setBacks ?? []) allSetBacks.push(sb);
    }
    expect(allSetBacks).toHaveLength(12);

    for (const sb of allSetBacks) {
      const { engine, mock } = makeLoadedSoundEngine();
      const sim = new WalkSimulation(showcaseConfig.seed, showcaseConfig.clock.tickHz);
      const s = sim.state;

      if (sb.id === 'sb_ramp_dart') {
        s.areaId = '3';
        s.walker.x = 0;
        s.walker.y = -1.5;
        s.walker.z = -14;
        s.mechanisms.rampBrazierLit = true;
      } else if (sb.id === 'sb_bridge_blade' || sb.id === 'sb_bridge_fall') {
        s.areaId = '5';
        s.walker.x = 0;
        s.walker.y = -3.5;
        s.walker.z = -59;
        s.mechanisms.bridgeChainPulled = true;
        s.mechanisms.bridgeSwingProgress = 1;
      } else if (sb.id === 'sb_keyroom_ceiling') {
        s.areaId = '6';
        s.walker.x = 0;
        s.walker.y = -3.5;
        s.walker.z = -68;
        s.mechanisms.keyTaken = true;
        s.mechanisms.keyRoomTrapActive = true;
        s.mechanisms.keyRoomDoorsDropped = true;
        s.mechanisms.keyRoomCeilingDropM = 2.1;
        pickUpTool(s.tools, 'key', 'main');
        holsterTool(s.tools, 'key');
        pickUpTool(s.tools, 'prybar', 'main');
      } else if (sb.id === 'sb_gallery_scorpion') {
        s.areaId = '7';
        s.walker.x = 0;
        s.walker.y = -3.5;
        s.walker.z = -84;
        s.mechanisms.gallerySmallScorpionsScattered = true;
        s.mechanisms.scorpionEmerged = true;
        s.mechanisms.scorpionPosition = [0, -3.5, -86];
        s.mechanisms.scorpionTailRaised = true;
        pickUpTool(s.tools, 'torch', 'other');
        s.tools.inventory.torch.lit = true;
        pickUpTool(s.tools, 'prybar', 'main');
      } else if (sb.id.startsWith('sb_escape_')) {
        s.areaId = '9';
        s.mechanisms.escapeActive = true;
        s.mechanisms.maskLifted = true;
        s.mechanisms.scorpionEmerged = true;
        s.mechanisms.scorpionDefeated = true;
        s.mechanisms.gallerySmallScorpionsScattered = true;
        pickUpTool(s.tools, 'mask', 'main');
        const roomMap: Record<string, { room: typeof s.mechanisms.escapeFurthestRoom; z: number }> = {
          sb_escape_burial: { room: 'burial', z: -108 },
          sb_escape_gallery: { room: 'gallery', z: -85 },
          sb_escape_keyroom: { room: 'keyroom', z: -68 },
          sb_escape_bridge_sand: { room: 'bridge', z: -60 },
          sb_escape_bridge_fall: { room: 'bridge', z: -60 },
          sb_escape_pillars: { room: 'pillars', z: -40 },
          sb_escape_ramp: { room: 'ramp', z: -15 },
        };
        const info = roomMap[sb.id];
        s.mechanisms.escapeFurthestRoom = info.room;
        s.walker.x = 0;
        s.walker.y = -3.5;
        s.walker.z = info.z;
      }

      let prev: FullWalkState | null = null;
      const step = () => {
        const snap = sim.snapshot();
        engine.step(prev, snap, cam);
        prev = snap;
      };
      step();
      mock.clearShots();

      // Trigger set-back
      sim.triggerSetBack(sb.id);
      step();
      const shotsOnSetBack = [...mock.shots()];
      expect(shotsOnSetBack, `${sb.id} must fire ${sb.cue}`).toContain(sb.cue);
      // No spurious tool-handling cues on set-back frame
      for (const bad of ['H01', 'H02', 'H03', 'H12', 'H13', 'H14', 'H21', 'H22', 'H23', 'P26', 'P27', 'P29']) {
        expect(shotsOnSetBack, `${sb.id} must not fire spurious ${bad} on set-back`).not.toContain(bad);
      }
      if (sb.id === 'sb_keyroom_ceiling') {
        // Key room ceiling reset fires M27 and stops gear/ceiling loops A16 & A17
        expect(shotsOnSetBack).toContain('M27');
        expect(mock.activeLoopCues()).not.toContain('A16');
        expect(mock.activeLoopCues()).not.toContain('A17');
      }

      // Advance past flash (0.5s = 30 ticks) -> U06 return fires once
      mock.clearShots();
      for (let i = 0; i < 40; i++) {
        sim.stepOneTick();
        step();
      }
      const u06Count = mock.shots().filter((c) => c === sb.returnCue).length;
      expect(u06Count, `${sb.id} must fire ${sb.returnCue} once`).toBe(1);

      // No duplicate loop cues playing after return
      const loopsAfter = mock.activeLoopCues();
      const uniqueLoops = new Set(loopsAfter);
      expect(loopsAfter.length, `${sb.id} must have no duplicate beds: ${JSON.stringify(loopsAfter)}`).toBe(uniqueLoops.size);
    }
  });
});

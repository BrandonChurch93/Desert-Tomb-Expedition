// Job 494vr: sound across leaving and coming back (base: 118th ffd6921e25d73640d33ad87d0e2237a92d51b023).
// Covers:
//   1. Page hidden and shown again (visibilitychange: hidden -> visible) across all 5 required moments.
//   2. Leaving and re-entering a headset session (controllers & tracked hands) across all 5 required moments.
// Checks per row: loops resume, no loop doubled, none left running that should have stopped,
// event router state kept (no stray one-shots on return), and zero errors.

import { describe, expect, it, afterEach } from 'vitest';
import { PerspectiveCamera } from 'three';
import { SoundEngine } from './soundEngine';
import { SOUND_PACK_INDEX } from './packs';
import { WalkSimulation, type FullWalkState } from '../walk/simulation';
import {
  newSessionRigState,
  stepSessionFrame,
  type SessionNumbers,
  type SessionSample,
} from '../walk/session-input';
import { liveNumbers } from '../walk/live-step';
import showcaseConfig from '../../config/showcase.json';

interface MockSource {
  buffer: AudioBuffer | null;
  loop: boolean;
  loopStart: number;
  loopEnd: number;
  playbackRate: { value: number };
  started: boolean;
  stopped: boolean;
  start: (when?: number, offset?: number, duration?: number) => void;
  stop: () => void;
  connect: () => void;
  disconnect: () => void;
  offset?: number;
  duration?: number;
}

class MockAudioContext {
  state: 'suspended' | 'running' | 'closed' = 'running';
  currentTime = 10;
  destination = {};
  suspendCalls = 0;
  resumeCalls = 0;
  sources: MockSource[] = [];
  listener = {
    positionX: { setValueAtTime: () => {} },
    positionY: { setValueAtTime: () => {} },
    positionZ: { setValueAtTime: () => {} },
    forwardX: { setValueAtTime: () => {} },
    forwardY: { setValueAtTime: () => {} },
    forwardZ: { setValueAtTime: () => {} },
    upX: { setValueAtTime: () => {} },
    upY: { setValueAtTime: () => {} },
    upZ: { setValueAtTime: () => {} },
  };

  async suspend(): Promise<void> {
    this.suspendCalls++;
    this.state = 'suspended';
  }

  async resume(): Promise<void> {
    this.resumeCalls++;
    this.state = 'running';
  }

  async close(): Promise<void> {
    this.state = 'closed';
  }

  createGain() {
    return { gain: { value: 1 }, connect: () => {}, disconnect: () => {} };
  }

  createPanner() {
    return {
      panningModel: 'HRTF',
      distanceModel: 'inverse',
      refDistance: 1,
      maxDistance: 40,
      rolloffFactor: 1,
      positionX: { setValueAtTime: () => {} },
      positionY: { setValueAtTime: () => {} },
      positionZ: { setValueAtTime: () => {} },
      connect: () => {},
      disconnect: () => {},
    };
  }

  createBufferSource(): MockSource {
    const src: MockSource = {
      buffer: null,
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      playbackRate: { value: 1 },
      started: false,
      stopped: false,
      start: (_when?: number, offset?: number, duration?: number) => {
        src.started = true;
        src.offset = offset;
        src.duration = duration;
      },
      stop: () => {
        src.stopped = true;
      },
      connect: () => {},
      disconnect: () => {},
    };
    this.sources.push(src);
    return src;
  }

  activeLoopCount(): number {
    return this.sources.filter((s) => s.loop && s.started && !s.stopped).length;
  }

  shotsSince(index: number): MockSource[] {
    return this.sources.slice(index).filter((s) => !s.loop && s.started);
  }
}

function makeFakeDocument() {
  let visibilityState: 'visible' | 'hidden' = 'visible';
  const listeners = new Map<string, Set<() => void>>();
  return {
    get visibilityState() {
      return visibilityState;
    },
    addEventListener(type: string, fn: () => void) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: () => void) {
      listeners.get(type)?.delete(fn);
    },
    setVisibility(next: 'visible' | 'hidden') {
      visibilityState = next;
      for (const fn of listeners.get('visibilitychange') ?? []) fn();
    },
  };
}

function makeReadySoundEngine(seed = 1): {
  engine: SoundEngine;
  ctx: MockAudioContext;
  activeLoopCues: () => string[];
} {
  const engine = new SoundEngine({ seed, enabled: true });
  const ctx = new MockAudioContext();
  const internal = engine as unknown as {
    ctx: MockAudioContext;
    masterGain: ReturnType<MockAudioContext['createGain']>;
    buffers: Map<string, AudioBuffer>;
    activeLoops: Map<string, { cue: string; source: MockSource }>;
  };
  internal.ctx = ctx;
  internal.masterGain = ctx.createGain();
  for (const packName of Object.keys(SOUND_PACK_INDEX.packs)) {
    internal.buffers.set(packName, { duration: 1200 } as unknown as AudioBuffer);
  }
  return {
    engine,
    ctx,
    activeLoopCues: () => [...internal.activeLoops.values()].map((l) => l.cue).sort(),
  };
}

interface MomentFixture {
  name: string;
  startKind: 'cold from camp' | 'seeded';
  expectedLoops: string[];
  forbiddenLoops: string[];
  build: () => { sim: WalkSimulation; state: FullWalkState };
}

function makeMoments(): MomentFixture[] {
  return [
    {
      name: 'day camp wind (A01)',
      startKind: 'cold from camp',
      expectedLoops: ['A01', 'A02', 'A05'],
      forbiddenLoops: ['A22', 'A18', 'A19', 'A20', 'A21'],
      build: () => {
        const sim = new WalkSimulation(showcaseConfig.seed, 60);
        sim.stepOneTick();
        return { sim, state: sim.snapshot() };
      },
    },
    {
      name: 'inside tomb with wall fire burning',
      startKind: 'seeded',
      expectedLoops: ['A06', 'A08', 'A13'],
      forbiddenLoops: ['A01', 'A22', 'A16', 'A17'],
      build: () => {
        const sim = new WalkSimulation(showcaseConfig.seed, 60);
        sim.state.areaId = '3';
        sim.state.walker.x = 0;
        sim.state.walker.y = -2.5;
        sim.state.walker.z = -14;
        sim.state.mechanisms.rampWallTorchesLit[0] = true;
        sim.stepOneTick();
        return { sim, state: sim.snapshot() };
      },
    },
    {
      name: 'Key Room ceiling trap',
      startKind: 'seeded',
      expectedLoops: ['A06', 'A16', 'A17'],
      forbiddenLoops: ['A01', 'A22', 'A18'],
      build: () => {
        const sim = new WalkSimulation(showcaseConfig.seed, 60);
        sim.state.areaId = '6';
        sim.state.walker.x = -0.5;
        sim.state.walker.y = -3.5;
        sim.state.walker.z = -67.2;
        sim.state.mechanisms.keyRoomTrapActive = true;
        sim.state.mechanisms.keyRoomDoorsDropped = true;
        sim.state.mechanisms.keyRoomCeilingDropM = 0.5;
        sim.stepOneTick();
        return { sim, state: sim.snapshot() };
      },
    },
    {
      name: 'escape night wind (A22)',
      startKind: 'seeded',
      expectedLoops: ['A22'],
      forbiddenLoops: ['A01', 'A18', 'A19', 'A20', 'A21'],
      build: () => {
        const sim = new WalkSimulation(showcaseConfig.seed, 60);
        sim.state.areaId = '9';
        sim.state.stateId = 'escape_tomb_front';
        sim.state.walker.x = 0.043;
        sim.state.walker.y = -1.2;
        sim.state.walker.z = 16.882;
        sim.state.mechanisms.escapeActive = true;
        sim.state.mechanisms.maskLifted = true;
        sim.state.tools.inventory.mask.location = 'main_hand';
        sim.stepOneTick();
        return { sim, state: sim.snapshot() };
      },
    },
    {
      name: 'end of game (escape_canyon_mouth)',
      startKind: 'seeded',
      expectedLoops: ['A02', 'A05', 'A22'],
      forbiddenLoops: ['A01', 'A18', 'A19', 'A20', 'A21'],
      build: () => {
        const sim = new WalkSimulation(showcaseConfig.seed, 60);
        sim.state.areaId = '1';
        sim.state.stateId = 'escape_canyon_mouth';
        sim.state.walker.x = 4.589;
        sim.state.walker.y = -1.2;
        sim.state.walker.z = 30.0;
        sim.state.mechanisms.escapeActive = true;
        sim.state.mechanisms.maskLifted = true;
        sim.state.mechanisms.escapeTombFrontCollapseProgress = 1;
        sim.state.tools.inventory.mask.location = 'main_hand';
        sim.stepOneTick();
        return { sim, state: sim.snapshot() };
      },
    },
  ];
}

const origDoc = (globalThis as { document?: unknown }).document;

afterEach(() => {
  if (origDoc === undefined) {
    delete (globalThis as { document?: unknown }).document;
  } else {
    (globalThis as { document?: unknown }).document = origDoc;
  }
});

describe('Job 494vr: sound across page hide/show and headset session leave/re-enter', () => {
  it('suspends AudioContext on visibilitychange hidden and resumes cleanly on visible with no doubled loops or stray one-shots across all 5 moments', () => {
    const cam = new PerspectiveCamera();
    for (const m of makeMoments()) {
      const fakeDoc = makeFakeDocument();
      (globalThis as { document?: unknown }).document = fakeDoc;

      const { engine, ctx, activeLoopCues } = makeReadySoundEngine(showcaseConfig.seed);
      const { sim, state } = m.build();

      // Establish steady state
      engine.step(null, state, cam);
      expect(activeLoopCues(), `${m.name}: initial loops`).toEqual(m.expectedLoops);
      for (const bad of m.forbiddenLoops) {
        expect(activeLoopCues(), `${m.name}: forbidden loop ${bad}`).not.toContain(bad);
      }
      const beforeHideLoopCount = ctx.activeLoopCount();
      expect(beforeHideLoopCount).toBe(m.expectedLoops.length);

      // Hide page
      const srcCountBeforeHide = ctx.sources.length;
      fakeDoc.setVisibility('hidden');
      expect(ctx.state, `${m.name}: AudioContext must suspend when page hidden`).toBe('suspended');
      expect(ctx.suspendCalls, `${m.name}: suspend called once on hide`).toBe(1);

      // Show page again (no new pointerdown/keydown gesture)
      fakeDoc.setVisibility('visible');
      expect(ctx.state, `${m.name}: AudioContext must resume when page visible again`).toBe('running');
      expect(ctx.resumeCalls, `${m.name}: resume called once on return`).toBe(1);

      // Step one more frame after return: loops resume, none doubled, none left running wrongly, 0 stray one-shots
      const prevSnap = sim.snapshot();
      sim.stepOneTick();
      const nextSnap = sim.snapshot();
      engine.step(prevSnap, nextSnap, cam);

      expect(activeLoopCues(), `${m.name}: loops after return`).toEqual(m.expectedLoops);
      expect(ctx.activeLoopCount(), `${m.name}: no doubled AudioBufferSourceNode loops`).toBe(m.expectedLoops.length);
      expect(ctx.shotsSince(srcCountBeforeHide), `${m.name}: zero stray one-shots on return`).toHaveLength(0);

      engine.dispose();
    }
  });

  it('keeps active loops intact with zero doubling or stray one-shots across headset session leave and re-enter (controllers & tracked hands) at all 5 moments', () => {
    const cam = new PerspectiveCamera();
    const colliders: never[] = [];
    const nums = liveNumbers(showcaseConfig);
    const sessionNums: SessionNumbers = {
      turn: 'snap',
      snapDegrees: 30,
      smoothDegreesPerSecond: 120,
      tickHz: 60,
    };

    for (const inputKind of ['controller', 'hand'] as const) {
      for (const m of makeMoments()) {
        const { engine, ctx, activeLoopCues } = makeReadySoundEngine(showcaseConfig.seed);
        const { sim, state } = m.build();
        const sample: SessionSample = {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: {
            kind: inputKind,
            position: [-0.25, 1.2, -0.35],
            quaternion: [0, 0, 0, 1],
            stick: [0, 0],
            squeeze: 0,
            pinch: 0,
            stickPressed: false,
          },
          right: {
            kind: inputKind,
            position: [0.25, 1.2, -0.35],
            quaternion: [0, 0, 0, 1],
            stick: [0, 0],
            squeeze: 0,
            pinch: 0,
            stickPressed: false,
          },
        };

        // Enter session #1 & step
        let rigState = newSessionRigState();
        let prev = state;
        engine.step(null, prev, cam);
        stepSessionFrame(sim, colliders, nums, sessionNums, rigState, sample, 1);
        let cur = sim.snapshot();
        engine.step(prev, cur, cam);
        expect(activeLoopCues(), `${inputKind} / ${m.name}: in session #1`).toEqual(m.expectedLoops);

        const srcBeforeLeave = ctx.sources.length;

        // Leave session (desktop frame runs 1 tick while out of XR)
        prev = cur;
        sim.stepOneTick();
        cur = sim.snapshot();
        engine.step(prev, cur, cam);
        expect(activeLoopCues(), `${inputKind} / ${m.name}: after leave`).toEqual(m.expectedLoops);

        // Re-enter session #2 (fresh SessionRigState, same WalkSimulation & SoundEngine)
        rigState = newSessionRigState();
        prev = cur;
        stepSessionFrame(sim, colliders, nums, sessionNums, rigState, sample, 1);
        cur = sim.snapshot();
        engine.step(prev, cur, cam);

        expect(activeLoopCues(), `${inputKind} / ${m.name}: after re-enter`).toEqual(m.expectedLoops);
        expect(ctx.activeLoopCount(), `${inputKind} / ${m.name}: no doubled loops`).toBe(m.expectedLoops.length);
        for (const bad of m.forbiddenLoops) {
          expect(activeLoopCues(), `${inputKind} / ${m.name}: forbidden loop ${bad}`).not.toContain(bad);
        }
        expect(ctx.shotsSince(srcBeforeLeave), `${inputKind} / ${m.name}: zero stray one-shots`).toHaveLength(0);

        engine.dispose();
      }
    }
  });
});

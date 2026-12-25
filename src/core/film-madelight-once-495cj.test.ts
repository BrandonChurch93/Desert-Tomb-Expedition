// Order 495cj (Option A): a stepped capture page calls setLiveSceneTick(s.tick, tickS) too,
// so fire/flames/sparks/dust/live lights follow the walk tick while Gallery's made light
// and cubemap captures stay held at time 0 per lit-torch pattern (avoiding per-frame recaptures).

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Engine } from './engine';
import { FixedClock } from './clock';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';

const showcaseConfig = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const TICK_S = 1 / showcaseConfig.clock.tickHz;

function makeSteppedCaptureHarness(blockout: BlockoutScene) {
  const walkSim = new WalkSimulation(showcaseConfig.seed);
  const clock = new FixedClock(showcaseConfig.clock);
  clock.takeOver();
  const proto = Engine.prototype as any;
  const stub: any = {
    mode: 'capture',
    config: showcaseConfig,
    clock,
    walkSim,
    blockout,
    scene: { background: new THREE.Color(0x000000), userData: {} },
    readingTestView: null,
    readingTestMessages: [],
    activePhase3View: null,
    filmFrameSync: false,
    liveSteppedTick: -1,
    inSession: false,
    torchLightLocalPos: new THREE.Vector3(),
    syncCarriedTorchLightWorldPosition: () => {},
    desktopEncounter: { driving: false, reset: () => {} },
    ordinaryDesktop: () => false,
  };
  return {
    step(ticks: number) {
      for (let i = 0; i < ticks; i++) walkSim.stepOneTick();
    },
    sync() {
      proto.syncBlockoutVisuals.call(stub);
    },
  };
}

describe('Order 495cj: stepped capture holds Gallery made-light time at 0 via setLiveSceneTick', () => {
  it('calls setLiveSceneTick on stepped capture and passes madeLightTimeS = 0 across advancing ticks', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeSteppedCaptureHarness(scene);
      const liveTickCalls: Array<[number | null, number | undefined]> = [];
      const realSetLive = scene.setLiveSceneTick.bind(scene);
      scene.setLiveSceneTick = (tick: number | null, dt?: number) => {
        liveTickCalls.push([tick, dt]);
        realSetLive(tick, dt);
      };

      const galleryCalls: Array<[number | undefined, number | undefined]> = [];
      const gallery = scene.galleryUnit as any;
      const realSetTorches = gallery.setLitTorches;
      gallery.setLitTorches = (lit: readonly boolean[], timeS?: number, madeLightTimeS?: number) => {
        galleryCalls.push([timeS, madeLightTimeS]);
        realSetTorches(lit, timeS, madeLightTimeS);
      };

      for (const delta of [12, 12, 12, 12]) {
        h.step(delta);
        h.sync();
      }

      expect(liveTickCalls.map((c) => c[0])).toEqual([12, 24, 36, 48]);
      expect(galleryCalls.length).toBe(4);
      for (let i = 0; i < 4; i++) {
        const expectedTick = (i + 1) * 12;
        expect(galleryCalls[i]![0]).toBeCloseTo(expectedTick * TICK_S, 9);
        expect(galleryCalls[i]![1]).toBe(0);
      }
    } finally {
      scene.dispose();
    }
  });
});

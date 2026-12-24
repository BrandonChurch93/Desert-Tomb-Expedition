// Ruling 538zl, Order 495bo: a capture page that a tool has stepped (the film recorder: `step`, then `draw`) takes
// the walk tick as the scene's time. Measured before this fix (Order 495bj): on the film recorder's page the scene's
// time stood at 0 (uTimeS = 0 at walk tick 16,833), so fire and dust stood still and the Gallery's light pictures
// were those of the page's first draw. The made light follows the same time on such a page (the held time of
// Ruling 538nr is live play's alone). A capture page that no tool has stepped, the fixed views and the take path
// are as before. No wall clock is read: the same tick gives the same values, whichever ticks were drawn before.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Engine, PHASE3_STILL_TICK } from './engine';
import { FixedClock } from './clock';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { GALLERY_TORCHES } from '../world/gallery/spec';

const showcaseConfig = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const TICK_S = 1 / showcaseConfig.clock.tickHz;
const wallTorchLightName = `gallery_torch_light_${GALLERY_TORCHES[0]!.side}_${GALLERY_TORCHES[0]!.pillarNumber}`;

/** An engine with the real scene sync, on a real scene and a real walk; `stepped` says whether a tool took the clock. */
function makeHarness(blockout: BlockoutScene, mode: string, stepped: boolean) {
  const walkSim = new WalkSimulation(showcaseConfig.seed);
  const clock = new FixedClock(showcaseConfig.clock);
  if (stepped) clock.takeOver();
  const proto = Engine.prototype as any;
  const stub: any = {
    mode,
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
    stub,
    walkSim,
    /** The recorder's `step`: whole ticks of the walk, nothing drawn. */
    step(ticks: number) {
      for (let i = 0; i < ticks; i++) walkSim.stepOneTick();
    },
    /** The scene sync that the recorder's `draw` makes before the picture. */
    sync() {
      proto.syncBlockoutVisuals.call(stub);
    },
  };
}

function distinct(values: readonly number[]): number {
  return new Set(values.map((v) => v.toFixed(6))).size;
}

function namedLight(root: THREE.Object3D, name: string): THREE.PointLight {
  const light = root.getObjectByName(name) as THREE.PointLight | undefined;
  expect(light, name).toBeDefined();
  return light!;
}

/** Every shader time value under a group, by material and by name of the uniform. */
function timeValues(root: THREE.Object3D): number[] {
  const seen = new Set<THREE.Material>();
  const out: number[] = [];
  root.traverse((o) => {
    const mat = (o as THREE.Mesh).material;
    for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      if (seen.has(m)) continue;
      seen.add(m);
      for (const name of ['uTime', 'uTimeS']) {
        const u = (m as THREE.ShaderMaterial).uniforms?.[name];
        if (u && typeof u.value === 'number') out.push(u.value);
      }
    }
  });
  return out;
}

/** What the Gallery is handed at each sync: [scene time, made-light time]. */
function watchGallery(scene: BlockoutScene): Array<[number | undefined, number | undefined]> {
  const calls: Array<[number | undefined, number | undefined]> = [];
  const gallery = scene.galleryUnit as any;
  const real = gallery.setLitTorches;
  gallery.setLitTorches = (lit: readonly boolean[], timeS?: number, madeLightTimeS?: number) => {
    calls.push([timeS, madeLightTimeS]);
    real(lit, timeS, madeLightTimeS);
  };
  return calls;
}

/** The numbers a frame is drawn from, read after a sync at the walk's present tick. */
function readScene(scene: BlockoutScene): number[] {
  return [
    namedLight(scene.root, 'camp_oil_lamp_light').intensity,
    namedLight(scene.root, wallTorchLightName).intensity,
    ...scene.pillarsUnit.lights.map((l) => l.intensity),
    ...timeValues(scene.root),
  ];
}

describe('Order 495bo: a stepped capture page moves the scene by the walk tick', () => {
  it('the camp lamp and a lit Gallery wall torch change over 120 ticks', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeHarness(scene, 'capture', true);
      h.walkSim.state.mechanisms.galleryTorchesLit[0] = true;
      const lamp = namedLight(scene.root, 'camp_oil_lamp_light');
      const torch = namedLight(scene.root, wallTorchLightName);
      const lampSeen: number[] = [];
      const torchSeen: number[] = [];
      for (let i = 0; i < 120; i++) {
        h.step(1);
        h.sync();
        lampSeen.push(lamp.intensity);
        torchSeen.push(torch.intensity);
      }
      expect(h.walkSim.state.tick).toBe(120);
      expect(Math.min(...lampSeen)).toBeGreaterThan(0);
      expect(distinct(lampSeen)).toBeGreaterThan(60);
      expect(Math.min(...torchSeen)).toBeGreaterThan(0);
      expect(distinct(torchSeen)).toBeGreaterThan(60);
    } finally {
      scene.dispose();
    }
  });

  it('the Gallery is handed the walk time for its fire and for its made light, not a held 0', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeHarness(scene, 'capture', true);
      const calls = watchGallery(scene);
      h.step(90);
      h.sync();
      expect(calls.length).toBeGreaterThan(0);
      const [timeS, madeS] = calls[calls.length - 1]!;
      expect(timeS).toBeCloseTo(90 * TICK_S, 9);
      expect(madeS).toBeCloseTo(90 * TICK_S, 9);
      // and the walk tick 16,821 gives 280.35 s
      expect(16821 * TICK_S).toBeCloseTo(280.35, 9);
    } finally {
      scene.dispose();
    }
  });

  it('the same tick gives the same values, whichever ticks were drawn before it', () => {
    const read = (drawnAt: readonly number[]): number[] => {
      const scene = new BlockoutScene(showcaseConfig.seed);
      try {
        const h = makeHarness(scene, 'capture', true);
        h.walkSim.state.mechanisms.galleryTorchesLit[0] = true;
        h.walkSim.state.mechanisms.pillarsOilLit = true;
        h.walkSim.state.mechanisms.pillarsOilFireProgress = 1;
        let tick = 0;
        for (const at of drawnAt) {
          h.step(at - tick);
          tick = at;
          h.sync();
        }
        expect(h.walkSim.state.tick).toBe(240);
        return readScene(scene);
      } finally {
        scene.dispose();
      }
    };
    const everyTick = read(Array.from({ length: 240 }, (_, i) => i + 1));
    const oneDraw = read([240]);
    const earlyThenLast = read([1, 240]);
    const twiceAtLast = read([97, 240, 240]);
    expect(everyTick.length).toBeGreaterThan(4);
    expect(oneDraw).toEqual(everyTick);
    expect(earlyThenLast).toEqual(everyTick);
    expect(twiceAtLast).toEqual(everyTick);
  });

  it('the scene units are stepped once for a tick, however often that tick is drawn', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeHarness(scene, 'capture', true);
      const ticks: number[] = [];
      const real = scene.step.bind(scene);
      (scene as any).step = (tick: number, dt?: number) => {
        ticks.push(tick);
        real(tick, dt);
      };
      h.step(30);
      h.sync();
      h.sync();
      h.step(12);
      h.sync();
      expect(ticks).toEqual([30, 42]);
    } finally {
      scene.dispose();
    }
  });
});

describe('Order 495bo: what stays as it was', () => {
  it('a capture page that no tool has stepped is not moved (the fixed views)', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeHarness(scene, 'capture', false);
      const calls = watchGallery(scene);
      const lamp = namedLight(scene.root, 'camp_oil_lamp_light');
      const before = timeValues(scene.root);
      const at0 = lamp.intensity;
      for (let i = 0; i < 30; i++) {
        h.step(1);
        h.sync();
      }
      expect(lamp.intensity).toBe(at0);
      expect(timeValues(scene.root)).toEqual(before);
      for (const [timeS, madeS] of calls) {
        expect(timeS).toBe(0);
        expect(madeS).toBe(0);
      }
    } finally {
      scene.dispose();
    }
  });

  it('a capture page whose walk stands at tick 0 is not moved, clock held or not', () => {
    for (const held of [true, false]) {
      const scene = new BlockoutScene(showcaseConfig.seed);
      try {
        const h = makeHarness(scene, 'capture', held);
        let stepped = 0;
        const real = scene.step.bind(scene);
        (scene as any).step = (tick: number, dt?: number) => {
          stepped += 1;
          real(tick, dt);
        };
        expect(h.walkSim.state.tick).toBe(0);
        h.sync();
        const before = readScene(scene);
        h.sync();
        h.sync();
        expect(stepped, `clock held ${held}`).toBe(0);
        expect(readScene(scene)).toEqual(before);
      } finally {
        scene.dispose();
      }
    }
  });

  it('a fixed view, which sets the walk tick alone (PHASE3_STILL_TICK) and steps no walk, is not moved', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeHarness(scene, 'capture', true);
      let stepped = 0;
      const real = scene.step.bind(scene);
      (scene as any).step = (tick: number, dt?: number) => {
        stepped += 1;
        real(tick, dt);
      };
      const calls = watchGallery(scene);
      // as setPhase4View and setUnitTestView do (engine.ts): the tick is set, the walk is not stepped
      h.walkSim.state.tick = PHASE3_STILL_TICK;
      h.stub.clock.tick = PHASE3_STILL_TICK;
      expect(h.walkSim.state.elapsedSeconds).toBe(0);
      h.sync();
      const before = readScene(scene);
      h.sync();
      expect(stepped).toBe(0);
      expect(readScene(scene)).toEqual(before);
      for (const [timeS, madeS] of calls) {
        expect(timeS).toBe(0);
        expect(madeS).toBe(0);
      }
      // the same tick set on a walk that was stepped to another tick is not taken either
      h.walkSim.state.tick = 0;
      h.step(30);
      h.walkSim.state.tick = PHASE3_STILL_TICK;
      h.sync();
      expect(stepped).toBe(0);
      // and the walk stepped to that very tick is
      const scene2 = new BlockoutScene(showcaseConfig.seed);
      try {
        const h2 = makeHarness(scene2, 'capture', true);
        const calls2 = watchGallery(scene2);
        h2.step(PHASE3_STILL_TICK);
        h2.sync();
        expect(calls2[calls2.length - 1]![0]).toBeCloseTo(PHASE3_STILL_TICK * TICK_S, 9);
      } finally {
        scene2.dispose();
      }
    } finally {
      scene.dispose();
    }
  });

  for (const hold of ['readingTestView', 'activePhase3View', 'filmFrameSync'] as const) {
    it(`a stepped capture page under ${hold} is not moved by the walk tick`, () => {
      const scene = new BlockoutScene(showcaseConfig.seed);
      try {
        const h = makeHarness(scene, 'capture', true);
        h.stub[hold] = hold === 'filmFrameSync' ? true : hold === 'readingTestView' ? 'bright' : 'gallery.look';
        let stepped = 0;
        const real = scene.step.bind(scene);
        (scene as any).step = (tick: number, dt?: number) => {
          stepped += 1;
          real(tick, dt);
        };
        const lamp = namedLight(scene.root, 'camp_oil_lamp_light');
        const at0 = lamp.intensity;
        for (let i = 0; i < 30; i++) {
          h.step(1);
          h.sync();
        }
        expect(stepped).toBe(0);
        expect(lamp.intensity).toBe(at0);
      } finally {
        scene.dispose();
      }
    });
  }

  it('live play still holds the time of the Gallery made light at 0 (Ruling 538nr)', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    try {
      const h = makeHarness(scene, 'live', true);
      const calls = watchGallery(scene);
      h.step(90);
      h.sync();
      const [timeS, madeS] = calls[calls.length - 1]!;
      expect(timeS).toBeCloseTo(90 * TICK_S, 9);
      expect(madeS).toBe(0);
    } finally {
      scene.dispose();
    }
  });

  it('other modes are not moved by the walk tick, stepped or not', () => {
    for (const mode of ['probe', 'autopilot']) {
      const scene = new BlockoutScene(showcaseConfig.seed);
      try {
        const h = makeHarness(scene, mode, true);
        const lamp = namedLight(scene.root, 'camp_oil_lamp_light');
        const at0 = lamp.intensity;
        for (let i = 0; i < 30; i++) {
          h.step(1);
          h.sync();
        }
        expect(lamp.intensity, mode).toBe(at0);
      } finally {
        scene.dispose();
      }
    }
  });

  it('the gate reads the walk tick and the clock, never a wall clock', () => {
    const text = readFileSync(new URL('./engine.ts', import.meta.url), 'utf8');
    const from = text.indexOf('private syncBlockoutVisuals(');
    const to = text.indexOf('this.blockout.syncFromMechanisms(', from);
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    const body = text.slice(from, to);
    expect(body).toContain("this.mode === 'capture' && this.clock.stepped && s.tick > 0 && Math.round(s.elapsedSeconds * (s.tickHz || 60)) === s.tick");
    expect(body).not.toMatch(/Date\.now|performance\.now|new Date\(/);
  });
});

// Unit tests for the unified Gallery of Kings lighting module (src/world/gallery/lighting.ts).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import lookConfig from '../../../config/look.json';
import {
  applyGalleryFireLight,
  computeBakeTint,
  createGalleryEnvCapture,
  createGalleryLightUniforms,
  GALLERY_LIGHTING_CONFIG,
} from './lighting';

describe('src/world/gallery/lighting (unified gallery fire lighting)', () => {
  it('reads flame colour and gains from config/look.json', () => {
    const gl = lookConfig.galleryLighting;
    expect(GALLERY_LIGHTING_CONFIG.flameColorLinear).toEqual(gl.flameColorLinear);
    expect(GALLERY_LIGHTING_CONFIG.gain).toBe(gl.gain);
    expect(GALLERY_LIGHTING_CONFIG.glow).toBe(gl.glow);
    expect(GALLERY_LIGHTING_CONFIG.envKnee).toBe(gl.envKnee);
    expect(GALLERY_LIGHTING_CONFIG.mirror).toBe(gl.mirror);
    expect(GALLERY_LIGHTING_CONFIG.goldMirror).toBe(gl.goldMirror);
    expect(GALLERY_LIGHTING_CONFIG.goldFirePointHdr).toBe(gl.goldFirePointHdr);
    expect(GALLERY_LIGHTING_CONFIG.goldNormalScale).toBe(gl.goldNormalScale);
    expect(GALLERY_LIGHTING_CONFIG.pillarNormalScale).toBe(gl.pillarNormalScale);
    expect(GALLERY_LIGHTING_CONFIG.cobwebOpacity).toBe(gl.cobwebOpacity);
    expect(GALLERY_LIGHTING_CONFIG.torchLiveStrength).toBe(gl.torchLiveStrength);
    expect(GALLERY_LIGHTING_CONFIG.torchLiveDistanceM).toBe(gl.torchLiveDistanceM);
  });

  it('divides out each bake lamp colour cleanly against look.file flame colour', () => {
    const archTint = computeBakeTint([1.0, 0.69, 0.39], [1.0, 0.6, 0.27]);
    expect(archTint.x).toBeCloseTo(1.0, 4);
    expect(archTint.y).toBeCloseTo(1.15, 4);
    expect(archTint.z).toBeCloseTo(0.39 / 0.27, 4);

    const bay1Tint = computeBakeTint([1.0, 0.69, 0.39], [1.0, 0.5, 0.15]);
    expect(bay1Tint.x).toBeCloseTo(1.0, 4);
    expect(bay1Tint.y).toBeCloseTo(1.38, 4);
    expect(bay1Tint.z).toBeCloseTo(2.6, 4);
  });

  it('patches both instanced and single-sheet materials with zero constant floor term', () => {
    for (const [instanced, decodeRgbmPow4] of [
      [true, false],
      [false, true],
    ] as const) {
      const mat = new THREE.MeshStandardMaterial();
      const uniforms = createGalleryLightUniforms({
        bakeLampColor: decodeRgbmPow4 ? [1.0, 0.5, 0.15] : [1.0, 0.6, 0.27],
      });
      applyGalleryFireLight(mat, { uniforms, instanced, decodeRgbmPow4 });

      const fakeShader = {
        uniforms: {} as Record<string, { value: unknown }>,
        vertexShader: '#include <common>\n#include <uv_vertex>\n',
        fragmentShader: '#include <common>\n#include <lights_fragment_begin>\n#include <lights_fragment_maps>\n',
      };
      mat.onBeforeCompile(fakeShader as never, {} as never);

      // Must never inject any constant floor fill
      expect(fakeShader.fragmentShader).not.toContain('0.055');
      expect(fakeShader.fragmentShader).not.toContain('0.085');
      expect(fakeShader.fragmentShader).toContain('iblIrradiance = vec3( 0.0 )');
      expect(fakeShader.fragmentShader).toContain('irradiance += galleryLight * uGalleryGain');
      expect(fakeShader.fragmentShader).toContain('uGalleryFixed');
      if (instanced) {
        expect(fakeShader.vertexShader).toContain('aLmRect');
      } else {
        expect(fakeShader.vertexShader).not.toContain('aLmRect');
      }
      if (decodeRgbmPow4) {
        expect(fakeShader.fragmentShader).toContain('uGalleryRange');
      }
      mat.dispose();
    }
  });
});

// Round 30A (carried over from the audit's builder): what a still's captures hold must not follow what was drawn
// before it. A renderer that draws nothing stands in for the real one: it only notes, at each drawing of the scene,
// the state the scene was in.
describe('src/world/gallery/lighting (captures of the hall and of each gold)', () => {
  interface Seen {
    readonly canonical: boolean;
    readonly outsideShown: boolean;
    readonly goldEnv: readonly (THREE.Texture | null)[];
  }

  const setUp = () => {
    const capture = createGalleryEnvCapture();
    capture.setTier('film');
    capture.setPerGoldAllowed(true);

    const scene = new THREE.Scene();
    const hall = new THREE.Group();
    const outside = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    scene.add(hall, outside);
    hall.add(capture.firePointsGroup, capture.firstDrawn);

    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
    camera.position.set(0, -2, -71);
    camera.updateMatrixWorld(true);

    const golds = [-3, 3].map((x, i) => {
      const material = new THREE.MeshStandardMaterial({ metalness: 1 });
      const object = new THREE.Mesh(new THREE.BufferGeometry(), material);
      object.position.set(x, -2, -75);
      hall.add(object);
      capture.registerGoldTarget({ id: `gold${i}`, object, position: [x, -2, -75], materials: [material] });
      return material;
    });

    const hook: boolean[] = [];
    let canonical = false;
    capture.setCanonicalHook((on) => {
      hook.push(on);
      canonical = on;
    });
    let flushed = 0;
    capture.registerFlush(() => {
      flushed += 1;
    });

    const seen: Seen[] = [];
    let target: unknown = null;
    const renderer = {
      isWebGLRenderer: true,
      coordinateSystem: THREE.WebGLCoordinateSystem,
      reversedDepthBuffer: false,
      autoClear: true,
      toneMapping: THREE.NoToneMapping,
      xr: { enabled: false },
      shadowMap: { autoUpdate: true },
      state: { buffers: { depth: { getReversed: () => false } }, viewport: () => undefined },
      getRenderTarget: () => target,
      setRenderTarget: (t: unknown) => {
        target = t;
      },
      getActiveCubeFace: () => 0,
      getActiveMipmapLevel: () => 0,
      getClearColor: (c: THREE.Color) => c,
      getClearAlpha: () => 1,
      setClearColor: () => undefined,
      clear: () => undefined,
      clearDepth: () => undefined,
      compile: () => undefined,
      render: (drawn: THREE.Object3D) => {
        if (drawn !== scene) return;
        seen.push({ canonical, outsideShown: outside.visible, goldEnv: golds.map((m) => m.envMap) });
      },
    } as unknown as THREE.WebGLRenderer;

    const draw = (): void => {
      (capture.firstDrawn.onBeforeRender as unknown as (...a: unknown[]) => void)(renderer, scene, camera);
    };
    return { capture, scene, golds, hook, seen, outside, draw, flushes: () => flushed };
  };

  it('takes each gold\'s own capture inside the hall\'s canonical state, every gold on the hall\'s capture', () => {
    const t = setUp();
    t.draw();

    expect(t.capture.getStats().perGoldTargetsCaptured).toBe(2);
    // the hall's capture and each gold's: six faces each, all drawn with the hall alone at tick 0
    expect(t.seen.length).toBe(18);
    for (const s of t.seen) {
      expect(s.canonical).toBe(true);
      expect(s.outsideShown).toBe(false);
    }
    // the hook is entered and left once for the hall's capture and once for the golds'
    expect(t.hook).toEqual([true, false, true, false]);
    // while the golds' captures are taken, each gold mirrors the hall's capture and never another gold's own
    const duringGolds = t.seen.slice(6);
    const hallCapture = duringGolds[0]!.goldEnv[0];
    expect(hallCapture).not.toBeNull();
    for (const s of duringGolds) expect(s.goldEnv).toEqual([hallCapture, hallCapture]);
    // after them each gold has its own capture, and the frame in hand is put back
    expect(t.golds[0]!.envMap).not.toBe(hallCapture);
    expect(t.golds[1]!.envMap).not.toBe(hallCapture);
    expect(t.golds[0]!.envMap).not.toBe(t.golds[1]!.envMap);
    expect(t.golds[0]!.envMapIntensity).toBe(GALLERY_LIGHTING_CONFIG.goldMirror);
    expect(t.outside.visible).toBe(true);
    t.capture.dispose();
  });

  it('sums no sheets and takes no capture in a draw that asks for none', () => {
    const t = setUp();
    t.scene.userData.skipEnvCapture = true;
    t.draw();
    expect(t.flushes()).toBe(0);
    expect(t.seen.length).toBe(0);
    expect(t.hook).toEqual([]);

    t.scene.userData.skipEnvCapture = false;
    t.draw();
    expect(t.flushes()).toBeGreaterThan(0);
    expect(t.seen.length).toBe(18);
    t.capture.dispose();
  });
});

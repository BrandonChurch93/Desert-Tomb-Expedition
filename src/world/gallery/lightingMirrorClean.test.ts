// The room mirror's capture hands on no texel that is not a finite number (round 34A).
// Measured in the escape view: one unit's surface gave such texels in the capture, the blur spread them over the
// whole mirror, and every stone and king that reads the mirror drew black.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GALLERY_MIRROR_FINITE_MAX, createCleanCubeCamera } from './lighting';

type Call = { kind: 'target'; target: unknown; face: number | undefined } | { kind: 'render'; scene: unknown };

function fakeRenderer(calls: Call[]): THREE.WebGLRenderer {
  const current = { target: null as unknown, face: 0, mip: 0 };
  return {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    xr: { enabled: true },
    autoClear: true,
    getRenderTarget: () => current.target,
    getActiveCubeFace: () => current.face,
    getActiveMipmapLevel: () => current.mip,
    setRenderTarget: (target: unknown, face?: number, mip?: number) => {
      current.target = target;
      current.face = face ?? 0;
      current.mip = mip ?? 0;
      calls.push({ kind: 'target', target, face });
    },
    render: (scene: unknown) => {
      calls.push({ kind: 'render', scene });
    },
  } as unknown as THREE.WebGLRenderer;
}

describe('src/world/gallery/lighting (room mirror: no texel that is not finite)', () => {
  it('draws the room into the raw cube, then copies all six faces into the cube the mirror is made from', () => {
    const target = new THREE.WebGLCubeRenderTarget(8, { type: THREE.HalfFloatType });
    const raw = new THREE.WebGLCubeRenderTarget(8, { type: THREE.HalfFloatType });
    const clean = createCleanCubeCamera(0.1, 60, target, raw);
    expect(clean.camera.renderTarget).toBe(raw);

    const calls: Call[] = [];
    const renderer = fakeRenderer(calls);
    const scene = new THREE.Scene();
    clean.camera.update(renderer, scene);

    const renders = calls.filter((c) => c.kind === 'render');
    expect(renders).toHaveLength(12);
    // the room itself is drawn six times, and only into the raw cube
    expect(renders.slice(0, 6).every((c) => c.kind === 'render' && c.scene === scene)).toBe(true);
    expect(renders.slice(6).every((c) => c.kind === 'render' && c.scene !== scene)).toBe(true);
    const firstCopy = calls.findIndex((c) => c.kind === 'target' && c.target === target);
    const roomTargets = calls.slice(0, firstCopy).filter((c) => c.kind === 'target' && c.target !== null);
    expect(roomTargets.every((c) => c.kind === 'target' && c.target === raw)).toBe(true);
    // each face of the handed-on cube is written once, in order, after the room is drawn
    const copyFaces = calls.filter((c) => c.kind === 'target' && c.target === target).map((c) => (c.kind === 'target' ? c.face : -1));
    expect(copyFaces).toEqual([0, 1, 2, 3, 4, 5]);
    // the renderer is left as it was found
    expect(renderer.getRenderTarget()).toBeNull();
    expect(renderer.xr.enabled).toBe(true);

    clean.dispose();
    target.dispose();
    raw.dispose();
  });

  it('reads a texel past the half float or not a number as no light, and leaves a finite texel as it is', () => {
    const target = new THREE.WebGLCubeRenderTarget(8, { type: THREE.HalfFloatType });
    const raw = new THREE.WebGLCubeRenderTarget(8, { type: THREE.HalfFloatType });
    const clean = createCleanCubeCamera(0.1, 60, target, raw);
    const quadScene = (() => {
      const calls: Call[] = [];
      clean.camera.update(fakeRenderer(calls), new THREE.Scene());
      const last = calls.filter((c) => c.kind === 'render').pop();
      return (last && last.kind === 'render' ? last.scene : null) as THREE.Scene;
    })();
    const material = (quadScene.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(material.uniforms.tCube.value).toBe(raw.texture);
    expect(material.toneMapped).toBe(false);
    expect(material.depthTest).toBe(false);
    // a half float ends at 65504: the limit lies under it, and far over any light the room holds
    expect(GALLERY_MIRROR_FINITE_MAX).toBeLessThan(65504);
    expect(GALLERY_MIRROR_FINITE_MAX).toBeGreaterThan(1000);
    expect(material.fragmentShader).toContain(`lessThanEqual( abs( c ), vec4( ${GALLERY_MIRROR_FINITE_MAX.toFixed(1)} ) )`);
    // a finite texel goes on unchanged; no gain, no curve, no clamp below the limit
    expect(material.fragmentShader).toContain('vec4( c.rgb, ok.a ? c.a : 1.0 )');
    expect(material.fragmentShader).toContain('vec4( 0.0, 0.0, 0.0, 1.0 )');
    clean.dispose();
    target.dispose();
    raw.dispose();
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';
import { GALLERY_TORCHES, LOOK_SAMPLE_TORCHES_LIT } from '../spec';
import {
  createGalleryFireAndAir,
  createGalleryScatter,
  evaluateGalleryTorchFire,
  GALLERY_SCATTER,
  TORCH_CATCH_TICKS,
} from './index';

describe('Gallery procedural fire & lit air (Area 7)', () => {
  it('evaluateGalleryTorchFire is 100% deterministic for identical (tick, seed, torchIndex)', () => {
    const a = evaluateGalleryTorchFire(247, 1, 3, true, TORCH_CATCH_TICKS);
    const b = evaluateGalleryTorchFire(247, 1, 3, true, TORCH_CATCH_TICKS);
    expect(a).toEqual(b);

    const diffTick = evaluateGalleryTorchFire(248, 1, 3, true, TORCH_CATCH_TICKS);
    expect(diffTick.flicker).not.toBe(a.flicker);

    const diffSeed = evaluateGalleryTorchFire(247, 42, 3, true, TORCH_CATCH_TICKS);
    expect(diffSeed.flicker).not.toBe(a.flicker);
  });

  it('unlit torches produce zero flicker and zero flame stretch (no constant light floor)', () => {
    const off = evaluateGalleryTorchFire(120, 1, 0, false);
    expect(off.flicker).toBe(0);
    expect(off.catchFactor).toBe(0);
    expect(off.stretchY).toBe(0);
  });

  it('ignition catch ramps smoothly from 0 to steady burn over TORCH_CATCH_TICKS', () => {
    const s0 = evaluateGalleryTorchFire(100, 1, 0, true, 0);
    const sMid = evaluateGalleryTorchFire(121, 1, 0, true, Math.floor(TORCH_CATCH_TICKS / 2));
    const sFull = evaluateGalleryTorchFire(142, 1, 0, true, TORCH_CATCH_TICKS);
    expect(s0.flicker).toBe(0);
    expect(sMid.catchFactor).toBeGreaterThan(0.3);
    expect(sMid.catchFactor).toBeLessThan(0.8);
    expect(sFull.catchFactor).toBe(1);
    expect(sFull.flicker).toBeGreaterThan(0.7);
  });

  it('only lit torches burn in LOOK (6 of 16) and live PointLights lockstep with flame flicker', () => {
    const lights = GALLERY_TORCHES.map(() => new THREE.PointLight(0xffb060, 0, 14.5, 1.65));
    const rig = createGalleryFireAndAir(1, lights, LOOK_SAMPLE_TORCHES_LIT);
    const states = rig.update(LOOK_SAMPLE_TORCHES_LIT, 1.5);

    let litCount = 0;
    let unlitCount = 0;
    for (let i = 0; i < GALLERY_TORCHES.length; i++) {
      if (LOOK_SAMPLE_TORCHES_LIT[i]) {
        litCount++;
        expect(lights[i].visible).toBe(true);
        expect(lights[i].intensity).toBeCloseTo(
          GALLERY_LIGHTING_CONFIG.torchLiveStrength * states[i].flicker,
          6,
        );
      } else {
        unlitCount++;
        expect(lights[i].visible).toBe(false);
        expect(lights[i].intensity).toBe(0);
        expect(states[i].flicker).toBe(0);
      }
    }
    expect(litCount).toBe(6);
    expect(unlitCount).toBe(10);
    rig.dispose();
  });

  it('lights the hall\'s air from the lit torches only: one mesh, no fan, sheet, bank or veil, none lit none drawn', () => {
    const lights = GALLERY_TORCHES.map(() => new THREE.PointLight(0xffb060, 0, 14.5, 1.65));
    const rig = createGalleryFireAndAir(1, lights, LOOK_SAMPLE_TORCHES_LIT);
    rig.update(LOOK_SAMPLE_TORCHES_LIT, 1.5);
    const air = rig.air.group.getObjectByName('gallery_lit_air_scatter') as THREE.Mesh;
    expect(air).toBeDefined();
    expect(air.visible).toBe(true);
    const mat = air.material as THREE.ShaderMaterial;
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    expect(mat.uniforms.uCount.value).toBe(6);
    // the six flames of pillars 2, 3 and 4, and nothing lit beyond them
    const zs = (mat.uniforms.uTorch.value as THREE.Vector3[]).slice(0, 6).map((v) => v.z);
    expect(Math.min(...zs)).toBeCloseTo(-84.35, 2);
    expect(Math.max(...zs)).toBeCloseTo(-77.35, 2);
    // the air is sampled only short of the dark end, so the far end stays black
    expect(GALLERY_SCATTER.toZ).toBeGreaterThan(-92);
    let old = 0;
    rig.air.group.traverse((o) => {
      if (/gallery_air_fan_|gallery_rolling_floor_dust_|gallery_floor_dust_bank_|gallery_shaped_haze_veil_/.test(o.name)) old++;
    });
    expect(old).toBe(0);
    // none lit: nothing drawn
    const none = GALLERY_TORCHES.map(() => false);
    rig.update(none, 0);
    expect(mat.uniforms.uCount.value).toBe(0);
    expect(air.visible).toBe(false);
    rig.dispose();
  });

  it('steps the air more coarsely at the live tier and leaves the rows\' shadows out there', () => {
    const s = createGalleryScatter(1);
    s.setTier('film');
    expect(s.slices()).toBe(GALLERY_SCATTER.slicesFilm);
    expect((s.mesh.material as THREE.ShaderMaterial).fragmentShader).toContain(`#define ROW_STEPS ${GALLERY_SCATTER.rowStepsFilm}`);
    s.setTier('rough');
    expect(s.slices()).toBe(GALLERY_SCATTER.slicesLive);
    expect((s.mesh.material as THREE.ShaderMaterial).fragmentShader).toContain(`#define ROW_STEPS ${GALLERY_SCATTER.rowStepsLive}`);
    s.dispose();
  });

  it('uses zero Math.random and zero wall-clock calls across all fire & air modules', () => {
    const files = ['flicker.ts', 'torchFire.ts', 'litAir.ts', 'scatter.ts', 'index.ts'];
    for (const f of files) {
      const src = readFileSync(join(process.cwd(), 'src/world/gallery/fire', f), 'utf8');
      expect(src).not.toMatch(/\bMath\.random\s*\(/);
      expect(src).not.toMatch(/\bDate\.now\s*\(/);
      expect(src).not.toMatch(/\bperformance\.now\s*\(/);
    }
  });
});

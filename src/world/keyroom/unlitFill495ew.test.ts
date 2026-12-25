/**
 * Order 495ew: the Key Room's unlit fill stands 1.4 times over the Gallery Hall's unlit floor, in the Gallery's
 * own hue, and never above that (lead's ruling of Dec 25 2026).
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  KEYROOM_UNLIT_FILL_FULL_BELOW,
  KEYROOM_UNLIT_FILL_OFF_ABOVE,
  KEYROOM_UNLIT_FILL_OVER_GALLERY,
  KEYROOM_UNLIT_FLOOR,
  keyroomUnlitFillShare,
  wearKeyroomUnlitFill,
} from './unlitFill';

/** `unlitEmissiveFloor` in `src/world/gallery/architecture/loader.ts`. */
const GALLERY_UNLIT_FLOOR = [0.0055, 0.007, 0.011] as const;

describe('Key Room unlit fill, Order 495ew', () => {
  it('stands exactly 1.4 times over the Gallery\'s unlit floor, never above', () => {
    expect(KEYROOM_UNLIT_FILL_OVER_GALLERY).toBe(1.4);
    for (let i = 0; i < 3; i++) {
      expect(KEYROOM_UNLIT_FLOOR[i]).toBeCloseTo(GALLERY_UNLIT_FLOOR[i] * 1.4, 15);
      expect(KEYROOM_UNLIT_FLOOR[i]).toBeLessThanOrEqual(GALLERY_UNLIT_FLOOR[i] * 1.4);
      expect(KEYROOM_UNLIT_FLOOR[i]).toBeGreaterThan(GALLERY_UNLIT_FLOOR[i]);
    }
  });

  it('keeps the Gallery\'s hue: the three channels stand in the Gallery\'s own ratios', () => {
    const [r, g, b] = KEYROOM_UNLIT_FLOOR;
    expect(r / b).toBeCloseTo(GALLERY_UNLIT_FLOOR[0] / GALLERY_UNLIT_FLOOR[2], 12);
    expect(g / b).toBeCloseTo(GALLERY_UNLIT_FLOOR[1] / GALLERY_UNLIT_FLOOR[2], 12);
  });

  it('a material never wears more than the full fill, at any share asked for', () => {
    const stone = new THREE.MeshStandardMaterial({ color: 0x6a5a48 });
    for (const fire of [0, KEYROOM_UNLIT_FILL_FULL_BELOW / 2, KEYROOM_UNLIT_FILL_FULL_BELOW]) {
      const share = keyroomUnlitFillShare(fire, 0);
      expect(share).toBe(1);
      wearKeyroomUnlitFill(stone, share);
      expect(stone.emissive.r).toBeLessThanOrEqual(GALLERY_UNLIT_FLOOR[0] * 1.4);
      expect(stone.emissive.g).toBeLessThanOrEqual(GALLERY_UNLIT_FLOOR[1] * 1.4);
      expect(stone.emissive.b).toBeLessThanOrEqual(GALLERY_UNLIT_FLOOR[2] * 1.4);
    }
    wearKeyroomUnlitFill(stone, 0);
    expect([stone.emissive.r, stone.emissive.g, stone.emissive.b]).toEqual([0, 0, 0]);
  });

  it('the switch-off marks are where Order 495et set them: the raise changes the value only', () => {
    expect(KEYROOM_UNLIT_FILL_FULL_BELOW).toBe(0.08);
    expect(KEYROOM_UNLIT_FILL_OFF_ABOVE).toBe(0.3);
    expect(keyroomUnlitFillShare(KEYROOM_UNLIT_FILL_OFF_ABOVE, 0)).toBe(0);
    expect(keyroomUnlitFillShare(0, 1)).toBe(0);
  });
});

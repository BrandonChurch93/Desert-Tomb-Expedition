import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  PHASE3_CARRIED_TORCH_OFFSET,
  PHASE3_GALLERY_CAMERAS,
  PHASE3_STILL_TICK,
  PHASE3_VIEWS,
  isPhase3View,
} from './engine';

describe('Phase 3 Review Stop 1 view specs', () => {
  it('registers all four Phase 3 views', () => {
    expect(PHASE3_VIEWS).toEqual(['gallery.look', 'gallery.test', 'hands.test', 'scorpion.test']);
    for (const v of PHASE3_VIEWS) {
      expect(isPhase3View(v)).toBe(true);
    }
    expect(isPhase3View('msg-bright')).toBe(false);
    expect(isPhase3View('unknown')).toBe(false);
  });

  it('matches world/layout.json Area 7 LOOK and P08 cameras verbatim', () => {
    const layout = JSON.parse(readFileSync(join(process.cwd(), 'world/layout.json'), 'utf8'));
    const area7 = layout.areas.find((a: any) => a.id === '7');
    expect(area7).toBeDefined();

    const lookCam = area7.cameras.find((c: any) => c.picture === 'LOOK');
    const p08Cam = area7.cameras.find((c: any) => c.picture === 'P08');
    expect(lookCam).toBeDefined();
    expect(p08Cam).toBeDefined();

    expect(PHASE3_GALLERY_CAMERAS['gallery.look'].p).toEqual(lookCam.p);
    expect(PHASE3_GALLERY_CAMERAS['gallery.look'].lookAt).toEqual(lookCam.look_at);
    expect(PHASE3_GALLERY_CAMERAS['gallery.look'].vfovDeg).toBeCloseTo(lookCam.vfov_deg, 5);

    expect(PHASE3_GALLERY_CAMERAS['gallery.test'].p).toEqual(p08Cam.p);
    expect(PHASE3_GALLERY_CAMERAS['gallery.test'].lookAt).toEqual(p08Cam.look_at);
    expect(PHASE3_GALLERY_CAMERAS['gallery.test'].vfovDeg).toBeCloseTo(p08Cam.vfov_deg, 5);

    expect(PHASE3_CARRIED_TORCH_OFFSET).toEqual([-0.35, 0.15, -0.55]);
    expect(PHASE3_STILL_TICK).toBe(120);
  });
});

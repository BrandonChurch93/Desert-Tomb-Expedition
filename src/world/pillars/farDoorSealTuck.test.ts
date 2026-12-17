import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildPillarsUnit } from './index';
import { PILLARS_FAR_DOOR } from './spec';

describe('pillars far-door retracted sun-seal jamb tuck (Ruling 538en)', () => {
  it('tucks both sun-seal halves behind the pylon jamb face when open without poking through the leaf back', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough', blenderAssets: false });
    try {
      const sealL = unit.group.getObjectByName('pillars_sun_seal_left');
      const sealR = unit.group.getObjectByName('pillars_sun_seal_right');
      expect(sealL).toBeTruthy();
      expect(sealR).toBeTruthy();

      const sealBaseZ = PILLARS_FAR_DOOR.sealCentre[2] - PILLARS_FAR_DOOR.leafLeftCentre[2]; // +0.165 m
      const bakedSealMinLocalZ = 0.0073; // measured from public/assets/pillars_treasury/hall_far_door.glb
      const bakedSealMaxLocalZ = 0.148; // measured from public/assets/pillars_treasury/hall_far_door.glb
      const leafFrontWorldZ = PILLARS_FAR_DOOR.leafLeftCentre[2] + PILLARS_FAR_DOOR.leafSize[2] * 0.5; // -53.00 m
      const leafBackWorldZ = PILLARS_FAR_DOOR.leafLeftCentre[2] - PILLARS_FAR_DOOR.leafSize[2] * 0.5; // -53.25 m

      // Shut (progress = 0): seal stays at exact base Z and meeting-seam X
      const leafHalfX = PILLARS_FAR_DOOR.leafSize[0] * 0.5;
      unit.setFarDoorOpen(0);
      expect(sealL!.position.z).toBeCloseTo(sealBaseZ, 5);
      expect(sealR!.position.z).toBeCloseTo(sealBaseZ, 5);
      expect(sealL!.position.x).toBeCloseTo(leafHalfX, 5);
      expect(sealR!.position.x).toBeCloseTo(-leafHalfX, 5);

      // Open (progress = 1): seal front tip sits >= 8 cm behind the door leaf front face (-53.00 m),
      // stays inside the leaf back (-53.25 m), and tucks >= 2 cm inward from the leaf inner meeting edge
      // so neither stereo eye sees an orange crescent or coplanar seam sliver in the doorway pocket gap.
      unit.setFarDoorOpen(1);
      const frontTipWorldZ = PILLARS_FAR_DOOR.leafLeftCentre[2] + sealL!.position.z + bakedSealMaxLocalZ;
      const backWorldZ = PILLARS_FAR_DOOR.leafLeftCentre[2] + sealL!.position.z + bakedSealMinLocalZ;
      expect(frontTipWorldZ).toBeLessThan(leafFrontWorldZ - 0.08);
      expect(backWorldZ).toBeGreaterThan(leafBackWorldZ + 0.02);
      expect(sealL!.position.x).toBeLessThanOrEqual(leafHalfX - 0.02);
      expect(sealR!.position.x).toBeGreaterThanOrEqual(-leafHalfX + 0.02);
      expect(sealR!.position.z).toBeCloseTo(sealL!.position.z, 5);
    } finally {
      unit.dispose();
    }
  });
});

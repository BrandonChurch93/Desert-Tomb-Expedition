import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildEscapeUnit, computeRoomSandOffsetY } from './index';
import {
  FLOOD_NORMAL_KEY,
  floodRoomHeightVertex,
  guardFloodBumpNormal,
  type EscapeFloodRoomDeltaUniforms,
} from './materials';
import { ESCAPE_BOUNDS } from './spec';

describe('Escape per-room interior sand flood (Ruling 538ja E1)', () => {
  it('keeps dry and 0.016 m Key Room floors low while flooded rooms rise independently', () => {
    const dryOff = computeRoomSandOffsetY(0, 0);
    const keyroomOff = computeRoomSandOffsetY(0.016, 0);
    const galleryOff = computeRoomSandOffsetY(0.38, 0);
    const burialOff = computeRoomSandOffsetY(0.92, 0);

    expect(dryOff).toBeLessThanOrEqual(-0.25);
    expect(keyroomOff).toBeLessThan(-0.10);
    expect(galleryOff).toBeGreaterThan(0.20);
    expect(burialOff).toBeGreaterThan(galleryOff);
  });

  it('writes independent per-room delta uniforms and resets to 0 when cleared', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: true });
    try {
      const mat = unit.sandFloodInteriorMesh.material as THREE.MeshStandardMaterial;
      const deltas = mat.userData.escapeRoomFloodDeltas as EscapeFloodRoomDeltaUniforms;
      expect(deltas).toBeDefined();

      unit.setRoomSandLevels?.({
        burial: 0.92,
        gallery: 0.38,
        keyroom: 0.016,
        bridge: 0.0,
        pillars: 0.0,
        ramp: 0.0,
      });
      unit.setEscapeProgress(0.56);

      const galleryY = unit.sandFloodInteriorMesh.position.y;
      const keyroomWorldY = galleryY + deltas.uEscFloodDeltaKeyroom.value;
      const burialWorldY = galleryY + deltas.uEscFloodDeltaBurial.value;
      const bridgeWorldY = galleryY + deltas.uEscFloodDeltaBridge.value;

      // Key Room stays below/at stone floor (-3.5 m), well below the pedestal top (~-2.65 m)
      expect(keyroomWorldY).toBeLessThan(ESCAPE_BOUNDS.floorLevelInterior - 0.10);
      // Bridge stays tucked below floor
      expect(bridgeWorldY).toBeLessThan(ESCAPE_BOUNDS.floorLevelInterior - 0.25);
      // Gallery and Burial remain visibly flooded at their own levels
      expect(galleryY).toBeGreaterThan(ESCAPE_BOUNDS.floorLevelInterior + 0.20);
      expect(burialWorldY).toBeGreaterThan(galleryY + 0.35);

      // Clearing roomSandLevels restores uniform scalar flood behavior
      unit.setRoomSandLevels?.(null);
      expect(deltas.uEscFloodDeltaBurial.value).toBe(0);
      expect(deltas.uEscFloodDeltaGallery.value).toBe(0);
      expect(deltas.uEscFloodDeltaKeyroom.value).toBe(0);
      expect(deltas.uEscFloodDeltaBridge.value).toBe(0);
      expect(deltas.uEscFloodDeltaPillars.value).toBe(0);
    } finally {
      unit.dispose();
    }
  });

  it('injects smooth doorway transitions into the flood vertex shader without breaking FLOOD_NORMAL_KEY', () => {
    const mat = new THREE.MeshStandardMaterial();
    guardFloodBumpNormal(mat);
    expect(mat.customProgramCacheKey()).toBe(FLOOD_NORMAL_KEY);

    const vs = floodRoomHeightVertex('#include <common>\nvoid main() {\n#include <begin_vertex>\n}');
    expect(vs).toContain('uEscFloodDeltaKeyroom');
    expect(vs).toContain('smoothstep( -72.2, -69.2, escFloodWorldZ )');
    expect(vs).toContain('smoothstep( -66.5, -64.5, escFloodWorldZ )');
    expect(vs).toContain('smoothstep( -28.0, -27.2, escFloodWorldZ )');
    mat.dispose();
  });
});

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  PORTAL4_UNLIT_FILL_FULL_BELOW,
  PORTAL4_UNLIT_FILL_OFF_ABOVE,
  PORTAL4_UNLIT_FILL_TINT,
  computePortal4UnlitFillShare,
} from './corridorsLoader';

function makePointLight(x: number, y: number, z: number, intensity: number, distance = 12, decay = 2): THREE.PointLight {
  const light = new THREE.PointLight(0xffb866, intensity, distance, decay);
  light.position.set(x, y, z);
  light.updateMatrixWorld(true);
  return light;
}

describe('Order 495ey: Portal 4 darkest-state unlit fill switch and tint', () => {
  it('keeps the exact Key Room / Gallery cool tint ratios and switch thresholds', () => {
    expect(PORTAL4_UNLIT_FILL_TINT).toEqual([0.0055, 0.007, 0.011]);
    expect(PORTAL4_UNLIT_FILL_FULL_BELOW).toBe(0.08);
    expect(PORTAL4_UNLIT_FILL_OFF_ABOVE).toBe(0.3);
  });

  it('returns 1 in the darkest state (no lit Bridge/KeyRoom fire, torch unlit or dropped far at z = -52.99)', () => {
    const unlitTorch = makePointLight(0, -1.9, -65.5, 0, 11, 2);
    const droppedTorchNearPillars = makePointLight(0, -3.42, -52.99, 4.5, 11, 2);
    const farHallTrough = makePointLight(-4, -2.5, -45, 5.0, 12, 2);
    expect(computePortal4UnlitFillShare([unlitTorch, droppedTorchNearPillars, farHallTrough])).toBe(1);
  });

  it('switches off immediately (share = 0) when the torch is carried in Bridge, Portal 4, or Key Room', () => {
    for (const z of [-55.0, -59.5, -64.5, -65.5, -66.5, -68.0]) {
      const carried = makePointLight(0, -1.9, z, 4.5, 11, 2);
      expect(computePortal4UnlitFillShare([carried])).toBe(0);
    }
  });

  it('switches off immediately (share = 0) when any Bridge fire or Key Room wall torch lights', () => {
    const bridgeBasin = makePointLight(-2.3, -2.8, -55.3, 4.0, 10, 2);
    const bridgeFarBowl = makePointLight(2.1, -2.7, -64.2, 6.0, 12, 2);
    const keyRoomTorch = makePointLight(1.25, -1.8, -67.4, 3.0, 9, 2);
    expect(computePortal4UnlitFillShare([bridgeBasin])).toBe(0);
    expect(computePortal4UnlitFillShare([bridgeFarBowl])).toBe(0);
    expect(computePortal4UnlitFillShare([keyRoomTorch])).toBe(0);
  });

  it('ignores hidden lights (visible = false on light or ancestor)', () => {
    const hiddenGroup = new THREE.Group();
    hiddenGroup.visible = false;
    const l = makePointLight(0, -2.0, -65.5, 6.0, 12, 2);
    hiddenGroup.add(l);
    hiddenGroup.updateMatrixWorld(true);
    expect(computePortal4UnlitFillShare([l])).toBe(1);
  });
});

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BlockoutScene, DOOR_HOLD_SPECS } from '../../../scenes/blockoutCore';
import { registerKingLod, setKingLodMode, setKingLodTier, updateKingLods } from './lod';

describe('Lead Ruling 538hn: far-kings light models required by Door 4 and in-place LOD upgrade', () => {
  it('requires gallery_kings_far_light on door4_gallery_south and schedules it right after gallery_kings_near', () => {
    const door4 = DOOR_HOLD_SPECS.find((d) => d.id === 'door4_gallery_south');
    expect(door4).toBeDefined();
    expect(door4!.requiredGroups).toContain('gallery_hall');
    expect(door4!.requiredGroups).toContain('gallery_kings_near');
    expect(door4!.requiredGroups).toContain('gallery_kings_far_light');
    expect(door4!.requiredGroups).not.toContain('gallery_kings_far');

    const order = BlockoutScene.WALK_PREFETCH_ORDER;
    expect(order.indexOf('gallery_kings_far_light')).toBe(order.indexOf('gallery_kings_near') + 1);
    expect(order.indexOf('gallery_kings_far_light')).toBeLessThan(order.indexOf('gallery_scorpion'));
    expect(order.indexOf('burial')).toBeLessThan(order.indexOf('gallery_kings_far'));
  });

  it('registerKingLod with initialIsLow=true keeps lowGeom far away and upgrades in place to fullGeom near', () => {
    const fullGeom = new THREE.BoxGeometry(1, 2, 1);
    const lowGeom = new THREE.BoxGeometry(1, 2, 1);
    const mesh = new THREE.Mesh(lowGeom, new THREE.MeshBasicMaterial());
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);

    setKingLodTier('rough');
    setKingLodMode('auto');
    const unregister = registerKingLod({
      id: 'king6_upgrade_test',
      mesh,
      fullGeom,
      lowGeom,
      worldCenter: [-3.7, -1.05, -78.9],
      switchToFullM: 10.0,
      switchToLowM: 12.0,
      initialIsLow: true,
    });

    try {
      // Far away (15 m) -> stays on lowGeom
      cam.position.set(0, 1.65, -64.0);
      cam.updateMatrixWorld(true);
      updateKingLods(cam);
      expect(mesh.geometry).toBe(lowGeom);

      // Inside switchToFullM (3.6 m) -> upgrades in place to fullGeom
      cam.position.set(0, 1.65, -77.5);
      cam.updateMatrixWorld(true);
      updateKingLods(cam);
      expect(mesh.geometry).toBe(fullGeom);
    } finally {
      unregister();
      fullGeom.dispose();
      lowGeom.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  });
});

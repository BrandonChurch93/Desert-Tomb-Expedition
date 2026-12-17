import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DOOR_HOLD_SPECS } from '../../../scenes/blockoutCore';
import { registerKingLod, updateKingLods } from './lod';
import { IN_WORK_KINGS } from './loader';

describe('Lead Ruling 538hn — lean far-kings light-model Door 4 preload', () => {
  it('Door 4 waits for gallery_hall, gallery_kings_near, and gallery_kings_far (Option A, Rulings 538jl/538jr)', () => {
    const door4 = DOOR_HOLD_SPECS.find((s) => s.id === 'door4_gallery_south');
    expect(door4).toBeDefined();
    expect(door4!.requiredGroups).toContain('gallery_hall');
    expect(door4!.requiredGroups).toContain('gallery_kings_near');
    expect(door4!.requiredGroups).toContain('gallery_kings_far');
  });

  it('covers all 5 far king model IDs with the light preload', () => {
    const farIds = new Set(['king6', 'king3', 'king8', 'king4', 'king5']);
    const farSlots = IN_WORK_KINGS.filter((k) => farIds.has(k.id));
    expect(farSlots.length).toBe(5);
  });

  it('registerKingLod with initialIsLow=true keeps mesh visible at mount and upgrades in place when full geometry is supplied', () => {
    const highGeo = new THREE.BoxGeometry(1, 2, 1);
    const lowGeo = new THREE.BoxGeometry(1, 2, 1);
    const mat = new THREE.MeshStandardMaterial({ color: 0xc29848 });
    const mesh = new THREE.Mesh(lowGeo, mat);
    const group = new THREE.Group();
    group.position.set(-3.1, -2.5, -75.5);
    group.add(mesh);
    group.updateMatrixWorld(true);

    const unregister = registerKingLod({
      id: 'king6_left_2_test',
      mesh,
      fullGeom: highGeo,
      lowGeom: lowGeo,
      worldCenter: [-3.1, -2.5, -75.5],
      switchToLowM: 15,
      switchToFullM: 12,
      initialIsLow: true,
    });
    expect(mesh.geometry).toBe(lowGeo);

    const nearCam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
    nearCam.position.set(0, -1.8, -75.5);
    nearCam.updateMatrixWorld(true);
    updateKingLods(nearCam);
    expect(mesh.geometry).toBe(highGeo);

    const farCam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
    farCam.position.set(0, -1.8, -55.0);
    farCam.updateMatrixWorld(true);
    updateKingLods(farCam);
    expect(mesh.geometry).toBe(lowGeo);

    unregister();
    highGeo.dispose();
    lowGeo.dispose();
    mat.dispose();
  });
});

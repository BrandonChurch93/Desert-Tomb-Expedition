import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  AIR_DUST_NEAR_FADE_M,
  AIR_FAN_NEAR_FADE_M,
  createGalleryLitAir,
  farthestSeenPointOfCard,
} from './litAir';

function cameraAt(from: readonly [number, number, number], to: readonly [number, number, number]): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(43, 1280 / 720, 0.05, 400);
  camera.position.set(from[0], from[1], from[2]);
  camera.lookAt(to[0], to[1], to[2]);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return camera;
}

/** A flat upright card across the view at z, `w` wide and `h` tall, centred on (0, y). */
function card(z: number, w: number, h: number, y = 0): THREE.Vector3[] {
  return [
    new THREE.Vector3(-w / 2, y + h / 2, z),
    new THREE.Vector3(w / 2, y + h / 2, z),
    new THREE.Vector3(w / 2, y - h / 2, z),
    new THREE.Vector3(-w / 2, y - h / 2, z),
  ];
}

describe('Gallery air cards: not drawn where all the camera sees of them is inside their own near fade', () => {
  it('a card wholly in view: the farthest seen point is its farthest corner', () => {
    const camera = cameraAt([0, 0, 0], [0, 0, -1]);
    const far = farthestSeenPointOfCard(card(-10, 2, 1), camera);
    expect(far).toBeCloseTo(Math.hypot(1, 0.5, 10), 5);
  });

  it('a wide card close in front: only the piece inside the view counts, not its far corners', () => {
    const camera = cameraAt([0, 0, 0], [0, 0, -1]);
    const corners = card(-0.65, 40, 40);
    expect(corners[0].length()).toBeGreaterThan(20);
    const far = farthestSeenPointOfCard(corners, camera);
    // the view's corner ray meets the card at 0.65 m depth: tan(21.5 deg) up, 16:9 of that across
    const t = Math.tan(THREE.MathUtils.degToRad(21.5));
    expect(far).toBeCloseTo(0.65 * Math.hypot(1, t, (t * 1280) / 720), 4);
    expect(far).toBeLessThan(AIR_DUST_NEAR_FADE_M);
  });

  it('a card behind the camera or off to the side: nothing seen', () => {
    const camera = cameraAt([0, 0, 0], [0, 0, -1]);
    expect(farthestSeenPointOfCard(card(5, 2, 1), camera)).toBe(-1);
    expect(farthestSeenPointOfCard(card(-3, 2, 1, 50), camera)).toBe(-1);
  });

  it('the same card and the same camera always give the same answer', () => {
    const camera = cameraAt([0.3, -1.85, -78], [0, -1.6, -70.3]);
    const corners = card(-76.8, 7.6, 1.55, -2.725);
    const a = farthestSeenPointOfCard(corners, camera);
    const b = farthestSeenPointOfCard(corners, camera);
    expect(b).toBe(a);
  });

  it('near the south door the cards the camera stands in are drawn empty, the others whole; whole again after each draw', () => {
    const rig = createGalleryLitAir(7);
    rig.group.updateMatrixWorld(true);
    const renderer = null as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    const during = (mesh: THREE.Mesh, camera: THREE.Camera): number => {
      mesh.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as unknown as THREE.Group);
      const count = mesh.geometry.drawRange.count;
      mesh.onAfterRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as unknown as THREE.Group);
      expect(mesh.geometry.drawRange.count).toBe(Infinity);
      return count;
    };
    const nearDoor = cameraAt([0, -1.85, -78.0], [0, -1.6, -70.3]);
    const fromTheDoor = cameraAt([0, -1.85, -73.0], [0, -1.6, -92.0]);

    const bank = (i: number): THREE.Mesh => rig.group.getObjectByName(`gallery_floor_dust_bank_${i}`) as THREE.Mesh;
    // the bank 1.2 m ahead: all that is on screen of it is inside 1.8 m
    expect(during(bank(2), nearDoor)).toBe(0);
    // the banks 3 m and 4.8 m ahead are seen beyond 1.8 m
    expect(during(bank(1), nearDoor)).toBe(Infinity);
    expect(during(bank(0), nearDoor)).toBe(Infinity);

    const fanSheets = (name: string): THREE.Mesh[] => (rig.group.getObjectByName(name) as THREE.Group).children as THREE.Mesh[];
    for (const side of ['left', 'right']) {
      // pillar 2's fans cross the aisle 0.65 m ahead of the near-door camera
      for (const sheet of fanSheets(`gallery_air_fan_${side}_2`)) expect(during(sheet, nearDoor)).toBe(0);
      // from the door end, looking down the hall, the same fans are seen beyond 2.4 m
      for (const sheet of fanSheets(`gallery_air_fan_${side}_2`)) expect(during(sheet, fromTheDoor)).toBe(Infinity);
    }
    expect(AIR_FAN_NEAR_FADE_M).toBe(2.4);
    expect(AIR_DUST_NEAR_FADE_M).toBe(1.8);

    // a view that puts another material on a card draws it whole
    const sheet = fanSheets('gallery_air_fan_left_2')[0];
    sheet.onBeforeRender(renderer, scene, nearDoor, sheet.geometry, new THREE.MeshBasicMaterial(), null as unknown as THREE.Group);
    expect(sheet.geometry.drawRange.count).toBe(Infinity);
    rig.dispose();
  });
});

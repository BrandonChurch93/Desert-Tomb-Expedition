import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ESCAPE_SCORPION_ROOT_NAME, EscapeGalleryCollapseController } from './galleryCollapseFx';
import { ScorpionRig } from '../../creatures/scorpion';

describe('EscapeGalleryCollapseController (rear gallery torches & firelight)', () => {
  it('relights rear gallery torches during active interior collapse and restores them cleanly outside that range', () => {
    const scene = new THREE.Scene();
    const galleryGroup = new THREE.Group();
    galleryGroup.name = 'unit_gallery';

    const torchL9 = new THREE.PointLight(0xff9933, 0);
    torchL9.name = 'gallery_torch_light_left_9';
    torchL9.visible = false;
    const torchR8 = new THREE.PointLight(0xff9933, 0);
    torchR8.name = 'gallery_torch_light_right_8';
    torchR8.visible = false;
    const scorpionRoot = new THREE.Group();
    scorpionRoot.name = ESCAPE_SCORPION_ROOT_NAME;
    scorpionRoot.position.y = 0.25;
    galleryGroup.add(torchL9, torchR8, scorpionRoot);

    const escapeAnchor = new THREE.Group();
    scene.add(galleryGroup, escapeAnchor);

    const ctrl = new EscapeGalleryCollapseController(42);

    // 1. Mid-escape interior collapse (escape.s12: progress = 0.55)
    // Leaves dynamic PointLights off (zero extra PBR light cost), mounts flames + wall glow + sand skirt,
    // and settles the scorpion carcass gently into the rising sand.
    ctrl.apply(escapeAnchor, true, 0.55);
    expect(torchL9.visible).toBe(false);
    expect(torchL9.intensity).toBe(0);
    expect(torchR8.visible).toBe(false);
    expect(torchR8.intensity).toBe(0);
    expect(scene.getObjectByName('escape_gallery_collapse_fx')).toBeDefined();
    expect(scene.getObjectByName('escape_torch_wall_glow')).toBeDefined();
    expect(scorpionRoot.position.y).toBeCloseTo(0.25 - 0.88, 4);

    // 2. Exterior night phase (escape.s13a: progress = 0.92) -> torches, flames & scorpion restored
    ctrl.apply(escapeAnchor, true, 0.92);
    expect(torchL9.visible).toBe(false);
    expect(torchL9.intensity).toBe(0);
    expect(scorpionRoot.position.y).toBeCloseTo(0.25, 4);
    expect(scene.getObjectByName('escape_gallery_collapse_fx')).toBeUndefined();

    // 3. Inactive escape (setActive(false)) -> cleanly restored
    ctrl.apply(escapeAnchor, false, 0.0);
    expect(torchL9.visible).toBe(false);
    expect(torchL9.intensity).toBe(0);
    expect(scorpionRoot.position.y).toBeCloseTo(0.25, 4);
    expect(scene.getObjectByName('escape_gallery_collapse_fx')).toBeUndefined();

    ctrl.dispose();
  });

  it('asserts ESCAPE_SCORPION_ROOT_NAME exists on ScorpionRig and warns once without throwing when absent', () => {
    const rig = new ScorpionRig(1);
    expect(rig.root.name).toBe(ESCAPE_SCORPION_ROOT_NAME);
    rig.dispose();

    const scene = new THREE.Scene();
    const escapeAnchor = new THREE.Group();
    scene.add(escapeAnchor);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const ctrl = new EscapeGalleryCollapseController(7);
      ctrl.apply(escapeAnchor, true, 0.45);
      ctrl.apply(escapeAnchor, true, 0.55);
      ctrl.restore();
      ctrl.apply(escapeAnchor, true, 0.55);
      expect(warnSpy).toHaveBeenCalledTimes(1);
      ctrl.dispose();
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('Order 248: escape_fallen_statue_shards keeps only the 42 grounded floor shards with zero frozen mid-air flecks', () => {
    const scene = new THREE.Scene();
    const escapeAnchor = new THREE.Group();
    scene.add(escapeAnchor);

    const ctrl = new EscapeGalleryCollapseController(42);
    ctrl.apply(escapeAnchor, true, 0.55);
    const shards = scene.getObjectByName('escape_fallen_statue_shards') as THREE.Mesh | undefined;
    expect(shards).toBeDefined();
    const pos = shards!.geometry.getAttribute('position');
    const idx = shards!.geometry.getIndex();
    expect(idx).not.toBeNull();
    // 42 grounded floor shards * 6 tris = 252 tris (756 indices), zero mid-air pebbles
    expect(idx!.count / 3).toBe(252);
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > maxY) maxY = y;
    }
    expect(maxY).toBeLessThanOrEqual(-2.45);
    ctrl.dispose();
  });
});

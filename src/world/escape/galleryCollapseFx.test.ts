import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EscapeGalleryCollapseController } from './galleryCollapseFx';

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
    galleryGroup.add(torchL9, torchR8);

    const escapeAnchor = new THREE.Group();
    scene.add(galleryGroup, escapeAnchor);

    const ctrl = new EscapeGalleryCollapseController(42);

    // 1. Mid-escape interior collapse (escape.s12: progress = 0.55)
    // Leaves dynamic PointLights off (zero extra PBR light cost) and mounts flames + merged wall glow
    ctrl.apply(escapeAnchor, true, 0.55);
    expect(torchL9.visible).toBe(false);
    expect(torchL9.intensity).toBe(0);
    expect(torchR8.visible).toBe(false);
    expect(torchR8.intensity).toBe(0);
    expect(scene.getObjectByName('escape_gallery_collapse_fx')).toBeDefined();
    expect(scene.getObjectByName('escape_torch_wall_glow')).toBeDefined();

    // 2. Exterior night phase (escape.s13a: progress = 0.92) -> torches & flames restored
    ctrl.apply(escapeAnchor, true, 0.92);
    expect(torchL9.visible).toBe(false);
    expect(torchL9.intensity).toBe(0);
    expect(scene.getObjectByName('escape_gallery_collapse_fx')).toBeUndefined();

    // 3. Inactive escape (setActive(false)) -> cleanly restored
    ctrl.apply(escapeAnchor, false, 0.0);
    expect(torchL9.visible).toBe(false);
    expect(torchL9.intensity).toBe(0);
    expect(scene.getObjectByName('escape_gallery_collapse_fx')).toBeUndefined();

    ctrl.dispose();
  });
});

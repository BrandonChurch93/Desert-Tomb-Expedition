import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  ESCAPE_COLLAPSE_FIRE_TRIANGLE_CAP,
  ESCAPE_GALLERY_SAND_MOUND_NAME,
  ESCAPE_GALLERY_SAND_MOUND_NIGHT_COLOR,
  ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE,
  EscapeGalleryCollapseController,
} from './galleryCollapseFx';

function makeGallerySandMound(): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial } {
  const geo = new THREE.ConeGeometry(0.8, 0.65, 16);
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.41, 0.238, 0.126),
    emissive: new THREE.Color(0.47, 0.234, 0.1),
    emissiveIntensity: 1.0,
    roughness: 1,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = ESCAPE_GALLERY_SAND_MOUND_NAME;
  return { mesh, mat };
}

function triangleCount(mesh: THREE.Mesh): number {
  const geo = mesh.geometry as THREE.BufferGeometry;
  if (geo.index) return geo.index.count / 3;
  const pos = geo.getAttribute('position');
  return pos ? pos.count / 3 : 0;
}

describe('Ruling 538ja E2: gallery_sand_mound night-escape brightness & Ruling 538iv fire gate', () => {
  it('darkens gallery_sand_mound during active escape across progress values and restores cleanly when inactive', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    const { mesh, mat } = makeGallerySandMound();
    const origColor = mat.color.clone();
    const origEmissive = mat.emissive.clone();
    scene.add(anchor, mesh);

    const ctrl = new EscapeGalleryCollapseController(1);

    // Active at progress = 0.5 (mid interior escape)
    ctrl.apply(anchor, true, 0.5);
    expect(mat.color.r).toBeCloseTo(ESCAPE_GALLERY_SAND_MOUND_NIGHT_COLOR[0], 5);
    expect(mat.color.g).toBeCloseTo(ESCAPE_GALLERY_SAND_MOUND_NIGHT_COLOR[1], 5);
    expect(mat.color.b).toBeCloseTo(ESCAPE_GALLERY_SAND_MOUND_NIGHT_COLOR[2], 5);
    expect(mat.emissive.r).toBeCloseTo(ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE[0], 5);
    expect(mat.emissive.g).toBeCloseTo(ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE[1], 5);
    expect(mat.emissive.b).toBeCloseTo(ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE[2], 5);

    // Still darkened even when progress >= 0.85 (e.g. player still in Key Room looking south)
    ctrl.apply(anchor, true, 0.92);
    expect(mat.emissive.r).toBeCloseTo(ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE[0], 5);

    // Restores exact original color & emissive when escape is inactive
    ctrl.apply(anchor, false, 0);
    expect(mat.color.r).toBeCloseTo(origColor.r, 6);
    expect(mat.color.g).toBeCloseTo(origColor.g, 6);
    expect(mat.color.b).toBeCloseTo(origColor.b, 6);
    expect(mat.emissive.r).toBeCloseTo(origEmissive.r, 6);
    expect(mat.emissive.g).toBeCloseTo(origEmissive.g, 6);
    expect(mat.emissive.b).toBeCloseTo(origEmissive.b, 6);

    ctrl.dispose();
    mesh.geometry.dispose();
    mat.dispose();
  });

  it('applies lazily if gallery_sand_mound mounts after escape becomes active', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    scene.add(anchor);

    const ctrl = new EscapeGalleryCollapseController(1);
    ctrl.apply(anchor, true, 0.35);

    const { mesh, mat } = makeGallerySandMound();
    const origEmissive = mat.emissive.clone();
    scene.add(mesh);

    ctrl.apply(anchor, true, 0.36);
    expect(mat.emissive.r).toBeCloseTo(ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE[0], 5);

    ctrl.dispose();
    expect(mat.emissive.r).toBeCloseTo(origEmissive.r, 6);
    mesh.geometry.dispose();
    mat.dispose();
  });

  it('Ruling 538iv Item 3c gate: escape gallery collapse fire meshes stay within 640 triangles', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    scene.add(anchor);

    const ctrl = new EscapeGalleryCollapseController(1);
    ctrl.apply(anchor, true, 0.45);

    const flames = scene.getObjectByName('escape_torch_flames') as THREE.Mesh | undefined;
    const glow = scene.getObjectByName('escape_torch_wall_glow') as THREE.Mesh | undefined;
    expect(flames).toBeDefined();
    expect(glow).toBeDefined();

    const totalFireTris = triangleCount(flames!) + triangleCount(glow!);
    expect(totalFireTris).toBeGreaterThan(0);
    expect(totalFireTris).toBeLessThanOrEqual(ESCAPE_COLLAPSE_FIRE_TRIANGLE_CAP);

    ctrl.dispose();
  });
});

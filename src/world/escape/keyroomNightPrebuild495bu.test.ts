import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildEscapeUnit } from './index';
import { createNightSkyDome, EscapeNightAtmosphereController } from './nightSky';
import { collectWarmupMeshesForAreas } from '../../scene/roomWarmup';

describe('Order 495bu Part B: Key Room run-out night-sky prebuild under area 9', () => {
  it('createNightSkyDome(bakedTex) reuses the supplied texture and skips procedural DataTexture generation', () => {
    const bakedTex = new THREE.Texture();
    bakedTex.name = 'test_baked_night_sky';
    const dome = createNightSkyDome(bakedTex);
    const mat = dome.material as THREE.MeshBasicMaterial;
    expect(mat.map).toBe(bakedTex);
    expect(mat.map).not.toBeInstanceOf(THREE.DataTexture);
    dome.geometry.dispose();
    mat.dispose();
    bakedTex.dispose();
  });

  it('prebuild(group) attaches skyDome, starfield, and framing hidden under escapeUnit.group so area-9 hidden warmup discovers them', () => {
    const scene = new THREE.Scene();
    const worldRoot = new THREE.Group();
    scene.add(worldRoot);

    const unit = buildEscapeUnit({ seed: 42, initialActive: false, initialProgress: 0 });
    unit.group.userData.areaId = '9';
    worldRoot.add(unit.group);

    unit.attachInPassWarmup(worldRoot);

    const dome = unit.group.getObjectByName('escape_night_sky_dome');
    const stars = unit.group.getObjectByName('escape_night_stars');
    const framing = unit.group.getObjectByName('escape_exterior_night_framing');

    expect(dome).toBeDefined();
    expect(stars).toBeDefined();
    expect(framing).toBeDefined();

    // All three must stay hidden until night blend > 0.001
    expect(dome!.visible).toBe(false);
    expect(stars!.visible).toBe(false);
    expect(framing!.visible).toBe(false);

    // Area-9 hidden warmup scanner (on 134th: 5-arg collectWarmupMeshesForAreas with hiddenNames)
    // must discover skyDome, starfield, and the framing meshes while they stay hidden under area '9'.
    const discovered = collectWarmupMeshesForAreas(
      worldRoot,
      ['9'],
      ['escape_night_sky_dome', 'escape_night_stars', 'escape_night_desert_framing'],
    );
    const discoveredNames = new Set(discovered.map((o) => o.name));
    expect(discoveredNames.has('escape_night_sky_dome')).toBe(true);
    expect(discoveredNames.has('escape_night_stars')).toBe(true);

    const framingMeshes: THREE.Object3D[] = [];
    framing!.traverse((node) => {
      if (node instanceof THREE.Mesh || node instanceof THREE.Points) {
        framingMeshes.push(node);
      }
    });
    expect(framingMeshes.length).toBeGreaterThanOrEqual(5);
    const discoveredFramingCount = framingMeshes.filter((m) => discovered.includes(m)).length;
    expect(discoveredFramingCount).toBeGreaterThanOrEqual(5);

    unit.dispose();
  });

  it('NightAtmosphereController.apply() reuses pre-built hidden objects under hostGroup without adding new scene children, and restore() hides them again', () => {
    const scene = new THREE.Scene();
    const hostGroup = new THREE.Group();
    hostGroup.userData.areaId = '9';
    scene.add(hostGroup);

    const ctrl = new EscapeNightAtmosphereController(7);
    const bakedTex = new THREE.Texture();
    ctrl.setSkyDomeTexture(bakedTex);
    const prebuilt = ctrl.prebuild(hostGroup);
    expect(prebuilt.length).toBeGreaterThanOrEqual(7);

    const domeBefore = hostGroup.getObjectByName('escape_night_sky_dome') as THREE.Mesh;
    const starsBefore = hostGroup.getObjectByName('escape_night_stars') as THREE.Points;
    const framingBefore = hostGroup.getObjectByName('escape_exterior_night_framing') as THREE.Group;

    expect((domeBefore.material as THREE.MeshBasicMaterial).map).toBe(bakedTex);
    expect(domeBefore.visible).toBe(false);
    expect(starsBefore.visible).toBe(false);
    expect(framingBefore.visible).toBe(false);

    const sceneChildrenBefore = scene.children.length;
    const hostChildrenBefore = hostGroup.children.length;

    ctrl.apply(scene, 0.35, 1.2, 1.0, -68.13);

    expect(scene.children.length).toBe(sceneChildrenBefore);
    expect(hostGroup.children.length).toBe(hostChildrenBefore);
    expect(hostGroup.getObjectByName('escape_night_sky_dome')).toBe(domeBefore);
    expect(hostGroup.getObjectByName('escape_night_stars')).toBe(starsBefore);
    expect(hostGroup.getObjectByName('escape_exterior_night_framing')).toBe(framingBefore);
    expect(domeBefore.visible).toBe(true);
    expect(starsBefore.visible).toBe(true);
    expect(framingBefore.visible).toBe(true);

    ctrl.restore();
    expect(domeBefore.visible).toBe(false);
    expect(starsBefore.visible).toBe(false);
    expect(framingBefore.visible).toBe(false);
    expect(domeBefore.parent).toBe(hostGroup);
    expect(starsBefore.parent).toBe(hostGroup);
    expect(framingBefore.parent).toBe(hostGroup);

    ctrl.dispose();
    expect(hostGroup.children.length).toBe(0);
  });
});

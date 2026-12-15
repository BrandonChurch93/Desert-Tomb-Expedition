// The Gallery's point-light count is held in steps (lightCountPads.ts), so that lighting more wall torches does not
// make the page compile every material again (walk frame f0435: torches 6 and 15 took the count from 23 to 25).

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildGalleryLookSample } from './index';
import { createGalleryForeFill } from './polish';
import {
  createGalleryLightCountPads,
  galleryLightCountStep,
  GALLERY_LIGHT_COUNT_STEPS,
  GALLERY_LIGHT_PAD_COUNT,
} from './lightCountPads';

/** The point lights the renderer would count below `root`: it walks visible objects only. */
function countedPointLights(root: THREE.Object3D): THREE.PointLight[] {
  const out: THREE.PointLight[] = [];
  root.traverseVisible((o) => {
    if ((o as THREE.PointLight).isPointLight === true) out.push(o as THREE.PointLight);
  });
  return out;
}

const flags = (lit: readonly number[]): boolean[] => {
  const out = new Array<boolean>(16).fill(false);
  for (const i of lit) out[i] = true;
  return out;
};

/** The wall torches the walk lights: six as the walker comes up the hall, two more at z -103.5 (src/walk/simulation.ts). */
const WALK_FIRST = [0, 9, 2, 11, 4, 13];
const WALK_SECOND = [...WALK_FIRST, 6, 15];

describe('Gallery point-light count pads', () => {
  it('holds the count at 0, 12 or 20', () => {
    expect(GALLERY_LIGHT_COUNT_STEPS).toEqual([12, 20]);
    expect(GALLERY_LIGHT_PAD_COUNT).toBe(11);
    expect(galleryLightCountStep(0)).toBe(0);
    for (let on = 1; on <= 12; on++) expect(galleryLightCountStep(on)).toBe(12);
    for (let on = 13; on <= 20; on++) expect(galleryLightCountStep(on)).toBe(20);
  });

  it('the built Gallery counts the same number of point lights after the walk lights torches 6 and 15', () => {
    const gallery = buildGalleryLookSample({ seed: 1, initialTorchesLit: flags([]) });
    try {
      gallery.setLitTorches(flags([]), 0);
      expect(countedPointLights(gallery.group).length).toBe(0);

      gallery.setLitTorches(flags(WALK_FIRST), 1);
      const first = countedPointLights(gallery.group).length;
      gallery.setLitTorches(flags(WALK_SECOND), 2);
      const second = countedPointLights(gallery.group).length;
      expect(first).toBe(12);
      expect(second).toBe(first);

      // The torch lights' own `.visible` is as the torch code sets it: lit ones on, the rest off.
      for (let i = 0; i < 16; i++) expect(gallery.lights[i]!.visible).toBe(WALK_SECOND.includes(i));
      expect(gallery.lights.length).toBe(16);

      // One torch: the same count. (No hall is loaded in this test, so there are no fill lights and twelve torch
      // lights fill the first step; with the hall's four fills the step is full at eight torches, see below.)
      gallery.setLitTorches(flags([3]), 3);
      expect(countedPointLights(gallery.group).length).toBe(12);
      gallery.setLitTorches(flags([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), 4);
      expect(countedPointLights(gallery.group).length).toBe(12);
      gallery.setLitTorches(flags([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 4);
      expect(countedPointLights(gallery.group).length).toBe(20);
      gallery.setLitTorches(new Array<boolean>(16).fill(true), 5);
      expect(countedPointLights(gallery.group).length).toBe(20);

      // Back to dark: no pad stays on.
      gallery.setLitTorches(flags([]), 6);
      expect(countedPointLights(gallery.group).length).toBe(0);
    } finally {
      gallery.dispose();
    }
  });

  it('a pad lights nothing, casts no shadow, and its visibility cannot be set', () => {
    const root = new THREE.Group();
    const light = new THREE.PointLight(0xffb060, 3, 14.5, 1.65);
    root.add(light);
    const rig = createGalleryLightCountPads(root, [light]);
    expect(rig.pads.length).toBe(GALLERY_LIGHT_PAD_COUNT);
    for (const pad of rig.pads) {
      root.add(pad);
      expect(pad.intensity).toBe(0);
      expect(pad.color.getHex()).toBe(0x000000);
      expect(pad.castShadow).toBe(false);
      expect(pad.name.startsWith('gallery_point_light_pad_')).toBe(true);
    }
    expect(rig.lightsOn()).toBe(1);
    expect(countedPointLights(root).length).toBe(12);
    for (const pad of rig.pads) pad.visible = false;
    expect(countedPointLights(root).length).toBe(12);
    light.visible = false;
    for (const pad of rig.pads) pad.visible = true;
    expect(countedPointLights(root).length).toBe(0);
  });

  it('counts the fill lights with the torch lights, through the group they stand in', () => {
    const root = new THREE.Group();
    const torchLights = Array.from({ length: 16 }, () => {
      const l = new THREE.PointLight(0xffb060, 0, 14.5, 1.65);
      l.visible = false;
      root.add(l);
      return l;
    });
    const rig = createGalleryLightCountPads(root, torchLights);
    for (const pad of rig.pads) root.add(pad);
    const hall = new THREE.Group();
    root.add(hall);
    const fill = createGalleryForeFill();
    hall.add(fill.light);
    const fills: THREE.PointLight[] = [];
    hall.traverse((o) => {
      if ((o as THREE.PointLight).isPointLight === true) fills.push(o as THREE.PointLight);
    });
    expect(fills.length).toBe(4);
    rig.track(fills);
    rig.track(fills); // naming them twice counts them once

    const light = (lit: readonly number[]): void => {
      torchLights.forEach((l, i) => {
        l.visible = lit.includes(i);
      });
      fill.update(Math.min(1, lit.length / 6));
    };

    light([]);
    expect(countedPointLights(root).length).toBe(0);
    light(WALK_FIRST);
    expect(rig.lightsOn()).toBe(10);
    expect(countedPointLights(root).length).toBe(12);
    light(WALK_SECOND);
    expect(rig.lightsOn()).toBe(12);
    expect(countedPointLights(root).length).toBe(12);
    expect(countedPointLights(root).filter((l) => l.name.startsWith('gallery_point_light_pad_')).length).toBe(0);

    // The fills come on a moment before a torch light does (the flame has to catch): the count is already there.
    torchLights.forEach((l) => {
      l.visible = false;
    });
    expect(rig.lightsOn()).toBe(4);
    expect(countedPointLights(root).length).toBe(12);

    // While the hall's group is hidden its fills are not counted by the renderer, nor here: the pads make it up.
    light(WALK_FIRST);
    hall.visible = false;
    expect(rig.lightsOn()).toBe(6);
    expect(countedPointLights(root).length).toBe(12);
    hall.visible = true;

    light([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(rig.lightsOn()).toBe(13);
    expect(countedPointLights(root).length).toBe(20);
    light([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(countedPointLights(root).length).toBe(20);
  });
});

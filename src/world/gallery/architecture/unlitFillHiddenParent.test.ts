// Guard: the unlit fill of the hall is taken away only by a light that really lights the picture. A light under a
// hidden parent lights nothing (three.js leaves out everything under a hidden object), so it must not count as a
// burning fire. In capture mode the carried torch light hangs under the hidden torch tool behind the far end of the
// hall with its own flag set: asked by that flag alone, it took the fill away and the unlit hall was drawn too dark
// (Ruling 538kx, cause 3).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { archLightShines } from './loader';

const HERE = dirname(fileURLToPath(import.meta.url));
const loaderSource = readFileSync(resolve(HERE, 'loader.ts'), 'utf8');

/** The lights three.js itself would use for a drawn frame: it walks the scene and stops at a hidden object. */
function lightsThreeUses(root: THREE.Object3D): THREE.Light[] {
  const out: THREE.Light[] = [];
  const walk = (o: THREE.Object3D): void => {
    if (!o.visible) return;
    if ((o as THREE.Light).isLight) out.push(o as THREE.Light);
    for (const child of o.children) walk(child);
  };
  walk(root);
  return out;
}

function carried(): { scene: THREE.Scene; tool: THREE.Group; light: THREE.PointLight } {
  const scene = new THREE.Scene();
  const hands = new THREE.Group();
  const tool = new THREE.Group();
  const light = new THREE.PointLight(0xffaa66, 15.4);
  scene.add(hands);
  hands.add(tool);
  tool.add(light);
  return { scene, tool, light };
}

describe('the unlit fill of the hall asks whether a light really shines', () => {
  it('counts a shown light under shown parents', () => {
    const { scene, light } = carried();
    expect(archLightShines(light)).toBe(true);
    expect(lightsThreeUses(scene)).toContain(light);
  });

  it('does not count a light whose parent is hidden, though its own flag is set', () => {
    const { scene, tool, light } = carried();
    tool.visible = false;
    expect(light.visible).toBe(true);
    expect(light.intensity).toBeGreaterThan(0.01);
    expect(archLightShines(light)).toBe(false);
    expect(lightsThreeUses(scene)).not.toContain(light);
  });

  it('does not count a light under a hidden object further up', () => {
    const { scene, tool, light } = carried();
    tool.parent!.visible = false;
    expect(archLightShines(light)).toBe(false);
    expect(lightsThreeUses(scene)).not.toContain(light);
    tool.parent!.visible = true;
    scene.visible = false;
    expect(archLightShines(light)).toBe(false);
  });

  it('does not count a hidden light or a light at zero, as before', () => {
    const { light } = carried();
    light.visible = false;
    expect(archLightShines(light)).toBe(false);
    light.visible = true;
    light.intensity = 0;
    expect(archLightShines(light)).toBe(false);
    light.intensity = 0.01;
    expect(archLightShines(light)).toBe(false);
    light.intensity = 0.02;
    expect(archLightShines(light)).toBe(true);
  });

  it('agrees with three.js for every mix of hidden and shown on the way up', () => {
    for (let mask = 0; mask < 16; mask++) {
      const { scene, tool, light } = carried();
      const chain: THREE.Object3D[] = [scene, tool.parent!, tool, light];
      chain.forEach((o, i) => {
        o.visible = (mask & (1 << i)) !== 0;
      });
      expect(archLightShines(light)).toBe(lightsThreeUses(scene).includes(light));
    }
  });

  it('is the rule the hall uses for its unlit fill', () => {
    const start = loaderSource.indexOf('const syncUnlitFloor');
    expect(start).toBeGreaterThan(0);
    const body = loaderSource.slice(start, loaderSource.indexOf('const shellParts', start));
    expect(body).toContain('archLightShines(l)');
    expect(body).not.toMatch(/\bl\.visible\b/);
  });
});

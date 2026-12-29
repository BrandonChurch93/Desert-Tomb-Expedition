// Order 200: a film take may add one fill light for the shots that fall before the walk lights a room; the game never does.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import type { Engine } from '../core/engine';
import { FILM_FILL_NAME, frameInterface } from './interface';

const HERE = dirname(fileURLToPath(import.meta.url));

function page() {
  const scene = new THREE.Scene();
  return { scene, api: frameInterface({ scene, blockout: null } as unknown as Engine) };
}

describe('the fill light of a film take (Order 200)', () => {
  it('is not in the scene until asked, then one light of the strength asked', () => {
    const { scene, api } = page();
    expect(api.filmFill()).toBe(0);
    expect(scene.getObjectByName(FILM_FILL_NAME)).toBeUndefined();
    expect(api.setFilmFill(0.35)).toBe(0.35);
    expect(api.setFilmFill(0.9)).toBe(0.9);
    const lights = scene.children.filter((o) => o.name === FILM_FILL_NAME);
    expect(lights.length).toBe(1);
    expect((lights[0] as THREE.HemisphereLight).isHemisphereLight).toBe(true);
    expect(api.filmFill()).toBe(0.9);
  });
  it('is taken away by 0, and by anything that is no strength', () => {
    const { scene, api } = page();
    api.setFilmFill(0.5);
    expect(api.setFilmFill(0)).toBe(0);
    expect(scene.children.length).toBe(0);
    api.setFilmFill(0.5);
    expect(api.setFilmFill(Number.NaN)).toBe(0);
    expect(api.setFilmFill(-1)).toBe(0);
    expect(scene.children.length).toBe(0);
    expect(api.filmFill()).toBe(0);
  });
  it('is called by nothing in the game: only the frame interface names it', () => {
    const src = join(HERE, '..');
    for (const file of ['main.ts', 'core/engine.ts', 'scenes/blockoutCore.ts', 'hands/tools.ts']) {
      expect(readFileSync(join(src, file), 'utf8')).not.toMatch(/setFilmFill|film-fill-200|FILM_FILL_NAME/);
    }
  });
});

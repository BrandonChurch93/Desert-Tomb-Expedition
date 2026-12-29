// Order 197: a film take draws none of the game's floating words; the game keeps them (it never calls setWorldWords).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import type { Engine } from '../core/engine';
import { frameInterface } from './interface';

const HERE = dirname(fileURLToPath(import.meta.url));

function page() {
  const group = new THREE.Group();
  const word = new THREE.Sprite(new THREE.SpriteMaterial({ opacity: 0.5 }));
  word.position.set(22.72, -0.16, 54.81); word.scale.set(0.554, 0.14, 1);
  group.add(word);
  const engine = { blockout: { messagesGroup: group } };
  return { group, word, api: frameInterface(engine as unknown as Engine) };
}

describe('the floating words of a film take (Order 197)', () => {
  it('turns the whole group of words off and on, and answers what holds', () => {
    const { group, api } = page();
    expect(group.visible).toBe(true);
    expect(api.setWorldWords(false)).toBe(false);
    expect(group.visible).toBe(false);
    expect(api.setWorldWords(true)).toBe(true);
    expect(group.visible).toBe(true);
  });
  it('reads the words as the scene holds them', () => {
    const { api, word } = page();
    api.setWorldWords(false);
    word.visible = true;
    expect(api.worldWords()).toEqual({ groupShown: false, words: [{ position: [22.72, -0.16, 54.81], size: [0.554, 0.14], shown: true, opacity: 0.5 }] });
  });
  it('answers null where the scene has no words', () => {
    const api = frameInterface({ blockout: null } as unknown as Engine);
    expect(api.setWorldWords(false)).toBe(null);
    expect(api.worldWords()).toBe(null);
  });
  it('is called by nothing in the game: only the frame interface names it', () => {
    const src = join(HERE, '..');
    for (const file of ['main.ts', 'core/engine.ts', 'scenes/blockoutCore.ts', 'hands/tools.ts']) {
      expect(readFileSync(join(src, file), 'utf8')).not.toMatch(/setWorldWords|messagesGroup\.visible/);
    }
  });
});

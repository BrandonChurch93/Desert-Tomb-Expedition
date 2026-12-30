import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EscapeNightAtmosphereController } from './nightSky';
import {
  RESTART_WORDS_CONTROLLER,
  RESTART_WORDS_CONTROLLER_HANDS_FULL,
  RESTART_WORDS_DESKTOP,
  RESTART_WORDS_HAND,
  RESTART_WORDS_HAND_HANDS_FULL,
} from '../../walk/live-restart';

describe('Order 367: night canyon mouth hitch fixes', () => {
  it('caches exterior_desert_horizon welded smooth normals BufferAttribute across restore() and re-apply()', () => {
    const scene = new THREE.Scene();
    const geo = new THREE.BoxGeometry(10, 4, 10, 2, 2, 2);
    const origNormals = geo.getAttribute('normal');
    const mat = new THREE.MeshStandardMaterial({ color: 0xc2a178 });
    const horizon = new THREE.Mesh(geo, mat);
    horizon.name = 'exterior_desert_horizon';
    scene.add(horizon);

    const night = new EscapeNightAtmosphereController();
    try {
      // First apply (e.g. warmup nightEscape pass): computes and caches smooth normals
      night.apply(scene, 1.0);
      const firstSmooth = geo.getAttribute('normal');
      expect(firstSmooth).not.toBe(origNormals);
      expect(geo.userData.__escapeWeldedSmoothNormals).toBe(firstSmooth);

      // Restore (back to daylight after warmup)
      night.restore();
      expect(geo.getAttribute('normal')).toBe(origNormals);

      // Second apply (first outdoor night frame during live escape): must reuse exact same BufferAttribute
      night.apply(scene, 1.0);
      const secondSmooth = geo.getAttribute('normal');
      expect(secondSmooth).toBe(firstSmooth);
    } finally {
      night.dispose();
      geo.dispose();
      mat.dispose();
    }
  });

  it('pre-warms all 5 escape_canyon_mouth restart prompts with exact liveRestartPrompts keys in blockoutCore.ts', () => {
    const src = readFileSync(resolve(__dirname, '../../scenes/blockoutCore.ts'), 'utf8');
    const expectedConstants = [
      'RESTART_WORDS_DESKTOP',
      'RESTART_WORDS_CONTROLLER',
      'RESTART_WORDS_HAND',
      'RESTART_WORDS_CONTROLLER_HANDS_FULL',
      'RESTART_WORDS_HAND_HANDS_FULL',
    ];
    for (const name of expectedConstants) {
      expect(src).toContain(`{ thing: 'mask', kind: 'take', strongShadow: true, text: ${name} }`);
    }
    // Sanity check that the imported constants remain non-empty strings
    for (const text of [
      RESTART_WORDS_DESKTOP,
      RESTART_WORDS_CONTROLLER,
      RESTART_WORDS_HAND,
      RESTART_WORDS_CONTROLLER_HANDS_FULL,
      RESTART_WORDS_HAND_HANDS_FULL,
    ]) {
      expect(text.length).toBeGreaterThan(0);
    }
  });

  it('defers escape_canyon_mouth session report snapshot/save/show off the XR frame in main.ts', () => {
    const src = readFileSync(resolve(__dirname, '../../main.ts'), 'utf8');
    const idx = src.indexOf("st?.stateId === 'escape_canyon_mouth'");
    expect(idx).toBeGreaterThan(0);
    const block = src.slice(idx, idx + 700);
    expect(block).toContain('setTimeout(');
    expect(block).toContain("snapshot('escape_finished')");
    expect(block).toContain('saveSessionReport(snap)');
  });
});

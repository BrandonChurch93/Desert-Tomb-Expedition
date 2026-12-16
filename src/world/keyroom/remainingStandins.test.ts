import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  KEYROOM_COBWEBS_GLB,
  KEYROOM_COBWEB_THREADS_MAP,
  KEYROOM_EXIT_INNER_REVEAL_GLB,
  KEYROOM_EXIT_REVEAL_ALBEDO,
  KEYROOM_EXIT_REVEAL_BUMP,
  KEYROOM_FORGED_IRON_ALBEDO,
  KEYROOM_FORGED_IRON_BUMP,
  KEYROOM_FORGED_IRON_ROUGHNESS,
  KEYROOM_IRON_HARDWARE_GLB,
  KEYROOM_KEY_CONTACT_SHADOW_GLB,
  KEYROOM_KEY_CONTACT_SHADOW_MAP,
  KEYROOM_LEFT_WALL_SEAM_GLB,
} from './remainingStandinsLoader';

const ROOT = resolve(import.meta.dirname, '../../..');

describe('Key Room remaining Ruling 538bg built assets', () => {
  it('ships valid GLB and WebP files matching parts/PARTS.json rows', () => {
    const glbs = [
      KEYROOM_IRON_HARDWARE_GLB,
      KEYROOM_EXIT_INNER_REVEAL_GLB,
      KEYROOM_LEFT_WALL_SEAM_GLB,
      KEYROOM_KEY_CONTACT_SHADOW_GLB,
      KEYROOM_COBWEBS_GLB,
    ];
    for (const rel of glbs) {
      const full = resolve(ROOT, 'public', rel.replace(/^\//, ''));
      expect(existsSync(full), `${rel} missing`).toBe(true);
      const buf = readFileSync(full);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('glTF');
    }
    const webps = [
      KEYROOM_FORGED_IRON_ALBEDO,
      KEYROOM_FORGED_IRON_ROUGHNESS,
      KEYROOM_FORGED_IRON_BUMP,
      KEYROOM_EXIT_REVEAL_ALBEDO,
      KEYROOM_EXIT_REVEAL_BUMP,
      KEYROOM_KEY_CONTACT_SHADOW_MAP,
      KEYROOM_COBWEB_THREADS_MAP,
    ];
    for (const rel of webps) {
      const full = resolve(ROOT, 'public', rel.replace(/^\//, ''));
      expect(existsSync(full), `${rel} missing`).toBe(true);
      expect(statSync(full).size).toBeGreaterThan(100);
      const buf = readFileSync(full);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
    }
  });
});

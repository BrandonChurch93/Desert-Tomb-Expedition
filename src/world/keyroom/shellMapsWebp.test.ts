import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const KEYROOM_SHELL_WEBP_FILES = [
  'shell_ashlar_albedo.webp',
  'shell_ashlar_normal.webp',
  'frame_stone_albedo.webp',
  'frame_stone_normal.webp',
  'monolith_stone_albedo.webp',
  'monolith_stone_normal.webp',
] as const;

describe('keyroom baked shell/frame/monolith WebP maps (Ruling 537e)', () => {
  it('ships all 6 valid static WebP maps under public/assets/keyroom/ well under 300 KB total', () => {
    const dir = join(process.cwd(), 'public/assets/keyroom');
    let totalBytes = 0;
    for (const file of KEYROOM_SHELL_WEBP_FILES) {
      const full = join(dir, file);
      expect(existsSync(full), file).toBe(true);
      const buf = readFileSync(full);
      expect(buf.length, file).toBeGreaterThan(500);
      expect(buf.subarray(0, 4).toString('ascii'), `${file} RIFF header`).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii'), `${file} WEBP header`).toBe('WEBP');
      totalBytes += buf.length;
    }
    expect(totalBytes).toBeLessThanOrEqual(200_000);
  });
});

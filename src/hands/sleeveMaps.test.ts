import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HANDS_BUILT_ASSETS } from './assetManifest';
import { HANDS_SLEEVE_MAP_URLS } from './loader';

const PUBLIC_DIR = resolve(__dirname, '../../public');

describe('Explorer sleeve and stitched cuff-hem image maps (Ruling 507f)', () => {
  it('publishes all five WebP sleeve/cuff maps within the 20,000 B first-download budget', () => {
    const urls = Object.values(HANDS_SLEEVE_MAP_URLS);
    expect(urls.length).toBe(5);
    let totalBytes = 0;

    for (const url of urls) {
      expect(url.startsWith('/assets/hands/')).toBe(true);
      expect(url.endsWith('.webp')).toBe(true);
      expect(HANDS_BUILT_ASSETS['hands.walker-hands']).toContain(url);

      const absPath = resolve(PUBLIC_DIR, url.replace(/^\//, ''));
      expect(existsSync(absPath)).toBe(true);

      const size = statSync(absPath).size;
      expect(size).toBeGreaterThan(200);
      totalBytes += size;

      const buf = readFileSync(absPath);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
    }

    expect(totalBytes).toBeLessThanOrEqual(20_000);
  });
});

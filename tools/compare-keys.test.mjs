import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { ROOT, readConfig } from './lib/checks.mjs';
import { composeSideBySideFiles, readImageDimensions, resolveKeyViewMap } from './compare-keys.mjs';

function writeSolidPng(filePath, width, height, rgba) {
  const png = new PNG({ width, height });
  for (let i = 0; i < width * height * 4; i += 4) {
    png.data[i] = rgba[0];
    png.data[i + 1] = rgba[1];
    png.data[i + 2] = rgba[2];
    png.data[i + 3] = rgba[3];
  }
  writeFileSync(filePath, PNG.sync.write(png));
}

describe('tools/compare-keys.mjs', () => {
  it('maps every key in config/showcase.json to a valid view, lowercase filename, and readable picture dimensions', () => {
    const config = readConfig(ROOT);
    const entries = resolveKeyViewMap(config);
    const allKeyIds = [...Object.keys(config.keys ?? {}), ...Object.keys(config.keysPending ?? {})];
    expect(entries.length).toBe(allKeyIds.length);
    const seenFiles = new Set();
    for (const e of entries) {
      expect(config.views[e.viewId]).toBeDefined();
      expect(e.filename).toBe(e.filename.toLowerCase());
      expect(e.filename).toContain(e.keyId.toLowerCase());
      expect(e.filename.endsWith('.jpg')).toBe(true);
      expect(seenFiles.has(e.filename)).toBe(false);
      seenFiles.add(e.filename);
      const dim = readImageDimensions(join(ROOT, e.refFile));
      expect(dim.width).toBeGreaterThan(0);
      expect(dim.height).toBeGreaterThan(0);
    }
  });

  it('composes an unmarked side-by-side PNG and JPEG (quality 88) with exact 2*width x height dimensions', () => {
    const dir = mkdtempSync(join(tmpdir(), 'compare-keys-test-'));
    try {
      const left = join(dir, 'left.png');
      const right = join(dir, 'right.png');
      const outPng = join(dir, 'out.png');
      const outJpg = join(dir, 'out.jpg');
      writeSolidPng(left, 80, 45, [200, 120, 40, 255]);
      writeSolidPng(right, 80, 45, [40, 100, 200, 255]);

      const pngBytes = composeSideBySideFiles(left, right, outPng, 64, 36);
      expect(pngBytes).toBeGreaterThan(0);
      const parsed = PNG.sync.read(readFileSync(outPng));
      expect(parsed.width).toBe(128);
      expect(parsed.height).toBe(36);

      const jpgBytes = composeSideBySideFiles(left, right, outJpg, 64, 36, { quality: 88 });
      expect(jpgBytes).toBeGreaterThan(0);
      const jpgDim = readImageDimensions(outJpg);
      expect(jpgDim.width).toBe(128);
      expect(jpgDim.height).toBe(36);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

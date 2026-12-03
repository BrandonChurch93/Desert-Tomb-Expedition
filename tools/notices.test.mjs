import { describe, it, expect } from 'vitest';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageRootFromId, collectShippedNotices, formatShippedNotices } from './lib/notices.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('shipped notices generator', () => {
  it('extracts scoped and unscoped package roots from module ids', () => {
    expect(packageRootFromId('/repo/node_modules/three/build/three.module.js')).toBe('/repo/node_modules/three');
    expect(packageRootFromId('/repo/node_modules/@pmndrs/msdfonts/dist/index.js?v=1')).toBe('/repo/node_modules/@pmndrs/msdfonts');
    expect(packageRootFromId('/repo/src/main.ts')).toBeNull();
  });

  it('includes @pmndrs/msdfonts SIL OFL 1.1 and Apache 2.0 font notices and @drawcall/uikitml MIT notice', () => {
    const dirs = [
      join(ROOT, 'node_modules/three'),
      join(ROOT, 'node_modules/@pmndrs/msdfonts'),
      join(ROOT, 'node_modules/@drawcall/uikitml'),
    ];
    const records = collectShippedNotices(dirs);
    expect(records.length).toBe(3);
    const text = formatShippedNotices(records);
    expect(text).toContain('SIL OPEN FONT LICENSE');
    expect(text).toContain('APACHE LICENSE 2.0');
    expect(text).toContain('Copyright (c) 2026 Bela Bohlender');
    expect(text).toContain('three@');
  });
});

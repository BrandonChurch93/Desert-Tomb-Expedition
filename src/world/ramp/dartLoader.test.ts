import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadRampTrapDart, RAMP_DART_ASSET_PATHS } from './dartLoader.js';

describe('ramp trap dart lazy loader (ramp.darts, Ruling 517b)', () => {
  it('exposes all four built asset paths and stays no-op in Node', async () => {
    expect(RAMP_DART_ASSET_PATHS.glb).toBe('/assets/ramp/trap_dart.glb');
    expect(RAMP_DART_ASSET_PATHS.albedo).toBe('/assets/ramp/trap_dart_albedo.webp');
    expect(RAMP_DART_ASSET_PATHS.normal).toBe('/assets/ramp/trap_dart_normal.webp');
    expect(RAMP_DART_ASSET_PATHS.orm).toBe('/assets/ramp/trap_dart_orm.webp');

    const result = await loadRampTrapDart();
    expect(result).toBeNull();
  });

  it('ships valid GLB 2.0 and compact WebP PBR maps well within site budget', () => {
    const publicDir = resolve(process.cwd(), 'public');
    let totalBytes = 0;
    for (const rel of Object.values(RAMP_DART_ASSET_PATHS)) {
      const full = resolve(publicDir, rel.replace(/^\//, ''));
      const st = statSync(full);
      expect(st.size).toBeGreaterThan(1024);
      totalBytes += st.size;
    }
    expect(totalBytes).toBeLessThan(300_000);

    const glbBytes = readFileSync(resolve(publicDir, 'assets/ramp/trap_dart.glb'));
    expect(glbBytes.subarray(0, 4).toString('ascii')).toBe('glTF');
    expect(glbBytes.readUInt32LE(4)).toBe(2);
    expect(glbBytes.readUInt32LE(8)).toBe(glbBytes.length);
  });
});

import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BRIDGE_PULL_CHAIN_ASSET_FILES,
  BRIDGE_PULL_CHAIN_ASSET_URLS,
  BRIDGE_PULL_CHAIN_PART_ID,
} from './pullChainLoader';

describe('bridge.bridge-pull-chain built asset manifest', () => {
  it('points to non-empty GLB and baked WebP PBR maps on disk', () => {
    expect(BRIDGE_PULL_CHAIN_PART_ID).toBe('bridge.bridge-pull-chain');
    expect(Object.values(BRIDGE_PULL_CHAIN_ASSET_URLS)).toHaveLength(4);
    let totalBytes = 0;
    for (const rel of BRIDGE_PULL_CHAIN_ASSET_FILES) {
      const abs = resolve(process.cwd(), rel);
      expect(existsSync(abs), `missing asset file ${rel}`).toBe(true);
      const size = statSync(abs).size;
      expect(size, `empty asset file ${rel}`).toBeGreaterThan(0);
      totalBytes += size;
    }
    expect(totalBytes).toBeLessThanOrEqual(300_000);
  });
});

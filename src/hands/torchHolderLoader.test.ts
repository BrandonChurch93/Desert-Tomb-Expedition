import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HANDS_BUILT_ASSETS } from './assetManifest';
import { buildTorchHolderMesh, type TorchHolderVariant } from './models';
import {
  TORCH_HOLDER_GLB_URLS,
  TORCH_HOLDER_MAP_URLS,
  TORCH_HOLDER_PART_ID,
  shouldSkipTorchHolderGlbMesh,
  upgradeTorchHoldersInBrowser,
} from './torchHolderLoader';

const PUBLIC_DIR = resolve(process.cwd(), 'public');

describe('forged-iron torch holder built assets (Ruling 509b Candidate 2)', () => {
  it('registers all 3 GLBs and 3 baked WebP PBR maps in HANDS_BUILT_ASSETS', () => {
    const listed = HANDS_BUILT_ASSETS[TORCH_HOLDER_PART_ID];
    expect(listed).toBeDefined();
    for (const url of Object.values(TORCH_HOLDER_GLB_URLS)) {
      expect(listed).toContain(url);
    }
    for (const url of Object.values(TORCH_HOLDER_MAP_URLS)) {
      expect(listed).toContain(url);
    }
  });

  it('ships valid binary glTF 2.0 (.glb) files and WebP PBR maps on disk', () => {
    for (const url of Object.values(TORCH_HOLDER_GLB_URLS)) {
      const fullPath = resolve(PUBLIC_DIR, url.replace(/^\//, ''));
      expect(existsSync(fullPath), `${url} missing`).toBe(true);
      const buf = readFileSync(fullPath);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('glTF');
      expect(buf.readUInt32LE(4)).toBe(2);
    }
    for (const url of Object.values(TORCH_HOLDER_MAP_URLS)) {
      const fullPath = resolve(PUBLIC_DIR, url.replace(/^\//, ''));
      expect(existsSync(fullPath), `${url} missing`).toBe(true);
      const buf = readFileSync(fullPath);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
    }
  });

  it('is a safe no-op in Node/Vitest while preserving buildTorchHolderMesh anchors', async () => {
    const variants: TorchHolderVariant[] = ['standing', 'wall', 'stake'];
    const holders = variants.map((variant) => buildTorchHolderMesh({ variant }));
    try {
      const res = await upgradeTorchHoldersInBrowser(holders);
      expect(res).toBeNull();
      for (const h of holders) {
        expect(h.socketAnchor).toBeDefined();
      }
    } finally {
      for (const h of holders) h.dispose();
    }
  });

  it('skips adding torch_holder_wall_glb on holder_treasury_entry while keeping other holders upgraded (Ruling 538as)', () => {
    expect(shouldSkipTorchHolderGlbMesh('holder_treasury_entry')).toBe(true);
    expect(shouldSkipTorchHolderGlbMesh('holder_ramp_mid')).toBe(false);
    expect(shouldSkipTorchHolderGlbMesh('holder_door_seal')).toBe(false);
    expect(shouldSkipTorchHolderGlbMesh('holder_sarcophagus')).toBe(false);
  });
});

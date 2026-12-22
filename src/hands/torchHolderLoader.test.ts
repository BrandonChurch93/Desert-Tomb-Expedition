import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { setSectionLoadRetry } from '../core/sectionLoadRetry';
import { HANDS_BUILT_ASSETS } from './assetManifest';
import { buildTorchHolderMesh, type TorchHolderVariant } from './models';
import { IRON_TORCH_HOLDERS } from './tools';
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

  it('Ruling 538qg / 538qu / 538qw item 2: in live play (sectionLoadRetry set), buildTorchHolderMesh draws 0 code-made stand-in meshes before GLBs load', () => {
    const countVisibleStandIns = () => {
      let visible = 0;
      const built = IRON_TORCH_HOLDERS.map((h) => {
        const variant: TorchHolderVariant = h.isDoorSealHolder
          ? 'stake'
          : h.id.includes('sarcophagus')
            ? 'standing'
            : 'wall';
        const asset = buildTorchHolderMesh({ variant });
        asset.root.name = h.id;
        asset.root.updateMatrixWorld(true);
        asset.root.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (mesh.isMesh && mesh.visible) visible++;
        });
        return asset;
      });
      for (const a of built) a.dispose();
      return visible;
    };

    // Offline / still / unit-test mode (sectionLoadRetry === null): procedural meshes remain visible
    setSectionLoadRetry(null);
    const offlineVisible = countVisibleStandIns();
    expect(offlineVisible).toBeGreaterThan(0);

    // Live play mode (sectionLoadRetry !== null): 0 stand-in meshes visible at tick 0 before GLB upgrade
    setSectionLoadRetry({ sleep: async () => {}, keepGoing: () => true });
    try {
      const liveVisible = countVisibleStandIns();
      console.log(`HOLDERS_538QW offlineVisible=${offlineVisible} liveVisibleAtTick0=${liveVisible}`);
      expect(liveVisible).toBe(0);
    } finally {
      setSectionLoadRetry(null);
    }
  });
});

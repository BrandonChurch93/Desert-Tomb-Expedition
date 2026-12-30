import { describe, it, expect, afterEach } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  CORRIDORS_PLAYABLE_KTX2_GLB,
  PLAYABLE_KTX2_STEMS,
  resolvePlayableKtx2Url,
} from './ktx2Manifest';
import { getSharedKtx2Loader, initKtx2Runtime, resetKtx2RuntimeForTest } from './ktx2Runtime';

const ROOT = resolve(__dirname, '../..');

describe('KTX2 playable pilot (Order 196)', () => {
  afterEach(() => {
    resetKtx2RuntimeForTest();
  });

  it('ships all standalone KTX2 maps in PLAYABLE_KTX2_STEMS, the KTX2 corridors GLB, and local Basis transcoder files', () => {
    expect(PLAYABLE_KTX2_STEMS.size).toBeGreaterThanOrEqual(180);
    for (const stem of PLAYABLE_KTX2_STEMS) {
      const ktx2Path = resolve(ROOT, 'public/assets-playable', `${stem}.ktx2`);
      expect(existsSync(ktx2Path), `missing ${ktx2Path}`).toBe(true);
    }
    const corrPath = resolve(ROOT, 'public', CORRIDORS_PLAYABLE_KTX2_GLB.replace(/^\//, ''));
    expect(existsSync(corrPath), `missing ${corrPath}`).toBe(true);
    expect(existsSync(resolve(ROOT, 'public/basis/basis_transcoder.js'))).toBe(true);
    expect(existsSync(resolve(ROOT, 'public/basis/basis_transcoder.wasm'))).toBe(true);
  });

  it('resolves raw /assets, /assets-playable, and subfolder-anchored URLs to .ktx2 for manifest maps only', () => {
    expect(resolvePlayableKtx2Url('/assets/gallery/kings/king2/king2_albedo.webp')).toBe(
      '/assets-playable/gallery/kings/king2/king2_albedo.ktx2',
    );
    expect(resolvePlayableKtx2Url('/assets/bridge_keyroom/blocks_normal.png')).toBe(
      '/assets-playable/bridge_keyroom/blocks_normal.ktx2',
    );
    expect(resolvePlayableKtx2Url('https://example.com/sub/assets-playable/bridge_keyroom/metal_orm.webp')).toBe(
      'https://example.com/sub/assets-playable/bridge_keyroom/metal_orm.ktx2',
    );
    expect(resolvePlayableKtx2Url('/assets/hands/hands_albedo_playable.webp')).toBe(
      '/assets-playable/hands/hands_albedo.ktx2',
    );
    expect(resolvePlayableKtx2Url('/assets/tools/torch/maps/torch_albedo.png')).toBe(
      '/assets-playable/tools/torch/maps/torch_albedo.ktx2',
    );
    expect(resolvePlayableKtx2Url('/assets/hands/canvas_satchel_albedo.webp')).toBe(
      '/assets-playable/hands/canvas_satchel_albedo.ktx2',
    );
    expect(resolvePlayableKtx2Url('assets/burial/chamber/burial_gold_albedo.png')).toBe(
      '/assets-playable/burial/chamber/burial_gold_albedo.ktx2',
    );
    expect(resolvePlayableKtx2Url('/assets/camp/camp_sand_albedo.webp')).toBeNull();
    expect(resolvePlayableKtx2Url('/assets/gallery/kings/king2/king2.glb')).toBeNull();
  });

  it('stays inactive in capture/film mode so film renders keep full-res originals', () => {
    const res = initKtx2Runtime({} as never, 'capture');
    expect(res).toBeNull();
    expect(getSharedKtx2Loader()).toBeNull();
  });
});

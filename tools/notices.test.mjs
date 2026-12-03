import { describe, it, expect } from 'vitest';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  packageRootFromId,
  collectShippedNotices,
  collectVendorDecoderNotices,
  formatShippedNotices,
  assertAllNoticesHaveLicenseText,
  validateNoticesFile,
  MISSING_LICENSE_MARKER,
} from './lib/notices.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('shipped notices generator', () => {
  it('extracts scoped and unscoped package roots from module ids', () => {
    expect(packageRootFromId('/repo/node_modules/three/build/three.module.js')).toBe('/repo/node_modules/three');
    expect(packageRootFromId('/repo/node_modules/@pmndrs/msdfonts/dist/index.js?v=1')).toBe('/repo/node_modules/@pmndrs/msdfonts');
    expect(packageRootFromId('/repo/src/main.ts')).toBeNull();
  });

  it('includes @pmndrs/msdfonts SIL OFL 1.1 and Apache 2.0 font notices, @drawcall/uikitml MIT notice, and yoga-layout 3.2.1 MIT notice', () => {
    const dirs = [
      join(ROOT, 'node_modules/three'),
      join(ROOT, 'node_modules/@pmndrs/msdfonts'),
      join(ROOT, 'node_modules/@drawcall/uikitml'),
      join(ROOT, 'node_modules/yoga-layout'),
    ];
    const records = collectShippedNotices(dirs);
    expect(records.length).toBe(4);
    const yoga = records.find((r) => r.name === 'yoga-layout');
    expect(yoga).toBeDefined();
    expect(yoga.version).toBe('3.2.1');
    expect(yoga.license).toBe('MIT');
    expect(yoga.files.length).toBeGreaterThan(0);

    const text = formatShippedNotices(records);
    expect(text).toContain('SIL OPEN FONT LICENSE');
    expect(text).toContain('APACHE LICENSE 2.0');
    expect(text).toContain('Copyright (c) 2026 Bela Bohlender');
    expect(text).toContain('yoga-layout@3.2.1 (MIT)');
    expect(text).toContain('Copyright (c) Facebook, Inc. and its affiliates.');
    expect(text).toContain('three@');
    expect(text).not.toContain(MISSING_LICENSE_MARKER);
  });

  it('adds Apache License 2.0 entries for all 7 Draco and Basis Universal decoder files shipped in dist/assets', () => {
    const assetNames = [
      'assets/basis_transcoder-VXdx5NbI.wasm',
      'assets/basis_transcoder-o4Hde_L7.js',
      'assets/draco_decoder-C32yEggz.wasm',
      'assets/draco_decoder-Z1_iN-Ht.wasm',
      'assets/draco_decoder-fzg4nYZr.js',
      'assets/draco_wasm_wrapper-DxJM36Ib.js',
      'assets/draco_wasm_wrapper-fZCQGLGb.js',
    ];
    const vendorRecords = collectVendorDecoderNotices(assetNames);
    expect(vendorRecords).toHaveLength(2);
    const text = formatShippedNotices(vendorRecords);
    expect(text).toContain('draco-decoders');
    expect(text).toContain('basis-universal-transcoder');
    expect(text).toContain('Apache License');
    expect(text).toContain('Version 2.0, January 2004');
    for (const f of assetNames) {
      expect(text).toContain(f);
    }
    const validation = validateNoticesFile(text, assetNames);
    expect(validation.ok).toBe(true);
    expect(validation.errors).toEqual([]);
  });

  it('fails if any shipped package has no license text', () => {
    const badRecords = [
      { name: 'mystery-pkg', version: '1.0.0', license: 'MIT', files: [] },
    ];
    expect(() => assertAllNoticesHaveLicenseText(badRecords)).toThrow(/mystery-pkg@1\.0\.0/);
    expect(() => formatShippedNotices(badRecords)).toThrow(/no licence text/i);
  });

  it('validateNoticesFile fails when a shipped package has no license text or a decoder file is unlisted', () => {
    const missingLic = [
      'THIRD-PARTY SOFTWARE AND FONT NOTICES',
      '===============================================================================',
      'foo@1.0.0 (MIT)',
      '===============================================================================',
      MISSING_LICENSE_MARKER,
      'x'.repeat(200),
    ].join('\n');
    const r1 = validateNoticesFile(missingLic, []);
    expect(r1.ok).toBe(false);
    expect(r1.errors.some((e) => e.includes('no licence text'))).toBe(true);

    const records = collectShippedNotices([join(ROOT, 'node_modules/yoga-layout')]);
    const validText = formatShippedNotices(records);
    const r2 = validateNoticesFile(validText, ['assets/draco_decoder-abc.wasm']);
    expect(r2.ok).toBe(false);
    expect(r2.errors.some((e) => e.includes('draco_decoder-abc.wasm'))).toBe(true);
  });
});

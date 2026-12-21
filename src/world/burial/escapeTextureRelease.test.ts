import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  BURIAL_CHAMBER_RELEASE_Z,
  BURIAL_CHAMBER_REUPLOAD_Z,
  BURIAL_INTERIOR_RELEASE_Z,
  BURIAL_INTERIOR_REUPLOAD_Z,
  collectUniqueTexturesFromRoots,
  createBurialEscapeTextureController,
  evaluateBurialBucketPolicy,
} from './escapeTextureRelease';

function makeFakeTexture(name: string): THREE.Texture {
  const tex = new THREE.Texture({ width: 1024, height: 1024 } as unknown as HTMLImageElement);
  tex.name = name;
  tex.needsUpdate = true;
  return tex;
}

describe('Burial escape texture release & 1-map/frame walk-back upload (Ruling 538jf)', () => {
  it('never releases before escape and respects look-back & hysteresis thresholds', () => {
    const preEscape = { escapeActive: false, maskTaken: false, eyeZ: 20, burialRoomVisible: false };
    expect(evaluateBurialBucketPolicy('mask', preEscape)).toBe('reupload');
    expect(evaluateBurialBucketPolicy('sarcophagusInterior', preEscape)).toBe('reupload');
    expect(evaluateBurialBucketPolicy('chamber', preEscape)).toBe('reupload');

    // Escape in Gallery (z = -95): mask & sarcophagus interior release, chamber stays resident for look-back
    const inGallery = { escapeActive: true, maskTaken: true, eyeZ: -95, burialRoomVisible: true };
    expect(evaluateBurialBucketPolicy('mask', inGallery)).toBe('release');
    expect(evaluateBurialBucketPolicy('sarcophagusInterior', inGallery)).toBe('release');
    expect(evaluateBurialBucketPolicy('chamber', inGallery)).toBe('reupload');

    // Escape in Keyroom / Bridge / Pillars: chamber stays resident for look-back
    expect(
      evaluateBurialBucketPolicy('chamber', { escapeActive: true, maskTaken: true, eyeZ: -40, burialRoomVisible: true }),
    ).toBe('reupload');

    // Hysteresis zone between reupload and release (20 < z < 24): holds without thrashing
    expect(
      evaluateBurialBucketPolicy('chamber', {
        escapeActive: true,
        maskTaken: true,
        eyeZ: (BURIAL_CHAMBER_RELEASE_Z + BURIAL_CHAMBER_REUPLOAD_Z) / 2,
        burialRoomVisible: false,
      }),
    ).toBe('hold');

    // Never releases chamber while burialRoomVisible is still true (look-back along tomb axis)
    expect(
      evaluateBurialBucketPolicy('chamber', {
        escapeActive: true,
        maskTaken: true,
        eyeZ: -14,
        burialRoomVisible: true,
      }),
    ).toBe('reupload');

    // Releases chamber once burialRoomVisible is false (sealed tomb doorway or outdoor/Camp z >= 24)
    expect(
      evaluateBurialBucketPolicy('chamber', {
        escapeActive: true,
        maskTaken: true,
        eyeZ: 5,
        burialRoomVisible: false,
        doorwaySealed: true,
      }),
    ).toBe('release');
    expect(
      evaluateBurialBucketPolicy('chamber', {
        escapeActive: true,
        maskTaken: true,
        eyeZ: BURIAL_CHAMBER_RELEASE_Z,
        burialRoomVisible: false,
      }),
    ).toBe('release');
    expect(
      evaluateBurialBucketPolicy('chamber', { escapeActive: true, maskTaken: true, eyeZ: 48, burialRoomVisible: false }),
    ).toBe('release');

    // Sarcophagus interior hysteresis zone (-103.5 < z < -102.5)
    expect(
      evaluateBurialBucketPolicy('sarcophagusInterior', {
        escapeActive: true,
        maskTaken: true,
        eyeZ: (BURIAL_INTERIOR_RELEASE_Z + BURIAL_INTERIOR_REUPLOAD_Z) / 2,
        burialRoomVisible: true,
      }),
    ).toBe('hold');
  });

  it('disposes released textures once and re-uploads strictly 1 map per drawn frame on walk-back', () => {
    const ctrl = createBurialEscapeTextureController();
    const maskTex = [makeFakeTexture('mask_albedo'), makeFakeTexture('mask_normal')];
    const interiorTex = [makeFakeTexture('mummy_albedo'), makeFakeTexture('garlands_albedo')];
    const chamberTex = [
      makeFakeTexture('burial_light_fires'),
      makeFakeTexture('burial_gold_albedo'),
      makeFakeTexture('burial_stone_albedo'),
    ];
    const disposeSpies = [...maskTex, ...interiorTex, ...chamberTex].map((t) => vi.spyOn(t, 'dispose'));

    ctrl.registerBucketTextures('mask', maskTex);
    ctrl.registerBucketTextures('sarcophagusInterior', interiorTex);
    ctrl.registerBucketTextures('chamber', chamberTex);

    // 1. Escape at Camp (z = 48, burialRoomVisible=false): all 3 buckets release once
    ctrl.syncState({ escapeActive: true, maskTaken: true, eyeZ: 48, burialRoomVisible: false });
    expect(ctrl.getBucketStatus('mask')).toBe('released');
    expect(ctrl.getBucketStatus('sarcophagusInterior')).toBe('released');
    expect(ctrl.getBucketStatus('chamber')).toBe('released');
    for (const spy of disposeSpies) expect(spy).toHaveBeenCalledTimes(1);

    // Repeated sync at Camp does not double-dispose
    ctrl.syncState({ escapeActive: true, maskTaken: true, eyeZ: 48, burialRoomVisible: false });
    for (const spy of disposeSpies) expect(spy).toHaveBeenCalledTimes(1);

    // 2. Player walks back toward Tomb Front (z = 18, burialRoomVisible=false): chamber queues 3 maps, mask & interior stay released
    ctrl.syncState({ escapeActive: true, maskTaken: true, eyeZ: 18, burialRoomVisible: false });
    expect(ctrl.getBucketStatus('chamber')).toBe('uploading');
    expect(ctrl.getBucketStatus('sarcophagusInterior')).toBe('released');
    expect(ctrl.getBucketStatus('mask')).toBe('released');
    expect(ctrl.pendingUploadCount()).toBe(3);

    // 3. Strictly 1 map uploaded per drawn frame (calling pumpOneUpload twice in the same frame uploads only 1!)
    const uploaded: THREE.Texture[] = [];
    const renderer = { initTexture: (tex: THREE.Texture) => uploaded.push(tex) };

    ctrl.allowOneUploadThisFrame();
    expect(ctrl.pumpOneUpload(renderer)).toBe(true);
    expect(ctrl.pumpOneUpload(renderer)).toBe(false);
    expect(uploaded.map((t) => t.name)).toEqual(['burial_light_fires']);

    ctrl.allowOneUploadThisFrame();
    expect(ctrl.pumpOneUpload(renderer)).toBe(true);
    expect(uploaded.map((t) => t.name)).toEqual(['burial_light_fires', 'burial_gold_albedo']);

    ctrl.allowOneUploadThisFrame();
    expect(ctrl.pumpOneUpload(renderer)).toBe(true);
    expect(ctrl.pumpOneUpload(renderer)).toBe(false);
    expect(uploaded.map((t) => t.name)).toEqual([
      'burial_light_fires',
      'burial_gold_albedo',
      'burial_stone_albedo',
    ]);
    expect(ctrl.getBucketStatus('chamber')).toBe('resident');
    expect(ctrl.pendingUploadCount()).toBe(0);

    // 4. Walking back to Burial doorway (z = -104): interior queues 2 maps at 1/frame
    ctrl.syncState({ escapeActive: true, maskTaken: true, eyeZ: -104, burialRoomVisible: true });
    expect(ctrl.getBucketStatus('sarcophagusInterior')).toBe('uploading');
    expect(ctrl.pendingUploadCount()).toBe(2);
    ctrl.allowOneUploadThisFrame();
    expect(ctrl.pumpOneUpload(renderer)).toBe(true);
    ctrl.allowOneUploadThisFrame();
    expect(ctrl.pumpOneUpload(renderer)).toBe(true);
    expect(ctrl.getBucketStatus('sarcophagusInterior')).toBe('resident');
  });

  it('collects unique textures across material slots including lightMap and deduplicates ORM', () => {
    const albedo = makeFakeTexture('albedo');
    const orm = makeFakeTexture('orm');
    const light = makeFakeTexture('light');
    const mat = new THREE.MeshStandardMaterial({
      map: albedo,
      roughnessMap: orm,
      metalnessMap: orm,
      aoMap: orm,
      lightMap: light,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    const root = new THREE.Group();
    root.add(mesh);

    const collected = collectUniqueTexturesFromRoots([root]);
    expect(collected).toHaveLength(3);
    expect(collected).toContain(albedo);
    expect(collected).toContain(orm);
    expect(collected).toContain(light);
  });
});

import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { resolveHostedAssetUrl } from './assetUrl';
import { installPlayableWebpResolver } from './playableWebp';

describe('resolveHostedAssetUrl (Ruling 538cl)', () => {
  const origDocument = (globalThis as Record<string, unknown>).document;

  afterEach(() => {
    if (origDocument === undefined) {
      delete (globalThis as Record<string, unknown>).document;
    } else {
      (globalThis as Record<string, unknown>).document = origDocument;
    }
    THREE.DefaultLoadingManager.setURLModifier((u) => u);
  });

  it('returns root-absolute paths unchanged when no document exists', () => {
    delete (globalThis as Record<string, unknown>).document;
    expect(resolveHostedAssetUrl('/assets/camp/tent.glb')).toBe('/assets/camp/tent.glb');
  });

  it('returns input unchanged at a site root (/ or /index.html?mode=live)', () => {
    expect(resolveHostedAssetUrl('/assets/camp/tent.glb', 'https://example.com/')).toBe('/assets/camp/tent.glb');
    expect(resolveHostedAssetUrl('/assets/camp/tent.glb', 'https://example.com/index.html?mode=live')).toBe(
      '/assets/camp/tent.glb',
    );
    expect(resolveHostedAssetUrl('/assets-playable/ramp/wall_albedo.webp', 'http://127.0.0.1:4173/?mode=live')).toBe(
      '/assets-playable/ramp/wall_albedo.webp',
    );
  });

  it('resolves root-absolute paths under /sub/ and /sub/index.html?mode=live', () => {
    expect(resolveHostedAssetUrl('/assets/camp/tent.glb', 'https://example.com/sub/')).toBe(
      'https://example.com/sub/assets/camp/tent.glb',
    );
    expect(
      resolveHostedAssetUrl('/assets-playable/ramp/wall_albedo.webp', 'https://example.com/sub/index.html?mode=live&tier=rough'),
    ).toBe('https://example.com/sub/assets-playable/ramp/wall_albedo.webp');
  });

  it('works for page directories several segments deep', () => {
    expect(
      resolveHostedAssetUrl('/assets/gallery/kings/king1.glb', 'https://cdn.example.com/a/b/c/d/index.html?mode=live#hash'),
    ).toBe('https://cdn.example.com/a/b/c/d/assets/gallery/kings/king1.glb');
    expect(resolveHostedAssetUrl('/assets/ramp/manifest.json', 'http://127.0.0.1:8080/org/app/v2/')).toBe(
      'http://127.0.0.1:8080/org/app/v2/assets/ramp/manifest.json',
    );
  });

  it('preserves query strings and hashes', () => {
    expect(resolveHostedAssetUrl('/assets/ramp/manifest.json?v=3&foo=bar#sec', 'https://example.com/sub/')).toBe(
      'https://example.com/sub/assets/ramp/manifest.json?v=3&foo=bar#sec',
    );
    expect(resolveHostedAssetUrl('/?mode=live#top', 'https://example.com/sub/')).toBe(
      'https://example.com/sub/?mode=live#top',
    );
  });

  it('leaves non-root-absolute URLs and protocol-relative // URLs unchanged', () => {
    const base = 'https://example.com/sub/';
    expect(resolveHostedAssetUrl('//other.example.com/assets/a.png', base)).toBe('//other.example.com/assets/a.png');
    expect(resolveHostedAssetUrl('https://other.example.com/assets/a.png', base)).toBe(
      'https://other.example.com/assets/a.png',
    );
    expect(resolveHostedAssetUrl('assets/a.png', base)).toBe('assets/a.png');
    expect(resolveHostedAssetUrl('./assets/a.png', base)).toBe('./assets/a.png');
    expect(resolveHostedAssetUrl('data:image/png;base64,AAAA', base)).toBe('data:image/png;base64,AAAA');
    expect(resolveHostedAssetUrl('blob:https://example.com/1234', base)).toBe('blob:https://example.com/1234');
    expect(resolveHostedAssetUrl('', base)).toBe('');
  });

  it('returns input unchanged for non-http(s) base URIs or malformed base URIs', () => {
    expect(resolveHostedAssetUrl('/assets/a.glb', 'file:///tmp/sub/index.html')).toBe('/assets/a.glb');
    expect(resolveHostedAssetUrl('/assets/a.glb', 'about:blank')).toBe('/assets/a.glb');
    expect(resolveHostedAssetUrl('/assets/a.glb', 'not a valid url')).toBe('/assets/a.glb');
  });

  it('is idempotent and reads document.baseURI when baseURI is omitted', () => {
    (globalThis as Record<string, unknown>).document = {
      baseURI: 'https://example.com/sub/index.html?mode=live',
    };
    const once = resolveHostedAssetUrl('/assets/creatures/scorpion/scorpion.glb');
    expect(once).toBe('https://example.com/sub/assets/creatures/scorpion/scorpion.glb');
    expect(resolveHostedAssetUrl(once)).toBe(once);
  });

  it('runs AFTER the live-mode playable WebP rewriter on THREE.DefaultLoadingManager', () => {
    (globalThis as Record<string, unknown>).document = {
      baseURI: 'https://example.com/sub/index.html?mode=live',
    };
    installPlayableWebpResolver('live');
    // A path known to be in PLAYABLE_WEBP_PATHS should rewrite to /assets-playable/... first, then anchor under /sub/.
    const resolvedTex = THREE.DefaultLoadingManager.resolveURL('/assets/creatures/scorpion/scorpion_albedo.png');
    expect(resolvedTex).toBe('https://example.com/sub/assets-playable/creatures/scorpion/scorpion_albedo.webp');
    // A GLB should anchor directly under /sub/assets/...
    const resolvedGlb = THREE.DefaultLoadingManager.resolveURL('/assets/creatures/scorpion/scorpion.glb');
    expect(resolvedGlb).toBe('https://example.com/sub/assets/creatures/scorpion/scorpion.glb');

    // In capture mode, playable rewriter does not run, but sub-folder anchoring still works.
    installPlayableWebpResolver('capture');
    expect(THREE.DefaultLoadingManager.resolveURL('/assets/creatures/scorpion/scorpion_albedo.png')).toBe(
      'https://example.com/sub/assets/creatures/scorpion/scorpion_albedo.png',
    );

    // At site root (/), live mode returns the exact root-absolute playable path unchanged.
    (globalThis as Record<string, unknown>).document = {
      baseURI: 'https://example.com/?mode=live',
    };
    installPlayableWebpResolver('live');
    expect(THREE.DefaultLoadingManager.resolveURL('/assets/creatures/scorpion/scorpion_albedo.png')).toBe(
      '/assets-playable/creatures/scorpion/scorpion_albedo.webp',
    );
  });
});

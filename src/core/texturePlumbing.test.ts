import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  TEXTURE_EXTENSION_ORDER,
  loadPreferredTexture,
  resolveManifestTexturePath,
  textureCandidateUrls,
  textureStem,
} from './texturePlumbing';

describe('core/texturePlumbing (.ktx2 -> .webp -> .png)', () => {
  it('enforces exact .ktx2 -> .webp -> .png candidate order and preserves query/hash', () => {
    expect(TEXTURE_EXTENSION_ORDER).toEqual(['.ktx2', '.webp', '.png']);
    expect(textureCandidateUrls('/assets/gallery/king_albedo.png')).toEqual([
      '/assets/gallery/king_albedo.ktx2',
      '/assets/gallery/king_albedo.webp',
      '/assets/gallery/king_albedo.png',
    ]);
    expect(textureCandidateUrls('/assets/gallery/king_albedo.webp?v=2#top')).toEqual([
      '/assets/gallery/king_albedo.ktx2?v=2#top',
      '/assets/gallery/king_albedo.webp?v=2#top',
      '/assets/gallery/king_albedo.png?v=2#top',
    ]);
    expect(textureCandidateUrls('data:image/png;base64,AAA')).toEqual(['data:image/png;base64,AAA']);
    expect(textureCandidateUrls('/assets/gallery/king.glb')).toEqual(['/assets/gallery/king.glb']);
    expect(textureStem('/assets/a/b_albedo.png')).toBe('/assets/a/b_albedo');
    expect(textureStem('/assets/a/b_albedo.ktx2')).toBe('/assets/a/b_albedo');
    expect(textureStem('/assets/a/b.glb')).toBeNull();
  });

  it('tries .ktx2 first when a KTX2Loader is available, then .webp, then .png', async () => {
    const calls: string[] = [];
    const fakeTex = new THREE.Texture();

    // Case 1: .ktx2 succeeds immediately
    const t1 = await loadPreferredTexture('/assets/test/a_albedo.png', {
      ktx2Loader: {
        loadAsync: async (u) => {
          calls.push(`ktx2:${u}`);
          return fakeTex;
        },
      },
      loadImage: async (u) => {
        calls.push(`img:${u}`);
        return fakeTex;
      },
    });
    expect(t1).toBe(fakeTex);
    expect(calls).toEqual(['ktx2:/assets/test/a_albedo.ktx2']);

    // Case 2: .ktx2 404s -> falls back to .webp
    calls.length = 0;
    const t2 = await loadPreferredTexture('/assets/test/a_albedo.png', {
      ktx2Loader: {
        loadAsync: async (u) => {
          calls.push(`ktx2:${u}`);
          throw new Error('404');
        },
      },
      loadImage: async (u) => {
        calls.push(`img:${u}`);
        if (u.endsWith('.webp')) return fakeTex;
        throw new Error('unexpected');
      },
    });
    expect(t2).toBe(fakeTex);
    expect(calls).toEqual(['ktx2:/assets/test/a_albedo.ktx2', 'img:/assets/test/a_albedo.webp']);

    // Case 3: .ktx2 and .webp 404 -> falls back to .png
    calls.length = 0;
    const t3 = await loadPreferredTexture('/assets/test/a_albedo.png', {
      ktx2Loader: {
        loadAsync: async (u) => {
          calls.push(`ktx2:${u}`);
          throw new Error('404');
        },
      },
      loadImage: async (u) => {
        calls.push(`img:${u}`);
        if (u.endsWith('.png')) return fakeTex;
        throw new Error('404');
      },
    });
    expect(t3).toBe(fakeTex);
    expect(calls).toEqual([
      'ktx2:/assets/test/a_albedo.ktx2',
      'img:/assets/test/a_albedo.webp',
      'img:/assets/test/a_albedo.png',
    ]);

    fakeTex.dispose();
  });

  it('resolves manifest texture paths in .ktx2 -> .webp -> .png order', () => {
    const diskAll = new Set(['/pub/maps/k_albedo.ktx2', '/pub/maps/k_albedo.webp', '/pub/maps/k_albedo.png']);
    expect(resolveManifestTexturePath('/pub', 'maps/k_albedo.png', (p) => diskAll.has(p))).toBe(
      'maps/k_albedo.ktx2',
    );
    const diskWebpPng = new Set(['/pub/maps/k_albedo.webp', '/pub/maps/k_albedo.png']);
    expect(resolveManifestTexturePath('/pub', 'maps/k_albedo.png', (p) => diskWebpPng.has(p))).toBe(
      'maps/k_albedo.webp',
    );
    const diskPngOnly = new Set(['/pub/maps/k_albedo.png']);
    expect(resolveManifestTexturePath('/pub', 'maps/k_albedo.png', (p) => diskPngOnly.has(p))).toBe(
      'maps/k_albedo.png',
    );
    expect(resolveManifestTexturePath('/pub', 'maps/missing.png', () => false)).toBeNull();
  });
});

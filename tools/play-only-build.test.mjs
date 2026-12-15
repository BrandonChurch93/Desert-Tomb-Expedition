import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { installPlayableWebpResolver, resolvePlayableAssetUrl } from '../src/core/playableWebp.ts';
import {
  PLAY_ONLY_EXPLICIT_OMIT_CLASSES,
  PLAY_ONLY_KEEP_BYPASSED_ORIGINALS,
  buildPlayOnlyManifest,
  listPlayOnlyOmissions,
  loadPlayableWebpPaths,
  prunePlayOnlyDist,
} from './lib/play-only.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

function writeDummy(root, rel, bytes = 16) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, Buffer.alloc(bytes, 0x41));
}

describe('play-only build pruning & film-detail fallback (Ruling 495b D(3) & Ruling 496a(c))', () => {
  it('omits by class, writes a complete build-record manifest, and keeps all 4 bypassed PNGs + 14 must-keep files', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dte-play-only-'));
    try {
      const playablePaths = loadPlayableWebpPaths(REPO_ROOT);
      expect(playablePaths.size).toBeGreaterThanOrEqual(150);

      const sampleShadowed = [...playablePaths].find(
        (p) => !PLAY_ONLY_KEEP_BYPASSED_ORIGINALS.has(p) && !p.startsWith('hands/') && !p.startsWith('camp/'),
      );
      expect(sampleShadowed).toBeTruthy();
      const sampleTwin = `assets-playable/${sampleShadowed.replace(/\.(png|webp)$/i, '.webp')}`;
      writeDummy(tmp, `assets/${sampleShadowed}`, 2048);
      writeDummy(tmp, sampleTwin, 256);

      for (const rel of PLAY_ONLY_KEEP_BYPASSED_ORIGINALS) {
        writeDummy(tmp, `assets/${rel}`, 1024);
        writeDummy(tmp, `assets-playable/${rel.replace(/\.(png|webp)$/i, '.webp')}`, 128);
      }

      writeDummy(tmp, 'assets/gallery/architecture/lightmaps/pack_2.png', 512);
      writeDummy(tmp, 'assets/gallery/architecture/lightmaps/pack_3.png', 512);
      writeDummy(tmp, 'THIRD-PARTY-NOTICES.txt', 128);
      writeDummy(tmp, 'build-record.json', 64);
      writeDummy(tmp, 'assets/gallery/manifest.json', 64);
      writeDummy(tmp, 'assets/pillars_treasury/treasury_fallen_figure.glb', 4096);
      writeDummy(tmp, 'assets/camp/tomb_front_hero.glb', 4096);

      const res = prunePlayOnlyDist(tmp, REPO_ROOT);
      const omittedRels = new Set(res.omitted.map((o) => o.rel));

      // Omitted classes present in manifest
      expect(res.manifest.omittedFiles).toBe(res.removedFiles);
      expect(res.manifest.omittedBytes).toBe(res.removedBytes);
      expect(res.manifest.byClass.shadowed_film_originals?.files).toBe(1);
      expect(res.manifest.byClass.film_tier_only?.files).toBe(1);
      expect(res.manifest.byClass.retired_camp_hero?.files).toBe(1);
      expect(res.manifest.byClass.unused_bypassed_twins?.files).toBe(4);
      expect(res.manifest.files.length).toBe(res.removedFiles);

      // Shadowed original + explicit film-only/retired files omitted
      expect(omittedRels.has(`assets/${sampleShadowed}`)).toBe(true);
      expect(fs.existsSync(path.join(tmp, sampleTwin))).toBe(true);
      expect(fs.existsSync(path.join(tmp, 'assets/pillars_treasury/treasury_fallen_figure.glb'))).toBe(false);
      expect(fs.existsSync(path.join(tmp, 'assets/camp/tomb_front_hero.glb'))).toBe(false);

      // All 4 bypassed originals kept; their unused twins omitted
      for (const rel of PLAY_ONLY_KEEP_BYPASSED_ORIGINALS) {
        expect(fs.existsSync(path.join(tmp, `assets/${rel}`))).toBe(true);
        expect(fs.existsSync(path.join(tmp, `assets-playable/${rel.replace(/\.(png|webp)$/i, '.webp')}`))).toBe(false);
      }

      // Required lightmaps, notices, build-record, manifests kept
      expect(fs.existsSync(path.join(tmp, 'assets/gallery/architecture/lightmaps/pack_2.png'))).toBe(true);
      expect(fs.existsSync(path.join(tmp, 'assets/gallery/architecture/lightmaps/pack_3.png'))).toBe(true);
      expect(fs.existsSync(path.join(tmp, 'THIRD-PARTY-NOTICES.txt'))).toBe(true);
      expect(fs.existsSync(path.join(tmp, 'build-record.json'))).toBe(true);
      expect(fs.existsSync(path.join(tmp, 'assets/gallery/manifest.json'))).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('guard: in a play-only build, film-detail requests fall back cleanly to playable assets that exist in public/ and never request an omitted file', () => {
    const publicDir = path.join(REPO_ROOT, 'public');
    const omissions = listPlayOnlyOmissions(publicDir, REPO_ROOT);
    const omittedRels = new Set(omissions.map((o) => o.rel));
    const manifest = buildPlayOnlyManifest(omissions);
    expect(manifest.omittedFiles).toBeGreaterThanOrEqual(200);
    expect(PLAY_ONLY_EXPLICIT_OMIT_CLASSES.size).toBe(32);

    // 1. Film-tier-only requests in film/capture mode fall back to existing playable equivalents
    const filmOnlyUrls = [
      '/assets/hands/hands_albedo.png',
      '/assets/hands/hands_normal.png',
      '/assets/hands/hands_orm.png',
      '/assets/pillars_treasury/treasury_albedo.png',
      '/assets/pillars_treasury/treasury_normal.png',
      '/assets/pillars_treasury/treasury_orm.png',
      '/assets/pillars_treasury/treasury_fallen_figure.glb',
    ];
    for (const url of filmOnlyUrls) {
      for (const mode of ['film', 'capture', 'live']) {
        const resolved = resolvePlayableAssetUrl(url, mode, true);
        expect(resolved).not.toBe(url);
        const rel = resolved.replace(/^\//, '');
        expect(omittedRels.has(rel)).toBe(false);
        expect(fs.existsSync(path.join(publicDir, rel))).toBe(true);
      }
      // Default build (playOnly=false) keeps film URLs untouched in film/capture mode
      expect(resolvePlayableAssetUrl(url, 'film', false)).toBe(url);
      expect(resolvePlayableAssetUrl(url, 'capture', false)).toBe(url);
    }

    // 2. Shadowed film originals in film/capture mode fall back to their existing playable WebP twins
    for (const item of omissions.filter((o) => o.cls === 'shadowed_film_originals')) {
      const resolved = resolvePlayableAssetUrl(`/${item.rel}`, 'film', true);
      const rel = resolved.replace(/^\//, '');
      expect(rel.startsWith('assets-playable/')).toBe(true);
      expect(omittedRels.has(rel)).toBe(false);
      expect(fs.existsSync(path.join(publicDir, rel))).toBe(true);
    }

    // 3. The 4 bypassed originals are NEVER rewritten to their omitted /assets-playable/ twins
    for (const bypassed of PLAY_ONLY_KEEP_BYPASSED_ORIGINALS) {
      const url = `/assets/${bypassed}`;
      expect(resolvePlayableAssetUrl(url, 'film', true)).toBe(url);
      expect(resolvePlayableAssetUrl(url, 'live', true)).toBe(url);
      expect(omittedRels.has(`assets/${bypassed}`)).toBe(false);
    }

    // 4. installPlayableWebpResolver wires THREE.DefaultLoadingManager even in film mode when playOnly=true
    installPlayableWebpResolver('film', true);
    try {
      expect(THREE.DefaultLoadingManager.resolveURL('/assets/pillars_treasury/treasury_fallen_figure.glb')).toBe(
        '/assets/pillars_treasury/treasury_fallen_figure_rough.glb',
      );
      expect(THREE.DefaultLoadingManager.resolveURL('/assets/hands/hands_albedo.png')).toBe(
        '/assets-playable/hands/hands_albedo_playable.webp',
      );
    } finally {
      installPlayableWebpResolver('capture', false);
    }
  });
});

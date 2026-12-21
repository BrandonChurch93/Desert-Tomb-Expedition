import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  installPlayableWebpResolver,
  resolvePlayOnlyAssetUrl,
  resolvePlayableAssetUrl,
} from '../src/core/playableWebp.ts';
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
      const resolved = resolvePlayOnlyAssetUrl(url);
      expect(resolved).not.toBe(url);
      const rel = resolved.replace(/^\//, '');
      expect(omittedRels.has(rel)).toBe(false);
      expect(fs.existsSync(path.join(publicDir, rel))).toBe(true);
      // Default build keeps film URLs untouched in film/capture mode
      expect(resolvePlayableAssetUrl(url, 'film')).toBe(url);
      expect(resolvePlayableAssetUrl(url, 'capture')).toBe(url);
    }

    // 2. Shadowed film originals fall back to their existing playable WebP twins
    for (const item of omissions.filter((o) => o.cls === 'shadowed_film_originals')) {
      const resolved = resolvePlayOnlyAssetUrl(`/${item.rel}`);
      const rel = resolved.replace(/^\//, '');
      expect(rel.startsWith('assets-playable/')).toBe(true);
      expect(omittedRels.has(rel)).toBe(false);
      expect(fs.existsSync(path.join(publicDir, rel))).toBe(true);
    }

    // 3. The 4 bypassed originals are NEVER rewritten to their omitted /assets-playable/ twins
    for (const bypassed of PLAY_ONLY_KEEP_BYPASSED_ORIGINALS) {
      const url = `/assets/${bypassed}`;
      expect(resolvePlayOnlyAssetUrl(url)).toBe(url);
      expect(omittedRels.has(`assets/${bypassed}`)).toBe(false);
    }

    // 4. Wiring resolvePlayOnlyAssetUrl into THREE.DefaultLoadingManager redirects omitted film assets cleanly
    THREE.DefaultLoadingManager.setURLModifier((url) => resolvePlayOnlyAssetUrl(url));
    try {
      expect(THREE.DefaultLoadingManager.resolveURL('/assets/pillars_treasury/treasury_fallen_figure.glb')).toBe(
        '/assets/pillars_treasury/treasury_fallen_figure_rough.glb',
      );
      expect(THREE.DefaultLoadingManager.resolveURL('/assets/hands/hands_albedo.png')).toBe(
        '/assets/hands/hands_albedo_playable.webp',
      );
    } finally {
      installPlayableWebpResolver('capture');
    }
  });
});

function checkPlayableImageRequests(urls, playablePaths, keptBypassed) {
  const violations = [];
  for (const rawUrl of urls) {
    const clean = String(rawUrl).split(/[?#]/)[0];
    const m = clean.match(/(?:^|\/)assets\/(.+)$/);
    if (!m) continue;
    const rel = m[1];
    if (playablePaths.has(rel) && !keptBypassed.has(rel)) {
      violations.push(
        `playable-webp bypass: requested shadowed original ${rawUrl} instead of /assets-playable/${rel.replace(/\.(png|webp)$/i, '.webp')}`,
      );
    }
  }
  return violations;
}

function listSrcTsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listSrcTsFiles(full));
    else if (entry.isFile() && /\.ts$/i.test(entry.name) && !/\.test\.ts$/i.test(entry.name)) out.push(full);
  }
  return out;
}

describe('playable-webp resolver gate (Ruling 538ii Item 3)', () => {
  it('rejects any picture request for a shadowed playable-copy original (Ruling 538ii Item 3 negative)', () => {
    const playablePaths = loadPlayableWebpPaths(REPO_ROOT);
    const sampleShadowed = [...playablePaths].find((p) => !PLAY_ONLY_KEEP_BYPASSED_ORIGINALS.has(p));
    expect(sampleShadowed).toBeTruthy();

    const bypassedUrl = `/assets/${sampleShadowed}`;
    const violations = checkPlayableImageRequests(
      [bypassedUrl],
      playablePaths,
      PLAY_ONLY_KEEP_BYPASSED_ORIGINALS,
    );
    expect(violations).toEqual([
      `playable-webp bypass: requested shadowed original ${bypassedUrl} instead of /assets-playable/${sampleShadowed.replace(/\.(png|webp)$/i, '.webp')}`,
    ]);
  });

  it('routes every shadowed playable-copy image through DefaultLoadingManager.resolveURL to /assets-playable/ with 0 fetch(resolveHostedAssetUrl(...)) bypasses in src/ (Ruling 538ii Item 3 positive)', () => {
    const playablePaths = loadPlayableWebpPaths(REPO_ROOT);
    const shadowed = [...playablePaths].filter((p) => !PLAY_ONLY_KEEP_BYPASSED_ORIGINALS.has(p));
    expect(shadowed.length).toBeGreaterThanOrEqual(150);

    installPlayableWebpResolver('live');
    try {
      const resolvedUrls = shadowed.map((rel) => THREE.DefaultLoadingManager.resolveURL(`/assets/${rel}`));
      expect(checkPlayableImageRequests(resolvedUrls, playablePaths, PLAY_ONLY_KEEP_BYPASSED_ORIGINALS)).toEqual([]);
      for (const u of resolvedUrls) {
        expect(u.startsWith('/assets-playable/')).toBe(true);
      }
    } finally {
      installPlayableWebpResolver('capture');
    }

    const srcFiles = listSrcTsFiles(path.join(REPO_ROOT, 'src'));
    const directFetchBypasses = [];
    for (const file of srcFiles) {
      const text = fs.readFileSync(file, 'utf8');
      if (/createImageBitmap|\.blob\(\)/.test(text) && /fetch\(\s*resolveHostedAssetUrl\s*\(/.test(text)) {
        directFetchBypasses.push(path.relative(REPO_ROOT, file));
      }
    }
    expect(directFetchBypasses).toEqual([]);
  });
});

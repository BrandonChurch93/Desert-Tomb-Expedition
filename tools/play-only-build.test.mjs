import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PLAY_ONLY_EXPLICIT_OMIT_DIST_PATHS,
  PLAY_ONLY_KEEP_BYPASSED_ORIGINALS,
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

describe('play-only build pruning (Ruling 495b Item D(3))', () => {
  it('omits shadowed originals with playable WebP twins and explicit film-only/retired files while keeping all 4 bypassed PNGs, lightmaps, notices, build-record, and manifests', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dte-play-only-'));
    try {
      const playablePaths = loadPlayableWebpPaths(REPO_ROOT);
      expect(playablePaths.size).toBeGreaterThanOrEqual(150);

      // Seed a synthetic dist/ with shadowed original + twin, the 4 bypassed PNGs + twins,
      // lightmaps, notices, build-record, manifest, and an explicit film-only asset.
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

      const omissions = listPlayOnlyOmissions(tmp, REPO_ROOT);
      const omittedRels = new Set(omissions.map((o) => o.rel));

      // Shadowed original + explicit film-only/retired files + unused bypassed twins are omitted
      expect(omittedRels.has(`assets/${sampleShadowed}`)).toBe(true);
      expect(omittedRels.has(sampleTwin)).toBe(false);
      expect(omittedRels.has('assets/pillars_treasury/treasury_fallen_figure.glb')).toBe(true);
      expect(omittedRels.has('assets/camp/tomb_front_hero.glb')).toBe(true);

      // Critical 4 bypassed originals MUST be kept
      for (const rel of PLAY_ONLY_KEEP_BYPASSED_ORIGINALS) {
        expect(omittedRels.has(`assets/${rel}`)).toBe(false);
        expect(omittedRels.has(`assets-playable/${rel.replace(/\.(png|webp)$/i, '.webp')}`)).toBe(true);
      }

      // Required lightmaps, meta, and manifests MUST be kept
      expect(omittedRels.has('assets/gallery/architecture/lightmaps/pack_2.png')).toBe(false);
      expect(omittedRels.has('assets/gallery/architecture/lightmaps/pack_3.png')).toBe(false);
      expect(omittedRels.has('THIRD-PARTY-NOTICES.txt')).toBe(false);
      expect(omittedRels.has('build-record.json')).toBe(false);
      expect(omittedRels.has('assets/gallery/manifest.json')).toBe(false);

      const res = prunePlayOnlyDist(tmp, REPO_ROOT);
      expect(res.removedFiles).toBe(omissions.length);
      expect(res.removedBytes).toBeGreaterThan(0);
      expect(fs.existsSync(path.join(tmp, `assets/${sampleShadowed}`))).toBe(false);
      expect(fs.existsSync(path.join(tmp, sampleTwin))).toBe(true);
      for (const rel of PLAY_ONLY_KEEP_BYPASSED_ORIGINALS) {
        expect(fs.existsSync(path.join(tmp, `assets/${rel}`))).toBe(true);
      }
      expect(fs.existsSync(path.join(tmp, 'assets/gallery/architecture/lightmaps/pack_2.png'))).toBe(true);
      expect(fs.existsSync(path.join(tmp, 'THIRD-PARTY-NOTICES.txt'))).toBe(true);
      expect(fs.existsSync(path.join(tmp, 'build-record.json'))).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('matches Burial Item D(2) safe-to-omit classification against public/ without omitting any bypassed original', () => {
    const omissions = listPlayOnlyOmissions(path.join(REPO_ROOT, 'public'), REPO_ROOT);
    const omittedRels = new Set(omissions.map((o) => o.rel));
    expect(omissions.length).toBeGreaterThanOrEqual(200);
    for (const rel of PLAY_ONLY_KEEP_BYPASSED_ORIGINALS) {
      expect(omittedRels.has(`assets/${rel}`)).toBe(false);
    }
    expect(PLAY_ONLY_EXPLICIT_OMIT_DIST_PATHS.size).toBe(32);
  });
});

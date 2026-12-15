// Play-only dist pruning helper (Ruling 495b Item D(3)).
// Opt-in only via `node tools/build.mjs --play-only` / `npm run build:play-only`.
// The default `npm run build` never calls this module and stays byte-for-byte unchanged.
//
// Asset classification verified by Burial's Item D(2) walk + source audit on 493e/493g:
// - Shadowed film/capture `/assets/*.{png,webp}` originals whose playable WebP twin exists
//   and is rewritten by `src/core/playableWebp.ts` (`resolvePlayableAssetUrl`) in live play.
// - Explicit 4-file keep-list for `/assets/*.png` currently fetched directly in live play
//   (bypassing `resolvePlayableAssetUrl`) so zero 404s occur in throttled play.
// - Film-tier-only assets, retired/uncalled `camp/` hero assets, fallback-only King 1
//   sheets, and the 4 unused bypassed `/assets-playable/` twins.
// - Always keeps lightmaps (`pack_2.png`, `pack_3.png`), `THIRD-PARTY-NOTICES.txt`,
//   `build-record.json`, and all `manifest.json` files.

import { existsSync, readdirSync, readFileSync, rmdirSync, statSync, unlinkSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * `/assets/<rel>` originals that live play currently fetches directly (bypassing
 * `resolvePlayableAssetUrl`). MUST NOT be omitted in `--play-only` builds.
 */
export const PLAY_ONLY_KEEP_BYPASSED_ORIGINALS = new Set([
  'front/seated_colossi_normal.png',
  'gallery/air/maps/cobweb_drapes_albedo.png',
  'gallery/air/maps/cobweb_drapes_film.png',
  'gallery/air/maps/floor_mist_density.png',
]);

/**
 * Exact `dist/`-relative paths (forward slashes) that are never requested in live
 * playable-detail play and are safe to omit in `--play-only` builds.
 */
export const PLAY_ONLY_EXPLICIT_OMIT_DIST_PATHS = new Set([
  // 2. Film-tier-only assets + their unused /assets-playable/ twins (13 files)
  'assets/hands/hands_albedo.png',
  'assets/hands/hands_normal.png',
  'assets/hands/hands_orm.png',
  'assets-playable/hands/hands_albedo.webp',
  'assets-playable/hands/hands_normal.webp',
  'assets-playable/hands/hands_orm.webp',
  'assets/pillars_treasury/treasury_albedo.png',
  'assets/pillars_treasury/treasury_normal.png',
  'assets/pillars_treasury/treasury_orm.png',
  'assets-playable/pillars_treasury/treasury_albedo.webp',
  'assets-playable/pillars_treasury/treasury_normal.webp',
  'assets-playable/pillars_treasury/treasury_orm.webp',
  'assets/pillars_treasury/treasury_fallen_figure.glb',

  // 3. Retired/uncalled camp/ hero assets (10 files)
  'assets/camp/tomb_front_hero.glb',
  'assets/camp/front_albedo.png',
  'assets/camp/front_normal.png',
  'assets/camp/front_orm.png',
  'assets-playable/camp/front_albedo.webp',
  'assets-playable/camp/front_normal.webp',
  'assets-playable/camp/front_orm.webp',
  'assets-playable/camp/ramp_albedo.webp',
  'assets-playable/camp/ramp_normal.webp',
  'assets-playable/camp/ramp_orm.webp',

  // 4. Fallback-only King 1 sheets (5 files; bay1/sheets.json loads first)
  'assets-playable/gallery/architecture/king1/fires_left2_king1.webp',
  'assets-playable/gallery/architecture/king1/fires_left3_king1.webp',
  'assets-playable/gallery/architecture/king1/fires_left4_king1.webp',
  'assets-playable/gallery/architecture/king1/fires_right2_king1.webp',
  'assets-playable/gallery/architecture/king1/fires_right3_king1.webp',

  // 5. Unused bypassed /assets-playable/ twins (4 files)
  'assets-playable/front/seated_colossi_normal.webp',
  'assets-playable/gallery/air/maps/cobweb_drapes_albedo.webp',
  'assets-playable/gallery/air/maps/cobweb_drapes_film.webp',
  'assets-playable/gallery/air/maps/floor_mist_density.webp',
]);

/**
 * Parses `PLAYABLE_WEBP_PATHS` string literals directly from `src/core/playableWebpManifest.ts`
 * so plain Node (`node tools/build.mjs --play-only`) needs no TypeScript loader.
 */
export function loadPlayableWebpPaths(repoRoot) {
  const manifestPath = join(repoRoot, 'src', 'core', 'playableWebpManifest.ts');
  const src = readFileSync(manifestPath, 'utf8');
  const paths = new Set();
  const re = /'([^']+\.(?:png|webp))'/gi;
  for (const match of src.matchAll(re)) {
    paths.add(match[1]);
  }
  return paths;
}

function walkFiles(dir, root = dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, root, out);
    else if (entry.isFile()) out.push(relative(root, full).split(sep).join('/'));
  }
  return out;
}

function removeEmptyDirs(dir, stopDir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      removeEmptyDirs(join(dir, entry.name), stopDir);
    }
  }
  if (dir !== stopDir && readdirSync(dir).length === 0) {
    rmdirSync(dir);
  }
}

/**
 * Computes the sorted list of `{ rel, full, bytes }` files in `distDir` that are safe to
 * omit for a `--play-only` build. Never omits lightmaps, manifests, notices, build-record,
 * or any of the 4 bypassed originals.
 */
export function listPlayOnlyOmissions(distDir, repoRoot) {
  const playablePaths = loadPlayableWebpPaths(repoRoot);
  const allRel = walkFiles(distDir).sort();
  const presentSet = new Set(allRel);
  const omissions = [];

  for (const rel of allRel) {
    // Hard safety guards: never omit required runtime/meta/lightmap files.
    if (
      rel === 'THIRD-PARTY-NOTICES.txt' ||
      rel === 'build-record.json' ||
      rel.endsWith('/manifest.json') ||
      rel.includes('/lightmaps/')
    ) {
      continue;
    }

    let omit = false;
    if (PLAY_ONLY_EXPLICIT_OMIT_DIST_PATHS.has(rel)) {
      omit = true;
    } else if (rel.startsWith('assets/')) {
      const assetRel = rel.slice('assets/'.length);
      if (
        playablePaths.has(assetRel) &&
        !PLAY_ONLY_KEEP_BYPASSED_ORIGINALS.has(assetRel)
      ) {
        const twinDistRel = `assets-playable/${assetRel.replace(/\.(png|webp)$/i, '.webp')}`;
        // Only omit a shadowed original when its playable WebP twin is actually present
        // (and not itself in the explicit omit list).
        if (presentSet.has(twinDistRel) && !PLAY_ONLY_EXPLICIT_OMIT_DIST_PATHS.has(twinDistRel)) {
          omit = true;
        }
      }
    }

    if (omit) {
      const full = join(distDir, rel);
      omissions.push({ rel, full, bytes: statSync(full).size });
    }
  }

  return omissions;
}

/**
 * Prunes safe film-only / uncalled files from `distDir` in-place and removes empty folders.
 * Returns `{ removedFiles, removedBytes, omitted }`.
 */
export function prunePlayOnlyDist(distDir, repoRoot) {
  const omitted = listPlayOnlyOmissions(distDir, repoRoot);
  let removedBytes = 0;
  for (const item of omitted) {
    unlinkSync(item.full);
    removedBytes += item.bytes;
  }
  removeEmptyDirs(distDir, distDir);
  return {
    removedFiles: omitted.length,
    removedBytes,
    omitted,
  };
}

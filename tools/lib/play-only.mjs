// Play-only dist pruning helper (Ruling 495b Item D(3) & Ruling 496a(c)).
// Opt-in only via `node tools/build.mjs --play-only` / `npm run build:play-only`.
// The default `npm run build` never calls this module and stays byte-for-byte unchanged.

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
 * Explicit omission classes (Burial's Item D(2) walk + source audit on 493e/493g).
 * Each entry maps a `dist/`-relative path to its class name for the build-record manifest.
 */
export const PLAY_ONLY_EXPLICIT_OMIT_CLASSES = new Map([
  // Film-tier-only assets + their unused /assets-playable/ twins (13 files)
  ['assets/hands/hands_albedo.png', 'film_tier_only'],
  ['assets/hands/hands_normal.png', 'film_tier_only'],
  ['assets/hands/hands_orm.png', 'film_tier_only'],
  ['assets-playable/hands/hands_albedo.webp', 'film_tier_only'],
  ['assets-playable/hands/hands_normal.webp', 'film_tier_only'],
  ['assets-playable/hands/hands_orm.webp', 'film_tier_only'],
  ['assets/pillars_treasury/treasury_albedo.png', 'film_tier_only'],
  ['assets/pillars_treasury/treasury_normal.png', 'film_tier_only'],
  ['assets/pillars_treasury/treasury_orm.png', 'film_tier_only'],
  ['assets-playable/pillars_treasury/treasury_albedo.webp', 'film_tier_only'],
  ['assets-playable/pillars_treasury/treasury_normal.webp', 'film_tier_only'],
  ['assets-playable/pillars_treasury/treasury_orm.webp', 'film_tier_only'],
  ['assets/pillars_treasury/treasury_fallen_figure.glb', 'film_tier_only'],

  // Retired/uncalled camp/ hero assets (10 files)
  ['assets/camp/tomb_front_hero.glb', 'retired_camp_hero'],
  ['assets/camp/front_albedo.png', 'retired_camp_hero'],
  ['assets/camp/front_normal.png', 'retired_camp_hero'],
  ['assets/camp/front_orm.png', 'retired_camp_hero'],
  ['assets-playable/camp/front_albedo.webp', 'retired_camp_hero'],
  ['assets-playable/camp/front_normal.webp', 'retired_camp_hero'],
  ['assets-playable/camp/front_orm.webp', 'retired_camp_hero'],
  ['assets-playable/camp/ramp_albedo.webp', 'retired_camp_hero'],
  ['assets-playable/camp/ramp_normal.webp', 'retired_camp_hero'],
  ['assets-playable/camp/ramp_orm.webp', 'retired_camp_hero'],

  // Fallback-only King 1 sheets (5 files; bay1/sheets.json loads first)
  ['assets-playable/gallery/architecture/king1/fires_left2_king1.webp', 'fallback_king1_sheets'],
  ['assets-playable/gallery/architecture/king1/fires_left3_king1.webp', 'fallback_king1_sheets'],
  ['assets-playable/gallery/architecture/king1/fires_left4_king1.webp', 'fallback_king1_sheets'],
  ['assets-playable/gallery/architecture/king1/fires_right2_king1.webp', 'fallback_king1_sheets'],
  ['assets-playable/gallery/architecture/king1/fires_right3_king1.webp', 'fallback_king1_sheets'],

  // Unused bypassed /assets-playable/ twins (4 files)
  ['assets-playable/front/seated_colossi_normal.webp', 'unused_bypassed_twins'],
  ['assets-playable/gallery/air/maps/cobweb_drapes_albedo.webp', 'unused_bypassed_twins'],
  ['assets-playable/gallery/air/maps/cobweb_drapes_film.webp', 'unused_bypassed_twins'],
  ['assets-playable/gallery/air/maps/floor_mist_density.webp', 'unused_bypassed_twins'],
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
 * Computes the sorted list of `{ rel, full, bytes, cls }` files in `distDir` that are safe
 * to omit for a `--play-only` build. Never omits lightmaps, manifests, notices, build-record,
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

    let cls = null;
    if (PLAY_ONLY_EXPLICIT_OMIT_CLASSES.has(rel)) {
      cls = PLAY_ONLY_EXPLICIT_OMIT_CLASSES.get(rel);
    } else if (rel.startsWith('assets/')) {
      const assetRel = rel.slice('assets/'.length);
      if (
        playablePaths.has(assetRel) &&
        !PLAY_ONLY_KEEP_BYPASSED_ORIGINALS.has(assetRel)
      ) {
        const twinDistRel = `assets-playable/${assetRel.replace(/\.(png|webp)$/i, '.webp')}`;
        // Only omit a shadowed original when its playable WebP twin is actually present
        // (and not itself in the explicit omit list).
        if (presentSet.has(twinDistRel) && !PLAY_ONLY_EXPLICIT_OMIT_CLASSES.has(twinDistRel)) {
          cls = 'shadowed_film_originals';
        }
      }
    }

    if (cls) {
      const full = join(distDir, rel);
      omissions.push({ rel, full, bytes: statSync(full).size, cls });
    }
  }

  return omissions;
}

/**
 * Builds the omitted-files manifest object written into `build-record.json` for `--play-only`.
 */
export function buildPlayOnlyManifest(omitted) {
  const byClass = {};
  let omittedBytes = 0;
  for (const item of omitted) {
    omittedBytes += item.bytes;
    if (!byClass[item.cls]) byClass[item.cls] = { files: 0, bytes: 0 };
    byClass[item.cls].files += 1;
    byClass[item.cls].bytes += item.bytes;
  }
  return {
    omittedFiles: omitted.length,
    omittedBytes,
    byClass,
    files: omitted.map((o) => ({ path: o.rel, bytes: o.bytes, class: o.cls })),
  };
}

/**
 * Prunes safe film-only / uncalled files from `distDir` in-place and removes empty folders.
 * Returns `{ removedFiles, removedBytes, omitted, manifest }`.
 */
export function prunePlayOnlyDist(distDir, repoRoot) {
  const omitted = listPlayOnlyOmissions(distDir, repoRoot);
  let removedBytes = 0;
  for (const item of omitted) {
    unlinkSync(item.full);
    removedBytes += item.bytes;
  }
  removeEmptyDirs(distDir, distDir);
  const manifest = buildPlayOnlyManifest(omitted);
  return {
    removedFiles: omitted.length,
    removedBytes,
    omitted,
    manifest,
  };
}

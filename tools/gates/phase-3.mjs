// The gate of Phase 3, The look sample (kit/08-BUILD-ORDER.md, Phase 3, "Done when").
// Run by tools/gate.mjs, after the start check and the picture check.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import {
  exists,
  pictureCheck,
  progressSection,
  readText,
  sectionIsNone,
  statusLine,
} from '../lib/checks.mjs';

export const REQUIRED_LOOK_KEYS = [
  'lightGroups',
  'exposure',
  'toneCurve',
  'grade',
  'fog',
  'dust',
  'recipes',
];

export const REQUIRED_RECIPE_KEYS = [
  'gold',
  'paintedStone',
  'carvedStone',
  'fireAndTorchLight',
  'hangingDust',
  'creatureShell',
];

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function run(root, cmd, args, timeoutMs = 180000) {
  const r = spawnSync(cmd, args, {
    cwd: root,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
  });
  return { code: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}

function isNonEmptyDir(root, rel) {
  const p = join(root, rel);
  if (!existsSync(p)) return false;
  try {
    return statSync(p).isDirectory() && readdirSync(p).length > 0;
  } catch {
    return false;
  }
}

function isDir(root, rel) {
  const p = join(root, rel);
  if (!existsSync(p)) return false;
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function isNonEmptyFile(root, rel) {
  const p = join(root, rel);
  if (!existsSync(p)) return false;
  try {
    return statSync(p).isFile() && statSync(p).size > 0;
  } catch {
    return false;
  }
}

/**
 * Validates config/look.json against config/showcase.json (look.note and look.lightGroups).
 * Returns { ok: boolean, errors: string[] }.
 */
export function validateLookConfig(look, showcase) {
  const errors = [];
  if (!look || typeof look !== 'object' || Array.isArray(look)) {
    return { ok: false, errors: ['config/look.json must be a JSON object'] };
  }

  for (const key of REQUIRED_LOOK_KEYS) {
    if (!(key in look) || look[key] === null || typeof look[key] !== 'object') {
      errors.push(`missing or invalid required top-level key "${key}"`);
    }
  }

  const expectedTarget = showcase?.look?.target ?? 'LOOK';
  if (look.target !== expectedTarget) {
    errors.push(`look.target is "${look.target}", expected "${expectedTarget}"`);
  }

  const expectedGroups = Array.isArray(showcase?.look?.lightGroups)
    ? showcase.look.lightGroups
    : ['sun', 'sky', 'openings', 'fires', 'torch', 'night'];

  if (look.lightGroups && typeof look.lightGroups === 'object') {
    if ('fill' in look.lightGroups) {
      errors.push('lightGroups must not contain a "fill" group (kit/04-LOOK.md, 3. The light)');
    }
    for (const g of expectedGroups) {
      const entry = look.lightGroups[g];
      if (!entry || typeof entry !== 'object') {
        errors.push(`lightGroups missing required group "${g}"`);
        continue;
      }
      if (typeof entry.strength !== 'number' || !Number.isFinite(entry.strength) || entry.strength < 0) {
        errors.push(`lightGroups.${g}.strength must be a finite non-negative number`);
      }
      if (typeof entry.color !== 'string' || !HEX_COLOR.test(entry.color)) {
        errors.push(`lightGroups.${g}.color must be a 6-digit hex color (#rrggbb)`);
      }
    }
    const extraGroups = Object.keys(look.lightGroups).filter((k) => !expectedGroups.includes(k));
    if (extraGroups.length > 0) {
      errors.push(`lightGroups has unexpected group(s): ${extraGroups.join(', ')}`);
    }
  }

  if (look.exposure && typeof look.exposure === 'object') {
    if (typeof look.exposure.default !== 'number' || !Number.isFinite(look.exposure.default)) {
      errors.push('exposure.default must be a finite number');
    }
    if (!look.exposure.byArea || typeof look.exposure.byArea !== 'object' || typeof look.exposure.byArea.gallery !== 'number') {
      errors.push('exposure.byArea.gallery must be a finite number');
    }
  }

  if (look.toneCurve && typeof look.toneCurve === 'object') {
    if (typeof look.toneCurve.model !== 'string' || look.toneCurve.model.trim() === '') {
      errors.push('toneCurve.model must be a non-empty string');
    }
    if (typeof look.toneCurve.workingColorSpace !== 'string') {
      errors.push('toneCurve.workingColorSpace must be a string');
    }
  }

  if (look.grade && typeof look.grade === 'object') {
    for (const k of ['contrast', 'saturation']) {
      if (typeof look.grade[k] !== 'number' || !Number.isFinite(look.grade[k])) {
        errors.push(`grade.${k} must be a finite number`);
      }
    }
    for (const k of ['lift', 'gamma', 'gain']) {
      if (!Array.isArray(look.grade[k]) || look.grade[k].length !== 3) {
        errors.push(`grade.${k} must be a 3-element numeric array`);
      }
    }
  }

  if (look.fog && typeof look.fog === 'object') {
    if (typeof look.fog.color !== 'string' || !HEX_COLOR.test(look.fog.color)) {
      errors.push('fog.color must be a 6-digit hex color');
    }
    if (typeof look.fog.density !== 'number' || !Number.isFinite(look.fog.density) || look.fog.density < 0) {
      errors.push('fog.density must be a finite non-negative number');
    }
  }

  if (look.dust && typeof look.dust === 'object') {
    for (const k of ['groundRoll', 'airMotes', 'shaftHaze']) {
      if (!look.dust[k] || typeof look.dust[k] !== 'object') {
        errors.push(`dust.${k} must be an object`);
      }
    }
  }

  if (look.recipes && typeof look.recipes === 'object') {
    for (const r of REQUIRED_RECIPE_KEYS) {
      if (!look.recipes[r] || typeof look.recipes[r] !== 'object') {
        errors.push(`recipes missing required recipe "${r}"`);
      }
    }
    const shell = look.recipes.creatureShell;
    if (shell && (shell.neverGlows !== true || shell.emissiveIntensity !== 0)) {
      errors.push('recipes.creatureShell must set neverGlows: true and emissiveIntensity: 0');
    }
  }

  return { ok: errors.length === 0, errors };
}

export const BUILT_VISUAL_METHODS = ['mesh', 'mesh-with-fire', 'rigged-mesh'];

const MODEL_EXT = /\.glb$/i;
const SURFACE_MAP_EXT = /\.(png|jpg|jpeg|webp|ktx2|exr|hdr|basis|tga)$/i;
const GIT_SHA = /^[0-9a-f]{7,40}$/i;
const GALLERY_CODE_EXT = /\.(ts|tsx|js|mjs|json)$/i;

function readGallerySourceCorpus(root) {
  const galleryDir = join(root, 'src/world/gallery');
  const files = collectFilesRecursive(galleryDir, 4).filter(
    (f) => GALLERY_CODE_EXT.test(f) && !/\.test\.[^.]+$/i.test(f),
  );
  return files
    .map((f) => {
      try {
        return readFileSync(f, 'utf8');
      } catch {
        return '';
      }
    })
    .join('\n');
}

function isAssetReferencedInCode(corpus, relPath) {
  if (!corpus) return false;
  const normalized = String(relPath).replace(/\\/g, '/').replace(/^\.\//, '');
  const withoutPublic = normalized.replace(/^public\//, '');
  const fileName = basename(normalized);
  return (
    corpus.includes(normalized) ||
    corpus.includes(withoutPublic) ||
    (fileName.length > 0 && corpus.includes(fileName))
  );
}

/**
 * Verifies every built visual part (mesh, mesh-with-fire, rigged-mesh) in unit `gallery`:
 * 1. Exported model file(s) (.glb) and baked/surface map file(s) exist on disk,
 * 2. Row names `sourceBranch` and `sourceCommit` (7-40 hex git SHA),
 * 3. `src/world/gallery/` code loads/references those model and map files.
 */
export function validateGalleryBuiltVisualParts(root, galleryParts) {
  const errors = [];
  const parts = Array.isArray(galleryParts) ? galleryParts : [];
  const builtVisualParts = parts.filter(
    (p) => p && p.state === 'built' && BUILT_VISUAL_METHODS.includes(p.method),
  );

  if (builtVisualParts.length === 0) {
    return { ok: true, checked: 0, errors };
  }

  const corpus = readGallerySourceCorpus(root);

  for (const part of builtVisualParts) {
    const id = part.id ?? '(unknown)';
    const rawFiles = Array.isArray(part.files) ? part.files : [];
    const filePaths = rawFiles
      .map((entry) => (typeof entry === 'string' ? entry : entry?.path))
      .filter((p) => typeof p === 'string' && p.trim().length > 0);

    const modelPaths = filePaths.filter((p) => MODEL_EXT.test(p));
    const mapPaths = filePaths.filter((p) => SURFACE_MAP_EXT.test(p));

    if (modelPaths.length === 0) {
      errors.push(`${id}: built ${part.method} part lists no exported .glb model file in files[]`);
    } else {
      for (const mp of modelPaths) {
        if (!isNonEmptyFile(root, mp)) {
          errors.push(`${id}: exported model file missing or empty on disk (${mp})`);
        } else if (!isAssetReferencedInCode(corpus, mp)) {
          errors.push(`${id}: exported model file is not loaded/referenced under src/world/gallery/ (${mp})`);
        }
      }
    }

    if (mapPaths.length === 0) {
      errors.push(`${id}: built ${part.method} part lists no baked/surface map file in files[]`);
    } else {
      for (const sp of mapPaths) {
        if (!isNonEmptyFile(root, sp)) {
          errors.push(`${id}: baked/surface map file missing or empty on disk (${sp})`);
        } else if (!isAssetReferencedInCode(corpus, sp)) {
          errors.push(`${id}: baked/surface map file is not loaded/referenced under src/world/gallery/ (${sp})`);
        }
      }
    }

    if (typeof part.sourceBranch !== 'string' || part.sourceBranch.trim() === '') {
      errors.push(`${id}: built ${part.method} part is missing sourceBranch`);
    }
    if (typeof part.sourceCommit !== 'string' || !GIT_SHA.test(part.sourceCommit.trim())) {
      errors.push(`${id}: built ${part.method} part is missing valid sourceCommit SHA`);
    }
  }

  return { ok: errors.length === 0, checked: builtVisualParts.length, errors };
}

function galleryFaultsEntryPresent(faultsText) {
  const m = faultsText.match(/^###\s+The gallery of kings\s*\(`gallery`\)\s*$([\s\S]*?)(?=^###\s+|\Z)/m);
  if (!m) return false;
  const body = m[1].trim();
  if (!body || /^No fault yet\.?$/i.test(body)) return false;
  return /gallery-\d+|\bphase\s*3\b|\bround\b|\bclear\b|\bscore\b|\|\s*gallery/i.test(body);
}

function collectFilesRecursive(dir, maxDepth = 3, depth = 0) {
  if (!existsSync(dir) || depth > maxDepth) return [];
  const results = [];
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      results.push(...collectFilesRecursive(full, maxDepth, depth + 1));
    } else if (e.isFile()) {
      results.push(full);
    }
  }
  return results;
}

export default async function phase3({
  root,
  config,
  L,
  restore = false,
  pictures = null,
  runCommands = true,
}) {
  // 1. config/look.json exists and satisfies config/showcase.json look.note & look.lightGroups
  const lookRel = config?.look?.file ?? 'config/look.json';
  const lookPath = join(root, lookRel);
  if (!existsSync(lookPath)) {
    L.fail(`${lookRel} does not exist (required by Phase 3 "Done when")`);
  } else {
    try {
      const look = JSON.parse(readFileSync(lookPath, 'utf8'));
      const check = validateLookConfig(look, config);
      if (check.ok) {
        L.pass(
          `${lookRel} valid: all ${REQUIRED_LOOK_KEYS.length} look sections, ${Object.keys(look.lightGroups).length} fixed light groups (no fill), and ${REQUIRED_RECIPE_KEYS.length} Gallery look-lock recipes verified`,
        );
      } else {
        L.fail(`${lookRel} schema check failed: ${check.errors.join('; ')}`);
      }
    } catch (e) {
      L.fail(`${lookRel} is not valid JSON: ${e?.message ?? e}`);
    }
  }

  // 2. Unit sheets: kit/sheets/gallery.md required; report hands.md and scorpion.md status
  if (isNonEmptyFile(root, 'kit/sheets/gallery.md')) {
    L.pass('kit/sheets/gallery.md exists (look-sample unit sheet written)');
  } else {
    L.fail('kit/sheets/gallery.md is missing (required by Phase 3 "Done when")');
  }

  for (const sheet of ['kit/sheets/hands.md', 'kit/sheets/scorpion.md']) {
    if (isNonEmptyFile(root, sheet)) {
      L.pass(`${sheet} exists`);
    } else {
      L.look(`${sheet} not yet written`);
    }
  }

  // 3. Required Phase 3 code paths
  const codeChecks = [
    { rel: 'src/world/gallery/', ok: isNonEmptyDir(root, 'src/world/gallery') },
    { rel: 'src/hands/', ok: isNonEmptyDir(root, 'src/hands') },
    { rel: 'src/creatures/scorpion.ts', ok: isNonEmptyFile(root, 'src/creatures/scorpion.ts') },
    { rel: 'src/scenes/burial/sample/', ok: isDir(root, 'src/scenes/burial/sample') },
    { rel: 'src/scenes/keyroom/sample/', ok: isDir(root, 'src/scenes/keyroom/sample') },
    { rel: 'src/scenes/bridge/sample/', ok: isDir(root, 'src/scenes/bridge/sample') },
    { rel: 'src/scenes/pillars/sample/', ok: isDir(root, 'src/scenes/pillars/sample') },
  ];
  const missingCode = codeChecks.filter((c) => !c.ok).map((c) => c.rel);
  if (missingCode.length === 0) {
    L.pass(
      'Phase 3 code paths present: src/world/gallery/, src/hands/, src/creatures/scorpion.ts, and src/scenes/{burial,keyroom,bridge,pillars}/sample/',
    );
  } else {
    L.fail(`Phase 3 code path(s) missing: ${missingCode.join(', ')}`);
  }

  // 4. Look lock section and builder-placed test views in kit/PROGRESS.md
  if (exists(root, 'kit/PROGRESS.md')) {
    const prog = readText(root, 'kit/PROGRESS.md');
    const lookLock = progressSection(prog, 'Look lock', 2);
    if (!sectionIsNone(lookLock)) {
      L.pass('Look lock section in kit/PROGRESS.md is populated');
    } else {
      L.look('Look lock section in kit/PROGRESS.md is not yet written (still reads "none")');
    }

    const decisions = progressSection(prog, 'Decisions made by the Builder', 2) ?? '';
    const hasHandsTest = /hands\.test/i.test(decisions);
    const hasScorpionTest = /scorpion\.test/i.test(decisions);
    if (hasHandsTest && hasScorpionTest) {
      L.pass('Builder-placed test views (hands.test and scorpion.test) recorded in kit/PROGRESS.md');
    } else {
      const missingViews = [
        ...(hasHandsTest ? [] : ['hands.test']),
        ...(hasScorpionTest ? [] : ['scorpion.test']),
      ];
      L.look(`Builder-placed test view(s) not yet recorded in kit/PROGRESS.md: ${missingViews.join(', ')}`);
    }

    // Review stop 1 status line
    const stop1 =
      statusLine(prog, 'Review stop 1') ??
      prog.match(/^-\s*Review stop 1[^:\n]*:\s*(.+)$/m)?.[1]?.trim() ??
      null;
    if (stop1 && !/not reached/i.test(stop1)) {
      L.pass(`Review stop 1 status in kit/PROGRESS.md: ${stop1}`);
    } else {
      L.look(`Review stop 1 status in kit/PROGRESS.md: ${stop1 ?? 'missing'}`);
    }
  } else {
    L.fail('kit/PROGRESS.md is missing');
  }

  // 5. kit/FAULTS.md has a Phase 3 / gallery entry (LOOK if not yet written, PASS once written)
  if (exists(root, 'kit/FAULTS.md')) {
    const faults = readText(root, 'kit/FAULTS.md');
    if (galleryFaultsEntryPresent(faults)) {
      L.pass('kit/FAULTS.md has a Phase 3 / gallery entry');
    } else {
      L.look('kit/FAULTS.md gallery section has no Phase 3 entry yet (still reads "No fault yet.")');
    }
  } else {
    L.fail('kit/FAULTS.md is missing');
  }

  // 6. Gallery stand-in & built visual asset check in parts/PARTS.json
  if (exists(root, 'parts/PARTS.json')) {
    try {
      const partsDoc = JSON.parse(readText(root, 'parts/PARTS.json'));
      const galleryParts = partsDoc?.units?.gallery?.parts ?? [];
      const standIns = galleryParts.filter((p) => p.state === 'stand-in');
      if (galleryParts.length > 0 && standIns.length === 0) {
        L.pass(`parts/PARTS.json gallery unit has 0 stand-ins left (${galleryParts.length} built/fallback parts)`);
      } else {
        L.look(
          `parts/PARTS.json gallery unit still has ${standIns.length}/${galleryParts.length} stand-in part(s) (must be 0 before Review stop 1)`,
        );
      }

      const builtVisualCheck = validateGalleryBuiltVisualParts(root, galleryParts);
      if (!builtVisualCheck.ok) {
        for (const err of builtVisualCheck.errors) {
          L.fail(`gallery built visual part check failed: ${err}`);
        }
      } else if (builtVisualCheck.checked > 0) {
        L.pass(
          `parts/PARTS.json gallery built visual parts verified (${builtVisualCheck.checked} part(s): .glb + baked/surface maps on disk, sourceBranch/sourceCommit present, referenced by src/world/gallery/)`,
        );
      }
    } catch (e) {
      L.fail(`parts/PARTS.json could not be parsed: ${e?.message ?? e}`);
    }
  }

  // 7. Comparison / Review stop 1 stills and clips status (PASS/LOOK)
  const artifactFiles = [
    ...collectFilesRecursive(join(root, 'out'), 3),
    ...collectFilesRecursive(join(root, 'deliver'), 2),
  ].map((p) => p.slice(root.length + 1));

  const hasGalleryLookStill = artifactFiles.some(
    (f) => /\.png$/i.test(f) && /gallery.*look|look.*gallery|Beside Its Picture/i.test(f),
  );
  const hasGalleryTestStill = artifactFiles.some(
    (f) => /\.png$/i.test(f) && /gallery.*(test|s08)|s08.*gallery|Beside Its Picture/i.test(f),
  );
  const hasGalleryClip = artifactFiles.some(
    (f) => /\.mp4$/i.test(f) && /gallery/i.test(f),
  );
  const hasMotionClip = artifactFiles.some(
    (f) => /\.mp4$/i.test(f) && /human.?motion|motion.?test/i.test(f),
  );

  if (hasGalleryLookStill && hasGalleryTestStill) {
    L.pass('Review stop 1 comparison stills found (gallery.look beside LOOK and gallery.test beside S08)');
  } else {
    const missingStills = [
      ...(hasGalleryLookStill ? [] : ['gallery.look beside LOOK']),
      ...(hasGalleryTestStill ? [] : ['gallery.test beside S08']),
    ];
    L.look(`Review stop 1 comparison still(s) not yet present: ${missingStills.join(', ')}`);
  }

  if (hasGalleryClip && hasMotionClip) {
    L.pass('Review stop 1 clips found (gallery motion clip and Human Motion Test clip)');
  } else {
    const missingClips = [
      ...(hasGalleryClip ? [] : ['gallery motion clip']),
      ...(hasMotionClip ? [] : ['Human Motion Test clip']),
    ];
    L.look(`Review stop 1 clip(s) not yet present: ${missingClips.join(', ')}`);
  }

  // 8. pictureCheck()
  if (pictures) {
    if (pictures.ok) L.pass('pictureCheck() green (all key image hashes verified)');
    else L.fail('pictureCheck() failed (one or more key images missing or changed)');
  } else {
    const pic = pictureCheck(root, { restore, config });
    L.take(pic);
  }

  // 9. npm run typecheck, npm test, npm run build + npm run dist-check
  if (runCommands) {
    const tc = run(root, 'npm', ['run', 'typecheck']);
    if (tc.code === 0) L.pass('npm run typecheck green');
    else L.fail(`npm run typecheck failed (exit ${tc.code})`);

    const t = run(root, 'npm', ['test']);
    if (t.code === 0) L.pass('npm test green');
    else L.fail(`npm test failed (exit ${t.code})`);

    if (!existsSync(join(root, 'dist/index.html'))) {
      const b = run(root, 'npm', ['run', 'build']);
      if (b.code === 0 && existsSync(join(root, 'dist/index.html'))) {
        L.pass('npm run build green (dist/ built cleanly)');
      } else {
        L.fail(`npm run build failed (exit ${b.code})`);
      }
    }

    const dc = run(root, 'npm', ['run', 'dist-check']);
    if (dc.code === 0) L.pass('npm run dist-check green (no forbidden strings, allowed hosts only, valid THIRD-PARTY-NOTICES.txt)');
    else L.fail(`npm run dist-check failed (exit ${dc.code})`);
  }
}

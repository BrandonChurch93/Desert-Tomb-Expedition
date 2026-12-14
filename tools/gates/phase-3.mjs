import { createHash } from 'node:crypto';
// The gate of Phase 3, The look sample (kit/08-BUILD-ORDER.md, Phase 3, "Done when").
// Run by tools/gate.mjs, after the start check and the picture check.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  exists,
  pictureCheck,
  progressSection,
  readText,
  sectionIsNone,
  statusLine,
} from '../lib/checks.mjs';
import { GATE_LONG_TIMEOUT_MS, formatRunFailure, runGateCommand as run } from '../lib/gate-run.mjs';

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

/**
 * The five code-planned categories from addendum 005, rule 55:
 * the carried light, a creature's gait, the fall of a broken piece, the performer, the words in the world.
 */
export const RULE_55_CODE_KINDS = [
  'carried-light',
  'creature-gait',
  'broken-piece-fall',
  'performer',
  'words-in-the-world',
];

const MODEL_EXT = /\.glb$/i;
const SURFACE_MAP_EXT = /\.(png|jpg|jpeg|webp|ktx2|exr|hdr|basis|tga)$/i;
const CODE_EXT = /\.(ts|tsx|js|mjs|cjs|mts|cts|json)$/i;
const UNIT_SOURCE_EXT = /\.(ts|tsx|js|mjs)$/i;
const GIT_SHA = /^[0-9a-f]{7,40}$/i;

function normalizeRelPath(relPath) {
  return String(relPath).replace(/\\/g, '/').replace(/^\.\//, '');
}

function unitSourceDir(unit) {
  if (unit === 'scorpion') return 'src/creatures';
  if (unit === 'hands') return 'src/hands';
  return `src/world/${unit}`;
}

/**
 * Extracts quoted string literals from JS/TS source code while skipping `//` and `/* *\/` comments.
 * Ensures asset filenames mentioned only in comments never pass the scene-loader check.
 */
export function extractCodeStringLiterals(source) {
  const literals = [];
  const n = source.length;
  let i = 0;
  while (i < n) {
    const ch = source[i];
    const next = i + 1 < n ? source[i + 1] : '';
    // Line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i += 1;
      continue;
    }
    // Block comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    // String or template literal
    if (ch === '\'' || ch === '"' || ch === '`') {
      const quote = ch;
      i += 1;
      let buf = '';
      while (i < n && source[i] !== quote) {
        if (source[i] === '\\' && i + 1 < n) {
          buf += source[i + 1];
          i += 2;
          continue;
        }
        buf += source[i];
        i += 1;
      }
      i += 1; // closing quote
      if (buf.length > 0) literals.push(buf);
      continue;
    }
    i += 1;
  }
  return literals;
}

function collectJsonStrings(value, out) {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectJsonStrings(item, out);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectJsonStrings(v, out);
  }
}

/**
 * Collects active string literals from non-test JS/TS files and JSON manifests in the unit's own folder.
 */
function readUnitLoaderLiterals(root, unit) {
  const relDir = unitSourceDir(unit);
  const absDir = join(root, relDir);
  const files = collectFilesRecursive(absDir, 4).filter((f) => !/\.test\.[^.]+$/i.test(f));
  const literals = [];
  for (const f of files) {
    if (/\.json$/i.test(f)) {
      try {
        const parsed = JSON.parse(readFileSync(f, 'utf8'));
        collectJsonStrings(parsed, literals);
      } catch {
        // ignore unparseable json
      }
    } else if (UNIT_SOURCE_EXT.test(f)) {
      try {
        const src = readFileSync(f, 'utf8');
        literals.push(...extractCodeStringLiterals(src));
      } catch {
        // ignore unreadable file
      }
    }
  }
  return literals;
}

function isAssetInUnitLoaderLiterals(literals, relPath) {
  const normalized = normalizeRelPath(relPath);
  const withoutPublic = normalized.replace(/^public\//, '');
  const candidates = new Set([
    normalized,
    `/${normalized}`,
    `./${normalized}`,
    withoutPublic,
    `/${withoutPublic}`,
    `./${withoutPublic}`,
  ]);
  for (const lit of literals) {
    const cleanLit = lit.trim().replace(/\\/g, '/');
    if (candidates.has(cleanLit)) return true;
    // Allow template literal prefix like `${base}assets/gallery/king_01.glb`
    if (cleanLit.endsWith(withoutPublic) || cleanLit.endsWith(normalized)) {
      const idx = cleanLit.endsWith(normalized)
        ? cleanLit.length - normalized.length
        : cleanLit.length - withoutPublic.length;
      if (idx === 0 || cleanLit[idx - 1] === '/' || cleanLit[idx - 1] === '}') {
        return true;
      }
    }
  }
  return false;
}

function checkTrackedFile(root, relPath, maxFileMb) {
  const normalized = normalizeRelPath(relPath);
  const absPath = join(root, normalized);
  if (!existsSync(absPath)) {
    return { ok: false, reason: `file missing on disk (${normalized})` };
  }
  let stat;
  try {
    stat = statSync(absPath);
  } catch {
    return { ok: false, reason: `file unreadable on disk (${normalized})` };
  }
  if (!stat.isFile() || stat.size === 0) {
    return { ok: false, reason: `file empty or not a regular file (${normalized})` };
  }
  const maxBytes = maxFileMb * 1024 * 1024;
  if (stat.size > maxBytes) {
    const mb = (stat.size / (1024 * 1024)).toFixed(2);
    return { ok: false, reason: `file exceeds repo.maxFileMb (${mb} MB > ${maxFileMb} MB: ${normalized})` };
  }
  // Must be tracked by git and not git-ignored
  const ignored = run(root, 'git', ['check-ignore', '-q', '--', normalized], 10000);
  if (ignored.code === 0) {
    return { ok: false, reason: `file is git-ignored (${normalized})` };
  }
  const tracked = run(root, 'git', ['ls-files', '--error-unmatch', '--', normalized], 10000);
  if (tracked.code !== 0) {
    return { ok: false, reason: `file is not tracked by git (${normalized})` };
  }
  return { ok: true };
}

function checkSourceBranchAndCommit(root, id, branch, commit) {
  const errors = [];
  const warnings = [];

  const cleanBranch = typeof branch === 'string' ? branch.trim() : '';
  const cleanCommit = typeof commit === 'string' ? commit.trim() : '';

  if (!cleanBranch) {
    errors.push(`${id}: built part is missing sourceBranch`);
  }
  if (!cleanCommit || !GIT_SHA.test(cleanCommit)) {
    errors.push(`${id}: built part is missing valid sourceCommit SHA`);
  }
  if (errors.length > 0) return { errors, warnings };

  // Check if the branch exists locally or as origin/<branch>
  let branchRef = null;
  for (const candidate of [`refs/heads/${cleanBranch}`, `refs/remotes/origin/${cleanBranch}`]) {
    const refCheck = run(root, 'git', ['rev-parse', '--verify', '--quiet', candidate], 10000);
    if (refCheck.code === 0) {
      branchRef = candidate;
      break;
    }
  }

  const commitType = run(root, 'git', ['cat-file', '-t', cleanCommit], 10000);
  const commitExists = commitType.code === 0 && commitType.out.trim() === 'commit';

  if (branchRef) {
    if (!commitExists) {
      errors.push(`${id}: sourceCommit ${cleanCommit} is not a commit in this clone for branch "${cleanBranch}"`);
    } else {
      const anc = run(root, 'git', ['merge-base', '--is-ancestor', cleanCommit, branchRef], 10000);
      if (anc.code !== 0) {
        errors.push(`${id}: sourceCommit ${cleanCommit} does not lie on branch "${cleanBranch}"`);
      }
    }
  } else {
    warnings.push(
      `${id}: sourceBranch "${cleanBranch}" is not fetched in this clone; cannot verify that sourceCommit ${cleanCommit} lies on it`,
    );
  }

  return { errors, warnings };
}

function readAssetsMdContent(root) {
  const assetsPath = join(root, 'ASSETS.md');
  if (!existsSync(assetsPath)) return null;
  try {
    return readFileSync(assetsPath, 'utf8');
  } catch {
    return null;
  }
}

function isFileNamedInAssetsMd(assetsMd, relPath) {
  if (!assetsMd) return false;
  const normalized = normalizeRelPath(relPath);
  const withoutPublic = normalized.replace(/^public\//, '');
  // Inspect markdown table rows and bullet lines outside "## Terms of the tools"
  const lines = assetsMd.split(/\r?\n/);
  let inTermsSection = false;
  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      inTermsSection = /^##\s+Terms of the tools/i.test(line);
      continue;
    }
    if (inTermsSection) continue;
    const trimmed = line.trim();
    if (!trimmed.startsWith('|') && !trimmed.startsWith('-')) continue;
    if (trimmed.includes(normalized) || trimmed.includes(withoutPublic)) {
      return true;
    }
  }
  return false;
}

function flattenPartsRows(partsDocOrRows) {
  if (Array.isArray(partsDocOrRows)) return partsDocOrRows;
  const rows = [];
  if (partsDocOrRows && typeof partsDocOrRows === 'object' && partsDocOrRows.units) {
    for (const [unitName, unitObj] of Object.entries(partsDocOrRows.units)) {
      const list = Array.isArray(unitObj?.parts) ? unitObj.parts : [];
      for (const row of list) {
        rows.push({ unit: row.unit ?? unitName, ...row });
      }
    }
  }
  return rows;
}

/**
 * Validates EVERY `state: "built"` row across `parts/PARTS.json` against addendum 005, rule 56:
 * 1. Runs over all units (not only `gallery`).
 * 2. Reads every `built` row regardless of `method`; only rule-55 code-planned rows declaring
 *    `codeMethodKind` (one of RULE_55_CODE_KINDS) and `methodSection` may pass without model/map/light sheet,
 *    and are returned in `codeBuiltRows` so the gate prints each by id.
 * 3. Every file is tracked by git, not git-ignored, non-empty, and within `config.repo.maxFileMb`.
 * 4. Every non-code asset file is referenced as an active string literal in its own unit's loader/manifest
 *    (comments are stripped and ignored).
 * 5. `sourceBranch` and `sourceCommit` are checked against git (ancestor check when branch is fetched,
 *    explicit warning when branch is not fetched).
 * 6. Every non-code file of a `built` row is named in a row of `ASSETS.md`.
 */

const IMAGE_MAP_EXT = /\.(png|jpg|jpeg|webp|ktx2)$/i;
const SCRIPT_EXT = /\.(py|mjs|js|ts)$/i;
const RUNTIME_SURFACE_RE = /(?:new\s+THREE\.(?:CanvasTexture|DataTexture)|onBeforeCompile\s*=|softenHallFloorCracks|temperHallColumnHighlights|toneHallWallPanels|applyHallPillarsDistressedGoldShader|applyGalleryUpperShade|bridge_bk_sandstone_weather)/;
const HIDDEN_DUP_RE = /(?:hideStaging|\.visible\s*=\s*false\s*;?\s*\/\/.*stand-?in|standin\s*:\s*true)/i;

/**
 * Status 483 Order 1 — Rule 56 content reading across every state: "built" row.
 * Reads what each built part is actually made of (never trusting its mark alone) and
 * returns three plain counts:
 *  - withMatchingFileList: every file in files[] exists and matches declared size + sha256
 *  - withCommittedMapScript: every generated map has a committed script path in git
 *  - withCodeDupOrSurfacePass: built parts with a hidden code duplicate or run-time surface pass (must be 0)
 */
export function summarizeRule56BuiltParts(root, partsDocOrRows) {
  const allRows = flattenPartsRows(partsDocOrRows);
  const builtRows = allRows.filter((r) => r && r.state === 'built');
  let withMatchingFileList = 0;
  let withCommittedMapScript = 0;
  let withCodeDupOrSurfacePass = 0;
  const details = [];

  for (const part of builtRows) {
    const id = part.id ?? '(unknown)';
    const rawFiles = Array.isArray(part.files) ? part.files : [];
    let fileListOk = rawFiles.length > 0;
    const mapFiles = [];
    const codeFiles = [];

    for (const entry of rawFiles) {
      const rel = typeof entry === 'string' ? entry : entry?.path;
      if (typeof rel !== 'string' || !rel.trim()) { fileListOk = false; continue; }
      const norm = normalizeRelPath(rel);
      const abs = join(root, norm);
      if (!existsSync(abs)) { fileListOk = false; continue; }
      const buf = readFileSync(abs);
      if (buf.length === 0) { fileListOk = false; continue; }
      if (typeof entry === 'object' && entry !== null) {
        const expectedBytes = entry.bytes ?? entry.size;
        if (typeof expectedBytes === 'number' && buf.length !== expectedBytes) fileListOk = false;
        if (typeof entry.sha256 === 'string' && entry.sha256.trim().length > 0) {
          const actualSha = createHash('sha256').update(buf).digest('hex');
          if (actualSha.toLowerCase() !== entry.sha256.trim().toLowerCase()) fileListOk = false;
        }
      } else {
        fileListOk = false;
      }
      if (IMAGE_MAP_EXT.test(norm)) mapFiles.push(entry);
      if (CODE_EXT.test(norm)) codeFiles.push(norm);
    }

    const rowScripts = [];
    if (typeof part.script === 'string' && part.script.trim() && part.script.trim() !== 'none') {
      rowScripts.push(...part.script.split(/\s*\+\s*/).map((x) => x.trim()).filter(Boolean));
    }
    if (Array.isArray(part.mapScripts)) rowScripts.push(...part.mapScripts.filter((x) => typeof x === 'string'));
    const hasCommittedScript = (sp) => {
      if (!sp || !SCRIPT_EXT.test(sp)) return false;
      const norm = normalizeRelPath(sp);
      if (existsSync(join(root, norm))) return true;
      try {
        const out = execFileSync('git', ['-C', root, 'ls-files', '--', norm], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
        return out.length > 0;
      } catch { return false; }
    };

    let mapScriptOk = false;
    if (mapFiles.length === 0) {
      mapScriptOk = rowScripts.length > 0 && rowScripts.every(hasCommittedScript);
    } else {
      mapScriptOk = mapFiles.every((m) => {
        const ms = typeof m === 'object' && m !== null ? m.script : undefined;
        if (typeof ms === 'string' && ms.trim()) return hasCommittedScript(ms.trim());
        return rowScripts.length > 0 && rowScripts.every(hasCommittedScript);
      });
    }

    let hasDupOrSurface = false;
    if (Array.isArray(part.hiddenDuplicates) && part.hiddenDuplicates.length > 0) hasDupOrSurface = true;
    if (Array.isArray(part.runtimeSurfacePasses) && part.runtimeSurfacePasses.length > 0) hasDupOrSurface = true;
    if (part.hasHiddenDuplicate === true || part.hasRuntimeSurfacePass === true) hasDupOrSurface = true;
    if (!hasDupOrSurface) {
      for (const cf of codeFiles) {
        const abs = join(root, cf);
        if (!existsSync(abs)) continue;
        const src = readFileSync(abs, 'utf8');
        if (RUNTIME_SURFACE_RE.test(src) || HIDDEN_DUP_RE.test(src)) {
          hasDupOrSurface = true;
          break;
        }
      }
    }

    if (fileListOk) withMatchingFileList++;
    if (mapScriptOk) withCommittedMapScript++;
    if (hasDupOrSurface) withCodeDupOrSurfacePass++;
    details.push({ id, fileListOk, mapScriptOk, hasDupOrSurface });
  }

  return {
    totalBuilt: builtRows.length,
    withMatchingFileList,
    withCommittedMapScript,
    withCodeDupOrSurfacePass,
    details,
  };
}

export function validateBuiltParts(root, partsDocOrRows, options = {}) {
  const errors = [];
  const warnings = [];
  const codeBuiltRows = [];
  const maxFileMb = Number(options?.config?.repo?.maxFileMb ?? 25);

  const allRows = flattenPartsRows(partsDocOrRows);
  const builtRows = allRows.filter((p) => p && p.state === 'built');

  if (builtRows.length === 0) {
    return { ok: true, checked: 0, codeBuiltRows, warnings, errors };
  }

  const unitLiteralsCache = new Map();
  const getUnitLiterals = (unit) => {
    if (!unitLiteralsCache.has(unit)) {
      unitLiteralsCache.set(unit, readUnitLoaderLiterals(root, unit));
    }
    return unitLiteralsCache.get(unit);
  };

  const assetsMd = readAssetsMdContent(root);

  for (const part of builtRows) {
    const id = part.id ?? '(unknown)';
    const unit = part.unit ?? String(id).split('.')[0] ?? 'unknown';
    const rawFiles = Array.isArray(part.files) ? part.files : [];
    const filePaths = rawFiles
      .map((entry) => (typeof entry === 'string' ? entry : entry?.path))
      .filter((p) => typeof p === 'string' && p.trim().length > 0)
      .map(normalizeRelPath);

    const hasRule55Kind =
      typeof part.codeMethodKind === 'string' && RULE_55_CODE_KINDS.includes(part.codeMethodKind);
    const hasMethodSection =
      typeof part.methodSection === 'string' && part.methodSection.trim().length > 0;

    if (filePaths.length === 0) {
      errors.push(`${id}: built part lists no files in files[]`);
      continue;
    }

    // Check every listed file is tracked by git, not ignored, non-empty, and within repo.maxFileMb
    for (const fp of filePaths) {
      const fCheck = checkTrackedFile(root, fp, maxFileMb);
      if (!fCheck.ok) {
        errors.push(`${id}: ${fCheck.reason}`);
      }
    }

    // Check every non-code file is listed in ASSETS.md
    const nonCodePaths = filePaths.filter((p) => !CODE_EXT.test(p));
    for (const ncp of nonCodePaths) {
      if (!assetsMd) {
        errors.push(`${id}: ASSETS.md is missing; cannot verify listing for non-code file (${ncp})`);
      } else if (!isFileNamedInAssetsMd(assetsMd, ncp)) {
        errors.push(`${id}: non-code file is not named in a row of ASSETS.md (${ncp})`);
      }
    }

    // Rule 55 planned-code path
    if (hasRule55Kind) {
      if (!hasMethodSection) {
        errors.push(`${id}: rule-55 code-built part (${part.codeMethodKind}) must name its kit/03-METHOD.md section in methodSection`);
      } else {
        codeBuiltRows.push({
          id,
          unit,
          codeMethodKind: part.codeMethodKind,
          methodSection: part.methodSection.trim(),
        });
      }
      // If a rule-55 code part also lists non-code assets (e.g. a bundled font), verify loader reference
      const literals = getUnitLiterals(unit);
      for (const ncp of nonCodePaths) {
        if (!isAssetInUnitLoaderLiterals(literals, ncp)) {
          errors.push(`${id}: non-code asset is not in ${unitSourceDir(unit)}/ loader/manifest (${ncp})`);
        }
      }
      continue;
    }

    // Non-rule-55 built part: must have exported model/map/light-sheet files
    const modelPaths = filePaths.filter((p) => MODEL_EXT.test(p));
    const mapPaths = filePaths.filter((p) => SURFACE_MAP_EXT.test(p));
    const isLightOrSkyOnly =
      /light|bake|sky/i.test(String(part.method ?? '')) || /lightmap|baked-light|sky/i.test(id);

    if (isLightOrSkyOnly) {
      if (mapPaths.length === 0) {
        errors.push(`${id}: built ${part.method ?? 'asset'} part lists no map or light sheet file in files[]`);
      }
    } else {
      if (modelPaths.length === 0) {
        errors.push(`${id}: built ${part.method ?? 'asset'} part lists no exported .glb model file in files[]`);
      }
      if (mapPaths.length === 0) {
        errors.push(`${id}: built ${part.method ?? 'asset'} part lists no baked/surface map or light sheet file in files[]`);
      }
    }

    // Every model/map/light-sheet file must appear in the unit's own loader/manifest (never comments)
    const literals = getUnitLiterals(unit);
    for (const assetPath of [...modelPaths, ...mapPaths]) {
      if (!isAssetInUnitLoaderLiterals(literals, assetPath)) {
        errors.push(`${id}: asset is not in ${unitSourceDir(unit)}/ loader/manifest (${assetPath})`);
      }
    }

    // Verify sourceBranch and sourceCommit against git
    const gitCheck = checkSourceBranchAndCommit(root, id, part.sourceBranch, part.sourceCommit);
    errors.push(...gitCheck.errors);
    warnings.push(...gitCheck.warnings);
  }

  return {
    ok: errors.length === 0,
    checked: builtRows.length,
    codeBuiltRows,
    warnings,
    errors,
  };
}

/** Backwards-compatible alias for validateBuiltParts on an array of parts. */
export function validateGalleryBuiltVisualParts(root, galleryParts, options = {}) {
  return validateBuiltParts(root, galleryParts, options);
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

/**
 * Counts pixels painted in the `standins` diagnostic magenta (0xff008c, tone-mapped ~[234,0,175]).
 */
export function countStandInPixels(rgba, width, height) {
  let flaggedPixels = 0;
  const totalPixels = width * height;
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    if (r > 120 && g < 80 && b > 60 && r > g + 60) {
      flaggedPixels += 1;
    }
  }
  return {
    flaggedPixels,
    totalPixels,
    pct: totalPixels > 0 ? Number(((flaggedPixels / totalPixels) * 100).toFixed(2)) : 0,
  };
}

/**
 * Opens the built dist/ app, waits for all three gallery loads (bay1, architecture, kings)
 * to join via `bay1Ready`, and measures flagged `standin` pixels & visible parts in frame
 * at `gallery.look` and `gallery.test`.
 */
export async function measureGalleryStandinsInFrame(
  root,
  { views = ['gallery.look', 'gallery.test'], width = 640, height = 360 } = {},
) {
  const { openSession } = await import('../lib/session.mjs');
  const s = await openSession({ tier: 'rough', scene: 'blockout', quiet: true });
  const results = [];
  try {
    await s.call('setFormat', width, height, 30);
    for (const view of views) {
      await s.call('still', view);
      await s.call('setDiagnostic', 'standins');
      await s.call('draw');
      const px = await s.pixels();
      const counts = countStandInPixels(px.data, px.width, px.height);
      const inView = await s.call('standinsInView');
      await s.call('setDiagnostic', null);
      results.push({
        view,
        ...counts,
        totalVisibleMeshes: inView?.totalVisibleMeshes ?? 0,
        parts: Array.isArray(inView?.parts) ? inView.parts : [],
      });
    }
  } finally {
    await s.close();
  }
  return { code: s.code, views: results };
}

function formatStandinParts(parts, maxItems = 8) {
  if (!Array.isArray(parts) || parts.length === 0) return 'none';
  const shown = parts.slice(0, maxItems).map((p) => `${p.unit}:${p.part}(${p.meshes})`);
  const extra = parts.length > maxItems ? `, +${parts.length - maxItems} more` : '';
  return `${shown.join(', ')}${extra}`;
}

export default async function phase3({
  root,
  config,
  L,
  restore = false,
  pictures = null,
  runCommands = true,
  standinsProbe = null,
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

  // 6. Gallery stand-in check and rule-56 check across EVERY `built` row in parts/PARTS.json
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

      const r56Summary = summarizeRule56BuiltParts(root, partsDoc);
      L.look(`rule-56 reading: built parts with a matching file list: ${r56Summary.withMatchingFileList}/${r56Summary.totalBuilt}`);
      L.look(`rule-56 reading: built parts with a committed script for every generated map: ${r56Summary.withCommittedMapScript}/${r56Summary.totalBuilt}`);
      if (r56Summary.withCodeDupOrSurfacePass === 0) {
        L.pass(`rule-56 reading: built parts with a hidden code duplicate or a run-time surface pass: 0/${r56Summary.totalBuilt} (must be 0)`);
      } else {
        L.fail(`rule-56 reading: built parts with a hidden code duplicate or a run-time surface pass: ${r56Summary.withCodeDupOrSurfacePass}/${r56Summary.totalBuilt} (must be 0)`);
      }
      const builtCheck = validateBuiltParts(root, partsDoc, { config });
      for (const row of builtCheck.codeBuiltRows) {
        L.look(
          `parts/PARTS.json rule-55 code-built part: ${row.id} (${row.codeMethodKind}; ${row.methodSection})`,
        );
      }
      for (const warn of builtCheck.warnings) {
        L.look(`built part git check warning: ${warn}`);
      }
      if (!builtCheck.ok) {
        for (const err of builtCheck.errors) {
          L.fail(`built part check (rule 56) failed: ${err}`);
        }
      } else if (builtCheck.checked > 0) {
        L.pass(
          `parts/PARTS.json built parts verified across all units (${builtCheck.checked} built row(s); ${builtCheck.codeBuiltRows.length} rule-55 code-built)`,
        );
      } else {
        L.pass('parts/PARTS.json built parts check (rule 56): 0 built rows across all units');
      }
    } catch (e) {
      L.fail(`parts/PARTS.json could not be parsed: ${e?.message ?? e}`);
    }
  }

  // 6b. Rendered `standins` view check at gallery.look and gallery.test (after all 3 gallery loads join)
  if (standinsProbe || runCommands) {
    try {
      const probe = standinsProbe ?? (await measureGalleryStandinsInFrame(root));
      const viewRows = Array.isArray(probe?.views) ? probe.views : [];
      const codeTag = typeof probe?.code === 'string' ? ` [code ${probe.code.slice(0, 12)}]` : '';
      const totalFlaggedPx = viewRows.reduce((acc, v) => acc + (v.flaggedPixels ?? 0), 0);
      const totalFlaggedMeshes = viewRows.reduce((acc, v) => acc + (v.totalVisibleMeshes ?? 0), 0);
      const summary = viewRows
        .map(
          (v) =>
            `${v.view}: ${v.flaggedPixels}/${v.totalPixels} px (${v.pct}%) [${formatStandinParts(v.parts)}]`,
        )
        .join('; ');
      if (viewRows.length > 0 && totalFlaggedPx === 0 && totalFlaggedMeshes === 0) {
        L.pass(`rendered standins in frame (gallery.look, gallery.test): 0 flagged pixels (${summary})${codeTag}`);
      } else {
        L.look(
          `rendered standins in frame (gallery.look, gallery.test): ${totalFlaggedPx} flagged px across ${viewRows.length} view(s) — ${summary}${codeTag}`,
        );
      }
    } catch (e) {
      L.look(`rendered standins check skipped due to error: ${e?.message ?? e}`);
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
    else L.fail(formatRunFailure('npm run typecheck', tc));

    const t = run(root, 'npm', ['test'], GATE_LONG_TIMEOUT_MS);
    if (t.code === 0) L.pass('npm test green');
    else L.fail(formatRunFailure('npm test', t));

    const { codeHash } = await import('../lib/record.mjs');
    const { readDistCodeHash } = await import('../lib/serve.mjs');
    const wantCode = codeHash(root);
    if (readDistCodeHash(root) !== wantCode) {
      const b = run(root, 'npm', ['run', 'build'], GATE_LONG_TIMEOUT_MS);
      if (b.code === 0 && readDistCodeHash(root) === wantCode) {
        L.pass(`npm run build green (dist/ built cleanly, code ${wantCode.slice(0, 12)})`);
      } else {
        L.fail(formatRunFailure('npm run build', b));
      }
    }

    const dc = run(root, 'npm', ['run', 'dist-check']);
    if (dc.code === 0) L.pass('npm run dist-check green (no forbidden strings, allowed hosts only, valid THIRD-PARTY-NOTICES.txt)');
    else L.fail(formatRunFailure('npm run dist-check', dc));
  }
}

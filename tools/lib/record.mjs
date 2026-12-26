// The small record that sits beside every output: code, format, tier, machine.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpus, totalmem, hostname, platform, arch, release } from 'node:os';
import { mkdirSync, writeFileSync, readFileSync, statfsSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OUT = join(ROOT, 'out', 'work');

function git(args) {
  try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'UNKNOWN'; }
}
export function sha256(buf) { return createHash('sha256').update(buf).digest('hex'); }

function walk(dir, out, skipDirs = null) {
  for (const n of readdirSync(dir).sort()) {
    const p = join(dir, n);
    if (skipDirs && skipDirs.has(p)) continue;
    if (statSync(p).isDirectory()) walk(p, out, skipDirs); else out.push(p);
  }
}
/** Directories whose every file is an input to `npm run build` (`dist/`), excluding git-ignored `public/audio/`. */
export const BUILD_INPUT_DIRS = ['src', 'public', 'config', 'world', 'parts'];

/** Individual root and build-pipeline files read by `npm run build` (`dist/`). */
export const BUILD_INPUT_FILES = [
  'index.html',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'vite.config.ts',
  'audio/packs.json',
  'audio/pack-digests.json',
  'tools/build.mjs',
  'tools/lib/config.mjs',
  'tools/lib/notices.mjs',
  'tools/lib/record.mjs',
];

/** Fixed SHA-256 value for 0 sound packs (SHA-256 of empty bytes). */
export const EMPTY_PACKS_SHA256 = sha256(Buffer.alloc(0));

/**
 * Digest of the sound packs (`pack_*.mp3`) available to the build: count, total bytes, and one
 * SHA-256 over the packs in sorted filename order (Ruling 538yc). Checks `audio/private/packs/`
 * first (the copy source in tools/build.mjs) and falls back to `public/audio/`.
 */
export function packsDigest(root = ROOT) {
  const candidates = [join(root, 'audio', 'private', 'packs'), join(root, 'public', 'audio')];
  let packDir = null;
  let packFiles = [];
  for (const dir of candidates) {
    if (!existsSync(dir)) continue;
    const found = readdirSync(dir).filter((f) => /^pack_.*\.mp3$/i.test(f)).sort();
    if (found.length > 0) {
      packDir = dir;
      packFiles = found;
      break;
    }
  }
  if (!packDir || packFiles.length === 0) {
    return { count: 0, bytes: 0, sha256: EMPTY_PACKS_SHA256 };
  }
  const h = createHash('sha256');
  let bytes = 0;
  for (const name of packFiles) {
    const buf = readFileSync(join(packDir, name));
    bytes += buf.length;
    h.update(name);
    h.update('\0');
    h.update(String(buf.length));
    h.update('\0');
    h.update(buf);
    h.update('\0');
  }
  return { count: packFiles.length, bytes, sha256: h.digest('hex') };
}

/** Read pinned per-pack SHA-256 digests from audio/pack-digests.json (Order 495ja). */
export function readPackPin(root = ROOT) {
  const pinPath = join(root, 'audio', 'pack-digests.json');
  if (!existsSync(pinPath)) return null;
  return JSON.parse(readFileSync(pinPath, 'utf8'));
}

/**
 * Compare sound packs that the build will ship against audio/pack-digests.json.
 * Checks audio/private/packs/ first (the copy source in tools/build.mjs) and falls back to
 * public/audio/ so stale packs in public/audio/ cannot reach dist/ unpinned when
 * audio/private/packs/ is absent (Order 495jb).
 * Returns { status, privateRepoCommit, pinned, present, mismatches, missing }.
 */
export function verifyPackDigests(root = ROOT, { packDir = null, pin = readPackPin(root) } = {}) {
  if (!pin || !pin.packs) {
    return { status: 'unpinned', privateRepoCommit: null, pinned: null, present: {}, mismatches: [], missing: [] };
  }
  const pinned = pin.packs;
  const privateRepoCommit = pin.privateRepoCommit ?? null;
  const candidates = packDir
    ? [packDir]
    : [join(root, 'audio', 'private', 'packs'), join(root, 'public', 'audio')];
  let resolvedDir = null;
  let packFiles = [];
  for (const dir of candidates) {
    if (!existsSync(dir)) continue;
    const found = readdirSync(dir).filter((f) => /^pack_.*\.mp3$/i.test(f)).sort();
    if (found.length > 0) {
      resolvedDir = dir;
      packFiles = found;
      break;
    }
  }
  if (!resolvedDir || packFiles.length === 0) {
    return { status: 'absent', privateRepoCommit, pinned, present: {}, mismatches: [], missing: [] };
  }
  const present = {};
  for (const name of packFiles) {
    present[name] = sha256(readFileSync(join(resolvedDir, name)));
  }
  const mismatches = [];
  const missing = [];
  for (const [name, expected] of Object.entries(pinned)) {
    if (!(name in present)) {
      missing.push(name);
    } else if (present[name] !== expected) {
      mismatches.push({ file: name, expected, actual: present[name] });
    }
  }
  for (const name of packFiles) {
    if (!(name in pinned)) {
      mismatches.push({ file: name, expected: null, actual: present[name] });
    }
  }
  const status = mismatches.length === 0 && missing.length === 0 ? 'match' : 'mismatch';
  return { status, privateRepoCommit, pinned, present, mismatches, missing };
}

/**
 * Throw before Vite builds if packs are present in audio/private/packs/ and differ from audio/pack-digests.json.
 * When packs are absent, returns the verification record without throwing (preserving today's silent-pack fallback).
 */
export function assertPinnedPacks(root = ROOT, opts = {}) {
  const pin = opts.pin ?? readPackPin(root);
  const result = verifyPackDigests(root, { ...opts, pin });
  if (result.status === 'mismatch') {
    const repo = pin?.privateRepo ?? 'Desert-Tomb-Expedition-Sound';
    const commit = result.privateRepoCommit ?? 'UNKNOWN';
    const branch = pin?.privateRepoBranch ? ` (branch ${pin.privateRepoBranch})` : '';
    const details = [
      ...result.mismatches.map((m) => `  - ${m.file}: expected ${m.expected ?? '<unpinned>'}, got ${m.actual}`),
      ...result.missing.map((f) => `  - ${f}: missing from audio/private/packs/`),
    ].join('\n');
    throw new Error(
      `Sound pack SHA-256 mismatch against audio/pack-digests.json:\n${details}\n` +
      `Check out ${repo} commit ${commit}${branch} into audio/private/ before building.`,
    );
  }
  return result;
}

/** One hash over tracked build inputs: src/, public/ (excluding git-ignored public/audio/), config/, world/, parts/, index.html, audio/packs.json, configs, and build pipeline (Ruling 538yc). */
export function codeHash(root = ROOT) {
  const seen = new Set();
  const files = [];
  const skipDirs = new Set([join(root, 'public', 'audio')]);
  const add = (abs) => {
    if (!seen.has(abs)) {
      seen.add(abs);
      files.push(abs);
    }
  };
  for (const dir of BUILD_INPUT_DIRS) {
    const abs = join(root, dir);
    if (existsSync(abs)) {
      const found = [];
      walk(abs, found, skipDirs);
      for (const f of found) add(f);
    }
  }
  for (const f of BUILD_INPUT_FILES) {
    const abs = join(root, f);
    if (existsSync(abs)) add(abs);
  }
  files.sort((a, b) => relative(root, a).localeCompare(relative(root, b)));
  const h = createHash('sha256');
  for (const f of files) {
    const rel = relative(root, f).split('\\').join('/');
    const buf = readFileSync(f);
    h.update(rel);
    h.update('\0');
    h.update(String(buf.length));
    h.update('\0');
    h.update(buf);
    h.update('\0');
  }
  return h.digest('hex');
}
export function machine() {
  const c = cpus();
  return {
    hostname: hostname(), platform: platform(), arch: arch(), release: release(),
    cpus: c.length, cpuModel: c[0] ? c[0].model : 'UNKNOWN', memGb: Math.round(totalmem() / 2 ** 30 * 10) / 10,
    node: process.version,
  };
}
export function mountainTime() {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Boise', dateStyle: 'medium', timeStyle: 'long' }).format(new Date());
}
export function baseRecord(extra = {}) {
  const dirty = git(['status', '--porcelain', '--', 'src', 'public', 'index.html', 'config', 'world', 'parts', 'tools', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts']);
  return {
    project: 'Desert Tomb Expedition',
    madeAtMountainTime: mountainTime(),
    commit: git(['rev-parse', 'HEAD']),
    branch: git(['rev-parse', '--abbrev-ref', 'HEAD']),
    workingTreeClean: dirty === '',
    codeHash: extra.codeHash ?? codeHash(),
    machine: machine(),
    ...extra,
  };
}
export function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
}
/** Free disk against work.freeDiskGb. Says so if short; never fails a small job. */
export function checkDisk(config, needGb = 0) {
  let freeGb = NaN;
  try { const s = statfsSync(ROOT); freeGb = (s.bavail * s.bsize) / 2 ** 30; } catch { /* UNKNOWN */ }
  const want = config.work.freeDiskGb;
  const short = !(freeGb >= want);
  const line = `free disk: ${Number.isFinite(freeGb) ? freeGb.toFixed(1) : 'UNKNOWN'} GB; work.freeDiskGb asks ${want} GB` + (short ? ' -- SHORT' : ' -- ok');
  console.log(line);
  if (short && needGb > 0 && !(freeGb >= needGb)) {
    throw new Error(`free disk is short for this job: it needs about ${needGb.toFixed(1)} GB and ${Number.isFinite(freeGb) ? freeGb.toFixed(1) : 'an unknown number of'} GB are free`);
  }
  return { freeGb: Number.isFinite(freeGb) ? Math.round(freeGb * 10) / 10 : null, wantGb: want, short, line };
}

// The small record that sits beside every output: code, format, tier, machine.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpus, totalmem, hostname, platform, arch, release } from 'node:os';
import { mkdirSync, writeFileSync, readFileSync, statfsSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OUT = join(ROOT, 'out', 'work');

function git(args) {
  try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'UNKNOWN'; }
}
export function sha256(buf) { return createHash('sha256').update(buf).digest('hex'); }

function walk(dir, out) {
  for (const n of readdirSync(dir).sort()) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
}
/** One hash over every file that decides a pixel: src/, public/, index.html, the configs and the world data. */
export function codeHash(root = ROOT) {
  const files = [];
  for (const dir of ['src', 'public']) {
    const abs = join(root, dir);
    if (existsSync(abs)) walk(abs, files);
  }
  for (const f of ['index.html', 'config/showcase.json', 'config/look.json', 'world/layout.json', 'package-lock.json', 'vite.config.ts']) {
    const abs = join(root, f);
    if (existsSync(abs)) files.push(abs);
  }
  const h = createHash('sha256');
  for (const f of files) { h.update(f.slice(root.length)); h.update('\0'); h.update(readFileSync(f)); }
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
  const dirty = git(['status', '--porcelain', '--', 'src', 'public', 'index.html', 'config', 'world', 'tools', 'package-lock.json']);
  return {
    project: 'Desert Tomb Expedition',
    madeAtMountainTime: mountainTime(),
    commit: git(['rev-parse', 'HEAD']),
    branch: git(['rev-parse', '--abbrev-ref', 'HEAD']),
    workingTreeClean: dirty === '',
    codeHash: codeHash(),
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

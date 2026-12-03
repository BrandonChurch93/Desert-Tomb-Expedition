// npm run phase0-report: gathers what Phase 0 measured into one tracked file, tools/reports/phase-0/scaffold-report.json,
// so that the hashes travel on the branch (out/work/ is git-ignored).
// Every sha256, length and size here is taken from the file in its place, before any copy is made for attaching.
// Copies for attaching go to out/work/attach/ (git-ignored); the attached copies are only for looking at.
import { join } from 'node:path';
import { existsSync, readFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { hashPng } from './lib/session.mjs';
import { ROOT, OUT, writeJson, sha256, mountainTime } from './lib/record.mjs';

const read = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);
const stillsDir = join(OUT, 'stills');
const stills = [];
for (const f of existsSync(stillsDir) ? readdirSync(stillsDir).sort() : []) {
  if (!f.endsWith('.png')) continue;
  const rec = read(join(stillsDir, f.replace(/\.png$/, '.json')));
  if (!rec) continue;
  const now = hashPng(join(stillsDir, f)); // from the file in its place, now
  stills.push({
    file: 'out/work/stills/' + f, commandLine: rec.commandLine, seed: rec.seed, tier: rec.tier, samples: rec.samples, view: rec.view, preset: rec.preset, diagnostic: rec.diagnostic,
    width: now.width, height: now.height, bytes: now.bytes,
    fileSha256: now.fileSha256, pixelsSha256: now.pixelsSha256, pixelsWhat: 'sha256 of the decoded pixels: raw RGBA, 8 bits, row by row from the top, no header',
    sameAsWhenDrawn: now.fileSha256 === rec.fileSha256 && now.pixelsSha256 === rec.pixelsSha256,
    commit: rec.commit, workingTreeClean: rec.workingTreeClean, codeHash: rec.codeHash, drawSeconds: rec.drawSeconds, loadSeconds: rec.loadSeconds, madeAtMountainTime: rec.madeAtMountainTime, machine: rec.machine, browser: rec.browser, glRenderer: rec.glRenderer,
  });
}
const det = read(join(OUT, 'determinism', 'determinism.json'));
const takeFile = join(OUT, 'determinism', 'take-a.json');
const take = existsSync(takeFile) ? { file: 'out/work/determinism/take-a.json', bytes: readFileSync(takeFile).length, fileSha256: sha256(readFileSync(takeFile)), what: 'the take is a text file: the sha256 of the file is the sha256 of its content, byte for byte', name: det?.take ?? null, seed: det?.seed ?? null, commandLine: det?.commandLine ?? null, commit: det?.commit ?? null, madeTwiceSameFile: det?.takeMadeTwice?.sameFile ?? null } : null;
const report = {
  project: 'Desert Tomb Expedition', what: 'Phase 0 engine scaffold: the hashes and measures, gathered by npm run phase0-report', gatheredAtMountainTime: mountainTime(),
  note: 'Hashes are of the files in their places under out/work/ on the machine that drew them. A copy attached to a message has content credentials written into it and no longer has these file hashes; its decoded pixels are what to compare.',
  stills, take,
  determinism: det, budget: read(join(OUT, 'budget', 'budget.json')), caps: read(join(OUT, 'caps', 'caps.json')),
};
const out = join(ROOT, 'tools', 'reports', 'phase-0', 'scaffold-report.json');
writeJson(out, report);
console.log(out);
// copies for attaching
const attach = join(OUT, 'attach'); mkdirSync(attach, { recursive: true });
const copies = [];
const cp = (from, name) => { if (existsSync(from)) { copyFileSync(from, join(attach, name)); copies.push(join(attach, name)); } };
for (const s of stills) {
  if (s.diagnostic) continue;
  if (s.tier === 'film' && s.width === 2720 && s.height === 1530) cp(join(ROOT, s.file), 'Desert Tomb Expedition - Heavy Test Scene - 2720x1530.png');
  if (s.width === 1280 && s.height === 720 && (s.tier === 'film' || s.tier === 'rough')) cp(join(ROOT, s.file), `Desert Tomb Expedition - Heavy Test Scene - 1280x720 - ${s.tier} tier.png`);
}
cp(join(OUT, 'determinism', 'determinism.json'), 'Desert Tomb Expedition - Phase 0 - determinism.json');
cp(join(OUT, 'budget', 'budget.json'), 'Desert Tomb Expedition - Phase 0 - budget.json');
cp(join(OUT, 'caps', 'caps.json'), 'Desert Tomb Expedition - Phase 0 - caps.json');
console.log('copies for attaching (never attach a file from where it lies):\n  ' + copies.join('\n  '));

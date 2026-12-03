// The gate of Phase 1, The adventure on paper and the rough cut (kit/08-BUILD-ORDER.md, Phase 1, "Done when").
// Run by tools/gate.mjs, after the start check and the picture check.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { exists } from '../lib/checks.mjs';

function run(root, cmd, args, timeoutMs = 120000) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}

export default async function phase1({ root, config, L }) {
  // 1. State table files and readable copy
  const walkFiles = ['src/walk/state-table.json', 'src/walk/state-table.ts', 'src/walk/STATE-TABLE.md', 'src/walk/state-table.test.ts'];
  const missingWalk = walkFiles.filter((f) => !exists(root, f));
  if (missingWalk.length === 0) L.pass('walk state table data, readable copy (src/walk/STATE-TABLE.md), and proof tests exist');
  else L.fail(`missing walk state table file(s): ${missingWalk.join(', ')}`);

  // 2. State table tests and full test suite + typecheck
  const t = run(root, 'npm', ['test']);
  if (t.code === 0) L.pass('npm test green (including walk state table proofs, cut list validator, notices and FOV tests)');
  else L.fail(`npm test failed (exit ${t.code})`);

  const tc = run(root, 'npm', ['run', 'typecheck']);
  if (tc.code === 0) L.pass('npm run typecheck green');
  else L.fail(`npm run typecheck failed (exit ${tc.code})`);

  // 3. Cut list files, whole-bar sum <= film.bodySeconds, every shot names an approved picture
  const cutFiles = ['cut/cut-list.json', 'cut/CUT-LIST.md', 'tools/animatic.mjs', 'tools/animatic.test.mjs'];
  const missingCut = cutFiles.filter((f) => !exists(root, f));
  if (missingCut.length === 0) {
    L.pass('cut list (cut/cut-list.json), readable copy (cut/CUT-LIST.md), and tools/animatic.mjs exist');
    const cut = JSON.parse(readFileSync(join(root, 'cut/cut-list.json'), 'utf8'));
    const barSeconds = (60 / config.music.grid.bpm) * config.music.grid.beatsPerBar;
    const totalBars = cut.shots.reduce((n, s) => n + s.bars, 0);
    const totalSeconds = totalBars * barSeconds;
    const allWhole = cut.shots.every((s) => Number.isInteger(s.bars) && s.bars > 0);
    const allPics = cut.shots.every((s) => {
      const k = config.keys[s.picture];
      const f = typeof k === 'string' ? k : (k?.file ?? k?.path);
      return typeof f === 'string' && existsSync(join(root, f));
    });
    if (allWhole && totalSeconds <= config.film.bodySeconds && allPics) {
      L.pass(`cut list valid: ${cut.shots.length} shots, ${totalBars} whole bars (${totalSeconds.toFixed(1)} s <= ${config.film.bodySeconds} s bodySeconds), every shot names an approved picture`);
    } else {
      L.fail(`cut list check failed (allWhole=${allWhole}, totalSeconds=${totalSeconds}, allPics=${allPics})`);
    }
  } else {
    L.fail(`missing cut list file(s): ${missingCut.join(', ')}`);
  }

  // 4. Rough cut video built under out/work/animatic/
  const roughName = `${config.name} - Preview 01 - Rough Cut - ${config.formats.preview.width}x${config.formats.preview.height}.mp4`;
  const roughPath = join(root, 'out/work/animatic', roughName);
  if (existsSync(roughPath) && statSync(roughPath).size > 100000) {
    L.pass(`rough cut video present (${roughName}, ${statSync(roughPath).size} bytes)`);
  } else {
    L.fail(`rough cut video missing at out/work/animatic/${roughName} (run npm run animatic)`);
  }

  // 5. Addendum 004 rule 17: shipped third-party notices in dist/ and dist-check green
  const dc = run(root, 'npm', ['run', 'dist-check']);
  if (dc.code === 0) L.pass('npm run dist-check green (includes dist/THIRD-PARTY-NOTICES.txt for shipped packages and fonts, addendum 004 rule 17)');
  else L.fail(`npm run dist-check failed (exit ${dc.code})`);

  // 6. Lead confirmation items at delivery
  L.look('rough cut video, src/walk/STATE-TABLE.md, and cut/CUT-LIST.md attached as copies from out/work/attach/ to the delivered Phase 1 status, with measured length and the film.promptText question on Decision needed: and FOR THE MANAGER:');
}

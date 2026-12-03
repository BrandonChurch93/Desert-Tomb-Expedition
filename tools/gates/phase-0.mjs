// The gate of Phase 0, Ground truth (kit/08-BUILD-ORDER.md, Phase 0, "Done when").
// Run by tools/gate.mjs, after the start check and the picture check, which are its first lines.
//
// One check for each thing "Done when" names, in its order. Where a machine can decide, it
// decides. Where the thing is a record, it is looked for in kit/PROGRESS.md, in the section the
// lead keeps it in, and the line says what was found. Where no machine can decide, the line is
// LOOK: what the lead must confirm, and where. No PASS is guessed, and no file is changed.
// Every number is read from config/showcase.json.

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { clip, exists, git, progressSection, readText, sectionBullets, sectionIsNone, statusLine, worldFilesCheck, START_KEYS } from '../lib/checks.mjs';

// The six files of kit/shared/ (kit/08-BUILD-ORDER.md, Phase 0, step 2).
const SHARED = ['HOUSE-RULES.md', 'PERPLEXITY-FACTS.md', 'closing-blocks.md', 'openers.md', 'quality-bar.md', 'status.md'];
const EXACT = /^(npm:(@[\w.-]+\/)?[\w.-]+@)?\d+\.\d+\.\d+(-[\w.]+)?(\+[\w.]+)?$/;

function run(root, cmd, args, timeoutMs) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status, timedOut: r.error?.code === 'ETIMEDOUT', error: r.error && r.error.code !== 'ETIMEDOUT' ? r.error.message : null, out: (r.stdout ?? '') + (r.stderr ?? '') };
}
/** The lines of kit/PROGRESS.md sections that match every pattern given. */
function findLines(progress, sections, patterns) {
  const found = [];
  for (const s of sections) {
    const text = progressSection(progress, s);
    if (text === null) continue;
    for (const l of text.split('\n')) if (l.trim() && patterns.every((p) => p.test(l))) found.push({ section: s, line: l.trim().replace(/^- /, '') });
  }
  return found;
}

export default async function phase0({ root, config, L, pictures }) {
  let progress = null;
  try { progress = readText(root, 'kit/PROGRESS.md'); } catch { /* said below */ }
  if (progress === null) { L.fail('kit/PROGRESS.md cannot be read, so no record of Phase 0 can be looked for'); return; }
  const name = config.name ?? 'this project';
  const section = (h, level) => progressSection(progress, h, level);

  // 1. The start check logged.
  {
    const rec = section('The start check', 3);
    if (rec === null) L.fail('start check logged: kit/PROGRESS.md has no "The start check" record under "Opener"');
    else {
      const absent = START_KEYS.filter((k) => !rec.includes('`' + k + '`:'));
      const result = /Result: ([^.\n]+)\./.exec(rec);
      if (absent.length) L.fail(`start check logged: the record under "Opener", "The start check", does not give these keys as they read: ${absent.join(', ')}`);
      else if (!result) L.fail('start check logged: the record under "Opener", "The start check", gives the seven keys and has no "Result:"');
      else if (!/^passed\b/i.test(result[1].trim())) L.fail(`start check logged: the record's result reads "${clip(result[1], 80)}", not passed`);
      else L.pass(`start check logged: kit/PROGRESS.md, "Opener", "The start check", gives the seven keys as they read and "Result: ${clip(result[1], 40)}"`);
    }
  }

  // 2. A push succeeded.
  {
    const bullets = sectionBullets(section('Push log'));
    const through = bullets.filter((b) => /went through/i.test(b));
    if (!bullets.length) L.fail('a push succeeded: "Push log" in kit/PROGRESS.md holds no push');
    else if (!through.length) L.fail(`a push succeeded: "Push log" holds ${bullets.length} line(s) and none says that a push went through`);
    else L.pass(`a push succeeded: "Push log" holds ${through.length} push(es) that went through; the first: "${clip(through[0], 110)}"`);
    const head = git(root, ['rev-parse', '--short', 'HEAD']);
    const on = git(root, ['branch', '-r', '--contains', 'HEAD']);
    L.note(on === null || on === '' ? `a push succeeded: this clone's commit ${head} is on no branch of the remote as last fetched` : `a push succeeded: this clone's commit ${head} is on ${on.split('\n').map((s) => s.trim()).filter((s) => !s.includes('->')).join(', ')} as last fetched`);
  }

  // 3. kit/shared/ copied with its commit.
  {
    const gone = SHARED.filter((f) => { const p = join(root, 'kit', 'shared', f); return !existsSync(p) || statSync(p).size === 0; });
    if (gone.length) L.fail(`kit/shared/: missing or empty: ${gone.join(', ')}`);
    else L.pass(`kit/shared/ holds its ${SHARED.length} files, none empty (${SHARED.join(', ')})`);
    const line = statusLine(progress, 'Shared rules');
    const own = line === null ? null : /The Builder's own copy in Phase 0: (.*)$/s.exec(line);
    const commit = own ? /commit `([0-9a-f]{7,40})`/.exec(own[1]) : null;
    if (line === null) L.fail('kit/shared/ copied with its commit: kit/PROGRESS.md has no "Shared rules:" line under Status');
    else if (!own) L.fail('kit/shared/ copied with its commit: the "Shared rules:" line does not say "The Builder\'s own copy in Phase 0:"');
    else if (!/^done\b/i.test(own[1].trim()) || !commit) L.fail(`kit/shared/ copied with its commit: the Builder's own copy is not recorded as done with a commit; the line reads "${clip(own[1], 110)}"`);
    else L.pass(`kit/shared/ copied with its commit: the "Shared rules:" line records the Builder's own copy as done, from commit ${commit[1]} ("${clip(own[1], 90)}")`);
  }

  // 4. The wake-up set, or why it could not be set recorded.
  {
    const line = statusLine(progress, 'Wake-up');
    if (line === null) L.fail('wake-up: kit/PROGRESS.md has no "Wake-up:" line under Status');
    else if (/^set\b/i.test(line)) L.pass(`wake-up: the "Wake-up:" line under Status reads set ("${clip(line, 110)}")`);
    else if (/^not set\b/i.test(line) && line.replace(/^not set\W*/i, '').trim().length > 0) L.look(`wake-up: the "Wake-up:" line under Status reads not set, with these words: "${clip(line, 150)}". Confirm that they say why it could not be set (kit/PROGRESS.md, Status)`);
    else L.fail(`wake-up: the "Wake-up:" line under Status says neither set nor why it could not be set; it reads "${clip(line, 110)}"`);
  }

  // 5. The opener recorded, with what the opener check found.
  {
    const opener = section('Opener');
    const block = opener === null ? null : /```[^\n]*\n([\s\S]*?)\n```/.exec(opener);
    if (opener === null) L.fail('opener recorded: kit/PROGRESS.md has no "Opener" section');
    else if (!block) L.fail('opener recorded: "Opener" holds no block of the pasted opener');
    else if (block[1].split('\n')[0].trim() !== 'BUILD MODE') L.fail(`opener recorded: the block under "Opener" does not start with BUILD MODE; its first line reads "${clip(block[1].split('\n')[0], 60)}"`);
    else L.pass(`opener recorded: "Opener" holds the pasted block, ${block[1].split('\n').length} lines, the first BUILD MODE`);
    const hold = statusLine(progress, 'Opener hold');
    const found = opener === null ? null : /^- Result: (.*)$/m.exec(opener.split(/^### /m)[0]);
    if (hold === null) L.fail('opener check: kit/PROGRESS.md has no "Opener hold:" line under Status');
    else if (/^not checked\b/i.test(hold)) L.fail('opener check: the "Opener hold:" line under Status reads not checked, so the opener check has not run');
    else if (!found) L.fail(`opener check: "Opener hold:" reads "${clip(hold, 60)}", and "Opener" holds no "Result:" line that says what the check found`);
    else {
      L.pass(`opener check: "Opener hold:" reads "${clip(hold, 60)}", and "Opener" says what the check found: "${clip(found[1], 110)}"`);
      if (!/^none\b/i.test(hold)) L.note(`opener check: the opener hold is not none, so no paid call is made until the manager's addendum (kit/08-BUILD-ORDER.md, Phase 0, step 1)`);
    }
  }

  // 6. The private sound repo created and cloned at audio/private/, and a test push to it
  //    succeeded, or why not logged and sent to the manager.
  {
    const src = config.elevenlabs?.sourceRepo ?? {};
    const path = String(src.path ?? '').replace(/\/+$/, '');
    let ignore = '';
    try { ignore = readText(root, '.gitignore'); } catch { /* said below */ }
    const ignored = new Set(ignore.split('\n').map((l) => l.trim()));
    const wanted = [`${path}/`, 'public/audio/'];
    const lacking = wanted.filter((w) => !ignored.has(w));
    if (lacking.length) L.fail(`sound repo: .gitignore does not hold the line(s) ${lacking.join(' and ')}`);
    else L.pass(`sound repo: .gitignore holds the lines ${wanted.join(' and ')}`);
    const listed = git(root, ['status', '--porcelain', '--', `${path}/`]);
    if (listed === null) L.fail(`sound repo: \`git status --porcelain -- ${path}/\` could not be run`);
    else if (listed !== '') L.fail(`sound repo: \`git status\` lists ${listed.split('\n').length} path(s) under ${path}/; it must list nothing`);
    else L.pass(`sound repo: \`git status\` lists nothing under ${path}/`);
    const tracked = git(root, ['ls-files', '--', `${path}/`, 'public/audio/']);
    if (tracked) L.fail(`sound repo: this repo tracks ${tracked.split('\n').length} file(s) under ${path}/ or public/audio/; it must track none`);

    const soundRecord = sectionBullets(section('Sound')).find((b) => /private sound repo/i.test(b) && b.includes('elevenlabs.sourceRepo')) ?? null;
    const pushRecord = sectionBullets(section('Push log')).find((b) => /private sound repo/i.test(b) && /test push/i.test(b)) ?? null;
    const top = existsSync(join(root, path)) ? git(join(root, path), ['rev-parse', '--show-toplevel']) : null;
    const isClone = top !== null && existsSync(join(root, path, '.git'));
    if (!path || !src.name) L.fail('sound repo: the config has no elevenlabs.sourceRepo.name or no elevenlabs.sourceRepo.path');
    else if (isClone) {
      const urls = (git(join(root, path), ['remote', '-v']) ?? '').split('\n').map((l) => l.split(/\s+/)[1]).filter(Boolean);
      const names = (u) => new RegExp(`[/:]${src.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\.git)?/?$`).test(u.replace(/^(https?:\/\/)[^@/]*@/, '$1'));
      if (urls.length && urls.every(names)) L.pass(`sound repo: ${path}/ is a clone of its own, and its remote is the repo elevenlabs.sourceRepo names (${src.name})`);
      else L.fail(`sound repo: ${path}/ is a clone of its own, and its remote is not the repo elevenlabs.sourceRepo names (${src.name})`);
      const pushed = git(join(root, path), ['branch', '-r', '--contains', 'HEAD']);
      const dirty = git(join(root, path), ['status', '--porcelain']);
      if (pushed) L.pass(`sound repo: the newest commit of ${path}/ (${git(join(root, path), ['rev-parse', '--short', 'HEAD'])}) is on its remote as last fetched${dirty ? `; ${dirty.split('\n').length} path(s) there are not committed` : ''}`);
      else L.fail(`sound repo: the newest commit of ${path}/ is on no branch of its remote as last fetched, so its newest push has not gone through (addendum 001, Part B)`);
      if (pushRecord) L.pass(`sound repo: "Push log" records the test push: "${clip(pushRecord, 120)}"${/went through/i.test(pushRecord) ? '' : ' (it does not say that it went through)'}`);
      else L.fail('sound repo: "Push log" in kit/PROGRESS.md records no test push to the private sound repo');
      if (pushRecord && !/went through/i.test(pushRecord)) L.fail('sound repo: the test push in "Push log" is not recorded as gone through');
    } else if (soundRecord && /\bcreated\b/i.test(soundRecord) && /cloned at/i.test(soundRecord)) {
      L.fail(`sound repo: ${path}/ is not a clone on this machine, while "Sound" in kit/PROGRESS.md records it as created and cloned ("${clip(soundRecord, 100)}"). Run the gate on the lead's machine, where the clone lies; a helper's clone of the public repo does not hold it`);
    } else if (soundRecord) {
      L.look(`sound repo: ${path}/ is not a clone on this machine, and "Sound" in kit/PROGRESS.md reads: "${clip(soundRecord, 150)}". Confirm that it says why not, and that the reason went to the manager on a FOR THE MANAGER line (kit/PROGRESS.md, Sound)`);
    } else L.fail(`sound repo: ${path}/ is not a clone on this machine, and "Sound" in kit/PROGRESS.md has no line on the private sound repo that says why not`);
  }

  // 7. Every version pinned.
  {
    let pkg = null;
    try { pkg = JSON.parse(readText(root, 'package.json')); } catch { /* said below */ }
    const deps = pkg === null ? [] : [...Object.entries(pkg.dependencies ?? {}), ...Object.entries(pkg.devDependencies ?? {}), ...Object.entries(pkg.optionalDependencies ?? {})];
    if (pkg === null) L.fail('versions pinned: package.json cannot be read');
    else if (!deps.length) L.fail('versions pinned: package.json names no package yet, so nothing is pinned (the packages of kit/05-ARCHITECTURE.md, Stack, are not in it)');
    else {
      const loose = deps.filter(([, v]) => !EXACT.test(String(v)));
      if (loose.length) L.fail(`versions pinned: ${loose.length} of ${deps.length} versions in package.json are not exact: ${loose.map(([k, v]) => `${k} ${v}`).join(', ')}`);
      else L.pass(`versions pinned: every version in package.json is exact (${deps.length} packages)`);
      let lock = null;
      try { lock = JSON.parse(readText(root, 'package-lock.json')); } catch { /* said below */ }
      if (lock === null) L.fail('versions pinned: package-lock.json is missing or cannot be read');
      else {
        const rootPkg = lock.packages?.[''] ?? {};
        const lockDeps = { ...(rootPkg.dependencies ?? {}), ...(rootPkg.devDependencies ?? {}), ...(rootPkg.optionalDependencies ?? {}) };
        const differ = deps.filter(([k, v]) => lockDeps[k] !== v);
        if (differ.length) L.fail(`versions pinned: package-lock.json does not agree with package.json for: ${differ.map(([k]) => k).join(', ')}`);
        else L.pass('versions pinned: package-lock.json is there and names the same versions as package.json');
      }
    }
    const pinned = section('Pinned versions');
    if (sectionIsNone(pinned)) L.fail('versions pinned: "Pinned versions" in kit/PROGRESS.md is empty');
    else {
      const want = [['Blender', /Blender\s+(\d+\.\d+(\.\d+)?)/], ['ffmpeg', /ffmpeg`?(?: and `?ffprobe`?)?\s+(\d+\.\d+(\.\d+)?)/], ['the browser the driver uses', /(?:Chrome for Testing|Chromium|Chrome)\s+(\d+(\.\d+)+)/]];
      const got = want.map(([what, re]) => [what, re.exec(pinned)?.[1] ?? null]);
      const lackingV = got.filter(([, v]) => v === null).map(([w]) => w);
      if (lackingV.length) L.fail(`versions pinned: "Pinned versions" in kit/PROGRESS.md gives no version for: ${lackingV.join(', ')}`);
      else L.pass(`versions pinned: "Pinned versions" in kit/PROGRESS.md gives ${got.map(([w, v]) => `${w} ${v}`).join(', ')}`);
      if (/not on `?main`? until/i.test(pinned)) L.note(`versions pinned: "Pinned versions" says of the packages: "${clip(pinned.split('\n')[0], 130)}"`);
    }
  }

  // 8. The rows of Terms of the tools written.
  {
    let assets = null;
    try { assets = readText(root, 'ASSETS.md'); } catch { /* said below */ }
    const terms = assets === null ? null : progressSection(assets, 'Terms of the tools');
    if (assets === null) L.fail('terms of the tools: ASSETS.md is not there');
    else if (terms === null || terms.trim() === '') L.fail('terms of the tools: ASSETS.md has no "Terms of the tools" section, or it is empty');
    else {
      const heads = terms.split('\n').filter((l) => /^### /.test(l)).map((l) => l.slice(4).trim());
      const tableRows = terms.split('\n').filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).length;
      // The tools the kit names that make a picture, a sound or a model (kit/06-ASSETS.md, Terms of the tools).
      const need = [['ElevenLabs (sound)', /ElevenLabs/], ["the workspace's own picture generator (pictures)", /picture generator/i], ['Blender (models)', /Blender/]];
      const lackingT = need.filter(([, re]) => !re.test(terms)).map(([w]) => w);
      if (lackingT.length) L.fail(`terms of the tools: ASSETS.md, Terms of the tools, does not name: ${lackingT.join(', ')}`);
      else L.pass(`terms of the tools: ASSETS.md, Terms of the tools, names ElevenLabs, the workspace's own picture generator and Blender (${heads.length} headings, ${tableRows} table lines)`);
      const address = /https?:\/\//.test(terms); const labelled = /\b(MEASURED|STATED|UNKNOWN)\b/.test(terms);
      if (!address || !labelled) L.fail(`terms of the tools: the section holds ${address ? 'an address' : 'no address of any terms'} and ${labelled ? 'labels' : 'no claim labelled MEASURED, STATED or UNKNOWN'}`);
      L.look(`terms of the tools: confirm that every tool that makes a picture, a sound or a model has its row, each with the address of its terms, the date read and what they say of a public world on the web and of a published film (ASSETS.md, Terms of the tools; its headings: ${heads.length ? clip(heads.join('; '), 200) : 'none'})`);
    }
  }

  // 9. Records, delivery test, PSNR and the cross-machine take hash logged.
  {
    for (const h of ['Workspace record', 'Tool record']) {
      const s = section(h);
      const n = sectionBullets(s).length;
      if (sectionIsNone(s) || n === 0) L.fail(`records: "${h}" in kit/PROGRESS.md holds no record`);
      else L.pass(`records: "${h}" in kit/PROGRESS.md holds ${n} record(s)${/^Being filled/i.test(s) ? '; its first line still says it is being filled' : ''}`);
      if (!sectionIsNone(s) && /^Being filled/i.test(s)) L.look(`records: "${h}" starts "${clip(s.split('\n')[0], 90)}". Confirm that the workspace and the callable tools of steps 6 and 7 are all recorded (kit/PROGRESS.md, ${h})`);
    }
    const where = ['Workspace record', 'Tool record', 'Latest pictures', 'Render budget'];
    const delivery = findLines(progress, where, [/delivered message/i, /carries/i]);
    if (!delivery.length) L.fail('delivery test: no line of "Workspace record", "Tool record" or "Latest pictures" says what a delivered message carries');
    else L.look(`delivery test: found in "${delivery[0].section}": "${clip(delivery[0].line, 150)}". Confirm that the test is logged with the largest file each hand-off way carries (kit/PROGRESS.md, Workspace record)`);

    const floor = config.work?.sharePsnrDb;
    const psnr = findLines(progress, where, [/PSNR/]);
    if (typeof floor !== 'number') L.fail('PSNR: work.sharePsnrDb is not a number in the config');
    else if (!psnr.length) L.fail('PSNR: no line of "Workspace record", "Tool record" or "Render budget" names the cross-machine PSNR');
    else {
      const numbers = psnr.flatMap((f) => [...f.line.matchAll(/(\d+(?:\.\d+)?)\s*dB\b/g)].map((m) => Number(m[1]))).filter((n) => n !== floor);
      const first = `"${clip(psnr[0].line, 140)}" ("${psnr[0].section}")`;
      if (!numbers.length) L.look(`PSNR: the record names no measured number in dB that a machine can read: ${first}. Confirm that the PSNR between the two machines is logged and is at or above work.sharePsnrDb (${floor} dB)`);
      else if (Math.min(...numbers) < floor) L.fail(`PSNR: the record gives ${numbers.join(', ')} dB, and work.sharePsnrDb is ${floor} dB: ${first}`);
      else L.pass(`PSNR: the record gives ${numbers.join(', ')} dB, at or above work.sharePsnrDb (${floor} dB): ${first}`);
    }
    const take = findLines(progress, where, [/\btake\b/i, /hash|sha256/i, /helper|machine/i]);
    if (!take.length) L.fail('cross-machine take hash: no line of "Workspace record", "Tool record" or "Render budget" compares one take\'s hash with a helper\'s');
    else L.look(`cross-machine take hash: found in "${take[0].section}": "${clip(take[0].line, 150)}". Confirm that it is the comparison of one take's hash with the same take made by a helper on its own machine (kit/05-ARCHITECTURE.md, Determinism)`);
  }

  // 10. The picture hashes match, or the warning for a picture of keysPending is logged and sent.
  //     The picture check itself is in the lines above; here only what follows from a warning.
  if (pictures && pictures.lines.some((l) => l.kind === 'WARN')) {
    L.look('pictures: a picture of keysPending is missing or changed (the WARN line above). Confirm that the warning is logged in kit/PROGRESS.md and that its FOR THE MANAGER line, printed below, went to the manager');
  }

  // 11. The two world files match; npm run world green, or its mismatches sent to the manager.
  {
    const world = worldFilesCheck(root, { config });
    L.take(world);
    const w = run(root, process.execPath, ['tools/world.mjs', '--quiet'], 120000);
    if (w.code === 0) L.pass('npm run world: `node tools/world.mjs --quiet` ended with code 0 (its lines: out/work/world/check.txt)');
    else if (w.code === null) L.fail(`npm run world: \`node tools/world.mjs --quiet\` did not end (${w.timedOut ? 'stopped after 120 seconds' : w.error})`);
    else if (!world.ok) L.fail(`npm run world: \`node tools/world.mjs --quiet\` ended with code ${w.code}, and a world file does not match its sha256 (above)`);
    else L.look(`npm run world: \`node tools/world.mjs --quiet\` ended with code ${w.code}, so it is not green. "Done when" allows this only when its mismatches were sent to the manager: confirm that each FOR THE MANAGER line of out/work/world/check.txt went to the manager and is logged (kit/PROGRESS.md, Tool record)`);
  }

  // 12. The timing and the bake of step 14 logged.
  {
    const budget = section('Render budget');
    if (sectionIsNone(budget)) L.fail('timing and bake: "Render budget" in kit/PROGRESS.md reads none');
    else {
      const tiers = Object.keys(config.tiers ?? {}).filter((t) => t !== 'note');
      const lackingTier = tiers.filter((t) => !new RegExp(`\\b${t}\\b`, 'i').test(budget));
      const noBake = !/\bbak(e|ed|es|ing)\b/i.test(budget);
      if (lackingTier.length) L.fail(`timing and bake: "Render budget" does not name the tier(s) ${lackingTier.join(', ')} of \`tiers\``);
      if (noBake) L.fail('timing and bake: "Render budget" says nothing of the bake of one light group');
      if (!lackingTier.length && !noBake) L.look(`timing and bake: "Render budget" names every tier of \`tiers\` (${tiers.join(', ')}) and the bake. Confirm that it holds the seconds a frame at each tier, at the preview size and at each size film.finalResolution allows, the load time, the first estimate of a whole-film preview and of a final render, and the time and the size of the bake with its first estimate for the whole world (kit/PROGRESS.md, Render budget)`);
    }
  }

  // 13. Deployed, or reason logged.
  {
    const locks = run(root, process.execPath, ['tools/vercel-locks.mjs'], 60000);
    if (locks.code === 0) L.pass('deployed: `node tools/vercel-locks.mjs` ended with code 0');
    else L.fail(`deployed: \`node tools/vercel-locks.mjs\` ${locks.code === null ? 'did not end' : `ended with code ${locks.code}`}`);
    const live = statusLine(progress, 'Live address');
    if (live === null) L.fail('deployed: kit/PROGRESS.md has no "Live address:" line under Status');
    else if (/^none\.?$/i.test(live)) L.fail('deployed: the "Live address:" line under Status reads none, with no reason');
    else if (/https?:\/\//.test(live)) {
      L.pass('deployed: the "Live address:" line under Status holds an address, the working address');
      L.look('deployed: confirm that the working copy is private: after the publish, one look without an account was refused, and its still or text is kept (addendum 001, Part A; kit/PROGRESS.md, Workspace record)');
      let readme = null;
      try { readme = readText(root, 'README.md'); } catch { /* said below */ }
      if (readme === null) L.fail('deployed: README.md is not there (kit/08-BUILD-ORDER.md, Phase 0, step 10)');
      else if (!readme.includes(name)) L.fail(`deployed: README.md does not hold the project's name, ${name}`);
      else if (/perplexity\.ai|pplx\.app/i.test(readme)) L.fail('deployed: README.md names a Perplexity address (addendum 001, Part A, rule 39)');
      else L.pass(`deployed: README.md is there, holds the project's name and names no Perplexity address (addendum 001, Part A, rule 39)`);
    } else L.look(`deployed: the "Live address:" line under Status holds no address and reads: "${clip(live, 150)}". Confirm that it is the reason the world is not deployed`);
  }

  // 14. Config validation and its failure tests green.
  {
    let pkg = null;
    try { pkg = JSON.parse(readText(root, 'package.json')); } catch { /* said in 7 */ }
    // Test files, wherever the scaffold keeps them (src/, tools/, tests/), tracked or not yet committed.
    const testFiles = (git(root, ['ls-files', '-co', '--exclude-standard', '--', 'src', 'tools', 'tests']) ?? '').split('\n').filter((f) => /\.test\.(mjs|js|ts)$/.test(f));
    const configTests = testFiles.filter((f) => /config/i.test(f.split('/').pop()));
    if (!pkg?.scripts?.test) L.fail('tests: package.json has no "test" script yet, so `npm test` cannot run and nothing is shown green');
    else if (!existsSync(join(root, 'node_modules'))) L.fail('tests: node_modules/ is not there, so `npm test` cannot run: run `npm ci` at the root of the repo first');
    else {
      const t = run(root, 'npm', ['test'], 600000);
      const out = join(root, 'out', 'work', 'gates');
      mkdirSync(out, { recursive: true });
      writeFileSync(join(out, 'phase-0-npm-test.txt'), t.out);
      const tail = clip(t.out.replace(/\u001b\[[0-9;]*m/g, '').trim().split('\n').filter((l) => /Tests?\s|Test Files/.test(l)).join(' | '), 160);
      const plain = t.out.replace(/\u001b\[[0-9;]*m/g, '');
      if (t.code === 0) L.pass(`tests: \`npm test\` ended with code 0 (${tail || 'its output: out/work/gates/phase-0-npm-test.txt'}); ${testFiles.length} test file(s) under src/, tools/ and tests/`);
      else L.fail(`tests: \`npm test\` ${t.code === null ? 'did not end in 10 minutes' : `ended with code ${t.code}`} (${tail || 'no summary'}); its output: out/work/gates/phase-0-npm-test.txt`);
      const ran = configTests.filter((f) => plain.includes(f));
      if (!configTests.length) L.fail('config validation: no test file under src/, tools/ or tests/ has "config" in its name, so the config validation and its failure tests are not shown to have run');
      else if (t.code !== 0) L.fail(`config validation: its tests (${configTests.join(', ')}) are not shown green: \`npm test\` did not end with code 0`);
      else if (ran.length) L.pass(`config validation: its tests ran in that run and are green (${ran.join(', ')})`);
      else L.look(`config validation: \`npm test\` is green, and its output does not name ${configTests.join(', ')}. Confirm in out/work/gates/phase-0-npm-test.txt that the config validation and its failure tests ran`);
    }
    const lib = join(root, 'tools', 'lib', 'config.mjs');
    if (!existsSync(lib)) L.fail('config validation: tools/lib/config.mjs is not there, so the config cannot be validated by its own code');
    else {
      try {
        const mod = await import(pathToFileURL(lib).href);
        // The scaffold's shape: checkConfig({ root }) gives { config, report }, report.ok and report.errors.
        const got = typeof mod.checkConfig === 'function' ? mod.checkConfig({ root }) : null;
        const report = got && typeof got === 'object' ? (got.report ?? got) : null;
        const errors = report && Array.isArray(report.errors) ? report.errors.map((e) => (typeof e === 'string' ? e : e.message ?? JSON.stringify(e))) : [];
        if (report === null || typeof report.ok !== 'boolean') L.look('config validation: tools/lib/config.mjs is there and gives no `checkConfig({ root })` with a report whose `ok` this gate can read. Confirm that `npm test` holds the validation of config/showcase.json and its failure tests');
        else if (report.ok) L.pass('config validation: `checkConfig` of tools/lib/config.mjs passes config/showcase.json');
        else L.fail(`config validation: \`checkConfig\` of tools/lib/config.mjs does not pass config/showcase.json${errors.length ? `: ${clip(errors.join('; '), 200)}` : ''}`);
      } catch (e) { L.fail(`config validation: tools/lib/config.mjs could not be run: ${clip(e.message, 120)}`); }
    }
  }

  // 15. The builder's two files and parts/PARTS.json (step 15).
  {
    for (const f of ['kit/FAULTS.md', 'kit/REQUESTS.md']) {
      if (exists(root, f) && statSync(join(root, f)).size > 0) L.pass(`step 15: ${f} is there`); else L.fail(`step 15: ${f} is not there or is empty`);
    }
    let parts = null;
    try { parts = JSON.parse(readText(root, 'parts/PARTS.json')); } catch { /* said below */ }
    const units = Object.keys(config.units ?? {});
    if (parts === null) L.fail('step 15: parts/PARTS.json is not there or is not JSON');
    else {
      const have = parts.units && typeof parts.units === 'object' ? Object.keys(parts.units) : [];
      const lackingU = units.filter((u) => !have.includes(u));
      const extraU = have.filter((u) => !units.includes(u));
      if (lackingU.length || extraU.length) L.fail(`step 15: parts/PARTS.json does not hold the units of \`units\`${lackingU.length ? `; missing: ${lackingU.join(', ')}` : ''}${extraU.length ? `; not in the config: ${extraU.join(', ')}` : ''}`);
      else {
        const n = have.reduce((sum, u) => sum + (Array.isArray(parts.units[u]?.parts) ? parts.units[u].parts.length : 0), 0);
        L.pass(`step 15: parts/PARTS.json holds every unit of \`units\` (${units.length}) and ${n} part(s)`);
      }
    }
  }
}

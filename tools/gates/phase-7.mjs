// Read-only gate for Phase 7, Quality finish and delivery (kit/08-BUILD-ORDER.md:257-291; kit/09-QA-GAUNTLET.md).
// Run by tools/gate.mjs (--phase 7), after the start check and the picture check.
// Emits PASS / FAIL / LOOK / WARN / NOTE / UNKNOWN lines, reading all thresholds from config/showcase.json.
// Performs no builds, no browser runs, no paid calls, and no file writes.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { exists, git, readText } from '../lib/checks.mjs';
import { checkDistBudgets, checkPartsZeroStandins, findFreezeRecord } from './phase-6.mjs';

const MB_DECIMAL = 1_000_000;

/** Returns the list of target final resolution strings from config.film.finalResolution. */
export function resolveFinalResolutions(config) {
  const raw = String(config?.film?.finalResolution ?? '4K only').toLowerCase();
  if (raw.includes('both')) return ['3840x2160', '1920x1080'];
  if (raw.includes('1080')) return ['1920x1080'];
  return ['3840x2160'];
}

/** Expands exact expected Phase 7 delivery filenames from config.export.files. */
export function expectedDeliveryFiles(config) {
  const files = config?.export?.files ?? {};
  const resolutions = resolveFinalResolutions(config);
  const primaryRes = resolutions[0];
  const replaceRes = (tpl, res) => String(tpl ?? '').replace(/<Res>/g, res);

  const media = [
    { key: 'withPrompt', name: replaceRes(files.withPrompt || 'Desert Tomb Expedition - With Prompt - <Res>.mp4', primaryRes) },
    { key: 'withoutPrompt', name: replaceRes(files.withoutPrompt || 'Desert Tomb Expedition - Without Prompt - <Res>.mp4', primaryRes) },
    { key: 'portfolioLoop', name: replaceRes(files.portfolioLoop || 'Desert Tomb Expedition - Portfolio Looping Video - <Res>.mp4', primaryRes) },
    { key: 'portfolioScreenshot', name: replaceRes(files.portfolioScreenshot || 'Desert Tomb Expedition - Portfolio Screenshot - <Res>.png', primaryRes) },
  ];
  if (resolutions.length > 1) {
    media.push({
      key: 'portfolioVideo',
      name: replaceRes(files.portfolioVideo || 'Desert Tomb Expedition - Portfolio Video - 1920x1080.mp4', '1920x1080'),
    });
  }

  return {
    resolutions,
    media,
    docs: [
      files.readme || 'README.md',
      files.questNotes || 'QUEST.md',
      'ASSETS.md',
      'CREDITS.md',
      'audio/LEDGER.csv',
      config?.elevenlabs?.sourceRepo?.packIndex || 'audio/packs.json',
    ],
    dirs: ['review'],
  };
}

/** Checks presence and basic content of Phase 7 repo documentation & review/ source. */
export function checkDeliveryDocs(root, config) {
  const expected = expectedDeliveryFiles(config);
  const missing = [];
  const present = [];

  for (const rel of expected.docs) {
    const full = join(root, rel);
    if (existsSync(full) && statSync(full).isFile() && statSync(full).size > 0) {
      present.push({ rel, bytes: statSync(full).size });
    } else {
      missing.push(rel);
    }
  }

  for (const dirRel of expected.dirs) {
    const full = join(root, dirRel);
    const hasFiles = existsSync(full) && statSync(full).isDirectory() && readdirSync(full).length > 0;
    if (hasFiles) present.push({ rel: `${dirRel}/`, bytes: 0 });
    else missing.push(`${dirRel}/`);
  }

  const readmePath = join(root, expected.docs[0]);
  const readmeHasTitle = existsSync(readmePath) && readFileSync(readmePath, 'utf8').includes('Desert Tomb Expedition');
  if (existsSync(readmePath) && !readmeHasTitle) {
    missing.push('README.md (missing "Desert Tomb Expedition" title)');
  }

  return { ok: missing.length === 0, present, missing };
}

function collectFilesShallow(dir, maxDepth = 3, depth = 0) {
  if (!existsSync(dir) || depth > maxDepth) return [];
  const out = [];
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...collectFilesShallow(full, maxDepth, depth + 1));
    else if (e.isFile()) out.push(full);
  }
  return out;
}

/** Checks whether the final Phase 7 media exports exist with exact config.export.files names. */
export function checkDeliveryExports(root, config, searchDirs = ['out/exports', 'out/delivery', 'out/final', 'out']) {
  const expected = expectedDeliveryFiles(config);
  const byName = new Map();
  for (const d of searchDirs) {
    const abs = join(root, d);
    for (const f of collectFilesShallow(abs, 3)) {
      const base = f.split(/[\\/]/).pop();
      if (base && !byName.has(base)) {
        byName.set(base, { rel: relative(root, f), bytes: statSync(f).size });
      }
    }
  }

  const found = [];
  const missing = [];
  for (const item of expected.media) {
    const hit = byName.get(item.name);
    if (hit && hit.bytes > 0) found.push({ ...item, ...hit });
    else missing.push(item);
  }

  const promptPending = String(config?.film?.promptText ?? '').trim() === 'asked at the rough cut';
  return { ok: missing.length === 0, found, missing, promptPending };
}

/** Checks kit/PROGRESS.md for Phase 7 closing & delivery record lines. */
export function checkPhase7ProgressLines(progressText) {
  const text = String(progressText ?? '');
  const buildCompleteLine = /^-\s*Build:\s*complete\b/im.test(text);
  const stop3Approved = /^-\s*Review stop 3\b[^\n]*\bapproved\b/im.test(text);
  const freeze = findFreezeRecord(text);
  const defectCheck = /Defect check at delivery resolution:/i.test(text);
  const buildCompleteBlock = /^##?\s*BUILD COMPLETE\b/im.test(text) || /^BUILD COMPLETE\b/m.test(text);
  const qaResults = /^##\s*QA results\b/im.test(text);

  const missing = [];
  if (!buildCompleteLine) missing.push('Build: complete');
  if (!stop3Approved) missing.push('Review stop 3: approved');
  if (!freeze.found) missing.push('Freeze commit SHA');
  if (!qaResults) missing.push('QA results section');
  if (!defectCheck) missing.push('Defect check at delivery resolution');
  if (!buildCompleteBlock) missing.push('BUILD COMPLETE block');

  return {
    ok: missing.length === 0,
    buildCompleteLine,
    stop3Approved,
    freeze,
    qaResults,
    defectCheck,
    buildCompleteBlock,
    missing,
  };
}

/** Verifies sound pack limits, .gitignore rules, and absence of standalone tracked audio files. */
export function checkSoundPrivacyAndPacks(root, config) {
  const errors = [];
  const gitignorePath = join(root, '.gitignore');
  const gitignore = existsSync(gitignorePath) ? readFileSync(gitignorePath, 'utf8') : '';
  if (!/audio\/private\/?/.test(gitignore)) errors.push('.gitignore does not ignore audio/private/');
  if (!/public\/audio\/?/.test(gitignore)) errors.push('.gitignore does not ignore public/audio/');

  const packIndexRel = config?.elevenlabs?.sourceRepo?.packIndex || 'audio/packs.json';
  const packIndexPath = join(root, packIndexRel);
  const hostedMaxMb = config?.repo?.hostedFileMaxMb ?? 10;
  let packCount = 0;
  let cueCount = 0;

  if (!existsSync(packIndexPath)) {
    errors.push(`${packIndexRel} is missing`);
  } else {
    try {
      const idx = JSON.parse(readFileSync(packIndexPath, 'utf8'));
      const packs = Object.entries(idx.packs ?? {});
      packCount = packs.length;
      cueCount = Object.keys(idx.cues ?? {}).length;
      for (const [name, p] of packs) {
        if ((p.cueCount ?? 0) < 2) errors.push(`${packIndexRel}: pack ${name} holds < 2 cues (${p.cueCount})`);
        const mb = (p.bytes ?? 0) / MB_DECIMAL;
        if (mb > hostedMaxMb) errors.push(`${packIndexRel}: pack ${name} is ${mb.toFixed(2)} MB > ${hostedMaxMb} MB`);
      }
    } catch (e) {
      errors.push(`${packIndexRel} is not valid JSON: ${e.message}`);
    }
  }

  return { ok: errors.length === 0, packCount, cueCount, errors };
}

export default async function phase7Gate({ root, config, L }) {
  // 1. Delivery docs & review/ source
  const docs = checkDeliveryDocs(root, config);
  if (docs.ok) {
    L.pass(`Phase 7 delivery docs and review/ present (${docs.present.length} items verified)`);
  } else {
    L.fail(`Phase 7 delivery docs/folders missing: ${docs.missing.join(', ')}`);
  }

  // 2. Final media exports (4K cuts + portfolio loop & screenshot)
  const exportsRes = checkDeliveryExports(root, config);
  if (exportsRes.ok) {
    L.pass(`Phase 7 final exports present (${exportsRes.found.map((f) => `${f.name} (${f.bytes} B)`).join('; ')})`);
  } else {
    const promptNote = exportsRes.promptPending ? ' (film.promptText still reads "asked at the rough cut")' : '';
    L.fail(`Phase 7 final exports missing: ${exportsRes.missing.map((m) => m.name).join(', ')}${promptNote}`);
  }

  // 3. Zero stand-ins in parts/PARTS.json
  const partsPath = join(root, 'parts', 'PARTS.json');
  if (!existsSync(partsPath)) {
    L.fail('parts/PARTS.json is missing');
  } else {
    const partsJson = JSON.parse(readFileSync(partsPath, 'utf8'));
    const standinCheck = checkPartsZeroStandins(partsJson, config);
    if (standinCheck.ok) {
      L.pass('parts/PARTS.json has 0 stand-in parts across all config.units');
    } else {
      L.fail(`parts/PARTS.json still has ${standinCheck.standIns.length} stand-in part(s): ${standinCheck.standIns.slice(0, 8).join(', ')}`);
    }
  }

  // 4. Sound privacy, .gitignore & multi-sound pack caps
  const soundCheck = checkSoundPrivacyAndPacks(root, config);
  if (soundCheck.ok) {
    L.pass(`Sound privacy & pack caps met (${soundCheck.packCount} packs, ${soundCheck.cueCount} cues, .gitignore guards active)`);
  } else {
    L.fail(`Sound privacy / pack check failed: ${soundCheck.errors.join('; ')}`);
  }

  // Check git does not track standalone generated audio under audio/ or public/audio/
  const trackedAudio = git(root, ['ls-files', 'audio/', 'public/audio/'])
    .split(/\r?\n/)
    .filter((f) => /\.(wav|mp3|ogg|flac)$/i.test(f));
  if (trackedAudio.length === 0) {
    L.pass('No standalone audio files (.wav/.mp3/.ogg/.flac) are tracked in git under audio/ or public/audio/');
  } else {
    L.fail(`Tracked audio files found in public repo: ${trackedAudio.join(', ')}`);
  }

  // 5. dist/ hosting budgets (when built)
  const distCheck = checkDistBudgets(root, config);
  if (!distCheck.present) {
    L.note('dist/ not present during read-only gate; run npm run build && npm run hostcheck before delivery');
  } else if (distCheck.ok) {
    L.pass(`dist/ budgets met (${distCheck.fileCount} files, ${distCheck.totalMb.toFixed(2)} MB <= ${distCheck.totalMbLimit} MB; largest ${distCheck.largestMb.toFixed(2)} MB <= ${distCheck.hostedMaxMb} MB)`);
  } else {
    L.fail(`dist/ budgets failed: ${distCheck.errors.join('; ')}`);
  }

  // 6. kit/PROGRESS.md Phase 7 closing records
  const progressRel = 'kit/PROGRESS.md';
  if (!exists(root, progressRel)) {
    L.fail('kit/PROGRESS.md is missing');
  } else {
    const pCheck = checkPhase7ProgressLines(readText(root, progressRel));
    if (pCheck.ok) {
      L.pass(`kit/PROGRESS.md carries all Phase 7 closing lines (Freeze ${pCheck.freeze.commit}, Review stop 3 approved, QA results, BUILD COMPLETE)`);
    } else {
      L.fail(`kit/PROGRESS.md missing Phase 7 closing records: ${pCheck.missing.join(', ')}`);
    }
  }

  // 7. Mandatory non-machine / human-only unknowns
  L.look('Signed-out check of live address and public review page, plus 4K fine-detail defect crops, require human/browser confirmation');
  L.unknown('Real Quest 3 headset frame rate, comfort, and tracked hands stay UNKNOWN (emulator is never a headset)');
  L.unknown('Audible mix and sound quality stay UNKNOWN until Brandon has listened');
}
